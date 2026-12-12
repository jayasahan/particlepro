import type {
  NormalizedParticleOptions,
  ParticleRenderer,
  ParticleShape,
  ProjectedParticle,
} from './types';

const TAU = Math.PI * 2;
const MAX_LINKS_PER_PARTICLE = 6;

function packCellKey(cx: number, cy: number): number {
  return ((cx + 32768) << 16) | ((cy + 32768) & 0xffff);
}

function fillStarPoly(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  points: number,
  outer: number,
  inner: number,
  rot: number
): void {
  const total = inner === outer ? points : points * 2;
  const step = TAU / total;
  ctx.beginPath();
  for (let i = 0; i < total; i++) {
    const rad = i % 2 === 0 ? outer : inner;
    const ang = rot + i * step;
    const px = x + Math.cos(ang) * rad;
    const py = y + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function fillRotatedQuad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  hw: number,
  hh: number,
  rot: number
): void {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const wx = c * hw;
  const wy = s * hw;
  const hx = -s * hh;
  const hy = c * hh;
  ctx.beginPath();
  ctx.moveTo(x - wx - hx, y - wy - hy);
  ctx.lineTo(x + wx - hx, y + wy - hy);
  ctx.lineTo(x + wx + hx, y + wy + hy);
  ctx.lineTo(x - wx + hx, y - wy + hy);
  ctx.closePath();
  ctx.fill();
}

/**
 * Draws any of the 12 built-in particle shapes without expensive save/restore calls
 * on simple primitives.
 */
export function drawParticleShape(
  ctx: CanvasRenderingContext2D,
  shape: ParticleShape,
  x: number,
  y: number,
  r: number,
  rot: number,
  color: string
): void {
  ctx.fillStyle = color;
  switch (shape) {
    case 'circle': {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
      return;
    }

    case 'glow': {
      const outer = r * 2.4;
      if (typeof ctx.createRadialGradient === 'function') {
        const grad = ctx.createRadialGradient(x, y, 0, x, y, outer);
        if (grad && typeof grad.addColorStop === 'function') {
          grad.addColorStop(0, color);
          grad.addColorStop(0.45, color);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x, y, outer, 0, TAU);
          ctx.fill();
          return;
        }
      }
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
      return;
    }

    case 'ring': {
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1, r * 0.28);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.stroke();
      return;
    }

    case 'star':
      fillStarPoly(ctx, x, y, 5, r * 1.3, r * 0.52, rot - Math.PI / 2);
      return;

    case 'diamond': {
      const c = Math.cos(rot);
      const s = Math.sin(rot);
      const rx = r * 0.85;
      const ry = r * 1.3;
      ctx.beginPath();
      ctx.moveTo(x - s * ry, y + c * ry);
      ctx.lineTo(x + c * rx, y + s * rx);
      ctx.lineTo(x + s * ry, y - c * ry);
      ctx.lineTo(x - c * rx, y - s * rx);
      ctx.closePath();
      ctx.fill();
      return;
    }

    case 'square':
      fillRotatedQuad(ctx, x, y, r, r, rot);
      return;

    case 'triangle':
      fillStarPoly(ctx, x, y, 3, r * 1.25, r * 1.25, rot - Math.PI / 2);
      return;

    case 'hex':
      fillStarPoly(ctx, x, y, 6, r * 1.15, r * 1.15, rot);
      return;

    case 'streak':
      fillRotatedQuad(ctx, x, y, r * 3.2, Math.max(0.6, r * 0.28), rot);
      return;

    case 'confetti':
      fillRotatedQuad(
        ctx,
        x,
        y,
        r * 1.15,
        Math.max(r * 0.3, Math.abs(Math.sin(rot * 1.7)) * r * 0.75),
        rot
      );
      return;

    case 'spark':
      fillStarPoly(ctx, x, y, 4, r * 1.65, r * 0.26, rot);
      return;

    case 'heart': {
      const s = r * 0.14;
      if (typeof ctx.save === 'function' && typeof ctx.translate === 'function') {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.moveTo(0, 3 * s);
        ctx.bezierCurveTo(-s, -4 * s, -10 * s, -3 * s, -10 * s, 3 * s);
        ctx.bezierCurveTo(-10 * s, 9 * s, 0, 12 * s, 0, 15 * s);
        ctx.bezierCurveTo(0, 12 * s, 10 * s, 9 * s, 10 * s, 3 * s);
        ctx.bezierCurveTo(10 * s, -3 * s, s, -4 * s, 0, 3 * s);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fill();
      }
      return;
    }
  }
}

/**
 * Ultra-lightweight Canvas 2D renderer supporting all 12 shapes, transparent backgrounds,
 * motion trails, glow halos, composite blend modes, spatial-hashed constellation links,
 * and pointer connection lines.
 */
