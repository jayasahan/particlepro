import {
  defaults,
  normalizeOptions,
  type AttachLayer,
  type AttachTrigger,
  type BlendMode,
  type BuiltinShapeTarget,
  type DesignStyle,
  type InteractionMode,
  type OverflowMode,
  type ParticleOptions,
  type ParticleShape,
  type PatternName,
  type PresetDefinition,
  type RendererKind,
  type ShapeMode,
  type TextMode,
} from 'particlepro';
import { getPreset, palettes, type PaletteName } from 'particlepro/presets';

export type NavTab = 'studio' | 'docs' | 'benchmark' | 'agent';
export type ThemeMode = 'light' | 'dark';

export type StageContext =
  | 'hero'
  | 'button-burst'
  | 'card'
  | 'background'
  | 'typography'
  | 'cursor-lab';

export interface StudioConfig {
  presetId: string | null;
  pattern: PatternName;
  style: DesignStyle;
  shape: ParticleShape;
  renderer: RendererKind;
  blendMode: BlendMode;
  count: number;
  speed: number;
  size: number;
  sizeVariation: number;
  opacity: number;
  spread: number;
  glow: number;
  trail: number;
  gravity: number;
  turbulence: number;
  rotation: number;
  perspective: number;
  interaction: number;
  interactionMode: InteractionMode;
  interactionStrength: number;
  linksEnabled: boolean;
  linksDistance: number;
  colors: string[];
  background: string;
  lastOpaqueBg: string;
  layer: AttachLayer;
  trigger: AttachTrigger;
  overflow: OverflowMode;
  seed: number | null;
  respectReducedMotion: boolean;
  text: string[];
  textFont: string;
  textWeight: string;
  textMode: TextMode;
  textSpring: number;
  textInterval: number;
  shapeTarget: BuiltinShapeTarget;
  shapePath: string;
  shapeMode: ShapeMode;
  textDepth: number;
  tiltX: number;
  morphSequence: string[];
  morphProgress: number | null;
  emojis: string[];
}

export const DEFAULT_EMOJIS: readonly string[] = ['✨', '🚀', '🔥', '💫', '🎉', '💜'];

export interface EmojiPack {
  id: string;
  label: string;
  emojis: readonly string[];
}

export const EMOJI_PACKS: readonly EmojiPack[] = [
  { id: 'party', label: 'Party 🎉🚀🔥', emojis: ['🎉', '🚀', '🔥', '✨', '💫', '💜'] },
  { id: 'love', label: 'Love ❤️🌸✨', emojis: ['❤️', '🌸', '✨', '💖', '🦋', '🌷'] },
  { id: 'tech', label: 'Tech 🤖⚡💻', emojis: ['🤖', '⚡', '💻', '🧠', '🛸', '⚙️'] },
  { id: 'nature', label: 'Nature 🌊🪼🍃', emojis: ['🌊', '🪼', '🍃', '🌿', '🫧', '🌸'] },
];

export function isEmojiActive(config: Pick<StudioConfig, 'shape' | 'pattern'>): boolean {
  return config.shape === 'emoji' || config.pattern === 'emoji-rain';
}

export function parseEmojiInput(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  const segmenter =
    typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
      ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
      : null;

  const splitGraphemes = (str: string): string[] => {
    if (segmenter) {
      return Array.from(segmenter.segment(str), (s) => s.segment).filter(
        (g) => g.trim().length > 0
      );
    }
    return Array.from(str).filter((g) => g.trim().length > 0);
  };

  if (/[\s,|]/.test(trimmed)) {
    const tokens = trimmed
      .split(/[\s,|]+/)
      .map((t) => t.trim())
      .filter((t) => t.length > 0);
    const out: string[] = [];
    for (const tok of tokens) {
      const graphemes = splitGraphemes(tok);
      if (graphemes.length > 1 && /[^\x20-\x7E]/.test(tok)) {
        out.push(...graphemes);
      } else {
        out.push(tok);
      }
    }
    return out;
  }

  const graphemes = splitGraphemes(trimmed);
  if (graphemes.length > 1 && /[^\x20-\x7E]/.test(trimmed)) {
    return graphemes;
  }
  return [trimmed];
}

export function isTextPattern(pattern: PatternName): boolean {
  return (
    pattern === 'text' ||
    pattern === 'text-fireworks' ||
    pattern === 'text-morph' ||
    pattern === 'text-wave' ||
    pattern === 'type-orbital-ring'
  );
}

