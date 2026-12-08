import type { BiomeId, EcosystemEventType, EcosystemState, OrganismKind } from '../types.ts';
import { Player } from '../entities/Player.ts';

export class EcosystemSystem {
  public state: EcosystemState = {
    hostImmuneAlert: 5,
    ecosystemHarmony: 70,
    activeEvent: 'none',
    eventTimer: 22,
    eventLabel: '',
    totalConsumed: 0,
    symbiontsHelped: 0,
    symbiontsHarmed: 0,
    biomesVisited: new Set<BiomeId>(['capillary_shallows']),
    organismsDiscovered: new Set<OrganismKind>(),
  };

  private eventMessages: Record<EcosystemEventType, string> = {
    none: '',
    oxygen_surge: 'HOST EVENT: Oxygen Surge — Vents & blooms emit rich O2',
    pathogen_outbreak: 'HOST EVENT: Pathogen Outbreak — Toxin-Bacteria multiplying',
    immune_sweep: 'HOST EVENT: Immune Sweep — Macrophages actively patrolling',
    nutrient_bloom: 'HOST EVENT: Nutrient Bloom — Bio-Motes drifting in currents',
  };

  public onOrganismConsumed(kind: OrganismKind, player: Player): string | null {
    this.state.totalConsumed += 1;

    if (kind === 'chloroplast_bloom') {
      // Over-harvesting flora slightly lowers harmony
      this.state.ecosystemHarmony = Math.max(0, this.state.ecosystemHarmony - 1.5);
      return null;
    }

    if (kind === 'symbiont_ciliate') {
      this.state.symbiontsHarmed += 1;
      this.state.ecosystemHarmony = Math.max(0, this.state.ecosystemHarmony - 12);
      this.state.hostImmuneAlert = Math.min(100, this.state.hostImmuneAlert + 18);
      return 'Consequence: Consumed a Symbiont! Host Immune Alert spiked.';
    }

    if (kind === 'toxin_bacterium') {
      // Eliminating pathogens helps the host!
      this.state.ecosystemHarmony = Math.min(100, this.state.ecosystemHarmony + 3);
      this.state.hostImmuneAlert = Math.max(0, this.state.hostImmuneAlert - 4);
      if (player.attrs.toxicity > 70) {
        this.state.hostImmuneAlert = Math.min(100, this.state.hostImmuneAlert + 5);
      }
      return 'Pathogen neutralized — Host Harmony increased.';
    }

    return null;
  }

  public onSymbiontAssisted(): void {
    this.state.symbiontsHelped += 1;
    this.state.ecosystemHarmony = Math.min(100, this.state.ecosystemHarmony + 2);
    this.state.hostImmuneAlert = Math.max(0, this.state.hostImmuneAlert - 2);
  }

  public onBiomeEntered(biome: BiomeId, player: Player): boolean {
    if (!this.state.biomesVisited.has(biome)) {
      this.state.biomesVisited.add(biome);
      player.addExperience(35);
      player.attrs.adaptation = Math.min(100, player.attrs.adaptation + 4);
      return true;
    }
    return false;
  }

  public onOrganismDiscovered(kind: OrganismKind, player: Player): boolean {
    if (!this.state.organismsDiscovered.has(kind)) {
      this.state.organismsDiscovered.add(kind);
      player.addExperience(15);
      return true;
    }
    return false;
  }

  public update(dt: number, player: Player, currentBiome: BiomeId): EcosystemEventType | null {
    // High toxicity draws host immune attention
    if (player.attrs.toxicity > 45) {
      this.state.hostImmuneAlert = Math.min(
        100,
        this.state.hostImmuneAlert + ((player.attrs.toxicity - 40) / 60) * 2.5 * dt
      );
    } else {
      // Calm, clean cells slowly lower immune alert (faster with stealth evolution)
      const decay = 0.85 * (1 + player.stealthFactor);
      this.state.hostImmuneAlert = Math.max(0, this.state.hostImmuneAlert - decay * dt);
    }

    // Lymphatic Nexus naturally elevates alert slightly
    if (currentBiome === 'lymphatic_nexus') {
      this.state.hostImmuneAlert = Math.min(100, this.state.hostImmuneAlert + 0.9 * dt);
    }

    // Periodic Ecosystem Events
    this.state.eventTimer -= dt;
    if (this.state.eventTimer <= 0) {
      if (this.state.activeEvent !== 'none') {
        this.state.activeEvent = 'none';
        this.state.eventLabel = '';
        this.state.eventTimer = 26 + Math.random() * 14;
      } else {
        const events: EcosystemEventType[] = [
          'oxygen_surge',
          'nutrient_bloom',
          'pathogen_outbreak',
          'immune_sweep',
        ];
        const chosen = events[Math.floor(Math.random() * events.length)];
        this.state.activeEvent = chosen;
        this.state.eventLabel = this.eventMessages[chosen];
        this.state.eventTimer = 18;
        return chosen;
      }
    }
    return null;
  }
}
