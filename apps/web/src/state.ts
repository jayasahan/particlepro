import {
  defaults,
  normalizeOptions,
  type AttachLayer,
  type AttachTrigger,
  type BlendMode,
  type InteractionMode,
  type OverflowMode,
  type ParticleOptions,
  type ParticleShape,
  type PatternName,
  type PresetDefinition,
  type RendererKind,
} from 'particlepro';
import { getPreset, palettes, type PaletteName } from 'particlepro/presets';

export type NavTab = 'studio' | 'docs' | 'benchmark' | 'agent';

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
}

export const QUICK_PALETTES: readonly { id: PaletteName; label: string; colors: readonly string[] }[] = [
  { id: 'aurora', label: 'Aurora', colors: palettes.aurora },
  { id: 'bioluminescent', label: 'Biolum', colors: palettes.bioluminescent },
  { id: 'cyberNeon', label: 'Cyber Neon', colors: palettes.cyberNeon },
  { id: 'violetDream', label: 'Violet', colors: palettes.violetDream },
  { id: 'emberGlow', label: 'Ember', colors: palettes.emberGlow },
  { id: 'oceanDepth', label: 'Ocean', colors: palettes.oceanDepth },
  { id: 'sakura', label: 'Sakura', colors: palettes.sakura },
  { id: 'obsidianGold', label: 'Gold', colors: palettes.obsidianGold },
  { id: 'holographic', label: 'Holo', colors: palettes.holographic },
  { id: 'matrixGreen', label: 'Matrix', colors: palettes.matrixGreen },
  { id: 'synthwave', label: 'Synthwave', colors: palettes.synthwave },
  { id: 'arcticIce', label: 'Arctic', colors: palettes.arcticIce },
  { id: 'solarFlare', label: 'Solar', colors: palettes.solarFlare },
  { id: 'starlight', label: 'Starlight', colors: palettes.starlight },
];

export const DEFAULT_PRESET_ID = 'saas-aurora-drift';

export function studioConfigFromPreset(preset: PresetDefinition): StudioConfig {
  const norm = normalizeOptions(preset.options);
  const bg = norm.background || 'transparent';
  const lastOpaqueBg = bg === 'transparent' ? '#060913' : bg;

  return {
    presetId: preset.id,
    pattern: norm.pattern,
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
  };
}

export function getInitialStudioConfig(): StudioConfig {
  const fromHash = typeof window !== 'undefined' ? decodeConfigFromHash(window.location.hash) : null;
  if (fromHash) return fromHash;
  const fallbackPreset = getPreset(DEFAULT_PRESET_ID);
  if (fallbackPreset) return studioConfigFromPreset(fallbackPreset);

  return {
    presetId: null,
    pattern: defaults.pattern,
    shape: defaults.shape,
    renderer: 'auto',
    blendMode: defaults.blendMode,
    count: defaults.count,
    speed: defaults.speed,
    size: defaults.size,
    sizeVariation: defaults.sizeVariation,
    opacity: defaults.opacity,
    spread: defaults.spread,
    glow: defaults.glow,
    trail: defaults.trail,
    gravity: defaults.gravity,
    turbulence: defaults.turbulence,
    rotation: defaults.rotation,
    perspective: defaults.perspective,
    interaction: defaults.interaction,
    interactionMode: defaults.interactionMode,
    interactionStrength: defaults.interactionStrength,
    linksEnabled: defaults.links.enabled,
    linksDistance: defaults.links.distance,
    colors: [...defaults.colors],
    background: 'transparent',
    lastOpaqueBg: '#060913',
    layer: 'background',
    trigger: 'visible',
    overflow: 'clip',
    seed: null,
    respectReducedMotion: true,
  };
}

export function toParticleOptions(config: StudioConfig): ParticleOptions {
  return {
    pattern: config.pattern,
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
  if (full.shape !== base.shape) diff.shape = full.shape;
  if (full.renderer !== base.renderer) diff.renderer = full.renderer;
  if (full.blendMode !== base.blendMode) diff.blendMode = full.blendMode;
  if (full.count !== base.count) diff.count = full.count;
  if (Math.abs((full.speed ?? 0) - base.speed) > 0.01) diff.speed = full.speed;
  if (Math.abs((full.size ?? 0) - base.size) > 0.01) diff.size = full.size;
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
  if (config.linksEnabled !== base.links.enabled) {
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

export function decodeConfigFromHash(hash: string): StudioConfig | null {
  try {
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
    if (!parsed || typeof parsed !== 'object' || !parsed.o) return null;
    const norm = normalizeOptions(parsed.o);
    const bg = norm.background || 'transparent';
    return {
      presetId: typeof parsed.p === 'string' ? parsed.p : null,
      pattern: norm.pattern,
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
      lastOpaqueBg: bg === 'transparent' ? '#060913' : bg,
      layer: parsed.l ?? 'background',
      trigger: parsed.t ?? 'visible',
      overflow: parsed.f ?? 'clip',
      seed: norm.seed,
      respectReducedMotion: norm.respectReducedMotion,
    };
  } catch {
    return null;
  }
}
