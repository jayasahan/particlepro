import { createRng } from './prng';
import { sampleTextPoints } from './text-sampler';
export const builtinShapeTargets = Object.freeze([
    'infinity',
    'lotus',
    'lightning',
    'crown',
    'shield',
    'rocket',
    'heart-vector',
    'star-burst',
    'torus-knot',
    'mobius',
    'icosahedron',
    'octahedron',
    'pyramid',
    'astrolabe',
    'hyperboloid',
    'fibonacci-shell',
]);
export const shapeModes = Object.freeze([
    'fill',
    'outline',
]);
const TAU = Math.PI * 2;
const GOLDEN_ANGLE = 2.399963229728653;
const MAX_CACHE_ENTRIES = 40;
const NORMALIZE_EXTENT = 0.86;
const DEFAULT_SHAPE_SEED = 4242;
const shapeCache = new Map();
/**
 * 8 Crisp 2D vector silhouettes defined as clean inline SVG paths.
 */
const BUILTIN_SVG_PATHS = {
    infinity: 'M 50 50 C 66 26 94 26 94 50 C 94 74 66 74 50 50 C 34 26 6 26 6 50 C 6 74 34 74 50 50 Z',
    lotus: 'M 50 10 C 62 28 62 56 50 76 C 38 56 38 28 50 10 Z ' +
        'M 47 76 C 28 62 18 40 22 22 C 36 30 46 50 47 76 Z ' +
        'M 53 76 C 72 62 82 40 78 22 C 64 30 54 50 53 76 Z ' +
        'M 44 79 C 22 76 8 60 6 42 C 22 44 36 58 44 79 Z ' +
        'M 56 79 C 78 76 92 60 94 42 C 78 44 64 58 56 79 Z ' +
        'M 24 84 Q 50 94 76 84 Q 50 80 24 84 Z',
    lightning: 'M 58 6 L 24 52 L 46 52 L 38 94 L 76 44 L 54 44 Z',
    crown: 'M 14 78 L 10 34 L 31 52 L 50 18 L 69 52 L 90 34 L 86 78 C 66 84 34 84 14 78 Z',
    shield: 'M 50 8 L 86 22 L 84 54 C 82 72 68 85 50 94 C 32 85 18 72 16 54 L 14 22 Z',
    rocket: 'M 50 6 C 62 20 66 38 66 60 L 82 74 L 80 86 L 64 78 L 58 88 L 50 82 L 42 88 L 36 78 L 20 86 L 18 74 L 34 60 C 34 38 38 20 50 6 Z',
    'heart-vector': 'M 50 88 C 26 70 10 52 10 34 C 10 18 23 10 36 10 C 44 10 48 15 50 22 C 52 15 56 10 64 10 C 77 10 90 18 90 34 C 90 52 74 70 50 88 Z',
    'star-burst': 'M 50 6 L 57 33 L 81 19 L 67 43 L 94 50 L 67 57 L 81 81 L 57 67 L 50 94 L 43 67 L 19 81 L 33 57 L 6 50 L 33 43 L 19 19 L 43 33 Z',
};
const BUILTIN_TARGET_SET = new Set(builtinShapeTargets);
function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
}
function getCached(key) {
    const hit = shapeCache.get(key);
    if (hit) {
        shapeCache.delete(key);
        shapeCache.set(key, hit);
    }
    return hit;
}
function setCached(key, value) {
    if (shapeCache.size >= MAX_CACHE_ENTRIES) {
        const oldest = shapeCache.keys().next().value;
        if (oldest !== undefined) {
            shapeCache.delete(oldest);
        }
    }
    shapeCache.set(key, value);
    return value;
}
/**
 * Clears the internal LRU cache of sampled 2D/3D shapes and extruded text clouds.
 */
export function clearShapeSampleCache() {
    shapeCache.clear();
}
// ── Pure-Math Zero-DOM SVG Path Parser ──────────────────────────────────────
function isCmdChar(code) {
    // A-Z (65..90) or a-z (97..122), excluding 'e'/'E' when inside numbers (handled by scanner)
    return (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
}
function isSep(code) {
    return (code === 32 || // space
        code === 44 || // comma
        code === 9 || // tab
        code === 10 || // LF
        code === 13 || // CR
        code === 12 // FF
    );
}
function appendCubic(poly, x0, y0, x1, y1, x2, y2, x3, y3, steps = 14) {
    for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const mt = 1 - t;
        // De Casteljau evaluation
        const ax = mt * x0 + t * x1;
        const ay = mt * y0 + t * y1;
        const bx = mt * x1 + t * x2;
        const by = mt * y1 + t * y2;
        const cx = mt * x2 + t * x3;
        const cy = mt * y2 + t * y3;
        const dx = mt * ax + t * bx;
        const dy = mt * ay + t * by;
        const ex = mt * bx + t * cx;
        const ey = mt * by + t * cy;
        const px = mt * dx + t * ex;
        const py = mt * dy + t * ey;
        if (Number.isFinite(px) && Number.isFinite(py)) {
            poly.push([px, py]);
        }
    }
}
function appendQuad(poly, x0, y0, x1, y1, x2, y2, steps = 10) {
    for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const mt = 1 - t;
        const px = mt * mt * x0 + 2 * mt * t * x1 + t * t * x2;
        const py = mt * mt * y0 + 2 * mt * t * y1 + t * t * y2;
        if (Number.isFinite(px) && Number.isFinite(py)) {
            poly.push([px, py]);
        }
    }
}
function vecAngle(ux, uy, vx, vy) {
    const dot = ux * vx + uy * vy;
    const len = Math.hypot(ux, uy) * Math.hypot(vx, vy);
    if (len <= 1e-12)
        return 0;
    const ang = Math.acos(clamp(dot / len, -1, 1));
    return ux * vy - uy * vx < 0 ? -ang : ang;
}
function appendArc(poly, x1, y1, rawRx, rawRy, angleDeg, largeArc, sweep, x2, y2, steps = 16) {
    let rx = Math.abs(rawRx);
    let ry = Math.abs(rawRy);
    if (rx < 1e-9 || ry < 1e-9 || (Math.abs(x1 - x2) < 1e-9 && Math.abs(y1 - y2) < 1e-9)) {
        poly.push([x2, y2]);
        return;
    }
    const phi = (angleDeg * Math.PI) / 180;
    const cosPhi = Math.cos(phi);
    const sinPhi = Math.sin(phi);
    const dx2 = (x1 - x2) * 0.5;
    const dy2 = (y1 - y2) * 0.5;
    const x1p = cosPhi * dx2 + sinPhi * dy2;
    const y1p = -sinPhi * dx2 + cosPhi * dy2;
    let rxSq = rx * rx;
    let rySq = ry * ry;
    const x1pSq = x1p * x1p;
    const y1pSq = y1p * y1p;
    const lambda = x1pSq / rxSq + y1pSq / rySq;
    if (lambda > 1) {
        const scale = Math.sqrt(lambda);
        rx *= scale;
        ry *= scale;
        rxSq = rx * rx;
        rySq = ry * ry;
    }
    const denom = rxSq * y1pSq + rySq * x1pSq;
    const num = Math.max(0, rxSq * rySq - denom);
    const coef = (largeArc === sweep ? -1 : 1) * (denom > 1e-12 ? Math.sqrt(num / denom) : 0);
    const cxp = (coef * rx * y1p) / ry;
    const cyp = (-coef * ry * x1p) / rx;
    const cx = cosPhi * cxp - sinPhi * cyp + (x1 + x2) * 0.5;
    const cy = sinPhi * cxp + cosPhi * cyp + (y1 + y2) * 0.5;
    const ux = (x1p - cxp) / rx;
    const uy = (y1p - cyp) / ry;
    const vx = (-x1p - cxp) / rx;
    const vy = (-y1p - cyp) / ry;
    const theta1 = vecAngle(1, 0, ux, uy);
    let dTheta = vecAngle(ux, uy, vx, vy);
    if (sweep === 0 && dTheta > 0)
        dTheta -= TAU;
    else if (sweep === 1 && dTheta < 0)
        dTheta += TAU;
    const segs = Math.max(steps, Math.ceil((Math.abs(dTheta) / (Math.PI * 0.5)) * 8));
    for (let s = 1; s <= segs; s++) {
        const ang = theta1 + (dTheta * s) / segs;
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);
        const px = cosPhi * rx * cosA - sinPhi * ry * sinA + cx;
        const py = sinPhi * rx * cosA + cosPhi * ry * sinA + cy;
        if (Number.isFinite(px) && Number.isFinite(py)) {
            poly.push([px, py]);
        }
    }
}
/**
 * Pure-math, zero-DOM SVG `<path d="...">` parser supporting all standard commands
 * (`M/m`, `L/l`, `H/h`, `V/v`, `C/c`, `S/s`, `Q/q`, `T/t`, `A/a`, `Z/z`).
 * Subdivides curves and arcs into clean 2D polyline subpaths.
 */
