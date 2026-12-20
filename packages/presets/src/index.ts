import type {
  AttachLayer,
  DesignStyle,
  ParticleOptions,
  PresetCategory,
  PresetDefinition,
} from '@particlepro/core';

export { palettes, paletteNames, getPalette, type PaletteName } from './palettes.js';
export {
  definePreset,
  composePresets,
  genomeTraits,
  type PresetInput,
  type PresetCategoryMeta,
} from './genome.js';

import { designLanguagesPresets } from './categories/design-languages.js';
import { shapes3dPresets } from './categories/shapes-3d.js';
import { typographyTextPresets } from './categories/typography-text.js';
import { donghuaXianxiaPresets } from './categories/donghua-xianxia.js';
import { matrixCodePresets } from './categories/matrix-code.js';
import { ambientPresets } from './categories/ambient.js';
import { cosmic3dPresets } from './categories/cosmic-3d.js';
import { weatherPresets } from './categories/weather.js';
import { uiBurstsPresets } from './categories/ui-bursts.js';
import { geometricCyberPresets } from './categories/geometric-cyber.js';
import { organicFluidPresets } from './categories/organic-fluid.js';
import { festivePresets } from './categories/festive.js';
import { cursorScrollPresets } from './categories/cursor-scroll.js';
import type { PresetCategoryMeta } from './genome.js';

export {
  designLanguagesPresets,
  shapes3dPresets,
  typographyTextPresets,
  donghuaXianxiaPresets,
  matrixCodePresets,
  ambientPresets,
  cosmic3dPresets,
  weatherPresets,
  uiBurstsPresets,
  geometricCyberPresets,
  organicFluidPresets,
  festivePresets,
  cursorScrollPresets,
};

export const allPresets: readonly PresetDefinition[] = [
  ...designLanguagesPresets,
  ...shapes3dPresets,
  ...typographyTextPresets,
  ...donghuaXianxiaPresets,
  ...matrixCodePresets,
  ...ambientPresets,
  ...cosmic3dPresets,
  ...weatherPresets,
  ...uiBurstsPresets,
  ...geometricCyberPresets,
  ...organicFluidPresets,
  ...festivePresets,
  ...cursorScrollPresets,
];

export const presetCategories: readonly PresetCategoryMeta[] = [
  {
    id: 'design-languages',
    label: 'Design Languages',
    description: 'Curated Modern Fluid, Editorial Pastel, Swiss Brutalist, Liquid Glass, Plushy 3D, Pencil Sketch, Ink Blueprint, Duotone, and Halftone systems.',
    count: designLanguagesPresets.length,
  },
  {
    id: 'shapes-3d',
    label: '3D Shapes, SVG & Morphs',
    description: '3D extruded typography, parametric 3D sculptures (torus knot, Möbius, icosahedron, astrolabe), custom 2D SVG silhouettes, and choreographed shape-to-word morphs.',
    count: shapes3dPresets.length,
  },
  {
    id: 'typography-text',
    label: 'Typography & Text Fireworks',
    description: 'Interactive particle typography, celebratory mid-air text fireworks, kinetic word morphs, wave lettering, and design-language type systems.',
    count: typographyTextPresets.length,
  },
  {
    id: 'donghua-xianxia',
    label: 'Donghua & Xianxia',
    description: 'Chinese Donghua flying sword formations, golden Bagua & heavenly summoning arrays, Yin-Yang twin flames, sakura Taiji spirals, gold-devouring beetles, lightning tribulation nets, seal-script walls, blooming lotus flames, and Shuimo ink-wash veils.',
    count: donghuaXianxiaPresets.length,
  },
  {
    id: 'matrix-code',
    label: 'Matrix & Code Streams',
    description: 'Digital binary rain, cyber syntax streams, Swiss light-mode terminal paper, CAD blueprint columns, 3D binary spheres, and interactive cursor decoders.',
    count: matrixCodePresets.length,
  },
  {
    id: 'ambient',
    label: 'Ambient Backgrounds',
    description: 'Subtle SaaS heroes, soft bokeh, glassmorphic halos, and editorial light/dark textures.',
    count: ambientPresets.length,
  },
  {
    id: 'cosmic-3d',
    label: 'Cosmic & 3D',
    description: 'Perspective 3D starfields, galaxies, spheres, tunnels, cubes, torus rings, and DNA helices.',
    count: cosmic3dPresets.length,
  },
  {
    id: 'weather',
    label: 'Weather & Nature',
    description: 'Snowfall, neon rain, fireflies, cherry blossoms, embers, pollen, sea bubbles, and fog.',
    count: weatherPresets.length,
  },
  {
    id: 'ui-bursts',
    label: 'UI Micro-Interactions & Bursts',
    description: 'Click confetti, button sparks, heart reactions, shockwaves, hover sparkles, and focus halos.',
    count: uiBurstsPresets.length,
  },
  {
    id: 'geometric-cyber',
    label: 'Geometric & Cyber',
    description: 'Constellation networks, neural graphs, matrix rain, laser circuits, and synthwave grids.',
    count: geometricCyberPresets.length,
  },
  {
    id: 'organic-fluid',
    label: 'Organic & Fluid',
    description: 'Curl flow-fields, silk ribbons, bioluminescent plankton, ink eddies, and aurora curtains.',
    count: organicFluidPresets.length,
  },
  {
    id: 'festive',
    label: 'Festive & Celebrations',
    description: 'Fireworks, carnival confetti, champagne bubbles, sky lanterns, and holiday sparkles.',
    count: festivePresets.length,
  },
  {
    id: 'cursor-scroll',
    label: 'Cursor & Scroll Trails',
    description: 'Pointer trails, magnetic repel, gravity wells, neural tethers, hover borders, and scroll reveals.',
    count: cursorScrollPresets.length,
  },
];

