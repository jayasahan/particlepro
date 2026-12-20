import type {
  NormalizedParticleOptions,
  ParticleSeedPoint,
  PatternKernel,
  PatternName,
} from './types';
import { sampleTextPoints } from './text-sampler';
import {
  sampleMorphTarget,
  sampleShapeTargetPoints,
  sampleSvgPathPoints,
  sampleText3DPoints,
} from './shape-sampler';

const TAU = Math.PI * 2;
const wrap = (n: number): number => ((n % 1) + 1) % 1;

const SNAKE_GRID_COLS = 24;
const SNAKE_GRID_ROWS = 16;

interface SnakePath {
  readonly pts: ReadonlyArray<readonly [number, number]>;
  readonly cumLen: ReadonlyArray<number>;
  readonly totalLen: number;
}

function buildSnakePath(
  pts: ReadonlyArray<readonly [number, number]>
): SnakePath {
  const cumLen: number[] = [0];
  let total = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i]!;
    const [x1, y1] = pts[(i + 1) % pts.length]!;
    total += Math.abs(x1 - x0) + Math.abs(y1 - y0);
    cumLen.push(total);
  }
  return { pts, cumLen, totalLen: total };
}

const SNAKE_PATHS: readonly SnakePath[] = [
  buildSnakePath([
    [2, 2],
    [11, 2],
    [11, 6],
    [6, 6],
    [6, 10],
    [13, 10],
    [13, 13],
    [2, 13],
  ]),
  buildSnakePath([
    [21, 2],
    [13, 2],
    [13, 7],
    [18, 7],
    [18, 11],
    [11, 11],
    [11, 14],
    [21, 14],
  ]),
  buildSnakePath([
    [4, 4],
    [19, 4],
    [19, 9],
    [14, 9],
    [14, 12],
    [8, 12],
    [8, 8],
    [4, 8],
  ]),
  buildSnakePath([
    [1, 1],
    [22, 1],
    [22, 6],
    [17, 6],
    [17, 13],
    [22, 13],
    [22, 14],
    [1, 14],
    [1, 9],
    [5, 9],
    [5, 5],
    [1, 5],
  ]),
];

function sampleSnakePath(path: SnakePath, dist: number): [number, number] {
  const total = path.totalLen;
  const s = ((dist % total) + total) % total;
  const pts = path.pts;
  const cum = path.cumLen;
  for (let i = 0; i < pts.length; i++) {
    const start = cum[i]!;
    const end = cum[i + 1]!;
    if (s <= end || i === pts.length - 1) {
      const segLen = Math.max(1e-6, end - start);
      const frac = Math.max(0, Math.min(1, (s - start) / segLen));
      const [x0, y0] = pts[i]!;
      const [x1, y1] = pts[(i + 1) % pts.length]!;
      return [x0 + (x1 - x0) * frac, y0 + (y1 - y0) * frac];
    }
  }
  return [pts[0]![0], pts[0]![1]];
}

interface RegisteredPattern {
  kernel: PatternKernel;
  is3d: boolean;
}

const customPatterns = new Map<string, RegisteredPattern>();

function sampleTextCoord(
  p: ParticleSeedPoint,
  word: string,
  options?: NormalizedParticleOptions
): [number, number] {
  const count = Math.max(64, Math.min(2048, options?.count ?? 256));
  const pts = sampleTextPoints(word, count, {
    font: options?.textFont,
    weight: options?.textWeight,
    mode: options?.textMode,
    aspect: 2,
    seed: options?.seed ?? 1337,
  });
  const total = pts.length >> 1;
  if (total === 0) {
    return [0, 0];
  }
  const idx = Math.min(total - 1, Math.floor(wrap(p.a) * total));
  const sx = pts[idx * 2] ?? 0;
  const sy = pts[idx * 2 + 1] ?? 0;
  return [Number.isFinite(sx) ? sx : 0, Number.isFinite(sy) ? sy : 0];
}

function pickVec3(pts: Float32Array, p: ParticleSeedPoint): [number, number, number] {
  const total = Math.floor(pts.length / 3);
  if (total === 0) return [0, 0, 0];
  const idx = Math.min(total - 1, Math.floor(wrap(p.a) * total));
  const sx = pts[idx * 3] ?? 0;
  const sy = pts[idx * 3 + 1] ?? 0;
  const sz = pts[idx * 3 + 2] ?? 0;
  return [
    Number.isFinite(sx) ? sx : 0,
    Number.isFinite(sy) ? sy : 0,
    Number.isFinite(sz) ? sz : 0,
  ];
}

