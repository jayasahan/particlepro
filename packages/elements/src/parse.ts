import {
  blendModes,
  builtinShapeTargets,
  designStyles,
  interactions,
  renderers,
  shapeModes,
  shapes,
  textModes,
  type AttachLayer,
  type AttachOptions,
  type AttachTrigger,
  type BlendMode,
  type BuiltinShapeTarget,
  type DesignStyle,
  type InteractionMode,
  type LinksOptions,
  type OverflowMode,
  type ParticleOptions,
  type ParticleShape,
  type PatternName,
  type RendererKind,
  type ShapeMode,
  type TextMode,
} from '@particlepro/core';

const VALID_DESIGN_STYLES: ReadonlySet<DesignStyle> = new Set(designStyles);

const VALID_SHAPES: ReadonlySet<ParticleShape> = new Set(shapes);

const VALID_INTERACTION_MODES: ReadonlySet<InteractionMode> = new Set(interactions);

const VALID_BLEND_MODES: ReadonlySet<BlendMode> = new Set(blendModes);

const VALID_RENDERERS: ReadonlySet<RendererKind> = new Set(renderers);

const VALID_TEXT_MODES: ReadonlySet<TextMode> = new Set(textModes);

const VALID_SHAPE_TARGETS: ReadonlySet<BuiltinShapeTarget> = new Set(builtinShapeTargets);

const VALID_SHAPE_MODES: ReadonlySet<ShapeMode> = new Set(shapeModes);

const VALID_LAYERS: ReadonlySet<AttachLayer> = new Set([
  'background',
  'foreground',
  'overlay',
  'border',
]);

const VALID_TRIGGERS: ReadonlySet<AttachTrigger> = new Set([
  'always',
  'hover',
  'click',
  'focus',
  'visible',
  'scroll',
]);

const VALID_OVERFLOWS: ReadonlySet<OverflowMode> = new Set(['clip', 'bleed']);

export function parseNumber(value: string | null): number | undefined {
  if (value === null) return undefined;
  const trimmed = value.trim();
  if (trimmed === '') return undefined;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function parseBoolean(value: string | null): boolean | undefined {
  if (value === null) return undefined;
  const trimmed = value.trim().toLowerCase();
  if (trimmed === '' || trimmed === 'true' || trimmed === '1' || trimmed === 'yes' || trimmed === 'on') {
    return true;
  }
  if (trimmed === 'false' || trimmed === '0' || trimmed === 'no' || trimmed === 'off') {
    return false;
  }
  return undefined;
}

/**
 * Splits a CSS color list on top-level commas, preserving commas inside
 * `rgb(...)`, `rgba(...)`, `hsl(...)`, `oklch(...)`, and `var(--x, fallback)`.
 */
export function parseColors(value: string | null): string[] | undefined {
  if (value === null) return undefined;
  const trimmed = value.trim();
  if (trimmed === '') return undefined;

  if (trimmed.startsWith('[')) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        const colors = parsed
          .filter((item): item is string => typeof item === 'string')
          .map((item) => item.trim())
          .filter((item) => item.length > 0);
        return colors.length > 0 ? colors : undefined;
      }
    } catch {
      // Fall through to comma-separated parsing.
    }
  }

  const colors: string[] = [];
  let depth = 0;
  let current = '';

  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i]!;
    if (ch === '(') {
      depth += 1;
      current += ch;
    } else if (ch === ')') {
      depth = Math.max(0, depth - 1);
      current += ch;
    } else if (ch === ',' && depth === 0) {
      const token = current.trim();
      if (token.length > 0) colors.push(token);
      current = '';
    } else {
      current += ch;
    }
  }

  const tail = current.trim();
  if (tail.length > 0) colors.push(tail);

  return colors.length > 0 ? colors : undefined;
}

export function parseLinks(value: string | null): boolean | Partial<LinksOptions> | undefined {
  if (value === null) return undefined;
  const trimmed = value.trim();
  if (trimmed === '') return true;

  const boolVal = parseBoolean(trimmed);
  if (boolVal !== undefined) return boolVal;

  const numVal = parseNumber(trimmed);
  if (numVal !== undefined) {
    return numVal > 0 ? { enabled: true, distance: numVal } : false;
  }

  if (trimmed.startsWith('{')) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const record = parsed as Record<string, unknown>;
        const links: Partial<LinksOptions> = {};
        if (typeof record.enabled === 'boolean') links.enabled = record.enabled;
        if (typeof record.distance === 'number' && Number.isFinite(record.distance)) {
          links.distance = record.distance;
        }
        if (typeof record.opacity === 'number' && Number.isFinite(record.opacity)) {
          links.opacity = record.opacity;
        }
        if (typeof record.width === 'number' && Number.isFinite(record.width)) {
          links.width = record.width;
        }
        return links;
      }
    } catch {
      return undefined;
    }
  }

  return undefined;
}