export function parseSvgPathToPolylines(d) {
    if (typeof d !== 'string' || !d.trim()) {
        return [];
    }
    const len = d.length;
    let pos = 0;
    const skipSeps = () => {
        while (pos < len && isSep(d.charCodeAt(pos))) {
            pos++;
        }
    };
    const hasNumberAhead = () => {
        skipSeps();
        if (pos >= len)
            return false;
        const c = d.charCodeAt(pos);
        return ((c >= 48 && c <= 57) || // 0-9
            c === 43 || // +
            c === 45 || // -
            c === 46 // .
        );
    };
    const readNumber = () => {
        skipSeps();
        if (pos >= len)
            return null;
        const start = pos;
        let c = d.charCodeAt(pos);
        if (c === 43 || c === 45)
            pos++;
        let hasDigits = false;
        while (pos < len) {
            c = d.charCodeAt(pos);
            if (c >= 48 && c <= 57) {
                hasDigits = true;
                pos++;
            }
            else {
                break;
            }
        }
        if (pos < len && d.charCodeAt(pos) === 46) {
            pos++;
            while (pos < len) {
                c = d.charCodeAt(pos);
                if (c >= 48 && c <= 57) {
                    hasDigits = true;
                    pos++;
                }
                else {
                    break;
                }
            }
        }
        if (!hasDigits) {
            pos = start;
            return null;
        }
        if (pos < len) {
            c = d.charCodeAt(pos);
            if (c === 101 || c === 69) {
                const expStart = pos;
                pos++;
                if (pos < len && (d.charCodeAt(pos) === 43 || d.charCodeAt(pos) === 45)) {
                    pos++;
                }
                let expDigits = false;
                while (pos < len) {
                    c = d.charCodeAt(pos);
                    if (c >= 48 && c <= 57) {
                        expDigits = true;
                        pos++;
                    }
                    else {
                        break;
                    }
                }
                if (!expDigits) {
                    pos = expStart;
                }
            }
        }
        const val = Number(d.slice(start, pos));
        return Number.isFinite(val) ? val : null;
    };
    const readFlag = () => {
        skipSeps();
        if (pos >= len)
            return null;
        const c = d.charCodeAt(pos);
        if (c === 48 || c === 49) {
            pos++;
            return c - 48;
        }
        return null;
    };
    const polylines = [];
    let current = [];
    let hasSubpath = false;
    let cx = 0;
    let cy = 0;
    let sx = 0;
    let sy = 0;
    let lastCmd = '';
    let lastCx = 0;
    let lastCy = 0;
    let lastQx = 0;
    let lastQy = 0;
    let cmd = '';
    const startSubpath = (x, y) => {
        if (hasSubpath && current.length >= 2) {
            polylines.push(current);
        }
        current = [[x, y]];
        hasSubpath = true;
        cx = x;
        cy = y;
        sx = x;
        sy = y;
    };
    const ensureSubpath = () => {
        if (!hasSubpath) {
            current = [[cx, cy]];
            hasSubpath = true;
            sx = cx;
            sy = cy;
        }
        return current;
    };
    let guard = 0;
    const maxSteps = len * 2 + 64;
    while (pos < len && guard < maxSteps) {
        guard++;
        skipSeps();
        if (pos >= len)
            break;
        const chCode = d.charCodeAt(pos);
        if (isCmdChar(chCode)) {
            cmd = d[pos];
            pos++;
        }
        else if (!cmd) {
            // Malformed leading garbage — skip character safely
            pos++;
            continue;
        }
        const rel = cmd >= 'a' && cmd <= 'z';
        const upper = cmd.toUpperCase();
        if (upper === 'Z') {
            if (hasSubpath && current.length >= 1) {
                const last = current[current.length - 1];
                if (Math.hypot(last[0] - sx, last[1] - sy) > 1e-6) {
                    current.push([sx, sy]);
                }
                if (current.length >= 2) {
                    polylines.push(current);
                }
                current = [];
                hasSubpath = false;
            }
            cx = sx;
            cy = sy;
            lastCmd = upper;
            cmd = '';
            continue;
        }
        if (!hasNumberAhead()) {
            // Command with no valid operands ahead — clear implicit command
            cmd = '';
            continue;
        }
        switch (upper) {
            case 'M': {
                const nx = readNumber();
                const ny = readNumber();
                if (nx === null || ny === null) {
                    cmd = '';
                    break;
                }
                const x = rel ? cx + nx : nx;
                const y = rel ? cy + ny : ny;
                startSubpath(x, y);
                lastCmd = upper;
                // Subsequent coordinate pairs after M/m are implicit L/l
                cmd = rel ? 'l' : 'L';
                break;
            }
            case 'L': {
                const nx = readNumber();
                const ny = readNumber();
                if (nx === null || ny === null) {
                    cmd = '';
                    break;
                }
                const x = rel ? cx + nx : nx;
                const y = rel ? cy + ny : ny;
                ensureSubpath().push([x, y]);
                cx = x;
                cy = y;
                lastCmd = upper;
                break;
            }
            case 'H': {
                const nx = readNumber();
                if (nx === null) {
                    cmd = '';
                    break;
                }
                const x = rel ? cx + nx : nx;
                ensureSubpath().push([x, cy]);
                cx = x;
                lastCmd = upper;
                break;
            }
            case 'V': {
                const ny = readNumber();
                if (ny === null) {
                    cmd = '';
                    break;
                }
                const y = rel ? cy + ny : ny;
                ensureSubpath().push([cx, y]);
                cy = y;
                lastCmd = upper;
                break;
            }
            case 'C': {
                const n1 = readNumber();
                const n2 = readNumber();
                const n3 = readNumber();
                const n4 = readNumber();
                const n5 = readNumber();
                const n6 = readNumber();
                if (n1 === null ||
                    n2 === null ||
                    n3 === null ||
                    n4 === null ||
                    n5 === null ||
                    n6 === null) {
                    cmd = '';
                    break;
                }
                const x1 = rel ? cx + n1 : n1;
                const y1 = rel ? cy + n2 : n2;
                const x2 = rel ? cx + n3 : n3;
                const y2 = rel ? cy + n4 : n4;
                const x3 = rel ? cx + n5 : n5;
                const y3 = rel ? cy + n6 : n6;
                appendCubic(ensureSubpath(), cx, cy, x1, y1, x2, y2, x3, y3);
                lastCx = x2;
                lastCy = y2;
                cx = x3;
                cy = y3;
                lastCmd = upper;
                break;
            }
            case 'S': {
                const n3 = readNumber();
                const n4 = readNumber();
                const n5 = readNumber();
                const n6 = readNumber();
                if (n3 === null || n4 === null || n5 === null || n6 === null) {
                    cmd = '';
                    break;
                }
                const x1 = lastCmd === 'C' || lastCmd === 'S' ? 2 * cx - lastCx : cx;
                const y1 = lastCmd === 'C' || lastCmd === 'S' ? 2 * cy - lastCy : cy;
                const x2 = rel ? cx + n3 : n3;
                const y2 = rel ? cy + n4 : n4;
                const x3 = rel ? cx + n5 : n5;
                const y3 = rel ? cy + n6 : n6;
                appendCubic(ensureSubpath(), cx, cy, x1, y1, x2, y2, x3, y3);
                lastCx = x2;
                lastCy = y2;
                cx = x3;
                cy = y3;
                lastCmd = upper;
                break;
            }
            case 'Q': {
                const n1 = readNumber();
                const n2 = readNumber();
                const n3 = readNumber();
                const n4 = readNumber();
                if (n1 === null || n2 === null || n3 === null || n4 === null) {
                    cmd = '';
                    break;
                }
                const x1 = rel ? cx + n1 : n1;
                const y1 = rel ? cy + n2 : n2;
                const x2 = rel ? cx + n3 : n3;
                const y2 = rel ? cy + n4 : n4;
                appendQuad(ensureSubpath(), cx, cy, x1, y1, x2, y2);
                lastQx = x1;
                lastQy = y1;
                cx = x2;
                cy = y2;
                lastCmd = upper;
                break;
            }
            case 'T': {
                const n1 = readNumber();
                const n2 = readNumber();
                if (n1 === null || n2 === null) {
                    cmd = '';
                    break;
                }
                const x1 = lastCmd === 'Q' || lastCmd === 'T' ? 2 * cx - lastQx : cx;
                const y1 = lastCmd === 'Q' || lastCmd === 'T' ? 2 * cy - lastQy : cy;
                const x2 = rel ? cx + n1 : n1;
                const y2 = rel ? cy + n2 : n2;
                appendQuad(ensureSubpath(), cx, cy, x1, y1, x2, y2);
                lastQx = x1;
                lastQy = y1;
                cx = x2;
                cy = y2;
                lastCmd = upper;
                break;
            }
            case 'A': {
                const rx = readNumber();
                const ry = readNumber();
                const rot = readNumber();
                const largeArc = readFlag();
                const sweep = readFlag();
                const nx = readNumber();
                const ny = readNumber();
                if (rx === null ||
                    ry === null ||
                    rot === null ||
                    largeArc === null ||
                    sweep === null ||
                    nx === null ||
                    ny === null) {
                    cmd = '';
                    break;
                }
                const x2 = rel ? cx + nx : nx;
                const y2 = rel ? cy + ny : ny;
                appendArc(ensureSubpath(), cx, cy, rx, ry, rot, largeArc, sweep, x2, y2);
                cx = x2;
                cy = y2;
                lastCmd = upper;
                break;
            }
            default: {
                cmd = '';
                break;
            }
        }
    }
    if (hasSubpath && current.length >= 2) {
        polylines.push(current);
    }
    return polylines;
}
// ── 2D Polyline Normalization & Outline / Fill Sampling ─────────────────────
function sampleUnitCircle(count) {
    const out = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        const ang = (i / Math.max(1, count)) * TAU;
        out[i * 3] = Math.cos(ang) * NORMALIZE_EXTENT;
        out[i * 3 + 1] = Math.sin(ang) * NORMALIZE_EXTENT;
        out[i * 3 + 2] = 0;
    }
    return out;
}
function normalizePolylines(polylines) {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < polylines.length; i++) {
        const poly = polylines[i];
        for (let j = 0; j < poly.length; j++) {
            const pt = poly[j];
            const x = pt[0];
            const y = pt[1];
            if (!Number.isFinite(x) || !Number.isFinite(y))
                continue;
            if (x < minX)
                minX = x;
            if (x > maxX)
                maxX = x;
            if (y < minY)
                minY = y;
            if (y > maxY)
                maxY = y;
        }
    }
    if (!Number.isFinite(minX) || !Number.isFinite(maxX)) {
        return null;
    }
    const bw = maxX - minX;
    const bh = maxY - minY;
    const maxSpan = Math.max(bw, bh);
    if (maxSpan <= 1e-9) {
        return null;
    }
    const scale = (NORMALIZE_EXTENT * 2) / maxSpan;
    const midX = (minX + maxX) * 0.5;
    const midY = (minY + maxY) * 0.5;
    const normalized = [];
    for (let i = 0; i < polylines.length; i++) {
        const src = polylines[i];
        const dst = [];
        for (let j = 0; j < src.length; j++) {
            const pt = src[j];
            if (!Number.isFinite(pt[0]) || !Number.isFinite(pt[1]))
                continue;
            dst.push([(pt[0] - midX) * scale, (pt[1] - midY) * scale]);
        }
        if (dst.length >= 2) {
            normalized.push(dst);
        }
    }
    if (normalized.length === 0)
        return null;
    return {
        normalized,
        minX: (minX - midX) * scale,
        maxX: (maxX - midX) * scale,
        minY: (minY - midY) * scale,
        maxY: (maxY - midY) * scale,
    };
}
function sampleOutlinePolylines(polylines, count) {
    const segX0 = [];
    const segY0 = [];
    const segX1 = [];
    const segY1 = [];
    const cumLen = [];
    let totalLen = 0;
    for (let i = 0; i < polylines.length; i++) {
        const poly = polylines[i];
        for (let j = 1; j < poly.length; j++) {
            const a = poly[j - 1];
            const b = poly[j];
            const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
            if (segLen <= 1e-7)
                continue;
            segX0.push(a[0]);
            segY0.push(a[1]);
            segX1.push(b[0]);
            segY1.push(b[1]);
            totalLen += segLen;
            cumLen.push(totalLen);
        }
    }
    if (totalLen <= 1e-7 || segX0.length === 0) {
        return sampleUnitCircle(count);
    }
    const out = new Float32Array(count * 3);
    let segIdx = 0;
    const segCount = segX0.length;
    for (let i = 0; i < count; i++) {
        const target = ((i + 0.5) / count) * totalLen;
        while (segIdx < segCount - 1 && cumLen[segIdx] < target) {
            segIdx++;
        }
        const prevCum = segIdx > 0 ? cumLen[segIdx - 1] : 0;
        const span = Math.max(1e-9, cumLen[segIdx] - prevCum);
        const t = clamp((target - prevCum) / span, 0, 1);
        const x0 = segX0[segIdx];
        const y0 = segY0[segIdx];
        out[i * 3] = x0 + (segX1[segIdx] - x0) * t;
        out[i * 3 + 1] = y0 + (segY1[segIdx] - y0) * t;
        out[i * 3 + 2] = 0;
    }
    return out;
}
function sampleFillPolylines(polylines, minX, maxX, minY, maxY, count, seed) {
    // Build closed edge list for scanline even-odd winding
    const eX0 = [];
    const eY0 = [];
    const eX1 = [];
    const eY1 = [];
    for (let i = 0; i < polylines.length; i++) {
        const poly = polylines[i];
        if (poly.length < 2)
            continue;
        for (let j = 1; j < poly.length; j++) {
            const a = poly[j - 1];
            const b = poly[j];
            if (Math.abs(b[1] - a[1]) > 1e-8) {
                eX0.push(a[0]);
                eY0.push(a[1]);
                eX1.push(b[0]);
                eY1.push(b[1]);
            }
        }
        const first = poly[0];
        const last = poly[poly.length - 1];
        if (Math.hypot(last[0] - first[0], last[1] - first[1]) > 1e-6 && Math.abs(first[1] - last[1]) > 1e-8) {
            eX0.push(last[0]);
            eY0.push(last[1]);
            eX1.push(first[0]);
            eY1.push(first[1]);
        }
    }
    const edgeCount = eX0.length;
    if (edgeCount === 0) {
        return sampleOutlinePolylines(polylines, count);
    }
    const spanX = Math.max(1e-5, maxX - minX);
    const spanY = Math.max(1e-5, maxY - minY);
    const gridRes = clamp(Math.ceil(Math.sqrt(count * 3.8)), 44, 128);
    const step = Math.max(spanX, spanY) / gridRes;
    const rows = Math.max(8, Math.ceil(spanY / step));
    const rawX = [];
    const rawY = [];
    const hits = [];
    for (let r = 0; r < rows; r++) {
        const y = minY + (r + 0.5) * (spanY / rows);
        hits.length = 0;
        for (let e = 0; e < edgeCount; e++) {
            const y0 = eY0[e];
            const y1 = eY1[e];
            if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
                const x0 = eX0[e];
                const ix = x0 + ((y - y0) / (y1 - y0)) * (eX1[e] - x0);
                hits.push(ix);
            }
        }
        if (hits.length < 2)
            continue;
        hits.sort((a, b) => a - b);
        for (let h = 0; h + 1 < hits.length; h += 2) {
            const xStart = hits[h];
            const xEnd = hits[h + 1];
            if (xEnd - xStart <= 1e-6)
                continue;
            let x = minX + Math.ceil((xStart - minX) / step - 0.5) * step + step * 0.5;
            if (x < xStart)
                x += step;
            if (x > xEnd) {
                rawX.push((xStart + xEnd) * 0.5);
                rawY.push(y);
            }
            else {
                while (x <= xEnd) {
                    rawX.push(x);
                    rawY.push(y);
                    x += step;
                }
            }
        }
    }
    const total = rawX.length;
    if (total === 0) {
        return sampleOutlinePolylines(polylines, count);
    }
    const rng = createRng(seed ?? DEFAULT_SHAPE_SEED);
    const take = Math.min(count, total);
    for (let i = 0; i < take; i++) {
        const j = i + Math.floor(rng() * (total - i));
        const tx = rawX[i];
        const ty = rawY[i];
        rawX[i] = rawX[j];
        rawY[i] = rawY[j];
        rawX[j] = tx;
        rawY[j] = ty;
    }
    const out = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        const src = i < total ? i : i % total;
        const jitter = i >= total ? step * 0.65 : step * 0.35;
        out[i * 3] = rawX[src] + (rng() - 0.5) * jitter;
        out[i * 3 + 1] = rawY[src] + (rng() - 0.5) * jitter;
        out[i * 3 + 2] = 0;
    }
    return out;
}
/**
 * Samples `count` normalized `[x, y, z=0]` points (packed stride 3 `Float32Array`)
 * from any SVG `<path d="...">` string in `'outline'` (arc-length uniform) or
 * `'fill'` (scanline even-odd interior) mode.
 */
