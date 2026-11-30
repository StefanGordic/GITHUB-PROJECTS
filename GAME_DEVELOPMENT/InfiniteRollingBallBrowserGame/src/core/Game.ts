/**
 * Game – composition root, main loop and the top-level state machine.
 *
 *   MENU ──play──▶ PLAYING ──Esc/P──▶ PAUSED ──resume──▶ PLAYING
 *                     │                   │
 *                     │ crash/fall        ├──restart──▶ PLAYING (new run)
 *                     ▼                   └──menu─────▶ MENU
 *                 GAME_OVER ──again──▶ PLAYING / ──menu──▶ MENU
 *
 * Main loop: variable-rate rendering with a FIXED 1/60 s physics step driven by an
 * accumulator. Rendering interpolates between the last two physics states (alpha), so motion
 * is smooth on 60, 120 or 144 Hz screens and the simulation is deterministic per step.
 */
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { StateMachine } from './StateMachine';
import { Input } from './Input';
import { AudioManager } from './AudioManager';
import { Renderer } from './Renderer';
import { loadHighscore, loadSettings, saveHighscore, saveSettings } from './Settings';
import { GameScene, type RunStats } from '../scenes/GameScene';
import { MenuScene } from '../scenes/MenuScene';
import { HUD } from '../ui/HUD';
import { MainMenu } from '../ui/MainMenu';
import { PauseMenu } from '../ui/PauseMenu';
import { SettingsMenu } from '../ui/SettingsMenu';
import { GameOverScreen } from '../ui/GameOverScreen';
import { $ } from '../ui/dom';
import { MAX_SUBSTEPS, PHYSICS_STEP, type Settings } from '../utils/constants';

export type GameState = 'MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';
interface Payload {
  restart?: boolean;
  stats?: RunStats;
}

export class Game {
  private readonly scene = new THREE.Scene();
  private readonly input = new Input();
  private readonly audio = new AudioManager();
  private readonly settings: Settings = loadSettings();
  private highscore = loadHighscore();
  private readonly gs: GameScene;
  private readonly menuScene: MenuScene;
  private readonly renderer: Renderer;
  private readonly fsm: StateMachine<GameState, Payload>;

  private readonly hud = new HUD();
  private readonly mainMenu: MainMenu;
  private readonly pauseMenu: PauseMenu;
  private readonly settingsMenu: SettingsMenu;
  private readonly gameOver: GameOverScreen;

  private accumulator = 0;
  private last = performance.now();
  private fpsEl: HTMLElement | null = null;
  private fpsFrames = 0;
  private fpsTime = 0;

  /** Rapier's WASM must be initialised before any physics object exists. */
  static async create(): Promise<Game> {
    await RAPIER.init();
    return new Game();
  }

