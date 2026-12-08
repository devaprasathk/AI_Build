import type { BiomeConfig, BiomeId, Vec2 } from '../types.ts';

export const WORLD_SIZE = 4800;
export const WORLD_CENTER = WORLD_SIZE / 2;

export const BIOMES: Record<BiomeId, BiomeConfig> = {
  capillary_shallows: {
    id: 'capillary_shallows',
    name: 'Capillary Shallows',
    description: 'Balanced, oxygen-rich currents ideal for early growth.',
    centerX: WORLD_CENTER,
    centerY: WORLD_CENTER,
    radius: 1050,
    bgColor: '#051026',
    accentColor: '#14f1d9',
    glowColor: 'rgba(20, 241, 217, 0.16)',
    viscosity: 0.945,
    ambientOxygenRate: -0.35,
    ambientToxicityRate: -0.8,
    dangerLevel: 1,
    currentStrength: 18,
  },
  alveolar_reef: {
    id: 'alveolar_reef',
    name: 'Alveolar Reef',
    description: 'Turbulent oxygen vents and symbiotic ciliates.',
    centerX: WORLD_CENTER + 1250,
    centerY: WORLD_CENTER - 950,
    radius: 1050,
    bgColor: '#041630',
    accentColor: '#38e8ff',
    glowColor: 'rgba(56, 232, 255, 0.2)',
    viscosity: 0.955,
    ambientOxygenRate: 1.4,
    ambientToxicityRate: -1.1,
    dangerLevel: 2,
    currentStrength: 34,
  },
  necrotic_mire: {
    id: 'necrotic_mire',
    name: 'Necrotic Mire',
    description: 'Toxic waste clouds and aggressive pathogens.',
    centerX: WORLD_CENTER - 1300,
    centerY: WORLD_CENTER + 1000,
    radius: 1100,
    bgColor: '#120b24',
    accentColor: '#ffb347',
    glowColor: 'rgba(255, 140, 50, 0.16)',
    viscosity: 0.925,
    ambientOxygenRate: -1.5,
    ambientToxicityRate: 2.2,
    dangerLevel: 4,
    currentStrength: 12,
  },
  lymphatic_nexus: {
    id: 'lymphatic_nexus',
    name: 'Lymphatic Nexus',
    description: 'Fast immune highways patrolled by host macrophages.',
    centerX: WORLD_CENTER - 1200,
    centerY: WORLD_CENTER - 1050,
    radius: 1050,
    bgColor: '#150822',
    accentColor: '#ff4f8b',
    glowColor: 'rgba(255, 79, 139, 0.18)',
    viscosity: 0.95,
    ambientOxygenRate: -0.7,
    ambientToxicityRate: -0.4,
    dangerLevel: 4,
    currentStrength: 42,
  },
  abyssal_marrow: {
    id: 'abyssal_marrow',
    name: 'Abyssal Marrow',
    description: 'Deep stem-nutrient core guarded by Stalker Leviathans.',
    centerX: WORLD_CENTER + 1250,
    centerY: WORLD_CENTER + 1100,
    radius: 1150,
    bgColor: '#090418',
    accentColor: '#b66dff',
    glowColor: 'rgba(182, 109, 255, 0.2)',
    viscosity: 0.935,
    ambientOxygenRate: -1.1,
    ambientToxicityRate: 0.8,
    dangerLevel: 5,
    currentStrength: 24,
  },
};

export interface CellularWall {
  x: number;
  y: number;
  radius: number;
  stretchX: number;
  stretchY: number;
  angle: number;
  color: string;
}

export class World {
  public readonly width = WORLD_SIZE;
  public readonly height = WORLD_SIZE;
  public walls: CellularWall[] = [];
  public bgDust: Array<{ x: number; y: number; r: number; depth: number; alpha: number; color: string }> = [];

  constructor() {
    this.generateStructures();
    this.generateParallaxDust();
  }

  private generateStructures(): void {
    // Organic lipid/membrane structures scattered outside the immediate spawn point
    const palette = ['#102b4d', '#16224a', '#1e1640', '#0f334a'];
    let attempts = 0;
    while (this.walls.length < 48 && attempts < 400) {
      attempts++;
      const x = 220 + Math.random() * (this.width - 440);
      const y = 220 + Math.random() * (this.height - 440);
      const distToSpawn = Math.hypot(x - WORLD_CENTER, y - WORLD_CENTER);
      if (distToSpawn < 320) continue;

      const radius = 55 + Math.random() * 85;
      const overlaps = this.walls.some((w) => Math.hypot(w.x - x, w.y - y) < w.radius + radius + 90);
      if (overlaps) continue;

      this.walls.push({
        x,
        y,
        radius,
        stretchX: 0.85 + Math.random() * 0.4,
        stretchY: 0.85 + Math.random() * 0.4,
        angle: Math.random() * Math.PI * 2,
        color: palette[this.walls.length % palette.length],
      });
    }
  }

  private generateParallaxDust(): void {
    const colors = ['#38e8ff', '#14f1d9', '#b66dff', '#39ff9c', '#ff4fd8'];
    for (let i = 0; i < 320; i++) {
      this.bgDust.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        r: 1.2 + Math.random() * 3.2,
        depth: 0.35 + Math.random() * 0.55,
        alpha: 0.12 + Math.random() * 0.35,
        color: colors[i % colors.length],
      });
    }
  }

  public getBiomeAt(x: number, y: number): BiomeConfig {
    let best: BiomeConfig = BIOMES.capillary_shallows;
    let bestScore = Infinity;
    for (const biome of Object.values(BIOMES)) {
      const dist = Math.hypot(x - biome.centerX, y - biome.centerY);
      const normalized = dist / biome.radius;
      if (normalized < bestScore) {
        bestScore = normalized;
        best = biome;
      }
    }
    return best;
  }

  /** Smooth fluid current vector based on position and time */
  public getFluidCurrent(x: number, y: number, time: number): Vec2 {
    const biome = this.getBiomeAt(x, y);
    const angle =
      Math.sin(x * 0.0018 + time * 0.25) * Math.PI +
      Math.cos(y * 0.0018 - time * 0.2) * 1.2;
    return {
      x: Math.cos(angle) * biome.currentStrength,
      y: Math.sin(angle) * biome.currentStrength,
    };
  }
}
