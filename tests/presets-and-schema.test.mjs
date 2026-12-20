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
  it('ships 400 presets across all 13 populated categories (49 design-languages, 29 shapes-3d, 27 typography-text, 39 donghua-xianxia, 20 matrix-code) with 100% unique kebab-case IDs and display names', () => {
    assert.ok(allPresets.length >= 400, `expected >= 400 presets, got ${allPresets.length}`);
    assert.equal(allPresets.length, 400, `expected exact preset count 400, got ${allPresets.length}`);
    assert.equal(presetCategories.length, 13, 'expected 13 preset categories');

    const categoryIds = presetCategories.map((c) => c.id);
    assert.deepEqual(categoryIds, EXPECTED_CATEGORIES);
    assert.equal(
      getPresetsByCategory('design-languages').length,
      49,
      'expected exactly 49 presets in design-languages category'
    );
    assert.equal(
      getPresetsByCategory('shapes-3d').length,
      29,
      'expected exactly 29 presets in shapes-3d category'
    );
    assert.equal(
      getPresetsByCategory('typography-text').length,
      27,
      'expected exactly 27 presets in typography-text category'
    );
    assert.equal(
      getPresetsByCategory('donghua-xianxia').length,
      39,
      'expected exactly 39 presets in donghua-xianxia category'
    );
    assert.equal(
      getPresetsByCategory('matrix-code').length,
      20,
      'expected exactly 20 presets in matrix-code category'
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

  it('registers all 400 presets and validates every preset via normalizeOptions() + finite pattern evaluation with zero throws', () => {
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

    assert.equal(schema.$defs.PatternName.enum.length, 100, 'schema PatternName must have 100 values');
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

    // Donghua Xianxia expansion presets (pre-v1.5.0)
    const expectedDonghuaExpansion = [
      { id: 'crimson-ink-realm', pattern: 'ink-scroll-wash' },
      { id: 'xuan-paper-ink-veil', pattern: 'ink-scroll-wash' },
      { id: 'gold-devouring-swarm', pattern: 'gold-devouring-bugs' },
      { id: 'jade-spirit-beetles', pattern: 'gold-devouring-bugs' },
      { id: 'yin-yang-twin-flame', pattern: 'yin-yang-spiral' },
      { id: 'taiji-obsidian-gold', pattern: 'yin-yang-spiral' },
      { id: 'sakura-yin-yang-spiral', pattern: 'sakura-yin-yang' },
      { id: 'sakura-yin-yang-paper', pattern: 'sakura-yin-yang' },
      { id: 'azure-lotus-petal-vortex', pattern: 'sakura-yin-yang' },
      { id: 'golden-summoning-circle', pattern: 'summoning-formation' },
      { id: 'celestial-pentagram-seal', pattern: 'summoning-formation' },
      { id: 'heaven-transforming-dome', pattern: 'summoning-formation' },
      { id: 'celestial-frost-formation', pattern: 'summoning-formation' },
      { id: 'ancient-seal-script-wall', pattern: 'seal-script-wall' },
      { id: 'heavenly-sword-rain', pattern: 'sword-rain' },
      { id: 'tribulation-lightning-net', pattern: 'lightning-network' },
      { id: 'spirit-sword-guardian-ring', pattern: 'spirit-sword-orbit' },
      { id: 'pure-lotus-demon-flame', pattern: 'lotus-flame-array' },
      { id: 'moonlit-spirit-bubbles', pattern: 'moonlit-bubbles' },
    ];
    for (const spec of expectedDonghuaExpansion) {
      const p = getPreset(spec.id);
      assert.ok(p, `expected getPreset("${spec.id}") to exist`);
      assert.equal(p.category, 'donghua-xianxia', `${spec.id} must be in donghua-xianxia`);
      assert.equal(p.options.pattern, spec.pattern, `${spec.id} pattern mismatch`);
    }

    // Multi-category expansion presets (pre-v1.5.0)
    const expectedMultiCategoryExpansion = [
      { id: 'ascii-plasma-wave', category: 'matrix-code', pattern: 'ascii-plasma' },
      { id: 'amber-crt-plasma', category: 'matrix-code', pattern: 'ascii-plasma' },
      { id: 'swiss-ascii-field', category: 'matrix-code', pattern: 'ascii-plasma' },
      { id: 'silk-ribbon-horizon', category: 'ambient', pattern: 'silk-ribbons' },
      { id: 'pearl-silk-editorial', category: 'ambient', pattern: 'silk-ribbons' },
      { id: 'gargantua-black-hole', category: 'cosmic-3d', pattern: 'black-hole' },
      { id: 'void-pulsar-accretion', category: 'cosmic-3d', pattern: 'black-hole' },
      { id: 'thunderstorm-lightning', category: 'weather', pattern: 'storm-lightning' },
      { id: 'neon-storm-squall', category: 'weather', pattern: 'storm-lightning' },
      { id: 'prism-shatter-burst', category: 'ui-bursts', pattern: 'petal-shatter' },
      { id: 'golden-halo-pop', category: 'ui-bursts', pattern: 'petal-shatter' },
      { id: 'lissajous-oscillograph', category: 'geometric-cyber', pattern: 'lissajous-orbit' },
      { id: 'cyber-harmonic-mesh', category: 'geometric-cyber', pattern: 'lissajous-orbit' },
      { id: 'liquid-mercury-blobs', category: 'organic-fluid', pattern: 'metaball-drift' },
      { id: 'coral-lava-drift', category: 'organic-fluid', pattern: 'metaball-drift' },
      { id: 'glowing-sky-lanterns', category: 'festive', pattern: 'sky-lanterns' },
      { id: 'mid-autumn-ember-sky', category: 'festive', pattern: 'sky-lanterns' },
      { id: 'bento-beam-border', category: 'cursor-scroll', pattern: 'bento-border-glow' },
      { id: 'cursor-prism-lasso', category: 'cursor-scroll', pattern: 'bento-border-glow' },
      { id: 'bauhaus-kinetic-grid', category: 'design-languages', pattern: 'kinetic-halftone-wave' },
      { id: 'lorenz-strange-attractor', category: 'shapes-3d', pattern: 'strange-attractor' },
      { id: 'clifford-nebula-knot', category: 'shapes-3d', pattern: 'strange-attractor' },
      { id: 'orbital-text-carousel', category: 'typography-text', pattern: 'type-orbital-ring' },
    ];
    for (const spec of expectedMultiCategoryExpansion) {
      const p = getPreset(spec.id);
      assert.ok(p, `expected getPreset("${spec.id}") to exist`);
      assert.equal(p.category, spec.category, `${spec.id} category mismatch`);
      assert.equal(p.options.pattern, spec.pattern, `${spec.id} pattern mismatch`);
    }

    // Cinematic dust & realistic sparks presets (pre-v1.5.0)
    const expectedDustSparks = [
      { id: 'silver-stardust-veil', category: 'organic-fluid', pattern: 'stardust-veil' },
      { id: 'sapphire-dust-silk', category: 'organic-fluid', pattern: 'stardust-veil' },
      { id: 'golden-bokeh-dust', category: 'ambient', pattern: 'bokeh-dust' },
      { id: 'champagne-studio-dust', category: 'ambient', pattern: 'bokeh-dust' },
      { id: 'ember-debris-warp', category: 'cosmic-3d', pattern: 'warp-sparks' },
      { id: 'white-hot-sparkler', category: 'ui-bursts', pattern: 'hand-sparkler' },
      { id: 'cursor-gold-sparkler', category: 'cursor-scroll', pattern: 'hand-sparkler' },
      { id: 'golden-spark-cascade', category: 'festive', pattern: 'spark-cascade' },
    ];
    for (const spec of expectedDustSparks) {
      const p = getPreset(spec.id);
      assert.ok(p, `expected getPreset("${spec.id}") to exist`);
      assert.equal(p.category, spec.category, `${spec.id} category mismatch`);
      assert.equal(p.options.pattern, spec.pattern, `${spec.id} pattern mismatch`);
    }

    // Abstract generative & shader-style presets (pre-v1.5.0)
    const expectedAbstractPresets = [
      { id: 'cyber-wireframe-wave', category: 'geometric-cyber', pattern: 'wave-mesh-ribbon' },
      { id: 'cyan-op-art-warp', category: 'geometric-cyber', pattern: 'flow-halftone-field' },
      { id: 'cobalt-pixel-ring', category: 'geometric-cyber', pattern: 'radial-dot-tunnel' },
      { id: 'tangent-string-vortex', category: 'geometric-cyber', pattern: 'string-art-vortex' },
      { id: 'emerald-helix-wave', category: 'organic-fluid', pattern: 'wave-mesh-ribbon' },
      { id: 'ultraviolet-dot-ocean', category: 'organic-fluid', pattern: 'nebula-wave-dunes' },
      { id: 'arctic-terrain-dots', category: 'cosmic-3d', pattern: 'wave-mesh-ribbon' },
      { id: 'magenta-dune-field', category: 'cosmic-3d', pattern: 'nebula-wave-dunes' },
      { id: 'coral-voxel-wave', category: 'design-languages', pattern: 'voxel-heightfield' },
      { id: 'prism-spline-wave', category: 'design-languages', pattern: 'harmonic-line-wave' },
      { id: 'monochrome-dot-iris', category: 'design-languages', pattern: 'radial-dot-tunnel' },
      { id: 'violet-interference-dots', category: 'ambient', pattern: 'flow-halftone-field' },
      { id: 'emerald-depth-wave', category: 'ambient', pattern: 'emerald-bokeh-wave' },
      { id: 'chromatic-spoke-iris', category: 'festive', pattern: 'radial-dot-tunnel' },
    ];
    for (const spec of expectedAbstractPresets) {
      const p = getPreset(spec.id);
      assert.ok(p, `expected getPreset("${spec.id}") to exist`);
      assert.equal(p.category, spec.category, `${spec.id} category mismatch`);
      assert.equal(p.options.pattern, spec.pattern, `${spec.id} pattern mismatch`);
    }

    // Sculptural, hologram, plasma & quantum atomic presets (pre-v1.5.0)
    const expectedSculpturalPresets = [
      { id: 'spectral-audio-halo', category: 'geometric-cyber', pattern: 'audio-halo-ring' },
      { id: 'hologram-ai-bust', category: 'geometric-cyber', pattern: 'holo-bust' },
      { id: 'thermal-noise-sphere', category: 'cosmic-3d', pattern: 'noise-sphere' },
      { id: 'obsidian-static-sphere', category: 'cosmic-3d', pattern: 'noise-sphere' },
      { id: 'dual-plasma-orb', category: 'cosmic-3d', pattern: 'plasma-orb-shell' },
      { id: 'quantum-atom-orbital', category: 'cosmic-3d', pattern: 'atomic-orbital' },
      { id: 'velvet-fold-orb', category: 'shapes-3d', pattern: 'noise-sphere' },
      { id: 'whispered-stardust-silhouette', category: 'organic-fluid', pattern: 'stardust-release' },
      { id: 'cobalt-data-horizon', category: 'matrix-code', pattern: 'data-grid-plane' },
      { id: 'topographic-contour-wave', category: 'design-languages', pattern: 'contour-lines' },
      { id: 'monochrome-contour-paper', category: 'design-languages', pattern: 'contour-lines' },
      { id: 'swiss-coral-atom', category: 'design-languages', pattern: 'atomic-orbital' },
    ];
    for (const spec of expectedSculpturalPresets) {
      const p = getPreset(spec.id);
      assert.ok(p, `expected getPreset("${spec.id}") to exist`);
      assert.equal(p.category, spec.category, `${spec.id} category mismatch`);
      assert.equal(p.options.pattern, spec.pattern, `${spec.id} pattern mismatch`);
    }

    // Final 20 researched presets bringing library to 400 presets & 100 patterns
    const expectedTo400 = [
      { id: 'matrix-transparent-overlay', category: 'matrix-code', pattern: 'matrix-rain' },
      { id: 'matrix-ascii-hover-terminal', category: 'matrix-code', pattern: 'ascii-plasma' },
      { id: 'matrix-emerald-data-plane', category: 'matrix-code', pattern: 'data-grid-plane' },
      { id: 'matrix-scroll-telemetry', category: 'matrix-code', pattern: 'matrix-rain' },
      { id: 'text-orbital-swiss-paper', category: 'typography-text', pattern: 'type-orbital-ring' },
      { id: 'text-wave-liquid-glass', category: 'typography-text', pattern: 'text-wave' },
      { id: 'bento-focus-ring-emerald', category: 'ui-bursts', pattern: 'bento-border-glow' },
      { id: 'liquid-glass-tap-shatter', category: 'ui-bursts', pattern: 'petal-shatter' },
      { id: 'blueprint-click-ping', category: 'ui-bursts', pattern: 'shockwave' },
      { id: 'scroll-contour-parallax', category: 'cursor-scroll', pattern: 'contour-lines' },
      { id: 'cursor-neon-sparkler', category: 'cursor-scroll', pattern: 'hand-sparkler' },
      { id: 'ink-brush-pointer-ribbon', category: 'cursor-scroll', pattern: 'ink-brush' },
      { id: 'window-rain-overlay-glass', category: 'weather', pattern: 'window-rain' },
      { id: 'svg-heart-plushy', category: 'shapes-3d', pattern: 'svg-shape' },
      { id: 'svg-starburst-holo', category: 'shapes-3d', pattern: 'svg-shape' },
      { id: 'aurora-spark-cascade', category: 'festive', pattern: 'spark-cascade' },
      { id: 'dawn-pearl-bokeh-wave', category: 'ambient', pattern: 'emerald-bokeh-wave' },
      { id: 'sakura-medusa-drift', category: 'organic-fluid', pattern: 'jellyfish' },
      { id: 'voice-ai-audio-halo', category: 'geometric-cyber', pattern: 'audio-halo-ring' },
      { id: 'magnetosphere-dipole-flux', category: 'cosmic-3d', pattern: 'magnetic-dipole' },
    ];
    assert.equal(expectedTo400.length, 20);
    for (const spec of expectedTo400) {
      const p = getPreset(spec.id);
      assert.ok(p, `expected getPreset("${spec.id}") to exist`);
      assert.equal(p.category, spec.category, `${spec.id} category mismatch`);
      assert.equal(p.options.pattern, spec.pattern, `${spec.id} pattern mismatch`);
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