export function sampleSvgPathPoints(d, count, mode = 'outline', seed = null) {
    const safeCount = Math.max(0, Math.floor(Number.isFinite(count) ? count : 0));
    if (safeCount === 0) {
        return new Float32Array(0);
    }
    const safeMode = mode === 'fill' ? 'fill' : 'outline';
    const rawD = typeof d === 'string' ? d.trim() : '';
    const key = `svg|${rawD}|${safeCount}|${safeMode}|${seed ?? 'd'}`;
    const cached = getCached(key);
    if (cached)
        return cached;
    let polylines = rawD ? parseSvgPathToPolylines(rawD) : [];
    let norm = normalizePolylines(polylines);
    if (!norm) {
        polylines = parseSvgPathToPolylines(BUILTIN_SVG_PATHS.infinity);
        norm = normalizePolylines(polylines);
    }
    const result = norm
        ? safeMode === 'fill'
            ? sampleFillPolylines(norm.normalized, norm.minX, norm.maxX, norm.minY, norm.maxY, safeCount, seed)
            : sampleOutlinePolylines(norm.normalized, safeCount)
        : sampleUnitCircle(safeCount);
    return setCached(key, result);
}
// Precompute exact golden-ratio icosahedron vertices, 30 edges, and 20 faces once
const ICOSA = (() => {
    const phi = (1 + Math.sqrt(5)) * 0.5;
    const invLen = NORMALIZE_EXTENT / Math.hypot(1, phi);
    const a = invLen;
    const b = phi * invLen;
    const verts = [
        [0, a, b], [0, -a, b], [0, a, -b], [0, -a, -b],
        [a, b, 0], [-a, b, 0], [a, -b, 0], [-a, -b, 0],
        [b, 0, a], [-b, 0, a], [b, 0, -a], [-b, 0, -a],
    ];
    const edgeLenSq = (2 * a) * (2 * a);
    const edges = [];
    const adj = Array.from({ length: 12 }, () => new Array(12).fill(false));
    for (let i = 0; i < 12; i++) {
        for (let j = i + 1; j < 12; j++) {
            const dx = verts[i][0] - verts[j][0];
            const dy = verts[i][1] - verts[j][1];
            const dz = verts[i][2] - verts[j][2];
            const d2 = dx * dx + dy * dy + dz * dz;
            if (Math.abs(d2 - edgeLenSq) < edgeLenSq * 0.15) {
                edges.push([i, j]);
                adj[i][j] = true;
                adj[j][i] = true;
            }
        }
    }
    const faces = [];
    for (let i = 0; i < 12; i++) {
        for (let j = i + 1; j < 12; j++) {
            if (!adj[i][j])
                continue;
            for (let k = j + 1; k < 12; k++) {
                if (adj[i][k] && adj[j][k]) {
                    faces.push([i, j, k]);
                }
            }
        }
    }
    return { verts, edges, faces };
})();
function samplePolyhedron(verts, edges, faces, count, edgeRatio, seed) {
    const out = new Float32Array(count * 3);
    const rng = createRng(seed ?? DEFAULT_SHAPE_SEED);
    const edgeCount = Math.round(count * edgeRatio);
    const numEdges = edges.length;
    const numFaces = faces.length;
    for (let i = 0; i < count; i++) {
        if (i < edgeCount || numFaces === 0) {
            const eIdx = i % numEdges;
            const edge = edges[eIdx];
            const va = verts[edge[0]];
            const vb = verts[edge[1]];
            const t = (Math.floor(i / numEdges) + 0.5) / Math.max(1, Math.ceil(edgeCount / numEdges));
            const u = clamp(t + (rng() - 0.5) * 0.04, 0, 1);
            out[i * 3] = va[0] + (vb[0] - va[0]) * u;
            out[i * 3 + 1] = va[1] + (vb[1] - va[1]) * u;
            out[i * 3 + 2] = va[2] + (vb[2] - va[2]) * u;
        }
        else {
            const f = faces[(i - edgeCount) % numFaces];
            const va = verts[f[0]];
            const vb = verts[f[1]];
            const vc = verts[f[2]];
            let r1 = rng();
            let r2 = rng();
            if (r1 + r2 > 1) {
                r1 = 1 - r1;
                r2 = 1 - r2;
            }
            const r0 = 1 - r1 - r2;
            out[i * 3] = va[0] * r0 + vb[0] * r1 + vc[0] * r2;
            out[i * 3 + 1] = va[1] * r0 + vb[1] * r1 + vc[1] * r2;
            out[i * 3 + 2] = va[2] * r0 + vb[2] * r1 + vc[2] * r2;
        }
    }
    return out;
}
function sampleTorusKnot(count, mode, seed) {
    const out = new Float32Array(count * 3);
    const rng = createRng(seed ?? DEFAULT_SHAPE_SEED);
    const p = 2;
    const q = 3;
    const scale = 0.255;
    const evalKnot = (u) => {
        const r = Math.cos(q * u) + 2.05;
        return [r * Math.cos(p * u), Math.sin(q * u) * 1.45, r * Math.sin(p * u)];
    };
    for (let i = 0; i < count; i++) {
        const u = ((i + rng() * 0.6) / count) * TAU;
        const [cx, cy, cz] = evalKnot(u);
        const [nx, ny, nz] = evalKnot(u + 0.008);
        // Tangent
        let tx = nx - cx;
        let ty = ny - cy;
        let tz = nz - cz;
        const tLen = Math.hypot(tx, ty, tz) || 1;
        tx /= tLen;
        ty /= tLen;
        tz /= tLen;
        // Arbitrary perpendicular normal via cross with (0, 1, 0)
        let bx = -tz;
        let by = 0;
        let bz = tx;
        const bLen = Math.hypot(bx, by, bz);
        if (bLen < 1e-4) {
            bx = 1;
            by = 0;
            bz = 0;
        }
        else {
            bx /= bLen;
            bz /= bLen;
        }
        const ux = ty * bz - tz * by;
        const uy = tz * bx - tx * bz;
        const uz = tx * by - ty * bx;
        const phi = (i * GOLDEN_ANGLE) % TAU;
        const tubeR = mode === 'fill' ? 0.42 * Math.sqrt(rng()) : 0.36;
        const cP = Math.cos(phi) * tubeR;
        const sP = Math.sin(phi) * tubeR;
        out[i * 3] = (cx + bx * cP + ux * sP) * scale;
        out[i * 3 + 1] = (cy + by * cP + uy * sP) * scale;
        out[i * 3 + 2] = (cz + bz * cP + uz * sP) * scale;
    }
    return out;
}
function sampleMobius(count, mode, seed) {
    const out = new Float32Array(count * 3);
    const rng = createRng(seed ?? DEFAULT_SHAPE_SEED);
    const R = 0.62;
    const halfW = 0.3;
    for (let i = 0; i < count; i++) {
        const u = (i / Math.max(1, count)) * TAU * 2;
        let v;
        if (mode === 'outline') {
            const band = i % 10;
            if (band < 7) {
                // Crisp continuous Mobius edge
                v = halfW * (i % 2 === 0 ? 1 : -1) * (0.94 + (rng() - 0.5) * 0.08);
            }
            else {
                // Subtle transverse ribbon ribs showing the 180-degree twist
                v = (rng() * 2 - 1) * halfW;
            }
        }
        else {
            v = (rng() * 2 - 1) * halfW;
        }
        const halfU = u * 0.5;
        const r = R + v * Math.cos(halfU);
        out[i * 3] = r * Math.cos(u) * 0.92;
        out[i * 3 + 1] = v * Math.sin(halfU) * 1.15;
        out[i * 3 + 2] = r * Math.sin(u) * 0.92;
    }
    return out;
}
function sampleOctahedron(count, mode, seed) {
    const s = 0.86;
    const verts = [
        [0, -s, 0], // 0 top
        [0, s, 0], // 1 bottom
        [s, 0, 0], // 2 +x
        [-s, 0, 0], // 3 -x
        [0, 0, s], // 4 +z
        [0, 0, -s], // 5 -z
    ];
    const edges = [
        [0, 2], [0, 3], [0, 4], [0, 5],
        [1, 2], [1, 3], [1, 4], [1, 5],
        [2, 4], [4, 3], [3, 5], [5, 2],
    ];
    const faces = [
        [0, 2, 4], [0, 4, 3], [0, 3, 5], [0, 5, 2],
        [1, 2, 4], [1, 4, 3], [1, 3, 5], [1, 5, 2],
    ];
    return samplePolyhedron(verts, edges, faces, count, mode === 'outline' ? 0.84 : 0.42, seed);
}
function samplePyramid(count, mode, seed) {
    const b = 0.72;
    const baseY = 0.64;
    const apexY = -0.78;
    const verts = [
        [0, apexY, 0], // 0 apex
        [-b, baseY, -b], // 1
        [b, baseY, -b], // 2
        [b, baseY, b], // 3
        [-b, baseY, b], // 4
    ];
    const edges = [
        [0, 1], [0, 2], [0, 3], [0, 4],
        [1, 2], [2, 3], [3, 4], [4, 1],
    ];
    const faces = [
        [0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1],
        [1, 2, 3], [1, 3, 4],
    ];
    return samplePolyhedron(verts, edges, faces, count, mode === 'outline' ? 0.82 : 0.4, seed);
}
function sampleAstrolabe(count, mode, seed) {
    const out = new Float32Array(count * 3);
    const rng = createRng(seed ?? DEFAULT_SHAPE_SEED);
    const jitter = mode === 'fill' ? 0.032 : 0.01;
    const tilt = 0.41; // ~23.5 deg ecliptic tilt
    const cT = Math.cos(tilt);
    const sT = Math.sin(tilt);
    const c45 = Math.SQRT1_2;
    for (let i = 0; i < count; i++) {
        const frac = i / Math.max(1, count);
        const u = ((i * GOLDEN_ANGLE) % TAU) + (rng() - 0.5) * 0.04;
        const jx = (rng() - 0.5) * jitter;
        const jy = (rng() - 0.5) * jitter;
        const jz = (rng() - 0.5) * jitter;
        let x = 0;
        let y = 0;
        let z = 0;
        if (frac < 0.3) {
            // Outer equatorial XY ring
            const r = 0.86;
            x = Math.cos(u) * r;
            y = Math.sin(u) * r;
            z = 0;
        }
        else if (frac < 0.56) {
            // Orthogonal YZ meridian ring
            const r = 0.76;
            x = 0;
            y = Math.cos(u) * r;
            z = Math.sin(u) * r;
        }
        else if (frac < 0.8) {
            // Tilted XZ ecliptic ring
            const r = 0.66;
            const rx = Math.cos(u) * r;
            const rz = Math.sin(u) * r;
            x = rx;
            y = -rz * sT;
            z = rz * cT;
        }
        else if (frac < 0.94) {
            // Inner 45-degree celestial meridian
            const r = 0.44;
            const rx = Math.cos(u) * r;
            const ry = Math.sin(u) * r;
            x = rx * c45;
            y = ry;
            z = rx * c45;
        }
        else {
            // Central astrolabe sphere jewel
            const phi = Math.acos(1 - 2 * rng());
            const th = rng() * TAU;
            const r = 0.14 * (mode === 'fill' ? Math.cbrt(rng()) : 1);
            x = r * Math.sin(phi) * Math.cos(th);
            y = r * Math.cos(phi);
            z = r * Math.sin(phi) * Math.sin(th);
        }
        out[i * 3] = x + jx;
        out[i * 3 + 1] = y + jy;
        out[i * 3 + 2] = z + jz;
    }
    return out;
}
function sampleHyperboloid(count, mode, seed) {
    const out = new Float32Array(count * 3);
    const rng = createRng(seed ?? DEFAULT_SHAPE_SEED);
    const R = 0.76;
    const halfH = 0.82;
    const twist = 2.08; // ~119 deg ruling twist for elegant hourglass waist
    const numStruts = 16;
    for (let i = 0; i < count; i++) {
        const frac = i / Math.max(1, count);
        let x;
        let y;
        let z;
        if (frac < 0.16) {
            // Top & bottom architectural collar rings
            const isTop = i % 2 === 0;
            const ang = (i / Math.max(1, count * 0.16)) * TAU;
            x = Math.cos(ang) * R;
            y = isTop ? -halfH : halfH;
            z = Math.sin(ang) * R;
        }
        else if (mode === 'outline') {
            // Doubly-ruled straight lattice struts leaning left & right
            const family = i % 2 === 0 ? 1 : -1;
            const strut = Math.floor(i / 2) % numStruts;
            const ang0 = (strut / numStruts) * TAU;
            const ang1 = ang0 + family * twist;
            const t = rng();
            const x0 = Math.cos(ang0) * R;
            const z0 = Math.sin(ang0) * R;
            const x1 = Math.cos(ang1) * R;
            const z1 = Math.sin(ang1) * R;
            x = x0 + (x1 - x0) * t;
            y = -halfH + 2 * halfH * t;
            z = z0 + (z1 - z0) * t;
        }
        else {
            // Smooth filled hyperboloid of one sheet
            const ang0 = rng() * TAU;
            const family = i % 2 === 0 ? 1 : -1;
            const ang1 = ang0 + family * twist;
            const t = rng();
            const x0 = Math.cos(ang0) * R;
            const z0 = Math.sin(ang0) * R;
            const x1 = Math.cos(ang1) * R;
            const z1 = Math.sin(ang1) * R;
            x = x0 + (x1 - x0) * t;
            y = -halfH + 2 * halfH * t;
            z = z0 + (z1 - z0) * t;
        }
        out[i * 3] = x;
        out[i * 3 + 1] = y;
        out[i * 3 + 2] = z;
    }
    return out;
}
function sampleFibonacciShell(count, mode, seed) {
    const out = new Float32Array(count * 3);
    const rng = createRng(seed ?? DEFAULT_SHAPE_SEED);
    const maxTheta = Math.PI * 4.4;
    const b = 0.185;
    const rawX = new Float32Array(count);
    const rawY = new Float32Array(count);
    const rawZ = new Float32Array(count);
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (let i = 0; i < count; i++) {
        // Bias slightly toward outer chambers where surface area grows exponentially
        const u = Math.pow((i + 0.5) / count, 0.72);
        const theta = u * maxTheta;
        const r = 0.08 * Math.exp(b * theta);
        const tubeR = 0.38 * r * (mode === 'fill' ? Math.sqrt(0.2 + 0.8 * rng()) : 1);
        const phi = mode === 'outline' ? (i * GOLDEN_ANGLE) % TAU : rng() * TAU;
        const rad = r + tubeR * Math.cos(phi);
        const x = rad * Math.cos(theta);
        const y = rad * Math.sin(theta);
        const z = tubeR * Math.sin(phi) + (u - 0.5) * 0.42;
        rawX[i] = x;
        rawY[i] = y;
        rawZ[i] = z;
        if (x < minX)
            minX = x;
        if (x > maxX)
            maxX = x;
        if (y < minY)
            minY = y;
        if (y > maxY)
            maxY = y;
        if (z < minZ)
            minZ = z;
        if (z > maxZ)
            maxZ = z;
    }
    const midX = (minX + maxX) * 0.5;
    const midY = (minY + maxY) * 0.5;
    const midZ = (minZ + maxZ) * 0.5;
    const maxSpan = Math.max(maxX - minX, maxY - minY, maxZ - minZ, 1e-6);
    const scale = (NORMALIZE_EXTENT * 2) / maxSpan;
    for (let i = 0; i < count; i++) {
        out[i * 3] = (rawX[i] - midX) * scale;
        out[i * 3 + 1] = (rawY[i] - midY) * scale;
        out[i * 3 + 2] = (rawZ[i] - midZ) * scale;
    }
    return out;
}
// ── Built-in 3D Primitives for Morph Sequences ──────────────────────────────
function samplePrimitiveSphere(count) {
    const out = new Float32Array(count * 3);
    const R = NORMALIZE_EXTENT;
    for (let i = 0; i < count; i++) {
        const y = 1 - ((i + 0.5) / count) * 2;
        const rad = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = i * GOLDEN_ANGLE;
        out[i * 3] = Math.cos(theta) * rad * R;
        out[i * 3 + 1] = y * R;
        out[i * 3 + 2] = Math.sin(theta) * rad * R;
    }
    return out;
}
function samplePrimitiveCube(count, mode, seed) {
    const s = 0.66;
    const verts = [
        [-s, -s, -s], [s, -s, -s], [s, s, -s], [-s, s, -s],
        [-s, -s, s], [s, -s, s], [s, s, s], [-s, s, s],
    ];
    const edges = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7],
    ];
    const faces = [
        [0, 1, 2], [0, 2, 3], [4, 5, 6], [4, 6, 7],
        [0, 1, 5], [0, 5, 4], [2, 3, 7], [2, 7, 6],
        [1, 2, 6], [1, 6, 5], [0, 3, 7], [0, 7, 4],
    ];
    return samplePolyhedron(verts, edges, faces, count, mode === 'outline' ? 0.92 : 0.45, seed);
}
function samplePrimitiveHelix(count) {
    const out = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        const strand = i % 2 === 0 ? 0 : Math.PI;
        const u = i / Math.max(1, count - 1);
        const ang = u * TAU * 3 + strand;
        out[i * 3] = Math.cos(ang) * 0.55;
        out[i * 3 + 1] = (u * 2 - 1) * 0.84;
        out[i * 3 + 2] = Math.sin(ang) * 0.55;
    }
    return out;
}
function samplePrimitiveGalaxy(count, seed) {
    const out = new Float32Array(count * 3);
    const rng = createRng(seed ?? DEFAULT_SHAPE_SEED);
    for (let i = 0; i < count; i++) {
        const arm = (i % 3) * (TAU / 3);
        const dist = Math.pow(rng(), 0.72) * 0.88;
        const ang = arm + dist * 4.5 + (rng() - 0.5) * 0.48;
        out[i * 3] = Math.cos(ang) * dist;
        out[i * 3 + 1] = (rng() - 0.5) * 0.16 * (1.2 - dist * 0.4);
        out[i * 3 + 2] = Math.sin(ang) * dist;
    }
    return out;
}
/**
 * Samples `count` packed `[x, y, z]` coordinates (stride 3 `Float32Array`)
 * for any of the 16 built-in 2D vector silhouettes and 3D parametric sculptures.
 */