export function isShape3DPattern(pattern: PatternName): boolean {
  return (
    pattern === 'text-3d' ||
    pattern === 'svg-shape' ||
    pattern === 'shape-3d' ||
    pattern === 'shape-morph'
  );
}

export interface DesignLanguageItem {
  style: DesignStyle;
  label: string;
  shortLabel: string;
  presetId: string;
  darkPresetId?: string;
  matchByPreset?: boolean;
  accent: string;
  swatch: readonly string[];
}

export const DESIGN_LANGUAGE_SHOWCASE: readonly DesignLanguageItem[] = [
  {
    style: 'modern-fluid',
    label: 'Modern Fluid',
    shortLabel: 'Modern Fluid',
    presetId: 'antigravity-fluid-ring',
    darkPresetId: 'antigravity-fluid-ring-dark',
    accent: '#1a73e8',
    swatch: ['#1a73e8', '#9333ea', '#ea4335', '#fbbc04'],
  },
  {
    style: 'editorial-pastel',
    label: 'Editorial Pastel',
    shortLabel: 'Editorial Pastel',
    presetId: 'editorial-pastel-orbs',
    accent: '#c8bedb',
    swatch: ['#c8bedb', '#dfbfd0', '#f4d1c2'],
  },
  {
    style: 'swiss-brutalist',
    label: 'Swiss Brutalist',
    shortLabel: 'Swiss Brutalist',
    presetId: 'swiss-grid-mono',
    accent: '#ff3b30',
    swatch: ['#111111', '#ff3b30'],
  },
  {
    style: 'liquid-glass',
    label: 'Liquid Glass',
    shortLabel: 'Liquid Glass',
    presetId: 'liquid-glass-bubbles',
    darkPresetId: 'liquid-glass-dark-orbs',
    accent: '#38bdf8',
    swatch: ['#60a5fa', '#a78bfa', '#38bdf8'],
  },
  {
    style: 'plushy',
    label: 'Plushy 3D',
    shortLabel: 'Plushy 3D',
    presetId: 'plushy-pastel-balls',
    accent: '#ff8fa3',
    swatch: ['#ff8fa3', '#ffd166', '#72efdd'],
  },
  {
    style: 'pencil-sketch',
    label: 'Pencil Sketch',
    shortLabel: 'Pencil Sketch',
    presetId: 'pencil-sketch-notebook',
    accent: '#4a4a4a',
    swatch: ['#2c2c2c', '#6b6b6b'],
  },
  {
    style: 'ink-blueprint',
    label: 'Ink Blueprint',
    shortLabel: 'Ink Blueprint',
    presetId: 'ink-blueprint-constellation',
    accent: '#1d4ed8',
    swatch: ['#1d4ed8', '#0284c7'],
  },
  {
    style: 'duotone',
    label: 'Duotone',
    shortLabel: 'Duotone',
    presetId: 'duotone-risograph-drift',
    accent: '#ff3366',
    swatch: ['#ff3366', '#14213d'],
  },
  {
    style: 'halftone',
    label: 'Halftone',
    shortLabel: 'Halftone',
    presetId: 'halftone-pop-wave',
    accent: '#ef4444',
    swatch: ['#18181b', '#ef4444'],
  },
  {
    style: 'ink-wash',
    label: 'Ink-Wash',
    shortLabel: 'Ink-Wash',
    presetId: 'wan-jian-shuimo',
    accent: '#b91c1c',
    swatch: ['#18181b', '#3f3f46', '#b91c1c'],
  },
  {
    style: 'swiss-brutalist',
    label: '3D Extruded Text',
    shortLabel: '3D Extruded Text',
    presetId: 'text3d-swiss-monolith',
    matchByPreset: true,
    accent: '#ff3b30',
    swatch: ['#111111', '#ff3b30', '#f5f5f2'],
  },
  {
    style: 'modern-fluid',
    label: '3D Sculptures',
    shortLabel: '3D Sculptures',
    presetId: 'sculpture-torus-knot',
    matchByPreset: true,
    accent: '#1a73e8',
    swatch: ['#1a73e8', '#9333ea', '#fbbc04'],
  },
  {
    style: 'default',
    label: 'Text Fireworks',
    shortLabel: 'Text Fireworks',
    presetId: 'text-fireworks-celebration',
    matchByPreset: true,
    accent: '#ff3b6b',
    swatch: ['#ff3b6b', '#fbbf24', '#38bdf8'],
  },
  {
    style: 'swiss-brutalist',
    label: 'Particle Text',
    shortLabel: 'Particle Text',
    presetId: 'text-swiss-stipple',
    matchByPreset: true,
    accent: '#ff3b30',
    swatch: ['#111111', '#ff3b30', '#1a73e8'],
  },
  {
    style: 'default',
    label: 'Flying Swords',
    shortLabel: 'Flying Swords',
    presetId: 'wan-jian-gui-zong',
    matchByPreset: true,
    accent: '#38bdf8',
    swatch: ['#38bdf8', '#7dd3fc', '#60a5fa'],
  },
  {
    style: 'default',
    label: 'Matrix 1010',
    shortLabel: 'Matrix 1010',
    presetId: 'matrix-binary-rain',
    matchByPreset: true,
    accent: '#00ff66',
    swatch: ['#00ff66', '#22c55e', '#86efac'],
  },
  {
    style: 'default',
    label: 'Classic / 3D',
    shortLabel: 'Classic / 3D',
    presetId: 'spiral-galaxy-core',
    matchByPreset: true,
    accent: '#6366f1',
    swatch: ['#34d399', '#22d3ee', '#818cf8'],
  },
];

