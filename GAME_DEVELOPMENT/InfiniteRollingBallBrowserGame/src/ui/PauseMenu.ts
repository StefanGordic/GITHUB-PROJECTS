/** Pause overlay (Esc / P). */
import { $, Screen } from './dom';

export interface PauseActions {
  resume(): void;
  restart(): void;
  settings(): void;
  mainMenu(): void;
  click(): void;
}

export class PauseMenu extends Screen {
  constructor(a: PauseActions) {
    super($('pause-menu'));
    $('btn-resume').addEventListener('click', () => { a.click(); a.resume(); });
    $('btn-restart').addEventListener('click', () => { a.click(); a.restart(); });
    $('btn-pause-settings').addEventListener('click', () => { a.click(); a.settings(); });
    $('btn-pause-menu').addEventListener('click', () => { a.click(); a.mainMenu(); });
  }
}
