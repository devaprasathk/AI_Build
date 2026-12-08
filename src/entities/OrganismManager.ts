import type { BiomeId, EcosystemEventType, Organism, OrganismKind } from '../types.ts';
import { BIOMES, World, WORLD_CENTER } from '../world/World.ts';
import { Player } from './Player.ts';

let nextOrganismId = 1;

export class OrganismManager {
  public organisms: Organism[] = [];
  private spawnTimer = 0;

  public populateInitial(world: World): void {
    this.organisms = [];

    // Oxygen vents in every biome (especially Capillary Shallows & Alveolar Reef)
    for (const biome of Object.values(BIOMES)) {
      const ventCount = biome.id === 'alveolar_reef' ? 7 : biome.id === 'capillary_shallows' ? 5 : 3;
      for (let i = 0; i < ventCount; i++) {
        const pos = this.randomPointInBiome(biome.id, world.width);
        this.spawn('oxygen_vent', pos.x, pos.y, biome.id);
      }
    }

    // Guarantee one safe Oxygen Vent & Chloroplast Bloom near spawn
    this.spawn('oxygen_vent', WORLD_CENTER + 170, WORLD_CENTER - 90, 'capillary_shallows');
    this.spawn('chloroplast_bloom', WORLD_CENTER - 140, WORLD_CENTER + 110, 'capillary_shallows');
    this.spawn('symbiont_ciliate', WORLD_CENTER + 90, WORLD_CENTER + 140, 'capillary_shallows');

    // Populate each biome with characteristic ecology
    for (let i = 0; i < 48; i++) this.spawnInBiome('chloroplast_bloom', i < 20 ? 'capillary_shallows' : 'alveolar_reef', world);
    for (let i = 0; i < 65; i++) this.spawnRandom('bio_mote', world);
    for (let i = 0; i < 22; i++) this.spawnInBiome('symbiont_ciliate', i % 2 === 0 ? 'capillary_shallows' : 'alveolar_reef', world);
    for (let i = 0; i < 24; i++) this.spawnInBiome('toxin_bacterium', i < 14 ? 'necrotic_mire' : 'abyssal_marrow', world);
    for (let i = 0; i < 14; i++) this.spawnInBiome('macrophage', i < 9 ? 'lymphatic_nexus' : 'alveolar_reef', world);
    for (let i = 0; i < 8; i++) this.spawnInBiome('stalker_leviathan', 'abyssal_marrow', world);
    for (let i = 0; i < 18; i++) this.spawnInBiome('waste_cloud', 'necrotic_mire', world);
    for (let i = 0; i < 14; i++) this.spawnRandom('catalyst_enzyme', world);
  }

  private randomPointInBiome(biomeId: BiomeId, worldSize: number): { x: number; y: number } {
    const b = BIOMES[biomeId];
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.random() * (b.radius * 0.88);
    const x = Math.max(120, Math.min(worldSize - 120, b.centerX + Math.cos(angle) * dist));
    const y = Math.max(120, Math.min(worldSize - 120, b.centerY + Math.sin(angle) * dist));
    return { x, y };
  }

  private spawnInBiome(kind: OrganismKind, biomeId: BiomeId, world: World): Organism {
    const pos = this.randomPointInBiome(biomeId, world.width);
    return this.spawn(kind, pos.x, pos.y, biomeId);
  }

  private spawnRandom(kind: OrganismKind, world: World): Organism {
    const x = 140 + Math.random() * (world.width - 280);
    const y = 140 + Math.random() * (world.height - 280);
    const biome = world.getBiomeAt(x, y).id;
    return this.spawn(kind, x, y, biome);
  }