export const DESIGN_STYLE_LABELS: Record<DesignStyle, string> = {
  default: 'Default (Classic / 3D)',
  'modern-fluid': 'Modern Fluid',
  'swiss-brutalist': 'Swiss Brutalist',
  'editorial-pastel': 'Editorial Pastel',
  duotone: 'Duotone / Risograph',
  'liquid-glass': 'Liquid Glass',
  plushy: 'Plushy 3D Clay',
  'pencil-sketch': 'Pencil Sketch',
  'ink-blueprint': 'Ink Blueprint CAD',
  halftone: 'Halftone Screenprint',
  'ink-wash': 'Ink-Wash (水墨)',
};

export const QUICK_PALETTES: readonly { id: PaletteName; label: string; colors: readonly string[] }[] = [
  { id: 'antigravitySpectrum', label: 'Antigravity', colors: palettes.antigravitySpectrum },
  { id: 'editorialPastel', label: 'Pastel', colors: palettes.editorialPastel },
  { id: 'swissRed', label: 'Swiss Red', colors: palettes.swissRed },
  { id: 'swissCobalt', label: 'Swiss Cobalt', colors: palettes.swissCobalt },
  { id: 'bauhausPrint', label: 'Bauhaus', colors: palettes.bauhausPrint },
  { id: 'liquidFrost', label: 'Liquid Frost', colors: palettes.liquidFrost },
  { id: 'plushyClay', label: 'Plushy Clay', colors: palettes.plushyClay },
  { id: 'graphitePaper', label: 'Graphite', colors: palettes.graphitePaper },
  { id: 'blueprintInk', label: 'Blueprint', colors: palettes.blueprintInk },
  { id: 'risographDuo', label: 'Risograph', colors: palettes.risographDuo },
  { id: 'vermilionDuo', label: 'Vermilion', colors: palettes.vermilionDuo },
  { id: 'halftoneNews', label: 'Halftone', colors: palettes.halftoneNews },
  { id: 'xianxiaAzure', label: 'Xianxia Azure', colors: palettes.xianxiaAzure },
  { id: 'shuimoInk', label: 'Shuimo Ink', colors: palettes.shuimoInk },
  { id: 'immortalGold', label: 'Immortal Gold', colors: palettes.immortalGold },
  { id: 'zhuxianCrimson', label: 'Zhuxian Red', colors: palettes.zhuxianCrimson },
  { id: 'matrixEmerald', label: 'Matrix Green', colors: palettes.matrixEmerald },
  { id: 'matrixSwissInk', label: 'Matrix Ink', colors: palettes.matrixSwissInk },
  { id: 'aurora', label: 'Aurora', colors: palettes.aurora },
  { id: 'bioluminescent', label: 'Biolum', colors: palettes.bioluminescent },
  { id: 'cyberNeon', label: 'Cyber Neon', colors: palettes.cyberNeon },
  { id: 'violetDream', label: 'Violet', colors: palettes.violetDream },
  { id: 'emberGlow', label: 'Ember', colors: palettes.emberGlow },
  { id: 'oceanDepth', label: 'Ocean', colors: palettes.oceanDepth },
  { id: 'sakura', label: 'Sakura', colors: palettes.sakura },
  { id: 'obsidianGold', label: 'Gold', colors: palettes.obsidianGold },
];