export function sampleShapeTargetPoints(target, count, mode = 'outline', seed = null) {
    const safeCount = Math.max(0, Math.floor(Number.isFinite(count) ? count : 0));
    if (safeCount === 0) {
        return new Float32Array(0);
    }
    const safeMode = mode === 'fill' ? 'fill' : 'outline';
    const safeTarget = BUILTIN_TARGET_SET.has(target)
        ? target
        : 'torus-knot';
    const svgPath = BUILTIN_SVG_PATHS[safeTarget];
    if (svgPath) {
        return sampleSvgPathPoints(svgPath, safeCount, safeMode, seed);
    }
    const key = `shape3d|${safeTarget}|${safeCount}|${safeMode}|${seed ?? 'd'}`;
    const cached = getCached(key);
    if (cached)
        return cached;
    let result;
    switch (safeTarget) {
        case 'torus-knot':
            result = sampleTorusKnot(safeCount, safeMode, seed);
            break;
        case 'mobius':
            result = sampleMobius(safeCount, safeMode, seed);
            break;
        case 'icosahedron':
            result = samplePolyhedron(ICOSA.verts, ICOSA.edges, ICOSA.faces, safeCount, safeMode === 'outline' ? 1 : 0.58, seed);
            break;
        case 'octahedron':
            result = sampleOctahedron(safeCount, safeMode, seed);
            break;
        case 'pyramid':
            result = samplePyramid(safeCount, safeMode, seed);
            break;
        case 'astrolabe':
            result = sampleAstrolabe(safeCount, safeMode, seed);
            break;
        case 'hyperboloid':
            result = sampleHyperboloid(safeCount, safeMode, seed);
            break;
        case 'fibonacci-shell':
            result = sampleFibonacciShell(safeCount, safeMode, seed);
            break;
        default:
            result = sampleTorusKnot(safeCount, safeMode, seed);
            break;
    }
    return setCached(key, result);
}
// ── 3D Extruded Text Sampler ────────────────────────────────────────────────
function normalizeIsotropicText(pts2d, sampleAspect, maxHalfW, maxHalfH) {
    const n = pts2d.length >> 1;
    const xs = new Float32Array(n);
    const ys = new Float32Array(n);
    if (n === 0)
        return { xs, ys };
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < n; i++) {
        const ix = (pts2d[i * 2] ?? 0) * sampleAspect;
        const iy = pts2d[i * 2 + 1] ?? 0;
        xs[i] = ix;
        ys[i] = iy;
        if (ix < minX)
            minX = ix;
        if (ix > maxX)
            maxX = ix;
        if (iy < minY)
            minY = iy;
        if (iy > maxY)
            maxY = iy;
    }
    const bw = Math.max(1e-5, maxX - minX);
    const bh = Math.max(1e-5, maxY - minY);
    const midX = (minX + maxX) * 0.5;
    const midY = (minY + maxY) * 0.5;
    const scale = Math.min((maxHalfW * 2) / bw, (maxHalfH * 2) / bh);
    for (let i = 0; i < n; i++) {
        xs[i] = (xs[i] - midX) * scale;
        ys[i] = (ys[i] - midY) * scale;
    }
    return { xs, ys };
}
/**
 * Samples `count` volumetric 3D extruded text particles (packed stride 3 `[x, y, z]`)
 * splitting across front face (~45%, `z = +depth * 0.5`), side bevel extrusion walls
 * (~30%, `z ∈ [-depth * 0.5, +depth * 0.5]`), and back face (~25%, `z = -depth * 0.5`).
 */