  public spawn(kind: OrganismKind, x: number, y: number, biome: BiomeId): Organism {
    const base: Organism = {
      id: nextOrganismId++,
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      radius: 12,
      angle: Math.random() * Math.PI * 2,
      health: 20,
      maxHealth: 20,
      energyValue: 10,
      nutrientValue: 10,
      oxygenValue: 0,
      toxicityValue: 0,
      xpValue: 10,
      phase: Math.random() * Math.PI * 2,
      stateTimer: 1 + Math.random() * 3,
      stunTimer: 0,
      friendlyTimer: 0,
      biome,
      dead: false,
      cooldown: 4 + Math.random() * 6,
      seed: Math.random() * 100,
    };

    switch (kind) {
      case 'chloroplast_bloom':
        base.radius = 22 + Math.random() * 8;
        base.health = base.maxHealth = 30;
        base.energyValue = 16;
        base.nutrientValue = 20;
        base.oxygenValue = 18;
        base.xpValue = 14;
        break;
      case 'bio_mote':
        base.radius = 7 + Math.random() * 4;
        base.health = base.maxHealth = 5;
        base.energyValue = 18;
        base.nutrientValue = 10;
        base.oxygenValue = 4;
        base.xpValue = 6;
        break;
      case 'symbiont_ciliate':
        base.radius = 15;
        base.health = base.maxHealth = 45;
        base.energyValue = 14;
        base.nutrientValue = 18;
        base.oxygenValue = 12;
        base.xpValue = 18;
        break;
      case 'toxin_bacterium':
        base.radius = 15;
        base.health = base.maxHealth = 28;
        base.energyValue = 10;
        base.nutrientValue = 14;
        base.toxicityValue = 14;
        base.xpValue = 22;
        break;
      case 'macrophage':
        base.radius = 28;
        base.health = base.maxHealth = 120;
        base.energyValue = 30;
        base.nutrientValue = 35;
        base.xpValue = 55;
        break;
      case 'stalker_leviathan':
        base.radius = 26;
        base.health = base.maxHealth = 95;
        base.energyValue = 35;
        base.nutrientValue = 42;
        base.xpValue = 65;
        break;
      case 'oxygen_vent':
        base.radius = 34;
        base.health = base.maxHealth = 9999;
        base.oxygenValue = 35;
        base.xpValue = 0;
        break;
      case 'waste_cloud':
        base.radius = 26 + Math.random() * 14;
        base.health = base.maxHealth = 30;
        base.toxicityValue = 16;
        base.stateTimer = 28 + Math.random() * 20;
        break;
      case 'catalyst_enzyme':
        base.radius = 11;
        base.health = base.maxHealth = 10;
        base.energyValue = 26;
        base.nutrientValue = 12;
        base.toxicityValue = -25;
        base.xpValue = 20;
        break;
    }

    this.organisms.push(base);
    return base;
  }

  public update(
    dt: number,
    world: World,
    player: Player,
    hostImmuneAlert: number,
    activeEvent: EcosystemEventType,
    onEmitParticle: (x: number, y: number, color: string, r: number, vx?: number, vy?: number) => void
  ): void {
    // Periodic ecosystem repopulation
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 2.4;
      const motes = this.organisms.filter((o) => o.kind === 'bio_mote').length;
      const blooms = this.organisms.filter((o) => o.kind === 'chloroplast_bloom').length;
      const pathogens = this.organisms.filter((o) => o.kind === 'toxin_bacterium').length;
      const macrophages = this.organisms.filter((o) => o.kind === 'macrophage').length;

      if (motes < (activeEvent === 'nutrient_bloom' ? 90 : 65)) {
        this.spawnRandom('bio_mote', world);
      }
      if (blooms < 46) {
        this.spawnInBiome('chloroplast_bloom', Math.random() < 0.5 ? 'capillary_shallows' : 'alveolar_reef', world);
      }
      if (pathogens < (activeEvent === 'pathogen_outbreak' ? 36 : 24)) {
        this.spawnInBiome('toxin_bacterium', 'necrotic_mire', world);
      }
      const targetMacrophages = 12 + Math.floor(hostImmuneAlert / 12) + (activeEvent === 'immune_sweep' ? 5 : 0);
      if (macrophages < targetMacrophages) {
        this.spawnInBiome('macrophage', 'lymphatic_nexus', world);
      }
    }

