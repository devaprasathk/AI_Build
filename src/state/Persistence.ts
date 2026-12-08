import type { BiomeId, OrganismKind, PlayerAttributes } from '../types.ts';

export interface GameSettings {
  muted: boolean;
  volume: number; // 0..1
  reducedMotion: boolean;
  graphicsQuality: 'high' | 'balanced';
  introCompleted: boolean;
}

export interface SavedRunState {
  savedAt: number;
  simTime: number;
  playerX: number;
  playerY: number;
  playerRadius: number;
  attrs: PlayerAttributes;
  unlockedEvolutions: string[];
  hostImmuneAlert: number;
  ecosystemHarmony: number;
  totalConsumed: number;
  symbiontsHelped: number;
  symbiontsHarmed: number;
  biomesVisited: BiomeId[];
  organismsDiscovered: OrganismKind[];
}

const SETTINGS_KEY = 'living_ecosystem_settings_v1';
const SAVE_KEY = 'living_ecosystem_save_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  muted: false,
  volume: 0.75,
  reducedMotion: false,
  graphicsQuality: 'high',
  introCompleted: false,
};

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedRun(): SavedRunState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SavedRunState;
  } catch {
    return null;
  }
}

export function saveRunState(state: SavedRunState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearSavedRun(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore
  }
}