export function parseSeed(value: string | null): number | null | undefined {
  if (value === null) return undefined;
  const trimmed = value.trim().toLowerCase();
  if (trimmed === '' || trimmed === 'null' || trimmed === 'none') return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : undefined;
}

export function parseDesignStyle(value: string | null): DesignStyle | undefined {
  if (value === null) return undefined;
  const normalized = value.trim().toLowerCase() as DesignStyle;
  return VALID_DESIGN_STYLES.has(normalized) ? normalized : undefined;
}

export function parseShape(value: string | null): ParticleShape | undefined {
  if (value === null) return undefined;
  const normalized = value.trim().toLowerCase() as ParticleShape;
  return VALID_SHAPES.has(normalized) ? normalized : undefined;
}

export function parseInteractionMode(value: string | null): InteractionMode | undefined {
  if (value === null) return undefined;
  const normalized = value.trim().toLowerCase() as InteractionMode;
  return VALID_INTERACTION_MODES.has(normalized) ? normalized : undefined;
}

export function parseBlendMode(value: string | null): BlendMode | undefined {
  if (value === null) return undefined;
  const normalized = value.trim().toLowerCase() as BlendMode;
  return VALID_BLEND_MODES.has(normalized) ? normalized : undefined;
}

export function parseRenderer(value: string | null): RendererKind | undefined {
  if (value === null) return undefined;
  const normalized = value.trim().toLowerCase() as RendererKind;
  return VALID_RENDERERS.has(normalized) ? normalized : undefined;
}

export function parseLayer(value: string | null): AttachLayer | undefined {
  if (value === null) return undefined;
  const normalized = value.trim().toLowerCase() as AttachLayer;
  return VALID_LAYERS.has(normalized) ? normalized : undefined;
}

export function parseTrigger(value: string | null): AttachTrigger | undefined {
  if (value === null) return undefined;
  const normalized = value.trim().toLowerCase() as AttachTrigger;
  return VALID_TRIGGERS.has(normalized) ? normalized : undefined;
}

export function parseOverflow(value: string | null): OverflowMode | undefined {
  if (value === null) return undefined;
  const normalized = value.trim().toLowerCase() as OverflowMode;
  return VALID_OVERFLOWS.has(normalized) ? normalized : undefined;
}

export function parseText(value: string | null): string | string[] | undefined {
  if (value === null) return undefined;
  const trimmed = value.trim();
  if (trimmed === '') return undefined;
  if (trimmed.includes('|')) {
    const parts = trimmed
      .split('|')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    return parts.length > 0 ? parts : undefined;
  }
  return trimmed;
}

export function parseTextMode(value: string | null): TextMode | undefined {
  if (value === null) return undefined;
  const normalized = value.trim().toLowerCase() as TextMode;
  return VALID_TEXT_MODES.has(normalized) ? normalized : undefined;
}

export function parseShapeTarget(value: string | null): BuiltinShapeTarget | undefined {
  if (value === null) return undefined;
  const normalized = value.trim().toLowerCase() as BuiltinShapeTarget;
  return VALID_SHAPE_TARGETS.has(normalized) ? normalized : undefined;
}

export function parseShapeMode(value: string | null): ShapeMode | undefined {
  if (value === null) return undefined;
  const normalized = value.trim().toLowerCase() as ShapeMode;
  return VALID_SHAPE_MODES.has(normalized) ? normalized : undefined;
}

export function parseMorphSequence(value: string | null): string[] | undefined {
  if (value === null) return undefined;
  const trimmed = value.trim();
  if (trimmed === '') return undefined;
  if (trimmed.startsWith('[')) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        const list = parsed
          .filter((item): item is string => typeof item === 'string')
          .map((item) => item.trim())
          .filter((item) => item.length > 0);
        return list.length > 0 ? list : undefined;
      }
    } catch {
      // Fall through to pipe-delimited parsing.
    }
  }
  const parts = trimmed
    .split('|')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  return parts.length > 0 ? parts : undefined;
}

