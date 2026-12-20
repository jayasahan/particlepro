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

export const XIANXIA_HANZI_POOL: readonly string[] = Object.freeze([
  '道', '剑', '灵', '气', '阵', '仙', '风', '雷', '火', '水', '星',
  '光', '龙', '玄', '墨', '天', '极', '御', '无', '莲', '魂', '诀',
]);

export const MATRIX_SYMBOL_POOL: readonly string[] = Object.freeze([
  '0', '1', '1', '0', '0', '1', '10', '01', '0', '1',
  '{}', '[]', '=>', '::', '0x', 'λ', 'Σ', 'Δ', '/', '<', '>',
  'ア', 'イ', 'ウ', 'エ', 'オ', 'カ', 'キ', 'ク',
]);

// Authentic 8 Bagua trigrams (bit 0 = inner line, bit 1 = middle, bit 2 = outer; 1 = Yang solid, 0 = Yin broken)
const BAGUA_TRIGRAMS = [0b111, 0b011, 0b101, 0b001, 0b110, 0b010, 0b100, 0b000] as const;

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
      if (
        typeof ctx.save === 'function' &&
        typeof ctx.translate === 'function' &&
        typeof ctx.rotate === 'function' &&
        typeof ctx.bezierCurveTo === 'function' &&
        typeof ctx.restore === 'function'
      ) {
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

    case 'sword': {
      const c = Math.cos(rot);
      const s = Math.sin(rot);
      const px = (lx: number, ly: number): number => x + lx * c - ly * s;
      const py = (lx: number, ly: number): number => y + lx * s + ly * c;
      ctx.beginPath();
      ctx.moveTo(px(r * 4.4, 0), py(r * 4.4, 0));
      ctx.lineTo(px(r * 1.1, -r * 0.45), py(r * 1.1, -r * 0.45));
      ctx.lineTo(px(-r * 0.25, -r * 0.36), py(-r * 0.25, -r * 0.36));
      ctx.lineTo(px(-r * 0.25, -r * 1.1), py(-r * 0.25, -r * 1.1));
      ctx.lineTo(px(-r * 0.55, -r * 0.32), py(-r * 0.55, -r * 0.32));
      ctx.lineTo(px(-r * 1.35, 0), py(-r * 1.35, 0));
      ctx.lineTo(px(-r * 0.55, r * 0.32), py(-r * 0.55, r * 0.32));
      ctx.lineTo(px(-r * 0.25, r * 1.1), py(-r * 0.25, r * 1.1));
      ctx.lineTo(px(-r * 0.25, r * 0.36), py(-r * 0.25, r * 0.36));
      ctx.lineTo(px(r * 1.1, r * 0.45), py(r * 1.1, r * 0.45));
      ctx.closePath();
      return;
    }

    case 'arrow': {
      const c = Math.cos(rot);
      const s = Math.sin(rot);
      const px = (lx: number, ly: number): number => x + lx * c - ly * s;
      const py = (lx: number, ly: number): number => y + lx * s + ly * c;
      ctx.beginPath();
      ctx.moveTo(px(r * 3.8, 0), py(r * 3.8, 0));
      ctx.lineTo(px(r * 1.65, -r * 0.78), py(r * 1.65, -r * 0.78));
      ctx.lineTo(px(r * 2.0, -r * 0.18), py(r * 2.0, -r * 0.18));
      ctx.lineTo(px(-r * 3.8, -r * 0.16), py(-r * 3.8, -r * 0.16));
      ctx.lineTo(px(-r * 3.8, r * 0.16), py(-r * 3.8, r * 0.16));
      ctx.lineTo(px(r * 2.0, r * 0.18), py(r * 2.0, r * 0.18));
      ctx.lineTo(px(r * 1.65, r * 0.78), py(r * 1.65, r * 0.78));
      ctx.closePath();
      return;
    }

    case 'hanzi':
    case 'symbol':
      traceRotatedQuad(ctx, x, y, r * 0.95, r * 0.95, rot);
      return;

    case 'emoji':
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      return;
  }
}

/**
 * Draws any of the 17 built-in particle shapes without expensive save/restore calls
 * on simple primitives.
 */
