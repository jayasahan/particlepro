import type {
  AttachLayer,
  AttachTrigger,
  LinksOptions,
  ParticleOptions,
  PresetCategory,
  PresetDefinition,
} from '@particlepro/core';
import { palettes, type PaletteName } from './palettes.js';

export interface PresetInput {
  id: string;
  name: string;
  category: PresetCategory;
  description: string;
  tags: readonly string[];
  palette?: PaletteName | readonly string[];
  recommendedLayer?: AttachLayer;
  recommendedTrigger?: AttachTrigger;
  mobileSafe?: boolean;
  traits?: readonly Partial<ParticleOptions>[];
  options: ParticleOptions;
}

export interface PresetCategoryMeta {
  id: PresetCategory;
  label: string;
  description: string;
  count: number;
}

/**
 * Reusable genome traits for composing physics, optics, 3D cameras,
 * and pointer interaction behaviors across presets.
 */
export const genomeTraits = {
  // Blending & optics
  additiveGlow: {
    blendMode: 'lighter',
    glow: 12,
  } satisfies Partial<ParticleOptions>,

  softScreen: {
    blendMode: 'screen',
    glow: 8,
  } satisfies Partial<ParticleOptions>,

  softBloom: {
    blendMode: 'screen',
    glow: 16,
  } satisfies Partial<ParticleOptions>,

  crispVector: {
    blendMode: 'source-over',
    glow: 0,
  } satisfies Partial<ParticleOptions>,

  paperInkBlend: {
    blendMode: 'multiply',
    glow: 0,
  } satisfies Partial<ParticleOptions>,

  // Motion trails
  silkyTrail: {
    trail: 0.72,
  } satisfies Partial<ParticleOptions>,

  longRibbonTrail: {
    trail: 0.86,
  } satisfies Partial<ParticleOptions>,

  subtleTrail: {
    trail: 0.35,
  } satisfies Partial<ParticleOptions>,

  // 3D camera rigs
  deepSpaceRig: {
    perspective: 720,
    rotation: 0.25,
    spread: 1.4,
    blendMode: 'lighter',
  } satisfies Partial<ParticleOptions>,

  orbital3DRig: {
    perspective: 900,
    rotation: 0.45,
    spread: 1.15,
    blendMode: 'screen',
  } satisfies Partial<ParticleOptions>,

  hyperTunnelRig: {
    perspective: 420,
    rotation: 0.6,
    spread: 1.5,
    blendMode: 'lighter',
    trail: 0.65,
  } satisfies Partial<ParticleOptions>,

  // Pointer interactions
  gentleRepel: {
    interaction: 130,
    interactionMode: 'repel',
    interactionStrength: 0.9,
  } satisfies Partial<ParticleOptions>,

  magneticAttract: {
    interaction: 180,
    interactionMode: 'attract',
    interactionStrength: 1.3,
  } satisfies Partial<ParticleOptions>,

  neuralConnect: {
    interaction: 170,
    interactionMode: 'connect',
    interactionStrength: 1.1,
  } satisfies Partial<ParticleOptions>,

  cursorVortex: {
    interaction: 190,
    interactionMode: 'vortex',
    interactionStrength: 1.5,
  } satisfies Partial<ParticleOptions>,

  cursorOrbit: {
    interaction: 160,
    interactionMode: 'orbit',
    interactionStrength: 1.25,
  } satisfies Partial<ParticleOptions>,

  cursorBubble: {
    interaction: 140,
    interactionMode: 'bubble',
    interactionStrength: 1.4,
  } satisfies Partial<ParticleOptions>,

  cursorPulse: {
    interaction: 175,
    interactionMode: 'pulse',
    interactionStrength: 1.35,
  } satisfies Partial<ParticleOptions>,

  cursorScatter: {
    interaction: 150,
    interactionMode: 'scatter',
    interactionStrength: 1.6,
  } satisfies Partial<ParticleOptions>,

  passiveAmbient: {
    interaction: 0,
    interactionMode: 'none',
    interactionStrength: 0,
  } satisfies Partial<ParticleOptions>,

  // Burst physics
  crispBurst: {
    speed: 2.2,
    gravity: 0.45,
    turbulence: 0.2,
    spread: 1.1,
    interaction: 0,
    interactionMode: 'none',
  } satisfies Partial<ParticleOptions>,

  zeroGravityBurst: {
    speed: 1.9,
    gravity: 0,
    turbulence: 0.35,
    spread: 1.2,
    blendMode: 'lighter',
    interaction: 0,
    interactionMode: 'none',
  } satisfies Partial<ParticleOptions>,
} as const;

