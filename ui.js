export class UIController {
  constructor() {
    this.hud = document.getElementById('hud');
    this.menuScreen = document.getElementById('menu-screen');
    this.pauseScreen = document.getElementById('pause-screen');
    this.gameoverScreen = document.getElementById('gameover-screen');

    this.scoreDisplay = document.getElementById('score-display');
    this.bestDisplay = document.getElementById('best-display');
    this.menuBestScore = document.getElementById('menu-best-score');
    this.finalScore = document.getElementById('final-score');
    this.gameoverBest = document.getElementById('gameover-best');
    this.newBestBadge = document.getElementById('new-best-badge');

    this.comboBadge = document.getElementById('combo-badge');
    this.comboText = document.getElementById('combo-text');
    this.popupLayer = document.getElementById('score-popup-layer');

    this.sfxButtons = [
      document.getElementById('sfx-btn'),
      document.getElementById('menu-sfx-btn')
    ].filter(Boolean);

    this.musicButtons = [
      document.getElementById('music-btn'),
      document.getElementById('menu-music-btn')
    ].filter(Boolean);

    this.buttons = {
      play: document.getElementById('play-btn'),
      pause: document.getElementById('pause-btn'),
      restart: document.getElementById('restart-btn'),
      resume: document.getElementById('resume-btn'),
      pauseRestart: document.getElementById('pause-restart-btn'),
      pauseMenu: document.getElementById('pause-menu-btn'),
      playAgain: document.getElementById('play-again-btn'),
      continueAd: document.getElementById('continue-ad-btn'),
      menu: document.getElementById('menu-btn')
    };
  }

  setScreen(state) {
    this.menuScreen.classList.remove('active');
    this.pauseScreen.classList.remove('active');
    this.gameoverScreen.classList.remove('active');

    if (state === 'menu') {
      this.hud.classList.add('hidden');
      this.menuScreen.classList.add('active');
    } else if (state === 'playing') {
      this.hud.classList.remove('hidden');
    } else if (state === 'paused') {
      this.hud.classList.remove('hidden');
      this.pauseScreen.classList.add('active');
    } else if (state === 'gameover') {
      this.hud.classList.add('hidden');
      this.gameoverScreen.classList.add('active');
    }
  }

  updateScores(score, bestScore) {
    this.scoreDisplay.textContent = String(score);
    this.bestDisplay.textContent = String(bestScore);
    this.menuBestScore.textContent = String(bestScore);

    this.scoreDisplay.classList.remove('bump');
    void this.scoreDisplay.offsetWidth;
    this.scoreDisplay.classList.add('bump');
    window.setTimeout(() => {
      this.scoreDisplay.classList.remove('bump');
    }, 150);
  }

  updateBestOnly(bestScore) {
    this.bestDisplay.textContent = String(bestScore);
    this.menuBestScore.textContent = String(bestScore);
  }

  updateCombo(combo) {
    if (combo >= 1) {
      this.comboText.textContent = combo > 1 ? `PERFECT x${combo}` : 'PERFECT!';
      this.comboBadge.classList.remove('hidden');
      this.comboBadge.style.animation = 'none';
      void this.comboBadge.offsetWidth;
      this.comboBadge.style.animation = '';
    } else {
      this.comboBadge.classList.add('hidden');
    }
  }

  showScorePopup(points, isPerfect, combo) {
    const el = document.createElement('div');
    el.className = `score-popup${isPerfect ? ' perfect' : ''}`;
    if (isPerfect) {
      el.textContent = combo > 1 ? `+${points} PERFECT x${combo}!` : `+${points} PERFECT!`;
    } else {
      el.textContent = `+${points}`;
    }
    this.popupLayer.appendChild(el);
    window.setTimeout(() => {
      el.remove();
    }, 850);
  }

  showGameOver(score, bestScore, isNewBest, showContinueAd = false) {
    this.finalScore.textContent = String(score);
    this.gameoverBest.textContent = String(bestScore);
    if (isNewBest && score > 0) {
      this.newBestBadge.classList.remove('hidden');
    } else {
      this.newBestBadge.classList.add('hidden');
    }
    if (this.buttons.continueAd) {
      this.buttons.continueAd.classList.toggle('hidden', !showContinueAd);
      this.buttons.continueAd.disabled = false;
      this.buttons.continueAd.textContent = '▶ WATCH AD TO CONTINUE';
    }
    this.updateCombo(0);
    this.setScreen('gameover');
  }

  updateAudioButtons(sfxEnabled, musicEnabled) {
    this.sfxButtons.forEach((btn) => {
      btn.classList.toggle('muted', !sfxEnabled);
      const onIcon = btn.querySelector('.icon-on');
      const offIcon = btn.querySelector('.icon-off');
      if (onIcon && offIcon) {
        onIcon.classList.toggle('hidden', !sfxEnabled);
        offIcon.classList.toggle('hidden', sfxEnabled);
      }
    });

    this.musicButtons.forEach((btn) => {
      btn.classList.toggle('muted', !musicEnabled);
    });
  }
}
