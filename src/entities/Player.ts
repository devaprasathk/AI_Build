import type { BiomeConfig, PlayerAttributes } from '../types.ts';

export interface PlayerInput {
  moveX: number;
  moveY: number;
  aimX?: number;
  aimY?: number;
  useAim: boolean;
}

export class Player {
  public x: number;
  public y: number;
  public vx = 0;
  public vy = 0;
  public angle = 0;
  public radius = 19;
  public baseSpeed = 340;
  public phase = 0;
  public hurtFlash = 0;
  public glowIntensity = 1;

  // Cooldowns (seconds)
  public dashCooldown = 0;
  public pulseCooldown = 0;
  public purgeCooldown = 0;
  public healCooldown = 0;

  // Evolution modifiers
  public speedMult = 1;
  public energyCostMult = 1;
  public oxygenEfficiency = 1;
  public toxinResistance = 0; // 0..0.85
  public stealthFactor = 0; // reduces immune detection
  public hasPulseStun = false;
  public hasSymbioticBond = false;
  public armorPlates = 0;

  public attrs: PlayerAttributes = {
    health: 100,
    maxHealth: 100,
    energy: 100,
    maxEnergy: 100,
    nutrients: 30,
    maxNutrients: 150,
    oxygen: 100,
    toxicity: 0,
    adaptation: 10,
    experience: 0,
    xpToNext: 100,
    level: 1,
    evolutionPoints: 1, // Start with 1 point so player can explore evolution early
  };

  constructor(startX: number, startY: number) {
    this.x = startX;
    this.y = startY;
  }

  public getStageName(): string {
    if (this.attrs.level >= 7) return 'APEX BIO-SYNTH';
    if (this.attrs.level >= 5) return 'SYMBIOTIC EUKARYOTE';
    if (this.attrs.level >= 3) return 'EVOLVED FLAGELLATE';
    return 'PROTO-CELL';
  }

  public addExperience(amount: number): boolean {
    this.attrs.experience += amount;
    let leveledUp = false;
    while (this.attrs.experience >= this.attrs.xpToNext) {
      this.attrs.experience -= this.attrs.xpToNext;
      this.attrs.level += 1;
      this.attrs.evolutionPoints += 1;
      this.attrs.maxHealth += 15;
      this.attrs.health = Math.min(this.attrs.maxHealth, this.attrs.health + 25);
      this.attrs.maxEnergy += 12;
      this.attrs.maxNutrients += 25;
      this.attrs.adaptation = Math.min(100, this.attrs.adaptation + 5);
      this.attrs.xpToNext = Math.round(this.attrs.xpToNext * 1.45);
      this.radius = Math.min(34, 19 + (this.attrs.level - 1) * 1.6);
      leveledUp = true;
    }
    return leveledUp;
  }

  public takeDamage(rawDamage: number): number {
    const armorMitigation = Math.min(0.45, this.armorPlates * 0.12);
    const adaptMitigation = (this.attrs.adaptation / 100) * 0.2;
    const dmg = Math.max(1, rawDamage * (1 - armorMitigation - adaptMitigation));
    this.attrs.health = Math.max(0, this.attrs.health - dmg);
    this.hurtFlash = 0.35;
    return dmg;
  }

  public update(
    dt: number,
    input: PlayerInput,
    biome: BiomeConfig,
    currentX: number,
    currentY: number,
    worldSize: number
  ): { deathReason: string | null } {
    this.phase += dt * 4.5;
    if (this.hurtFlash > 0) this.hurtFlash = Math.max(0, this.hurtFlash - dt);

    // Cooldowns
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.pulseCooldown > 0) this.pulseCooldown = Math.max(0, this.pulseCooldown - dt);
    if (this.purgeCooldown > 0) this.purgeCooldown = Math.max(0, this.purgeCooldown - dt);
    if (this.healCooldown > 0) this.healCooldown = Math.max(0, this.healCooldown - dt);

    // Metabolic efficiency from oxygen
    const oxygenFactor = 0.45 + 0.55 * (this.attrs.oxygen / 100);
    const energyFactor = this.attrs.energy > 5 ? 1 : 0.62;
    const effectiveSpeed = this.baseSpeed * this.speedMult * oxygenFactor * energyFactor;

    // Movement acceleration & fluid inertia
    const inputLen = Math.hypot(input.moveX, input.moveY);
    const nx = inputLen > 0 ? input.moveX / inputLen : 0;
    const ny = inputLen > 0 ? input.moveY / inputLen : 0;

    const accel = 950;
    this.vx += (nx * effectiveSpeed - this.vx) * Math.min(1, (accel / effectiveSpeed) * dt);
    this.vy += (ny * effectiveSpeed - this.vy) * Math.min(1, (accel / effectiveSpeed) * dt);

