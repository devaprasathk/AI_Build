import type { AudioMood } from '../audio/SoundEngine.ts';
import { SoundEngine } from '../audio/SoundEngine.ts';

interface IntroSceneMeta {
  id: number;
  start: number;
  end: number;
  mood: AudioMood;
  eyebrow: string;
  title: string;
  subtitle: string;
}

const SCENES: IntroSceneMeta[] = [
  {
    id: 1,
    start: 0,
    end: 7,
    mood: 'primordial',
    eyebrow: '4.0 BILLION YEARS AGO',
    title: 'BEFORE THE WORLD KNEW LIFE...',
    subtitle: 'Volcanic seas, hydrothermal vents, and a restless primordial atmosphere.',
  },
  {
    id: 2,
    start: 7,
    end: 14,
    mood: 'ocean',
    eyebrow: 'PREBIOTIC HYPOTHESIS',
    title: 'CHEMISTRY BECAME MORE COMPLEX.',
    subtitle: 'And somewhere in that complexity, life emerged — a scientific model of early molecular organization.',
  },
  {
    id: 3,
    start: 14,
    end: 21,
    mood: 'fuca',
    eyebrow: 'PROPOSED ANCESTRAL STAGE',
    title: 'FUCA — FIRST UNIVERSAL COMMON ANCESTOR',
    subtitle: 'A proposed early stage in the ancestry of cellular life. Its exact form remains scientifically uncertain.',
  },
  {
    id: 4,
    start: 21,
    end: 28.5,
    mood: 'luca',
    eyebrow: 'SHARED GENETIC HERITAGE',
    title: 'LUCA — LAST UNIVERSAL COMMON ANCESTOR',
    subtitle: 'An ancient population or lineage from which all currently living cellular life descends.',
  },
  {
    id: 5,
    start: 28.5,
    end: 35.5,
    mood: 'diversify',
    eyebrow: 'BRANCHING LINEAGES',
    title: 'ONE ANCIENT LINEAGE. COUNTLESS PATHWAYS.',
    subtitle: 'Bacteria, Archaea, photosynthetic microbes, Eukaryotes, and multicellular life.',
  },
  {
    id: 6,
    start: 35.5,
    end: 42,
    mood: 'adapt',
    eyebrow: 'ECOLOGICAL INTERACTION',
    title: 'LIFE DID NOT SIMPLY SURVIVE.',
    subtitle: 'It adapted to oxygen. It formed symbioses. It evolved bioluminescence.',
  },
  {
    id: 7,
    start: 42,
    end: 48,
    mood: 'microscopic',
    eyebrow: 'BILLIONS OF YEARS LATER...',
    title: 'YOUR SURVIVAL BEGINS HERE.',
    subtitle: 'LIVING ECOSYSTEM: THE BIOLUMINESCENT SURVIVAL',
  },
];

export const INTRO_TOTAL_DURATION = 48;

export class IntroSequence {
  private active = false;
  private elapsed = 0;
  private lastSceneId = -1;
  private lucaRevealed = false;
  private reducedMotion = false;
  private onComplete: () => void;
  private sound: SoundEngine;

  // DOM Elements
  private overlayEl = document.getElementById('intro-overlay')!;
  private eyebrowEl = document.getElementById('intro-eyebrow')!;
  private titleEl = document.getElementById('intro-title')!;
  private subEl = document.getElementById('intro-subtitle')!;
  private progressEl = document.getElementById('intro-progress-fill')!;
  private textWrapEl = document.getElementById('intro-text-wrap')!;

  // Procedural particles for intro
  private motes: Array<{ x: number; y: number; vx: number; vy: number; r: number; hue: number }> = [];

