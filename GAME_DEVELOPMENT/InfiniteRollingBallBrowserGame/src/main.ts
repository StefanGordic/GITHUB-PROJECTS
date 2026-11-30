import { Game } from './core/Game';

Game.create().catch((err: unknown) => {
  console.error(err);
  const el = document.getElementById('loading');
  if (el) {
    el.classList.add('visible');
    el.innerHTML = `<div class="panel"><h2>Something went wrong</h2><p>${String(err)}</p><p>WebGL 2 and WebAssembly are required.</p></div>`;
  }
});