    // Apply environmental fluid current & viscosity resistance
    this.vx += currentX * dt * 0.45;
    this.vy += currentY * dt * 0.45;
    const damping = Math.pow(biome.viscosity, dt * 60);
    this.vx *= damping;
    this.vy *= damping;

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // World boundary soft containment
    const margin = this.radius + 30;
    if (this.x < margin) { this.x = margin; this.vx = Math.abs(this.vx) * 0.5; }
    if (this.x > worldSize - margin) { this.x = worldSize - margin; this.vx = -Math.abs(this.vx) * 0.5; }
    if (this.y < margin) { this.y = margin; this.vy = Math.abs(this.vy) * 0.5; }
    if (this.y > worldSize - margin) { this.y = worldSize - margin; this.vy = -Math.abs(this.vy) * 0.5; }

    // Smooth turning toward movement or mouse aim
    let targetAngle = this.angle;
    if (input.useAim && input.aimX !== undefined && input.aimY !== undefined) {
      targetAngle = Math.atan2(input.aimY - this.y, input.aimX - this.x);
    } else if (Math.hypot(this.vx, this.vy) > 15) {
      targetAngle = Math.atan2(this.vy, this.vx);
    }
    const angleDiff = Math.atan2(Math.sin(targetAngle - this.angle), Math.cos(targetAngle - this.angle));
    this.angle += angleDiff * Math.min(1, dt * 10);

    // Energy consumption & passive metabolic regeneration
    const speedRatio = Math.min(1.5, Math.hypot(this.vx, this.vy) / this.baseSpeed);
    const metabolicDrain = (1.1 + speedRatio * 2.4) * this.energyCostMult * (2 - oxygenFactor) * dt;
    this.attrs.energy = Math.max(0, this.attrs.energy - metabolicDrain);

    // Nutrients slowly convert into baseline energy if energy is low
    if (this.attrs.energy < this.attrs.maxEnergy * 0.75 && this.attrs.nutrients > 1) {
      const convert = Math.min(this.attrs.nutrients, 2.2 * dt);
      this.attrs.nutrients -= convert;
      this.attrs.energy = Math.min(this.attrs.maxEnergy, this.attrs.energy + convert * 2.8);
    }

    // Oxygen dynamics
    const o2Delta = (biome.ambientOxygenRate - speedRatio * 0.55) / this.oxygenEfficiency;
    this.attrs.oxygen = Math.max(0, Math.min(100, this.attrs.oxygen + o2Delta * dt));

    // Toxicity dynamics (mitigated by adaptation & toxin resistance)
    const resist = Math.min(0.85, this.toxinResistance + (this.attrs.adaptation / 100) * 0.35);
    const toxDelta =
      biome.ambientToxicityRate > 0
        ? biome.ambientToxicityRate * (1 - resist)
        : biome.ambientToxicityRate * (1 + resist * 0.5);
    this.attrs.toxicity = Math.max(0, Math.min(100, this.attrs.toxicity + toxDelta * dt));

    // Adaptation grows slowly when surviving in harsher biomes
    if (biome.dangerLevel >= 2 && this.attrs.health > 25) {
      this.attrs.adaptation = Math.min(100, this.attrs.adaptation + biome.dangerLevel * 0.14 * dt);
    }

    // Bioluminescent glow reflects energy
    this.glowIntensity = 0.45 + 0.55 * (this.attrs.energy / this.attrs.maxEnergy);

    // Health consequences from hypoxia, toxicity, or passive healing
    let deathReason: string | null = null;

    if (this.attrs.oxygen <= 0) {
      this.attrs.health = Math.max(0, this.attrs.health - 6.5 * dt);
      if (this.attrs.health <= 0) deathReason = 'Cellular hypoxia — ran out of oxygen.';
    }

    if (this.attrs.toxicity >= 60) {
      const toxDamage = ((this.attrs.toxicity - 55) / 45) * 7.5 * (1 - resist * 0.5);
      this.attrs.health = Math.max(0, this.attrs.health - toxDamage * dt);
      if (this.attrs.health <= 0) deathReason = 'Severe toxicosis — cellular membrane dissolved.';
    }

    // Gentle passive healing when well-fed, oxygenated, and low toxicity
    if (
      this.attrs.health > 0 &&
      this.attrs.health < this.attrs.maxHealth &&
      this.attrs.nutrients > 20 &&
      this.attrs.oxygen > 45 &&
      this.attrs.toxicity < 35
    ) {
      this.attrs.health = Math.min(this.attrs.maxHealth, this.attrs.health + 1.4 * dt);
      this.attrs.nutrients = Math.max(0, this.attrs.nutrients - 0.35 * dt);
    }

    return { deathReason };
  }
}
