/** Tiny DOM helpers shared by the UI classes. */
export function $<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} missing in index.html`);
  return el as T;
}

export function show(el: HTMLElement, on = true): void {
  el.classList.toggle('visible', on);
}

/** Restart a CSS animation on an element. */
export function replay(el: HTMLElement, cls: string): void {
  el.classList.remove(cls);
  void el.offsetWidth; // force reflow
  el.classList.add(cls);
}

export const fmt = (n: number): string => Math.floor(n).toLocaleString('en-US');

/** Base class for full-screen menus. */
export class Screen {
  constructor(readonly root: HTMLElement) {}
  show(): void {
    show(this.root, true);
    // focus the first button for keyboard users
    const btn = this.root.querySelector<HTMLButtonElement>('button');
    btn?.focus({ preventScroll: true });
  }
  hide(): void {
    show(this.root, false);
  }
  get visible(): boolean {
    return this.root.classList.contains('visible');
  }
}
