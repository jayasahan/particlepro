import type {
  DesignStyle,
  NormalizedParticleOptions,
  ParticleRenderer,
  ParticleShape,
  ProjectedParticle,
} from './types';
import { parseColorRgb } from './colors';

const TAU = Math.PI * 2;
const SQRT1_2 = Math.SQRT1_2;
const MAX_LINKS_PER_PARTICLE = 6;

function packCellKey(cx: number, cy: number): number {
  return ((cx + 32768) << 16) | ((cy + 32768) & 0xffff);
}

function deterministicHash(n: number): number {
  const s = Math.sin(n) * 43758.5453;
  return s - Math.floor(s);
}

function isDarkSurface(bg: string): boolean {
  const rgb = parseColorRgb(bg);
  if (!rgb) return true;
  return 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2] < 138;
}

function traceStarPoly(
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
}

function traceRotatedQuad(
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
}

function traceShapePath(
  ctx: CanvasRenderingContext2D,
  shape: ParticleShape,
  x: number,
  y: number,
  r: number,
  rot: number
): void {
  switch (shape) {
    case 'circle':
    case 'glow':
    case 'ring':
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      return;

    case 'star':
      traceStarPoly(ctx, x, y, 5, r * 1.3, r * 0.52, rot - Math.PI / 2);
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
      return;
    }

    case 'square':
      traceRotatedQuad(ctx, x, y, r, r, rot);
      return;

    case 'triangle':
      traceStarPoly(ctx, x, y, 3, r * 1.25, r * 1.25, rot - Math.PI / 2);
      return;

    case 'hex':
      traceStarPoly(ctx, x, y, 6, r * 1.15, r * 1.15, rot);
      return;

    case 'streak':
      traceRotatedQuad(ctx, x, y, r * 3.2, Math.max(0.6, r * 0.28), rot);
      return;

    case 'confetti':
      traceRotatedQuad(
        ctx,
        x,
        y,
        r * 1.15,
        Math.max(r * 0.3, Math.abs(Math.sin(rot * 1.7)) * r * 0.75),
        rot
      );
      return;

    case 'spark':
      traceStarPoly(ctx, x, y, 4, r * 1.65, r * 0.26, rot);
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
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
      }
      return;
    }
  }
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

    default:
      traceShapePath(ctx, shape, x, y, r, rot);
      ctx.fill();
      return;
  }
}