export const DEFAULT_PRESET_ID = 'antigravity-fluid-ring';
export const THEME_STORAGE_KEY = 'particlepro-theme';

export function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function isLightBackgroundColor(bg: string, fallbackTheme: ThemeMode): boolean {
  const trimmed = bg.trim().toLowerCase();
  if (!trimmed || trimmed === 'transparent') {
    return fallbackTheme === 'light';
  }
  if (trimmed === 'white' || trimmed === '#fff' || trimmed === '#ffffff') return true;
  if (trimmed === 'black' || trimmed === '#000' || trimmed === '#000000') return false;

  const hexMatch = trimmed.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/);
  if (hexMatch && hexMatch[1]) {
    let hex = hexMatch[1];
    if (hex.length === 3) {
      hex = `${hex[0]}${hex[0]}${hex[1]}${hex[1]}${hex[2]}${hex[2]}`;
    }
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return luma >= 148;
  }

  const rgbMatch = trimmed.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (rgbMatch) {
    const r = Number(rgbMatch[1]);
    const g = Number(rgbMatch[2]);
    const b = Number(rgbMatch[3]);
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return luma >= 148;
  }

  return fallbackTheme === 'light';
}

export function studioConfigFromPreset(preset: PresetDefinition): StudioConfig {
  const norm = normalizeOptions(preset.options);
  const bg = norm.background || 'transparent';
  const lastOpaqueBg = bg === 'transparent' ? '#ffffff' : bg;

  return {
    presetId: preset.id,
    pattern: norm.pattern,
    style: norm.style,
    shape: norm.shape,
    renderer: norm.renderer,
    blendMode: norm.blendMode,
    count: Math.min(5000, norm.count),
    speed: norm.speed,
    size: norm.size,
    sizeVariation: norm.sizeVariation,
    opacity: norm.opacity,
    spread: norm.spread,
    glow: norm.glow,
    trail: norm.trail,
    gravity: norm.gravity,
    turbulence: norm.turbulence,
    rotation: norm.rotation,
    perspective: norm.perspective,
    interaction: norm.interaction,
    interactionMode: norm.interactionMode,
    interactionStrength: norm.interactionStrength,
    linksEnabled: norm.links.enabled,
    linksDistance: norm.links.distance,
    colors: [...norm.colors],
    background: bg,
    lastOpaqueBg,
    layer: preset.recommendedLayer,
    trigger: preset.recommendedTrigger,
    overflow:
      preset.recommendedLayer === 'border' || preset.category === 'ui-bursts'
        ? 'bleed'
        : 'clip',
    seed: norm.seed,
    respectReducedMotion: norm.respectReducedMotion,
    text: [...norm.text],
    textFont: norm.textFont,
    textWeight: norm.textWeight,
    textMode: norm.textMode,
    textSpring: norm.textSpring,
    textInterval: norm.textInterval,
    shapeTarget: norm.shapeTarget,
    shapePath: norm.shapePath,
    shapeMode: norm.shapeMode,
    textDepth: norm.textDepth,
    tiltX: norm.tiltX,
    morphSequence: [...norm.morphSequence],
    morphProgress: norm.morphProgress,
    emojis: norm.emojis.length > 0 ? [...norm.emojis] : [...DEFAULT_EMOJIS],
  };
}

