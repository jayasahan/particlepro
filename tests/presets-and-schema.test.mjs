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
  it('ships 264 presets across all 12 populated categories (42 design-languages, 24 typography-text, 18 donghua-xianxia, 12 matrix-code) with 100% unique kebab-case IDs and display names', () => {
    assert.ok(allPresets.length >= 264, `expected >= 264 presets, got ${allPresets.length}`);
    assert.equal(allPresets.length, 264, `expected exact preset count 264, got ${allPresets.length}`);
    assert.equal(presetCategories.length, 12, 'expected 12 preset categories');

    const categoryIds = presetCategories.map((c) => c.id);
    assert.deepEqual(categoryIds, EXPECTED_CATEGORIES);
    assert.equal(
      getPresetsByCategory('design-languages').length,
      42,
      'expected exactly 42 presets in design-languages category'
    );
    assert.equal(
      getPresetsByCategory('typography-text').length,
      24,
      'expected exactly 24 presets in typography-text category'
    );
    assert.equal(
      getPresetsByCategory('donghua-xianxia').length,
      18,
      'expected exactly 18 presets in donghua-xianxia category'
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

  it('registers all 264 presets and validates every preset via normalizeOptions() + finite pattern evaluation with zero throws', () => {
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

    assert.equal(schema.$defs.PatternName.enum.length, 41, 'schema PatternName must have 41 values');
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
    assert.equal(schema.$defs.ParticleShape.enum.length, 16, 'schema ParticleShape must have 16 values');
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
    assert.equal(schema.$defs.PresetCategory.enum.length, 12, 'schema PresetCategory must have 12 values');
    assert.deepEqual(
      schema.$defs.PresetCategory.enum,
      presetCategories.map((c) => c.id),
      'schema PresetCategory enum must match presetCategories 1:1'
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

    // composePresets merges cleanly without mutating inputs
    const base = allPresets[0];
    const origCount = base.options.count;
    const composed = composePresets(base, { count: 77, glow: 8 });
    assert.equal(composed.count, 77);
    assert.equal(composed.glow, 8);
    assert.equal(base.options.count, origCount, 'composePresets must not mutate input preset');
  });
});
