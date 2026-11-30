/**
 * Settings screen. Changes apply live (so you hear the volume change while dragging)
 * and are persisted to localStorage by Game via the onChange callback.
 */
import { $, Screen } from './dom';
import type { Quality, Settings } from '../utils/constants';

export class SettingsMenu extends Screen {
  private readonly master = $<HTMLInputElement>('set-master');
  private readonly music = $<HTMLInputElement>('set-music');
  private readonly sfx = $<HTMLInputElement>('set-sfx');
  private readonly sens = $<HTMLInputElement>('set-sensitivity');
  private readonly qButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-quality]'));
  private onBack: () => void = () => undefined;

  constructor(private settings: Settings, private onChange: (s: Settings) => void, click: () => void) {
    super($('settings-menu'));
    const bindRange = (el: HTMLInputElement, key: 'master' | 'music' | 'sfx' | 'sensitivity', label: string, f: (v: number) => string) => {
      const out = $(label);
      el.addEventListener('input', () => {
        this.settings[key] = Number(el.value) / (key === 'sensitivity' ? 100 : 1);
        out.textContent = f(this.settings[key]);
        this.onChange(this.settings);
      });
    };
    bindRange(this.master, 'master', 'val-master', (v) => `${Math.round(v)}`);
    bindRange(this.music, 'music', 'val-music', (v) => `${Math.round(v)}`);
    bindRange(this.sfx, 'sfx', 'val-sfx', (v) => `${Math.round(v)}`);
    bindRange(this.sens, 'sensitivity', 'val-sensitivity', (v) => `${v.toFixed(2)}×`);
    for (const b of this.qButtons) {
      b.addEventListener('click', () => {
        click();
        this.settings.quality = b.dataset.quality as Quality;
        this.syncQuality();
        this.onChange(this.settings);
      });
    }
    $('btn-settings-back').addEventListener('click', () => { click(); this.onBack(); });
    this.sync();
  }

  /** Open the screen; `back` is where the Back button returns (main menu or pause menu). */
  open(back: () => void): void {
    this.onBack = back;
    this.sync();
    this.show();
  }

  private sync(): void {
    this.master.value = String(this.settings.master);
    this.music.value = String(this.settings.music);
    this.sfx.value = String(this.settings.sfx);
    this.sens.value = String(Math.round(this.settings.sensitivity * 100));
    $('val-master').textContent = `${this.settings.master}`;
    $('val-music').textContent = `${this.settings.music}`;
    $('val-sfx').textContent = `${this.settings.sfx}`;
    $('val-sensitivity').textContent = `${this.settings.sensitivity.toFixed(2)}×`;
    this.syncQuality();
  }

  private syncQuality(): void {
    for (const b of this.qButtons) b.classList.toggle('selected', b.dataset.quality === this.settings.quality);
  }

  /** Esc while settings are open → go back. */
  back(): void {
    this.onBack();
  }
}
