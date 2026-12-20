import type {
  BlendMode,
  BuiltinShapeTarget,
  DesignStyle,
  InteractionMode,
  LinksOptions,
  NormalizedParticleOptions,
  ParticleOptions,
  ParticleShape,
  PatternName,
  PresetDefinition,
  RendererKind,
  ShapeMode,
  TextMode,
} from './types';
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
  // Donghua Xianxia Expansion (pre-v1.5.0)
  'ink-scroll-wash',
  'gold-devouring-bugs',
  'yin-yang-spiral',
  'sakura-yin-yang',
  'summoning-formation',
  'seal-script-wall',
  'sword-rain',
  'lightning-network',
  'spirit-sword-orbit',
  'lotus-flame-array',
  'moonlit-bubbles',
  // Multi-Category Creative Expansion (pre-v1.5.0)
  'ascii-plasma',
  'silk-ribbons',
  'black-hole',
  'storm-lightning',
  'petal-shatter',
  'lissajous-orbit',
  'metaball-drift',
  'sky-lanterns',
  'bento-border-glow',
  'kinetic-halftone-wave',
  'strange-attractor',
  'type-orbital-ring',
  // Cinematic Dust & Realistic Sparks (pre-v1.5.0)
  'stardust-veil',
  'bokeh-dust',
  'warp-sparks',
  'hand-sparkler',
  'spark-cascade',
  // Abstract Generative & Shader-Inspired Patterns (pre-v1.5.0)
  'wave-mesh-ribbon',
  'voxel-heightfield',
  'nebula-wave-dunes',
  'harmonic-line-wave',
  'flow-halftone-field',
  'emerald-bokeh-wave',
  'radial-dot-tunnel',
  'string-art-vortex',
  // Sculptural, Hologram, Plasma & Quantum Atomic Patterns (pre-v1.5.0)
  'audio-halo-ring',
  'noise-sphere',
  'holo-bust',
  'stardust-release',
  'data-grid-plane',
  'contour-lines',
  'plasma-orb-shell',
  'atomic-orbital',
  // Milestone 100th Pattern (v1.5.0)
  'magnetic-dipole',
] as const);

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
] as const satisfies readonly DesignStyle[]);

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
] as const satisfies readonly ParticleShape[]);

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
] as const satisfies readonly InteractionMode[]);

export const blendModes = Object.freeze([
  'source-over',
  'lighter',
  'screen',
  'multiply',
] as const satisfies readonly BlendMode[]);

export const renderers = Object.freeze([
  'canvas2d',
  'webgl',
  'auto',
] as const satisfies readonly RendererKind[]);

export const textModes = Object.freeze([
  'fill',
  'outline',
] as const satisfies readonly TextMode[]);

const BUILTIN_PATTERN_SET = new Set<string>(patterns);
const DESIGN_STYLE_SET = new Set<string>(designStyles);
const SHAPE_SET = new Set<string>(shapes);
const INTERACTION_SET = new Set<string>(interactions);
const BLEND_MODE_SET = new Set<string>(blendModes);
const RENDERER_SET = new Set<string>(renderers);
const TEXT_MODE_SET = new Set<string>(textModes);
const BUILTIN_SHAPE_TARGET_SET = new Set<string>(builtinShapeTargets);
const SHAPE_MODE_SET = new Set<string>(shapeModes);

const PATTERNS_3D = new Set<string>([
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
  'black-hole',
  'strange-attractor',
  'warp-sparks',
  'noise-sphere',
  'magnetic-dipole',
]);

const DEFAULT_LINKS: Readonly<LinksOptions> = Object.freeze({
  enabled: false,
  distance: 120,
  opacity: 0.25,
  width: 1,
});

