import type { GameSettings } from '../state/Persistence.ts';
import { loadSavedRun } from '../state/Persistence.ts';

export interface MainMenuCallbacks {
  onBeginEvolution: () => void;
  onContinueSurvival: () => void;
  onOpenArchive: () => void;
  onReplayIntro: () => void;
  onSettingsChanged: (settings: GameSettings) => void;
}

export class MainMenu {
  private menuEl = document.getElementById('title-screen')!;
  private howToEl = document.getElementById('howto-modal')!;
  private settingsEl = document.getElementById('settings-modal')!;
  private continueBtn = document.getElementById('btn-continue') as HTMLButtonElement;

  private settings: GameSettings;
  private callbacks: MainMenuCallbacks;

  constructor(settings: GameSettings, callbacks: MainMenuCallbacks) {
    this.settings = settings;
    this.callbacks = callbacks;
    this.bindEvents();
    this.syncSettingsUI();
  }

  public show(): void {
    const saved = loadSavedRun();
    this.continueBtn.disabled = !saved;
    this.continueBtn.title = saved
      ? `Resume Level ${saved.attrs.level} survival run`
      : 'No saved survival run found';
    this.menuEl.classList.remove('hidden');
  }

  public hide(): void {
    this.menuEl.classList.add('hidden');
    this.howToEl.classList.add('hidden');
    this.settingsEl.classList.add('hidden');
  }

  private bindEvents(): void {
    document.getElementById('btn-start')!.onclick = () => {
      this.hide();
      this.callbacks.onBeginEvolution();
    };

    this.continueBtn.onclick = () => {
      if (this.continueBtn.disabled) return;
      this.hide();
      this.callbacks.onContinueSurvival();
    };

    document.getElementById('btn-archive')!.onclick = () => {
      this.callbacks.onOpenArchive();
    };

    document.getElementById('btn-howto')!.onclick = () => {
      this.howToEl.classList.remove('hidden');
    };
    document.getElementById('btn-close-howto')!.onclick = () => {
      this.howToEl.classList.add('hidden');
    };

    document.getElementById('btn-settings')!.onclick = () => {
      this.syncSettingsUI();
      this.settingsEl.classList.remove('hidden');
    };
    document.getElementById('btn-close-settings')!.onclick = () => {
      this.settingsEl.classList.add('hidden');
    };

    document.getElementById('btn-replay-intro')!.onclick = () => {
      this.hide();
      this.callbacks.onReplayIntro();
    };

    // Settings controls
    const muteChk = document.getElementById('set-muted') as HTMLInputElement;
    const volSlider = document.getElementById('set-volume') as HTMLInputElement;
    const reducedChk = document.getElementById('set-reduced-motion') as HTMLInputElement;
    const gfxSelect = document.getElementById('set-graphics') as HTMLSelectElement;

    muteChk.onchange = () => {
      this.settings.muted = muteChk.checked;
      this.callbacks.onSettingsChanged({ ...this.settings });
    };
    volSlider.oninput = () => {
      this.settings.volume = Number(volSlider.value) / 100;
      document.getElementById('set-volume-val')!.textContent = `${volSlider.value}%`;
      this.callbacks.onSettingsChanged({ ...this.settings });
    };
    reducedChk.onchange = () => {
      this.settings.reducedMotion = reducedChk.checked;
      this.callbacks.onSettingsChanged({ ...this.settings });
    };
    gfxSelect.onchange = () => {
      this.settings.graphicsQuality = gfxSelect.value === 'balanced' ? 'balanced' : 'high';
      this.callbacks.onSettingsChanged({ ...this.settings });
    };
  }

  private syncSettingsUI(): void {
    (document.getElementById('set-muted') as HTMLInputElement).checked = this.settings.muted;
    const volPct = Math.round(this.settings.volume * 100);
    (document.getElementById('set-volume') as HTMLInputElement).value = String(volPct);
    document.getElementById('set-volume-val')!.textContent = `${volPct}%`;
    (document.getElementById('set-reduced-motion') as HTMLInputElement).checked =
      this.settings.reducedMotion;
    (document.getElementById('set-graphics') as HTMLSelectElement).value =
      this.settings.graphicsQuality;
  }
}
