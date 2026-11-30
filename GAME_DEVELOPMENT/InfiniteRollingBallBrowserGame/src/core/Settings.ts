/** Settings + highscore persistence (localStorage, guarded – storage can be unavailable). */
import { DEFAULT_SETTINGS, STORAGE_KEYS, type Settings, type Quality } from '../utils/constants';
import { clamp } from '../utils/math';

const QUALITIES: Quality[] = ['low', 'medium', 'high'];

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.settings);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const p = JSON.parse(raw) as Partial<Settings>;
    return {
      master: clamp(Number(p.master ?? DEFAULT_SETTINGS.master), 0, 100),
      music: clamp(Number(p.music ?? DEFAULT_SETTINGS.music), 0, 100),
      sfx: clamp(Number(p.sfx ?? DEFAULT_SETTINGS.sfx), 0, 100),
      quality: QUALITIES.includes(p.quality as Quality) ? (p.quality as Quality) : DEFAULT_SETTINGS.quality,
      sensitivity: clamp(Number(p.sensitivity ?? DEFAULT_SETTINGS.sensitivity), 0.5, 2),
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(s));
  } catch {
    /* storage blocked – settings simply won't persist */
  }
}

export function loadHighscore(): number {
  try {
    const v = Number(localStorage.getItem(STORAGE_KEYS.highscore));
    return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  } catch {
    return 0;
  }
}

export function saveHighscore(v: number): void {
  try {
    localStorage.setItem(STORAGE_KEYS.highscore, String(Math.floor(v)));
  } catch {
    /* ignore */
  }
}