export function parseMorphProgress(value: string | null): number | null | undefined {
  if (value === null) return undefined;
  const trimmed = value.trim().toLowerCase();
  if (trimmed === '' || trimmed === 'null' || trimmed === 'auto' || trimmed === 'none') {
    return null;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function parseEmojis(value: string | null): string[] | undefined {
  if (value === null) return undefined;
  const trimmed = value.trim();
  if (trimmed === '') return undefined;

  if (trimmed.startsWith('[')) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        const list = parsed
          .filter((item): item is string => typeof item === 'string')
          .map((item) => item.trim())
          .filter((item) => item.length > 0);
        return list.length > 0 ? list : undefined;
      }
    } catch {
      // Fall through to delimiter parsing.
    }
  }

  const parts = trimmed
    .split(/[,|\s]+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
  return parts.length > 0 ? parts : undefined;
}

export function parseElementAttributes(el: Element): ParticleOptions & {
  paused?: boolean;
  layer?: AttachLayer;
  trigger?: AttachTrigger;
} {
  const opts: ParticleOptions & {
    paused?: boolean;
    layer?: AttachLayer;
    trigger?: AttachTrigger;
  } = {};

  const preset = el.getAttribute('preset')?.trim();
  if (preset) opts.preset = preset;

  const pattern = el.getAttribute('pattern')?.trim();
  if (pattern) opts.pattern = pattern as PatternName;

  const designStyle = parseDesignStyle(el.getAttribute('design-style'));
  if (designStyle !== undefined) opts.style = designStyle;

  const shape = parseShape(el.getAttribute('shape'));
  if (shape !== undefined) opts.shape = shape;

  const count = parseNumber(el.getAttribute('count'));
  if (count !== undefined) opts.count = count;

  const speed = parseNumber(el.getAttribute('speed'));
  if (speed !== undefined) opts.speed = speed;

  const size = parseNumber(el.getAttribute('size'));
  if (size !== undefined) opts.size = size;

  const opacity = parseNumber(el.getAttribute('opacity'));
  if (opacity !== undefined) opts.opacity = opacity;

  const colors = parseColors(el.getAttribute('colors'));
  if (colors !== undefined) opts.colors = colors;

  const background = el.getAttribute('background')?.trim();
  if (background) opts.background = background;

  const blendMode = parseBlendMode(el.getAttribute('blend-mode'));
  if (blendMode !== undefined) opts.blendMode = blendMode;

  const glow = parseNumber(el.getAttribute('glow'));
  if (glow !== undefined) opts.glow = glow;

  const trail = parseNumber(el.getAttribute('trail'));
  if (trail !== undefined) opts.trail = trail;

  const links = parseLinks(el.getAttribute('links'));
  if (links !== undefined) opts.links = links;

  const spread = parseNumber(el.getAttribute('spread'));
  if (spread !== undefined) opts.spread = spread;

  const rotation = parseNumber(el.getAttribute('rotation'));
  if (rotation !== undefined) opts.rotation = rotation;

  const perspective = parseNumber(el.getAttribute('perspective'));
  if (perspective !== undefined) opts.perspective = perspective;

  const interaction = parseNumber(el.getAttribute('interaction'));
  if (interaction !== undefined) opts.interaction = interaction;

  const interactionMode = parseInteractionMode(el.getAttribute('interaction-mode'));
  if (interactionMode !== undefined) opts.interactionMode = interactionMode;

  const interactionStrength = parseNumber(el.getAttribute('interaction-strength'));
  if (interactionStrength !== undefined) opts.interactionStrength = interactionStrength;

  const renderer = parseRenderer(el.getAttribute('renderer'));
  if (renderer !== undefined) opts.renderer = renderer;

  const text = parseText(el.getAttribute('text'));
  if (text !== undefined) opts.text = text;

  const textFont = el.getAttribute('text-font')?.trim();
  if (textFont) opts.textFont = textFont;

  const textWeight = el.getAttribute('text-weight')?.trim();
  if (textWeight) opts.textWeight = textWeight;

  const textMode = parseTextMode(el.getAttribute('text-mode'));
  if (textMode !== undefined) opts.textMode = textMode;

  const textSpring = parseNumber(el.getAttribute('text-spring'));
  if (textSpring !== undefined) opts.textSpring = textSpring;

  const textInterval = parseNumber(el.getAttribute('text-interval'));
  if (textInterval !== undefined) opts.textInterval = textInterval;

  const shapeTarget = parseShapeTarget(el.getAttribute('shape-target'));
  if (shapeTarget !== undefined) opts.shapeTarget = shapeTarget;

  const shapePath = el.getAttribute('shape-path');
  if (shapePath !== null) opts.shapePath = shapePath;

  const shapeMode = parseShapeMode(el.getAttribute('shape-mode'));
  if (shapeMode !== undefined) opts.shapeMode = shapeMode;

  const textDepth = parseNumber(el.getAttribute('text-depth'));
  if (textDepth !== undefined) opts.textDepth = textDepth;

  const tiltX = parseNumber(el.getAttribute('tilt-x'));
  if (tiltX !== undefined) opts.tiltX = tiltX;

  const morphSequence = parseMorphSequence(el.getAttribute('morph-sequence'));
  if (morphSequence !== undefined) opts.morphSequence = morphSequence;

  const morphProgress = parseMorphProgress(el.getAttribute('morph-progress'));
  if (morphProgress !== undefined) opts.morphProgress = morphProgress;

  const emojis = parseEmojis(el.getAttribute('emojis'));
  if (emojis !== undefined) opts.emojis = emojis;

  const seed = parseSeed(el.getAttribute('seed'));
  if (seed !== undefined) opts.seed = seed;

  const paused = parseBoolean(el.getAttribute('paused'));
  if (paused !== undefined) opts.paused = paused;

  const respectReducedMotion = parseBoolean(el.getAttribute('respect-reduced-motion'));
  if (respectReducedMotion !== undefined) opts.respectReducedMotion = respectReducedMotion;

  const layer = parseLayer(el.getAttribute('layer'));
  if (layer !== undefined) opts.layer = layer;

  const trigger = parseTrigger(el.getAttribute('trigger'));
  if (trigger !== undefined) opts.trigger = trigger;

  return opts;
}