export function drawParticleShape(
  ctx: CanvasRenderingContext2D,
  shape: ParticleShape,
  x: number,
  y: number,
  r: number,
  rot: number,
  color: string,
  glyph?: string,
  index = 0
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
      if (
        typeof ctx.save === 'function' &&
        typeof ctx.translate === 'function' &&
        typeof ctx.rotate === 'function' &&
        typeof ctx.bezierCurveTo === 'function' &&
        typeof ctx.restore === 'function'
      ) {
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

    case 'sword': {
      if (
        typeof ctx.save === 'function' &&
        typeof ctx.translate === 'function' &&
        typeof ctx.rotate === 'function'
      ) {
        const baseAlpha = ctx.globalAlpha;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);

        // 1. Soft luminous sword-qi energy wake tapering behind the hilt (-5.2r .. -1.4r)
        ctx.globalAlpha = baseAlpha * 0.22;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(-r * 5.2, 0);
        ctx.lineTo(-r * 1.4, -r * 0.56);
        ctx.lineTo(-r * 0.85, 0);
        ctx.lineTo(-r * 1.4, r * 0.56);
        ctx.closePath();
        ctx.fill();

        ctx.globalAlpha = baseAlpha * 0.45;
        ctx.beginPath();
        ctx.moveTo(-r * 3.9, 0);
        ctx.lineTo(-r * 1.3, -r * 0.22);
        ctx.lineTo(-r * 1.0, 0);
        ctx.lineTo(-r * 1.3, r * 0.22);
        ctx.closePath();
        ctx.fill();

        // 2. Sleek tapered needle-sharp double-edged blade (0 .. +4.4r, width 0.45r)
        ctx.globalAlpha = baseAlpha;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(r * 4.4, 0);
        ctx.lineTo(r * 1.15, -r * 0.45);
        ctx.lineTo(-r * 0.25, -r * 0.36);
        ctx.lineTo(-r * 0.25, r * 0.36);
        ctx.lineTo(r * 1.15, r * 0.45);
        ctx.closePath();
        ctx.fill();

        // 3. Sculpted crescent crossguard (x = -0.25r, wings +-1.15r)
        ctx.beginPath();
        ctx.moveTo(r * 0.14, -r * 1.15);
        ctx.lineTo(-r * 0.14, -r * 0.36);
        ctx.lineTo(-r * 0.52, -r * 0.46);
        ctx.lineTo(-r * 0.34, 0);
        ctx.lineTo(-r * 0.52, r * 0.46);
        ctx.lineTo(-r * 0.14, r * 0.36);
        ctx.lineTo(r * 0.14, r * 1.15);
        ctx.lineTo(-r * 0.3, r * 0.84);
        ctx.lineTo(-r * 0.52, 0);
        ctx.lineTo(-r * 0.3, -r * 0.84);
        ctx.closePath();
        ctx.fill();

        // Slender hilt & pommel gem (-1.35r)
        ctx.beginPath();
        ctx.moveTo(-r * 0.34, -r * 0.16);
        ctx.lineTo(-r * 1.24, -r * 0.12);
        ctx.lineTo(-r * 1.24, r * 0.12);
        ctx.lineTo(-r * 0.34, r * 0.16);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.arc(-r * 1.35, 0, Math.max(0.5, r * 0.26), 0, TAU);
        ctx.fill();

        // 4. Bright metallic/spirit center spine highlight
        ctx.globalAlpha = Math.min(1, baseAlpha * 0.82);
        ctx.strokeStyle = '#ffffff';
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(0.55, r * 0.14);
        ctx.beginPath();
        ctx.moveTo(-r * 0.08, 0);
        ctx.lineTo(r * 3.85, 0);
        ctx.stroke();

        ctx.globalAlpha = baseAlpha;
        ctx.restore();
      } else {
        traceShapePath(ctx, 'sword', x, y, r, rot);
        ctx.fill();
      }
      return;
    }

    case 'arrow': {
      if (
        typeof ctx.save === 'function' &&
        typeof ctx.translate === 'function' &&
        typeof ctx.rotate === 'function'
      ) {
        const baseAlpha = ctx.globalAlpha;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);

        // Subtle spirit trail behind fletchings
        ctx.globalAlpha = baseAlpha * 0.28;
        ctx.strokeStyle = color;
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(0.7, r * 0.2);
        ctx.beginPath();
        ctx.moveTo(-r * 5.2, 0);
        ctx.lineTo(-r * 3.5, 0);
        ctx.stroke();

        // Glowing shaft (-3.8r .. +3.2r)
        ctx.globalAlpha = baseAlpha;
        ctx.strokeStyle = color;
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(0.9, r * 0.28);
        ctx.beginPath();
        ctx.moveTo(-r * 3.8, 0);
        ctx.lineTo(r * 3.2, 0);
        ctx.stroke();

        // Razor barbed diamond arrowhead (+3.8r)
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(r * 3.8, 0);
        ctx.lineTo(r * 1.65, -r * 0.78);
        ctx.lineTo(r * 2.18, 0);
        ctx.lineTo(r * 1.65, r * 0.78);
        ctx.closePath();
        ctx.fill();

        // Twin angled feather fletchings at the tail (-3.8r)
        ctx.beginPath();
        ctx.moveTo(-r * 2.55, -r * 0.08);
        ctx.lineTo(-r * 3.55, -r * 0.88);
        ctx.lineTo(-r * 4.18, -r * 0.72);
        ctx.lineTo(-r * 3.38, -r * 0.08);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(-r * 2.55, r * 0.08);
        ctx.lineTo(-r * 3.55, r * 0.88);
        ctx.lineTo(-r * 4.18, r * 0.72);
        ctx.lineTo(-r * 3.38, r * 0.08);
        ctx.closePath();
        ctx.fill();

        // Bright spirit arrowhead glint
        ctx.globalAlpha = Math.min(1, baseAlpha * 0.75);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(0.5, r * 0.12);
        ctx.beginPath();
        ctx.moveTo(r * 2.15, 0);
        ctx.lineTo(r * 3.55, 0);
        ctx.stroke();

        ctx.globalAlpha = baseAlpha;
        ctx.restore();
      } else {
        traceShapePath(ctx, 'arrow', x, y, r, rot);
        ctx.fill();
      }
      return;
    }

    case 'hanzi': {
      const ch =
        glyph ||
        XIANXIA_HANZI_POOL[Math.abs(index) % XIANXIA_HANZI_POOL.length]!;
      if (typeof ctx.fillText === 'function') {
        const fontSize = Math.max(8, Math.round(r * 3.1));
        ctx.font =
          '600 ' +
          fontSize +
          'px "Noto Serif SC", "Songti SC", "STSong", "SimSun", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = color;
        if (
          Math.abs(rot) > 0.005 &&
          typeof ctx.save === 'function' &&
          typeof ctx.translate === 'function' &&
          typeof ctx.rotate === 'function'
        ) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(rot);
          ctx.fillText(ch, 0, 0);
          ctx.restore();
        } else {
          ctx.fillText(ch, x, y);
        }
      } else {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fill();
      }
      return;
    }

    case 'symbol': {
      const ch =
        glyph ||
        MATRIX_SYMBOL_POOL[Math.abs(index) % MATRIX_SYMBOL_POOL.length]!;
      if (typeof ctx.fillText === 'function') {
        const fontSize = Math.max(8, Math.round(r * 2.6));
        ctx.font =
          '600 ' +
          fontSize +
          'px "JetBrains Mono", "Roboto Mono", ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = color;
        if (
          Math.abs(rot) > 0.005 &&
          typeof ctx.save === 'function' &&
          typeof ctx.translate === 'function' &&
          typeof ctx.rotate === 'function'
        ) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(rot);
          ctx.fillText(ch, 0, 0);
          ctx.restore();
        } else {
          ctx.fillText(ch, x, y);
        }
      } else {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fill();
      }
      return;
    }

    case 'emoji': {
      const ch = glyph ?? '✨';
      if (typeof ctx.fillText === 'function') {
        const fontSize = Math.max(10, Math.round(r * 2.8));
        ctx.font =
          fontSize +
          'px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (
          typeof ctx.save === 'function' &&
          typeof ctx.translate === 'function' &&
          typeof ctx.rotate === 'function'
        ) {
          ctx.save();
          ctx.translate(x, y);
          if (Math.abs(rot) > 0.005) {
            ctx.rotate(rot);
          }
          ctx.fillText(ch, 0, 0);
          ctx.restore();
        } else {
          ctx.fillText(ch, x, y);
        }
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
      drawParticleShape(ctx, shape, x, y, r, rot, color, p.glyph, index);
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

    case 'ink-wash': {
      const s1 = deterministicHash(index * 19.193 + 0.7);
      const s2 = deterministicHash(index * 47.731 + 2.3);
      const haloR = r * (1.85 + s1 * 0.25);
      const bleedX = x + (s1 - 0.5) * r * 0.28;
      const bleedY = y + (s2 - 0.5) * r * 0.28;

      // 1. Soft organic watercolor / sumi-e ink-bleed outer halo
      if (typeof ctx.createRadialGradient === 'function') {
        const grad = ctx.createRadialGradient(bleedX, bleedY, 0, bleedX, bleedY, haloR);
        if (grad && typeof grad.addColorStop === 'function') {
          const rgb = parseColorRgb(color);
          const fadeOut = rgb
            ? `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`
            : 'rgba(0,0,0,0)';
          grad.addColorStop(0, color);
          grad.addColorStop(0.55, color);
          grad.addColorStop(1, fadeOut);
          ctx.globalAlpha = alpha * 0.16;
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(bleedX, bleedY, haloR, 0, TAU);
          ctx.fill();
        } else {
          ctx.globalAlpha = alpha * 0.16;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(bleedX, bleedY, haloR, 0, TAU);
          ctx.fill();
        }
      } else {
        ctx.globalAlpha = alpha * 0.16;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(bleedX, bleedY, haloR, 0, TAU);
        ctx.fill();
      }

      // 2. Subtle calligraphic brush-flick taper stroke
      if (r >= 1.5 && shape !== 'hanzi' && shape !== 'symbol' && shape !== 'emoji') {
        const c = Math.cos(rot);
        const s = Math.sin(rot);
        ctx.globalAlpha = alpha * 0.34;
        ctx.strokeStyle = color;
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(0.8, r * 0.36);
        ctx.beginPath();
        ctx.moveTo(x - c * r * 1.85, y - s * r * 1.85);
        ctx.lineTo(x + c * r * 0.45, y + s * r * 0.45);
        ctx.stroke();
      }

      // 3. Bold calligraphic core shape
      ctx.globalAlpha = Math.min(1, alpha * 0.92);
      drawParticleShape(ctx, shape, x, y, r, rot, color, p.glyph, index);

      // 4. Faint vermilion (light rice-paper) or imperial gold (dark midnight) spirit seal fleck
      if (index % 7 === 0 && r >= 1.4) {
        ctx.globalAlpha = Math.min(1, alpha * 0.72);
        ctx.fillStyle = isDark ? '#f3c969' : '#c93b2b';
        ctx.beginPath();
        ctx.arc(
          x + r * (0.45 + s1 * 0.35),
          y - r * (0.35 + s2 * 0.35),
          Math.max(0.7, r * 0.25),
          0,
          TAU
        );
        ctx.fill();
      }
      return;
    }
  }
}

function renderBaguaFormation(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: NormalizedParticleOptions,
  resolvedColors: readonly string[],
  time: number
): void {
  const baseR = Math.min(width, height) * 0.36 * options.spread;
  if (baseR <= 4) return;

  const cx = width * 0.5;
  const cy = height * 0.5;
  const strokeCol = resolvedColors[0] ?? '#f5d078';
  const baseAlpha = Math.max(0.08, Math.min(1, options.opacity));

  ctx.strokeStyle = strokeCol;
  ctx.lineCap = 'round';

  // 1. Two crisp concentric sacred circles (inner core + outer halo + delicate companion guide)
  ctx.lineWidth = Math.max(0.9, Math.min(1.8, baseR * 0.008));
  ctx.globalAlpha = baseAlpha * 0.22;
  ctx.beginPath();
  ctx.arc(cx, cy, baseR * 1.05, 0, TAU);
  ctx.stroke();

  ctx.globalAlpha = baseAlpha * 0.18;
  ctx.beginPath();
  ctx.arc(cx, cy, baseR * 0.32, 0, TAU);
  ctx.stroke();

  ctx.lineWidth = Math.max(0.65, Math.min(1.2, baseR * 0.005));
  ctx.globalAlpha = baseAlpha * 0.13;
  ctx.beginPath();
  ctx.arc(cx, cy, baseR * 0.99, 0, TAU);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, baseR * 0.54, 0, TAU);
  ctx.stroke();

  // 2. Subtle octagon & 8-point sacred star connecting cardinal points
  const starRot = time * 0.14;
  const starR = baseR * 0.99;
  ctx.globalAlpha = baseAlpha * 0.14;
  ctx.beginPath();
  for (let k = 0; k < 8; k++) {
    const a0 = (k * TAU) / 8 + starRot;
    const px = cx + Math.cos(a0) * starR;
    const py = cy + Math.sin(a0) * starR;
    if (k === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();

  // Interlaced cardinal octagram lines
  ctx.globalAlpha = baseAlpha * 0.09;
  ctx.beginPath();
  for (let k = 0; k < 8; k++) {
    const a0 = (k * TAU) / 8 + starRot;
    const a1 = (((k + 3) % 8) * TAU) / 8 + starRot;
    ctx.moveTo(cx + Math.cos(a0) * starR, cy + Math.sin(a0) * starR);
    ctx.lineTo(cx + Math.cos(a1) * starR, cy + Math.sin(a1) * starR);
  }
  ctx.stroke();

  // 3. 8 Authentic Bagua trigram bar trios around the mid-ring (counter-rotating at -0.35 * t)
  const trigramR = baseR * 0.68;
  const halfLen = baseR * 0.115;
  const gapHalf = halfLen * 0.22;
  const barStep = baseR * 0.046;

  ctx.globalAlpha = baseAlpha * 0.28;
  ctx.lineWidth = Math.max(1.2, Math.min(2.6, baseR * 0.015));
  ctx.beginPath();
  for (let k = 0; k < 8; k++) {
    const mask = BAGUA_TRIGRAMS[k]!;
    const ang = (k * TAU) / 8 - time * 0.35;
    const rx = Math.cos(ang);
    const ry = Math.sin(ang);
    const tx = -ry;
    const ty = rx;

    for (let line = 0; line < 3; line++) {
      const rr = trigramR + (line - 1) * barStep;
      const bx = cx + rx * rr;
      const by = cy + ry * rr;
      if (((mask >> line) & 1) === 1) {
        // Solid Yang bar
        ctx.moveTo(bx - tx * halfLen, by - ty * halfLen);
        ctx.lineTo(bx + tx * halfLen, by + ty * halfLen);
      } else {
        // Broken Yin bar
        ctx.moveTo(bx - tx * halfLen, by - ty * halfLen);
        ctx.lineTo(bx - tx * gapHalf, by - ty * gapHalf);
        ctx.moveTo(bx + tx * gapHalf, by + ty * gapHalf);
        ctx.lineTo(bx + tx * halfLen, by + ty * halfLen);
      }
    }
  }
  ctx.stroke();
}

function drawBlossomPetal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  color: string,
  alpha: number
): void {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const px = (lx: number, ly: number): number => x + lx * c - ly * s;
  const py = (lx: number, ly: number): number => y + lx * s + ly * c;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(px(-r * 1.35, 0), py(-r * 1.35, 0));
  ctx.lineTo(px(-r * 0.25, -r * 0.72), py(-r * 0.25, -r * 0.72));
  ctx.lineTo(px(r * 1.05, -r * 0.42), py(r * 1.05, -r * 0.42));
  ctx.lineTo(px(r * 0.78, 0), py(r * 0.78, 0));
  ctx.lineTo(px(r * 1.05, r * 0.42), py(r * 1.05, r * 0.42));
  ctx.lineTo(px(-r * 0.25, r * 0.72), py(-r * 0.25, r * 0.72));
  ctx.closePath();
  ctx.fill();
}

function renderInkScrollWashOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: NormalizedParticleOptions,
  resolvedColors: readonly string[],
  time: number
): void {
  const half = Math.max(1, Math.floor(resolvedColors.length * 0.5));
  const inkCol = resolvedColors[0] ?? '#18181b';
  const accentCol = resolvedColors[half] ?? resolvedColors[1] ?? '#b91c1c';
  const baseAlpha = Math.max(0.08, Math.min(1, options.opacity));
  const diag = Math.hypot(width, height);

  // Sweeping painterly wash ribbons covering opposite corners of the element/page
  ctx.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {
    const isAccent = pass === 1;
    ctx.strokeStyle = isAccent ? accentCol : inkCol;
    for (let k = 0; k < 4; k++) {
      const sway = Math.sin(time * (0.28 + k * 0.06) + k * 1.7 + pass * 2.1) * height * 0.07;
      const startX = isAccent ? width * (0.22 + k * 0.14) : -width * 0.08;
      const startY = isAccent ? -height * 0.08 : height * (0.35 + k * 0.15);
      const endX = isAccent ? width * 1.08 : width * (0.78 - k * 0.1);
      const endY = isAccent ? height * (0.48 + k * 0.12) : height * 1.08;
      const cx1 = (startX + endX) * 0.5 + sway;
      const cy1 = (startY + endY) * 0.5 - sway * 0.8;
      ctx.globalAlpha = baseAlpha * (0.08 + (k === 1 ? 0.07 : 0.02));
      ctx.lineWidth = Math.max(16, diag * (0.055 + (k % 2) * 0.035) * options.spread);
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(cx1, cy1);
      ctx.lineTo(endX, endY);
      ctx.stroke();
    }
  }
}

function renderGoldBugsAura(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: NormalizedParticleOptions,
  resolvedColors: readonly string[],
  time: number
): void {
  const gold = resolvedColors[0] ?? '#fbbf24';
  const baseAlpha = Math.max(0.08, Math.min(1, options.opacity));
  const pad = Math.min(width, height) * 0.03;
  const wave = 0.5 + 0.5 * Math.sin(time * 1.6);

  // Subtle glowing gnawed perimeter frame hugging element borders
  ctx.strokeStyle = gold;
  ctx.lineWidth = Math.max(1.5, Math.min(5, Math.min(width, height) * 0.008));
  ctx.globalAlpha = baseAlpha * (0.14 + wave * 0.1);
  ctx.beginPath();
  ctx.moveTo(pad, pad);
  ctx.lineTo(width - pad, pad);
  ctx.lineTo(width - pad, height - pad);
  ctx.lineTo(pad, height - pad);
  ctx.closePath();
  ctx.stroke();

  // Inner scalloped shimmer glow where beetles creep inward
  if (typeof ctx.createRadialGradient === 'function') {
    const cx = width * (0.5 + Math.sin(time * 0.35) * 0.16);
    const cy = height * (0.5 + Math.cos(time * 0.28) * 0.12);
    const outerR = Math.min(width, height) * 0.48 * options.spread;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, outerR);
    if (grad && typeof grad.addColorStop === 'function') {
      grad.addColorStop(0, gold);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.globalAlpha = baseAlpha * 0.09;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, TAU);
      ctx.fill();
    }
  }
}

function renderYinYangOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: NormalizedParticleOptions,
  resolvedColors: readonly string[],
  time: number,
  isSakura: boolean
): void {
  const baseR = Math.min(width, height) * 0.38 * options.spread;
  if (baseR <= 6) return;
  const cx = width * 0.5;
  const cy = height * 0.5;
  const half = Math.max(1, Math.floor(resolvedColors.length * 0.5));
  const colA = resolvedColors[0] ?? (isSakura ? '#f9a8d4' : '#e0f2fe');
  const colB = resolvedColors[half] ?? resolvedColors[1] ?? (isSakura ? '#fff1f2' : '#1e293b');
  const baseAlpha = Math.max(0.08, Math.min(1, options.opacity));
  const speed = isSakura ? 0.48 : 0.75;

  ctx.lineCap = 'round';
  for (let arm = 0; arm < 2; arm++) {
    const col = arm === 0 ? colA : colB;
    const armOffset = arm * Math.PI;
    ctx.strokeStyle = col;
    ctx.globalAlpha = baseAlpha * (isSakura ? 0.18 : 0.24);
    ctx.lineWidth = Math.max(2, baseR * (isSakura ? 0.045 : 0.09));
    ctx.beginPath();
    const steps = 28;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const ang = armOffset + u * 3.65 - time * speed;
      const r = baseR * (0.08 + u * 0.96);
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Twin eye glow nodes for Yin-Yang spiral
    if (!isSakura) {
      const eyeAng = armOffset - time * speed + 1.15;
      const ex = cx + Math.cos(eyeAng) * baseR * 0.34;
      const ey = cy + Math.sin(eyeAng) * baseR * 0.34;
      ctx.fillStyle = col;
      ctx.globalAlpha = baseAlpha * 0.55;
      ctx.beginPath();
      ctx.arc(ex, ey, Math.max(2.5, baseR * 0.06), 0, TAU);
      ctx.fill();
    }
  }
}

function renderSummoningFormationOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: NormalizedParticleOptions,
  resolvedColors: readonly string[],
  time: number
): void {
  const baseR = Math.min(width, height) * 0.4 * options.spread;
  if (baseR <= 6) return;
  const cx = width * 0.5;
  const cy = height * 0.5;
  const yScale = 0.92;
  const primary = resolvedColors[0] ?? '#fbbf24';
  const secondary = resolvedColors[1] ?? '#38bdf8';
  const baseAlpha = Math.max(0.08, Math.min(1, options.opacity));

  // 1. Rising vertical summoning light pillar shafts
  ctx.lineCap = 'round';
  ctx.strokeStyle = primary;
  for (let k = -2; k <= 2; k++) {
    const lx = cx + k * baseR * 0.28 + Math.sin(time * 0.9 + k) * baseR * 0.03;
    ctx.globalAlpha = baseAlpha * (0.06 + (k === 0 ? 0.08 : 0));
    ctx.lineWidth = Math.max(2, baseR * (k === 0 ? 0.14 : 0.045));
    ctx.beginPath();
    ctx.moveTo(lx, cy + baseR * 0.45);
    ctx.lineTo(lx, Math.max(0, cy - baseR * 1.15));
    ctx.stroke();
  }

  // 2. Outer concentric sacred rings
  ctx.strokeStyle = primary;
  ctx.lineWidth = Math.max(1, baseR * 0.011);
  ctx.globalAlpha = baseAlpha * 0.34;
  ctx.beginPath();
  ctx.arc(cx, cy, baseR, 0, TAU);
  ctx.stroke();

  ctx.strokeStyle = secondary;
  ctx.globalAlpha = baseAlpha * 0.26;
  ctx.lineWidth = Math.max(0.8, baseR * 0.007);
  ctx.beginPath();
  ctx.arc(cx, cy, baseR * 0.88, 0, TAU);
  ctx.stroke();

  ctx.strokeStyle = primary;
  ctx.globalAlpha = baseAlpha * 0.28;
  ctx.beginPath();
  ctx.arc(cx, cy, baseR * 0.62, 0, TAU);
  ctx.stroke();

  ctx.globalAlpha = baseAlpha * 0.22;
  ctx.beginPath();
  ctx.arc(cx, cy, baseR * 0.34, 0, TAU);
  ctx.stroke();

  // 3. Rotating pentagram & outer pentagon seal
  const rot = time * 0.16 - Math.PI / 2;
  ctx.strokeStyle = primary;
  ctx.globalAlpha = baseAlpha * 0.28;
  ctx.lineWidth = Math.max(1, baseR * 0.009);
  ctx.beginPath();
  for (let k = 0; k < 5; k++) {
    const a0 = rot + (k * TAU) / 5;
    const px = cx + Math.cos(a0) * baseR * 0.88;
    const py = cy + Math.sin(a0) * baseR * 0.88 * yScale;
    if (k === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.globalAlpha = baseAlpha * 0.2;
  ctx.beginPath();
  for (let k = 0; k < 5; k++) {
    const a0 = rot + (k * TAU) / 5;
    const a1 = rot + (((k + 2) % 5) * TAU) / 5;
    ctx.moveTo(cx + Math.cos(a0) * baseR * 0.88, cy + Math.sin(a0) * baseR * 0.88 * yScale);
    ctx.lineTo(cx + Math.cos(a1) * baseR * 0.88, cy + Math.sin(a1) * baseR * 0.88 * yScale);
  }
  ctx.stroke();

  // 4. Radial rune tick marks spinning on the outer collar
  ctx.strokeStyle = secondary;
  ctx.globalAlpha = baseAlpha * 0.32;
  ctx.lineWidth = Math.max(1, baseR * 0.008);
  ctx.beginPath();
  for (let k = 0; k < 24; k++) {
    const a0 = (k * TAU) / 24 - time * 0.22;
    const r0 = baseR * 0.91;
    const r1 = baseR * (k % 3 === 0 ? 1.03 : 0.97);
    ctx.moveTo(cx + Math.cos(a0) * r0, cy + Math.sin(a0) * r0 * yScale);
    ctx.lineTo(cx + Math.cos(a0) * r1, cy + Math.sin(a0) * r1 * yScale);
  }
  ctx.stroke();

  // 5. Five glowing corner vertex nodes
  ctx.fillStyle = primary;
  ctx.globalAlpha = baseAlpha * 0.45;
  for (let k = 0; k < 5; k++) {
    const a0 = rot + (k * TAU) / 5;
    ctx.beginPath();
    ctx.arc(
      cx + Math.cos(a0) * baseR * 0.88,
      cy + Math.sin(a0) * baseR * 0.88 * yScale,
      Math.max(2, baseR * 0.03),
      0,
      TAU
    );
    ctx.fill();
  }
}

function renderSealScriptAura(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: NormalizedParticleOptions,
  resolvedColors: readonly string[],
  time: number
): void {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const r = Math.min(width, height) * (0.28 + Math.sin(time * 1.1) * 0.02) * options.spread;
  const col = resolvedColors[0] ?? '#e2f8f5';
  const baseAlpha = Math.max(0.08, Math.min(1, options.opacity));
  if (typeof ctx.createRadialGradient === 'function') {
    const grad = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r * 1.45);
    if (grad && typeof grad.addColorStop === 'function') {
      grad.addColorStop(0, col);
      grad.addColorStop(0.55, col);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.globalAlpha = baseAlpha * 0.24;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.45, 0, TAU);
      ctx.fill();
    }
  }
  ctx.strokeStyle = col;
  ctx.globalAlpha = baseAlpha * 0.24;
  ctx.lineWidth = Math.max(1, r * 0.015);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.stroke();
}

