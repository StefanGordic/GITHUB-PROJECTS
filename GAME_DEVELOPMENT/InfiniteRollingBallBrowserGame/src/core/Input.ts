/**
 * Keyboard input. Tracks held keys and edge-triggered presses.
 *
 * Edge presses are queued until consumed – the fixed physics step may run 0..N times
 * per frame, so the jump press is turned into a short "jump buffer" by the ball instead
 * of being read directly by the physics step.
 */
const LEFT = ['ArrowLeft', 'KeyA'];
const RIGHT = ['ArrowRight', 'KeyD'];
const JUMP = ['Space', 'ArrowUp', 'KeyW'];
const PAUSE = ['Escape', 'KeyP'];
const GAME_KEYS = new Set([...LEFT, ...RIGHT, ...JUMP, 'ArrowDown']);

export class Input {
  private readonly held = new Set<string>();
  private readonly pressed = new Set<string>();
  /** When true (during gameplay), game keys don't scroll the page or activate focused buttons. */
  capture = false;

  constructor() {
    window.addEventListener('keydown', this.onDown);
    window.addEventListener('keyup', this.onUp);
    window.addEventListener('blur', () => this.held.clear());
  }

  private onDown = (e: KeyboardEvent): void => {
    if (this.capture && GAME_KEYS.has(e.code)) e.preventDefault();
    if (!e.repeat) this.pressed.add(e.code);
    this.held.add(e.code);
  };

  private onUp = (e: KeyboardEvent): void => {
    if (this.capture && GAME_KEYS.has(e.code)) e.preventDefault();
    this.held.delete(e.code);
  };

  private any(codes: readonly string[]): boolean {
    for (const c of codes) if (this.held.has(c)) return true;
    return false;
  }

  /** -1 (left) … +1 (right). */
  axis(): number {
    return (this.any(RIGHT) ? 1 : 0) - (this.any(LEFT) ? 1 : 0);
  }

  jumpHeld(): boolean {
    return this.any(JUMP);
  }

  /** Returns true once per physical press of any of the given codes. */
  consume(codes: readonly string[]): boolean {
    let hit = false;
    for (const c of codes) {
      if (this.pressed.has(c)) {
        this.pressed.delete(c);
        hit = true;
      }
    }
    return hit;
  }

  consumeJump(): boolean {
    return this.consume(JUMP);
  }

  consumePause(): boolean {
    return this.consume(PAUSE);
  }

  /** Drop stale presses (called once per frame after everything had a chance to read them). */
  endFrame(): void {
    this.pressed.clear();
  }
}