export const defaults: Readonly<NormalizedParticleOptions> = Object.freeze({
  pattern: 'stars' as PatternName,
  style: 'default' as DesignStyle,
  shape: 'circle' as ParticleShape,
  count: 180,
  speed: 1,
  size: 2,
  sizeVariation: 0.25,
  opacity: 0.8,
  colors: Object.freeze(['#8b9dff', '#65ead0', '#ffffff']) as unknown as string[],
  background: '#090e20',
  blendMode: 'source-over' as BlendMode,
  glow: 0,
  trail: 0,
  links: DEFAULT_LINKS as LinksOptions,
  gravity: 0,
  turbulence: 0,
  spread: 1,
  rotation: 0.2,
  perspective: 600,
  interaction: 60,
  interactionMode: 'repel' as InteractionMode,
  interactionStrength: 1,
  pixelRatio: 2,
  seed: null,
  respectReducedMotion: true,
  autoPauseOffscreen: true,
  adaptiveFps: true,
  maxFps: 60,
  renderer: 'canvas2d' as RendererKind,
  text: Object.freeze(['PARTICLEPRO']) as unknown as string[],
  textFont: 'Space Grotesk, Inter, system-ui, sans-serif',
  textWeight: '800',
  textMode: 'fill' as TextMode,
  textSpring: 0.12,
  textInterval: 3.6,
  shapeTarget: 'torus-knot' as BuiltinShapeTarget,
  shapePath: '',
  shapeMode: 'outline' as ShapeMode,
  textDepth: 0.35,
  tiltX: 0.25,
  morphSequence: Object.freeze([
    'torus-knot',
    'icosahedron',
    'text:PRO',
  ]) as unknown as string[],
  morphProgress: null,
  emojis: Object.freeze(['✨', '🚀', '🔥', '💫', '🎉', '💜']) as unknown as string[],
  autoStart: true,
});

const VALID_OPTION_KEYS = new Set<string>([
  'preset',
  ...Object.keys(defaults),
]);

const VALID_LINK_KEYS = new Set<string>([
  'enabled',
  'distance',
  'opacity',
  'width',
]);

const NUMERIC_RANGES: ReadonlyArray<
  readonly [keyof NormalizedParticleOptions, number, number]
