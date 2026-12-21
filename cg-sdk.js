class CrazyGamesWrapper {
  constructor() {
    this.initialized = false;
    this.available = false;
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
        if (gameSdk.settings && typeof onMuteChange === 'function') {
          onMuteChange(Boolean(gameSdk.settings.muteAudio));
        }
        if (typeof gameSdk.addSettingsChangeListener === 'function' && typeof onMuteChange === 'function') {
          gameSdk.addSettingsChangeListener((settings) => {
            onMuteChange(Boolean(settings && settings.muteAudio));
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
