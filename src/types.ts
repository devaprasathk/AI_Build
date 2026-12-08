export type BiomeId =
  | 'capillary_shallows'
  | 'alveolar_reef'
  | 'necrotic_mire'
  | 'lymphatic_nexus'
  | 'abyssal_marrow';

export interface BiomeConfig {
  id: BiomeId;
  name: string;
  description: string;
  centerX: number;
  centerY: number;
  radius: number;
  bgColor: string;
  accentColor: string;
  glowColor: string;
  viscosity: number; // 0.92 - 0.97
  ambientOxygenRate: number; // passive O2 delta/sec
  ambientToxicityRate: number; // passive tox delta/sec
  dangerLevel: number; // 1 - 5
  currentStrength: number;
}

export type OrganismKind =
  | 'chloroplast_bloom'
  | 'bio_mote'
  | 'symbiont_ciliate'
  | 'toxin_bacterium'
  | 'macrophage'
  | 'stalker_leviathan'
  | 'oxygen_vent'
  | 'waste_cloud'
  | 'catalyst_enzyme';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Organism {
  id: number;
  kind: OrganismKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  health: number;
  maxHealth: number;
  energyValue: number;
  nutrientValue: number;
  oxygenValue: number;
  toxicityValue: number;
  xpValue: number;
  phase: number;
  stateTimer: number;
  stunTimer: number;
  friendlyTimer: number;
  targetId?: number;
  biome: BiomeId;
  dead: boolean;
  /** Used for regrowth or periodic emissions */
  cooldown: number;
  /** Organic shape seed */
  seed: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  glow: boolean;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface PulseWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
}

export interface PlayerAttributes {
  health: number;
  maxHealth: number;
  energy: number;
  maxEnergy: number;
  nutrients: number;
  maxNutrients: number;
  oxygen: number; // 0 - 100
  toxicity: number; // 0 - 100
  adaptation: number; // 0 - 100
  experience: number;
  xpToNext: number;
  level: number;
  evolutionPoints: number;
}

export type EvolutionBranch = 'metabolic' | 'defense' | 'symbiosis';

export interface EvolutionNode {
  id: string;
  name: string;
  branch: EvolutionBranch;
  description: string;
  nutrientCost: number;
  pointCost: number;
  unlocked: boolean;
  requires?: string;
}

export type EcosystemEventType =
  | 'none'
  | 'oxygen_surge'
  | 'pathogen_outbreak'
  | 'immune_sweep'
  | 'nutrient_bloom';

export interface EcosystemState {
  hostImmuneAlert: number; // 0 - 100
  ecosystemHarmony: number; // 0 - 100 (affected by symbiosis vs killing flora/symbionts)
  activeEvent: EcosystemEventType;
  eventTimer: number;
  eventLabel: string;
  totalConsumed: number;
  symbiontsHelped: number;
  symbiontsHarmed: number;
  biomesVisited: Set<BiomeId>;
  organismsDiscovered: Set<OrganismKind>;
}
