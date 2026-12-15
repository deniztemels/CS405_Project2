const STATE_BANNERS = {
  intro: 'Get ready',
  paused: 'Paused',
  god: 'God mode',
  godReturn: 'God mode',
};

export class Hud {
  constructor() {
    this.startScreen = document.getElementById('screen-start');
    this.endScreen = document.getElementById('screen-end');
    this.hudBox = document.getElementById('hud');

    this.livesEl = document.getElementById('hud-lives');
    this.scoreEl = document.getElementById('hud-score');
    this.distEl = document.getElementById('hud-dist');
    this.speedEl = document.getElementById('hud-speed');
    this.bannerEl = document.getElementById('banner');

    this.endTitleEl = document.getElementById('end-title');
    this.endTextEl = document.getElementById('end-text');
  }

  show(state) {
    this.startScreen.classList.toggle('hidden', state !== 'start');
    this.endScreen.classList.toggle('hidden', state !== 'gameover' && state !== 'win');
    this.hudBox.classList.toggle('hidden', state === 'start');
  }

  update(game) {
    this.livesEl.textContent = game.lives;
    this.scoreEl.textContent = game.score;
    this.distEl.textContent = Math.round(game.distance);
    this.speedEl.textContent = Math.round(game.speed);
    this.bannerEl.textContent = STATE_BANNERS[game.state] || '';
  }

  end(won, score, time) {
    if (won) {
      this.endTitleEl.textContent = 'You win!';
      this.endTextEl.textContent =
        'You reached the planet in ' + time.toFixed(1) + ' seconds. Score: ' + score;
    } else {
      this.endTitleEl.textContent = 'Game over';
      this.endTextEl.textContent = 'Your ship was destroyed. Score: ' + score;
    }
  }
}
