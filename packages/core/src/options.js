import { hasCustomPattern, isCustom3dPattern } from './patterns';
import { builtinShapeTargets, shapeModes } from './shape-sampler';
export const patterns = Object.freeze([
    // 2D Ambient & Weather
    'snow',
    'rain',
    'fireflies',
    'confetti',
    'dust',
    'bubbles',
    'petals',
    'embers',
    'aurora',
    'fog',
    'pastel-orbs',
    // 2D Dynamic & Geometric
    'wave',
    'vortex',
    'fountain',
    'constellation',
    'flowfield',
    'matrix',
    'matrix-rain',
    'ripples',
    'border-orbit',
    'fluid-ring',
    // Chinese Donghua & Xianxia
    'flying-swords',
    'spirit-arrows',
    'bagua-array',
    'hanzi-stream',
    // Perspective 3D
    'stars',
    'galaxy',
    'sphere',
    'helix',
    'tunnel',
    'torus',
    'cube',
    'dna',
    // Event & Burst Kernels
    'burst',
    'fireworks',
    'sparkle-pop',
    'shockwave',
    // Particle Typography & Text Fireworks
    'text',
    'text-fireworks',
    'text-morph',
    'text-wave',
    // 2D/3D Custom Shapes, SVG Paths & 3D Extruded Letters (v1.4.0)
    'text-3d',
    'svg-shape',
    'shape-3d',
    'shape-morph',
    // Signature Creative & Interactive Patterns (v1.4.1)
    'agent-swarm',
    'jellyfish',
    'window-rain',
    'breathing-canvas',
    'wave-3d',
    'particle-field-3d',
    'emoji-rain',
    'snake-game',
    'ink-brush',
    'spray-paint',
]);
export const designStyles = Object.freeze([
    'default',
    'modern-fluid',
    'swiss-brutalist',
    'editorial-pastel',
    'duotone',
    'liquid-glass',
    'plushy',
    'pencil-sketch',
    'ink-blueprint',
    'halftone',
    'ink-wash',
]);
export const shapes = Object.freeze([
    'circle',
    'glow',
    'ring',
    'star',
    'diamond',
    'square',
    'triangle',
    'hex',
    'streak',
    'confetti',
    'spark',
    'heart',
    'sword',
    'arrow',
    'hanzi',
    'symbol',
    'emoji',
]);
export const interactions = Object.freeze([
    'none',
    'repel',
    'attract',
    'connect',
    'vortex',
    'orbit',
    'bubble',
    'pulse',
    'scatter',
]);
export const blendModes = Object.freeze([
    'source-over',
    'lighter',
    'screen',
    'multiply',
]);
export const renderers = Object.freeze([
    'canvas2d',
    'webgl',
    'auto',
]);
export const textModes = Object.freeze([
    'fill',
    'outline',
]);
const BUILTIN_PATTERN_SET = new Set(patterns);
const DESIGN_STYLE_SET = new Set(designStyles);
const SHAPE_SET = new Set(shapes);
const INTERACTION_SET = new Set(interactions);
const BLEND_MODE_SET = new Set(blendModes);
const RENDERER_SET = new Set(renderers);
const TEXT_MODE_SET = new Set(textModes);
const BUILTIN_SHAPE_TARGET_SET = new Set(builtinShapeTargets);
const SHAPE_MODE_SET = new Set(shapeModes);
const PATTERNS_3D = new Set([
    'stars',
    'galaxy',
    'sphere',
    'helix',
    'tunnel',
    'torus',
    'cube',
    'dna',
    'text-3d',
    'shape-3d',
    'shape-morph',
    'wave-3d',
    'particle-field-3d',
]);
const DEFAULT_LINKS = Object.freeze({
    enabled: false,
    distance: 120,
    opacity: 0.25,
    width: 1,
});
export const defaults = Object.freeze({
    pattern: 'stars',
    style: 'default',
    shape: 'circle',
    count: 180,
    speed: 1,
    size: 2,
    sizeVariation: 0.25,
    opacity: 0.8,
    colors: Object.freeze(['#8b9dff', '#65ead0', '#ffffff']),
    background: '#090e20',
    blendMode: 'source-over',
    glow: 0,
    trail: 0,
    links: DEFAULT_LINKS,
    gravity: 0,
    turbulence: 0,
    spread: 1,
    rotation: 0.2,
    perspective: 600,
    interaction: 60,
    interactionMode: 'repel',
    interactionStrength: 1,
    pixelRatio: 2,
    seed: null,
    respectReducedMotion: true,
    autoPauseOffscreen: true,
    adaptiveFps: true,
    maxFps: 60,
    renderer: 'canvas2d',
    text: Object.freeze(['PARTICLEPRO']),
    textFont: 'Space Grotesk, Inter, system-ui, sans-serif',
    textWeight: '800',
    textMode: 'fill',
    textSpring: 0.12,
    textInterval: 3.6,
    shapeTarget: 'torus-knot',
    shapePath: '',
    shapeMode: 'outline',
    textDepth: 0.35,
    tiltX: 0.25,
    morphSequence: Object.freeze([
        'torus-knot',
        'icosahedron',
        'text:PRO',
    ]),
    morphProgress: null,
    emojis: Object.freeze(['✨', '🚀', '🔥', '💫', '🎉', '💜']),
    autoStart: true,
});
const VALID_OPTION_KEYS = new Set([
    'preset',
    ...Object.keys(defaults),
]);
const VALID_LINK_KEYS = new Set([
    'enabled',
    'distance',
    'opacity',
    'width',
]);
const NUMERIC_RANGES = [
    ['count', 0, 50000],
    ['speed', 0, 20],
    ['size', 0.1, 100],
    ['sizeVariation', 0, 1],
    ['opacity', 0, 1],
    ['glow', 0, 30],
    ['trail', 0, 0.95],
    ['gravity', -2, 2],
    ['turbulence', 0, 3],
    ['spread', 0.1, 5],
    ['rotation', -10, 10],
    ['perspective', 100, 5000],
    ['interaction', 0, 500],
    ['interactionStrength', 0, 5],
    ['pixelRatio', 0.5, 4],
    ['maxFps', 15, 240],
    ['textSpring', 0.02, 0.5],
    ['textInterval', 1, 20],
    ['textDepth', 0.05, 1.5],
    ['tiltX', -1.5, 1.5],
];
const BOOLEAN_KEYS = [
    'respectReducedMotion',
    'autoPauseOffscreen',
    'adaptiveFps',
    'autoStart',
];
const presetRegistry = new Map();
/**
 * Returns true if the pattern uses 3D perspective projection.
 */