export function sampleText3DPoints(text, count, options = {}) {
    const safeCount = Math.max(0, Math.floor(Number.isFinite(count) ? count : 0));
    if (safeCount === 0) {
        return new Float32Array(0);
    }
    const word = typeof text === 'string' && text.trim() ? text.trim() : 'PRO';
    const font = options.font?.trim() || 'Space Grotesk, Inter, system-ui, sans-serif';
    const weight = options.weight?.trim() || '800';
    const mode = options.mode === 'outline' ? 'outline' : 'fill';
    const depth = clamp(typeof options.depth === 'number' && Number.isFinite(options.depth)
        ? options.depth
        : 0.35, 0.05, 1.5);
    const aspect = clamp(typeof options.aspect === 'number' && Number.isFinite(options.aspect) && options.aspect > 0
        ? options.aspect
        : 1.6, 0.75, 2.4);
    const seed = options.seed ?? null;
    const key = `text3d|${word}|${font}|${weight}|${mode}|${depth.toFixed(2)}|${aspect.toFixed(2)}|${safeCount}|${seed ?? 'd'}`;
    const cached = getCached(key);
    if (cached)
        return cached;
    const frontCount = Math.max(1, Math.round(safeCount * 0.45));
    const sideCount = Math.max(0, Math.min(safeCount - frontCount, Math.round(safeCount * 0.3)));
    const backCount = Math.max(0, safeCount - frontCount - sideCount);
    const sampleAspect = 1.8;
    const maxHalfW = clamp(aspect * 0.58, 0.82, 1.12);
    const maxHalfH = 0.78;
    const halfZ = depth * 0.5;
    const frontRaw = sampleTextPoints(word, frontCount, {
        font,
        weight,
        mode,
        aspect: sampleAspect,
        seed: seed ?? DEFAULT_SHAPE_SEED,
    });
    const frontNorm = normalizeIsotropicText(frontRaw, sampleAspect, maxHalfW, maxHalfH);
    const sideRaw = sideCount > 0
        ? sampleTextPoints(word, sideCount, {
            font,
            weight,
            mode: 'outline',
            aspect: sampleAspect,
            seed: (seed ?? DEFAULT_SHAPE_SEED) + 17,
        })
        : new Float32Array(0);
    const sideNorm = normalizeIsotropicText(sideRaw, sampleAspect, maxHalfW, maxHalfH);
    const backRaw = backCount > 0
        ? sampleTextPoints(word, backCount, {
            font,
            weight,
            mode,
            aspect: sampleAspect,
            seed: (seed ?? DEFAULT_SHAPE_SEED) + 31,
        })
        : new Float32Array(0);
    const backNorm = normalizeIsotropicText(backRaw, sampleAspect, maxHalfW, maxHalfH);
    const out = new Float32Array(safeCount * 3);
    const rng = createRng((seed ?? DEFAULT_SHAPE_SEED) + 73);
    let cursor = 0;
    // Front face (~45%, z = +depth * 0.5)
    for (let i = 0; i < frontCount && cursor < safeCount; i++, cursor++) {
        out[cursor * 3] = frontNorm.xs[i] ?? 0;
        out[cursor * 3 + 1] = frontNorm.ys[i] ?? 0;
        out[cursor * 3 + 2] = halfZ;
    }
    // Side bevel extrusion walls (~30%, z in [-depth * 0.5, +depth * 0.5])
    for (let i = 0; i < sideCount && cursor < safeCount; i++, cursor++) {
        const zStrat = ((i + rng()) / Math.max(1, sideCount)) * 2 - 1;
        out[cursor * 3] = sideNorm.xs[i] ?? 0;
        out[cursor * 3 + 1] = sideNorm.ys[i] ?? 0;
        out[cursor * 3 + 2] = zStrat * halfZ;
    }
    // Back face (~25%, z = -depth * 0.5)
    for (let i = 0; i < backCount && cursor < safeCount; i++, cursor++) {
        out[cursor * 3] = backNorm.xs[i] ?? 0;
        out[cursor * 3 + 1] = backNorm.ys[i] ?? 0;
        out[cursor * 3 + 2] = -halfZ;
    }
    return setCached(key, out);
}
// ── Universal Morph Target Resolver ─────────────────────────────────────────
/**
 * Resolves any morph target spec string into `count` packed `[x, y, z]` coordinates:
 * - `'text:HELLO'` -> 2D text cloud (`z = 0`)
 * - `'text3d:PRO'` -> 3D extruded block letters
 * - `'svg:M ...'` -> custom SVG path
 * - Any `BuiltinShapeTarget` (`'torus-knot'`, `'lotus'`, `'icosahedron'`, etc.)
 * - Built-in 3D primitives (`'sphere'`, `'cube'`, `'helix'`, `'galaxy'`)
 */
