import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Player } from '../src/entities/Player.ts';
import { BIOMES, World, WORLD_CENTER } from '../src/world/World.ts';
import { EcosystemSystem } from '../src/systems/Ecosystem.ts';
import { applyEvolution, canUnlockEvolution, createEvolutionTree } from '../src/systems/Evolution.ts';
import { OrganismManager } from '../src/entities/OrganismManager.ts';

describe('Living Ecosystem Core Simulation', () => {
  it('resolves all 5 biomes and fluid currents across the world', () => {
    const world = new World();
    assert.equal(world.getBiomeAt(WORLD_CENTER, WORLD_CENTER).id, 'capillary_shallows');
    assert.equal(world.getBiomeAt(BIOMES.necrotic_mire.centerX, BIOMES.necrotic_mire.centerY).id, 'necrotic_mire');
    assert.equal(world.getBiomeAt(BIOMES.alveolar_reef.centerX, BIOMES.alveolar_reef.centerY).id, 'alveolar_reef');
    assert.equal(world.getBiomeAt(BIOMES.lymphatic_nexus.centerX, BIOMES.lymphatic_nexus.centerY).id, 'lymphatic_nexus');
    assert.equal(world.getBiomeAt(BIOMES.abyssal_marrow.centerX, BIOMES.abyssal_marrow.centerY).id, 'abyssal_marrow');

    const current = world.getFluidCurrent(WORLD_CENTER, WORLD_CENTER, 1.0);
    assert.ok(Number.isFinite(current.x) && Number.isFinite(current.y));
  });

  it('enforces real gameplay consequences for oxygen, toxicity, and experience', () => {
    const player = new Player(WORLD_CENTER, WORLD_CENTER);
    const biome = BIOMES.necrotic_mire;

    // Hypoxia damages health when oxygen is 0
    player.attrs.oxygen = 0;
    const hpBefore = player.attrs.health;
    player.update(1.0, { moveX: 1, moveY: 0, useAim: false }, biome, 0, 0, 4800);
    assert.ok(player.attrs.health < hpBefore, 'Zero oxygen should drain health');

    // High toxicity damages health
    player.attrs.oxygen = 80;
    player.attrs.toxicity = 90;
    const hpBeforeTox = player.attrs.health;
    player.update(1.0, { moveX: 0, moveY: 0, useAim: false }, biome, 0, 0, 4800);
    assert.ok(player.attrs.health < hpBeforeTox, 'High toxicity should drain health');

    // Leveling up grants evolution points
    const leveled = player.addExperience(150);
    assert.equal(leveled, true);
    assert.equal(player.attrs.level, 2);
    assert.equal(player.attrs.evolutionPoints, 2);
  });

  it('tracks biological consequences in the EcosystemSystem', () => {
    const player = new Player(WORLD_CENTER, WORLD_CENTER);
    const eco = new EcosystemSystem();

    const alertBefore = eco.state.hostImmuneAlert;
    const harmonyBefore = eco.state.ecosystemHarmony;
    const msg = eco.onOrganismConsumed('symbiont_ciliate', player);
    assert.ok(msg && msg.includes('Symbiont'));
    assert.ok(eco.state.hostImmuneAlert > alertBefore);
    assert.ok(eco.state.ecosystemHarmony < harmonyBefore);

    const newBiome = eco.onBiomeEntered('alveolar_reef', player);
    assert.equal(newBiome, true);
    assert.equal(eco.onBiomeEntered('alveolar_reef', player), false);
  });

  it('validates evolution prerequisites and applies stat mutations', () => {
    const player = new Player(WORLD_CENTER, WORLD_CENTER);
    player.attrs.nutrients = 100;
    player.attrs.evolutionPoints = 2;
    const tree = createEvolutionTree();

    const flagella = tree.find((n) => n.id === 'flagella_thrust')!;
    const scrubber = tree.find((n) => n.id === 'oxygen_scrubber')!;

    assert.equal(canUnlockEvolution(scrubber, tree, player), false);
    assert.equal(canUnlockEvolution(flagella, tree, player), true);

    applyEvolution(flagella, player);
    assert.equal(flagella.unlocked, true);
    assert.ok(player.speedMult > 1);
    assert.equal(canUnlockEvolution(scrubber, tree, player), true);
  });

  it('populates distinct organisms and updates them without errors', () => {
    const world = new World();
    const player = new Player(WORLD_CENTER, WORLD_CENTER);
    const mgr = new OrganismManager();
    mgr.populateInitial(world);

    assert.ok(mgr.organisms.length > 100);
    mgr.update(0.1, world, player, 25, 'none', () => {});
    assert.ok(mgr.organisms.every((o) => Number.isFinite(o.x) && Number.isFinite(o.y)));
  });
});