export function createDefaultConfig(initialTheme: ThemeMode = 'light'): StudioConfig {
  const bg = initialTheme === 'dark' ? '#0e1116' : '#ffffff';
  const basePreset = getPreset(DEFAULT_PRESET_ID);
  const base = basePreset ? studioConfigFromPreset(basePreset) : null;

  return {
    presetId: 'antigravity-fluid-ring',
    pattern: 'fluid-ring',
    style: 'default',
    shape: 'circle',
    renderer: 'canvas2d',
    blendMode: base?.blendMode ?? defaults.blendMode,
    count: 365,
    speed: 0.2,
    size: 1.7,
    sizeVariation: base?.sizeVariation ?? 0.45,
    opacity: base?.opacity ?? 0.92,
    spread: base?.spread ?? 1.0,
    glow: base?.glow ?? 0,
    trail: base?.trail ?? 0,
    gravity: base?.gravity ?? 0,
    turbulence: base?.turbulence ?? 0.2,
    rotation: base?.rotation ?? 0.2,
    perspective: base?.perspective ?? 600,
    interaction: base?.interaction ?? 160,
    interactionMode: base?.interactionMode ?? 'repel',
    interactionStrength: base?.interactionStrength ?? 1.25,
    linksEnabled: base?.linksEnabled ?? false,
    linksDistance: base?.linksDistance ?? 120,
    colors: [
      '#1a73e8',
      '#4285f4',
      '#6366f1',
      '#9333ea',
      '#e11d48',
      '#ea4335',
      '#f97316',
      '#fbbc04',
    ],
    background: bg,
    lastOpaqueBg: bg,
    layer: 'background',
    trigger: 'always',
    overflow: 'clip',
    seed: null,
    respectReducedMotion: true,
    text: [...(base?.text ?? defaults.text)],
    textFont: base?.textFont ?? defaults.textFont,
    textWeight: base?.textWeight ?? defaults.textWeight,
    textMode: base?.textMode ?? defaults.textMode,
    textSpring: base?.textSpring ?? defaults.textSpring,
    textInterval: base?.textInterval ?? defaults.textInterval,
    shapeTarget: base?.shapeTarget ?? defaults.shapeTarget,
    shapePath: base?.shapePath ?? defaults.shapePath,
    shapeMode: base?.shapeMode ?? defaults.shapeMode,
    textDepth: base?.textDepth ?? defaults.textDepth,
    tiltX: base?.tiltX ?? defaults.tiltX,
    morphSequence: [...(base?.morphSequence ?? defaults.morphSequence)],
    morphProgress: base?.morphProgress ?? defaults.morphProgress,
    emojis: [...(base?.emojis ?? DEFAULT_EMOJIS)],
  };
}

export function getInitialStudioConfig(initialTheme: ThemeMode = 'light'): StudioConfig {
  const fromHash = typeof window !== 'undefined' ? decodeConfigFromHash(window.location.hash) : null;
  if (fromHash) return fromHash;
  return createDefaultConfig(initialTheme);
}

export function toParticleOptions(config: StudioConfig): ParticleOptions {
  return {
    pattern: config.pattern,
    style: config.style,
    shape: config.shape,
    renderer: config.renderer,
    blendMode: config.blendMode,
    count: Math.round(config.count),
    speed: Number(config.speed.toFixed(2)),
    size: Number(config.size.toFixed(2)),
    sizeVariation: Number(config.sizeVariation.toFixed(2)),
    opacity: Number(config.opacity.toFixed(2)),
    spread: Number(config.spread.toFixed(2)),
    glow: Number(config.glow.toFixed(1)),
    trail: Number(config.trail.toFixed(2)),
    gravity: Number(config.gravity.toFixed(2)),
    turbulence: Number(config.turbulence.toFixed(2)),
    rotation: Number(config.rotation.toFixed(2)),
    perspective: Math.round(config.perspective),
    interaction: Math.round(config.interaction),
    interactionMode: config.interactionMode,
    interactionStrength: Number(config.interactionStrength.toFixed(2)),
    links: config.linksEnabled
      ? { enabled: true, distance: Math.round(config.linksDistance), opacity: 0.28, width: 1 }
      : false,
    colors: [...config.colors],
    background: config.background,
    seed: config.seed,
    respectReducedMotion: config.respectReducedMotion,
    text: [...config.text],
    textFont: config.textFont,
    textWeight: config.textWeight,
    textMode: config.textMode,
    textSpring: Number(config.textSpring.toFixed(2)),
    textInterval: Number(config.textInterval.toFixed(1)),
    shapeTarget: config.shapeTarget,
    shapePath: config.shapePath,
    shapeMode: config.shapeMode,
    textDepth: Number(config.textDepth.toFixed(2)),
    tiltX: Number(config.tiltX.toFixed(2)),
    morphSequence: [...config.morphSequence],
    morphProgress:
      config.morphProgress === null ? null : Number(config.morphProgress.toFixed(3)),
    emojis: config.emojis.length > 0 ? [...config.emojis] : [...DEFAULT_EMOJIS],
    autoPauseOffscreen: true,
    adaptiveFps: true,
  };
}

/**
 * Computes concise overrides relative to the active preset (if any) so generated
 * snippets and AI Agent prompts stay clean and idiomatic.
 */