function renderSwordRainStreaks(
  ctx: CanvasRenderingContext2D,
  particles: readonly ProjectedParticle[],
  options: NormalizedParticleOptions,
  height: number
): void {
  const baseAlpha = Math.max(0.08, Math.min(1, options.opacity));
  const len = Math.min(particles.length, 160);
  const streakLen = Math.max(36, height * 0.2);
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1, options.size * 0.28);
  for (let i = 0; i < len; i++) {
    const p = particles[i]!;
    const dx = Math.cos(p.rotation);
    const dy = Math.sin(p.rotation);
    ctx.strokeStyle = p.color;
    ctx.globalAlpha = baseAlpha * 0.22;
    ctx.beginPath();
    ctx.moveTo(p.x - dx * streakLen, p.y - dy * streakLen);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
}

function renderLightningNetworkArcs(
  ctx: CanvasRenderingContext2D,
  particles: readonly ProjectedParticle[],
  options: NormalizedParticleOptions,
  width: number,
  height: number,
  time: number
): void {
  const maxDist = Math.min(width, height) * 0.28 * options.spread;
  if (maxDist <= 10) return;
  const maxDistSq = maxDist * maxDist;
  const nodeLimit = Math.min(particles.length, 75);
  const flickerTick = Math.floor(time * 12);
  const baseAlpha = Math.max(0.08, Math.min(1, options.opacity));
  ctx.lineCap = 'round';

  for (let i = 0; i < nodeLimit; i++) {
    const a = particles[i]!;
    let bolts = 0;
    for (let j = i + 1; j < nodeLimit && bolts < 3; j++) {
      const b = particles[j]!;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < maxDistSq && d2 > 64) {
        const d = Math.sqrt(d2);
        const nx = -dy / d;
        const ny = dx / d;
        const segs = 5;
        ctx.strokeStyle = a.color;
        ctx.lineWidth = Math.max(0.9, Math.min(2.2, (1 - d / maxDist) * 2.4));
        ctx.globalAlpha = baseAlpha * (1 - d / maxDist) * 0.82;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        for (let s = 1; s < segs; s++) {
          const frac = s / segs;
          const hash = deterministicHash(i * 31.7 + j * 17.3 + s * 11.1 + flickerTick * 5.9) - 0.5;
          const jag = hash * Math.min(24, d * 0.2);
          ctx.lineTo(a.x + dx * frac + nx * jag, a.y + dy * frac + ny * jag);
        }
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        bolts++;
      }
    }
  }
}