export function is3dPattern(name) {
    return PATTERNS_3D.has(name) || isCustom3dPattern(name);
}
function isPresetDefinition(value) {
    return (Boolean(value) &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        'id' in value &&
        'options' in value &&
        typeof value.id === 'string' &&
        Boolean(value.options) &&
        typeof value.options === 'object');
}
export function registerPreset(presetOrId, options) {
    if (typeof presetOrId === 'string') {
        if (!presetOrId.trim()) {
            throw new TypeError('Preset id must be a non-empty string');
        }
        if (!options || typeof options !== 'object' || Array.isArray(options)) {
            throw new TypeError('Preset options must be a plain object');
        }
        presetRegistry.set(presetOrId, { ...options });
        return;
    }
    if (!isPresetDefinition(presetOrId) || !presetOrId.id.trim()) {
        throw new TypeError('Preset must be a PresetDefinition or (id, options)');
    }
    presetRegistry.set(presetOrId.id, { ...presetOrId.options });
}
/**
 * Registers multiple presets from an array of `PresetDefinition`s or a dictionary
 * mapping preset IDs to `PresetDefinition` or `ParticleOptions`.
 */
export function registerPresets(list) {
    if (Array.isArray(list)) {
        for (let i = 0; i < list.length; i++) {
            registerPreset(list[i]);
        }
        return;
    }
    if (list && typeof list === 'object') {
        for (const [id, entry] of Object.entries(list)) {
            if (isPresetDefinition(entry)) {
                registerPreset(entry);
            }
            else {
                registerPreset(id, entry);
            }
        }
        return;
    }
    throw new TypeError('Presets must be an array of PresetDefinition or a record of presets');
}
/**
 * Retrieves registered preset options by id.
 */
export function getPreset(id) {
    return presetRegistry.get(id);
}
/**
 * Lists all currently registered preset IDs.
 */
