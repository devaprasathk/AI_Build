import type { BiomeConfig, EcosystemState, EvolutionBranch, EvolutionNode } from '../types.ts';
import { Player } from '../entities/Player.ts';
import { applyEvolution, canUnlockEvolution } from '../systems/Evolution.ts';

export class HUD {
  private toastLogEl = document.getElementById('toast-log')!;
  private evoGridEl = document.getElementById('evo-grid')!;

  public pushToast(message: string): void {
    const item = document.createElement('div');
    item.className = 'toast-item';
    item.textContent = message;
    this.toastLogEl.prepend(item);
    while (this.toastLogEl.children.length > 3) {
      this.toastLogEl.lastElementChild?.remove();
    }
    setTimeout(() => item.remove(), 4200);
  }

  public update(
    player: Player,
    biome: BiomeConfig,
    eco: EcosystemState,
    elapsedSeconds: number
  ): void {
    const a = player.attrs;
    document.getElementById('hud-stage')!.textContent = player.getStageName();
    document.getElementById('hud-level')!.textContent = `LVL ${a.level}`;

    this.setBar('health', a.health, a.maxHealth, `${Math.ceil(a.health)}/${a.maxHealth}`);
    this.setBar('energy', a.energy, a.maxEnergy, `${Math.ceil(a.energy)}/${a.maxEnergy}`);
    this.setBar('nutrients', a.nutrients, a.maxNutrients, `${Math.floor(a.nutrients)}/${a.maxNutrients}`);
    this.setBar('oxygen', a.oxygen, 100, `${Math.round(a.oxygen)}%`);
    this.setBar('toxicity', a.toxicity, 100, `${Math.round(a.toxicity)}%`);
    this.setBar('adaptation', a.adaptation, 100, `${Math.round(a.adaptation)}%`);
    this.setBar('xp', a.experience, a.xpToNext, `${Math.floor(a.experience)}/${a.xpToNext}`);

    document.getElementById('hud-biome')!.textContent = biome.name;
    (document.getElementById('biome-dot') as HTMLElement).style.background = biome.accentColor;
    (document.getElementById('biome-dot') as HTMLElement).style.boxShadow = `0 0 10px ${biome.accentColor}`;

    const alertPill = document.getElementById('hud-immune-pill')!;
    const alertVal = document.getElementById('hud-immune-val')!;
    const alertPct = Math.round(eco.hostImmuneAlert);
    alertPill.classList.remove('warn', 'danger');
    if (alertPct >= 65) {
      alertPill.classList.add('danger');
      alertVal.textContent = `CRITICAL (${alertPct}%)`;
    } else if (alertPct >= 30) {
      alertPill.classList.add('warn');
      alertVal.textContent = `ELEVATED (${alertPct}%)`;
    } else {
      alertVal.textContent = `LOW (${alertPct}%)`;
    }

    const eventBanner = document.getElementById('hud-event-banner')!;
    if (eco.activeEvent !== 'none' && eco.eventLabel) {
      eventBanner.classList.remove('hidden');
      eventBanner.textContent = eco.eventLabel;
    } else {
      eventBanner.classList.add('hidden');
    }

    const mins = String(Math.floor(elapsedSeconds / 60)).padStart(2, '0');
    const secs = String(Math.floor(elapsedSeconds % 60)).padStart(2, '0');
    document.getElementById('hud-timer')!.textContent = `${mins}:${secs}`;

    const evoBadge = document.getElementById('evo-points-badge')!;
    if (a.evolutionPoints > 0) {
      evoBadge.classList.remove('hidden');
      evoBadge.textContent = String(a.evolutionPoints);
    } else {
      evoBadge.classList.add('hidden');
    }

    this.setAbility('dash', player.dashCooldown);
    this.setAbility('pulse', player.pulseCooldown);
    this.setAbility('purge', player.purgeCooldown);
    this.setAbility('heal', player.healCooldown);
  }

  private setBar(id: string, val: number, max: number, label: string): void {
    const pct = Math.max(0, Math.min(100, (val / Math.max(1, max)) * 100));
    (document.getElementById(`bar-${id}`) as HTMLElement).style.width = `${pct}%`;
    document.getElementById(`val-${id}`)!.textContent = label;
  }

  private setAbility(id: string, cd: number): void {
    const slot = document.getElementById(`ab-${id}`)!;
    const text = document.getElementById(`cd-${id}`)!;
    if (cd > 0.05) {
      slot.classList.add('cooldown');
      text.textContent = `${cd.toFixed(1)}s`;
    } else {
      slot.classList.remove('cooldown');
      text.textContent = 'READY';
    }
  }

  public renderEvolutionModal(
    tree: EvolutionNode[],
    player: Player,
    onEvolve: (node: EvolutionNode) => void
  ): void {
    document.getElementById('evo-pts')!.textContent = String(player.attrs.evolutionPoints);
    document.getElementById('evo-nutrients')!.textContent = String(Math.floor(player.attrs.nutrients));

    const branches: Array<{ id: EvolutionBranch; title: string }> = [
      { id: 'metabolic', title: 'Metabolic Efficiency' },
      { id: 'defense', title: 'Defense & Adaptation' },
      { id: 'symbiosis', title: 'Symbiosis & Bio-Abilities' },
    ];

    this.evoGridEl.innerHTML = '';
    for (const branch of branches) {
      const col = document.createElement('div');
      col.className = 'evo-branch-col';
      col.innerHTML = `<div class="evo-branch-title">${branch.title}</div>`;

      for (const node of tree.filter((n) => n.branch === branch.id)) {
        const card = document.createElement('div');
        card.className = `evo-node ${node.unlocked ? 'unlocked' : ''}`;
        const canBuy = canUnlockEvolution(node, tree, player);

        card.innerHTML = `
          <h4>${node.name}</h4>
          <p>${node.description}</p>
          <div class="evo-node-foot">
            <span>${node.unlocked ? 'ADAPTED' : `${node.pointCost} PT • ${node.nutrientCost} NUT`}</span>
          </div>
        `;

        if (!node.unlocked) {
          const btn = document.createElement('button');
          btn.className = 'evo-buy-btn';
          btn.textContent = 'EVOLVE';
          btn.disabled = !canBuy;
          btn.onclick = () => {
            applyEvolution(node, player);
            onEvolve(node);
            this.renderEvolutionModal(tree, player, onEvolve);
          };
          card.querySelector('.evo-node-foot')!.appendChild(btn);
        }

        col.appendChild(card);
      }

      this.evoGridEl.appendChild(col);
    }
  }
}
