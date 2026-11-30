/**
 * Tiny generic finite state machine.
 *
 * - Transitions are whitelisted (`transitions[from]` = allowed targets), so illegal
 *   jumps such as GAME_OVER → PAUSED are rejected and logged instead of corrupting state.
 * - `onEnter` / `onExit` handlers run synchronously in the order exit(from) → enter(to).
 * - An optional payload is forwarded to handlers (e.g. `{ restart: true }`).
 */
export type Handler<S extends string, P> = (other: S, payload?: P) => void;

export class StateMachine<S extends string, P = unknown> {
  private current: S;
  private readonly enter = new Map<S, Handler<S, P>[]>();
  private readonly exit = new Map<S, Handler<S, P>[]>();
  private busy = false;

  constructor(initial: S, private readonly transitions: Record<S, readonly S[]>) {
    this.current = initial;
  }

  get state(): S {
    return this.current;
  }

  is(s: S): boolean {
    return this.current === s;
  }

  can(to: S): boolean {
    return this.transitions[this.current].includes(to);
  }

  onEnter(state: S, fn: Handler<S, P>): this {
    if (!this.enter.has(state)) this.enter.set(state, []);
    this.enter.get(state)!.push(fn);
    return this;
  }

  onExit(state: S, fn: Handler<S, P>): this {
    if (!this.exit.has(state)) this.exit.set(state, []);
    this.exit.get(state)!.push(fn);
    return this;
  }

  /** Attempts a transition. Returns false if it is not allowed. */
  go(to: S, payload?: P): boolean {
    if (this.busy) {
      console.warn(`[FSM] re-entrant transition to ${to} ignored`);
      return false;
    }
    if (!this.can(to)) {
      console.warn(`[FSM] illegal transition ${this.current} → ${to}`);
      return false;
    }
    this.busy = true;
    const from = this.current;
    this.exit.get(from)?.forEach((fn) => fn(to, payload));
    this.current = to;
    this.enter.get(to)?.forEach((fn) => fn(from, payload));
    this.busy = false;
    return true;
  }
}