> = [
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

const BOOLEAN_KEYS: ReadonlyArray<keyof NormalizedParticleOptions> = [
  'respectReducedMotion',
  'autoPauseOffscreen',
  'adaptiveFps',
  'autoStart',
];

const presetRegistry = new Map<string, ParticleOptions>();

/**
 * Returns true if the pattern uses 3D perspective projection.
 */
export function is3dPattern(name: PatternName): boolean {
  return PATTERNS_3D.has(name) || isCustom3dPattern(name);
}

function isPresetDefinition(value: unknown): value is PresetDefinition {
  return (
    Boolean(value) &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    'id' in (value as Record<string, unknown>) &&
    'options' in (value as Record<string, unknown>) &&
    typeof (value as PresetDefinition).id === 'string' &&
    Boolean((value as PresetDefinition).options) &&
    typeof (value as PresetDefinition).options === 'object'
  );
}

/**
 * Registers a single named preset either by `(id, options)` or by passing a `PresetDefinition`.
 */
function cloneOptions(options: ParticleOptions): ParticleOptions {
  const out: ParticleOptions = { ...options };
  if (Array.isArray(options.colors)) out.colors = [...options.colors];
  if (Array.isArray(options.text)) out.text = [...options.text];
  if (Array.isArray(options.morphSequence)) out.morphSequence = [...options.morphSequence];
  if (Array.isArray(options.emojis)) out.emojis = [...options.emojis];
  if (options.links && typeof options.links === 'object') out.links = { ...options.links };
  return out;
}

export function registerPreset(preset: PresetDefinition): void;
export function registerPreset(id: string, options: ParticleOptions): void;
export function registerPreset(
  presetOrId: PresetDefinition | string,
  options?: ParticleOptions
): void {
  if (typeof presetOrId === 'string') {
    if (!presetOrId.trim()) {
      throw new TypeError('Preset id must be a non-empty string');
    }
    if (!options || typeof options !== 'object' || Array.isArray(options)) {
      throw new TypeError('Preset options must be a plain object');
    }
    presetRegistry.set(presetOrId, cloneOptions(options));
    return;
  }
  if (!isPresetDefinition(presetOrId) || !presetOrId.id.trim()) {
    throw new TypeError('Preset must be a PresetDefinition or (id, options)');
  }
  presetRegistry.set(presetOrId.id, cloneOptions(presetOrId.options));
}

/**
 * Registers multiple presets from an array of `PresetDefinition`s or a dictionary
 * mapping preset IDs to `PresetDefinition` or `ParticleOptions`.
 */
export function registerPresets(
  list:
    | readonly PresetDefinition[]
    | Record<string, PresetDefinition | ParticleOptions>
): void {
  if (Array.isArray(list)) {
    for (let i = 0; i < list.length; i++) {
      registerPreset(list[i]!);
    }
    return;
  }
  if (list && typeof list === 'object') {
    for (const [id, entry] of Object.entries(list)) {
      if (isPresetDefinition(entry)) {
        registerPreset(entry);
      } else {
        registerPreset(id, entry as ParticleOptions);
      }
    }
    return;
  }
  throw new TypeError(
    'Presets must be an array of PresetDefinition or a record of presets'
  );
}

/**
 * Retrieves registered preset options by id.
 */
export function getPreset(id: string): ParticleOptions | undefined {
  const found = presetRegistry.get(id);
  return found ? cloneOptions(found) : undefined;
}

/**
 * Lists all currently registered preset IDs.
 */
export function listRegisteredPresets(): string[] {
  return Array.from(presetRegistry.keys());
}

function normalizeLinks(
  baseLinks: LinksOptions,
  input: boolean | Partial<LinksOptions> | undefined
): LinksOptions {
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

  const merged: LinksOptions = {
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

function stripUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out as Partial<T>;
}

/**
 * Strictly validates and normalizes user particle options, resolving any registered preset
 * under explicit overrides and isolating mutable arrays/objects.
 */
export function normalizeOptions(
  options: ParticleOptions = {}
): NormalizedParticleOptions {
  if (options === null || typeof options !== 'object' || Array.isArray(options)) {
    throw new TypeError('options must be a plain object');
  }

  for (const key of Object.keys(options)) {
    if (!VALID_OPTION_KEYS.has(key)) {
      throw new TypeError(`Unknown option: ${key}`);
    }
  }

  let presetOptions: ParticleOptions | undefined;
  let presetId: string | undefined;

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
    ? stripUndefined(presetOptions as Record<string, unknown>)
    : {};
  const cleanUser = stripUndefined(options as Record<string, unknown>);

  const mergedLinksBase = normalizeLinks(
    DEFAULT_LINKS,
    presetOptions?.links
  );
  const resolvedLinks = normalizeLinks(mergedLinksBase, options.links);

  const raw = {
    ...defaults,
    ...cleanPreset,
    ...cleanUser,
    links: resolvedLinks,
  } as NormalizedParticleOptions;

  if (presetId !== undefined) {
    raw.preset = presetId;
  } else {
    delete raw.preset;
  }

  if (
    typeof raw.pattern !== 'string' ||
    (!BUILTIN_PATTERN_SET.has(raw.pattern) && !hasCustomPattern(raw.pattern))
  ) {
    throw new TypeError(`Unknown pattern: ${String(raw.pattern)}`);
  }

  if (typeof raw.style !== 'string' || !DESIGN_STYLE_SET.has(raw.style)) {
    throw new TypeError(`Unknown style: ${String(raw.style)}`);
  }

  if (typeof raw.shape !== 'string' || !SHAPE_SET.has(raw.shape)) {
    throw new TypeError(`Unknown shape: ${String(raw.shape)}`);
  }

  if (
    typeof raw.interactionMode !== 'string' ||
    !INTERACTION_SET.has(raw.interactionMode)
  ) {
    throw new TypeError(
      `Unknown interaction mode: ${String(raw.interactionMode)}`
    );
  }

  if (typeof raw.blendMode !== 'string' || !BLEND_MODE_SET.has(raw.blendMode)) {
    throw new TypeError(`Unknown blend mode: ${String(raw.blendMode)}`);
  }

  if (typeof raw.renderer !== 'string' || !RENDERER_SET.has(raw.renderer)) {
    throw new TypeError(`Unknown renderer: ${String(raw.renderer)}`);
  }

  const rawText = raw.text as unknown;
  if (typeof rawText === 'string') {
    const trimmed = rawText.trim();
    if (!trimmed) {
      throw new TypeError('text must be a non-empty string or non-empty array of strings');
    }
    raw.text = [trimmed];
  } else if (Array.isArray(rawText) && rawText.length > 0) {
    const normalizedText: string[] = [];
    for (let i = 0; i < rawText.length; i++) {
      const item = rawText[i];
      if (typeof item !== 'string' || !item.trim()) {
        throw new TypeError('text must be a non-empty string or non-empty array of strings');
      }
      normalizedText.push(item.trim());
    }
    raw.text = normalizedText;
  } else {
    throw new TypeError('text must be a non-empty string or non-empty array of strings');
  }

  if (typeof raw.textFont !== 'string' || !raw.textFont.trim()) {
    throw new TypeError('textFont must be a non-empty string');
  }
  raw.textFont = raw.textFont.trim();

  const rawWeight = raw.textWeight as unknown;
  if (typeof rawWeight === 'number') {
    if (!Number.isFinite(rawWeight) || rawWeight < 100 || rawWeight > 900) {
      throw new RangeError('textWeight must be between 100 and 900');
    }
    raw.textWeight = String(Math.round(rawWeight));
  } else if (typeof rawWeight === 'string' && rawWeight.trim()) {
    raw.textWeight = rawWeight.trim();
  } else {
    throw new TypeError('textWeight must be a number (100..900) or non-empty CSS font-weight string');
  }

  if (typeof raw.textMode !== 'string' || !TEXT_MODE_SET.has(raw.textMode)) {
    throw new TypeError(`Unknown textMode: ${String(raw.textMode)}`);
  }

  if (
    typeof raw.shapeTarget !== 'string' ||
    !BUILTIN_SHAPE_TARGET_SET.has(raw.shapeTarget)
  ) {
    throw new TypeError(`Unknown shapeTarget: ${String(raw.shapeTarget)}`);
  }

  if (typeof raw.shapePath !== 'string' || raw.shapePath.length > 65536) {
    throw new TypeError('shapePath must be a string (max 65536 chars)');
  }

  if (typeof raw.shapeMode !== 'string' || !SHAPE_MODE_SET.has(raw.shapeMode)) {
    throw new TypeError(`Unknown shapeMode: ${String(raw.shapeMode)}`);
  }

  const rawMorphSeq = raw.morphSequence as unknown;
  if (!Array.isArray(rawMorphSeq) || rawMorphSeq.length === 0) {
    throw new TypeError(
      'morphSequence must be a non-empty array of non-empty strings'
    );
  }
  const normalizedMorphSeq: string[] = [];
  for (let i = 0; i < rawMorphSeq.length; i++) {
    const entry = rawMorphSeq[i];
    if (typeof entry !== 'string' || !entry.trim()) {
      throw new TypeError(
        'morphSequence must be a non-empty array of non-empty strings'
      );
    }
    normalizedMorphSeq.push(entry.trim());
  }
  raw.morphSequence = normalizedMorphSeq;

  if (raw.morphProgress !== null) {
    const mp = raw.morphProgress as unknown;
    if (typeof mp !== 'number' || !Number.isFinite(mp) || mp < 0 || mp > 1) {
      throw new RangeError('morphProgress must be null or between 0 and 1');
    }
  }

  const rawEmojis = raw.emojis as unknown;
  if (!Array.isArray(rawEmojis) || rawEmojis.length === 0) {
    throw new TypeError(
      'emojis must be a non-empty array of non-empty strings'
    );
  }
  const normalizedEmojis: string[] = [];
  for (let i = 0; i < rawEmojis.length; i++) {
    const entry = rawEmojis[i];
    if (typeof entry !== 'string' || !entry.trim()) {
      throw new TypeError(
        'emojis must be a non-empty array of non-empty strings'
      );
    }
    normalizedEmojis.push(entry.trim());
  }
  raw.emojis = normalizedEmojis;

  for (let i = 0; i < NUMERIC_RANGES.length; i++) {
    const [key, min, max] = NUMERIC_RANGES[i]!;
    const val = raw[key] as unknown;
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

  if (
    !Array.isArray(raw.colors) ||
    raw.colors.length === 0 ||
    raw.colors.length > 64 ||
    raw.colors.some((c) => typeof c !== 'string' || !c.trim() || c.length > 128)
  ) {
    throw new TypeError('colors must be a nonempty array of CSS color strings');
  }

  if (typeof raw.background !== 'string' || raw.background.length > 128) {
    throw new TypeError('background must be a CSS color string');
  }

  for (let i = 0; i < BOOLEAN_KEYS.length; i++) {
    const key = BOOLEAN_KEYS[i]!;
    if (typeof raw[key] !== 'boolean') {
      throw new TypeError(`${key} must be boolean`);
    }
  }

  raw.colors = [...raw.colors];
  raw.links = { ...resolvedLinks };

  return raw;
}