function builtinPosition(
  pattern: PatternName,
  p: ParticleSeedPoint,
  time: number,
  spread: number,
  gravity: number,
  turbulence: number,
  options?: NormalizedParticleOptions
): [number, number, number] {
  const a = p.a * TAU;
  const t = time;
  const d = p.d ?? p.c;
  const phase = p.phase ?? a;
  const r = Math.sqrt(Math.max(0, p.b)) * spread;
  const g = gravity;
  const turb = turbulence;

  let x = 0;
  let y = 0;
  let z = 0;

  switch (pattern) {
    // ── 2D Ambient & Weather ──────────────────────────────────────
    case 'snow': {
      x =
        wrap(
          p.a +
            Math.sin(t * 0.9 + p.c * 9) * 0.04 +
            Math.cos(t * 0.4 + d * 6) * 0.02
        ) *
          2 -
        1;
      y = wrap(p.b + t * (0.05 + d * 0.04 + g * 0.04)) * 2 - 1;
      break;
    }
    case 'rain': {
      x = wrap(p.a + t * 0.08) * 2 - 1;
      y = wrap(p.b + t * (0.55 + d * 0.25 + g * 0.12)) * 2 - 1;
      break;
    }
    case 'fireflies': {
      x =
        Math.sin(a + t * (0.22 + d * 0.14)) * r +
        Math.cos(t * 0.5 + p.c * TAU) * 0.12;
      y =
        Math.cos(p.c * TAU + t * (0.28 + p.a * 0.12)) * r +
        Math.sin(t * 0.4 + d * TAU) * 0.12 +
        g * 0.12;
      break;
    }
    case 'confetti': {
      x = wrap(p.a + Math.sin(t * 1.8 + a) * 0.08) * 2 - 1;
      y = wrap(p.b + t * (0.14 + d * 0.08 + g * 0.06)) * 2 - 1;
      break;
    }
    case 'dust': {
      x =
        wrap(
          p.a +
            t * 0.014 * (p.c - 0.5) +
            Math.sin(t * 0.35 + d * TAU) * 0.03
        ) *
          2 -
        1;
      y =
        wrap(
          p.b +
            t * (0.012 * (d - 0.5) + g * 0.02) +
            Math.cos(t * 0.3 + a) * 0.03
        ) *
          2 -
        1;
      break;
    }
    case 'bubbles': {
      x = wrap(p.a + Math.sin(t * 1.4 + p.c * TAU) * 0.05) * 2 - 1;
      y = wrap(p.b - t * (0.07 + d * 0.06) + t * g * 0.04) * 2 - 1;
      break;
    }
    case 'petals': {
      x =
        wrap(
          p.a + t * 0.045 + Math.sin(t * 1.1 + p.c * TAU) * 0.07
        ) *
          2 -
        1;
      y =
        wrap(
          p.b +
            t * (0.07 + d * 0.04 + g * 0.04) +
            Math.sin(t * 2.2 + a) * 0.025
        ) *
          2 -
        1;
      break;
    }
    case 'embers': {
      x =
        wrap(
          p.a +
            Math.sin(t * 2.4 + p.c * 12) * 0.06 +
            (d - 0.5) * 0.08 * Math.sin(t * 1.3 + phase)
        ) *
          2 -
        1;
      y = wrap(p.b - t * (0.12 + d * 0.14) + t * g * 0.05) * 2 - 1;
      break;
    }
    case 'aurora': {
      const band = (Math.floor(p.c * 3) - 1) * 0.24;
      const curtain =
        Math.sin(p.a * TAU * 1.5 + t * 0.45 + p.c * 4) * 0.24 +
        Math.cos(p.a * TAU * 3 - t * 0.3 + d * 2) * 0.08;
      x = (p.a * 2 - 1) * spread;
      y = band + curtain + (p.b - 0.5) * 0.34 + g * 0.1;
      break;
    }
    case 'fog': {
      x = wrap(p.a + t * (0.018 + p.c * 0.016)) * 2 - 1;
      y =
        (p.b * 1.6 - 0.8) * spread +
        Math.sin(t * 0.25 + a) * 0.08 +
        g * 0.08;
      break;
    }
    case 'pastel-orbs': {
      const driftX = (p.c - 0.5) * 0.012;
      const driftY = (d - 0.5) * 0.01 + g * 0.015;
      const breathX =
        Math.sin(t * 0.22 + phase) * 0.032 +
        Math.cos(t * 0.13 + d * TAU) * 0.014;
      const breathY =
        Math.cos(t * 0.19 + p.c * TAU) * 0.032 +
        Math.sin(t * 0.11 + a) * 0.014;
      x = (wrap(p.a + t * driftX + breathX) * 2.16 - 1.08) * spread;
      y = (wrap(p.b + t * driftY + breathY) * 2.16 - 1.08) * spread;
      break;
    }

    // ── 2D Dynamic & Geometric ────────────────────────────────────
    case 'wave': {
      x = (p.a * 2 - 1) * spread;
      y =
        (Math.sin(a * 3 + t) * 0.3 +
          Math.cos(a * 1.5 - t * 0.6) * 0.08 +
          (p.b - 0.5) * 0.22) *
          spread +
        g * 0.12;
      break;
    }
    case 'vortex': {
      const ang = a + t * 0.9 + r * 7.5;
      x = Math.cos(ang) * r;
      y = Math.sin(ang) * r + g * 0.08;
      break;
    }
    case 'fountain': {
      const age = wrap(p.b + t * 0.32);
      const grav = 4 + g * 1.2;
      x = (p.a - 0.5) * age * 2 * spread;
      y = 0.9 - 4 * age + grav * age * age * 0.95;
      break;
    }
    case 'constellation': {
      x =
        (wrap(p.a + t * 0.015 * Math.cos(p.c * TAU)) * 2 - 1) * spread;
      y =
        (wrap(p.b + t * (0.015 * Math.sin(p.c * TAU) + g * 0.01)) * 2 -
          1) *
        spread;
      break;
    }
    case 'flowfield': {
      const age = wrap(p.c + t * 0.08);
      const bx = (p.a * 2 - 1) * spread;
      const by = (p.b * 2 - 1) * spread;
      const curl =
        Math.sin(bx * 2.4 + t * 0.35) *
          Math.cos(by * 2.4 - t * 0.25) *
          TAU +
        Math.cos((bx - by) * 1.6 + t * 0.2) * 1.4;
      const drift = age * 0.45 * spread;
      x = wrap((bx + Math.cos(curl) * drift + 1) * 0.5) * 2 - 1;
      y =
        wrap((by + Math.sin(curl) * drift + g * age * 0.12 + 1) * 0.5) *
          2 -
        1;
      break;
    }
    case 'matrix': {
      const cols = 28;
      const col = Math.min(cols - 1, Math.floor(p.a * cols));
      const colSpeed = 0.18 + ((col * 17) % 11) * 0.025;
      x = (((col + 0.5) / cols) * 2 - 1) * spread;
      y = wrap(p.b + t * (colSpeed + g * 0.08)) * 2 - 1;
      break;
    }
    case 'matrix-rain': {
      const cols = 42;
      const colIdx = Math.min(cols - 1, Math.floor(p.a * cols));
      const colSpeed = 0.16 + ((colIdx * 19 + 7) % 13) * 0.022;
      const colOffset = ((colIdx * 37) % 29) / 29;
      const headY = wrap(colOffset + t * (colSpeed + g * 0.08));
      const yNorm = wrap(headY - p.b * 0.58);
      x = (((colIdx + 0.5) / cols) * 2 - 1) * spread;
      y = yNorm * 2 - 1;
      break;
    }
    case 'ripples': {
      const ring = wrap(p.b + t * 0.22);
      const radius = ring * spread;
      const wobble = Math.sin(a * 6 + t * 2) * 0.02 * ring;
      x = Math.cos(a) * (radius + wobble);
      y = Math.sin(a) * (radius + wobble) + g * 0.06;
      break;
    }
    case 'border-orbit': {
      const perim = wrap(p.a + t * (0.08 + d * 0.04));
      const s = Math.min(0.98, 0.94 * spread);
      const jitter = (p.b - 0.5) * 0.04;
      const side = perim * 4;
      if (side < 1) {
        x = -s + side * 2 * s;
        y = -s + jitter;
      } else if (side < 2) {
        x = s + jitter;
        y = -s + (side - 1) * 2 * s;
      } else if (side < 3) {
        x = s - (side - 2) * 2 * s;
        y = s + jitter;
      } else {
        x = -s + jitter;
        y = s - (side - 3) * 2 * s;
      }
      break;
    }
    case 'fluid-ring': {
      const gx = p.a * 2 - 1;
      const gy = p.b * 2 - 1;
      const jx = (p.c - 0.5) * 0.06;
      const jy = (d - 0.5) * 0.06;
      x = Math.max(-1, Math.min(1, gx + jx)) * spread;
      y = Math.max(-1, Math.min(1, gy + jy)) * spread;
      break;
    }

    // ── Chinese Donghua & Xianxia ─────────────────────────────────
    case 'flying-swords': {
      if (p.c < 0.62) {
        // Sweeping orbital sword bands (smooth C∞ harmonic ribbons)
        const band = Math.floor(p.c * 8);
        const dir = band % 2 === 0 ? 1 : -1;
        const ang = a + t * (0.48 + d * 0.24) * dir;
        const orbR = (0.32 + p.b * 0.56) * spread;
        const ribbon = Math.sin(ang * 2 + band * 1.3 + phase * 0.25) * 0.16 * spread;
        x = Math.cos(ang) * (orbR + ribbon) * 1.12;
        y =
          Math.sin(ang) * (orbR * 0.62 - ribbon * 0.42) +
          Math.sin(ang * 3 + band) * 0.075 * spread +
          g * 0.06;
      } else {
        // Converging high-speed swooping sword arcs (Wan Jian Gui Zong)
        const phi = a + t * (0.62 + d * 0.34);
        const lane = (p.b - 0.5) * 0.9;
        const swoopR =
          (0.22 + 0.72 * (0.5 + 0.5 * Math.sin(phi * 0.5 + phase))) * spread;
        x = Math.cos(phi) * swoopR * 1.18 + Math.sin(phi * 2 + lane) * 0.12 * spread;
        y = Math.sin(phi * 1.5 + lane) * swoopR * 0.68 + g * 0.08;
      }
      break;
    }
    case 'spirit-arrows': {
      const age = wrap(p.b + t * (0.36 + d * 0.18));
      const originY = (p.a - 0.32) * 1.15 * spread;
      const arcLift = (1.35 + p.c * 0.65) * spread;
      const gravPull = (1.75 + g * 0.65) * spread;
      x = (-1.18 + age * 2.36) * spread;
      y =
        originY -
        arcLift * age +
        gravPull * age * age +
        Math.sin(a + age * 3) * 0.03 * spread;
      break;
    }
    case 'bagua-array': {
      if (p.c < 0.22) {
        // Inner core ring rotating clockwise
        const ang = a + t * 0.7;
        const rad = (0.26 + (p.b - 0.5) * 0.04) * spread;
        x = Math.cos(ang) * rad;
        y = Math.sin(ang) * rad;
      } else if (p.c < 0.58) {
        // 8 Trigram cardinal clusters rotating counter-clockwise
        const sector = Math.floor(p.a * 8) % 8;
        const baseAng = (sector * TAU) / 8 - t * 0.35;
        const arcSpread = (p.b - 0.5) * 0.22;
        const rad = (0.56 + (d - 0.5) * 0.07) * spread;
        x = Math.cos(baseAng + arcSpread) * rad;
        y = Math.sin(baseAng + arcSpread) * rad;
      } else if (p.c < 0.86) {
        // Outer boundary sword/rune halo rotating clockwise
        const ang = a + t * 0.22;
        const rad = (0.86 + (p.b - 0.5) * 0.05) * spread;
        x = Math.cos(ang) * rad;
        y = Math.sin(ang) * rad;
      } else {
        // Connecting energy beams & orbiting spirit beads pulsing between rings
        const spoke = Math.floor(p.a * 8) % 8;
        const ang = (spoke * TAU) / 8 + t * 0.14 * (spoke % 2 === 0 ? 1 : -1);
        const pulse = 0.26 + wrap(p.b + t * 0.32) * 0.6;
        const rad = pulse * spread;
        x = Math.cos(ang) * rad;
        y = Math.sin(ang) * rad;
      }
      break;
    }
    case 'hanzi-stream': {
      const cols = 18;
      const col = Math.min(cols - 1, Math.floor(p.a * cols));
      const colX = ((col + 0.5) / cols) * 2 - 1;
      const sway = Math.sin(t * (0.45 + d * 0.28) + p.b * TAU + col * 0.7) * 0.032;
      const riseSpeed = 0.065 + ((col * 13) % 7) * 0.011 + d * 0.025;
      x = (colX + (p.c - 0.5) * 0.045 + sway) * spread;
      y = wrap(p.b - t * riseSpeed + t * g * 0.04) * 2 - 1;
      break;
    }

    // ── Perspective 3D ────────────────────────────────────────────
    case 'stars': {
      x = (p.a * 2 - 1) * spread;
      y = (p.b * 2 - 1) * spread;
      z = (p.c * 2 - 1) * spread;
      break;
    }
    case 'galaxy': {
      const arm = Math.floor(p.a * 3) * (TAU / 3);
      const dist = Math.pow(Math.max(0, p.b), 0.7) * spread;
      const angle = arm + dist * 4.5 + (d - 0.5) * 0.5 + t * 0.18;
      x = Math.cos(angle) * dist;
      y = (p.c - 0.5) * 0.18 * (1.2 - dist * 0.35);
      z = Math.sin(angle) * dist;
      break;
    }
    case 'sphere': {
      const sy = p.b * 2 - 1;
      const rad = Math.sqrt(Math.max(0, 1 - sy * sy)) * spread;
      x = Math.cos(a) * rad;
      y = sy * spread;
      z = Math.sin(a) * rad;
      break;
    }
    case 'helix': {
      x = Math.cos(p.a * TAU * 3 + t) * 0.55 * spread;
      y = (p.a * 2 - 1) * spread;
      z = Math.sin(p.a * TAU * 3 + t) * 0.55 * spread;
      break;
    }
    case 'tunnel': {
      x = Math.cos(a) * spread;
      y = Math.sin(a) * spread;
      z = (wrap(p.b - t * 0.18) * 2 - 1) * 2;
      break;
    }
    case 'torus': {
      const major = 0.72 * spread;
      const minor = 0.28 * spread;
      const u = a + t * 0.25;
      const v = p.b * TAU + t * 0.5;
      const ringR = major + Math.cos(v) * minor;
      x = Math.cos(u) * ringR;
      y = Math.sin(v) * minor;
      z = Math.sin(u) * ringR;
      break;
    }
    case 'cube': {
      const s = 0.68 * spread;
      if (d > 0.85) {
        x = (p.a * 2 - 1) * s;
        y = (p.b * 2 - 1) * s;
        z = (p.c * 2 - 1) * s;
      } else {
        const edge = Math.floor(p.c * 12) % 12;
        const u = p.a * 2 - 1;
        const s1 = edge & 1 ? 1 : -1;
        const s2 = edge & 2 ? 1 : -1;
        if (edge < 4) {
          x = u * s;
          y = s1 * s;
          z = s2 * s;
        } else if (edge < 8) {
          x = s1 * s;
          y = u * s;
          z = s2 * s;
        } else {
          x = s1 * s;
          y = s2 * s;
          z = u * s;
        }
      }
      break;
    }
    case 'dna': {
      const s = 0.48 * spread;
      if (p.c < 0.28) {
        const rungIdx = Math.min(13, Math.floor(p.a * 14));
        const ry = ((rungIdx + 0.5) / 14) * 2 - 1;
        const rAngle = ((rungIdx + 0.5) / 14) * TAU * 2.5 + t * 0.8;
        const bridge = p.b * 2 - 1;
        x = Math.cos(rAngle) * s * bridge;
        y = ry * spread;
        z = Math.sin(rAngle) * s * bridge;
      } else {
        const strand = p.c < 0.64 ? 0 : Math.PI;
        const turns = p.a * TAU * 2.5 + t * 0.8;
        x = Math.cos(turns + strand) * s;
        y = (p.a * 2 - 1) * spread;
        z = Math.sin(turns + strand) * s;
      }
      break;
    }

    // ── Event & Burst Kernels ─────────────────────────────────────
    case 'burst': {
      const age = wrap(p.b * 0.15 + t * 0.65);
      const speed = (0.35 + p.c * 0.75) * spread;
      const drag = 1 - Math.pow(1 - age, 2.4);
      x = Math.cos(a) * speed * drag;
      y = Math.sin(a) * speed * drag + (0.25 + g * 0.45) * age * age;
      break;
    }
    case 'fireworks': {
      const shell = Math.floor(d * 3) % 3;
      const cx = (shell - 1) * 0.45 * spread;
      const cy = (shell === 1 ? -0.22 : 0.05) * spread;
      const age = wrap(t * 0.45 + shell * 0.33);
      const velocity = (0.2 + p.b * 0.45) * spread;
      const expand = Math.pow(age, 0.55) * velocity;
      x = cx + Math.cos(a) * expand;
      y = cy + Math.sin(a) * expand + (0.42 + g * 0.35) * age * age;
      break;
    }
    case 'sparkle-pop': {
      const age = wrap(p.b * 0.25 + t * 0.7);
      const rad = Math.sin(age * Math.PI * 0.85) * (0.3 + p.c * 0.75) * spread;
      const swirl = a + age * 0.4 * (d > 0.5 ? 1 : -1);
      x = Math.cos(swirl) * rad;
      y = Math.sin(swirl) * rad + g * 0.2 * age;
      break;
    }
    case 'shockwave': {
      const age = wrap(t * 0.6 + p.c * 0.08);
      const ringR = Math.pow(age, 0.72) * 1.05 * spread;
      const thickness = (p.b - 0.5) * 0.08 * (1 + age);
      x = Math.cos(a) * (ringR + thickness);
      y = Math.sin(a) * (ringR + thickness) + g * 0.06 * age;
      break;
    }

    // ── Particle Typography & Text Fireworks ──────────────────────
    case 'text': {
      const words = options?.text?.length ? options.text : ['PARTICLEPRO'];
      const [tx, ty] = sampleTextCoord(p, words[0]!, options);
      x = tx * spread;
      y = ty * spread + g * 0.04;
      break;
    }
    case 'text-morph': {
      const words = options?.text?.length ? options.text : ['PARTICLEPRO'];
      const interval = Math.max(1, options?.textInterval ?? 3.6);
      const wIdx =
        ((Math.floor(t / interval) % words.length) + words.length) %
        words.length;
      const [tx, ty] = sampleTextCoord(p, words[wIdx]!, options);
      x = tx * spread;
      y = ty * spread + g * 0.04;
      break;
    }
    case 'text-wave': {
      const words = options?.text?.length ? options.text : ['PARTICLEPRO'];
      const interval = Math.max(1, options?.textInterval ?? 3.6);
      const wIdx =
        words.length > 1
          ? ((Math.floor(t / interval) % words.length) + words.length) %
            words.length
          : 0;
      const [tx, ty] = sampleTextCoord(p, words[wIdx]!, options);
      x = (tx + Math.cos(ty * 3.2 + t * 1.6 + phase * 0.15) * 0.02) * spread;
      y = (ty + Math.sin(tx * 4.5 + t * 2.2) * 0.055) * spread + g * 0.04;
      break;
    }
    case 'text-fireworks': {
      const words = options?.text?.length ? options.text : ['PARTICLEPRO'];
      const interval = Math.max(1, options?.textInterval ?? 3.6);
      const period = Math.max(2.0, interval * 1.15);
      const cycleIdx =
        ((Math.floor(t / period) % words.length) + words.length) % words.length;
      const u = wrap(t / period);
      const [tx, ty] = sampleTextCoord(p, words[cycleIdx]!, options);
      const targetX = tx * spread;
      const targetY = -0.12 + ty * 0.88 * spread;
      const apexY = -0.12;

      if (u < 0.22) {
        const p1 = u / 0.22;
        const climb = 1 - Math.pow(1 - p1, 2.2);
        const tail = p.b * 0.2;
        const tp = Math.max(0, p1 - tail);
        const tc = 1 - Math.pow(1 - tp, 2.2);
        x = Math.sin(phase + t * 14) * 0.02 * tail * 5;
        y = 0.92 + (apexY - 0.92) * tc + (1 - climb) * 0.02;
      } else if (u < 0.42) {
        const p2 = (u - 0.22) / 0.2;
        const ease = 1 - Math.pow(1 - p2, 3);
        x = targetX * ease;
        y = apexY + (targetY - apexY) * ease;
      } else if (u < 0.72) {
        x = targetX + Math.sin(t * 2 + phase) * 0.005;
        y = targetY + Math.cos(t * 1.8 + d * TAU) * 0.005;
      } else {
        const p4 = (u - 0.72) / 0.28;
        const outAng = Math.atan2(targetY - apexY, targetX);
        x = targetX + Math.cos(outAng) * (0.04 + p.c * 0.08) * p4;
        y = targetY + (0.38 + g * 0.22) * p4 * p4 * (0.75 + d * 0.5);
      }
      break;
    }

    // ── 2D/3D Custom Shapes, SVG Paths & 3D Extruded Letters (v1.4.0) ──
    case 'svg-shape': {
      const sampleCount = Math.max(64, Math.min(2048, options?.count ?? 256));
      const pathStr = options?.shapePath?.trim() ?? '';
      const pts = pathStr
        ? sampleSvgPathPoints(
            pathStr,
            sampleCount,
            options?.shapeMode ?? 'outline',
            options?.seed ?? 4242
          )
        : sampleShapeTargetPoints(
            options?.shapeTarget ?? 'infinity',
            sampleCount,
            options?.shapeMode ?? 'outline',
            options?.seed ?? 4242
          );
      const [sx, sy] = pickVec3(pts, p);
      x = sx * spread;
      y = sy * spread + g * 0.04;
      break;
    }
    case 'shape-3d': {
      const sampleCount = Math.max(64, Math.min(2048, options?.count ?? 256));
      const pts = sampleShapeTargetPoints(
        options?.shapeTarget ?? 'torus-knot',
        sampleCount,
        options?.shapeMode ?? 'outline',
        options?.seed ?? 4242
      );
      const [sx, sy, sz] = pickVec3(pts, p);
      x = sx * spread;
      y = sy * spread;
      z = sz * spread;
      break;
    }
    case 'text-3d': {
      const words = options?.text?.length ? options.text : ['PRO'];
      const sampleCount = Math.max(64, Math.min(2048, options?.count ?? 256));
      const pts = sampleText3DPoints(words[0]!, sampleCount, {
        font: options?.textFont,
        weight: options?.textWeight,
        mode: options?.textMode,
        depth: options?.textDepth ?? 0.35,
        seed: options?.seed ?? 4242,
      });
      const [sx, sy, sz] = pickVec3(pts, p);
      x = sx * spread;
      y = sy * spread;
      z = sz * spread;
      break;
    }
    case 'shape-morph': {
      const seq = options?.morphSequence?.length
        ? options.morphSequence
        : ['torus-knot', 'icosahedron', 'text:PRO'];
      const sampleCount = Math.max(64, Math.min(2048, options?.count ?? 256));
      const morphOpts = {
        font: options?.textFont,
        weight: options?.textWeight,
        textMode: options?.textMode,
        shapeMode: options?.shapeMode,
        textDepth: options?.textDepth,
        seed: options?.seed ?? 4242,
      };
      if (seq.length === 1) {
        const [sx, sy, sz] = pickVec3(
          sampleMorphTarget(seq[0]!, sampleCount, morphOpts),
          p
        );
        x = sx * spread;
        y = sy * spread;
        z = sz * spread;
      } else {
        let idxA = 0;
        let idxB = 1;
        let frac = 0;
        if (
          options?.morphProgress !== null &&
          options?.morphProgress !== undefined &&
          Number.isFinite(options.morphProgress)
        ) {
          const clamped = Math.max(0, Math.min(1, options.morphProgress));
          const u = clamped * (seq.length - 1);
          idxA = Math.min(seq.length - 1, Math.floor(u));
          idxB = Math.min(seq.length - 1, idxA + 1);
          frac = u - idxA;
        } else {
          const interval = Math.max(1, options?.textInterval ?? 3.6);
          const rawCycle = t / interval;
          const baseIdx = Math.floor(rawCycle);
          idxA = ((baseIdx % seq.length) + seq.length) % seq.length;
          idxB = (idxA + 1) % seq.length;
          const phaseU = wrap(rawCycle);
          frac = phaseU > 0.65 ? (phaseU - 0.65) / 0.35 : 0;
        }
        const ease = frac * frac * (3 - 2 * frac);
        const ptsA = sampleMorphTarget(seq[idxA]!, sampleCount, morphOpts);
        const ptsB = sampleMorphTarget(seq[idxB]!, sampleCount, morphOpts);
        const [ax, ay, az] = pickVec3(ptsA, p);
        const [bx, by, bz] = pickVec3(ptsB, p);
        x = (ax + (bx - ax) * ease) * spread;
        y = (ay + (by - ay) * ease) * spread;
        z = (az + (bz - az) * ease) * spread;
      }
      break;
    }

    // ── Signature Creative & Interactive Patterns (v1.4.1) ────────
    case 'agent-swarm': {
      const squad = Math.min(3, Math.floor(Math.max(0, p.c) * 4));
      const squadPhase = squad * 1.5707963;
      const freqX = 0.42 + squad * 0.07;
      const freqY = 0.64 + ((squad + 1) % 3) * 0.11;
      const trailDelay = (p.a - 0.5) * 0.85;
      const st = t - trailDelay;
      const leadX =
        (Math.sin(st * freqX + squadPhase) * 0.62 +
          Math.cos(st * (freqX * 0.5) - squadPhase * 0.7) * 0.18) *
        spread;
      const leadY =
        (Math.sin(st * freqY + squadPhase * 1.3) * 0.52 +
          Math.sin(st * (freqY * 0.5) + squad * 2.1) * 0.16) *
        spread;
      const bankAng = a + t * (1.1 + d * 0.45) + squad;
      const flockR = (0.045 + Math.sqrt(Math.max(0, p.b)) * 0.13) * spread;
      const bankWave = Math.sin(t * 1.6 + phase + squad) * 0.035 * spread;
      x = leadX + Math.cos(bankAng) * flockR + bankWave;
      y =
        leadY +
        Math.sin(bankAng) * flockR * 0.78 +
        Math.cos(t * 1.3 + a) * 0.025 * spread +
        g * 0.06;
      break;
    }
    case 'jellyfish': {
      const pulse = 0.5 + 0.5 * Math.sin(t * 1.9 + d * 0.15);
      const swimBob = Math.sin(t * 1.9 - 0.65) * 0.065 * spread;
      const driftX = Math.sin(t * 0.45) * 0.09 * spread;
      if (p.c < 0.48) {
        const layerR = 0.25 + 0.75 * Math.sqrt(Math.max(0, p.b));
        const rBell = (0.36 + pulse * 0.11) * layerR * spread;
        const domeH = (1.12 - pulse * 0.24) * layerR * spread;
        const phi = p.a * Math.PI;
        x = driftX + Math.cos(phi) * rBell;
        y = -0.35 - Math.sin(phi) * 0.32 * domeH + swimBob + g * 0.05;
      } else {
        const tentFrac = (p.c - 0.48) / 0.52;
        const tentIdx = Math.min(6, Math.floor(Math.max(0, tentFrac) * 7));
        const baseSpread = (tentIdx / 6 - 0.5) * 2;
        const baseX = driftX + baseSpread * (0.28 + pulse * 0.08) * spread;
        const tentacleT = Math.max(0, Math.min(1, p.b));
        const rimY = -0.35 + swimBob + Math.abs(baseSpread) * 0.03 * spread;
        const waveAmp = (0.04 + tentacleT * 0.12) * spread;
        x =
          baseX +
          Math.sin(tentacleT * 5 - t * 2.8 + tentIdx) * waveAmp +
          (p.a - 0.5) * 0.018 * spread;
        y = rimY + tentacleT * 0.95 * spread + g * 0.06 * tentacleT;
      }
      break;
    }
    case 'window-rain': {
      if (p.c < 0.65) {
        const creep = t * (0.002 + d * 0.003);
        x = (p.a * 1.92 - 0.96 + Math.sin(t * 0.18 + phase) * 0.004) * spread;
        y = (wrap(p.b + creep) * 1.92 - 0.96) * spread;
      } else {
        const dropSpeed = 0.09 + d * 0.13 + Math.max(0, g) * 0.06;
        const surge = t * dropSpeed + Math.sin(t * 2.4 + p.c * 14) * 0.08;
        const yNorm = wrap(p.b + surge);
        const zigZag =
          Math.sin(yNorm * 18 + p.c * 23) * 0.016 +
          Math.cos(yNorm * 31 + phase) * 0.008;
        x = (p.a * 1.92 - 0.96 + zigZag) * spread;
        y = (yNorm * 2 - 1) * spread;
      }
      break;
    }
    case 'breathing-canvas': {
      const breath = 0.5 - 0.5 * Math.cos(t * (Math.PI / 4));
      const expand = 0.58 + breath * 0.44;
      const ringIdx = Math.min(6, Math.floor(Math.max(0, p.b) * 7));
      const ringBase = (ringIdx + 0.6 + (p.c - 0.5) * 0.35) / 7.5;
      const theta =
        a + ringIdx * 2.39996323 + t * 0.045 * (ringIdx % 2 === 0 ? 1 : -1);
      const rad = ringBase * expand * spread;
      const gentleRipple =
        Math.sin(ringBase * 6 - t * (Math.PI / 4)) * 0.018 * spread;
      x = Math.cos(theta) * (rad + gentleRipple);
      y = Math.sin(theta) * (rad + gentleRipple) + g * 0.04;
      break;
    }
    case 'wave-3d': {
      const u = p.a * 2 - 1;
      const rows = 18;
      const row = Math.min(rows - 1, Math.floor(Math.max(0, p.b) * rows));
      const v = (row / (rows - 1)) * 2 - 1;
      x = u * spread;
      z = v * spread;
      y =
        (0.24 *
          Math.sin(u * 4.2 + t * 1.35) *
          Math.cos(v * 3.1 - t * 0.85) +
          0.12 * Math.sin((u + v) * 5.0 - t * 1.8)) *
          spread +
        g * 0.1;
      break;
    }
    case 'particle-field-3d': {
      const bx = p.a * 2 - 1;
      const by = p.b * 2 - 1;
      const bz = p.c * 2 - 1;
      const dx =
        Math.sin(t * (0.24 + d * 0.12) + by * 2.1 + phase) * 0.14 +
        Math.cos(t * 0.16 + bz * 1.8) * 0.06;
      const dy =
        Math.cos(t * (0.21 + p.a * 0.11) + bz * 2.0 + p.c * TAU) * 0.14 +
        Math.sin(t * 0.14 + bx * 1.7) * 0.06 +
        g * 0.08;
      const dz =
        Math.sin(t * (0.19 + p.b * 0.12) + bx * 2.2 + d * TAU) * 0.16;
      x = (bx * 0.92 + dx) * spread;
      y = (by * 0.92 + dy) * spread;
      z = (bz * 0.92 + dz) * spread;
      break;
    }
    case 'emoji-rain': {
      x = (wrap(p.a + Math.sin(t * 0.9 + p.c * 8) * 0.05) * 2 - 1) * spread;
      y = (wrap(p.b + t * (0.14 + d * 0.16 + g * 0.05)) * 2 - 1) * spread;
      break;
    }
    case 'snake-game': {
      if (p.c >= 0.94) {
        const epoch = Math.floor(t * 0.35 + d * 7);
        const fx = ((((Math.floor(p.a * 22) + epoch * 7) % 22) + 22) % 22) + 1;
        const fy = ((((Math.floor(p.b * 14) + epoch * 5) % 14) + 14) % 14) + 1;
        x = (((fx + 0.5) / SNAKE_GRID_COLS) * 2 - 1) * spread;
        y = (((fy + 0.5) / SNAKE_GRID_ROWS) * 2 - 1) * spread;
      } else {
        const snakeId = Math.min(3, Math.floor(Math.max(0, p.a) * 4));
        const path = SNAKE_PATHS[snakeId]!;
        const speedCells = 4.2 + snakeId * 0.55;
        const segOffset = p.b < 0.065 ? 0 : Math.floor(p.b * 16) * 0.85;
        const dist = t * speedCells + snakeId * 13 - segOffset;
        const [gx, gy] = sampleSnakePath(path, dist);
        x = (((gx + 0.5) / SNAKE_GRID_COLS) * 2 - 1) * spread;
        y = (((gy + 0.5) / SNAKE_GRID_ROWS) * 2 - 1) * spread;
      }
      break;
    }
    case 'ink-brush': {
      const strokeId = Math.min(4, Math.floor(Math.max(0, p.c) * 5));
      const u = wrap(p.a + t * (0.13 + strokeId * 0.02));
      const s = u * 2 - 1;
      const baseAngle =
        -0.32 + strokeId * 0.24 + Math.sin(t * 0.18 + strokeId * 1.4) * 0.12;
      const curveAmp = 0.22 + (strokeId % 3) * 0.09;
      const localX = s * 0.88;
      const localY =
        (strokeId - 2) * 0.24 +
        Math.sin(s * Math.PI * 1.15 + strokeId * 1.2 + t * 0.35) * curveAmp +
        Math.cos(s * Math.PI * 2.1 - strokeId) * 0.06;
      const cosB = Math.cos(baseAngle);
      const sinB = Math.sin(baseAngle);
      const cx = localX * cosB - localY * sinB;
      const cy = localX * sinB + localY * cosB;
      const taper = Math.sin(u * Math.PI);
      const isSplatter = d > 0.88;
      const bristleOffset = isSplatter
        ? (p.b - 0.5) * 0.28 * (0.4 + taper)
        : (p.b - 0.5) * 2 * taper * 0.075;
      const nx = -sinB;
      const ny = cosB;
      x =
        (cx + nx * bristleOffset + (isSplatter ? Math.cos(phase) * 0.04 : 0)) *
        spread;
      y =
        (cy + ny * bristleOffset + (isSplatter ? Math.sin(phase) * 0.04 : 0)) *
          spread +
        g * 0.05;
      break;
    }
    case 'spray-paint': {
      const nozzlePhase = t * 0.65 - p.a * 1.8;
      const nozzleX =
        (Math.sin(nozzlePhase) * 0.62 + Math.cos(nozzlePhase * 0.5) * 0.16) *
        spread;
      const nozzleY =
        (Math.sin(nozzlePhase * 1.5 + 0.6) * 0.42 +
          Math.cos(nozzlePhase * 0.75) * 0.12) *
        spread;
      const u1 = Math.max(0.002, Math.min(0.998, p.b));
      const gaussR = Math.min(2.8, Math.sqrt(-2 * Math.log(u1))) * 0.085 * spread;
      const scatterAng = p.c * TAU + phase * 0.25;
      const isDrip = d > 0.86;
      const dripAge = isDrip ? wrap(p.a + t * (0.06 + (d - 0.86) * 0.4)) : 0;
      const dripY = isDrip ? dripAge * 0.42 * spread : 0;
      x = nozzleX + Math.cos(scatterAng) * gaussR * (isDrip ? 0.35 : 1);
      y =
        nozzleY +
        Math.sin(scatterAng) * gaussR * (isDrip ? 0.35 : 1) +
        dripY +
        g * 0.08;
      break;
    }

    // ── Donghua Xianxia Expansion (pre-v1.5.0) ────────────────────
    case 'ink-scroll-wash': {
      // Two opposing sweeping Shuimo ink & vermilion wash curtains rolling diagonally
      const isCrimson = p.c >= 0.5;
      const bandIdx = Math.floor((isCrimson ? p.c - 0.5 : p.c) * 6) % 3;
      const u = wrap(p.a + t * (0.09 + bandIdx * 0.025) * (isCrimson ? -1 : 1));
      const s = u * 2 - 1;
      const taper = Math.sin(u * Math.PI);
      const isSplatter = d > 0.84;
      const diagAngle = isCrimson ? -0.52 + bandIdx * 0.14 : -0.44 - bandIdx * 0.12;
      const baseShift = isCrimson ? -0.34 - bandIdx * 0.12 : 0.34 + bandIdx * 0.12;
      const wave =
        Math.sin(s * Math.PI * 1.4 + t * 0.45 + bandIdx * 1.6) * 0.16 +
        Math.cos(s * Math.PI * 2.6 - t * 0.32 + bandIdx) * 0.06;
      const widthSpread = isSplatter
        ? (p.b - 0.5) * 0.62 * (0.4 + taper)
        : (p.b - 0.5) * (0.28 + bandIdx * 0.06) * (0.35 + taper * 0.65);
      const lx = s * 1.08;
      const ly = baseShift + wave + widthSpread;
      const cb = Math.cos(diagAngle);
      const sb = Math.sin(diagAngle);
      x = (lx * cb - ly * sb) * spread;
      y = (lx * sb + ly * cb) * spread + g * 0.04;
      break;
    }
    case 'gold-devouring-bugs': {
      // Shi Jin Chong: golden beetles crawling along element edges & gnawing inward
      if (p.c < 0.66) {
        const edgeU = wrap(p.a + t * (0.045 + (d - 0.5) * 0.03));
        const perim = edgeU * 4;
        const side = Math.floor(perim) % 4;
        const frac = perim - Math.floor(perim);
        const s = frac * 2 - 1;
        let bx = 0;
        let by = 0;
        let nx = 0;
        let ny = 0;
        if (side === 0) {
          bx = s * 0.94;
          by = -0.94;
          ny = 1;
        } else if (side === 1) {
          bx = 0.94;
          by = s * 0.94;
          nx = -1;
        } else if (side === 2) {
          bx = -s * 0.94;
          by = 0.94;
          ny = -1;
        } else {
          bx = -0.94;
          by = -s * 0.94;
          nx = 1;
        }
        const gnawCycle = 0.5 + 0.5 * Math.sin(t * 0.48 + edgeU * TAU * 2);
        const depthIn = (0.04 + p.b * 0.36 * (0.35 + gnawCycle * 0.65)) * spread;
        const jitterT = Math.sin(t * 4.5 + phase) * 0.025 + Math.cos(t * 3.1 + d * TAU) * 0.018;
        const jitterN = Math.cos(t * 5.2 + phase * 1.3) * 0.022;
        x = (bx + nx * (depthIn + jitterN) + ny * jitterT) * spread;
        y = (by + ny * (depthIn + jitterN) - nx * jitterT) * spread + g * 0.03;
      } else if (p.c < 0.86) {
        // Surging cocoon swarm orbiting a drifting focal consumption point
        const fx = Math.sin(t * 0.35) * 0.36;
        const fy = Math.cos(t * 0.28 + 0.8) * 0.26;
        const swAng = a + t * (1.2 + d * 0.85) + Math.sin(t * 2 + phase) * 0.4;
        const swR = (0.08 + Math.sqrt(Math.max(0, p.b)) * 0.34) * (0.82 + 0.18 * Math.sin(t * 1.6 + phase));
        x = (fx + Math.cos(swAng) * swR) * spread;
        y = (fy + Math.sin(swAng) * swR * 0.84) * spread + g * 0.03;
      } else {
        // Luminous consumed dust specks drifting gently away from borders
        const ang = a + t * 0.2;
        const drift = wrap(p.b + t * (0.08 + d * 0.09));
        const r = (0.94 - drift * 0.68) * spread;
        x = Math.cos(ang) * r + Math.sin(t * 1.5 + phase) * 0.03;
        y = Math.sin(ang) * r - drift * 0.14 + g * 0.06;
      }
      break;
    }
    case 'yin-yang-spiral': {
      // Interlocking dual-arm Taiji Twin Flame vortex
      const isYang = p.c < 0.5;
      const armOffset = isYang ? 0 : Math.PI;
      const localC = isYang ? p.c * 2 : (p.c - 0.5) * 2;
      if (localC < 0.72) {
        const u = Math.pow(Math.max(0.004, p.b), 0.76);
        const swirl = armOffset + u * 3.85 - t * 0.75;
        const rad = (0.04 + u * 0.82) * spread;
        const thickness = (p.a - 0.5) * (0.14 + u * 0.2) * spread;
        x = Math.cos(swirl) * rad - Math.sin(swirl) * thickness;
        y = Math.sin(swirl) * rad + Math.cos(swirl) * thickness + g * 0.02;
      } else if (localC < 0.82) {
        // Twin glowing Taiji eye cores
        const eyeAng = armOffset - t * 0.75 + 1.15;
        const ex = Math.cos(eyeAng) * 0.3 * spread;
        const ey = Math.sin(eyeAng) * 0.3 * spread;
        const coreR = Math.sqrt(Math.max(0, p.b)) * 0.085 * spread;
        const ca = a + t * 1.6;
        x = ex + Math.cos(ca) * coreR;
        y = ey + Math.sin(ca) * coreR;
      } else {
        // Misty outer rotating halo qi wisps
        const haloAng = a - t * 0.32 + armOffset;
        const haloR = (0.76 + p.b * 0.26 + Math.sin(haloAng * 3 + t * 1.2) * 0.04) * spread;
        x = Math.cos(haloAng) * haloR;
        y = Math.sin(haloAng) * haloR + g * 0.02;
      }
      break;
    }
    case 'sakura-yin-yang': {
      // Dual-arm Taiji spiral built from flowing sakura & moonlit spirit petals
      const isSakura = p.c < 0.5;
      const armOffset = isSakura ? 0 : Math.PI;
      const localC = isSakura ? p.c * 2 : (p.c - 0.5) * 2;
      if (localC < 0.78) {
        const u = Math.pow(Math.max(0.008, p.b), 0.72);
        const swirl = armOffset + u * 3.65 - t * 0.48;
        const breeze = Math.sin(t * 1.25 + phase + u * 4.5) * 0.038;
        const rad = (0.06 + u * 0.78 + breeze) * spread;
        const width = (p.a - 0.5) * (0.18 + u * 0.22) * spread;
        x = Math.cos(swirl) * rad - Math.sin(swirl) * width;
        y = Math.sin(swirl) * rad + Math.cos(swirl) * width + g * 0.04;
      } else {
        // Outer wind-blown petals peeling off the spiral tips
        const release = wrap(p.b + t * (0.09 + d * 0.07));
        const ang = armOffset + 3.65 - t * 0.48 + release * 1.2 + (p.a - 0.5) * 0.8;
        const rad = (0.78 + release * 0.44) * spread;
        x = Math.cos(ang) * rad + Math.sin(t * 1.1 + phase) * 0.04;
        y = Math.sin(ang) * rad + Math.cos(t * 0.9 + phase) * 0.03 + g * 0.08 * release;
      }
      break;
    }
    case 'summoning-formation': {
      // Sacred heavenly summoning array with counter-rotating runic rings & rising ascension sparks
      if (p.c < 0.46) {
        const ring = Math.floor(p.b * 3) % 3;
        const ringRad = (ring === 0 ? 0.34 : ring === 1 ? 0.62 : 0.86) * spread;
        const dir = ring === 1 ? -1 : 1;
        const ang = a + t * (0.28 + ring * 0.08) * dir;
        const jitterR = (d - 0.5) * 0.025 * spread;
        x = Math.cos(ang) * (ringRad + jitterR);
        y = Math.sin(ang) * (ringRad + jitterR) * 0.92;
      } else if (p.c < 0.78) {
        // Rising vertical summoning light motes lifting an element out of the circle
        const lift = wrap(p.b - t * (0.18 + d * 0.14));
        const cylAng = a + t * 0.24 * (d > 0.5 ? 1 : -1);
        const cylR = (0.26 + Math.sqrt(Math.max(0, p.a)) * 0.58) * spread;
        x = Math.cos(cylAng) * cylR;
        y = (0.52 - lift * 1.48) * spread + g * 0.05;
      } else {
        // Sacred vertex talisman embers orbiting outer polygon points
        const verts = 5;
        const vIdx = Math.floor(p.a * verts) % verts;
        const vAng = (vIdx * TAU) / verts + t * 0.16 - Math.PI / 2;
        const subR = (0.04 + Math.sin(t * 3 + phase) * 0.015) * p.b * spread;
        const sa = phase + t * 2.1;
        x = Math.cos(vAng) * 0.86 * spread + Math.cos(sa) * subR;
        y = Math.sin(vAng) * 0.86 * 0.92 * spread + Math.sin(sa) * subR;
      }
      break;
    }
    case 'seal-script-wall': {
      // Glowing ancient seal-script Hanzi curtain parting radially around a central qi sphere
      const cols = 14;
      const rows = 8;
      const col = Math.min(cols - 1, Math.floor(p.a * cols));
      const row = Math.min(rows - 1, Math.floor(p.b * rows));
      const baseX = ((col + 0.5) / cols) * 1.88 - 0.94;
      const baseY = ((row + 0.5) / rows) * 1.72 - 0.86;
      const dist = Math.hypot(baseX, baseY);
      const pulseR = 0.42 + Math.sin(t * 1.2) * 0.04;
      let px = baseX;
      let py = baseY;
      if (dist < pulseR && dist > 0.001) {
        // Gently bow inner runes around the central luminous qi orb
        const push = Math.pow(1 - dist / pulseR, 1.4) * 0.28;
        px += (baseX / dist) * push;
        py += (baseY / dist) * push;
      }
      const shimmer = Math.sin(t * (0.9 + d * 0.6) + col * 0.6 + row * 0.9) * 0.018;
      x = px * spread;
      y = (py + shimmer) * spread + g * 0.02;
      break;
    }
    case 'sword-rain': {
      // Blazing vertical Ten Thousand Swords torrent descending from a heavenly apex
      const age = wrap(p.b + t * (0.42 + d * 0.36 + Math.max(0, g) * 0.14));
      const lane = p.a * 2 - 1;
      const fanX = lane * (0.38 + age * 0.72);
      const dropY = -1.18 + age * 2.38;
      x = fanX * spread;
      y = dropY * spread;
      break;
    }
    case 'lightning-network': {
      // Undulating cyan spirit-orb constellation nodes with fast crackling sparks
      if (p.c < 0.78) {
        const bx = p.a * 1.82 - 0.91;
        const by = p.b * 1.66 - 0.83;
        x = (bx + Math.sin(t * (0.38 + d * 0.24) + phase) * 0.09) * spread;
        y = (by + Math.cos(t * (0.32 + p.c * 0.22) + p.a * TAU) * 0.09) * spread + g * 0.02;
      } else {
        // High-energy stray sparks drifting near node bands
        const ang = a + t * (1.2 + d * 0.6);
        const rad = (0.2 + p.b * 0.76) * spread;
        x = Math.cos(ang) * rad;
        y = Math.sin(ang) * rad * 0.82;
      }
      break;
    }
    case 'spirit-sword-orbit': {
      // Elliptical pseudo-3D ring of upright hovering spirit swords
      if (p.c < 0.78) {
        const ang = a + t * 0.42;
        const rx = 0.78 * spread;
        const ry = 0.24 * spread;
        const bob = Math.sin(t * 2.1 + phase + a * 2) * 0.055 * spread;
        x = Math.cos(ang) * rx;
        y = Math.sin(ang) * ry - 0.04 * spread + bob;
        z = Math.sin(ang) * 0.65;
      } else {
        // Drifting runic halo motes tracing the lower anchor circle
        const ang = a - t * 0.68;
        const ringR = (0.64 + (p.b - 0.5) * 0.14) * spread;
        x = Math.cos(ang) * ringR;
        y = Math.sin(ang) * ringR * 0.3 + 0.12 * spread;
        z = Math.sin(ang) * 0.5;
      }
      break;
    }
    case 'lotus-flame-array': {
      // Pure Lotus Demon Flame: blooming fiery lotus rising from a tilted runic circle
      if (p.c < 0.38) {
        // Perspective ground runic ring
        const ang = a + t * 0.36;
        const rad = (0.34 + p.b * 0.58) * spread;
        x = Math.cos(ang) * rad;
        y = 0.34 * spread + Math.sin(ang) * rad * 0.28;
        z = Math.sin(ang) * 0.4;
      } else if (p.c < 0.8) {
        // Blooming lotus flame petals curving gracefully upward from center
        const petals = 8;
        const petalIdx = Math.floor(p.a * petals) % petals;
        const layer = (petalIdx & 1) === 0 ? 1 : 0.72;
        const petalAng = (petalIdx * TAU) / petals + t * 0.28;
        const hU = wrap(p.b + t * (0.24 + d * 0.16));
        const bloom = Math.sin(hU * Math.PI * 0.88);
        const rad = (0.06 + bloom * 0.46 * layer) * spread;
        x = Math.cos(petalAng) * rad + Math.sin(t * 2.2 + phase) * 0.025;
        y = (0.32 - hU * 0.88 * layer) * spread + Math.sin(petalAng) * rad * 0.16;
        z = Math.sin(petalAng) * 0.3;
      } else {
        // Rising Daoist flame scripture embers lifting skyward
        const col = p.a * 2 - 1;
        const lift = wrap(p.b - t * (0.16 + d * 0.12));
        x = (col * 0.84 + Math.sin(t * 1.1 + phase) * 0.03) * spread;
        y = (0.48 - lift * 1.42) * spread + g * 0.04;
        z = 0;
      }
      break;
    }
    case 'moonlit-bubbles': {
      // Crystalline water/ice spirit bubbles floating gently beneath cyan moonbeams
      const riseSpeed = 0.045 + d * 0.075 - g * 0.03;
      const sway = Math.sin(t * (0.55 + d * 0.35) + phase) * 0.045;
      const sway2 = Math.cos(t * 0.34 + p.c * TAU) * 0.025;
      x = (p.a * 1.94 - 0.97 + sway + sway2) * spread;
      y = (wrap(p.b - t * riseSpeed) * 2.08 - 1.04) * spread;
      break;
    }

    // ── Multi-Category Creative Expansion (pre-v1.5.0) ────────────
    case 'ascii-plasma': {
      // Live 2D interference wave field mapped to ASCII terminal glyph density
      const cols = 16;
      const rows = 10;
      const col = Math.min(cols - 1, Math.floor(p.a * cols));
      const row = Math.min(rows - 1, Math.floor(p.b * rows));
      const u = ((col + 0.5) / cols) * 2 - 1;
      const v = ((row + 0.5) / rows) * 2 - 1;
      const wave =
        Math.sin(u * 3.4 + t * 1.45) +
        Math.cos(v * 3.1 - t * 1.2) +
        Math.sin((u + v) * 2.5 + t * 1.7);
      x = u * 0.94 * spread;
      y = (v * 0.88 + wave * 0.015) * spread + g * 0.02;
      break;
    }
    case 'silk-ribbons': {
      // Multi-strand undulating luminous silk wave ribbons & crest dust
      const strand = Math.min(4, Math.floor(Math.max(0, p.c) * 5));
      const u = wrap(p.a + t * (0.08 + strand * 0.015));
      const s = u * 2 - 1;
      const bandY = (strand - 2) * 0.22;
      const crest =
        Math.sin(s * Math.PI * 1.4 + t * (0.75 + strand * 0.12) + strand * 1.1) * 0.22 +
        Math.cos(s * Math.PI * 2.6 - t * 0.55 + strand * 0.7) * 0.07;
      x = s * 1.05 * spread;
      y = (bandY + crest + (p.b - 0.5) * 0.065) * spread + g * 0.03;
      break;
    }
    case 'black-hole': {
      // 3D Gargantua accretion disk + warped gravitational lensing halo arch
      if (p.c < 0.62) {
        // Differential Keplerian equatorial accretion disk
        const rNorm = 0.28 + Math.pow(Math.max(0, p.b), 0.75) * 0.82;
        const keplerSpeed = 0.55 / Math.pow(Math.max(0.22, rNorm), 0.65);
        const ang = a + t * keplerSpeed;
        x = Math.cos(ang) * rNorm * spread;
        z = Math.sin(ang) * rNorm * spread;
        y = (p.a - 0.5) * 0.06 * (1.2 - rNorm * 0.6) * spread;
      } else if (p.c < 0.86) {
        // Warped gravitational lensing upper/lower photon halo behind event horizon
        const top = p.c < 0.74 ? -1 : 1;
        const phi = p.a * Math.PI;
        const archR = (0.31 + (p.b - 0.5) * 0.09) * spread;
        x = Math.cos(phi) * archR;
        y = top * Math.sin(phi) * archR * 0.96;
        z = -0.18 * spread + Math.sin(t * 0.8 + phase) * 0.04;
      } else {
        // Relativistic orbiting background star dust
        const ang = a + t * 0.14;
        const r = (0.85 + p.b * 0.55) * spread;
        x = Math.cos(ang) * r;
        y = (p.c - 0.93) * 8.0 * spread;
        z = Math.sin(ang) * r;
      }
      break;
    }
    case 'storm-lightning': {
      // Driving wind-swept rain curtain with flickering high-altitude charge sparks
      if (p.c < 0.84) {
        const speed = 0.75 + d * 0.55 + Math.max(0, g) * 0.25;
        const yU = wrap(p.b + t * speed);
        const xU = wrap(p.a - t * 0.14);
        x = (xU * 2.1 - 1.05) * spread;
        y = (yU * 2.1 - 1.05) * spread;
      } else {
        // Upper storm-cloud ion glow sparks
        x = (p.a * 1.9 - 0.95 + Math.sin(t * 1.6 + phase) * 0.04) * spread;
        y = (-0.95 + p.b * 0.38) * spread;
      }
      break;
    }
    case 'petal-shatter': {
      // Curved decelerating radial prism/petal burst + shock ring cycle
      const cycle = wrap(t * 0.58 + (p.c > 0.82 ? 0.12 : 0));
      const ease = 1 - Math.pow(1 - cycle, 2.5);
      if (p.c > 0.82) {
        const ringR = Math.pow(cycle, 0.72) * 1.02 * spread;
        x = Math.cos(a) * ringR;
        y = Math.sin(a) * ringR;
      } else {
        const swirl = a + ease * 0.85 * (d > 0.5 ? 1 : -1);
        const rad = (0.04 + (0.28 + p.b * 0.78) * ease) * spread;
        x = Math.cos(swirl) * rad;
        y = Math.sin(swirl) * rad + (0.18 + g * 0.35) * cycle * cycle;
      }
      break;
    }
    case 'lissajous-orbit': {
      // Interlocking harmonic Lissajous figure-8 lattice loops
      const loop = Math.floor(p.c * 3) % 3;
      const fx = loop === 0 ? 3 : loop === 1 ? 2 : 5;
      const fy = loop === 0 ? 2 : loop === 1 ? 3 : 4;
      const u = p.a * TAU + t * (0.24 + loop * 0.06) * (loop === 1 ? -1 : 1);
      const delta = t * 0.22 + loop * 1.0472;
      const scaleL = (0.64 + (p.b - 0.5) * 0.12) * spread;
      x = Math.sin(fx * u + delta) * scaleL * 1.1;
      y = Math.sin(fy * u) * scaleL * 0.92;
      break;
    }
    case 'metaball-drift': {
      // Soft floating liquid metaball clusters orbiting organically
      const cluster = Math.min(5, Math.floor(Math.max(0, p.c) * 6));
      const cx = Math.sin(t * (0.34 + cluster * 0.06) + cluster * 1.8) * 0.56 * spread;
      const cy = Math.cos(t * (0.28 + cluster * 0.05) + cluster * 2.3) * 0.42 * spread;
      const orbR = Math.sqrt(Math.max(0, p.b)) * (0.12 + (cluster % 2) * 0.05) * spread;
      const ang = a + t * (0.6 + d * 0.5);
      x = cx + Math.cos(ang) * orbR;
      y = cy + Math.sin(ang) * orbR + g * 0.03;
      break;
    }
    case 'sky-lanterns': {
      // Warm floating paper sky lanterns drifting upward with tiny candle embers
      const isEmber = p.c >= 0.68;
      const riseSpeed = isEmber ? 0.08 + d * 0.09 : 0.036 + d * 0.035;
      const swayAmp = isEmber ? 0.045 : 0.032;
      const sway = Math.sin(t * (0.6 + d * 0.4) + phase) * swayAmp;
      x = (p.a * 1.88 - 0.94 + sway) * spread;
      y = (wrap(p.b - t * riseSpeed + t * g * 0.02) * 2.1 - 1.05) * spread;
      break;
    }
    case 'bento-border-glow': {
      // Rounded-rectangle card perimeter energy beam racing continuously around borders
      const u = wrap(p.a + t * (0.26 + (p.c < 0.7 ? 0 : 0.02)));
      const perim = u * 4;
      const side = Math.floor(perim) % 4;
      const frac = perim - Math.floor(perim);
      const s = frac * 2 - 1;
      const inset = 0.88;
      const jitter = (p.b - 0.5) * 0.035;
      if (side === 0) {
        x = s * inset;
        y = -inset + jitter;
      } else if (side === 1) {
        x = inset + jitter;
        y = s * inset;
      } else if (side === 2) {
        x = -s * inset;
        y = inset + jitter;
      } else {
        x = -inset + jitter;
        y = -s * inset;
      }
      x *= spread;
      y *= spread;
      break;
    }
    case 'kinetic-halftone-wave': {
      // Editorial/Bauhaus uniform dot grid undulating with sweeping diagonal waves
      const cols = 14;
      const rows = 9;
      const col = Math.min(cols - 1, Math.floor(p.a * cols));
      const row = Math.min(rows - 1, Math.floor(p.b * rows));
      const u = ((col + 0.5) / cols) * 1.84 - 0.92;
      const v = ((row + 0.5) / rows) * 1.72 - 0.86;
      const wave = Math.sin(col * 0.52 + row * 0.44 - t * 1.9);
      x = u * spread;
      y = (v + wave * 0.025) * spread + g * 0.02;
      break;
    }
    case 'strange-attractor': {
      // 3D Lorenz-inspired twin-lobe butterfly chaotic attractor curve
      const u = p.a * TAU * 4 + t * 0.45 + (p.c - 0.5) * 0.14;
      const lobe = Math.sin(u * 0.5) >= 0 ? 1 : -1;
      const ringR = 0.48 + 0.24 * Math.sin(u * 1.5);
      const jitter = (p.b - 0.5) * 0.06;
      x = (lobe * 0.34 + Math.cos(u) * ringR + jitter) * spread;
      y = (Math.sin(u * 2) * 0.46 + Math.cos(u * 0.5) * 0.2 + jitter) * spread;
      z = (Math.sin(u) * ringR * 0.85 + (p.c - 0.5) * 0.18) * spread;
      break;
    }
    case 'type-orbital-ring': {
      // Pseudo-3D tilted orbital ring carousel cycling characters of options.text
      const ang = a + t * 0.55;
      const rx = 0.82 * spread;
      const ry = 0.22 * spread;
      const band = p.c < 0.72 ? 0 : (p.b - 0.5) * 0.22;
      x = Math.cos(ang) * rx;
      y = Math.sin(ang) * ry + band * spread;
      z = Math.sin(ang) * 0.65;
      break;
    }

    // ── Cinematic Dust & Realistic Sparks (pre-v1.5.0) ────────────
    case 'stardust-veil': {
      // Twisting vertical glittering stardust curtain + drifting bokeh edge motes
      const u = p.b;
      const v = p.a * 2 - 1;
      const yPos = u * 2.04 - 1.02;
      const twist = yPos * 3.1 + t * 0.55;
      const sway = Math.sin(yPos * 2.4 - t * 0.65) * 0.28 + Math.cos(yPos * 1.6 + t * 0.4) * 0.14;
      const isBokeh = p.c > 0.78;
      const widthEnv = 0.26 + 0.16 * Math.sin(yPos * 2.1 + t * 0.35);
      if (isBokeh) {
        const outSpread = (p.a - 0.5) * 1.45;
        x = (sway + outSpread + Math.sin(t * 0.5 + phase) * 0.08) * spread;
        y = (wrap(u - t * (0.04 + d * 0.04)) * 2.08 - 1.04) * spread;
      } else {
        const fold = Math.sin(v * Math.PI * 0.8 + twist) * widthEnv;
        x = (sway + fold + Math.cos(twist) * v * 0.12) * spread;
        y = (yPos + Math.sin(twist + v * 1.6) * 0.04) * spread + g * 0.02;
      }
      break;
    }
    case 'bokeh-dust': {
      // Layered depth-of-field golden dust & soft creamy floating bokeh orbs
      const isBokeh = p.c > 0.72;
      const driftSpeed = isBokeh ? 0.015 + d * 0.022 : 0.032 + d * 0.045;
      const swayX = Math.sin(t * (0.35 + d * 0.35) + phase) * (isBokeh ? 0.05 : 0.035);
      const swayY = Math.cos(t * (0.28 + p.c * 0.3) + p.a * TAU) * 0.03;
      // Gently cluster sharper micro-dust closer to center like a cinematic spotlight
      const rDist = Math.pow(Math.max(0.01, p.b), isBokeh ? 0.52 : 0.82) * 1.08;
      const theta = a + t * 0.03 * (d > 0.5 ? 1 : -1);
      x = (Math.cos(theta) * rDist + swayX) * spread;
      y = (Math.sin(theta) * rDist * 0.88 - wrap(p.b + t * driftSpeed) * 0.12 + swayY + g * 0.04) * spread;
      break;
    }
    case 'warp-sparks': {
      // 3D fiery debris & streaking hyper-sparks rushing straight toward the camera
      const zNorm = wrap(p.b - t * (0.32 + d * 0.28));
      const radius = (0.08 + Math.pow(Math.max(0, p.a), 0.72) * 1.15) * spread;
      const ang = p.c * TAU + t * 0.08;
      x = Math.cos(ang) * radius;
      y = Math.sin(ang) * radius * 0.82;
      z = (zNorm * 2.2 - 1.1) * 1.45 * spread;
      break;
    }
    case 'hand-sparkler': {
      // Incandescent white-hot sparkler bursting fast radial needle sparks + micro-crackles
      if (p.c < 0.74) {
        const life = wrap(p.b + t * (1.25 + d * 0.95));
        const vel = (0.18 + Math.pow(Math.max(0, d), 0.65) * 0.62) * spread;
        const drag = 1 - Math.pow(1 - life, 2.1);
        const dir = a + Math.sin(t * 1.8 + phase) * 0.12;
        x = Math.cos(dir) * vel * drag;
        y = Math.sin(dir) * vel * drag + (0.28 + g * 0.45) * life * life;
      } else {
        // Soft warm bokeh orbs floating softly around the sparkler scene
        x = (p.a * 1.86 - 0.93 + Math.sin(t * 0.35 + phase) * 0.04) * spread;
        y = (p.b * 1.72 - 0.86 + Math.cos(t * 0.3 + phase) * 0.03) * spread;
      }
      break;
    }
    case 'spark-cascade': {
      // Parabolic golden spark waterfall cascading onto a reflective floor plane
      const life = wrap(p.b + t * (0.38 + d * 0.34));
      const originX = (Math.floor(p.a * 5) - 2) * 0.34 + (p.c - 0.5) * 0.38;
      const vX = (p.a - 0.5) * 1.45;
      const vY = -0.85 - d * 0.55;
      const grav = 1.65 + g * 0.3;
      const rawY = 0.42 + vY * life + 0.5 * grav * life * life;
      // Realistic crisp bounce off floor plane y = 0.52
      const floorY = 0.52;
      const yPos = rawY > floorY ? floorY - (rawY - floorY) * 0.38 : rawY;
      x = (originX + vX * life * 0.62) * spread;
      y = yPos * spread;
      break;
    }

    // ── Abstract Generative & Shader-Inspired Patterns (pre-v1.5.0) ──
    case 'wave-mesh-ribbon': {
      // Sweeping perspective dot terrain / glowing mesh crests + drifting sparks
      const cols = 22;
      const rows = 10;
      const col = Math.min(cols - 1, Math.floor(p.a * cols));
      const row = Math.min(rows - 1, Math.floor(p.b * rows));
      const u = (col / (cols - 1)) * 2 - 1;
      const v = (row / (rows - 1)) * 2 - 1;
      const wave =
        Math.sin(u * 2.8 + t * 1.15 + v * 1.4) * 0.24 +
        Math.cos(u * 1.6 - v * 2.6 + t * 0.72) * 0.14;
      const depthScale = 0.58 + (v + 1) * 0.28;
      x = u * 1.05 * depthScale * spread;
      y = (v * 0.34 - wave + (p.c > 0.85 ? -0.18 - d * 0.2 : 0)) * spread;
      z = v * 0.5;
      break;
    }
    case 'voxel-heightfield': {
      // Perspective grid of undulating square column tops
      const cols = 18;
      const rows = 12;
      const col = Math.min(cols - 1, Math.floor(p.a * cols));
      const row = Math.min(rows - 1, Math.floor(p.b * rows));
      const u = (col / (cols - 1)) * 2 - 1;
      const v = (row / (rows - 1)) * 2 - 1;
      const hVal =
        Math.sin(u * 3.1 + t * 1.1) * Math.cos(v * 2.5 - t * 0.85) * 0.18 +
        Math.sin((u - v) * 2.4 + t * 1.35) * 0.1;
      const depthScale = 0.54 + (v + 1) * 0.32;
      x = u * 1.08 * depthScale * spread;
      y = (v * 0.52 - hVal) * spread;
      z = v * 0.5;
      break;
    }
    case 'nebula-wave-dunes': {
      // Dense rolling cosmic particle dunes across a glowing horizon
      const u = p.a * 2 - 1;
      const v = p.b;
      const dune =
        Math.sin(u * 2.9 + v * 4.5 - t * 0.85) * 0.18 +
        Math.cos(u * 4.4 - v * 3.2 + t * 0.55) * 0.1 +
        Math.sin(u * 1.5 + t * 0.4) * 0.08;
      const depthScale = 0.62 + v * 0.54;
      x = u * depthScale * spread;
      y = (-0.28 + v * 1.12 - dune * (1.2 - v * 0.45)) * spread;
      z = v - 0.5;
      break;
    }
    case 'harmonic-line-wave': {
      // Floating accent glints gliding along parallel intersecting spline crests
      const strand = Math.floor(p.c * 6) % 6;
      const u = wrap(p.a + t * (0.06 + strand * 0.012));
      const s = u * 2 - 1;
      const phaseOffset = strand * 0.52;
      const yWave =
        Math.sin(s * Math.PI * 1.35 + t * 0.9 + phaseOffset) * 0.38 * Math.sin((u + 0.15) * Math.PI) +
        Math.cos(s * Math.PI * 2.1 - t * 0.65 - phaseOffset) * 0.14;
      x = s * 1.05 * spread;
      y = yWave * spread;
      break;
    }
    case 'flow-halftone-field': {
      // Warped halftone dot vortex/attractor lattice (liquid op-art distortion)
      const cols = 18;
      const rows = 11;
      const col = Math.min(cols - 1, Math.floor(p.a * cols));
      const row = Math.min(rows - 1, Math.floor(p.b * rows));
      let u = ((col + 0.5) / cols) * 1.92 - 0.96;
      let v = ((row + 0.5) / rows) * 1.78 - 0.89;
      // Two drifting liquid warp wells pulling dots radially like op-art fabric
      const w1x = Math.sin(t * 0.45) * 0.42;
      const w1y = Math.cos(t * 0.36) * 0.28;
      const dx1 = u - w1x;
      const dy1 = v - w1y;
      const d1 = Math.hypot(dx1, dy1) + 0.12;
      const push1 = Math.exp(-d1 * 2.8) * 0.24;
      u += (dx1 / d1) * push1 + Math.sin(v * 3.8 + t * 0.9) * 0.045;
      v += (dy1 / d1) * push1 + Math.cos(u * 3.5 - t * 0.8) * 0.045;
      x = u * spread;
      y = v * spread;
      break;
    }
    case 'emerald-bokeh-wave': {
      // Shallow depth-of-field rolling emerald horizon particle wave
      const u = p.a * 2 - 1;
      const bandSpread = (p.b - 0.5) * 0.88;
      const ridge =
        Math.sin(u * 2.4 + t * 0.65) * 0.16 +
        Math.cos(u * 4.1 - t * 0.45) * 0.07;
      x = (u * 1.04 + Math.sin(t * 0.3 + phase) * 0.02) * spread;
      y = (ridge + bandSpread * (0.45 + Math.abs(u) * 0.38)) * spread;
      break;
    }
    case 'radial-dot-tunnel': {
      // Concentric polar radial ring mandala pulsing outward from a hollow iris
      const rings = 10;
      const spokes = 32;
      const ringIdx = Math.min(rings - 1, Math.floor(p.b * rings));
      const spokeIdx = Math.min(spokes - 1, Math.floor(p.a * spokes));
      const baseR = 0.28 + (ringIdx / (rings - 1)) * 0.66;
      const pulse = Math.sin(ringIdx * 0.72 - t * 2.2) * 0.035;
      const ang = (spokeIdx * TAU) / spokes + t * 0.16 * (ringIdx % 2 === 0 ? 1 : -1);
      x = Math.cos(ang) * (baseR + pulse) * spread;
      y = Math.sin(ang) * (baseR + pulse) * spread;
      break;
    }
    case 'string-art-vortex': {
      // Multi-ring wavy outer orbit beads linking tangentially to a hollow inner circle
      const ring = Math.min(2, Math.floor(Math.max(0, p.c) * 3));
      const ang = a + t * (0.28 + ring * 0.08) * (ring === 1 ? -1 : 1);
      const wave =
        Math.sin(ang * (5 + ring * 2) - t * 1.1) * 0.075 +
        Math.cos(ang * 3 + t * 0.7) * 0.04;
      const rad = (0.46 + ring * 0.21 + wave) * spread;
      x = Math.cos(ang) * rad;
      y = Math.sin(ang) * rad;
      break;
    }

    // ── Sculptural, Hologram, Plasma & Quantum Atomic (pre-v1.5.0) ──
    case 'audio-halo-ring': {
      // Undulating rainbow audio-wave petals flaring around a hollow circular ring
      const band = Math.min(4, Math.floor(Math.max(0, p.c) * 5));
      const ang = a + t * 0.14 * (band % 2 === 0 ? 1 : -1);
      const flare =
        Math.sin(ang * (3 + band) + t * (1.2 + band * 0.15)) * 0.18 +
        Math.cos(ang * 5 - t * 0.9 + band) * 0.09;
      const rad = (0.42 + band * 0.03 + p.b * Math.abs(flare) * 1.45) * spread;
      x = Math.cos(ang) * rad;
      y = Math.sin(ang) * rad;
      break;
    }
    case 'noise-sphere': {
      // 3D Fibonacci sphere organically displaced by multi-octave wave turbulence
      const sy = p.b * 2 - 1;
      const baseR = Math.sqrt(Math.max(0, 1 - sy * sy));
      const theta = a;
      const nx = Math.cos(theta) * baseR;
      const nz = Math.sin(theta) * baseR;
      const noise =
        Math.sin(nx * 4.2 + t * 1.25) * Math.cos(sy * 3.8 - t * 0.95) * 0.14 +
        Math.sin((nz + sy) * 5.6 + t * 1.45) * 0.08 +
        Math.cos((nx - nz) * 3.1 - t * 0.8) * 0.06;
      const rad = (0.76 + noise) * spread;
      x = nx * rad;
      y = sy * rad;
      z = nz * rad;
      break;
    }
    case 'holo-bust': {
      // Ambient space dust around a procedural glowing hologram AI head profile
      if (p.c < 0.78) {
        // Sample clean 3D head/neck/shoulder silhouette contour
        const u = p.a;
        const v = p.b;
        const ang = u * TAU;
        if (v < 0.58) {
          // Cranium & sculpted jawline oval
          const headY = v / 0.58; // 0 = crown, 1 = chin
          const width = Math.sin(headY * Math.PI * 0.92) * 0.28 * (headY > 0.6 ? 0.85 : 1);
          const noseBump = headY > 0.42 && headY < 0.64 && Math.cos(ang) > 0.82 ? 0.055 : 0;
          x = (Math.cos(ang) * width + noseBump) * spread;
          y = (-0.52 + headY * 0.64) * spread;
          z = Math.sin(ang) * width * 0.82 * spread;
        } else if (v < 0.74) {
          // Neck column
          const neckY = (v - 0.58) / 0.16;
          x = Math.cos(ang) * 0.12 * spread;
          y = (0.1 + neckY * 0.2) * spread;
          z = Math.sin(ang) * 0.1 * spread;
        } else {
          // Sloped shoulders bust base
          const sh = (v - 0.74) / 0.26;
          const sw = 0.14 + sh * 0.34;
          x = Math.cos(ang) * sw * spread;
          y = (0.29 + sh * 0.28) * spread;
          z = Math.sin(ang) * sw * 0.5 * spread;
        }
        // Subtle hologram scanline flicker
        x += Math.sin(t * 2.1 + y * 14) * 0.008;
      } else {
        // Floating bokeh dust around the hologram
        x = (p.a * 1.92 - 0.96 + Math.sin(t * 0.35 + phase) * 0.04) * spread;
        y = (p.b * 1.76 - 0.88 + Math.cos(t * 0.28 + phase) * 0.04) * spread;
        z = (p.c - 0.88) * 1.2;
      }
      break;
    }
    case 'stardust-release': {
      // Shimmering stardust blowing gracefully away from an outstretched palm
      if (p.c < 0.62) {
        // Streaming cloud launching right-and-up from palm center (0.08, -0.02)
        const age = wrap(p.b + t * (0.22 + d * 0.2));
        const spreadCone = age * (0.34 + p.a * 0.38);
        x = (0.08 + age * 0.92 + Math.sin(t * 1.2 + phase) * 0.03) * spread;
        y = (-0.02 - age * 0.24 + (p.a - 0.5) * spreadCone + Math.cos(age * 6 - t * 1.6) * 0.05) * spread;
      } else {
        // Outstretched arm & side-profile head/shoulder particle cloud on the left
        const part = p.a;
        if (part < 0.45) {
          // Head & bun silhouette on left
          const ang = p.b * TAU;
          const r = Math.sqrt(Math.max(0, d)) * 0.19;
          x = (-0.42 + Math.cos(ang) * r) * spread;
          y = (-0.34 + Math.sin(ang) * r * 1.15) * spread;
        } else if (part < 0.72) {
          // Torso sloping downward left
          x = (-0.46 + (p.b - 0.5) * 0.24) * spread;
          y = (0.08 + d * 0.68) * spread;
        } else {
          // Outstretched forearm & palm reaching right to (0.08, -0.02)
          const f = p.b;
          x = (-0.34 + f * 0.44) * spread;
          y = (0.24 - f * 0.26 + (d - 0.5) * 0.06) * spread;
        }
      }
      break;
    }
    case 'data-grid-plane': {
      // Perspective receding cobalt dot-matrix data floor plane
      const cols = 20;
      const rows = 14;
      const col = Math.min(cols - 1, Math.floor(p.a * cols));
      const row = Math.min(rows - 1, Math.floor(p.b * rows));
      const u = (col / (cols - 1)) * 2 - 1;
      const vNorm = wrap(row / rows + t * 0.12);
      const perspScale = 0.24 + vNorm * vNorm * 1.38;
      x = u * perspScale * 1.18 * spread;
      y = (-0.28 + Math.pow(vNorm, 1.45) * 1.24) * spread;
      z = vNorm;
      break;
    }
    case 'contour-lines': {
      // Stark topographic contour ribbon dots undulating smoothly across dark void
      const rows = 14;
      const cols = 24;
      const row = Math.min(rows - 1, Math.floor(p.b * rows));
      const col = Math.min(cols - 1, Math.floor(p.a * cols));
      const u = (col / (cols - 1)) * 2.04 - 1.02;
      const baseV = (row / (rows - 1)) * 1.4 - 0.58;
      const ridge =
        Math.sin(u * 2.6 + row * 0.34 + t * 0.55) * 0.22 +
        Math.cos(u * 4.2 - row * 0.28 - t * 0.42) * 0.1;
      x = u * spread;
      y = (baseV + ridge) * spread;
      break;
    }
    case 'plasma-orb-shell': {
      // Dual-shell glowing energy orb: tight cyan inner ring + swirling magenta outer ribbons
      const isOuter = p.c >= 0.48;
      const shellR = isOuter ? 0.54 + Math.sin(a * 3 + t * 1.4) * 0.08 : 0.3;
      const swirl = a + t * (isOuter ? -0.95 : 1.35);
      const fuzz = (p.b - 0.5) * (isOuter ? 0.16 : 0.05);
      x = Math.cos(swirl) * (shellR + fuzz) * spread;
      y = Math.sin(swirl) * (shellR + fuzz) * spread;
      break;
    }
    case 'atomic-orbital': {
      // Bohr 3D atomic model: clustered glowing nucleus + 3 tilted orbiting electrons & traces
      if (p.c < 0.26) {
        // Clustered proton/neutron nucleus at center
        const nIdx = Math.floor(p.a * 7) % 7;
        const nAng = nIdx === 0 ? 0 : ((nIdx - 1) * TAU) / 6;
        const nRad = nIdx === 0 ? 0 : 0.095;
        x = (Math.cos(nAng) * nRad + (p.b - 0.5) * 0.025) * spread;
        y = (Math.sin(nAng) * nRad + (d - 0.5) * 0.025) * spread;
      } else {
        const orbitIdx = Math.floor(((p.c - 0.26) / 0.74) * 3) % 3;
        const tilt = (orbitIdx * Math.PI) / 3;
        const isElectron = p.a < 0.16;
        const ang = isElectron
          ? t * (1.35 + orbitIdx * 0.18) + orbitIdx * 2.1
          : p.a * TAU + t * 0.22;
        const lx = Math.cos(ang) * 0.78;
        const ly = Math.sin(ang) * 0.28;
        const ct = Math.cos(tilt);
        const st = Math.sin(tilt);
        x = (lx * ct - ly * st) * spread;
        y = (lx * st + ly * ct) * spread;
      }
      break;
    }

    // ── Milestone 100th Pattern: 3D Planetary Magnetosphere Dipole ──
    case 'magnetic-dipole': {
      if (p.c < 0.14) {
        // Luminous glowing planetary core sphere at origin
        const sy = p.b * 2 - 1;
        const rad = Math.sqrt(Math.max(0, 1 - sy * sy)) * 0.22 * spread;
        const phi = a + t * 0.35;
        x = Math.cos(phi) * rad;
        y = sy * 0.22 * spread;
        z = Math.sin(phi) * rad;
      } else {
        // Charged aurora particles streaming along curved toroidal dipole field lines: r = L * sin²(θ)
        const shellIdx = Math.min(2, Math.floor(((p.c - 0.14) / 0.86) * 3));
        const L = (0.56 + shellIdx * 0.26) * spread;
        const meridianCount = 12;
        const mIdx = Math.floor(p.a * meridianCount) % meridianCount;
        const phi = (mIdx * TAU) / meridianCount + t * 0.18 + (shellIdx * 0.26);
        const dir = shellIdx === 1 ? -1 : 1;
        const thetaU = wrap(p.b + t * (0.24 + d * 0.14) * dir);
        const theta = 0.22 + thetaU * (Math.PI - 0.44);
        const sinT = Math.sin(theta);
        const r = L * sinT * sinT;
        x = r * sinT * Math.cos(phi);
        y = r * Math.cos(theta);
        z = r * sinT * Math.sin(phi);
      }
      break;
    }

    default: {
      x = (p.a * 2 - 1) * spread;
      y = (p.b * 2 - 1) * spread;
      z = (p.c * 2 - 1) * spread;
      break;
    }
  }

  if (turb > 0) {
    const amp = turb * 0.06;
    const ox = x;
    x += Math.sin(y * 3.1 + t * 1.4 + phase) * amp;
    y += Math.cos(ox * 3.1 - t * 1.2 + d * TAU) * amp;
  }

  return [x, y, z];
}