function renderSpiritSwordOrbitRing(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: NormalizedParticleOptions,
  resolvedColors: readonly string[],
  time: number
): void {
  const cx = width * 0.5;
  const cy = height * 0.54;
  const rx = width * 0.39 * options.spread;
  const ry = height * 0.14 * options.spread;
  const col = resolvedColors[0] ?? '#67e8f9';
  const baseAlpha = Math.max(0.08, Math.min(1, options.opacity));
  if (rx <= 8 || ry <= 4) return;

  for (let ring = 0; ring < 2; ring++) {
    const scale = ring === 0 ? 1 : 0.84;
    ctx.strokeStyle = ring === 0 ? col : (resolvedColors[1] ?? col);
    ctx.globalAlpha = baseAlpha * (ring === 0 ? 0.32 : 0.2);
    ctx.lineWidth = Math.max(1, Math.min(2.2, rx * 0.008));
    ctx.beginPath();
    const segs = 40;
    for (let s = 0; s <= segs; s++) {
      const ang = (s * TAU) / segs + time * (ring === 0 ? 0.25 : -0.32);
      const px = cx + Math.cos(ang) * rx * scale;
      const py = cy + Math.sin(ang) * ry * scale;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }
}

function renderLotusFlameOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: NormalizedParticleOptions,
  resolvedColors: readonly string[],
  time: number
): void {
  const cx = width * 0.5;
  const baseY = height * 0.68;
  const baseR = Math.min(width, height) * 0.34 * options.spread;
  if (baseR <= 6) return;
  const colA = resolvedColors[0] ?? '#f472b6';
  const colB = resolvedColors[1] ?? '#fb7185';
  const colC = resolvedColors[2] ?? '#a855f7';
  const baseAlpha = Math.max(0.08, Math.min(1, options.opacity));

  // 1. Perspective ground runic circle
  ctx.strokeStyle = colC;
  ctx.lineWidth = Math.max(1, baseR * 0.014);
  ctx.globalAlpha = baseAlpha * 0.32;
  for (const rMul of [1.05, 0.78]) {
    ctx.beginPath();
    for (let s = 0; s <= 36; s++) {
      const ang = (s * TAU) / 36 + time * 0.24;
      const px = cx + Math.cos(ang) * baseR * rMul;
      const py = baseY + Math.sin(ang) * baseR * rMul * 0.28;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  // 2. Glowing blooming lotus flame silhouette
  const petals = 7;
  for (let k = 0; k < petals; k++) {
    const spreadAng = ((k - (petals - 1) * 0.5) / petals) * Math.PI * 0.85;
    const flutter = Math.sin(time * 2.1 + k * 0.9) * 0.06;
    const tipX = cx + Math.sin(spreadAng + flutter) * baseR * 0.66;
    const tipY = baseY - Math.cos(spreadAng * 0.75) * baseR * (0.95 + (k === 3 ? 0.2 : 0));
    const midL = baseR * 0.22;
    ctx.fillStyle = k % 2 === 0 ? colA : colB;
    ctx.globalAlpha = baseAlpha * (k === 3 ? 0.32 : 0.2);
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(
      (cx + tipX) * 0.5 - Math.cos(spreadAng) * midL,
      (baseY + tipY) * 0.5 + Math.sin(spreadAng) * midL * 0.3
    );
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(
      (cx + tipX) * 0.5 + Math.cos(spreadAng) * midL,
      (baseY + tipY) * 0.5 - Math.sin(spreadAng) * midL * 0.3
    );
    ctx.closePath();
    ctx.fill();
  }
}

function renderMoonlitBeams(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: NormalizedParticleOptions,
  resolvedColors: readonly string[],
  time: number
): void {
  const beamCol = resolvedColors[0] ?? '#7dd3fc';
  const baseAlpha = Math.max(0.08, Math.min(1, options.opacity));
  ctx.strokeStyle = beamCol;
  ctx.lineCap = 'butt';
  for (let k = 0; k < 4; k++) {
    const sway = Math.sin(time * 0.22 + k * 1.4) * width * 0.04;
    const topX = width * (0.08 + k * 0.24) + sway;
    const botX = topX + width * 0.24;
    ctx.globalAlpha = baseAlpha * (0.06 + (k === 1 ? 0.04 : 0.02));
    ctx.lineWidth = Math.max(24, width * (0.08 + (k % 2) * 0.05));
    ctx.beginPath();
    ctx.moveTo(topX, -20);
    ctx.lineTo(botX, height + 20);
    ctx.stroke();
  }
}

function renderSilkRibbonsOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: NormalizedParticleOptions,
  resolvedColors: readonly string[],
  time: number
): void {
  const baseAlpha = Math.max(0.06, Math.min(1, options.opacity));
  ctx.lineCap = 'round';
  for (let strand = 0; strand < 5; strand++) {
    const col = resolvedColors[strand % Math.max(1, resolvedColors.length)] ?? '#818cf8';
    ctx.strokeStyle = col;
    ctx.globalAlpha = baseAlpha * (0.12 + (strand === 2 ? 0.08 : 0.02));
    ctx.lineWidth = Math.max(8, height * (0.04 + (strand % 2) * 0.022));
    ctx.beginPath();
    const steps = 28;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const sx = u * width;
      const n = u * 2 - 1;
      const bandY = 0.5 + (strand - 2) * 0.11;
      const crest =
        Math.sin(n * Math.PI * 1.4 + time * (0.75 + strand * 0.12) + strand * 1.1) * 0.11 +
        Math.cos(n * Math.PI * 2.6 - time * 0.55 + strand * 0.7) * 0.035;
      const sy = (bandY + crest) * height;
      if (s === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
  }
}

function renderBlackHoleCore(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: NormalizedParticleOptions,
  resolvedColors: readonly string[],
  resolvedBackground: string
): void {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const coreR = Math.min(width, height) * 0.115 * Math.min(1.4, options.spread);
  if (coreR <= 3) return;
  const ringCol = resolvedColors[0] ?? '#fbbf24';
  const baseAlpha = Math.max(0.1, Math.min(1, options.opacity));
  const bg = resolvedBackground && resolvedBackground !== 'transparent' ? resolvedBackground : '#030408';

  if (typeof ctx.createRadialGradient === 'function') {
    const grad = ctx.createRadialGradient(cx, cy, coreR * 0.85, cx, cy, coreR * 1.9);
    if (grad && typeof grad.addColorStop === 'function') {
      grad.addColorStop(0, ringCol);
      grad.addColorStop(0.35, ringCol);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.globalAlpha = baseAlpha * 0.38;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR * 1.9, 0, TAU);
      ctx.fill();
    }
  }

  // Dark event horizon shadow core (paint with source-over so additive blend modes don't erase it)
  const prevComp = ctx.globalCompositeOperation;
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = bg;
  ctx.globalAlpha = 0.96;
  ctx.beginPath();
  ctx.arc(cx, cy, coreR, 0, TAU);
  ctx.fill();
  ctx.globalCompositeOperation = prevComp;

  // Sharp photon ring rim
  ctx.strokeStyle = ringCol;
  ctx.globalAlpha = baseAlpha * 0.72;
  ctx.lineWidth = Math.max(1.2, coreR * 0.08);
  ctx.beginPath();
  ctx.arc(cx, cy, coreR * 1.02, 0, TAU);
  ctx.stroke();
}

function renderStormLightningOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: NormalizedParticleOptions,
  resolvedColors: readonly string[],
  time: number
): void {
  const scaledT = time * 0.68;
  const phase = ((scaledT % 2.4) + 2.4) % 2.4;
  if (phase > 0.42) return;
  const flashStrength = Math.pow(1 - phase / 0.42, 1.5);
  const boltSeed = Math.floor(scaledT / 2.4);
  const col = resolvedColors[0] ?? '#e0f2fe';
  const baseAlpha = Math.max(0.1, Math.min(1, options.opacity)) * flashStrength;
  const startX = width * (0.18 + deterministicHash(boltSeed * 19.3) * 0.64);

  // Ambient upper cloud sheet glow flash
  if (typeof ctx.createRadialGradient === 'function') {
    const grad = ctx.createRadialGradient(startX, height * 0.06, 0, startX, height * 0.14, width * 0.55);
    if (grad && typeof grad.addColorStop === 'function') {
      grad.addColorStop(0, col);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.globalAlpha = baseAlpha * 0.28;
      ctx.fillRect(0, 0, width, height * 0.55);
    }
  }

  // Main jagged forked bolt from sky to ground
  ctx.strokeStyle = col;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1.6, width * 0.0045);
  ctx.globalAlpha = baseAlpha * 0.92;
  let x = startX;
  let y = 0;
  const segs = 12;
  ctx.beginPath();
  ctx.moveTo(x, y);
  let forkX = x;
  let forkY = y;
  for (let s = 1; s <= segs; s++) {
    const jitter = (deterministicHash(boltSeed * 71.1 + s * 13.7) - 0.5) * width * 0.09;
    x = Math.max(12, Math.min(width - 12, x + jitter));
    y = (s / segs) * height * 0.88;
    ctx.lineTo(x, y);
    if (s === 5) {
      forkX = x;
      forkY = y;
    }
  }
  ctx.stroke();

  // Secondary branch fork
  ctx.lineWidth = Math.max(0.9, width * 0.0022);
  ctx.globalAlpha = baseAlpha * 0.65;
  ctx.beginPath();
  ctx.moveTo(forkX, forkY);
  let bx = forkX;
  let by = forkY;
  for (let s = 1; s <= 5; s++) {
    bx += (deterministicHash(boltSeed * 43.9 + s * 9.3) - 0.35) * width * 0.075;
    by += height * 0.08;
    ctx.lineTo(bx, by);
  }
  ctx.stroke();
}

function renderLissajousGuides(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: NormalizedParticleOptions,
  resolvedColors: readonly string[],
  time: number
): void {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const unit = Math.min(width, height) * 0.36 * options.spread;
  if (unit <= 8) return;
  const baseAlpha = Math.max(0.08, Math.min(1, options.opacity));
  ctx.lineWidth = 1;
  for (let loop = 0; loop < 3; loop++) {
    const fx = loop === 0 ? 3 : loop === 1 ? 2 : 5;
    const fy = loop === 0 ? 2 : loop === 1 ? 3 : 4;
    const delta = time * 0.22 + loop * 1.0472;
    ctx.strokeStyle = resolvedColors[loop % Math.max(1, resolvedColors.length)] ?? '#38bdf8';
    ctx.globalAlpha = baseAlpha * 0.16;
    ctx.beginPath();
    const segs = 90;
    for (let s = 0; s <= segs; s++) {
      const u = (s / segs) * TAU;
      const px = cx + Math.sin(fx * u + delta) * unit * 1.1;
      const py = cy + Math.sin(fy * u) * unit * 0.92;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
}

function renderMetaballBridges(
  ctx: CanvasRenderingContext2D,
  particles: readonly ProjectedParticle[],
  options: NormalizedParticleOptions,
  width: number,
  height: number
): void {
  const maxDist = Math.min(width, height) * 0.22 * options.spread;
  if (maxDist <= 8) return;
  const maxDistSq = maxDist * maxDist;
  const limit = Math.min(particles.length, 48);
  const baseAlpha = Math.max(0.08, Math.min(1, options.opacity));
  ctx.lineCap = 'round';
  for (let i = 0; i < limit; i++) {
    const a = particles[i]!;
    for (let j = i + 1; j < limit; j++) {
      const b = particles[j]!;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < maxDistSq && d2 > 4) {
        const d = Math.sqrt(d2);
        const f = 1 - d / maxDist;
        ctx.strokeStyle = a.color;
        ctx.globalAlpha = baseAlpha * f * 0.34;
        ctx.lineWidth = Math.max(2, (a.radius + b.radius) * 0.72 * f);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
  }
}

function drawSkyLantern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  color: string,
  alpha: number
): void {
  const w = r * 0.85;
  const h = r * 1.15;
  // Soft warm outer glow halo
  if (typeof ctx.createRadialGradient === 'function') {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r * 2.2);
    if (grad && typeof grad.addColorStop === 'function') {
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.globalAlpha = alpha * 0.34;
      ctx.beginPath();
      ctx.arc(x, y, r * 2.2, 0, TAU);
      ctx.fill();
    }
  }
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const px = (lx: number, ly: number): number => x + lx * c - ly * s;
  const py = (lx: number, ly: number): number => y + lx * s + ly * c;
  // Rounded glowing paper lantern body
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha * 0.9;
  ctx.beginPath();
  ctx.moveTo(px(-w * 0.55, h), py(-w * 0.55, h));
  ctx.lineTo(px(-w, -h * 0.2), py(-w, -h * 0.2));
  ctx.lineTo(px(-w * 0.65, -h), py(-w * 0.65, -h));
  ctx.lineTo(px(w * 0.65, -h), py(w * 0.65, -h));
  ctx.lineTo(px(w, -h * 0.2), py(w, -h * 0.2));
  ctx.lineTo(px(w * 0.55, h), py(w * 0.55, h));
  ctx.closePath();
  ctx.fill();
  // Bright inner candle flame core near bottom rim
  ctx.fillStyle = '#fffbeb';
  ctx.globalAlpha = Math.min(1, alpha * 0.95);
  ctx.beginPath();
  ctx.arc(px(0, h * 0.45), py(0, h * 0.45), Math.max(1, r * 0.26), 0, TAU);
  ctx.fill();
}

function renderBentoBorderBeam(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: NormalizedParticleOptions,
  resolvedColors: readonly string[],
  time: number
): void {
  const padX = width * (1 - 0.88 * Math.min(1.08, options.spread)) * 0.5;
  const padY = height * (1 - 0.88 * Math.min(1.08, options.spread)) * 0.5;
  const x0 = Math.max(4, padX);
  const y0 = Math.max(4, padY);
  const rw = Math.max(8, width - x0 * 2);
  const rh = Math.max(8, height - y0 * 2);
  const col = resolvedColors[0] ?? '#38bdf8';
  const col2 = resolvedColors[1] ?? col;
  const baseAlpha = Math.max(0.08, Math.min(1, options.opacity));

  // Crisp subtle base frame
  ctx.strokeStyle = col;
  ctx.globalAlpha = baseAlpha * 0.2;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x0 + rw, y0);
  ctx.lineTo(x0 + rw, y0 + rh);
  ctx.lineTo(x0, y0 + rh);
  ctx.closePath();
  ctx.stroke();

  // Racing glowing beam segments around perimeter
  const perim = (rw + rh) * 2;
  const samplePerim = (uRaw: number): [number, number] => {
    const u = ((uRaw % 1) + 1) % 1;
    let d = u * perim;
    if (d <= rw) return [x0 + d, y0];
    d -= rw;
    if (d <= rh) return [x0 + rw, y0 + d];
    d -= rh;
    if (d <= rw) return [x0 + rw - d, y0 + rh];
    d -= rw;
    return [x0, y0 + rh - d];
  };
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(2, Math.min(4, options.size * 0.75));
  for (let beam = 0; beam < 2; beam++) {
    const head = (time * 0.24 + beam * 0.5) % 1;
    ctx.strokeStyle = beam === 0 ? col : col2;
    for (let s = 0; s < 16; s++) {
      const f = s / 16;
      const [ax, ay] = samplePerim(head - f * 0.14);
      const [bx, by] = samplePerim(head - (f + 1 / 16) * 0.14);
      ctx.globalAlpha = baseAlpha * (1 - f) * 0.85;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }
  }
}

