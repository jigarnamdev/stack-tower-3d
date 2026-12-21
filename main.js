import { SoundManager } from './audio.js';
import { UIController } from './ui.js';
import { StackTowerGame } from './game.js';
import { cgSdk } from './cg-sdk.js';

const canvas = document.getElementById('game-canvas');
const sound = new SoundManager();
const ui = new UIController();
let gamesSinceMidgameAd = 0;
let adInProgress = false;

// Initialize CrazyGames SDK v3 (gracefully no-ops outside CrazyGames)
cgSdk.init((muted) => {
  sound.setPlatformMuted(muted);
  ui.updateAudioButtons(sound.isSfxActive(), sound.isMusicActive());
});

const game = new StackTowerGame(canvas, sound, {
  onScoreChange: (score, bestScore, points, isPerfect, combo) => {
    ui.updateScores(score, bestScore);
    if (points) {
      ui.showScorePopup(points, isPerfect, combo);
    }
    if (isPerfect && combo === 5) {
      cgSdk.happytime();
    }
  },
  onComboChange: (combo) => {
    ui.updateCombo(combo);
  },
  onGameOver: (score, bestScore, isNewBest) => {
    cgSdk.gameplayStop();
    if (isNewBest && score > 0) {
      cgSdk.happytime();
    }
    const canOfferRewardAd = cgSdk.isAdSupported() && game.canContinueWithAd();
    ui.showGameOver(score, bestScore, isNewBest, canOfferRewardAd);
  }
});

// Initialize UI state
ui.updateBestOnly(game.bestScore);
ui.updateAudioButtons(sound.isSfxActive(), sound.isMusicActive());
ui.setScreen('menu');

function startGame() {
  sound.playClick();
  ui.setScreen('playing');
  game.start();
  cgSdk.gameplayStart();
}

function pauseGame() {
  if (game.state !== 'playing') return;
  sound.playClick();
  game.pause();
  cgSdk.gameplayStop();
  ui.setScreen('paused');
}

function resumeGame() {
  if (game.state !== 'paused') return;
  sound.playClick();
  ui.setScreen('playing');
  game.resume();
  cgSdk.gameplayStart();
}

function restartGame() {
  if (adInProgress) return;
  sound.playClick();
  ui.setScreen('playing');
  game.restart();
  cgSdk.gameplayStart();
}

function playAgainWithAdCheck() {
  if (adInProgress) return;
  gamesSinceMidgameAd += 1;
  if (cgSdk.isAdSupported() && gamesSinceMidgameAd >= 2) {
    gamesSinceMidgameAd = 0;
    adInProgress = true;
    ui.buttons.playAgain.disabled = true;
    cgSdk.requestAd('midgame', {
      onStarted: () => {
        sound.setPlatformMuted(true);
      },
      onFinished: () => {
        adInProgress = false;
        ui.buttons.playAgain.disabled = false;
        sound.setPlatformMuted(cgSdk.platformMuted);
        restartGame();
      },
      onError: () => {
        adInProgress = false;
        ui.buttons.playAgain.disabled = false;
        sound.setPlatformMuted(cgSdk.platformMuted);
        restartGame();
      }
    });
    return;
  }
  restartGame();
}

function continueWithRewardedAd() {
  if (adInProgress || !game.canContinueWithAd()) return;
  sound.playClick();
  adInProgress = true;
  ui.buttons.continueAd.disabled = true;
  ui.buttons.continueAd.textContent = 'LOADING AD...';

  cgSdk.requestAd('rewarded', {
    onStarted: () => {
      sound.setPlatformMuted(true);
    },
    onFinished: () => {
      adInProgress = false;
      sound.setPlatformMuted(cgSdk.platformMuted);
      if (game.continueAfterAd()) {
        ui.setScreen('playing');
        cgSdk.gameplayStart();
      }
    },
    onError: () => {
      adInProgress = false;
      sound.setPlatformMuted(cgSdk.platformMuted);
      ui.buttons.continueAd.disabled = false;
      ui.buttons.continueAd.textContent = 'AD UNAVAILABLE';
    }
  });
}

function goToMenu() {
  sound.playClick();
  game.returnToMenu();
  cgSdk.gameplayStop();
  ui.setScreen('menu');
}

// Button bindings
ui.buttons.play.addEventListener('click', startGame);
ui.buttons.pause.addEventListener('click', pauseGame);
ui.buttons.restart.addEventListener('click', restartGame);
ui.buttons.resume.addEventListener('click', resumeGame);
ui.buttons.pauseRestart.addEventListener('click', restartGame);
ui.buttons.pauseMenu.addEventListener('click', goToMenu);
ui.buttons.playAgain.addEventListener('click', playAgainWithAdCheck);
ui.buttons.continueAd.addEventListener('click', continueWithRewardedAd);
ui.buttons.menu.addEventListener('click', goToMenu);

ui.sfxButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    sound.toggleSfx();
    ui.updateAudioButtons(sound.isSfxActive(), sound.isMusicActive());
  });
});

ui.musicButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    sound.toggleMusic();
    ui.updateAudioButtons(sound.isSfxActive(), sound.isMusicActive());
  });
});

// Prevent HUD/modal pointer events from placing a block
document.querySelectorAll('.icon-btn, .btn').forEach((el) => {
  el.addEventListener('pointerdown', (e) => e.stopPropagation());
});

// Primary gameplay controls: pointerdown on canvas (works for mouse & touch)
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
  if (game.state === 'playing') {
    game.placeBlock();
  }
});

// Keyboard controls: Spacebar to drop, Escape/P to pause
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    if (e.repeat) return;
    if (game.state === 'playing') {
      game.placeBlock();
    } else if (game.state === 'menu') {
      startGame();
    } else if (game.state === 'gameover') {
      playAgainWithAdCheck();
    }
  } else if (e.code === 'Escape' || e.code === 'KeyP') {
    if (game.state === 'playing') {
      pauseGame();
    } else if (game.state === 'paused') {
      resumeGame();
    }
  }
});

window.addEventListener('resize', () => {
  game.resize();
});