  constructor(sound: SoundEngine, onComplete: () => void) {
    this.sound = sound;
    this.onComplete = onComplete;

    for (let i = 0; i < 130; i++) {
      this.motes.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.04,
        vy: -0.015 - Math.random() * 0.04,
        r: 1.5 + Math.random() * 3.8,
        hue: Math.random(),
      });
    }
  }

  public isActive(): boolean {
    return this.active;
  }

  public setReducedMotion(val: boolean): void {
    this.reducedMotion = val;
  }

  public start(): void {
    this.active = true;
    this.elapsed = 0;
    this.lastSceneId = -1;
    this.lucaRevealed = false;
    this.sound.init();
    for (const id of [
      'title-screen',
      'hud',
      'archive-modal',
      'howto-modal',
      'settings-modal',
      'pause-modal',
      'gameover-modal',
      'evolution-modal',
    ]) {
      document.getElementById(id)?.classList.add('hidden');
    }
    this.overlayEl.classList.remove('hidden');
  }

  public skip(): void {
    if (!this.active) return;
    this.finish();
  }

  private finish(): void {
    this.active = false;
    this.overlayEl.classList.add('hidden');
    this.sound.setSceneMood('menu');
    this.onComplete();
  }

  public update(dt: number): void {
    if (!this.active) return;
    this.elapsed += dt;

    if (this.elapsed >= INTRO_TOTAL_DURATION) {
      this.finish();
      return;
    }

    for (const m of this.motes) {
      m.x = (m.x + m.vx * dt + 1) % 1;
      m.y = (m.y + m.vy * dt + 1) % 1;
    }

    const pct = Math.min(100, (this.elapsed / INTRO_TOTAL_DURATION) * 100);
    this.progressEl.style.width = `${pct}%`;

    const scene = SCENES.find((s) => this.elapsed >= s.start && this.elapsed < s.end) ?? SCENES[SCENES.length - 1];
    if (scene.id !== this.lastSceneId) {
      this.lastSceneId = scene.id;
      this.sound.setSceneMood(scene.mood);
      if (scene.id > 1) this.sound.playTransition();

      this.eyebrowEl.textContent = scene.eyebrow;
      this.titleEl.textContent = scene.title;
      this.subEl.textContent = scene.subtitle;
    }

    if (scene.id === 4 && !this.lucaRevealed && this.elapsed > 22.8) {
      this.lucaRevealed = true;
      this.sound.playLucaReveal();
    }

    const sceneDur = scene.end - scene.start;
    const localT = (this.elapsed - scene.start) / sceneDur;
    let opacity = 1;
    if (localT < 0.1) opacity = localT / 0.1;
    else if (localT > 0.88) opacity = (1 - localT) / 0.12;
    this.textWrapEl.style.opacity = String(Math.max(0, Math.min(1, opacity)));
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    if (!this.active || w <= 0 || h <= 0) return;

    const scene = SCENES.find((s) => this.elapsed >= s.start && this.elapsed < s.end) ?? SCENES[SCENES.length - 1];
    const sceneDur = scene.end - scene.start;
    const localT = Math.max(0, Math.min(1, (this.elapsed - scene.start) / sceneDur));

    ctx.fillStyle = '#030714';
    ctx.fillRect(0, 0, w, h);

    const zoom = this.reducedMotion ? 1 : 1 + Math.sin(this.elapsed * 0.22) * 0.045;
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-w / 2, -h / 2);

    if (scene.id === 1) {
      this.renderPrimordialEarth(ctx, w, h, localT);
    } else if (scene.id === 2) {
      this.renderPrebioticChemistry(ctx, w, h, localT);
    } else if (scene.id === 3) {
      this.renderFuca(ctx, w, h, localT);
    } else if (scene.id === 4) {
      this.renderLuca(ctx, w, h, localT);
    } else if (scene.id === 5) {
      this.renderDiversification(ctx, w, h, localT);
    } else if (scene.id === 6) {
      this.renderAdaptation(ctx, w, h, localT);
    } else {
      this.renderMicroscopicEntry(ctx, w, h, localT);
    }

    // Bright floating atmospheric / oceanic motes
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const m of this.motes) {
      ctx.globalAlpha = scene.id === 1 ? Math.min(0.7, localT * 1.1) * 0.65 : 0.55;
      ctx.fillStyle =
        scene.id === 1
          ? m.hue < 0.5 ? '#ff8844' : '#38e8ff'
          : m.hue < 0.5 ? '#38e8ff' : '#b66dff';
      ctx.beginPath();
      ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();

    // Gentle cross-fade curtain at scene boundaries
    let fadeOut = 0;
    if (localT < 0.06) fadeOut = 1 - localT / 0.06;
    else if (localT > 0.93) fadeOut = (localT - 0.93) / 0.07;
    if (fadeOut > 0) {
      ctx.fillStyle = `rgba(2, 4, 11, ${Math.min(1, fadeOut)})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  private renderPrimordialEarth(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
    const reveal = Math.min(1, 0.25 + t * 1.1);

    // Deep volcanic sky & ocean glow
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.82, 40, w * 0.5, h * 0.82, Math.max(w, h) * 0.85);
    bg.addColorStop(0, `rgba(255, 95, 35, ${0.55 * reveal})`);
    bg.addColorStop(0.38, `rgba(38, 65, 130, ${0.72 * reveal})`);
    bg.addColorStop(0.75, `rgba(10, 20, 48, ${0.85 * reveal})`);
    bg.addColorStop(1, '#030714');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Curved Primordial Earth horizon
    const planetR = Math.max(w, h) * 0.9;
    const planetY = h * 0.72 + planetR;
    ctx.save();
    ctx.beginPath();
    ctx.arc(w * 0.5, planetY, planetR, Math.PI * 1.15, Math.PI * 1.85);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    const crust = ctx.createLinearGradient(0, h * 0.65, 0, h);
    crust.addColorStop(0, `rgba(255, 110, 45, ${0.42 * reveal})`);
    crust.addColorStop(0.25, `rgba(18, 42, 78, ${0.9 * reveal})`);
    crust.addColorStop(1, '#050b18');
    ctx.fillStyle = crust;
    ctx.fill();

    // Glowing atmospheric limb
    ctx.strokeStyle = `rgba(255, 145, 70, ${0.85 * reveal})`;
    ctx.lineWidth = 4;
    ctx.shadowColor = '#ff7b3d';
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(w * 0.5, planetY, planetR, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
    ctx.restore();

    // Hydrothermal vent plumes rising from the ocean floor
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const vx = w * (0.18 + i * 0.16);
      const sway = Math.sin(this.elapsed * 1.5 + i) * 18;
      const grad = ctx.createLinearGradient(vx, h, vx + sway, h * 0.35);
      grad.addColorStop(0, `rgba(255, 120, 45, ${0.5 * reveal})`);
      grad.addColorStop(0.5, `rgba(56, 232, 255, ${0.22 * reveal})`);
      grad.addColorStop(1, 'rgba(56, 232, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(vx - 26, h);
      ctx.quadraticCurveTo(vx + sway, h * 0.65, vx + sway * 1.4, h * 0.35);
      ctx.lineTo(vx + 26, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private renderPrebioticChemistry(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
    const bg = ctx.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, Math.max(w, h) * 0.7);
    bg.addColorStop(0, '#0a2b58');
    bg.addColorStop(1, '#030816');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 3 forming proto-vesicle clusters
    const centers = [
      { x: w * 0.5, y: h * 0.5, r: 165 },
      { x: w * 0.25, y: h * 0.42, r: 90 },
      { x: w * 0.76, y: h * 0.58, r: 105 },
    ];

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const c of centers) {
      const count = 22;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + this.elapsed * 0.45;
        const dist = (1 - t * 0.55) * c.r + Math.sin(i * 3 + this.elapsed * 2) * 16;
        const mx = c.x + Math.cos(a) * dist;
        const my = c.y + Math.sin(a) * dist;

        ctx.fillStyle = i % 3 === 0 ? '#39ff9c' : i % 3 === 1 ? '#38e8ff' : '#ff66e5';
        ctx.beginPath();
        ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
        ctx.fill();

        if (i > 0) {
          const pa = ((i - 1) / count) * Math.PI * 2 + this.elapsed * 0.45;
          const pdist = (1 - t * 0.55) * c.r + Math.sin((i - 1) * 3 + this.elapsed * 2) * 16;
          ctx.strokeStyle = `rgba(56, 232, 255, ${0.25 + t * 0.5})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.lineTo(c.x + Math.cos(pa) * pdist, c.y + Math.sin(pa) * pdist);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  private renderFuca(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
    const bg = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, Math.max(w, h) * 0.65);
    bg.addColorStop(0, '#072448');
    bg.addColorStop(1, '#03091a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const radius = 84 + t * 24;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, radius * 2.2);
    glow.addColorStop(0, 'rgba(20, 241, 217, 0.42)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = '#14f1d9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const jitter = Math.sin(a * 5 + this.elapsed * 5.5) * (10 - t * 5);
      const r = radius + jitter;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(20, 241, 217, 0.16)';
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#d29eff';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 5; i++) {
      const a = this.elapsed * 1.2 + (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24, 16, 0, Math.PI * 1.45);
      ctx.stroke();
    }
  }

  private renderLuca(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
    const bg = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, Math.max(w, h) * 0.7);
    bg.addColorStop(0, '#092d5e');
    bg.addColorStop(1, '#03091a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const illum = Math.min(1, Math.max(0.3, t * 1.35));
    const r = 105;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, r * 3.1);
    glow.addColorStop(0, `rgba(94, 242, 255, ${0.7 * illum})`);
    glow.addColorStop(0.45, `rgba(57, 255, 156, ${0.32 * illum})`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = `rgba(94, 242, 255, ${0.5 + 0.5 * illum})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(57, 255, 156, ${0.4 + 0.55 * illum})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#e8ffff';
    ctx.shadowColor = '#38e8ff';
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(cx, cy, 24 + Math.sin(this.elapsed * 4) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  private renderDiversification(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
    ctx.fillStyle = '#051129';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h * 0.62;
    const branches = [
      { angle: -Math.PI * 0.85, color: '#39ff9c' },
      { angle: -Math.PI * 0.62, color: '#ffb347' },
      { angle: -Math.PI * 0.38, color: '#38e8ff' },
      { angle: -Math.PI * 0.15, color: '#b66dff' },
    ];

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < branches.length; i++) {
      const b = branches[i];
      const len = Math.min(w, h) * 0.42 * Math.min(1, 0.25 + t * 1.1);
      const ex = cx + Math.cos(b.angle) * len;
      const ey = cy + Math.sin(b.angle) * len;

      ctx.strokeStyle = b.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.quadraticCurveTo(cx + Math.cos(b.angle) * len * 0.5, cy - 45, ex, ey);
      ctx.stroke();

      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(ex, ey, 18 + Math.sin(this.elapsed * 3 + i) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private renderAdaptation(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
    ctx.fillStyle = '#040e24';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pairs = 5;
    for (let i = 0; i < pairs; i++) {
      const px = w * (0.16 + i * 0.17);
      const py = h * 0.5 + Math.sin(this.elapsed * 1.6 + i) * 55;
      const r = 26 + t * 10;

      ctx.fillStyle = i % 2 === 0 ? 'rgba(56, 232, 255, 0.35)' : 'rgba(182, 109, 255, 0.35)';
      ctx.strokeStyle = i % 2 === 0 ? '#38e8ff' : '#b66dff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const sx = px + Math.cos(this.elapsed * 2.5 + i) * (r + 18);
      const sy = py + Math.sin(this.elapsed * 2.5 + i) * (r + 18);
      ctx.fillStyle = '#39ff9c';
      ctx.beginPath();
      ctx.arc(sx, sy, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private renderMicroscopicEntry(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
    ctx.fillStyle = '#051026';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;

    // Expanding microscopic depth rings
    for (let i = 0; i < 5; i++) {
      const ringProgress = ((t * 1.8 + i * 0.2) % 1);
      const rr = ringProgress * Math.max(w, h) * 0.65;
      ctx.strokeStyle = `rgba(56, 232, 255, ${(1 - ringProgress) * 0.32})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, rr, 0, Math.PI * 2);
      ctx.stroke();
    }

    const scale = 0.55 + t * 0.9;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 110);
    glow.addColorStop(0, 'rgba(94, 242, 255, 0.9)');
    glow.addColorStop(0.5, 'rgba(20, 241, 217, 0.32)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 110, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#5ef2ff';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#e0ffff';
    ctx.beginPath();
    ctx.arc(5, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
