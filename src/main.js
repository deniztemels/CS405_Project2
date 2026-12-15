import { Game } from './game.js';

const container = document.getElementById('app');
const loadingEl = document.getElementById('loading');

const game = new Game(container);
game.init().catch((err) => {
  console.error(err);
  if (loadingEl) {
    loadingEl.textContent = 'Error: ' + err.message;
  }
});