  private constructor() {
    this.gs = new GameScene(this.scene, this.audio, this.input, null, {
      onCountdown: (t) => this.hud.countdown(t),
      onBonus: (l, p, k) => this.hud.popup(l, p, k),
      onToast: (t, s) => this.hud.toast(t, s),
      onFlash: (c, s) => this.hud.flash(c, s),
      onGameOver: (stats) => this.fsm.go('GAME_OVER', { stats }),
    });
    this.renderer = new Renderer($<HTMLCanvasElement>('game-canvas'), this.scene, this.gs.camera);

    // Reflection environment for the metallic ball only (keeps the neon world dark).
    const pmrem = new THREE.PMREMGenerator(this.renderer.renderer);
    this.gs.ball.setEnvMap(pmrem.fromScene(new RoomEnvironment(), 0.04).texture);
    pmrem.dispose();

    this.menuScene = new MenuScene(this.gs);
    const click = (): void => this.audio.play('click');

    this.mainMenu = new MainMenu({
      play: () => this.fsm.go('PLAYING', { restart: true }),
      settings: () => {
        this.mainMenu.hide();
        this.settingsMenu.open(() => {
          this.settingsMenu.hide();
          this.mainMenu.show();
        });
      },
      click,
    });
    this.pauseMenu = new PauseMenu({
      resume: () => this.fsm.go('PLAYING'),
      restart: () => this.fsm.go('PLAYING', { restart: true }),
      settings: () => {
        this.pauseMenu.hide();
        this.settingsMenu.open(() => {
          this.settingsMenu.hide();
          this.pauseMenu.show();
        });
      },
      mainMenu: () => this.fsm.go('MENU'),
      click,
    });
    this.settingsMenu = new SettingsMenu(this.settings, (s) => this.applySettings(s, true), click);
    this.gameOver = new GameOverScreen({
      again: () => this.fsm.go('PLAYING', { restart: true }),
      menu: () => this.fsm.go('MENU'),
      click,
    });
    this.hud.pauseBtn.addEventListener('click', () => {
      if (this.fsm.is('PLAYING')) this.fsm.go('PAUSED');
    });

    this.fsm = new StateMachine<GameState, Payload>('MENU', {
      MENU: ['PLAYING'],
      PLAYING: ['PAUSED', 'GAME_OVER'],
      PAUSED: ['PLAYING', 'MENU'],
      GAME_OVER: ['PLAYING', 'MENU'],
    });
    this.wireStates();
    this.applySettings(this.settings, false);

    // Browsers only allow audio after a user gesture.
    const unlock = (): void => {
      this.audio.unlock();
      this.audio.startMusic();
      this.audio.setMusicIntensity(this.fsm.is('PLAYING') ? 1 : 0);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);

    // Auto-pause when the tab loses focus.
    window.addEventListener('blur', () => {
      if (this.fsm.is('PLAYING')) this.fsm.go('PAUSED');
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.fsm.is('PLAYING')) this.fsm.go('PAUSED');
    });

    if (new URLSearchParams(location.search).has('fps')) {
      this.fpsEl = document.createElement('div');
      this.fpsEl.id = 'fps';
      document.body.appendChild(this.fpsEl);
    }