/**
 * Registers a custom motion pattern kernel usable via `options.pattern`.
 */
export function registerPattern(
  name: string,
  kernel: PatternKernel,
  is3d = false
): void {
  if (typeof name !== 'string' || !name.trim()) {
    throw new TypeError('Pattern name must be a non-empty string');
  }
  if (typeof kernel !== 'function') {
    throw new TypeError('Pattern kernel must be a function');
  }
  if (typeof is3d !== 'boolean') {
    throw new TypeError('is3d must be a boolean');
  }
  customPatterns.set(name, { kernel, is3d });
}

/**
 * Retrieves a registered custom pattern kernel, or a built-in kernel wrapper.
 */
export function getPattern(name: PatternName): PatternKernel | undefined {
  const custom = customPatterns.get(name);
  if (custom) {
    return custom.kernel;
  }
  return (point, time, spread, options) =>
    builtinPosition(
      name,
      point,
      time,
      spread,
      options?.gravity ?? 0,
      options?.turbulence ?? 0,
      options
    );
}

/**
 * Checks whether a custom pattern with the given name has been registered.
 */
export function hasCustomPattern(name: string): boolean {
  return customPatterns.has(name);
}

/**
 * Checks whether a registered custom pattern is marked as 3D perspective.
 */
export function isCustom3dPattern(name: string): boolean {
  return customPatterns.get(name)?.is3d === true;
}

/**
 * Pure pattern geometry returning normalized [x, y, z] coordinates.
 */
export function position(
  pattern: PatternName,
  point: ParticleSeedPoint,
  time: number,
  spread = 1,
  options?: NormalizedParticleOptions
): [number, number, number] {
  const custom = customPatterns.get(pattern);
  if (custom) {
    const opts =
      options ??
      ({ gravity: 0, turbulence: 0, spread } as NormalizedParticleOptions);
    return custom.kernel(point, time, spread, opts);
  }
  return builtinPosition(
    pattern,
    point,
    time,
    spread,
    options?.gravity ?? 0,
    options?.turbulence ?? 0,
    options
  );
}
