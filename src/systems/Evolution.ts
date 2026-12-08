import type { EvolutionNode } from '../types.ts';
import { Player } from '../entities/Player.ts';

export function createEvolutionTree(): EvolutionNode[] {
  return [
    // Metabolic Branch
    {
      id: 'flagella_thrust',
      name: 'Flagella Thrust',
      branch: 'metabolic',
      description: '+18% movement speed and stronger Flagella Dash.',
      nutrientCost: 25,
      pointCost: 1,
      unlocked: false,
    },
    {
      id: 'oxygen_scrubber',
      name: 'Oxygen Scrubber',
      branch: 'metabolic',
      description: '+35% oxygen efficiency; survive longer in hypoxic zones.',
      nutrientCost: 45,
      pointCost: 1,
      unlocked: false,
      requires: 'flagella_thrust',
    },
    {
      id: 'mitotic_core',
      name: 'Mitotic Core',
      branch: 'metabolic',
      description: '-25% energy consumption and +30 Max Energy.',
      nutrientCost: 70,
      pointCost: 2,
      unlocked: false,
      requires: 'oxygen_scrubber',
    },

    // Defense & Adaptation Branch
    {
      id: 'toxin_filter',
      name: 'Toxin Filter',
      branch: 'defense',
      description: '+35% toxicity resistance and +10 Adaptation.',
      nutrientCost: 25,
      pointCost: 1,
      unlocked: false,
    },
    {
      id: 'thick_membrane',
      name: 'Thickened Membrane',
      branch: 'defense',
      description: '+25 Max Health and cellular armor plates (-12% damage per plate).',
      nutrientCost: 50,
      pointCost: 1,
      unlocked: false,
      requires: 'toxin_filter',
    },
    {
      id: 'stealth_glow',
      name: 'Camouflage Bioluminescence',
      branch: 'defense',
      description: 'Reduces Macrophage detection range by 40% and +15 Adaptation.',
      nutrientCost: 75,
      pointCost: 2,
      unlocked: false,
      requires: 'thick_membrane',
    },

    // Symbiosis & Bio-Abilities Branch
    {
      id: 'pulse_resonator',
      name: 'Resonant Bio-Pulse',
      branch: 'symbiosis',
      description: 'Bio-Pulse [E] stuns pathogens and pushes back immune cells.',
      nutrientCost: 30,
      pointCost: 1,
      unlocked: false,
    },
    {
      id: 'symbiotic_bond',
      name: 'Symbiotic Bond',
      branch: 'symbiosis',
      description: 'Nearby Symbiont Ciliates actively heal you and cleanse toxicity.',
      nutrientCost: 55,
      pointCost: 1,
      unlocked: false,
      requires: 'pulse_resonator',
    },
    {
      id: 'apex_organelles',
      name: 'Apex Organelles',
      branch: 'symbiosis',
      description: '+25 Max Health, +20% speed, and +15 Adaptation.',
      nutrientCost: 85,
      pointCost: 2,
      unlocked: false,
      requires: 'symbiotic_bond',
    },
  ];
}

export function canUnlockEvolution(
  node: EvolutionNode,
  tree: EvolutionNode[],
  player: Player
): boolean {
  if (node.unlocked) return false;
  if (player.attrs.evolutionPoints < node.pointCost) return false;
  if (player.attrs.nutrients < node.nutrientCost) return false;
  if (node.requires) {
    const req = tree.find((n) => n.id === node.requires);
    if (!req || !req.unlocked) return false;
  }
  return true;
}

export function applyEvolution(node: EvolutionNode, player: Player): void {
  node.unlocked = true;
  player.attrs.evolutionPoints -= node.pointCost;
  player.attrs.nutrients -= node.nutrientCost;

  switch (node.id) {
    case 'flagella_thrust':
      player.speedMult += 0.18;
      break;
    case 'oxygen_scrubber':
      player.oxygenEfficiency += 0.35;
      break;
    case 'mitotic_core':
      player.energyCostMult *= 0.75;
      player.attrs.maxEnergy += 30;
      player.attrs.energy = Math.min(player.attrs.maxEnergy, player.attrs.energy + 30);
      break;
    case 'toxin_filter':
      player.toxinResistance += 0.35;
      player.attrs.adaptation = Math.min(100, player.attrs.adaptation + 10);
      break;
    case 'thick_membrane':
      player.attrs.maxHealth += 25;
      player.attrs.health = Math.min(player.attrs.maxHealth, player.attrs.health + 25);
      player.armorPlates += 1;
      break;
    case 'stealth_glow':
      player.stealthFactor = 0.4;
      player.attrs.adaptation = Math.min(100, player.attrs.adaptation + 15);
      break;
    case 'pulse_resonator':
      player.hasPulseStun = true;
      break;
    case 'symbiotic_bond':
      player.hasSymbioticBond = true;
      break;
    case 'apex_organelles':
      player.attrs.maxHealth += 25;
      player.attrs.health = Math.min(player.attrs.maxHealth, player.attrs.health + 25);
      player.speedMult += 0.2;
      player.attrs.adaptation = Math.min(100, player.attrs.adaptation + 15);
      break;
  }
}
