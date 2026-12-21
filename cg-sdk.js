class CrazyGamesWrapper {
  constructor() {
    this.initialized = false;
    this.available = false;
    this.platformMuted = false;
  }

  async init(onMuteChange) {
    if (!window.CrazyGames || !window.CrazyGames.SDK) {
      return false;
    }

    try {
      await window.CrazyGames.SDK.init();
      this.initialized = true;
      this.available = true;

      const gameSdk = window.CrazyGames.SDK.game;
      if (gameSdk) {
        if (gameSdk.settings) {
          this.platformMuted = Boolean(gameSdk.settings.muteAudio);
          if (typeof onMuteChange === 'function') {
            onMuteChange(this.platformMuted);
          }
        }
        if (typeof gameSdk.addSettingsChangeListener === 'function') {
          gameSdk.addSettingsChangeListener((settings) => {
            this.platformMuted = Boolean(settings && settings.muteAudio);
            if (typeof onMuteChange === 'function') {
              onMuteChange(this.platformMuted);
            }
          });
        }
      }
      return true;
    } catch {
      this.initialized = false;
      this.available = false;
      return false;
    }
  }

  isAdSupported() {
    return Boolean(this.initialized && window.CrazyGames && window.CrazyGames.SDK && window.CrazyGames.SDK.ad);
  }

  requestAd(type, { onStarted, onFinished, onError } = {}) {
    if (!this.isAdSupported()) {
      onError?.();
      return;
    }

    try {
      window.CrazyGames.SDK.ad.requestAd(type, {
        adStarted: () => {
          onStarted?.();
        },
        adFinished: () => {
          onFinished?.();
        },
        adError: () => {
          onError?.();
        }
      });
    } catch {
      onError?.();
    }
  }

  gameplayStart() {
    if (!this.initialized) return;
    try {
      window.CrazyGames.SDK.game.gameplayStart();
    } catch {}
  }

  gameplayStop() {
    if (!this.initialized) return;
    try {
      window.CrazyGames.SDK.game.gameplayStop();
    } catch {}
  }

  happytime() {
    if (!this.initialized) return;
    try {
      window.CrazyGames.SDK.game.happytime();
    } catch {}
  }
}

export const cgSdk = new CrazyGamesWrapper();
