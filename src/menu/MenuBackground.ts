interface BgOrganism {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  phase: number;
  kind: 'flora' | 'ciliate' | 'mote';
}

export class MenuBackground {
  private organisms: BgOrganism[] = [];
  private time = 0;

  constructor() {
    const colors = ['#38e8ff', '#14f1d9', '#39ff9c', '#b66dff', '#ff66e5'];
    for (let i = 0; i < 42; i++) {
      const kind = i % 5 === 0 ? 'flora' : i % 3 === 0 ? 'ciliate' : 'mote';
      this.organisms.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.035,
        vy: (Math.random() - 0.5) * 0.035,
        r: kind === 'flora' ? 18 : kind === 'ciliate' ? 11 : 4,
        color: colors[i % colors.length],
        phase: Math.random() * Math.PI * 2,
        kind,
      });
    }
  }

  public update(dt: number, reducedMotion: boolean): void {
    const speedScale = reducedMotion ? 0.25 : 1;
    this.time += dt * speedScale;
    for (const o of this.organisms) {
      o.phase += dt * 2.5 * speedScale;
      o.x = (o.x + o.vx * dt * speedScale + 1) % 1;
      o.y = (o.y + o.vy * dt * speedScale + 1) % 1;
    }
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.fillStyle = '#040a1a';
    ctx.fillRect(0, 0, w, h);

    // Slow chemical stream glow
    const grad = ctx.createRadialGradient(w * 0.65, h * 0.45, 40, w * 0.65, h * 0.45, Math.max(w, h) * 0.75);
    grad.addColorStop(0, 'rgba(20, 241, 217, 0.14)');
    grad.addColorStop(0.5, 'rgba(182, 109, 255, 0.08)');
    grad.addColorStop(1, 'rgba(2, 5, 14, 0.92)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    for (const o of this.organisms) {
      const px = o.x * w;
      const py = o.y * h;
      ctx.save();
      ctx.translate(px, py);

      if (o.kind === 'mote') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.45 + Math.sin(o.phase) * 0.2;
        ctx.fillStyle = o.color;
        ctx.beginPath();
        ctx.arc(0, 0, o.r, 0, Math.PI * 2);
        ctx.fill();
      } else if (o.kind === 'flora') {
        ctx.globalAlpha = 0.32;
        ctx.strokeStyle = '#39ff9c';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, o.r + Math.sin(o.phase) * 2, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.globalAlpha = 0.42;
        ctx.strokeStyle = o.color;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, o.r, o.r * 0.7, o.phase * 0.2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}