function renderTypeOrbitalRingGuide(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: NormalizedParticleOptions,
  resolvedColors: readonly string[]
): void {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const rx = width * 0.41 * options.spread;
  const ry = height * 0.11 * options.spread;
  ctx.strokeStyle = resolvedColors[0] ?? '#818cf8';
  ctx.globalAlpha = Math.max(0.06, Math.min(1, options.opacity)) * 0.22;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let s = 0; s <= 40; s++) {
    const ang = (s * TAU) / 40;
    const px = cx + Math.cos(ang) * rx;
    const py = cy + Math.sin(ang) * ry;
    if (s === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
}

function renderStardustVeilMesh(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: NormalizedParticleOptions,
  resolvedColors: readonly string[],
  time: number
): void {
  const baseAlpha = Math.max(0.08, Math.min(1, options.opacity));
  const c0 = resolvedColors[0] ?? '#e0f2fe';
  const c1 = resolvedColors[1] ?? '#93c5fd';
  // Fine glittering silk-curtain filaments woven from micro-dust grains
  ctx.fillStyle = c0;
  const rows = 42;
  const cols = 14;
  for (let r = 0; r < rows; r++) {
    const u = r / (rows - 1);
    const yPos = u * 2.04 - 1.02;
    const twist = yPos * 3.1 + time * 0.55;
    const sway = Math.sin(yPos * 2.4 - time * 0.65) * 0.28 + Math.cos(yPos * 1.6 + time * 0.4) * 0.14;
    const widthEnv = 0.26 + 0.16 * Math.sin(yPos * 2.1 + time * 0.35);
    const py = (0.5 + yPos * 0.5 * options.spread) * height;
    for (let c = 0; c < cols; c++) {
      const v = (c / (cols - 1)) * 2 - 1;
      const fold = Math.sin(v * Math.PI * 0.8 + twist) * widthEnv;
      const px = (0.5 + (sway + fold + Math.cos(twist) * v * 0.12) * 0.5 * options.spread) * width;
      const glint = 0.5 + 0.5 * Math.sin(r * 1.7 + c * 2.3 + time * 3.8);
      ctx.fillStyle = (r + c) % 3 === 0 ? c1 : c0;
      ctx.globalAlpha = baseAlpha * (0.12 + glint * 0.42);
      ctx.beginPath();
      ctx.arc(px, py, 0.7 + glint * 0.75, 0, TAU);
      ctx.fill();
    }
  }
}

function renderBokehDustHaze(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: NormalizedParticleOptions,
  resolvedColors: readonly string[]
): void {
  if (typeof ctx.createRadialGradient !== 'function') return;
  const cx = width * 0.5;
  const cy = height * 0.5;
  const outerR = Math.min(width, height) * 0.68;
  const col = resolvedColors[0] ?? '#fbbf24';
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, outerR);
  if (grad && typeof grad.addColorStop === 'function') {
    grad.addColorStop(0, col);
    grad.addColorStop(0.5, col);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.globalAlpha = Math.max(0.05, Math.min(1, options.opacity)) * 0.16;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, TAU);
    ctx.fill();
  }
}

function renderWarpSparksStreaks(
  ctx: CanvasRenderingContext2D,
  particles: readonly ProjectedParticle[],
  options: NormalizedParticleOptions,
  width: number,
  height: number
): void {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const baseAlpha = Math.max(0.1, Math.min(1, options.opacity));
  ctx.lineCap = 'round';
  const limit = Math.min(particles.length, 200);
  for (let i = 0; i < limit; i++) {
    const p = particles[i]!;
    const dx = p.x - cx;
    const dy = p.y - cy;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) continue;
    const len = Math.min(68, dist * 0.24 + p.radius * 4.5);
    const ux = dx / dist;
    const uy = dy / dist;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = Math.max(0.7, Math.min(2.8, p.radius * 0.42));
    ctx.globalAlpha = baseAlpha * Math.min(0.85, p.alpha * 0.72);
    ctx.beginPath();
    ctx.moveTo(p.x - ux * len, p.y - uy * len);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
}