function drawStyledParticle(
  ctx: CanvasRenderingContext2D,
  p: ProjectedParticle,
  shape: ParticleShape,
  style: DesignStyle,
  resolvedColors: readonly string[],
  isDark: boolean
): void {
  const { x, y, radius: r, rotation: rot, alpha, color, index } = p;

  switch (style) {
    case 'default':
      ctx.globalAlpha = alpha;
      drawParticleShape(ctx, shape, x, y, r, rot, color);
      return;

    case 'modern-fluid': {
      ctx.globalAlpha = alpha;
      if (alpha < 0.24 || r < 1.35) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.7, r * 0.85), 0, TAU);
        ctx.fill();
        return;
      }
      const c = Math.cos(rot);
      const s = Math.sin(rot);
      const halfLen = r * 1.9;
      ctx.strokeStyle = color;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(1.2, r * 0.92);
      ctx.beginPath();
      ctx.moveTo(x - c * halfLen, y - s * halfLen);
      ctx.lineTo(x + c * halfLen, y + s * halfLen);
      ctx.stroke();
      return;
    }

    case 'swiss-brutalist': {
      const off = Math.max(2, r * 0.35);
      const shadowInk = isDark ? '#f4f4f0' : '#111111';
      const borderInk = '#111111';
      const effectiveShape = shape === 'ring' || shape === 'glow' ? 'circle' : shape;

      ctx.globalAlpha = alpha;
      ctx.fillStyle = shadowInk;
      traceShapePath(ctx, effectiveShape, x + off, y + off, r, rot);
      ctx.fill();

      ctx.fillStyle = color;
      ctx.strokeStyle = borderInk;
      ctx.lineWidth = 1.5;
      traceShapePath(ctx, effectiveShape, x, y, r, rot);
      ctx.fill();
      ctx.stroke();
      return;
    }

    case 'editorial-pastel': {
      if (
        (shape === 'circle' || shape === 'glow') &&
        typeof ctx.createRadialGradient === 'function'
      ) {
        const outer = r * 1.18;
        const grad = ctx.createRadialGradient(x, y, 0, x, y, outer);
        if (grad && typeof grad.addColorStop === 'function') {
          const rgb = parseColorRgb(color);
          const fadeOut = rgb
            ? `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`
            : isDark
              ? 'rgba(0,0,0,0)'
              : 'rgba(255,255,255,0)';
          grad.addColorStop(0, color);
          grad.addColorStop(0.72, color);
          grad.addColorStop(1, fadeOut);
          ctx.globalAlpha = alpha * 0.9;
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x, y, outer, 0, TAU);
          ctx.fill();
          return;
        }
      }
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha * 0.26;
      traceShapePath(ctx, shape, x, y, r * 1.12, rot);
      ctx.fill();
      ctx.globalAlpha = alpha * 0.86;
      traceShapePath(ctx, shape, x, y, r, rot);
      ctx.fill();
      return;
    }

    case 'duotone': {
      const cPrimary = resolvedColors[0] ?? color;
      const cSecondary =
        resolvedColors[1] ?? (isDark ? '#f8fafc' : '#111111');
      const isEven = (index & 1) === 0;
      const fillCol = isEven ? cPrimary : cSecondary;
      const accentCol = isEven ? cSecondary : cPrimary;
      const effectiveShape = shape === 'ring' || shape === 'glow' ? 'circle' : shape;

      ctx.globalAlpha = alpha;
      ctx.fillStyle = fillCol;
      ctx.strokeStyle = accentCol;
      ctx.lineWidth = Math.max(1.2, r * 0.22);
      traceShapePath(ctx, effectiveShape, x, y, r, rot);
      ctx.fill();
      ctx.stroke();

      if (r >= 2.4) {
        ctx.fillStyle = accentCol;
        ctx.beginPath();
        ctx.arc(x, y, r * 0.34, 0, TAU);
        ctx.fill();
      }
      return;
    }

    case 'liquid-glass': {
      const effectiveShape = shape === 'ring' || shape === 'glow' ? 'circle' : shape;

      // Translucent tinted glass body
      ctx.globalAlpha = alpha * 0.38;
      ctx.fillStyle = color;
      traceShapePath(ctx, effectiveShape, x, y, r, rot);
      ctx.fill();

      // Subtle outer hairline contrast on light backgrounds
      if (!isDark) {
        ctx.globalAlpha = alpha * 0.16;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 0.8;
        traceShapePath(ctx, effectiveShape, x, y, r + 0.4, rot);
        ctx.stroke();
      }

      // Crisp luminous rim
      ctx.globalAlpha = Math.min(1, alpha * 0.92);
      ctx.strokeStyle = 'rgba(255,255,255,0.68)';
      ctx.lineWidth = Math.max(1, r * 0.14);
      traceShapePath(ctx, effectiveShape, x, y, r, rot);
      ctx.stroke();

      // Top-left curved specular highlight crescent
      if (r >= 2) {
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = Math.max(0.9, r * 0.16);
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.5, r * 0.68), Math.PI * 1.06, Math.PI * 1.48);
        ctx.stroke();

        // Bright specular catchlight dot
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.beginPath();
        ctx.arc(
          x - r * 0.34,
          y - r * 0.34,
          Math.max(0.55, r * 0.15),
          0,
          TAU
        );
        ctx.fill();
      }
      return;
    }

    case 'plushy': {
      const effectiveShape = shape === 'ring' || shape === 'glow' ? 'circle' : shape;

      // Soft offset drop shadow underneath
      ctx.globalAlpha = alpha * (isDark ? 0.3 : 0.16);
      ctx.fillStyle = 'rgba(15,23,42,1)';
      ctx.beginPath();
      ctx.arc(x + r * 0.18, y + r * 0.28, r * 0.96, 0, TAU);
      ctx.fill();

      // Main matte-saturated clay body
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      traceShapePath(ctx, effectiveShape, x, y, r, rot);
      ctx.fill();

      if (r >= 2) {
        // Subtle bottom-right shade crescent
        ctx.globalAlpha = alpha * 0.2;
        ctx.strokeStyle = 'rgba(15,23,42,1)';
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(0.9, r * 0.24);
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.5, r * 0.78), Math.PI * 0.1, Math.PI * 0.62);
        ctx.stroke();

        // Soft off-center top-left radial highlight
        const hx = x - r * 0.3;
        const hy = y - r * 0.3;
        const hr = Math.max(1, r * 0.68);
        ctx.globalAlpha = alpha;
        if (typeof ctx.createRadialGradient === 'function') {
          const grad = ctx.createRadialGradient(hx, hy, 0, hx, hy, hr);
          if (grad && typeof grad.addColorStop === 'function') {
            grad.addColorStop(0, 'rgba(255,255,255,0.55)');
            grad.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(hx, hy, hr, 0, TAU);
            ctx.fill();
            return;
          }
        }
        ctx.globalAlpha = alpha * 0.55;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(hx, hy, Math.max(0.6, r * 0.26), 0, TAU);
        ctx.fill();
      }
      return;
    }

    case 'pencil-sketch': {
      const s1 = deterministicHash(index * 12.9898);
      const s2 = deterministicHash(index * 78.233 + 1.7);
      const s3 = deterministicHash(index * 39.346 + 4.1);
      const jitter = Math.max(0.6, r * 0.14);
      const effectiveShape = shape === 'ring' || shape === 'glow' ? 'circle' : shape;

      // Subtle graphite paper wash inside
      ctx.globalAlpha = alpha * 0.1;
      ctx.fillStyle = color;
      traceShapePath(ctx, effectiveShape, x, y, r * 0.94, rot);
      ctx.fill();

      // 2-3 slightly imperfect overlapping hand-sketched outline loops
      ctx.strokeStyle = color;
      ctx.lineCap = 'round';

      ctx.globalAlpha = alpha * 0.85;
      ctx.lineWidth = Math.max(0.9, Math.min(1.8, r * 0.13));
      traceShapePath(
        ctx,
        effectiveShape,
        x + (s1 - 0.5) * jitter,
        y + (s2 - 0.5) * jitter,
        r * (0.96 + s3 * 0.08),
        rot + (s1 - 0.5) * 0.14
      );
      ctx.stroke();

      ctx.globalAlpha = alpha * 0.55;
      ctx.lineWidth = Math.max(0.7, Math.min(1.4, r * 0.09));
      traceShapePath(
        ctx,
        effectiveShape,
        x + (s2 - 0.5) * jitter * 1.35,
        y + (s3 - 0.5) * jitter * 1.35,
        r * (1.03 - s1 * 0.09),
        rot + (s2 - 0.5) * 0.22
      );
      ctx.stroke();

      if (r >= 3.5) {
        ctx.globalAlpha = alpha * 0.35;
        ctx.lineWidth = 0.7;
        traceShapePath(
          ctx,
          effectiveShape,
          x + (s3 - 0.5) * jitter * 1.5,
          y - (s1 - 0.5) * jitter * 1.5,
          r * (0.92 + s2 * 0.1),
          rot - (s3 - 0.5) * 0.18
        );
        ctx.stroke();
      }

      // Subtle diagonal pencil hatch strokes inside larger shapes
      if (r >= 4) {
        ctx.globalAlpha = alpha * 0.38;
        ctx.lineWidth = 0.75;
        const hatchR = r * 0.68;
        const step = hatchR * 0.55;
        ctx.beginPath();
        for (let k = -1; k <= 1; k++) {
          const offset = k * step;
          const halfChord = Math.sqrt(Math.max(0, hatchR * hatchR - offset * offset));
          const cx = x + offset * SQRT1_2;
          const cy = y + offset * SQRT1_2;
          const dx = halfChord * SQRT1_2;
          const dy = -halfChord * SQRT1_2;
          ctx.moveTo(cx - dx, cy - dy);
          ctx.lineTo(cx + dx, cy + dy);
        }
        ctx.stroke();
      }
      return;
    }

    case 'ink-blueprint': {
      const effectiveShape = shape === 'glow' || shape === 'ring' ? 'circle' : shape;

      // Crisp hollow technical outline
      ctx.globalAlpha = alpha * 0.9;
      ctx.strokeStyle = color;
      ctx.lineCap = 'butt';
      ctx.lineWidth = Math.max(0.9, Math.min(1.6, r * 0.14));
      traceShapePath(ctx, effectiveShape, x, y, r, rot);
      ctx.stroke();

      // Faint inner concentric CAD guide ring for larger marks
      if (r >= 5) {
        ctx.globalAlpha = alpha * 0.32;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.arc(x, y, r * 0.56, 0, TAU);
        ctx.stroke();
      }

      // 4 hairline crosshair tick marks extending outward
      const innerTick = r * 0.85;
      const outerTick = r * 1.48;
      ctx.globalAlpha = alpha * 0.78;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(x + innerTick, y);
      ctx.lineTo(x + outerTick, y);
      ctx.moveTo(x - innerTick, y);
      ctx.lineTo(x - outerTick, y);
      ctx.moveTo(x, y + innerTick);
      ctx.lineTo(x, y + outerTick);
      ctx.moveTo(x, y - innerTick);
      ctx.lineTo(x, y - outerTick);
      ctx.stroke();

      // Tiny center registration dot
      ctx.globalAlpha = alpha * 0.95;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0.75, Math.min(1.6, r * 0.16)), 0, TAU);
      ctx.fill();
      return;
    }

    case 'halftone': {
      ctx.fillStyle = color;
      ctx.globalAlpha = Math.min(1, alpha * 1.05);
      const alphaScale = 0.4 + alpha * 0.65;

      if (r < 2.2) {
        const dotR = Math.max(0.45, r * 0.65 * alphaScale);
        ctx.beginPath();
        ctx.arc(x, y, dotR, 0, TAU);
        ctx.fill();
        return;
      }

      // Crisp 45°-screen-angle 3x3 halftone dot cluster modulated by alpha
      const step = r * 0.62;
      const maxDot = step * 0.44 * alphaScale;
      for (let gx = -1; gx <= 1; gx++) {
        for (let gy = -1; gy <= 1; gy++) {
          const dNorm = Math.hypot(gx, gy) * SQRT1_2;
          const dotR = Math.max(0.45, maxDot * (1 - dNorm * 0.52));
          const dx = (gx - gy) * step * SQRT1_2;
          const dy = (gx + gy) * step * SQRT1_2;
          ctx.beginPath();
          ctx.arc(x + dx, y + dy, dotR, 0, TAU);
          ctx.fill();
        }
      }
      return;
    }
  }
}

