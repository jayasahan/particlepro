import { sampleTextPoints } from './text-sampler';
import { sampleMorphTarget, sampleShapeTargetPoints, sampleSvgPathPoints, sampleText3DPoints, } from './shape-sampler';
const TAU = Math.PI * 2;
const wrap = (n) => ((n % 1) + 1) % 1;
const SNAKE_GRID_COLS = 24;
const SNAKE_GRID_ROWS = 16;
function buildSnakePath(pts) {
    const cumLen = [0];
    let total = 0;
    for (let i = 0; i < pts.length; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[(i + 1) % pts.length];
        total += Math.abs(x1 - x0) + Math.abs(y1 - y0);
        cumLen.push(total);
    }
    return { pts, cumLen, totalLen: total };
}
const SNAKE_PATHS = [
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
function sampleSnakePath(path, dist) {
    const total = path.totalLen;
    const s = ((dist % total) + total) % total;
    const pts = path.pts;
    const cum = path.cumLen;
    for (let i = 0; i < pts.length; i++) {
        const start = cum[i];
        const end = cum[i + 1];
        if (s <= end || i === pts.length - 1) {
            const segLen = Math.max(1e-6, end - start);
            const frac = Math.max(0, Math.min(1, (s - start) / segLen));
            const [x0, y0] = pts[i];
            const [x1, y1] = pts[(i + 1) % pts.length];
            return [x0 + (x1 - x0) * frac, y0 + (y1 - y0) * frac];
        }
    }
    return [pts[0][0], pts[0][1]];
}
const customPatterns = new Map();
function sampleTextCoord(p, word, options) {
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
function pickVec3(pts, p) {
    const total = Math.floor(pts.length / 3);
    if (total === 0)
        return [0, 0, 0];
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
function builtinPosition(pattern, p, time, spread, gravity, turbulence, options) {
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
                wrap(p.a +
                    Math.sin(t * 0.9 + p.c * 9) * 0.04 +
                    Math.cos(t * 0.4 + d * 6) * 0.02) *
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
                wrap(p.a +
                    t * 0.014 * (p.c - 0.5) +
                    Math.sin(t * 0.35 + d * TAU) * 0.03) *
                    2 -
                    1;
            y =
                wrap(p.b +
                    t * (0.012 * (d - 0.5) + g * 0.02) +
                    Math.cos(t * 0.3 + a) * 0.03) *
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
                wrap(p.a + t * 0.045 + Math.sin(t * 1.1 + p.c * TAU) * 0.07) *
                    2 -
                    1;
            y =
                wrap(p.b +
                    t * (0.07 + d * 0.04 + g * 0.04) +
                    Math.sin(t * 2.2 + a) * 0.025) *
                    2 -
                    1;
            break;
        }
        case 'embers': {
            x =
                wrap(p.a +
                    Math.sin(t * 2.4 + p.c * 12) * 0.06 +
                    (d - 0.5) * 0.08 * Math.sin(t * 1.3 + phase)) *
                    2 -
                    1;
            y = wrap(p.b - t * (0.12 + d * 0.14) + t * g * 0.05) * 2 - 1;
            break;
        }
        case 'aurora': {
            const band = (Math.floor(p.c * 3) - 1) * 0.24;
            const curtain = Math.sin(p.a * TAU * 1.5 + t * 0.45 + p.c * 4) * 0.24 +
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
            const breathX = Math.sin(t * 0.22 + phase) * 0.032 +
                Math.cos(t * 0.13 + d * TAU) * 0.014;
            const breathY = Math.cos(t * 0.19 + p.c * TAU) * 0.032 +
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
            const curl = Math.sin(bx * 2.4 + t * 0.35) *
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
            }
            else if (side < 2) {
                x = s + jitter;
                y = -s + (side - 1) * 2 * s;
            }
            else if (side < 3) {
                x = s - (side - 2) * 2 * s;
                y = s + jitter;
            }
            else {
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
            }
            else {
                // Converging high-speed swooping sword arcs (Wan Jian Gui Zong)
                const phi = a + t * (0.62 + d * 0.34);
                const lane = (p.b - 0.5) * 0.9;
                const swoopR = (0.22 + 0.72 * (0.5 + 0.5 * Math.sin(phi * 0.5 + phase))) * spread;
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
            }
            else if (p.c < 0.58) {
                // 8 Trigram cardinal clusters rotating counter-clockwise
                const sector = Math.floor(p.a * 8) % 8;
                const baseAng = (sector * TAU) / 8 - t * 0.35;
                const arcSpread = (p.b - 0.5) * 0.22;
                const rad = (0.56 + (d - 0.5) * 0.07) * spread;
                x = Math.cos(baseAng + arcSpread) * rad;
                y = Math.sin(baseAng + arcSpread) * rad;
            }
            else if (p.c < 0.86) {
                // Outer boundary sword/rune halo rotating clockwise
                const ang = a + t * 0.22;
                const rad = (0.86 + (p.b - 0.5) * 0.05) * spread;
                x = Math.cos(ang) * rad;
                y = Math.sin(ang) * rad;
            }
            else {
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
            }
            else {
                const edge = Math.floor(p.c * 12) % 12;
                const u = p.a * 2 - 1;
                const s1 = edge & 1 ? 1 : -1;
                const s2 = edge & 2 ? 1 : -1;
                if (edge < 4) {
                    x = u * s;
                    y = s1 * s;
                    z = s2 * s;
                }
                else if (edge < 8) {
                    x = s1 * s;
                    y = u * s;
                    z = s2 * s;
                }
                else {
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
            }
            else {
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
            const [tx, ty] = sampleTextCoord(p, words[0], options);
            x = tx * spread;
            y = ty * spread + g * 0.04;
            break;
        }
        case 'text-morph': {
            const words = options?.text?.length ? options.text : ['PARTICLEPRO'];
            const interval = Math.max(1, options?.textInterval ?? 3.6);
            const wIdx = ((Math.floor(t / interval) % words.length) + words.length) %
                words.length;
            const [tx, ty] = sampleTextCoord(p, words[wIdx], options);
            x = tx * spread;
            y = ty * spread + g * 0.04;
            break;
        }
        case 'text-wave': {
            const words = options?.text?.length ? options.text : ['PARTICLEPRO'];
            const interval = Math.max(1, options?.textInterval ?? 3.6);
            const wIdx = words.length > 1
                ? ((Math.floor(t / interval) % words.length) + words.length) %
                    words.length
                : 0;
            const [tx, ty] = sampleTextCoord(p, words[wIdx], options);
            x = (tx + Math.cos(ty * 3.2 + t * 1.6 + phase * 0.15) * 0.02) * spread;
            y = (ty + Math.sin(tx * 4.5 + t * 2.2) * 0.055) * spread + g * 0.04;
            break;
        }
        case 'text-fireworks': {
            const words = options?.text?.length ? options.text : ['PARTICLEPRO'];
            const interval = Math.max(1, options?.textInterval ?? 3.6);
            const period = Math.max(2.0, interval * 1.15);
            const cycleIdx = ((Math.floor(t / period) % words.length) + words.length) % words.length;
            const u = wrap(t / period);
            const [tx, ty] = sampleTextCoord(p, words[cycleIdx], options);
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
            }
            else if (u < 0.42) {
                const p2 = (u - 0.22) / 0.2;
                const ease = 1 - Math.pow(1 - p2, 3);
                x = targetX * ease;
                y = apexY + (targetY - apexY) * ease;
            }
            else if (u < 0.72) {
                x = targetX + Math.sin(t * 2 + phase) * 0.005;
                y = targetY + Math.cos(t * 1.8 + d * TAU) * 0.005;
            }
            else {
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
                ? sampleSvgPathPoints(pathStr, sampleCount, options?.shapeMode ?? 'outline', options?.seed ?? 4242)
                : sampleShapeTargetPoints(options?.shapeTarget ?? 'infinity', sampleCount, options?.shapeMode ?? 'outline', options?.seed ?? 4242);
            const [sx, sy] = pickVec3(pts, p);
            x = sx * spread;
            y = sy * spread + g * 0.04;
            break;
        }
        case 'shape-3d': {
            const sampleCount = Math.max(64, Math.min(2048, options?.count ?? 256));
            const pts = sampleShapeTargetPoints(options?.shapeTarget ?? 'torus-knot', sampleCount, options?.shapeMode ?? 'outline', options?.seed ?? 4242);
            const [sx, sy, sz] = pickVec3(pts, p);
            x = sx * spread;
            y = sy * spread;
            z = sz * spread;
            break;
        }
        case 'text-3d': {
            const words = options?.text?.length ? options.text : ['PRO'];
            const sampleCount = Math.max(64, Math.min(2048, options?.count ?? 256));
            const pts = sampleText3DPoints(words[0], sampleCount, {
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
                const [sx, sy, sz] = pickVec3(sampleMorphTarget(seq[0], sampleCount, morphOpts), p);
                x = sx * spread;
                y = sy * spread;
                z = sz * spread;
            }
            else {
                let idxA = 0;
                let idxB = 1;
                let frac = 0;
                if (options?.morphProgress !== null &&
                    options?.morphProgress !== undefined &&
                    Number.isFinite(options.morphProgress)) {
                    const clamped = Math.max(0, Math.min(1, options.morphProgress));
                    const u = clamped * (seq.length - 1);
                    idxA = Math.min(seq.length - 1, Math.floor(u));
                    idxB = Math.min(seq.length - 1, idxA + 1);
                    frac = u - idxA;
                }
                else {
                    const interval = Math.max(1, options?.textInterval ?? 3.6);
                    const rawCycle = t / interval;
                    const baseIdx = Math.floor(rawCycle);
                    idxA = ((baseIdx % seq.length) + seq.length) % seq.length;
                    idxB = (idxA + 1) % seq.length;
                    const phaseU = wrap(rawCycle);
                    frac = phaseU > 0.65 ? (phaseU - 0.65) / 0.35 : 0;
                }
                const ease = frac * frac * (3 - 2 * frac);
                const ptsA = sampleMorphTarget(seq[idxA], sampleCount, morphOpts);
                const ptsB = sampleMorphTarget(seq[idxB], sampleCount, morphOpts);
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
            const leadX = (Math.sin(st * freqX + squadPhase) * 0.62 +
                Math.cos(st * (freqX * 0.5) - squadPhase * 0.7) * 0.18) *
                spread;
            const leadY = (Math.sin(st * freqY + squadPhase * 1.3) * 0.52 +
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
            }
            else {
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
            }
            else {
                const dropSpeed = 0.09 + d * 0.13 + Math.max(0, g) * 0.06;
                const surge = t * dropSpeed + Math.sin(t * 2.4 + p.c * 14) * 0.08;
                const yNorm = wrap(p.b + surge);
                const zigZag = Math.sin(yNorm * 18 + p.c * 23) * 0.016 +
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
            const theta = a + ringIdx * 2.39996323 + t * 0.045 * (ringIdx % 2 === 0 ? 1 : -1);
            const rad = ringBase * expand * spread;
            const gentleRipple = Math.sin(ringBase * 6 - t * (Math.PI / 4)) * 0.018 * spread;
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
            const dx = Math.sin(t * (0.24 + d * 0.12) + by * 2.1 + phase) * 0.14 +
                Math.cos(t * 0.16 + bz * 1.8) * 0.06;
            const dy = Math.cos(t * (0.21 + p.a * 0.11) + bz * 2.0 + p.c * TAU) * 0.14 +
                Math.sin(t * 0.14 + bx * 1.7) * 0.06 +
                g * 0.08;
            const dz = Math.sin(t * (0.19 + p.b * 0.12) + bx * 2.2 + d * TAU) * 0.16;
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
            }
            else {
                const snakeId = Math.min(3, Math.floor(Math.max(0, p.a) * 4));
                const path = SNAKE_PATHS[snakeId];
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
            const baseAngle = -0.32 + strokeId * 0.24 + Math.sin(t * 0.18 + strokeId * 1.4) * 0.12;
            const curveAmp = 0.22 + (strokeId % 3) * 0.09;
            const localX = s * 0.88;
            const localY = (strokeId - 2) * 0.24 +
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
            const nozzleX = (Math.sin(nozzlePhase) * 0.62 + Math.cos(nozzlePhase * 0.5) * 0.16) *
                spread;
            const nozzleY = (Math.sin(nozzlePhase * 1.5 + 0.6) * 0.42 +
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
export function registerPattern(name, kernel, is3d = false) {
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
export function getPattern(name) {
    const custom = customPatterns.get(name);
    if (custom) {
        return custom.kernel;
    }
    return (point, time, spread, options) => builtinPosition(name, point, time, spread, options?.gravity ?? 0, options?.turbulence ?? 0, options);
}
/**
 * Checks whether a custom pattern with the given name has been registered.
 */
export function hasCustomPattern(name) {
    return customPatterns.has(name);
}
/**
 * Checks whether a registered custom pattern is marked as 3D perspective.
 */
export function isCustom3dPattern(name) {
    return customPatterns.get(name)?.is3d === true;
}
/**
 * Pure pattern geometry returning normalized [x, y, z] coordinates.
 */
export function position(pattern, point, time, spread = 1, options) {
    const custom = customPatterns.get(pattern);
    if (custom) {
        const opts = options ??
            { gravity: 0, turbulence: 0, spread };
        return custom.kernel(point, time, spread, opts);
    }
    return builtinPosition(pattern, point, time, spread, options?.gravity ?? 0, options?.turbulence ?? 0, options);
}