export function listRegisteredPresets() {
    return Array.from(presetRegistry.keys());
}
function normalizeLinks(baseLinks, input) {
    if (input === undefined) {
        return { ...baseLinks };
    }
    if (typeof input === 'boolean') {
        return { ...baseLinks, enabled: input };
    }
    if (input === null || typeof input !== 'object' || Array.isArray(input)) {
        throw new TypeError('links must be a boolean or LinksOptions object');
    }
    for (const key of Object.keys(input)) {
        if (!VALID_LINK_KEYS.has(key)) {
            throw new TypeError(`Unknown links option: ${key}`);
        }
    }
    const merged = {
        enabled: input.enabled !== undefined ? input.enabled : true,
        distance: input.distance !== undefined ? input.distance : baseLinks.distance,
        opacity: input.opacity !== undefined ? input.opacity : baseLinks.opacity,
        width: input.width !== undefined ? input.width : baseLinks.width,
    };
    if (typeof merged.enabled !== 'boolean') {
        throw new TypeError('links.enabled must be boolean');
    }
    if (!Number.isFinite(merged.distance) || merged.distance < 0 || merged.distance > 1000) {
        throw new RangeError('links.distance must be between 0 and 1000');
    }
    if (!Number.isFinite(merged.opacity) || merged.opacity < 0 || merged.opacity > 1) {
        throw new RangeError('links.opacity must be between 0 and 1');
    }
    if (!Number.isFinite(merged.width) || merged.width < 0.1 || merged.width > 20) {
        throw new RangeError('links.width must be between 0.1 and 20');
    }
    return merged;
}
function stripUndefined(obj) {
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
        if (v !== undefined) {
            out[k] = v;
        }
    }
    return out;
}
/**
 * Strictly validates and normalizes user particle options, resolving any registered preset
 * under explicit overrides and isolating mutable arrays/objects.
 */