/**
 * Ultra-lightweight Canvas 2D renderer supporting all 12 shapes, all 10 design language
 * styles, transparent backgrounds, motion trails, glow halos, composite blend modes,
 * spatial-hashed constellation links, and pointer connection lines.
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
    resolvedColors: readonly string[],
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

    // 5. Render particles using selected design language style + optional glow
    const style = options.style;
    const suppressGlow =
      style === 'swiss-brutalist' ||
      style === 'editorial-pastel' ||
      style === 'pencil-sketch' ||
      style === 'ink-blueprint' ||
      style === 'halftone';
    const useGlow = !suppressGlow && options.glow > 0;
    if (useGlow) {
      ctx.shadowBlur = options.glow;
    }

    const shape = options.shape;
    if (style === 'default') {
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]!;
        ctx.globalAlpha = p.alpha;
        if (useGlow) {
          ctx.shadowColor = p.color;
        }
        drawParticleShape(ctx, shape, p.x, p.y, p.radius, p.rotation, p.color);
      }
    } else {
      const isDark = isDarkSurface(resolvedBackground);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]!;
        if (useGlow) {
          ctx.shadowColor = p.color;
        }
        drawStyledParticle(ctx, p, shape, style, resolvedColors, isDark);
      }
    }

    // 6. Reset context state
    if (useGlow) {
      ctx.shadowBlur = 0;
    }
    ctx.lineCap = 'butt';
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