const DECLARATIVE_JSON_ALLOWLIST = new Set<string>([
  'preset', 'pattern', 'style', 'shape', 'count', 'speed', 'size', 'sizeVariation',
  'opacity', 'colors', 'background', 'gravity', 'turbulence', 'spread', 'trail',
  'glow', 'blendMode', 'perspective', 'rotation', 'interaction', 'interactionMode',
  'interactionStrength', 'links', 'maxFps', 'adaptiveFps', 'pixelRatio',
  'autoPauseOffscreen', 'respectReducedMotion', 'renderer', 'seed', 'paused',
  'autoStart', 'text', 'textFont', 'textWeight', 'textMode', 'textSpring',
  'textInterval', 'shapeTarget', 'shapePath', 'shapeMode', 'textDepth', 'tiltX',
  'morphSequence', 'morphProgress', 'emojis', 'layer', 'trigger', 'overflow',
  'zIndex', 'bleedPadding', 'burstDuration',
]);

export function parseDeclarativeAttributes(el: Element): AttachOptions {
  const opts: AttachOptions = {};

  const primary = el.getAttribute('data-particles')?.trim() ?? '';
  if (primary.startsWith('{')) {
    try {
      const parsed: unknown = JSON.parse(primary);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const record = parsed as Record<string, unknown>;
        for (const key of Object.keys(record)) {
          if (DECLARATIVE_JSON_ALLOWLIST.has(key)) {
            (opts as Record<string, unknown>)[key] = record[key];
          }
        }
      }
    } catch {
      // Ignore malformed JSON and continue reading individual data-particles-* attributes.
    }
  } else if (primary.length > 0 && primary !== 'true') {
    opts.preset = primary;
  }

  const presetOverride = el.getAttribute('data-particles-preset')?.trim();
  if (presetOverride) opts.preset = presetOverride;

  const pattern = el.getAttribute('data-particles-pattern')?.trim();
  if (pattern) opts.pattern = pattern as PatternName;

  const designStyle = parseDesignStyle(
    el.getAttribute('data-particles-style') ??
      el.getAttribute('data-particles-design-style')
  );
  if (designStyle !== undefined) opts.style = designStyle;

  const shape = parseShape(el.getAttribute('data-particles-shape'));
  if (shape !== undefined) opts.shape = shape;

  const layer = parseLayer(el.getAttribute('data-particles-layer'));
  if (layer !== undefined) opts.layer = layer;

  const trigger = parseTrigger(el.getAttribute('data-particles-trigger'));
  if (trigger !== undefined) opts.trigger = trigger;

  const overflow = parseOverflow(el.getAttribute('data-particles-overflow'));
  if (overflow !== undefined) opts.overflow = overflow;

  const count = parseNumber(el.getAttribute('data-particles-count'));
  if (count !== undefined) opts.count = count;

  const speed = parseNumber(el.getAttribute('data-particles-speed'));
  if (speed !== undefined) opts.speed = speed;

  const size = parseNumber(el.getAttribute('data-particles-size'));
  if (size !== undefined) opts.size = size;

  const opacity = parseNumber(el.getAttribute('data-particles-opacity'));
  if (opacity !== undefined) opts.opacity = opacity;

  const colors = parseColors(el.getAttribute('data-particles-colors'));
  if (colors !== undefined) opts.colors = colors;

  const background = el.getAttribute('data-particles-background')?.trim();
  if (background) opts.background = background;

  const blendMode = parseBlendMode(el.getAttribute('data-particles-blend-mode'));
  if (blendMode !== undefined) opts.blendMode = blendMode;

  const glow = parseNumber(el.getAttribute('data-particles-glow'));
  if (glow !== undefined) opts.glow = glow;

  const trail = parseNumber(el.getAttribute('data-particles-trail'));
  if (trail !== undefined) opts.trail = trail;

  const links = parseLinks(el.getAttribute('data-particles-links'));
  if (links !== undefined) opts.links = links;

  const spread = parseNumber(el.getAttribute('data-particles-spread'));
  if (spread !== undefined) opts.spread = spread;

  const rotation = parseNumber(el.getAttribute('data-particles-rotation'));
  if (rotation !== undefined) opts.rotation = rotation;

  const perspective = parseNumber(el.getAttribute('data-particles-perspective'));
  if (perspective !== undefined) opts.perspective = perspective;

  const interaction = parseNumber(el.getAttribute('data-particles-interaction'));
  if (interaction !== undefined) opts.interaction = interaction;

  const modeAttr =
    el.getAttribute('data-particles-interaction-mode') ??
    el.getAttribute('data-particles-mode');
  const interactionMode = parseInteractionMode(modeAttr);
  if (interactionMode !== undefined) opts.interactionMode = interactionMode;

  const interactionStrength = parseNumber(el.getAttribute('data-particles-interaction-strength'));
  if (interactionStrength !== undefined) opts.interactionStrength = interactionStrength;

  const renderer = parseRenderer(el.getAttribute('data-particles-renderer'));
  if (renderer !== undefined) opts.renderer = renderer;

  const text = parseText(el.getAttribute('data-particles-text'));
  if (text !== undefined) opts.text = text;

  const textFont = el.getAttribute('data-particles-text-font')?.trim();
  if (textFont) opts.textFont = textFont;

  const textWeight = el.getAttribute('data-particles-text-weight')?.trim();
  if (textWeight) opts.textWeight = textWeight;

  const textMode = parseTextMode(el.getAttribute('data-particles-text-mode'));
  if (textMode !== undefined) opts.textMode = textMode;

  const textSpring = parseNumber(el.getAttribute('data-particles-text-spring'));
  if (textSpring !== undefined) opts.textSpring = textSpring;

  const textInterval = parseNumber(el.getAttribute('data-particles-text-interval'));
  if (textInterval !== undefined) opts.textInterval = textInterval;

  const shapeTarget = parseShapeTarget(el.getAttribute('data-particles-shape-target'));
  if (shapeTarget !== undefined) opts.shapeTarget = shapeTarget;

  const shapePath = el.getAttribute('data-particles-shape-path');
  if (shapePath !== null) opts.shapePath = shapePath;

  const shapeMode = parseShapeMode(el.getAttribute('data-particles-shape-mode'));
  if (shapeMode !== undefined) opts.shapeMode = shapeMode;

  const textDepth = parseNumber(el.getAttribute('data-particles-text-depth'));
  if (textDepth !== undefined) opts.textDepth = textDepth;

  const tiltX = parseNumber(el.getAttribute('data-particles-tilt-x'));
  if (tiltX !== undefined) opts.tiltX = tiltX;

  const morphSequence = parseMorphSequence(el.getAttribute('data-particles-morph-sequence'));
  if (morphSequence !== undefined) opts.morphSequence = morphSequence;

  const morphProgress = parseMorphProgress(el.getAttribute('data-particles-morph-progress'));
  if (morphProgress !== undefined) opts.morphProgress = morphProgress;

  const emojis = parseEmojis(el.getAttribute('data-particles-emojis'));
  if (emojis !== undefined) opts.emojis = emojis;

  const seed = parseSeed(el.getAttribute('data-particles-seed'));
  if (seed !== undefined) opts.seed = seed;

  const respectReducedMotion = parseBoolean(
    el.getAttribute('data-particles-respect-reduced-motion')
  );
  if (respectReducedMotion !== undefined) opts.respectReducedMotion = respectReducedMotion;

  const zIndex = parseNumber(el.getAttribute('data-particles-z-index'));
  if (zIndex !== undefined) opts.zIndex = zIndex;

  const bleedPadding = parseNumber(el.getAttribute('data-particles-bleed-padding'));
  if (bleedPadding !== undefined) opts.bleedPadding = bleedPadding;

  const burstDuration = parseNumber(el.getAttribute('data-particles-burst-duration'));
  if (burstDuration !== undefined) opts.burstDuration = burstDuration;

  return opts;
}
