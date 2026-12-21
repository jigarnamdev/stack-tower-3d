import { SoundManager } from './audio.js';
import { UIController } from './ui.js';
import { StackTowerGame } from './game.js';
import { cgSdk } from './cg-sdk.js';

const canvas = document.getElementById('game-canvas');
const sound = new SoundManager();
const ui = new UIController();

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
    ui.showGameOver(score, bestScore, isNewBest);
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
  sound.playClick();
  ui.setScreen('playing');
  game.restart();
  cgSdk.gameplayStart();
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
ui.buttons.playAgain.addEventListener('click', restartGame);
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
      restartGame();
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
