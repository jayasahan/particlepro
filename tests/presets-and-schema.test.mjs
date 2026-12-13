import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  Particles,
  patterns,
  designStyles,
  shapes,
  interactions,
  blendModes,
  renderers,
  textModes,
  builtinShapeTargets,
  shapeModes,
  normalizeOptions,
  position,
  listRegisteredPresets,
} from 'particlepro';
import {
  allPresets,
  presetCategories,
  presetsById,
  presetOptionsMap,
  getPreset,
  getPresetsByCategory,
  searchPresets,
  composePresets,
} from 'particlepro/presets';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const SCHEMA_PATH = path.join(
  REPO_ROOT,
  'packages',
  'particlepro',
  'schema',
  'preset.schema.json'
);

const KEBAB_CASE_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EXPECTED_CATEGORIES = [
  'design-languages',
  'shapes-3d',
  'typography-text',
  'donghua-xianxia',
  'matrix-code',
  'ambient',
  'cosmic-3d',
  'weather',
  'ui-bursts',
  'geometric-cyber',
  'organic-fluid',
  'festive',
  'cursor-scroll',
];

describe('ParticlePro Presets & JSON Schema', () => {
  it('ships 304 presets across all 13 populated categories (42 design-languages, 24 shapes-3d, 24 typography-text, 20 donghua-xianxia, 12 matrix-code) with 100% unique kebab-case IDs and display names', () => {
    assert.ok(allPresets.length >= 304, `expected >= 304 presets, got ${allPresets.length}`);
    assert.equal(allPresets.length, 304, `expected exact preset count 304, got ${allPresets.length}`);
    assert.equal(presetCategories.length, 13, 'expected 13 preset categories');

    const categoryIds = presetCategories.map((c) => c.id);
    assert.deepEqual(categoryIds, EXPECTED_CATEGORIES);
    assert.equal(
      getPresetsByCategory('design-languages').length,
      42,
      'expected exactly 42 presets in design-languages category'
    );
    assert.equal(
      getPresetsByCategory('shapes-3d').length,
      24,
      'expected exactly 24 presets in shapes-3d category'
    );
    assert.equal(
      getPresetsByCategory('typography-text').length,
      24,
      'expected exactly 24 presets in typography-text category'
    );
    assert.equal(
      getPresetsByCategory('donghua-xianxia').length,
      20,
      'expected exactly 20 presets in donghua-xianxia category'
    );
    assert.equal(
      getPresetsByCategory('matrix-code').length,
      12,
      'expected exactly 12 presets in matrix-code category'
    );

    let categoryTotal = 0;
    for (const meta of presetCategories) {
      const items = getPresetsByCategory(meta.id);
      assert.ok(items.length > 0, `category "${meta.id}" must be populated`);
      assert.equal(
        items.length,
        meta.count,
        `category "${meta.id}" meta.count (${meta.count}) must match items.length (${items.length})`
      );
      categoryTotal += items.length;
    }
    assert.equal(categoryTotal, allPresets.length, 'category counts must sum to allPresets.length');

    const seenIds = new Set();
    const seenNames = new Set();

    for (const preset of allPresets) {
      assert.match(
        preset.id,
        KEBAB_CASE_RE,
        `preset id "${preset.id}" must be valid kebab-case`
      );
      assert.equal(seenIds.has(preset.id), false, `duplicate preset id: ${preset.id}`);
      seenIds.add(preset.id);

      assert.equal(typeof preset.name, 'string');
      assert.ok(preset.name.trim().length > 0, `preset "${preset.id}" must have a non-empty name`);
      assert.equal(
        seenNames.has(preset.name),
        false,
        `duplicate preset display name: "${preset.name}"`
      );
      seenNames.add(preset.name);

      assert.ok(
        EXPECTED_CATEGORIES.includes(preset.category),
        `preset "${preset.id}" has unexpected category "${preset.category}"`
      );
      assert.equal(typeof preset.description, 'string');
      assert.ok(preset.description.trim().length > 0);
      assert.ok(Array.isArray(preset.tags) && preset.tags.length > 0);
      assert.equal(typeof preset.mobileSafe, 'boolean');
      assert.equal(presetsById[preset.id], preset);
    }

    assert.equal(Object.keys(presetOptionsMap).length, allPresets.length);
  });

  it('registers all 304 presets and validates every preset via normalizeOptions() + finite pattern evaluation with zero throws', () => {
    Particles.registerPresets(presetOptionsMap);

    const registeredIds = new Set(listRegisteredPresets());
    for (const preset of allPresets) {
      assert.ok(registeredIds.has(preset.id), `preset "${preset.id}" was not registered`);

      // Must normalize cleanly with zero throws
      const normalized = normalizeOptions({ preset: preset.id });
      assert.equal(normalized.preset, preset.id);
      assert.ok(normalized.colors.length > 0);

      // Override merging must preserve preset properties while overriding count
      const overridden = normalizeOptions({ preset: preset.id, count: 17 });
      assert.equal(overridden.count, 17);
      assert.equal(overridden.pattern, normalized.pattern);

      // Verify pattern evaluation for this preset produces finite coordinates
      const pt = { a: 0.37, b: 0.71, c: 0.23, d: 0.89, sizeFactor: 0.5, colorIndex: 0, phase: 1.2 };
      for (const t of [0, 1.5, 100]) {
        const [x, y, z] = position(normalized.pattern, pt, t, normalized.spread, normalized);
        assert.ok(
          Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z),
          `preset "${preset.id}" (pattern=${normalized.pattern}) produced non-finite coords at t=${t}`
        );
      }
    }
  });

  it('parses packages/particlepro/schema/preset.schema.json and matches runtime enum exports 1:1', () => {
    const raw = fs.readFileSync(SCHEMA_PATH, 'utf8');
    const schema = JSON.parse(raw);

    assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
    assert.ok(schema.$defs, 'schema must define $defs');

    assert.equal(schema.$defs.PatternName.enum.length, 55, 'schema PatternName must have 55 values');
    assert.deepEqual(
      schema.$defs.PatternName.enum,
      [...patterns],
      'schema PatternName enum must match runtime patterns 1:1'
    );
    assert.equal(schema.$defs.DesignStyle.enum.length, 11, 'schema DesignStyle must have 11 values');
    assert.deepEqual(
      schema.$defs.DesignStyle.enum,
      [...designStyles],
      'schema DesignStyle enum must match runtime designStyles 1:1'
    );
    assert.equal(schema.$defs.ParticleShape.enum.length, 17, 'schema ParticleShape must have 17 values');
    assert.deepEqual(
      schema.$defs.ParticleShape.enum,
      [...shapes],
      'schema ParticleShape enum must match runtime shapes 1:1'
    );
    assert.equal(schema.$defs.InteractionMode.enum.length, 9, 'schema InteractionMode must have 9 values');
    assert.deepEqual(
      schema.$defs.InteractionMode.enum,
      [...interactions],
      'schema InteractionMode enum must match runtime interactions 1:1'
    );
    assert.deepEqual(
      schema.$defs.BlendMode.enum,
      [...blendModes],
      'schema BlendMode enum must match runtime blendModes 1:1'
    );
    assert.deepEqual(
      schema.$defs.RendererKind.enum,
      [...renderers],
      'schema RendererKind enum must match runtime renderers 1:1'
    );
    assert.equal(schema.$defs.TextMode.enum.length, 2, 'schema TextMode must have 2 values');
    assert.deepEqual(
      schema.$defs.TextMode.enum,
      [...textModes],
      'schema TextMode enum must match runtime textModes 1:1'
    );
    assert.equal(schema.$defs.ShapeMode.enum.length, 2, 'schema ShapeMode must have 2 values');
    assert.deepEqual(
      schema.$defs.ShapeMode.enum,
      ['fill', 'outline'],
      'schema ShapeMode enum must equal ["fill", "outline"]'
    );
    assert.deepEqual(
      schema.$defs.ShapeMode.enum,
      [...shapeModes],
      'schema ShapeMode enum must match runtime shapeModes 1:1'
    );
    assert.equal(
      schema.$defs.BuiltinShapeTarget.enum.length,
      16,
      'schema BuiltinShapeTarget must have 16 values'
    );
    assert.deepEqual(
      schema.$defs.BuiltinShapeTarget.enum,
      [...builtinShapeTargets],
      'schema BuiltinShapeTarget enum must match runtime builtinShapeTargets 1:1'
    );
    assert.equal(schema.$defs.PresetCategory.enum.length, 13, 'schema PresetCategory must have 13 values');
    assert.deepEqual(
      schema.$defs.PresetCategory.enum,
      presetCategories.map((c) => c.id),
      'schema PresetCategory enum must match presetCategories 1:1'
    );
    assert.equal(
      schema.$defs.ParticleOptions.properties.emojis.type,
      'array',
      'schema ParticleOptions.emojis must be an array'
    );
    assert.equal(
      schema.$defs.ParticleOptions.properties.emojis.minItems,
      1,
      'schema ParticleOptions.emojis must require at least 1 item'
    );
    assert.equal(
      schema.$defs.ParticleOptions.properties.emojis.items.type,
      'string',
      'schema ParticleOptions.emojis items must be strings'
    );

    // Every preset's recommendedLayer and recommendedTrigger must also be valid schema enum values
    const validLayers = new Set(schema.$defs.AttachLayer.enum);
    const validTriggers = new Set(schema.$defs.AttachTrigger.enum);
    for (const preset of allPresets) {
      assert.ok(
        validLayers.has(preset.recommendedLayer),
        `preset "${preset.id}" recommendedLayer "${preset.recommendedLayer}" not in schema`
      );
      assert.ok(
        validTriggers.has(preset.recommendedTrigger),
        `preset "${preset.id}" recommendedTrigger "${preset.recommendedTrigger}" not in schema`
      );
    }
  });

  it('supports getPreset(), getPresetsByCategory(), searchPresets(), and composePresets()', () => {
    const sample = allPresets[0];
    assert.equal(getPreset(sample.id), sample);
    assert.equal(getPreset('non-existent-preset-id'), undefined);

    const cosmic = getPresetsByCategory('cosmic-3d');
    assert.ok(cosmic.length > 0);
    assert.ok(cosmic.every((p) => p.category === 'cosmic-3d'));

    // Keyword search across name / tags / pattern
    const galaxyHits = searchPresets('galaxy');
    assert.ok(galaxyHits.length > 0, 'expected searchPresets("galaxy") to find results');

    // Filtered search by category + mobileSafe + layer
    const filtered = searchPresets('', {
      category: 'ui-bursts',
      mobileSafe: true,
    });
    assert.ok(filtered.length > 0, 'expected mobileSafe ui-bursts presets');
    assert.ok(
      filtered.every((p) => p.category === 'ui-bursts' && p.mobileSafe === true)
    );

    const layerFiltered = searchPresets('', { layer: 'background' });
    assert.ok(layerFiltered.length > 0);
    assert.ok(layerFiltered.every((p) => p.recommendedLayer === 'background'));

    // Style filter & v1.1.0 flagship presets
    const liquidGlassHits = searchPresets('', { style: 'liquid-glass' });
    assert.ok(
      liquidGlassHits.length > 0,
      'expected searchPresets("", { style: "liquid-glass" }) to return results'
    );
    assert.ok(
      liquidGlassHits.every((p) => (p.options.style ?? 'default') === 'liquid-glass'),
      'all liquid-glass search results must have style === "liquid-glass"'
    );

    const antigravity = getPreset('antigravity-fluid-ring');
    assert.ok(antigravity, 'expected getPreset("antigravity-fluid-ring") to exist');
    assert.equal(antigravity.category, 'design-languages');
    assert.equal(antigravity.options.pattern, 'fluid-ring');
    assert.equal(antigravity.options.style, 'modern-fluid');

    const pastelOrbs = getPreset('editorial-pastel-orbs');
    assert.ok(pastelOrbs, 'expected getPreset("editorial-pastel-orbs") to exist');
    assert.equal(pastelOrbs.category, 'design-languages');
    assert.equal(pastelOrbs.options.pattern, 'pastel-orbs');
    assert.equal(pastelOrbs.options.style, 'editorial-pastel');

    // v1.2.0 Donghua Xianxia, Matrix Code & Ink-Wash presets
    const wanJian = getPreset('wan-jian-gui-zong');
    assert.ok(wanJian, 'expected getPreset("wan-jian-gui-zong") to exist');
    assert.equal(wanJian.category, 'donghua-xianxia');
    assert.equal(wanJian.options.pattern, 'flying-swords');
    assert.equal(wanJian.options.shape, 'sword');

    const baguaArray = getPreset('bagua-immortal-array');
    assert.ok(baguaArray, 'expected getPreset("bagua-immortal-array") to exist');
    assert.equal(baguaArray.category, 'donghua-xianxia');
    assert.equal(baguaArray.options.pattern, 'bagua-array');
    assert.equal(baguaArray.options.shape, 'hanzi');

    const matrixBinary = getPreset('matrix-binary-rain');
    assert.ok(matrixBinary, 'expected getPreset("matrix-binary-rain") to exist');
    assert.equal(matrixBinary.category, 'matrix-code');
    assert.equal(matrixBinary.options.pattern, 'matrix-rain');
    assert.equal(matrixBinary.options.shape, 'symbol');

    const inkWashHits = searchPresets('', { style: 'ink-wash' });
    assert.ok(
      inkWashHits.length > 0,
      'expected searchPresets("", { style: "ink-wash" }) to return results'
    );
    assert.ok(
      inkWashHits.every((p) => (p.options.style ?? 'default') === 'ink-wash'),
      'all ink-wash search results must have style === "ink-wash"'
    );

    // v1.3.0 Particle Typography & Text Fireworks presets
    const textFireworksCelebration = getPreset('text-fireworks-celebration');
    assert.ok(
      textFireworksCelebration,
      'expected getPreset("text-fireworks-celebration") to exist'
    );
    assert.equal(textFireworksCelebration.category, 'typography-text');
    assert.equal(textFireworksCelebration.options.pattern, 'text-fireworks');
    assert.equal(textFireworksCelebration.options.textMode, 'fill');

    const textSwissStipple = getPreset('text-swiss-stipple');
    assert.ok(textSwissStipple, 'expected getPreset("text-swiss-stipple") to exist');
    assert.equal(textSwissStipple.category, 'typography-text');
    assert.equal(textSwissStipple.options.pattern, 'text');
    assert.equal(textSwissStipple.options.style, 'swiss-brutalist');
    assert.equal(textSwissStipple.options.shape, 'square');

    const textMorphHero = getPreset('text-morph-hero');
    assert.ok(textMorphHero, 'expected getPreset("text-morph-hero") to exist');
    assert.equal(textMorphHero.category, 'typography-text');
    assert.equal(textMorphHero.options.pattern, 'text-morph');
    assert.ok(Array.isArray(textMorphHero.options.text) && textMorphHero.options.text.length > 1);

    const textMatrixBinary = getPreset('text-matrix-binary');
    assert.ok(textMatrixBinary, 'expected getPreset("text-matrix-binary") to exist');
    assert.equal(textMatrixBinary.category, 'typography-text');
    assert.equal(textMatrixBinary.options.pattern, 'text');
    assert.equal(textMatrixBinary.options.shape, 'symbol');

    // v1.4.0 2D/3D Custom Shapes, SVG Paths, 3D Extruded Letters & Morphing presets
    const text3dSwissMonolith = getPreset('text3d-swiss-monolith');
    assert.ok(text3dSwissMonolith, 'expected getPreset("text3d-swiss-monolith") to exist');
    assert.equal(text3dSwissMonolith.category, 'shapes-3d');
    assert.equal(text3dSwissMonolith.options.pattern, 'text-3d');
    assert.equal(text3dSwissMonolith.options.style, 'swiss-brutalist');
    assert.equal(text3dSwissMonolith.options.shape, 'square');
    assert.equal(text3dSwissMonolith.options.text, 'PRO');
    assert.equal(text3dSwissMonolith.options.textDepth, 0.45);

    const sculptureTorusKnot = getPreset('sculpture-torus-knot');
    assert.ok(sculptureTorusKnot, 'expected getPreset("sculpture-torus-knot") to exist');
    assert.equal(sculptureTorusKnot.category, 'shapes-3d');
    assert.equal(sculptureTorusKnot.options.pattern, 'shape-3d');
    assert.equal(sculptureTorusKnot.options.shapeTarget, 'torus-knot');
    assert.equal(sculptureTorusKnot.options.style, 'modern-fluid');

    const svgLotusInkwash = getPreset('svg-lotus-inkwash');
    assert.ok(svgLotusInkwash, 'expected getPreset("svg-lotus-inkwash") to exist');
    assert.equal(svgLotusInkwash.category, 'shapes-3d');
    assert.equal(svgLotusInkwash.options.pattern, 'svg-shape');
    assert.equal(svgLotusInkwash.options.shapeTarget, 'lotus');
    assert.equal(svgLotusInkwash.options.shapeMode, 'outline');
    assert.equal(svgLotusInkwash.options.style, 'ink-wash');

    const morphBrandStory = getPreset('morph-brand-story');
    assert.ok(morphBrandStory, 'expected getPreset("morph-brand-story") to exist');
    assert.equal(morphBrandStory.category, 'shapes-3d');
    assert.equal(morphBrandStory.options.pattern, 'shape-morph');
    assert.equal(morphBrandStory.options.style, 'modern-fluid');
    assert.deepEqual(morphBrandStory.options.morphSequence, [
      'rocket',
      'text:SHIP',
      'crown',
      'text:PRO',
    ]);

    // v1.4.1 16 new Creative Patterns & Custom Emoji presets
    const expectedV141Presets = [
      { id: 'agent-swarm-network', category: 'geometric-cyber', pattern: 'agent-swarm', shape: 'arrow' },
      { id: 'bioluminescent-jellyfish', category: 'organic-fluid', pattern: 'jellyfish', shape: 'glow' },
      { id: 'window-raindrops-glass', category: 'weather', pattern: 'window-rain', shape: 'circle' },
      { id: 'midnight-window-rain', category: 'weather', pattern: 'window-rain', shape: 'circle' },
      { id: 'calm-breathing-canvas', category: 'ambient', pattern: 'breathing-canvas', shape: 'circle' },
      { id: 'obsidian-breathing-aura', category: 'ambient', pattern: 'breathing-canvas', shape: 'glow' },
      { id: 'ocean-wave-3d', category: 'cosmic-3d', pattern: 'wave-3d', shape: 'circle' },
      { id: 'spatial-field-3d', category: 'cosmic-3d', pattern: 'particle-field-3d', shape: 'circle' },
      { id: 'custom-emoji-party', category: 'festive', pattern: 'emoji-rain', shape: 'emoji', hasEmojis: true },
      { id: 'emoji-love-float', category: 'festive', pattern: 'emoji-rain', shape: 'emoji', hasEmojis: true },
      { id: 'emoji-reaction-burst', category: 'ui-bursts', pattern: 'burst', shape: 'emoji', hasEmojis: true },
      { id: 'retro-snake-arena', category: 'geometric-cyber', pattern: 'snake-game', shape: 'square' },
      { id: 'xieyi-ink-brush-scroll', category: 'donghua-xianxia', pattern: 'ink-brush', shape: 'circle' },
      { id: 'midnight-gold-brush', category: 'donghua-xianxia', pattern: 'ink-brush', shape: 'glow' },
      { id: 'interactive-spray-can', category: 'cursor-scroll', pattern: 'spray-paint', shape: 'circle' },
      { id: 'aerosol-spray-canvas', category: 'organic-fluid', pattern: 'spray-paint', shape: 'circle' },
    ];
    assert.equal(expectedV141Presets.length, 16, 'must verify all 16 v1.4.1 presets');
    Particles.registerPresets(presetOptionsMap);
    for (const spec of expectedV141Presets) {
      const p = getPreset(spec.id);
      assert.ok(p, `expected getPreset("${spec.id}") to exist`);
      assert.equal(p.category, spec.category, `${spec.id} category mismatch`);
      assert.equal(p.options.pattern, spec.pattern, `${spec.id} pattern mismatch`);
      assert.equal(p.options.shape, spec.shape, `${spec.id} shape mismatch`);
      if (spec.hasEmojis) {
        assert.ok(
          Array.isArray(p.options.emojis) && p.options.emojis.length > 0,
          `${spec.id} must define non-empty custom emojis`
        );
      }
      const norm = normalizeOptions({ preset: spec.id });
      assert.equal(norm.pattern, spec.pattern);
      assert.equal(norm.shape, spec.shape);
    }

    // composePresets merges cleanly without mutating inputs
    const base = allPresets[0];
    const origCount = base.options.count;
    const composed = composePresets(base, { count: 77, glow: 8 });
    assert.equal(composed.count, 77);
    assert.equal(composed.glow, 8);
    assert.equal(base.options.count, origCount, 'composePresets must not mutate input preset');
  });
});