export function getPresetOverrides(config: StudioConfig): Partial<ParticleOptions> {
  const full = toParticleOptions(config);
  if (!config.presetId) return full;
  const preset = getPreset(config.presetId);
  if (!preset) return full;

  const base = normalizeOptions(preset.options);
  const diff: Partial<ParticleOptions> = {};

  if (full.pattern !== base.pattern) diff.pattern = full.pattern;
  if (full.style !== base.style) diff.style = full.style;
  if (full.shape !== base.shape) diff.shape = full.shape;
  if (full.renderer !== base.renderer) diff.renderer = full.renderer;
  if (full.blendMode !== base.blendMode) diff.blendMode = full.blendMode;
  if (full.count !== base.count) diff.count = full.count;
  if (Math.abs((full.speed ?? 0) - base.speed) > 0.01) diff.speed = full.speed;
  if (Math.abs((full.size ?? 0) - base.size) > 0.01) diff.size = full.size;
  if (Math.abs((full.sizeVariation ?? 0) - base.sizeVariation) > 0.01) {
    diff.sizeVariation = full.sizeVariation;
  }
  if (Math.abs((full.opacity ?? 0) - base.opacity) > 0.01) diff.opacity = full.opacity;
  if (Math.abs((full.spread ?? 0) - base.spread) > 0.01) diff.spread = full.spread;
  if (Math.abs((full.glow ?? 0) - base.glow) > 0.05) diff.glow = full.glow;
  if (Math.abs((full.trail ?? 0) - base.trail) > 0.01) diff.trail = full.trail;
  if (Math.abs((full.gravity ?? 0) - base.gravity) > 0.01) diff.gravity = full.gravity;
  if (Math.abs((full.turbulence ?? 0) - base.turbulence) > 0.01) diff.turbulence = full.turbulence;
  if (Math.abs((full.rotation ?? 0) - base.rotation) > 0.01) diff.rotation = full.rotation;
  if (Math.abs((full.perspective ?? 0) - base.perspective) > 1) diff.perspective = full.perspective;
  if (Math.abs((full.interaction ?? 0) - base.interaction) > 1) diff.interaction = full.interaction;
  if (full.interactionMode !== base.interactionMode) diff.interactionMode = full.interactionMode;
  if (Math.abs((full.interactionStrength ?? 0) - base.interactionStrength) > 0.02) {
    diff.interactionStrength = full.interactionStrength;
  }
  if (
    config.linksEnabled !== base.links.enabled ||
    Math.abs(config.linksDistance - base.links.distance) > 1
  ) {
    diff.links = full.links;
  }
  if (JSON.stringify(full.colors) !== JSON.stringify(base.colors)) {
    diff.colors = full.colors;
  }
  if (full.background !== base.background) diff.background = full.background;
  if (full.seed !== base.seed) diff.seed = full.seed;
  if (full.respectReducedMotion !== base.respectReducedMotion) {
    diff.respectReducedMotion = full.respectReducedMotion;
  }
  if (JSON.stringify(config.text) !== JSON.stringify(base.text)) {
    diff.text = config.text.length === 1 ? config.text[0] : [...config.text];
  }
  if (full.textFont !== base.textFont) diff.textFont = full.textFont;
  if (String(full.textWeight) !== String(base.textWeight)) diff.textWeight = full.textWeight;
  if (full.textMode !== base.textMode) diff.textMode = full.textMode;
  if (Math.abs((full.textSpring ?? 0) - base.textSpring) > 0.005) {
    diff.textSpring = full.textSpring;
  }
  if (Math.abs((full.textInterval ?? 0) - base.textInterval) > 0.05) {
    diff.textInterval = full.textInterval;
  }
  if (full.shapeTarget !== base.shapeTarget) diff.shapeTarget = full.shapeTarget;
  if ((full.shapePath ?? '') !== base.shapePath) diff.shapePath = full.shapePath;
  if (full.shapeMode !== base.shapeMode) diff.shapeMode = full.shapeMode;
  if (Math.abs((full.textDepth ?? 0) - base.textDepth) > 0.01) {
    diff.textDepth = full.textDepth;
  }
  if (Math.abs((full.tiltX ?? 0) - base.tiltX) > 0.01) {
    diff.tiltX = full.tiltX;
  }
  if (JSON.stringify(config.morphSequence) !== JSON.stringify(base.morphSequence)) {
    diff.morphSequence = [...config.morphSequence];
  }
  if (full.morphProgress !== base.morphProgress) {
    diff.morphProgress = full.morphProgress;
  }
  if (JSON.stringify(config.emojis) !== JSON.stringify(base.emojis)) {
    diff.emojis = [...config.emojis];
  }

  return diff;
}