export class Canvas2DRenderer implements ParticleRenderer {
  readonly kind = 'canvas2d' as const;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly grid = new Map<number, number[]>();
  private lastWidth = 0;
  private lastHeight = 0;

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D is unavailable');
    }
    this.canvas = canvas;
    this.ctx = ctx;
  }

  resize(width: number, height: number, pixelRatio: number): void {
    this.lastWidth = width;
    this.lastHeight = height;
    this.canvas.width = Math.round(width * pixelRatio);
    this.canvas.height = Math.round(height * pixelRatio);
    this.ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  }

  clear(width: number, height: number): void {
    this.ctx.clearRect(0, 0, width, height);
  }

  render(
    particles: readonly ProjectedParticle[],
    options: NormalizedParticleOptions,
    width: number,
    height: number,
    pointer: readonly [number, number] | null,
    _resolvedColors: readonly string[],
    resolvedBackground: string
  ): void {
    const ctx = this.ctx;
    this.lastWidth = width;
    this.lastHeight = height;

    // 1. Clear or fade trail
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;

    const isTransparentBg =
      !resolvedBackground || resolvedBackground === 'transparent';

    if (options.trail > 0) {
      const fade = Math.max(0.05, 1 - options.trail);
      if (isTransparentBg) {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = `rgba(0,0,0,${fade})`;
        ctx.fillRect(0, 0, width, height);
        ctx.globalCompositeOperation = 'source-over';
      } else {
        ctx.globalAlpha = fade;
        ctx.fillStyle = resolvedBackground;
        ctx.fillRect(0, 0, width, height);
        ctx.globalAlpha = 1;
      }
    } else {
      ctx.clearRect(0, 0, width, height);
      if (!isTransparentBg) {
        ctx.fillStyle = resolvedBackground;
        ctx.fillRect(0, 0, width, height);
      }
    }

    // 2. Apply blend mode
    ctx.globalCompositeOperation = options.blendMode;

    // 3. Inter-particle constellation links using spatial hash grid
    if (
      options.links.enabled &&
      options.links.distance > 0 &&
      particles.length > 1
    ) {
      this.renderLinks(particles, options);
    }

    // 4. Pointer connect lines
    if (
      pointer &&
      options.interactionMode === 'connect' &&
      options.interaction > 0 &&
      options.interactionStrength > 0
    ) {
      const [px, py] = pointer;
      const maxDist = options.interaction;
      ctx.lineWidth = 1;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]!;
        const dist = Math.hypot(p.x - px, p.y - py);
        if (dist < maxDist) {
          const force = (1 - dist / maxDist) * options.interactionStrength;
          ctx.globalAlpha = options.opacity * Math.min(1, force);
          ctx.strokeStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }
      }
    }

    // 5. Render particles with optional glow
    const useGlow = options.glow > 0;
    if (useGlow) {
      ctx.shadowBlur = options.glow;
    }

    const shape = options.shape;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i]!;
      ctx.globalAlpha = p.alpha;
      if (useGlow) {
        ctx.shadowColor = p.color;
      }
      drawParticleShape(ctx, shape, p.x, p.y, p.radius, p.rotation, p.color);
    }

    // 6. Reset context state
    if (useGlow) {
      ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  private renderLinks(
    particles: readonly ProjectedParticle[],
    options: NormalizedParticleOptions
  ): void {
    const ctx = this.ctx;
    const dist = options.links.distance;
    const distSq = dist * dist;
    const invCell = 1 / dist;
    const grid = this.grid;
    grid.clear();

    const len = particles.length;
    for (let i = 0; i < len; i++) {
      const p = particles[i]!;
      const key = packCellKey(Math.floor(p.x * invCell), Math.floor(p.y * invCell));
      const bucket = grid.get(key);
      if (bucket) {
        bucket.push(i);
      } else {
        grid.set(key, [i]);
      }
    }

    ctx.lineWidth = options.links.width;
    const baseOpacity = options.links.opacity;

    for (let i = 0; i < len; i++) {
      const p1 = particles[i]!;
      const cx = Math.floor(p1.x * invCell);
      const cy = Math.floor(p1.y * invCell);
      let drawn = 0;

      for (let dx = -1; dx <= 1 && drawn < MAX_LINKS_PER_PARTICLE; dx++) {
        for (let dy = -1; dy <= 1 && drawn < MAX_LINKS_PER_PARTICLE; dy++) {
          const bucket = grid.get(packCellKey(cx + dx, cy + dy));
          if (!bucket) continue;

          for (let b = 0; b < bucket.length && drawn < MAX_LINKS_PER_PARTICLE; b++) {
            const j = bucket[b]!;
            if (j <= i) continue;
            const p2 = particles[j]!;
            const ddx = p1.x - p2.x;
            const ddy = p1.y - p2.y;
            const d2 = ddx * ddx + ddy * ddy;
            if (d2 < distSq) {
              const d = Math.sqrt(d2);
              const alpha =
                baseOpacity * (1 - d / dist) * Math.min(p1.alpha, p2.alpha);
              if (alpha > 0.01) {
                ctx.globalAlpha = alpha;
                ctx.strokeStyle = p1.color;
                ctx.beginPath();
                ctx.moveTo(p1.x, p1.y);
                ctx.lineTo(p2.x, p2.y);
                ctx.stroke();
                drawn++;
              }
            }
          }
        }
      }
    }
  }

  destroy(): void {
    this.grid.clear();
    this.ctx.clearRect(0, 0, this.lastWidth, this.lastHeight);
  }
}
