import type { FloatingText, Organism, Particle, PulseWave } from '../types.ts';
import { BIOMES, World } from '../world/World.ts';
import { Camera } from '../world/Camera.ts';
import { Player } from '../entities/Player.ts';

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private radarCtx: CanvasRenderingContext2D;

  constructor(canvas: CanvasRenderingContext2D, radarCanvas: CanvasRenderingContext2D) {
    this.ctx = canvas;
    this.radarCtx = radarCanvas;
  }

  public render(
    width: number,
    height: number,
    time: number,
    world: World,
    camera: Camera,
    player: Player,
    organisms: Organism[],
    particles: Particle[],
    pulses: PulseWave[],
    floatingTexts: FloatingText[],
    immuneAlert: number
  ): void {
    const ctx = this.ctx;
    const currentBiome = world.getBiomeAt(player.x, player.y);

    // 1. Deep Biological Background
    ctx.fillStyle = currentBiome.bgColor;
    ctx.fillRect(0, 0, width, height);

    // Ambient biome radial glow
    const bgGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      40,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    bgGrad.addColorStop(0, currentBiome.glowColor);
    bgGrad.addColorStop(1, 'rgba(2, 5, 14, 0.85)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Parallax Micro-Debris
    for (const d of world.bgDust) {
      const sx = ((d.x - camera.x * d.depth) * camera.zoom + width * 0.5);
      const sy = ((d.y - camera.y * d.depth) * camera.zoom + height * 0.5);
      if (sx < -20 || sy < -20 || sx > width + 20 || sy > height + 20) continue;
      ctx.globalAlpha = d.alpha;
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(sx, sy, d.r * camera.zoom, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 3. World Transform
    const { ox, oy } = camera.getOffset(width, height);
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(camera.zoom, camera.zoom);

    // Subtle biome region halos
    for (const b of Object.values(BIOMES)) {
      const grad = ctx.createRadialGradient(b.centerX, b.centerY, b.radius * 0.1, b.centerX, b.centerY, b.radius);
      grad.addColorStop(0, b.glowColor);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(b.centerX, b.centerY, b.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // World boundary membrane
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.22)';
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, world.width - 40, world.height - 40);

    // 4. Cellular Walls / Lipid Ridges
    for (const w of world.walls) {
      if (!this.isVisible(w.x, w.y, w.radius + 40, camera, width, height)) continue;
      ctx.save();
      ctx.translate(w.x, w.y);
      ctx.rotate(w.angle);
      ctx.scale(w.stretchX, w.stretchY);

      ctx.fillStyle = w.color;
      ctx.strokeStyle = 'rgba(56, 232, 255, 0.18)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const r = w.radius + Math.sin(a * 3 + w.angle) * 6;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 5. Pulse Waves
    for (const p of pulses) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = p.alpha;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 6. Organisms
    for (const org of organisms) {
      if (!this.isVisible(org.x, org.y, org.radius + 50, camera, width, height)) continue;
      this.drawOrganism(ctx, org, time);
    }

    // 7. Player Organism
    this.drawPlayer(ctx, player, time);

    // 8. Particles
    for (const p of particles) {
      ctx.save();
      if (p.glow) ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 9. Floating Feedback Text
    ctx.font = 'bold 13px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    for (const ft of floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // 10. Screen Vignettes (Damage, Toxicity, Hypoxia, Immune Alert)
    this.drawScreenEffects(ctx, width, height, player, immuneAlert, time);

    // 11. Bio-Radar Minimap
    this.drawRadar(player, organisms, world);
  }

  private isVisible(
    wx: number,
    wy: number,
    pad: number,
    camera: Camera,
    vw: number,
    vh: number
  ): boolean {
    const halfW = vw / (2 * camera.zoom) + pad;
    const halfH = vh / (2 * camera.zoom) + pad;
    return Math.abs(wx - camera.x) <= halfW && Math.abs(wy - camera.y) <= halfH;
  }

  private drawPlayer(ctx: CanvasRenderingContext2D, player: Player, time: number): void {
    ctx.save();
    ctx.translate(player.x, player.y);

    // Bioluminescent outer aura
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const auraRadius = player.radius * (2.4 + Math.sin(time * 3) * 0.15);
    const aura = ctx.createRadialGradient(0, 0, player.radius * 0.2, 0, 0, auraRadius);
    const baseHue = player.attrs.toxicity > 55 ? '255, 160, 50' : '56, 232, 255';
    aura.addColorStop(0, `rgba(${baseHue}, ${0.35 * player.glowIntensity})`);
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, auraRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Energy indicator ring
    const energyRatio = player.attrs.energy / player.attrs.maxEnergy;
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, player.radius + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * energyRatio);
    ctx.stroke();

    ctx.rotate(player.angle);

    // Animated Flagella tail
    const speed = Math.hypot(player.vx, player.vy);
    const tailWag = Math.sin(player.phase * 2.4) * (5 + Math.min(8, speed * 0.025));
    ctx.strokeStyle = 'rgba(20, 241, 217, 0.75)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-player.radius * 0.85, 0);
    ctx.quadraticCurveTo(-player.radius * 1.6, tailWag, -player.radius * 2.35, -tailWag * 0.7);
    ctx.stroke();

    // Undulating Cellular Membrane
    const points = 20;
    ctx.beginPath();
    for (let i = 0; i <= points; i++) {
      const a = (i / points) * Math.PI * 2;
      const wobble = Math.sin(a * 4 + player.phase * 1.4) * 1.8 + Math.cos(a * 2 - player.phase) * 1.2;
      const r = player.radius + wobble;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    const bodyGrad = ctx.createRadialGradient(3, 0, 2, 0, 0, player.radius);
    if (player.hurtFlash > 0) {
      bodyGrad.addColorStop(0, '#ff8aa1');
      bodyGrad.addColorStop(1, 'rgba(255, 50, 90, 0.75)');
    } else {
      bodyGrad.addColorStop(0, 'rgba(130, 255, 245, 0.9)');
      bodyGrad.addColorStop(0.65, 'rgba(14, 130, 175, 0.65)');
      bodyGrad.addColorStop(1, 'rgba(56, 232, 255, 0.88)');
    }
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    ctx.strokeStyle = player.hurtFlash > 0 ? '#ff4769' : '#5ef2ff';
    ctx.lineWidth = 2.4 + player.armorPlates * 1.2;
    ctx.stroke();

    // Glowing Nucleus Core
    ctx.fillStyle = '#e0ffff';
    ctx.shadowColor = '#38e8ff';
    ctx.shadowBlur = 12 * player.glowIntensity;
    ctx.beginPath();
    ctx.arc(3, 0, player.radius * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Organelle dots
    ctx.fillStyle = '#b66dff';
    for (let i = 0; i < 3; i++) {
      const oa = (i / 3) * Math.PI * 2 + player.phase * 0.3;
      ctx.beginPath();
      ctx.arc(Math.cos(oa) * player.radius * 0.52, Math.sin(oa) * player.radius * 0.52, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawOrganism(ctx: CanvasRenderingContext2D, org: Organism, time: number): void {
    ctx.save();
    ctx.translate(org.x, org.y);

    if (org.stunTimer > 0) {
      ctx.globalAlpha = 0.6 + Math.sin(time * 24) * 0.25;
    }

    switch (org.kind) {
      case 'bio_mote': {
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(0, 0, 1, 0, 0, org.radius * 2);
        g.addColorStop(0, '#9dffb8');
        g.addColorStop(0.5, 'rgba(57, 255, 156, 0.45)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, org.radius * 2, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'catalyst_enzyme': {
        ctx.globalCompositeOperation = 'lighter';
        ctx.rotate(org.phase * 0.6);
        ctx.fillStyle = '#ff66e5';
        ctx.strokeStyle = '#ffd1f7';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const r = i % 2 === 0 ? org.radius * 1.2 : org.radius * 0.65;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'chloroplast_bloom': {
        // Multi-lobed organic green flora
        const pulse = 1 + Math.sin(org.phase) * 0.06;
        ctx.scale(pulse, pulse);
        ctx.fillStyle = 'rgba(22, 160, 95, 0.48)';
        ctx.strokeStyle = '#39ff9c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 18; i++) {
          const a = (i / 18) * Math.PI * 2;
          const r = org.radius + Math.sin(a * 5 + org.seed) * 4;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inner chloroplast sacs
        ctx.fillStyle = '#5cffb0';
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + org.seed;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * org.radius * 0.42, Math.sin(a) * org.radius * 0.42, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'oxygen_vent': {
        const pulse = 1 + Math.sin(org.phase * 1.2) * 0.08;
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(0, 0, 4, 0, 0, org.radius * 1.8 * pulse);
        g.addColorStop(0, 'rgba(110, 235, 255, 0.55)');
        g.addColorStop(0.6, 'rgba(35, 160, 255, 0.2)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, org.radius * 1.8 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#7ce8ff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, org.radius * 0.72 * pulse, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }

      case 'symbiont_ciliate': {
        ctx.rotate(org.angle);
        // Beating cilia hairs
        ctx.strokeStyle = 'rgba(182, 109, 255, 0.7)';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          const wag = Math.sin(org.phase * 3 + i) * 3;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * org.radius, Math.sin(a) * org.radius * 0.72);
          ctx.lineTo(Math.cos(a) * (org.radius + 6), Math.sin(a) * (org.radius * 0.72 + 5) + wag);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(140, 82, 255, 0.55)';
        ctx.strokeStyle = '#d39eff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, org.radius, org.radius * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#38e8ff';
        ctx.beginPath();
        ctx.arc(4, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'toxin_bacterium': {
        ctx.rotate(org.angle);
        // Jagged pathogen silhouette
        ctx.fillStyle = 'rgba(210, 65, 25, 0.7)';
        ctx.strokeStyle = '#ff7b3d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 14; i++) {
          const a = (i / 14) * Math.PI * 2;
          const spike = i % 2 === 0 ? 5 : -2;
          const r = org.radius + spike;
          if (i === 0) ctx.moveTo(Math.cos(a) * r * 1.2, Math.sin(a) * r * 0.78);
          else ctx.lineTo(Math.cos(a) * r * 1.2, Math.sin(a) * r * 0.78);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(3, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'macrophage': {
        ctx.rotate(org.angle);
        // Large amoeboid immune hunter with undulating pseudopods
        ctx.fillStyle = 'rgba(220, 38, 82, 0.45)';
        ctx.strokeStyle = '#ff4769';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        for (let i = 0; i <= 22; i++) {
          const a = (i / 22) * Math.PI * 2;
          const pseudo = Math.sin(a * 5 + org.phase * 1.6) * 7;
          const r = org.radius + pseudo;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Multi-lobed immune nucleus
        ctx.fillStyle = '#ff9bb0';
        ctx.beginPath();
        ctx.arc(-4, -4, 6, 0, Math.PI * 2);
        ctx.arc(5, 3, 5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'stalker_leviathan': {
        ctx.rotate(org.angle);
        // Segmented abyssal predator with mandibles
        ctx.fillStyle = 'rgba(130, 20, 140, 0.65)';
        ctx.strokeStyle = '#ff4fd8';
        ctx.lineWidth = 2.4;
        for (let seg = 2; seg >= 0; seg--) {
          const sx = -seg * 13;
          const sy = Math.sin(org.phase * 2 + seg) * 4;
          const sr = org.radius * (1 - seg * 0.22);
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        // Mandibles
        ctx.strokeStyle = '#ff99eb';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(org.radius * 0.7, -7);
        ctx.lineTo(org.radius * 1.35, -3);
        ctx.moveTo(org.radius * 0.7, 7);
        ctx.lineTo(org.radius * 1.35, 3);
        ctx.stroke();
        break;
      }

      case 'waste_cloud': {
        const g = ctx.createRadialGradient(0, 0, 4, 0, 0, org.radius);
        g.addColorStop(0, 'rgba(185, 145, 30, 0.42)');
        g.addColorStop(1, 'rgba(90, 70, 10, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, org.radius, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }

    ctx.restore();
  }

  private drawScreenEffects(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    player: Player,
    immuneAlert: number,
    time: number
  ): void {
    // Low health or hurt flash crimson vignette
    if (player.hurtFlash > 0 || player.attrs.health < 35) {
      const intensity = Math.max(
        player.hurtFlash * 0.6,
        player.attrs.health < 35 ? (1 - player.attrs.health / 35) * 0.38 : 0
      );
      const grad = ctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.65);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, `rgba(255, 35, 75, ${intensity})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // High toxicity amber/green haze
    if (player.attrs.toxicity > 45) {
      const toxAlpha = ((player.attrs.toxicity - 45) / 55) * 0.26;
      ctx.fillStyle = `rgba(190, 140, 20, ${toxAlpha})`;
      ctx.fillRect(0, 0, w, h);
    }

    // High immune alert subtle pulse border
    if (immuneAlert > 60) {
      const pulse = (0.1 + Math.sin(time * 5) * 0.06) * ((immuneAlert - 60) / 40);
      ctx.strokeStyle = `rgba(255, 71, 105, ${pulse})`;
      ctx.lineWidth = 14;
      ctx.strokeRect(0, 0, w, h);
    }
  }

  private drawRadar(player: Player, organisms: Organism[], _world: World): void {
    const rctx = this.radarCtx;
    const size = 164;
    const half = size / 2;
    const range = 1350;

    rctx.clearRect(0, 0, size, size);

    // Radar rings
    rctx.strokeStyle = 'rgba(56, 232, 255, 0.16)';
    rctx.lineWidth = 1;
    rctx.beginPath();
    rctx.arc(half, half, half * 0.45, 0, Math.PI * 2);
    rctx.arc(half, half, half * 0.88, 0, Math.PI * 2);
    rctx.stroke();

    // Entities on radar
    for (const org of organisms) {
      const dx = org.x - player.x;
      const dy = org.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > range) continue;

      const rx = half + (dx / range) * (half - 8);
      const ry = half + (dy / range) * (half - 8);

      if (org.kind === 'oxygen_vent') rctx.fillStyle = '#6ee7ff';
      else if (org.kind === 'chloroplast_bloom' || org.kind === 'bio_mote') rctx.fillStyle = '#39ff9c';
      else if (org.kind === 'symbiont_ciliate') rctx.fillStyle = '#b66dff';
      else if (org.kind === 'macrophage' || org.kind === 'stalker_leviathan') rctx.fillStyle = '#ff4769';
      else if (org.kind === 'toxin_bacterium') rctx.fillStyle = '#ffb347';
      else continue;

      rctx.beginPath();
      rctx.arc(rx, ry, org.kind === 'macrophage' || org.kind === 'oxygen_vent' ? 2.8 : 1.8, 0, Math.PI * 2);
      rctx.fill();
    }

    // Player dot at center
    rctx.fillStyle = '#ffffff';
    rctx.beginPath();
    rctx.arc(half, half, 3.2, 0, Math.PI * 2);
    rctx.fill();
  }
}