function extractOptions(input: PresetDefinition | Partial<ParticleOptions>): Partial<ParticleOptions> {
  if ('options' in input && input.options && typeof input.options === 'object' && 'id' in input) {
    return input.options;
  }
  return input as Partial<ParticleOptions>;
}

function mergeLinks(
  base: boolean | Partial<LinksOptions> | undefined,
  next: boolean | Partial<LinksOptions> | undefined
): boolean | Partial<LinksOptions> | undefined {
  if (next === undefined) return base;
  if (typeof next === 'boolean') return next;
  if (typeof base === 'object' && base !== null) {
    return { ...base, ...next };
  }
  return { ...next };
}

function mergeOptionsPair(
  base: Partial<ParticleOptions>,
  next: Partial<ParticleOptions>
): ParticleOptions {
  const merged: ParticleOptions = { ...base, ...next };
  if (next.colors !== undefined) {
    merged.colors = [...next.colors];
  } else if (base.colors !== undefined) {
    merged.colors = [...base.colors];
  }
  if (next.morphSequence !== undefined) {
    merged.morphSequence = [...next.morphSequence];
  } else if (base.morphSequence !== undefined) {
    merged.morphSequence = [...base.morphSequence];
  }
  if (next.emojis !== undefined) {
    merged.emojis = [...next.emojis];
  } else if (base.emojis !== undefined) {
    merged.emojis = [...base.emojis];
  }
  if (next.text !== undefined) {
    merged.text = Array.isArray(next.text) ? [...next.text] : next.text;
  } else if (base.text !== undefined) {
    merged.text = Array.isArray(base.text) ? [...base.text] : base.text;
  }
  const links = mergeLinks(base.links, next.links);
  if (links !== undefined) {
    merged.links = links;
  }
  return merged;
}

/**
 * Compose one or more presets and/or partial option layers into a single
 * merged `ParticleOptions` object without mutating any inputs.
 */
export function composePresets(
  base: PresetDefinition | ParticleOptions,
  ...layers: ReadonlyArray<PresetDefinition | Partial<ParticleOptions>>
): ParticleOptions {
  let acc: ParticleOptions = mergeOptionsPair({}, extractOptions(base));
  for (const layer of layers) {
    acc = mergeOptionsPair(acc, extractOptions(layer));
  }
  return acc;
}

function resolvePaletteColors(palette: PaletteName | readonly string[] | undefined): readonly string[] | undefined {
  if (!palette) return undefined;
  if (typeof palette === 'string') {
    return palettes[palette];
  }
  return palette;
}

/**
 * Define a curated, JSON-serializable `PresetDefinition` using the composable
 * ParticlePro genome.
 */
export function definePreset(input: PresetInput): PresetDefinition {
  const paletteColors = resolvePaletteColors(input.palette);

  let merged: ParticleOptions = {
    background: 'transparent',
    respectReducedMotion: true,
  };

  if (input.traits) {
    for (const trait of input.traits) {
      merged = mergeOptionsPair(merged, trait);
    }
  }

  merged = mergeOptionsPair(merged, input.options);

  if (merged.colors === undefined && paletteColors !== undefined) {
    merged.colors = [...paletteColors];
  }

  return {
    id: input.id,
    name: input.name,
    category: input.category,
    description: input.description,
    tags: [...input.tags],
    recommendedLayer: input.recommendedLayer ?? 'background',
    recommendedTrigger: input.recommendedTrigger ?? 'always',
    mobileSafe: input.mobileSafe ?? true,
    options: merged,
  };
}
