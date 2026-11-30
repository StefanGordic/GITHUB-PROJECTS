/** Main menu + credits sub-screen. */
import { $, fmt, Screen } from './dom';

export interface MainMenuActions {
  play(): void;
  settings(): void;
  click(): void;
}

export class MainMenu extends Screen {
  private readonly best = $('menu-best');
  private readonly credits = new Screen($('credits-menu'));

  constructor(actions: MainMenuActions) {
    super($('main-menu'));
    $('btn-play').addEventListener('click', () => { actions.click(); actions.play(); });
    $('btn-settings').addEventListener('click', () => { actions.click(); actions.settings(); });
    $('btn-credits').addEventListener('click', () => { actions.click(); this.hide(); this.credits.show(); });
    $('btn-credits-back').addEventListener('click', () => { actions.click(); this.credits.hide(); this.show(); });
  }

  setHighscore(v: number): void {
    this.best.textContent = v > 0 ? `BEST  ${fmt(v)}` : 'NO HIGHSCORE YET';
  }

  hideAll(): void {
    this.hide();
    this.credits.hide();
  }
}
