/** Game over screen with run statistics and the NEW HIGHSCORE banner. */
import { $, fmt, Screen } from './dom';
import type { RunStats } from '../scenes/GameScene';

export interface GameOverActions {
  again(): void;
  menu(): void;
  click(): void;
}

export class GameOverScreen extends Screen {
  constructor(a: GameOverActions) {
    super($('gameover-menu'));
    $('btn-again').addEventListener('click', () => { a.click(); a.again(); });
    $('btn-gameover-menu').addEventListener('click', () => { a.click(); a.menu(); });
  }

  showStats(s: RunStats, highscore: number, isNew: boolean): void {
    $('go-title').textContent = s.cause === 'fall' ? 'YOU FELL' : 'CRASHED';
    $('go-score').textContent = fmt(s.score);
    $('go-high').textContent = fmt(highscore);
    $('go-new').classList.toggle('visible', isNew);
    $('go-distance').textContent = `${fmt(s.distance)} m`;
    $('go-bonus').textContent = `+${fmt(s.bonus)}`;
    $('go-obstacles').textContent = fmt(s.obstacles);
    $('go-near').textContent = fmt(s.nearMisses);
    $('go-gems').textContent = fmt(s.gems);
    $('go-speed').textContent = `${Math.round(s.maxSpeed * 3.6)} km/h`;
    $('go-time').textContent = `${s.time.toFixed(1)} s`;
    this.show();
  }
}
