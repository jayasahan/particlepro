import { createRng } from './prng';
const DEFAULT_FONT = 'Space Grotesk, Inter, system-ui, sans-serif';
const DEFAULT_WEIGHT = '800';
const MAX_CACHE_ENTRIES = 32;
const sampleCache = new Map();
let sharedCanvas = null;
let sharedCtx = null;
/**
 * Compact 5x7 bitmap glyph table encoded as 7 base-32 characters (5 bits/row).
 * Used automatically in SSR / Node / JSDOM / mocked-canvas environments.
 */
const GLYPH_5X7 = {
    A: 'ehhvhhh',
    B: 'uhhuhhu',
    C: 'ehggghe',
    D: 'uhhhhhu',
    E: 'vgguggv',
    F: 'vgguggg',
    G: 'ehggnhe',
    H: 'hhhvhhh',
    I: 'e44444e',
    J: '72222ic',
    K: 'hikokih',
    L: 'ggggggv',
    M: 'hrllhhh',
    N: 'hhpljhh',
    O: 'ehhhhhe',
    P: 'uhhuhgg',
    Q: 'ehhhlid',
    R: 'uhhukih',
    S: 'fgge11u',
    T: 'v444444',
    U: 'hhhhhhe',
    V: 'hhhhha4',
    W: 'hhhllrh',
    X: 'hha4ahh',
    Y: 'hha4444',
    Z: 'v1248gv',
    '0': 'ehjlphe',
    '1': '4c4444e',
    '2': 'eh1248v',
    '3': 'u11e11u',
    '4': '26ahv22',
    '5': 'vgu11he',
    '6': 'egguhhe',
    '7': 'v124888',
    '8': 'ehhehhe',
    '9': 'ehhf11e',
    '!': '4444404',
    '?': 'eh12404',
    '.': '00000cc',
    '-': '000e000',
    '+': '044v440',
    '/': '01248g0',
    '&': 'cicaiid',
    '*': '0a4v4a0',
    '#': '0avava0',
    '@': 'ehnlnge',
    ':': '0cc0cc0',
    ' ': '0000000',
};
// Crisp geometric hollow diamond for unknown / non-Latin Unicode characters in fallback mode
const UNKNOWN_GLYPH = '4ahhha4';
function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
}
function getSharedContext(cw, ch) {
    if (typeof document === 'undefined') {
        return null;
    }
    try {
        if (!sharedCanvas) {
            sharedCanvas = document.createElement('canvas');
        }
        if (sharedCanvas.width !== cw) {
            sharedCanvas.width = cw;
        }
        if (sharedCanvas.height !== ch) {
            sharedCanvas.height = ch;
        }
        if (!sharedCtx) {
            sharedCtx = sharedCanvas.getContext('2d', { willReadFrequently: true });
        }
        return sharedCtx;
    }
    catch {
        return null;
    }
}
function packSamples(rawX, rawY, count, seed, jitterX, jitterY) {
    const out = new Float32Array(count * 2);
    const total = rawX.length;
    if (count <= 0 || total === 0) {
        return out;
    }
    const rng = createRng(seed ?? 1337);
    const take = Math.min(count, total);
    // Partial Fisher-Yates shuffle for deterministic uniform sampling without replacement
    for (let i = 0; i < take; i++) {
        const j = i + Math.floor(rng() * (total - i));
        const tx = rawX[i];
        const ty = rawY[i];
        rawX[i] = rawX[j];
        rawY[i] = rawY[j];
        rawX[j] = tx;
        rawY[j] = ty;
    }
    for (let i = 0; i < count; i++) {
        const src = i < total ? i : i % total;
        const extraJitter = i >= total ? 1.5 : 0.45;
        out[i * 2] = rawX[src] + (rng() - 0.5) * jitterX * extraJitter;
        out[i * 2 + 1] = rawY[src] + (rng() - 0.5) * jitterY * extraJitter;
    }
    return out;
}
function sampleFromBrowserCanvas(lines, count, font, weight, mode, aspect, seed) {
    const clampedAspect = clamp(aspect, 0.6, 3.2);
    const ch = 280;
    const cw = Math.max(180, Math.min(960, Math.round(ch * clampedAspect)));
    const ctx = getSharedContext(cw, ch);
    if (!ctx || typeof ctx.getImageData !== 'function') {
        return null;
    }
    try {
        ctx.clearRect(0, 0, cw, ch);
        const refSize = 100;
        ctx.font = `${weight} ${refSize}px ${font}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        let maxLineW = 0;
        for (let i = 0; i < lines.length; i++) {
            const m = ctx.measureText(lines[i]);
            if (m && Number.isFinite(m.width) && m.width > maxLineW) {
                maxLineW = m.width;
            }
        }
        if (maxLineW <= 0) {
            return null;
        }
        const lineHeightRatio = 1.18;
        const totalLinesH = refSize * (lines.length * lineHeightRatio - (lineHeightRatio - 1));
        const fitW = (cw * 0.78 * refSize) / maxLineW;
        const fitH = (ch * 0.72 * refSize) / Math.max(1, totalLinesH);
        const fontSize = clamp(Math.min(fitW, fitH), 12, ch * 0.82);
        ctx.font = `${weight} ${fontSize}px ${font}`;
        ctx.fillStyle = '#ffffff';
        const lineStep = fontSize * lineHeightRatio;
        const startY = ch * 0.5 - ((lines.length - 1) * lineStep) * 0.5;
        for (let i = 0; i < lines.length; i++) {
            ctx.fillText(lines[i], cw * 0.5, startY + i * lineStep);
        }
        const img = ctx.getImageData(0, 0, cw, ch);
        const data = img?.data;
        if (!data || data.length < cw * ch * 4) {
            return null;
        }
        // Aspect correction when container aspect lies outside [0.6, 3.2]
        const scaleX = aspect > clampedAspect ? clampedAspect / aspect : 1;
        const scaleY = aspect < clampedAspect ? aspect / clampedAspect : 1;
        const rawX = [];
        const rawY = [];
        if (mode === 'outline') {
            // Edge pixel detection: alpha > 128 with at least one transparent 4-neighbor
            for (let y = 0; y < ch; y++) {
                const rowOff = y * cw;
                for (let x = 0; x < cw; x++) {
                    const idx = (rowOff + x) * 4 + 3;
                    if (data[idx] <= 128)
                        continue;
                    const isEdge = x === 0 ||
                        x === cw - 1 ||
                        y === 0 ||
                        y === ch - 1 ||
                        data[idx - 4] <= 128 ||
                        data[idx + 4] <= 128 ||
                        data[idx - cw * 4] <= 128 ||
                        data[idx + cw * 4] <= 128;
                    if (isEdge) {
                        rawX.push((((x + 0.5) / cw) * 2 - 1) * scaleX);
                        rawY.push((((y + 0.5) / ch) * 2 - 1) * scaleY);
                    }
                }
            }
            if (rawX.length === 0) {
                return null;
            }
            return packSamples(rawX, rawY, count, seed, (1.5 / cw) * scaleX, (1.5 / ch) * scaleY);
        }
        // Fill mode: adaptive grid step (step 2 first for speed, fallback to step 1 if sparse)
        let step = count > 800 || cw * ch <= 70000 ? 1 : 2;
        const scanFill = (s) => {
            rawX.length = 0;
            rawY.length = 0;
            for (let y = 0; y < ch; y += s) {
                const rowOff = y * cw;
                for (let x = 0; x < cw; x += s) {
                    if (data[(rowOff + x) * 4 + 3] > 128) {
                        rawX.push((((x + 0.5) / cw) * 2 - 1) * scaleX);
                        rawY.push((((y + 0.5) / ch) * 2 - 1) * scaleY);
                    }
                }
            }
        };
        scanFill(step);
        if (rawX.length < count && step > 1) {
            step = 1;
            scanFill(1);
        }
        if (rawX.length === 0) {
            return null;
        }
        return packSamples(rawX, rawY, count, seed, ((step * 2) / cw) * scaleX, ((step * 2) / ch) * scaleY);
    }
    catch {
        return null;
    }
}
function sampleFromBitmapFallback(lines, count, mode, aspect, seed) {
    const charW = 5;
    const charH = 7;
    const charGap = 1.4;
    const lineGap = 2.6;
    let maxCols = 1;
    for (let i = 0; i < lines.length; i++) {
        if (lines[i].length > maxCols) {
            maxCols = lines[i].length;
        }
    }
    const blockW = Math.max(1, maxCols * charW + Math.max(0, maxCols - 1) * charGap);
    const blockH = Math.max(1, lines.length * charH + Math.max(0, lines.length - 1) * lineGap);
    // Preserve exact 1:1 aspect ratio on target canvas with ratio `aspect`
    const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 2;
    const scale = Math.min((0.78 * 2 * safeAspect) / blockW, (0.72 * 2) / blockH);
    const sub = mode === 'outline' ? 3 : 3;
    const rawX = [];
    const rawY = [];
    for (let li = 0; li < lines.length; li++) {
        const line = lines[li];
        const lineW = line.length * charW + Math.max(0, line.length - 1) * charGap;
        const offsetX = -lineW * 0.5;
        const offsetY = -blockH * 0.5 + li * (charH + lineGap);
        for (let ci = 0; ci < line.length; ci++) {
            const ch = line[ci].toUpperCase();
            if (ch === ' ')
                continue;
            const bitmap = GLYPH_5X7[ch] ?? UNKNOWN_GLYPH;
            const gx0 = offsetX + ci * (charW + charGap);
            const isSet = (r, c) => {
                if (r < 0 || r >= charH || c < 0 || c >= charW)
                    return false;
                const bits = parseInt(bitmap[r], 32);
                return ((bits >> (charW - 1 - c)) & 1) === 1;
            };
            for (let r = 0; r < charH; r++) {
                for (let c = 0; c < charW; c++) {
                    if (!isSet(r, c))
                        continue;
                    if (mode === 'outline') {
                        const topEmpty = !isSet(r - 1, c);
                        const bottomEmpty = !isSet(r + 1, c);
                        const leftEmpty = !isSet(r, c - 1);
                        const rightEmpty = !isSet(r, c + 1);
                        if (!topEmpty && !bottomEmpty && !leftEmpty && !rightEmpty) {
                            continue;
                        }
                        for (let sr = 0; sr < sub; sr++) {
                            for (let sc = 0; sc < sub; sc++) {
                                const onBoundary = (sr === 0 && topEmpty) ||
                                    (sr === sub - 1 && bottomEmpty) ||
                                    (sc === 0 && leftEmpty) ||
                                    (sc === sub - 1 && rightEmpty);
                                if (!onBoundary)
                                    continue;
                                const ux = gx0 + c + (sc + 0.5) / sub;
                                const uy = offsetY + r + (sr + 0.5) / sub;
                                rawX.push((ux * scale) / safeAspect);
                                rawY.push(uy * scale);
                            }
                        }
                    }
                    else {
                        for (let sr = 0; sr < sub; sr++) {
                            for (let sc = 0; sc < sub; sc++) {
                                const ux = gx0 + c + (sc + 0.5) / sub;
                                const uy = offsetY + r + (sr + 0.5) / sub;
                                rawX.push((ux * scale) / safeAspect);
                                rawY.push(uy * scale);
                            }
                        }
                    }
                }
            }
        }
    }
    // Fallback for whitespace-only input: clean centered horizontal shimmer line
    if (rawX.length === 0) {
        const out = new Float32Array(count * 2);
        for (let i = 0; i < count; i++) {
            const u = count > 1 ? (i / (count - 1)) * 2 - 1 : 0;
            out[i * 2] = u * 0.4;
            out[i * 2 + 1] = 0;
        }
        return out;
    }
    const cellStepX = (scale / sub) / safeAspect;
    const cellStepY = scale / sub;
    return packSamples(rawX, rawY, count, seed, cellStepX * 0.7, cellStepY * 0.7);
}
/**
 * Clears the internal LRU cache of sampled text point clouds.
 * Automatically invoked when web fonts finish loading via `document.fonts.ready`.
 */
export function clearTextSampleCache() {
    sampleCache.clear();
}
/**
 * Samples `count` normalized `[-1, 1]` 2D particle coordinates forming `text`
 * (supports multi-line `\n` strings, filled interiors or razor-sharp hollow outlines,
 * and automatic 5x7 bitmap fallback for SSR / headless / JSDOM environments).
 *
 * Returns a packed `Float32Array` of `[x0, y0, x1, y1, ...]`, aspect-adjusted so
 * letterforms never stretch or squash.
 */
export function sampleTextPoints(text, count, options = {}) {
    const safeCount = Math.max(0, Math.floor(Number.isFinite(count) ? count : 0));
    if (safeCount === 0) {
        return new Float32Array(0);
    }
    const font = typeof options.font === 'string' && options.font.trim()
        ? options.font.trim()
        : DEFAULT_FONT;
    const weight = typeof options.weight === 'string' && options.weight.trim()
        ? options.weight.trim()
        : DEFAULT_WEIGHT;
    const mode = options.mode === 'outline' ? 'outline' : 'fill';
    const rawAspect = options.aspect;
    const aspect = typeof rawAspect === 'number' && Number.isFinite(rawAspect) && rawAspect > 0
        ? rawAspect
        : 2;
    const seed = options.seed ?? null;
    const normalizedText = typeof text === 'string' ? text.replace(/\r\n?/g, '\n') : '';
    const key = `${normalizedText}|${font}|${weight}|${mode}|${safeCount}|${aspect.toFixed(2)}|${seed ?? 'r'}`;
    const cached = sampleCache.get(key);
    if (cached) {
        // Refresh LRU order
        sampleCache.delete(key);
        sampleCache.set(key, cached);
        return cached;
    }
    const rawLines = normalizedText.split('\n');
    const lines = rawLines.length > 0 ? rawLines : [''];
    const result = sampleFromBrowserCanvas(lines, safeCount, font, weight, mode, aspect, seed) ??
        sampleFromBitmapFallback(lines, safeCount, mode, aspect, seed);
    if (sampleCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = sampleCache.keys().next().value;
        if (oldestKey !== undefined) {
            sampleCache.delete(oldestKey);
        }
    }
    sampleCache.set(key, result);
    return result;
}