export function sampleMorphTarget(spec, count, options = {}) {
    const safeCount = Math.max(0, Math.floor(Number.isFinite(count) ? count : 0));
    if (safeCount === 0) {
        return new Float32Array(0);
    }
    const raw = typeof spec === 'string' ? spec.trim() : '';
    const lower = raw.toLowerCase();
    const shapeMode = options.shapeMode === 'fill' ? 'fill' : 'outline';
    const seed = options.seed ?? null;
    if (lower.startsWith('text3d:')) {
        const body = raw.slice(7).trim() || 'PRO';
        return sampleText3DPoints(body, safeCount, {
            font: options.font,
            weight: options.weight,
            mode: options.textMode,
            depth: options.textDepth,
            seed,
        });
    }
    if (lower.startsWith('text:')) {
        const body = raw.slice(5).trim() || 'PRO';
        const textMode = options.textMode === 'outline' ? 'outline' : 'fill';
        const font = options.font?.trim() || 'Space Grotesk, Inter, system-ui, sans-serif';
        const weight = options.weight?.trim() || '800';
        const key = `morph-text|${body}|${font}|${weight}|${textMode}|${safeCount}|${seed ?? 'd'}`;
        const cached = getCached(key);
        if (cached)
            return cached;
        const sampleAspect = 1.8;
        const pts2d = sampleTextPoints(body, safeCount, {
            font,
            weight,
            mode: textMode,
            aspect: sampleAspect,
            seed: seed ?? DEFAULT_SHAPE_SEED,
        });
        const norm = normalizeIsotropicText(pts2d, sampleAspect, 0.96, 0.76);
        const out = new Float32Array(safeCount * 3);
        for (let i = 0; i < safeCount; i++) {
            out[i * 3] = norm.xs[i] ?? 0;
            out[i * 3 + 1] = norm.ys[i] ?? 0;
            out[i * 3 + 2] = 0;
        }
        return setCached(key, out);
    }
    if (lower.startsWith('svg:')) {
        const d = raw.slice(4).trim();
        return sampleSvgPathPoints(d, safeCount, shapeMode, seed);
    }
    if (BUILTIN_TARGET_SET.has(lower)) {
        return sampleShapeTargetPoints(lower, safeCount, shapeMode, seed);
    }
    if (lower === 'sphere' || lower === 'cube' || lower === 'helix' || lower === 'galaxy') {
        const key = `prim|${lower}|${safeCount}|${shapeMode}|${seed ?? 'd'}`;
        const cached = getCached(key);
        if (cached)
            return cached;
        let res;
        if (lower === 'sphere')
            res = samplePrimitiveSphere(safeCount);
        else if (lower === 'cube')
            res = samplePrimitiveCube(safeCount, shapeMode, seed);
        else if (lower === 'helix')
            res = samplePrimitiveHelix(safeCount);
        else
            res = samplePrimitiveGalaxy(safeCount, seed);
        return setCached(key, res);
    }
    // Graceful fallback to torus-knot
    return sampleShapeTargetPoints('torus-knot', safeCount, shapeMode, seed);
}