    // enter the initial state manually (the FSM starts in MENU without an enter event)
    this.enterMenu();
    $('loading').classList.remove('visible');
    requestAnimationFrame(this.frame);
  }

  // ───────────────────────────── state machine ─────────────────────────────

  private enterMenu(): void {
    this.menuScene.enter();
    this.mainMenu.setHighscore(this.highscore);
    this.mainMenu.show();
    this.hud.hide();
    this.audio.setMusicIntensity(0);
    this.audio.setMuffled(false);
  }

  private wireStates(): void {
    const f = this.fsm;
    f.onEnter('MENU', () => this.enterMenu());
    f.onExit('MENU', () => {
      this.mainMenu.hideAll();
      this.settingsMenu.hide();
    });

    f.onEnter('PLAYING', (from, p) => {
      if (from !== 'PAUSED' || p?.restart) {
        this.gs.startCountdown();
        this.accumulator = 0;
      }
      this.hud.show();
      this.input.capture = true;
      this.audio.unlock();
      this.audio.startMusic();
      this.audio.setMusicIntensity(1);
      (document.activeElement as HTMLElement | null)?.blur();
      this.last = performance.now(); // no giant dt after a pause
    });
    f.onExit('PLAYING', () => {
      this.input.capture = false;
      this.audio.updateLoops(0, false, false);
    });

    f.onEnter('PAUSED', () => {
      this.pauseMenu.show();
      this.audio.setMuffled(true);
    });
    f.onExit('PAUSED', () => {
      this.pauseMenu.hide();
      this.settingsMenu.hide();
      this.audio.setMuffled(false);
    });

    f.onEnter('GAME_OVER', (_from, p) => {
      const stats = p?.stats ?? this.gs.stats;
      const isNew = stats.score > this.highscore;
      if (isNew) {
        this.highscore = stats.score;
        saveHighscore(this.highscore);
      }
      this.hud.hide();
      this.gameOver.showStats(stats, this.highscore, isNew);
      this.audio.play(isNew ? 'highscore' : 'gameover');
      this.audio.setMuffled(true);
    });
    f.onExit('GAME_OVER', () => {
      this.gameOver.hide();
      this.audio.setMuffled(false);
    });
  }

  private applySettings(s: Settings, persist: boolean): void {
    this.audio.setVolumes(s.master, s.music, s.sfx);
    this.renderer.setQuality(s.quality);
    this.gs.setQuality(this.renderer.preset);
    this.gs.sensitivity = s.sensitivity;
    if (persist) saveSettings(s);
  }

  // ───────────────────────────── keyboard shortcuts ─────────────────────────────

  private handleKeys(): void {
    const pause = this.input.consumePause();
    const restart = this.input.consume(['KeyR']);
    switch (this.fsm.state) {
      case 'PLAYING':
        if (pause && (this.gs.phase === 'running' || this.gs.phase === 'countdown')) this.fsm.go('PAUSED');
        if (restart && this.gs.phase === 'running' && this.fsm.go('PAUSED')) this.fsm.go('PLAYING', { restart: true });
        break;
      case 'PAUSED':
        if (pause) {
          if (this.settingsMenu.visible) this.settingsMenu.back();
          else this.fsm.go('PLAYING');
        }
        if (restart) this.fsm.go('PLAYING', { restart: true });
        break;
      case 'MENU':
        if (pause && this.settingsMenu.visible) this.settingsMenu.back();
        break;
      case 'GAME_OVER':
        if (restart) this.fsm.go('PLAYING', { restart: true });
        if (pause) this.fsm.go('MENU');
        break;
    }
  }

  // ───────────────────────────── main loop ─────────────────────────────

  private frame = (now: number): void => {
    requestAnimationFrame(this.frame);
    const dt = Math.min((now - this.last) / 1000, 0.1); // clamp: tab switches, breakpoints…
    this.last = now;
    this.gs.viewportHeight = this.renderer.height;

    this.handleKeys();

    switch (this.fsm.state) {
      case 'PLAYING': {
        this.gs.handleInput();
        // Fixed-timestep physics with accumulator (+ slow-motion via timeScale).
        this.accumulator += dt * this.gs.timeScale;
        let steps = 0;
        while (this.accumulator >= PHYSICS_STEP && steps < MAX_SUBSTEPS) {
          this.gs.fixedUpdate(PHYSICS_STEP);
          this.accumulator -= PHYSICS_STEP;
          steps++;
        }
        if (steps === MAX_SUBSTEPS) this.accumulator = 0; // avoid the "spiral of death"
        this.gs.update(dt, this.accumulator / PHYSICS_STEP, true);
        if (this.fsm.is('PLAYING')) {
          this.hud.update({
            speed: Math.max(0, this.gs.ball.forwardSpeed),
            distance: this.gs.stats.distance,
            score: this.gs.score,
            highscore: this.highscore,
            combo: this.gs.comboMultiplier,
            boost: this.gs.boosting,
            slow: this.gs.slowed,
            next: this.gs.nextMechanicInfo(),
            zone: this.gs.env.themeName(this.gs.stats.distance),
          });
        }
        break;
      }
      case 'GAME_OVER':
        this.gs.update(dt, 1, true);
        break;
      case 'MENU':
        this.menuScene.update(dt);
        break;
      case 'PAUSED':
        break; // frozen frame, render only
    }

    this.renderer.render();
    this.input.endFrame();

    if (this.fpsEl) {
      this.fpsFrames++;
      this.fpsTime += dt;
      if (this.fpsTime >= 0.5) {
        this.fpsEl.textContent = `${Math.round(this.fpsFrames / this.fpsTime)} FPS · ${this.renderer.renderer.info.render.calls} calls · rebases ${this.gs.rebases}`;
        this.fpsFrames = 0;
        this.fpsTime = 0;
      }
    }
  };
}
