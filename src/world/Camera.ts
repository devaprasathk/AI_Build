export class Camera {
  public x = 0;
  public y = 0;
  public zoom = 1;
  public targetZoom = 1;
  public shakeTime = 0;
  public shakeIntensity = 0;

  constructor(startX: number, startY: number) {
    this.x = startX;
    this.y = startY;
  }

  public setZoomDelta(deltaY: number): void {
    const factor = deltaY > 0 ? 0.92 : 1.08;
    this.targetZoom = Math.max(0.55, Math.min(1.75, this.targetZoom * factor));
  }

  public triggerShake(intensity: number, duration = 0.22): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  public update(targetX: number, targetY: number, dt: number): void {
    const followRate = 1 - Math.exp(-6.5 * dt);
    this.x += (targetX - this.x) * followRate;
    this.y += (targetY - this.y) * followRate;

    const zoomRate = 1 - Math.exp(-8 * dt);
    this.zoom += (this.targetZoom - this.zoom) * zoomRate;

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime === 0) this.shakeIntensity = 0;
    }
  }

  public getOffset(viewWidth: number, viewHeight: number): { ox: number; oy: number } {
    let sx = 0;
    let sy = 0;
    if (this.shakeTime > 0) {
      sx = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      sy = (Math.random() - 0.5) * 2 * this.shakeIntensity;
    }
    return {
      ox: viewWidth / 2 - this.x * this.zoom + sx,
      oy: viewHeight / 2 - this.y * this.zoom + sy,
    };
  }
}