export function encodeConfigToHash(config: StudioConfig): string {
  const compact = {
    p: config.presetId,
    o: toParticleOptions(config),
    l: config.layer,
    t: config.trigger,
    f: config.overflow,
  };
  const json = JSON.stringify(compact);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]!);
  }
  const b64 = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `#config=${b64}`;
}

const VALID_HASH_LAYERS = new Set<AttachLayer>(['background', 'foreground', 'overlay', 'border']);
const VALID_HASH_TRIGGERS = new Set<AttachTrigger>(['always', 'hover', 'click', 'focus', 'visible', 'scroll']);
const VALID_HASH_OVERFLOW = new Set<OverflowMode>(['clip', 'bleed']);

export function decodeConfigFromHash(hash: string): StudioConfig | null {
  try {
    if (typeof hash !== 'string' || hash.length > 32768) return null;
    const match = hash.match(/config=([A-Za-z0-9_-]+)/);
    if (!match || !match[1]) return null;
    const b64 = match[1].replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
    const bin = atob(b64 + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as {
      p?: string | null;
      o?: ParticleOptions;
      l?: AttachLayer;
      t?: AttachTrigger;
      f?: OverflowMode;
    };
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !parsed.o || typeof parsed.o !== 'object') {
      return null;
    }
    const norm = normalizeOptions(parsed.o);
    const bg = norm.background || 'transparent';
    const safePresetId =
      typeof parsed.p === 'string' && parsed.p.length <= 128 && getPreset(parsed.p)
        ? parsed.p
        : null;
    const safeLayer: AttachLayer =
      typeof parsed.l === 'string' && VALID_HASH_LAYERS.has(parsed.l as AttachLayer)
        ? (parsed.l as AttachLayer)
        : 'background';
    const safeTrigger: AttachTrigger =
      typeof parsed.t === 'string' && VALID_HASH_TRIGGERS.has(parsed.t as AttachTrigger)
        ? (parsed.t as AttachTrigger)
        : 'always';
    const safeOverflow: OverflowMode =
      typeof parsed.f === 'string' && VALID_HASH_OVERFLOW.has(parsed.f as OverflowMode)
        ? (parsed.f as OverflowMode)
        : 'clip';
    return {
      presetId: safePresetId,
      pattern: norm.pattern,
      style: norm.style,
      shape: norm.shape,
      renderer: norm.renderer,
      blendMode: norm.blendMode,
      count: Math.min(5000, norm.count),
      speed: norm.speed,
      size: norm.size,
      sizeVariation: norm.sizeVariation,
      opacity: norm.opacity,
      spread: norm.spread,
      glow: norm.glow,
      trail: norm.trail,
      gravity: norm.gravity,
      turbulence: norm.turbulence,
      rotation: norm.rotation,
      perspective: norm.perspective,
      interaction: norm.interaction,
      interactionMode: norm.interactionMode,
      interactionStrength: norm.interactionStrength,
      linksEnabled: norm.links.enabled,
      linksDistance: norm.links.distance,
      colors: [...norm.colors],
      background: bg,
      lastOpaqueBg: bg === 'transparent' ? '#ffffff' : bg,
      layer: safeLayer,
      trigger: safeTrigger,
      overflow: safeOverflow,
      seed: norm.seed,
      respectReducedMotion: norm.respectReducedMotion,
      text: [...norm.text],
      textFont: norm.textFont,
      textWeight: norm.textWeight,
      textMode: norm.textMode,
      textSpring: norm.textSpring,
      textInterval: norm.textInterval,
      shapeTarget: norm.shapeTarget,
      shapePath: norm.shapePath,
      shapeMode: norm.shapeMode,
      textDepth: norm.textDepth,
      tiltX: norm.tiltX,
      morphSequence: [...norm.morphSequence],
      morphProgress: norm.morphProgress,
      emojis: norm.emojis.length > 0 ? [...norm.emojis] : [...DEFAULT_EMOJIS],
    };
  } catch {
    return null;
  }
}