export const presetsById: Record<string, PresetDefinition> = /*#__PURE__*/ (() => {
  const map: Record<string, PresetDefinition> = Object.create(null) as Record<string, PresetDefinition>;
  for (const preset of allPresets) {
    map[preset.id] = preset;
  }
  return map;
})();

export const presetOptionsMap: Record<string, ParticleOptions> = /*#__PURE__*/ (() => {
  const map: Record<string, ParticleOptions> = Object.create(null) as Record<string, ParticleOptions>;
  for (const preset of allPresets) {
    map[preset.id] = preset.options;
  }
  return map;
})();

const presetsByCategoryMap: Record<PresetCategory, readonly PresetDefinition[]> = {
  'design-languages': designLanguagesPresets,
  'shapes-3d': shapes3dPresets,
  'typography-text': typographyTextPresets,
  'donghua-xianxia': donghuaXianxiaPresets,
  'matrix-code': matrixCodePresets,
  ambient: ambientPresets,
  'cosmic-3d': cosmic3dPresets,
  weather: weatherPresets,
  'ui-bursts': uiBurstsPresets,
  'geometric-cyber': geometricCyberPresets,
  'organic-fluid': organicFluidPresets,
  festive: festivePresets,
  'cursor-scroll': cursorScrollPresets,
};

/**
 * Look up a curated preset definition by its unique kebab-case ID.
 */
export function getPreset(id: string): PresetDefinition | undefined {
  return presetsById[id];
}

/**
 * Retrieve all presets belonging to a specific category.
 */
export function getPresetsByCategory(category: PresetCategory): PresetDefinition[] {
  return [...(presetsByCategoryMap[category] ?? [])];
}

export interface PresetSearchFilters {
  category?: PresetCategory;
  style?: DesignStyle;
  mobileSafe?: boolean;
  layer?: AttachLayer;
}

/**
 * Search presets by keyword across id, name, description, tags, pattern, style, and shape,
 * with optional category, style, mobileSafe, and recommendedLayer filters.
 */
export function searchPresets(
  query: string,
  filters?: PresetSearchFilters
): PresetDefinition[] {
  const normalized = query.trim().toLowerCase();
  const tokens = normalized ? normalized.split(/\s+/) : [];

  const source = filters?.category
    ? presetsByCategoryMap[filters.category] ?? []
    : allPresets;

  const results: PresetDefinition[] = [];

  for (const preset of source) {
    if (filters?.style !== undefined && (preset.options.style ?? 'default') !== filters.style) {
      continue;
    }
    if (filters?.mobileSafe !== undefined && preset.mobileSafe !== filters.mobileSafe) {
      continue;
    }
    if (filters?.layer !== undefined && preset.recommendedLayer !== filters.layer) {
      continue;
    }
    if (tokens.length > 0) {
      const haystack = [
        preset.id,
        preset.name,
        preset.description,
        preset.category,
        preset.recommendedLayer,
        preset.recommendedTrigger,
        preset.options.pattern ?? '',
        preset.options.style ?? '',
        preset.options.shape ?? '',
        preset.options.shapeTarget ?? '',
        preset.options.interactionMode ?? '',
        ...(preset.options.morphSequence ?? []),
        ...(preset.options.emojis ?? []),
        ...preset.tags,
      ]
        .join(' ')
        .toLowerCase();

      let matchesAll = true;
      for (const token of tokens) {
        if (!haystack.includes(token)) {
          matchesAll = false;
          break;
        }
      }
      if (!matchesAll) continue;
    }
    results.push(preset);
  }

  return results;
}