function renderHandSparklerCore(
  ctx: CanvasRenderingContext2D,
  particles: readonly ProjectedParticle[],
  options: NormalizedParticleOptions,
  width: number,
  height: number,
  pointer: readonly [number, number] | null,
  time: number
): void {
  const ox = pointer ? pointer[0] : width * 0.5;
  const oy = pointer ? pointer[1] : height * 0.5;
  const baseAlpha = Math.max(0.1, Math.min(1, options.opacity));

  // Crisp fast radial needle-sparks + micro forks shooting out of the core
  ctx.lineCap = 'round';
  const limit = Math.min(particles.length, 130);
  for (let i = 0; i < limit; i++) {
    const p = particles[i]!;
    if (p.radius > options.size * 2.2) continue;
    const tail = Math.min(34, 8 + p.radius * 5.2);
    const dx = Math.cos(p.rotation);
    const dy = Math.sin(p.rotation);
    ctx.strokeStyle = p.color;
    ctx.lineWidth = Math.max(0.9, Math.min(2.4, p.radius * 0.36));
    ctx.globalAlpha = baseAlpha * Math.min(0.95, p.alpha * 0.92);
    ctx.beginPath();
    ctx.moveTo(p.x - dx * tail, p.y - dy * tail);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }

  // Incandescent white-hot center bloom flare
  const corePulse = 1 + 0.14 * Math.sin(time * 28);
  const flareR = Math.max(18, Math.min(width, height) * 0.085) * corePulse;
  if (typeof ctx.createRadialGradient === 'function') {
    const grad = ctx.createRadialGradient(ox, oy, 0, ox, oy, flareR * 2.2);
    if (grad && typeof grad.addColorStop === 'function') {
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.22, '#fef08a');
      grad.addColorStop(0.55, '#fb923c');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.globalAlpha = baseAlpha * 0.9;
      ctx.beginPath();
      ctx.arc(ox, oy, flareR * 2.2, 0, TAU);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = Math.min(1, baseAlpha);
  ctx.beginPath();
  ctx.arc(ox, oy, flareR * 0.24, 0, TAU);
  ctx.fill();
}

function renderSparkCascadeFloor(
  ctx: CanvasRenderingContext2D,
  particles: readonly ProjectedParticle[],
  options: NormalizedParticleOptions,
  width: number,
  height: number
): void {
  const floorY = height * (0.5 + 0.52 * 0.5 * options.spread);
  const clampedFloor = Math.min(height - 16, Math.max(height * 0.45, floorY));
  const baseAlpha = Math.max(0.1, Math.min(1, options.opacity));
  ctx.lineCap = 'round';

  // Glowing horizontal floor sheen reflection band
  const gold = particles[0]?.color ?? '#fbbf24';
  if (typeof ctx.createRadialGradient === 'function') {
    const grad = ctx.createRadialGradient(width * 0.5, clampedFloor, 0, width * 0.5, clampedFloor, width * 0.52);
    if (grad && typeof grad.addColorStop === 'function') {
      grad.addColorStop(0, gold);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.globalAlpha = baseAlpha * 0.24;
      ctx.fillRect(0, clampedFloor - 18, width, height - clampedFloor + 18);
    }
  }

  // Parabolic velocity trails + vertical shimmering mirror reflections below floor
  const limit = Math.min(particles.length, 180);
  for (let i = 0; i < limit; i++) {
    const p = particles[i]!;
    const dx = Math.cos(p.rotation);
    const dy = Math.sin(p.rotation);
    const streakLen = Math.min(28, 7 + p.radius * 4.5);
    ctx.strokeStyle = p.color;
    ctx.lineWidth = Math.max(0.8, p.radius * 0.35);
    ctx.globalAlpha = baseAlpha * Math.min(0.88, p.alpha * 0.7);
    ctx.beginPath();
    ctx.moveTo(p.x - dx * streakLen, p.y - dy * streakLen);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();

    // Shimmering vertical floor reflection streak
    if (p.y < clampedFloor && clampedFloor - p.y < height * 0.38) {
      const reflLen = Math.min(height - clampedFloor, (clampedFloor - p.y) * 0.65);
      ctx.globalAlpha = baseAlpha * p.alpha * 0.14;
      ctx.lineWidth = Math.max(1.2, p.radius * 0.9);
      ctx.beginPath();
      ctx.moveTo(p.x, clampedFloor);
      ctx.lineTo(p.x, clampedFloor + reflLen);
      ctx.stroke();
    }
  }
}

function renderWaveMeshRibbonOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: NormalizedParticleOptions,
  resolvedColors: readonly string[],
  time: number
): void {
  const cols = 28;
  const rows = 10;
  const baseAlpha = Math.max(0.08, Math.min(1, options.opacity));
  ctx.lineWidth = 0.9;
  for (let r = 0; r < rows; r++) {
    const v = (r / (rows - 1)) * 2 - 1;
    const depthScale = 0.58 + (v + 1) * 0.28;
    const col = resolvedColors[r % Math.max(1, resolvedColors.length)] ?? '#38bdf8';
    ctx.strokeStyle = col;
    ctx.globalAlpha = baseAlpha * (0.14 + (r / rows) * 0.26);
    ctx.beginPath();
    for (let c = 0; c < cols; c++) {
      const u = (c / (cols - 1)) * 2 - 1;
      const wave =
        Math.sin(u * 2.8 + time * 1.15 + v * 1.4) * 0.24 +
        Math.cos(u * 1.6 - v * 2.6 + time * 0.72) * 0.14;
      const px = width * (0.5 + u * 0.52 * depthScale * options.spread);
      const py = height * (0.5 + (v * 0.17 - wave * 0.5) * options.spread);
      if (c === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
}

function renderVoxelHeightfieldColumns(
  ctx: CanvasRenderingContext2D,
  particles: readonly ProjectedParticle[],
  options: NormalizedParticleOptions,
  height: number
): void {
  const baseAlpha = Math.max(0.1, Math.min(1, options.opacity));
  const len = Math.min(particles.length, 240);
  for (let i = 0; i < len; i++) {
    const p = particles[i]!;
    const pillarH = Math.max(12, Math.min(height * 0.26, p.radius * 5.2));
    ctx.fillStyle = p.color;
    ctx.globalAlpha = baseAlpha * p.alpha * 0.26;
    ctx.fillRect(p.x - p.radius, p.y, p.radius * 2, pillarH);
  }
}

function renderHarmonicLineWaveOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: NormalizedParticleOptions,
  resolvedColors: readonly string[],
  time: number
): void {
  const baseAlpha = Math.max(0.08, Math.min(1, options.opacity));
  const strands = 26;
  const segs = 40;
  const cCount = Math.max(1, resolvedColors.length);
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.05;
  for (let k = 0; k < strands; k++) {
    const frac = k / (strands - 1);
    const col = resolvedColors[Math.floor(frac * cCount) % cCount] ?? '#ec4899';
    ctx.strokeStyle = col;
    ctx.globalAlpha = baseAlpha * (0.16 + Math.sin(frac * Math.PI) * 0.34);
    const phaseOffset = frac * 1.85;
    ctx.beginPath();
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const n = u * 2 - 1;
      const yWave =
        Math.sin(n * Math.PI * 1.35 + time * 0.9 + phaseOffset) * 0.36 * Math.sin(u * Math.PI) +
        Math.cos(n * Math.PI * 2.1 - time * 0.65 - phaseOffset) * 0.14;
      const px = u * width;
      const py = height * (0.5 + yWave * options.spread);
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
}

function renderStringArtVortexOverlay(
  ctx: CanvasRenderingContext2D,
  particles: readonly ProjectedParticle[],
  options: NormalizedParticleOptions,
  width: number,
  height: number
): void {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const innerR = Math.min(width, height) * 0.11 * options.spread;
  if (innerR <= 4) return;
  const baseAlpha = Math.max(0.08, Math.min(1, options.opacity));
  const limit = Math.min(particles.length, 160);
  ctx.lineWidth = 0.75;
  for (let i = 0; i < limit; i++) {
    const p = particles[i]!;
    const dx = p.x - cx;
    const dy = p.y - cy;
    const dist = Math.hypot(dx, dy);
    if (dist <= innerR) continue;
    const ang = Math.atan2(dy, dx);
    // Authentic hyperbolic tangent offset onto the hollow inner ring
    const tAng = ang + 1.18;
    const tx = cx + Math.cos(tAng) * innerR;
    const ty = cy + Math.sin(tAng) * innerR;
    ctx.strokeStyle = p.color;
    ctx.globalAlpha = baseAlpha * 0.28;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(tx, ty);
    ctx.stroke();
  }
  ctx.strokeStyle = particles[0]?.color ?? '#f97316';
  ctx.globalAlpha = baseAlpha * 0.25;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, TAU);
  ctx.stroke();
}

function renderNebulaDunesHaze(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: NormalizedParticleOptions,
  resolvedColors: readonly string[]
): void {
  if (typeof ctx.createRadialGradient !== 'function') return;
  const cx = width * 0.5;
  const cy = height * 0.62;
  const r = Math.min(width, height) * 0.75;
  const col = resolvedColors[0] ?? '#ec4899';
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  if (grad && typeof grad.addColorStop === 'function') {
    grad.addColorStop(0, col);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.globalAlpha = Math.max(0.06, Math.min(1, options.opacity)) * 0.16;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fill();
  }
}

function renderAudioHaloOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: NormalizedParticleOptions,
  resolvedColors: readonly string[]
): void {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const innerR = Math.min(width, height) * 0.185 * options.spread;
  ctx.strokeStyle = resolvedColors[0] ?? '#f472b6';
  ctx.globalAlpha = Math.max(0.08, Math.min(1, options.opacity)) * 0.36;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, TAU);
  ctx.stroke();
}

function renderDataGridRays(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: NormalizedParticleOptions,
  resolvedColors: readonly string[]
): void {
  const vx = width * 0.5;
  const vy = height * 0.08;
  const col = resolvedColors[0] ?? '#3b82f6';
  ctx.strokeStyle = col;
  ctx.globalAlpha = Math.max(0.06, Math.min(1, options.opacity)) * 0.14;
  ctx.lineWidth = 1;
  for (let k = -8; k <= 8; k++) {
    ctx.beginPath();
    ctx.moveTo(vx + k * 4, vy);
    ctx.lineTo(vx + k * (width * 0.12), height + 10);
    ctx.stroke();
  }
}

function renderPlasmaOrbShells(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: NormalizedParticleOptions,
  resolvedColors: readonly string[],
  time: number
): void {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const unit = Math.min(width, height) * 0.44 * options.spread;
  const half = Math.max(1, Math.floor(resolvedColors.length * 0.5));
  const innerCol = resolvedColors[0] ?? '#38bdf8';
  const outerCol = resolvedColors[half] ?? resolvedColors[1] ?? '#ec4899';
  const baseAlpha = Math.max(0.1, Math.min(1, options.opacity));

  if (typeof ctx.createRadialGradient === 'function') {
    const grad = ctx.createRadialGradient(cx, cy, unit * 0.1, cx, cy, unit * 0.65);
    if (grad && typeof grad.addColorStop === 'function') {
      grad.addColorStop(0, innerCol);
      grad.addColorStop(0.55, outerCol);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.globalAlpha = baseAlpha * 0.24;
      ctx.beginPath();
      ctx.arc(cx, cy, unit * 0.65, 0, TAU);
      ctx.fill();
    }
  }

  // Sharp glowing inner cyan ring
  ctx.strokeStyle = innerCol;
  ctx.globalAlpha = baseAlpha * 0.78;
  ctx.lineWidth = Math.max(2.2, unit * 0.025);
  ctx.beginPath();
  ctx.arc(cx, cy, unit * 0.3, 0, TAU);
  ctx.stroke();

  // Swirling outer magenta ribbon arcs
  ctx.strokeStyle = outerCol;
  ctx.lineWidth = Math.max(2, unit * 0.032);
  ctx.lineCap = 'round';
  for (let arc = 0; arc < 3; arc++) {
    const start = time * (0.9 + arc * 0.12) + arc * 2.1;
    ctx.globalAlpha = baseAlpha * (0.34 + arc * 0.1);
    ctx.beginPath();
    ctx.arc(cx, cy, unit * (0.52 + Math.sin(time + arc) * 0.04), start, start + 1.45);
    ctx.stroke();
  }
}

function renderAtomicOrbitalsOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: NormalizedParticleOptions,
  resolvedColors: readonly string[]
): void {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const unit = Math.min(width, height) * 0.44 * options.spread;
  const orbitCol = resolvedColors[resolvedColors.length - 1] ?? '#0284c7';
  const baseAlpha = Math.max(0.1, Math.min(1, options.opacity));
  ctx.strokeStyle = orbitCol;
  ctx.globalAlpha = baseAlpha * 0.62;
  ctx.lineWidth = Math.max(1.5, unit * 0.018);

  for (let k = 0; k < 3; k++) {
    const tilt = (k * Math.PI) / 3;
    const ct = Math.cos(tilt);
    const st = Math.sin(tilt);
    ctx.beginPath();
    const segs = 48;
    for (let s = 0; s <= segs; s++) {
      const ang = (s * TAU) / segs;
      const lx = Math.cos(ang) * 0.78 * unit;
      const ly = Math.sin(ang) * 0.28 * unit;
      const px = cx + lx * ct - ly * st;
      const py = cy + lx * st + ly * ct;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }
}

function renderMagneticDipoleCore(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: NormalizedParticleOptions,
  resolvedColors: readonly string[]
): void {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const unit = Math.min(width, height) * 0.44 * options.spread;
  if (unit <= 8) return;
  const c0 = resolvedColors[0] ?? '#34d399';
  const c1 = resolvedColors[1] ?? '#22d3ee';
  const baseAlpha = Math.max(0.08, Math.min(1, options.opacity));

  // Subtle curved toroidal field-line blueprint meridians
  ctx.lineWidth = 0.9;
  for (let side = -1; side <= 1; side += 2) {
    for (let s = 0; s < 3; s++) {
      const L = (0.56 + s * 0.26) * unit;
      ctx.strokeStyle = s % 2 === 0 ? c0 : c1;
      ctx.globalAlpha = baseAlpha * 0.16;
      ctx.beginPath();
      const segs = 28;
      for (let k = 0; k <= segs; k++) {
        const theta = 0.22 + (k / segs) * (Math.PI - 0.44);
        const sinT = Math.sin(theta);
        const r = L * sinT * sinT;
        const px = cx + side * r * sinT;
        const py = cy + r * Math.cos(theta);
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  }

  // Soft glowing core aurora halo
  if (typeof ctx.createRadialGradient === 'function') {
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, unit * 0.34);
    if (grad && typeof grad.addColorStop === 'function') {
      grad.addColorStop(0, c1);
      grad.addColorStop(0.5, c0);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.globalAlpha = baseAlpha * 0.26;
      ctx.beginPath();
      ctx.arc(cx, cy, unit * 0.34, 0, TAU);
      ctx.fill();
    }
  }
}

/**
 * Ultra-lightweight Canvas 2D renderer supporting all 17 shapes, all 11 design language
 * styles, Bagua sacred formation geometry, transparent backgrounds, motion trails, glow
 * halos, composite blend modes, spatial-hashed constellation links, and pointer lines.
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
    this.canvas.width = Math.min(8192, Math.max(1, Math.round(width * pixelRatio)));
    this.canvas.height = Math.min(8192, Math.max(1, Math.round(height * pixelRatio)));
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
    resolvedBackground: string,
    time = 0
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

    // 4b. Sacred Bagua formation drafting overlay for bagua-array
    if (options.pattern === 'bagua-array' && width > 0 && height > 0) {
      renderBaguaFormation(ctx, width, height, options, resolvedColors, time);
    }

    // 4c. Donghua Xianxia expansion overlays (pre-v1.5.0)
    if (width > 0 && height > 0) {
      switch (options.pattern) {
        case 'ink-scroll-wash':
          renderInkScrollWashOverlay(ctx, width, height, options, resolvedColors, time);
          break;
        case 'gold-devouring-bugs':
          renderGoldBugsAura(ctx, width, height, options, resolvedColors, time);
          break;
        case 'yin-yang-spiral':
          renderYinYangOverlay(ctx, width, height, options, resolvedColors, time, false);
          break;
        case 'sakura-yin-yang':
          renderYinYangOverlay(ctx, width, height, options, resolvedColors, time, true);
          break;
        case 'summoning-formation':
          renderSummoningFormationOverlay(ctx, width, height, options, resolvedColors, time);
          break;
        case 'seal-script-wall':
          renderSealScriptAura(ctx, width, height, options, resolvedColors, time);
          break;
        case 'sword-rain':
          renderSwordRainStreaks(ctx, particles, options, height);
          break;
        case 'lightning-network':
          renderLightningNetworkArcs(ctx, particles, options, width, height, time);
          break;
        case 'spirit-sword-orbit':
          renderSpiritSwordOrbitRing(ctx, width, height, options, resolvedColors, time);
          break;
        case 'lotus-flame-array':
          renderLotusFlameOverlay(ctx, width, height, options, resolvedColors, time);
          break;
        case 'moonlit-bubbles':
          renderMoonlitBeams(ctx, width, height, options, resolvedColors, time);
          break;
        case 'silk-ribbons':
          renderSilkRibbonsOverlay(ctx, width, height, options, resolvedColors, time);
          break;
        case 'black-hole':
          renderBlackHoleCore(ctx, width, height, options, resolvedColors, resolvedBackground);
          break;
        case 'storm-lightning':
          renderStormLightningOverlay(ctx, width, height, options, resolvedColors, time);
          break;
        case 'lissajous-orbit':
          renderLissajousGuides(ctx, width, height, options, resolvedColors, time);
          break;
        case 'metaball-drift':
          renderMetaballBridges(ctx, particles, options, width, height);
          break;
        case 'bento-border-glow':
          renderBentoBorderBeam(ctx, width, height, options, resolvedColors, time);
          break;
        case 'type-orbital-ring':
          renderTypeOrbitalRingGuide(ctx, width, height, options, resolvedColors);
          break;
        case 'stardust-veil':
          renderStardustVeilMesh(ctx, width, height, options, resolvedColors, time);
          break;
        case 'bokeh-dust':
          renderBokehDustHaze(ctx, width, height, options, resolvedColors);
          break;
        case 'warp-sparks':
          renderWarpSparksStreaks(ctx, particles, options, width, height);
          break;
        case 'hand-sparkler':
          renderHandSparklerCore(ctx, particles, options, width, height, pointer, time);
          break;
        case 'spark-cascade':
          renderSparkCascadeFloor(ctx, particles, options, width, height);
          break;
        case 'wave-mesh-ribbon':
          renderWaveMeshRibbonOverlay(ctx, width, height, options, resolvedColors, time);
          break;
        case 'voxel-heightfield':
          renderVoxelHeightfieldColumns(ctx, particles, options, height);
          break;
        case 'nebula-wave-dunes':
          renderNebulaDunesHaze(ctx, width, height, options, resolvedColors);
          break;
        case 'harmonic-line-wave':
          renderHarmonicLineWaveOverlay(ctx, width, height, options, resolvedColors, time);
          break;
        case 'string-art-vortex':
          renderStringArtVortexOverlay(ctx, particles, options, width, height);
          break;
        case 'audio-halo-ring':
          renderAudioHaloOverlay(ctx, width, height, options, resolvedColors);
          break;
        case 'data-grid-plane':
          renderDataGridRays(ctx, width, height, options, resolvedColors);
          break;
        case 'plasma-orb-shell':
          renderPlasmaOrbShells(ctx, width, height, options, resolvedColors, time);
          break;
        case 'atomic-orbital':
          renderAtomicOrbitalsOverlay(ctx, width, height, options, resolvedColors);
          break;
        case 'magnetic-dipole':
          renderMagneticDipoleCore(ctx, width, height, options, resolvedColors);
          break;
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
    const isBlossomPattern = options.pattern === 'sakura-yin-yang';
    const isLanternPattern = options.pattern === 'sky-lanterns';
    if (isLanternPattern && shape === 'glow') {
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]!;
        if (useGlow) ctx.shadowColor = p.color;
        if (p.radius > options.size * 0.65) {
          drawSkyLantern(ctx, p.x, p.y, Math.max(4, p.radius), p.rotation, p.color, p.alpha);
        } else {
          ctx.globalAlpha = p.alpha;
          drawParticleShape(ctx, 'circle', p.x, p.y, p.radius, 0, p.color, undefined, p.index);
        }
      }
    } else if (isBlossomPattern && shape === 'circle') {
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]!;
        if (useGlow) {
          ctx.shadowColor = p.color;
        }
        drawBlossomPetal(
          ctx,
          p.x,
          p.y,
          Math.max(2, p.radius * 1.45),
          p.rotation,
          p.color,
          p.alpha
        );
      }
    } else if (style === 'default') {
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]!;
        ctx.globalAlpha = p.alpha;
        if (useGlow) {
          ctx.shadowColor = p.color;
        }
        drawParticleShape(
          ctx,
          shape,
          p.x,
          p.y,
          p.radius,
          p.rotation,
          p.color,
          p.glyph,
          p.index
        );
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
    const baseOpacity = options.links.opacity;
    if (baseOpacity <= 0.01) return;
    const ctx = this.ctx;
    const dist = Math.max(10, options.links.distance);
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
        if (bucket.length < 32) bucket.push(i);
      } else {
        grid.set(key, [i]);
      }
    }

    ctx.lineWidth = options.links.width;

    for (let i = 0; i < len; i++) {
      const p1 = particles[i]!;
      const cx = Math.floor(p1.x * invCell);
      const cy = Math.floor(p1.y * invCell);
      let drawn = 0;
      let checked = 0;

      for (let dx = -1; dx <= 1 && drawn < MAX_LINKS_PER_PARTICLE && checked < 32; dx++) {
        for (let dy = -1; dy <= 1 && drawn < MAX_LINKS_PER_PARTICLE && checked < 32; dy++) {
          const bucket = grid.get(packCellKey(cx + dx, cy + dy));
          if (!bucket) continue;

          for (let b = 0; b < bucket.length && drawn < MAX_LINKS_PER_PARTICLE && checked < 32; b++) {
            const j = bucket[b]!;
            if (j <= i) continue;
            checked++;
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