    for (const org of this.organisms) {
      if (org.dead) continue;
      org.phase += dt * 3.2;
      if (org.stunTimer > 0) org.stunTimer = Math.max(0, org.stunTimer - dt);
      if (org.friendlyTimer > 0) org.friendlyTimer = Math.max(0, org.friendlyTimer - dt);

      const distToPlayer = Math.hypot(player.x - org.x, player.y - org.y);
      const current = world.getFluidCurrent(org.x, org.y, org.phase * 0.3);

      // Stationary structures
      if (org.kind === 'oxygen_vent') {
        org.cooldown -= dt;
        const rate = activeEvent === 'oxygen_surge' ? 0.45 : 0.9;
        if (org.cooldown <= 0) {
          org.cooldown = rate;
          onEmitParticle(
            org.x + (Math.random() - 0.5) * 24,
            org.y + (Math.random() - 0.5) * 24,
            '#6ee7ff',
            3.5,
            (Math.random() - 0.5) * 20,
            -25 - Math.random() * 20
          );
        }
        // Refill player oxygen when close
        if (distToPlayer < org.radius + player.radius + 55) {
          player.attrs.oxygen = Math.min(100, player.attrs.oxygen + 26 * dt);
        }
        continue;
      }

      if (org.kind === 'waste_cloud') {
        org.vx += current.x * 0.25 * dt;
        org.vy += current.y * 0.25 * dt;
        org.vx *= 0.96;
        org.vy *= 0.96;
        org.x += org.vx * dt;
        org.y += org.vy * dt;
        org.stateTimer -= dt;
        if (org.stateTimer <= 0) org.dead = true;
        continue;
      }

      if (org.kind === 'chloroplast_bloom') {
        org.vx += current.x * 0.15 * dt;
        org.vy += current.y * 0.15 * dt;
        org.vx *= 0.94;
        org.vy *= 0.94;
        org.x += org.vx * dt;
        org.y += org.vy * dt;
        // Periodically photosynthesize a bio_mote
        org.cooldown -= dt;
        if (org.cooldown <= 0 && this.organisms.length < 260) {
          org.cooldown = activeEvent === 'nutrient_bloom' ? 8 : 16;
          if (distToPlayer < 1200) {
            const a = Math.random() * Math.PI * 2;
            this.spawn('bio_mote', org.x + Math.cos(a) * 34, org.y + Math.sin(a) * 34, org.biome);
          }
        }
        if (distToPlayer < org.radius + player.radius + 40) {
          player.attrs.oxygen = Math.min(100, player.attrs.oxygen + 5 * dt);
        }
        continue;
      }

      // Mobile organisms
      let desiredVx = current.x * 0.5;
      let desiredVy = current.y * 0.5;

      if (org.stunTimer <= 0) {
        if (org.kind === 'bio_mote' || org.kind === 'catalyst_enzyme') {
          org.stateTimer -= dt;
          if (org.stateTimer <= 0) {
            org.angle += (Math.random() - 0.5) * 1.8;
            org.stateTimer = 2 + Math.random() * 2;
          }
          desiredVx += Math.cos(org.angle) * 28;
          desiredVy += Math.sin(org.angle) * 28;
        } else if (org.kind === 'symbiont_ciliate') {
          if (distToPlayer < 260 && player.attrs.toxicity < 65) {
            // Orbit gently near player & assist
            const toPlayerAngle = Math.atan2(player.y - org.y, player.x - org.x);
            const orbitAngle = distToPlayer > 75 ? toPlayerAngle : toPlayerAngle + Math.PI * 0.55;
            desiredVx += Math.cos(orbitAngle) * 110;
            desiredVy += Math.sin(orbitAngle) * 110;

            if (distToPlayer < 130) {
              player.attrs.oxygen = Math.min(100, player.attrs.oxygen + 6 * dt);
              const toxClean = player.hasSymbioticBond ? 6.5 : 2.5;
              player.attrs.toxicity = Math.max(0, player.attrs.toxicity - toxClean * dt);
              if (player.hasSymbioticBond) {
                player.attrs.health = Math.min(player.attrs.maxHealth, player.attrs.health + 2.8 * dt);
              }
            }
          } else {
            org.stateTimer -= dt;
            if (org.stateTimer <= 0) {
              org.angle += (Math.random() - 0.5) * 2.2;
              org.stateTimer = 1.8 + Math.random() * 2.2;
            }
            desiredVx += Math.cos(org.angle) * 85;
            desiredVy += Math.sin(org.angle) * 85;
          }
        } else if (org.kind === 'toxin_bacterium') {
          const aggroRange = activeEvent === 'pathogen_outbreak' ? 380 : 280;
          if (distToPlayer < aggroRange) {
            const a = Math.atan2(player.y - org.y, player.x - org.x);
            desiredVx = Math.cos(a) * 185;
            desiredVy = Math.sin(a) * 185;
          } else {
            org.stateTimer -= dt;
            if (org.stateTimer <= 0) {
              org.angle += (Math.random() - 0.5) * 2.5;
              org.stateTimer = 1.2 + Math.random() * 1.5;
            }
            desiredVx += Math.cos(org.angle) * 95;
            desiredVy += Math.sin(org.angle) * 95;
          }
        } else if (org.kind === 'macrophage') {
          // Immune cell detection scales with Host Immune Alert & player toxicity, reduced by stealth
          const baseRange = 260 + hostImmuneAlert * 3.2 + player.attrs.toxicity * 2.2;
          const detectRange = baseRange * (1 - player.stealthFactor);
          const chasing = distToPlayer < detectRange && (hostImmuneAlert > 15 || player.attrs.toxicity > 25 || distToPlayer < 190);
          if (chasing) {
            const a = Math.atan2(player.y - org.y, player.x - org.x);
            const speed = 195 + hostImmuneAlert * 0.75;
            desiredVx = Math.cos(a) * speed;
            desiredVy = Math.sin(a) * speed;
          } else {
            org.stateTimer -= dt;
            if (org.stateTimer <= 0) {
              org.angle += (Math.random() - 0.5) * 1.6;
              org.stateTimer = 2 + Math.random() * 2.5;
            }
            desiredVx += Math.cos(org.angle) * 90;
            desiredVy += Math.sin(org.angle) * 90;
          }
        } else if (org.kind === 'stalker_leviathan') {
          if (distToPlayer < 420) {
            const a = Math.atan2(player.y - org.y, player.x - org.x);
            const lunge = Math.sin(org.phase * 1.5) > 0.65 ? 310 : 205;
            desiredVx = Math.cos(a) * lunge;
            desiredVy = Math.sin(a) * lunge;
          } else {
            org.stateTimer -= dt;
            if (org.stateTimer <= 0) {
              org.angle += (Math.random() - 0.5) * 1.4;
              org.stateTimer = 2.4 + Math.random() * 2;
            }
            desiredVx += Math.cos(org.angle) * 120;
            desiredVy += Math.sin(org.angle) * 120;
          }
        }
      }

      org.vx += (desiredVx - org.vx) * Math.min(1, dt * 3.5);
      org.vy += (desiredVy - org.vy) * Math.min(1, dt * 3.5);
      org.x += org.vx * dt;
      org.y += org.vy * dt;

      if (Math.hypot(org.vx, org.vy) > 8) {
        const targetAngle = Math.atan2(org.vy, org.vx);
        const diff = Math.atan2(Math.sin(targetAngle - org.angle), Math.cos(targetAngle - org.angle));
        org.angle += diff * Math.min(1, dt * 6);
      }

      // Keep inside world bounds
      const m = org.radius + 40;
      if (org.x < m) { org.x = m; org.vx = Math.abs(org.vx); }
      if (org.x > world.width - m) { org.x = world.width - m; org.vx = -Math.abs(org.vx); }
      if (org.y < m) { org.y = m; org.vy = Math.abs(org.vy); }
      if (org.y > world.height - m) { org.y = world.height - m; org.vy = -Math.abs(org.vy); }
    }

    // Prune dead organisms
    if (this.organisms.some((o) => o.dead)) {
      this.organisms = this.organisms.filter((o) => !o.dead);
    }
  }
}