export function normalizeOptions(options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
        throw new TypeError('options must be a plain object');
    }
    for (const key of Object.keys(options)) {
        if (!VALID_OPTION_KEYS.has(key)) {
            throw new TypeError(`Unknown option: ${key}`);
        }
    }
    let presetOptions;
    let presetId;
    if (options.preset !== undefined) {
        if (typeof options.preset !== 'string' || !options.preset.trim()) {
            throw new TypeError('preset must be a non-empty string');
        }
        const found = presetRegistry.get(options.preset);
        if (!found) {
            throw new TypeError(`Unknown preset: ${options.preset}`);
        }
        presetId = options.preset;
        presetOptions = found;
        for (const key of Object.keys(presetOptions)) {
            if (!VALID_OPTION_KEYS.has(key)) {
                throw new TypeError(`Unknown option in preset "${presetId}": ${key}`);
            }
        }
    }
    const cleanPreset = presetOptions
        ? stripUndefined(presetOptions)
        : {};
    const cleanUser = stripUndefined(options);
    const mergedLinksBase = normalizeLinks(DEFAULT_LINKS, presetOptions?.links);
    const resolvedLinks = normalizeLinks(mergedLinksBase, options.links);
    const raw = {
        ...defaults,
        ...cleanPreset,
        ...cleanUser,
        links: resolvedLinks,
    };
    if (presetId !== undefined) {
        raw.preset = presetId;
    }
    else {
        delete raw.preset;
    }
    if (typeof raw.pattern !== 'string' ||
        (!BUILTIN_PATTERN_SET.has(raw.pattern) && !hasCustomPattern(raw.pattern))) {
        throw new TypeError(`Unknown pattern: ${String(raw.pattern)}`);
    }
    if (typeof raw.style !== 'string' || !DESIGN_STYLE_SET.has(raw.style)) {
        throw new TypeError(`Unknown style: ${String(raw.style)}`);
    }
    if (typeof raw.shape !== 'string' || !SHAPE_SET.has(raw.shape)) {
        throw new TypeError(`Unknown shape: ${String(raw.shape)}`);
    }
    if (typeof raw.interactionMode !== 'string' ||
        !INTERACTION_SET.has(raw.interactionMode)) {
        throw new TypeError(`Unknown interaction mode: ${String(raw.interactionMode)}`);
    }
    if (typeof raw.blendMode !== 'string' || !BLEND_MODE_SET.has(raw.blendMode)) {
        throw new TypeError(`Unknown blend mode: ${String(raw.blendMode)}`);
    }
    if (typeof raw.renderer !== 'string' || !RENDERER_SET.has(raw.renderer)) {
        throw new TypeError(`Unknown renderer: ${String(raw.renderer)}`);
    }
    const rawText = raw.text;
    if (typeof rawText === 'string') {
        const trimmed = rawText.trim();
        if (!trimmed) {
            throw new TypeError('text must be a non-empty string or non-empty array of strings');
        }
        raw.text = [trimmed];
    }
    else if (Array.isArray(rawText) && rawText.length > 0) {
        const normalizedText = [];
        for (let i = 0; i < rawText.length; i++) {
            const item = rawText[i];
            if (typeof item !== 'string' || !item.trim()) {
                throw new TypeError('text must be a non-empty string or non-empty array of strings');
            }
            normalizedText.push(item.trim());
        }
        raw.text = normalizedText;
    }
    else {
        throw new TypeError('text must be a non-empty string or non-empty array of strings');
    }
    if (typeof raw.textFont !== 'string' || !raw.textFont.trim()) {
        throw new TypeError('textFont must be a non-empty string');
    }
    raw.textFont = raw.textFont.trim();
    const rawWeight = raw.textWeight;
    if (typeof rawWeight === 'number') {
        if (!Number.isFinite(rawWeight) || rawWeight < 100 || rawWeight > 900) {
            throw new RangeError('textWeight must be between 100 and 900');
        }
        raw.textWeight = String(Math.round(rawWeight));
    }
    else if (typeof rawWeight === 'string' && rawWeight.trim()) {
        raw.textWeight = rawWeight.trim();
    }
    else {
        throw new TypeError('textWeight must be a number (100..900) or non-empty CSS font-weight string');
    }
    if (typeof raw.textMode !== 'string' || !TEXT_MODE_SET.has(raw.textMode)) {
        throw new TypeError(`Unknown textMode: ${String(raw.textMode)}`);
    }
    if (typeof raw.shapeTarget !== 'string' ||
        !BUILTIN_SHAPE_TARGET_SET.has(raw.shapeTarget)) {
        throw new TypeError(`Unknown shapeTarget: ${String(raw.shapeTarget)}`);
    }
    if (typeof raw.shapePath !== 'string') {
        throw new TypeError('shapePath must be a string');
    }
    if (typeof raw.shapeMode !== 'string' || !SHAPE_MODE_SET.has(raw.shapeMode)) {
        throw new TypeError(`Unknown shapeMode: ${String(raw.shapeMode)}`);
    }
    const rawMorphSeq = raw.morphSequence;
    if (!Array.isArray(rawMorphSeq) || rawMorphSeq.length === 0) {
        throw new TypeError('morphSequence must be a non-empty array of non-empty strings');
    }
    const normalizedMorphSeq = [];
    for (let i = 0; i < rawMorphSeq.length; i++) {
        const entry = rawMorphSeq[i];
        if (typeof entry !== 'string' || !entry.trim()) {
            throw new TypeError('morphSequence must be a non-empty array of non-empty strings');
        }
        normalizedMorphSeq.push(entry.trim());
    }
    raw.morphSequence = normalizedMorphSeq;
    if (raw.morphProgress !== null) {
        const mp = raw.morphProgress;
        if (typeof mp !== 'number' || !Number.isFinite(mp) || mp < 0 || mp > 1) {
            throw new RangeError('morphProgress must be null or between 0 and 1');
        }
    }
    const rawEmojis = raw.emojis;
    if (!Array.isArray(rawEmojis) || rawEmojis.length === 0) {
        throw new TypeError('emojis must be a non-empty array of non-empty strings');
    }
    const normalizedEmojis = [];
    for (let i = 0; i < rawEmojis.length; i++) {
        const entry = rawEmojis[i];
        if (typeof entry !== 'string' || !entry.trim()) {
            throw new TypeError('emojis must be a non-empty array of non-empty strings');
        }
        normalizedEmojis.push(entry.trim());
    }
    raw.emojis = normalizedEmojis;
    for (let i = 0; i < NUMERIC_RANGES.length; i++) {
        const [key, min, max] = NUMERIC_RANGES[i];
        const val = raw[key];
        if (typeof val !== 'number' || !Number.isFinite(val) || val < min || val > max) {
            throw new RangeError(`${key} must be between ${min} and ${max}`);
        }
    }
    if (!Number.isInteger(raw.count)) {
        throw new TypeError('count must be an integer');
    }
    if (raw.seed !== null) {
        if (typeof raw.seed !== 'number' || !Number.isInteger(raw.seed)) {
            throw new TypeError('seed must be an integer or null');
        }
    }
    if (!Array.isArray(raw.colors) ||
        raw.colors.length === 0 ||
        raw.colors.some((c) => typeof c !== 'string' || !c.trim())) {
        throw new TypeError('colors must be a nonempty array of CSS color strings');
    }
    if (typeof raw.background !== 'string') {
        throw new TypeError('background must be a CSS color string');
    }
    for (let i = 0; i < BOOLEAN_KEYS.length; i++) {
        const key = BOOLEAN_KEYS[i];
        if (typeof raw[key] !== 'boolean') {
            throw new TypeError(`${key} must be boolean`);
        }
    }
    raw.colors = [...raw.colors];
    raw.links = { ...resolvedLinks };
    return raw;
}
