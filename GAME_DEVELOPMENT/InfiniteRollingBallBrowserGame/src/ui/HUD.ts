/**
 * In-game HUD. DOM writes are cached (only touched when the text actually changes),
 * so updating every frame is cheap.
 */
import { $, fmt, replay, show } from './dom';
import type { BonusKind } from '../scenes/GameScene';

export interface HudData {
  speed: number; // m/s
  distance: number;
  score: number;
  highscore: number;
  combo: number;
  boost: boolean;
  slow: boolean;
  next: { title: string; remaining: number } | null;
  zone: string;
}

export class HUD {
  private readonly root = $('hud');
  private readonly dist = $('hud-distance');
  private readonly score = $('hud-score');
  private readonly high = $('hud-highscore');
  private readonly speed = $('hud-speed');
  private readonly speedFill = $('hud-speed-fill');
  private readonly combo = $('hud-combo');
  private readonly status = $('hud-status');
  private readonly next = $('hud-next');
  private readonly zone = $('hud-zone');
  private readonly toastEl = $('toast');
  private readonly countEl = $('countdown');
  private readonly flashEl = $('flash');
  private readonly popups: HTMLElement[] = [];
  private popupIdx = 0;
  private readonly cache = new Map<HTMLElement, string>();
  private toastTimer = 0;
  readonly pauseBtn = $<HTMLButtonElement>('btn-pause');

  constructor() {
    const box = $('popups');
    for (let i = 0; i < 8; i++) {
      const d = document.createElement('div');
      d.className = 'popup';
      box.appendChild(d);
      this.popups.push(d);
    }
  }

  show(): void {
    show(this.root, true);
  }

  hide(): void {
    show(this.root, false);
    this.countdown(null);
  }

  private set(el: HTMLElement, text: string): void {
    if (this.cache.get(el) === text) return;
    this.cache.set(el, text);
    el.textContent = text;
  }

  update(d: HudData): void {
    this.set(this.dist, `${fmt(d.distance)} m`);
    this.set(this.score, fmt(d.score));
    this.set(this.high, fmt(Math.max(d.highscore, d.score)));
    this.set(this.speed, String(Math.round(d.speed * 3.6)));
    this.set(this.zone, d.zone);
    const pct = Math.min(100, (d.speed / 54) * 100).toFixed(1);
    if (this.cache.get(this.speedFill) !== pct) {
      this.cache.set(this.speedFill, pct);
      this.speedFill.style.width = `${pct}%`;
    }
    this.set(this.combo, d.combo > 1 ? `x${d.combo} COMBO` : '');
    this.combo.classList.toggle('active', d.combo > 1);
    this.set(this.status, d.boost ? '⚡ BOOST' : d.slow ? '⚠ SLOW' : '');
    this.status.className = d.boost ? 'boost' : d.slow ? 'slow' : '';
    this.set(this.next, d.next && d.next.remaining > 0 && d.next.remaining < 250 ? `NEXT: ${d.next.title} in ${Math.ceil(d.next.remaining)} m` : '');
    this.root.classList.toggle('beating', d.highscore > 0 && d.score > d.highscore);
  }

  popup(label: string, points: number, kind: BonusKind): void {
    const el = this.popups[this.popupIdx++ % this.popups.length];
    el.textContent = points > 0 ? `${label} +${points}` : label;
    el.dataset.kind = kind;
    el.style.left = `${44 + Math.random() * 12}%`;
    replay(el, 'play');
  }

  toast(title: string, sub: string): void {
    this.toastEl.innerHTML = `<div class="t-title"></div><div class="t-sub"></div>`;
    (this.toastEl.firstElementChild as HTMLElement).textContent = title;
    (this.toastEl.lastElementChild as HTMLElement).textContent = sub;
    replay(this.toastEl, 'play');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('play'), 3200);
  }

  countdown(text: string | null): void {
    if (!text) {
      this.countEl.classList.remove('play');
      return;
    }
    this.countEl.textContent = text;
    this.countEl.classList.toggle('go', text === 'GO!');
    replay(this.countEl, 'play');
  }

  flash(color: string, strength: number): void {
    this.flashEl.style.background = color;
    this.flashEl.style.setProperty('--flash', String(strength));
    replay(this.flashEl, 'play');
  }
}
