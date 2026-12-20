import { is3dPattern, type ParticleOptions } from 'particlepro';
import {
  getPresetOverrides,
  isEmojiActive,
  isShape3DPattern,
  isTextPattern,
  toParticleOptions,
  type StudioConfig,
} from './state';

export type ExportTarget =
  | 'ai-agent'
  | 'vanilla'
  | 'cdn'
  | 'wc'
  | 'react'
  | 'vue'
  | 'svelte'
  | 'json';

export interface ExportTabMeta {
  id: ExportTarget;
  label: string;
  featured?: boolean;
  language: string;
}

export const PACKAGE_VERSION = '1.5.1';

export const EXPORT_TABS: readonly ExportTabMeta[] = [
  { id: 'ai-agent', label: 'Copy for AI Agent', featured: true, language: 'markdown' },
  { id: 'vanilla', label: 'Vanilla JS', language: 'typescript' },
  { id: 'cdn', label: 'CDN HTML', language: 'html' },
  { id: 'wc', label: 'Web Component', language: 'html' },
  { id: 'react', label: 'React', language: 'tsx' },
  { id: 'vue', label: 'Vue 3', language: 'vue' },
  { id: 'svelte', label: 'Svelte', language: 'svelte' },
  { id: 'json', label: 'JSON', language: 'json' },
];

function formatJsObject(obj: Record<string, unknown>, indent = 2): string {
  const pad = ' '.repeat(indent);
  const innerPad = ' '.repeat(indent + 2);
  const entries = Object.entries(obj).filter(([, v]) => v !== undefined);
  if (entries.length === 0) return '{}';
  const lines = entries.map(([key, value]) => {
    const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) ? key : JSON.stringify(key);
    return `${innerPad}${safeKey}: ${JSON.stringify(value)}`;
  });
  return `{\n${lines.join(',\n')},\n${pad}}`;
}

function hasTextOverride(overrides: Partial<ParticleOptions>): boolean {
  return (
    overrides.text !== undefined ||
    overrides.textFont !== undefined ||
    overrides.textWeight !== undefined ||
    overrides.textMode !== undefined ||
    overrides.textSpring !== undefined ||
    overrides.textInterval !== undefined
  );
}

function hasShape3DOverride(overrides: Partial<ParticleOptions>): boolean {
  return (
    overrides.shapeTarget !== undefined ||
    overrides.shapePath !== undefined ||
    overrides.shapeMode !== undefined ||
    overrides.textDepth !== undefined ||
    overrides.tiltX !== undefined ||
    overrides.morphSequence !== undefined ||
    overrides.morphProgress !== undefined
  );
}

function shouldEmitEmojis(config: StudioConfig, overrides: Partial<ParticleOptions>): boolean {
  return isEmojiActive(config) || overrides.emojis !== undefined;
}

function formatTextValue(text: readonly string[]): string | string[] {
  return text.length === 1 ? (text[0] ?? 'PARTICLEPRO') : [...text];
}

function formatAttrValue(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapePromptJson(value: unknown): string {
  return JSON.stringify(value, null, 2).replace(/```/g, '\\u0060\\u0060\\u0060');
}

function buildTextOptions(config: StudioConfig): Record<string, unknown> {
  return {
    text: formatTextValue(config.text),
    textMode: config.textMode,
    textFont: config.textFont,
    textWeight: config.textWeight,
    textSpring: Number(config.textSpring.toFixed(2)),
    textInterval: Number(config.textInterval.toFixed(1)),
  };
}

function buildShape3DOptions(config: StudioConfig): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (config.pattern === 'text-3d') {
    out.text = formatTextValue(config.text);
    out.textMode = config.textMode;
    out.textFont = config.textFont;
    out.textWeight = config.textWeight;
    out.textDepth = Number(config.textDepth.toFixed(2));
    out.tiltX = Number(config.tiltX.toFixed(2));
    out.textSpring = Number(config.textSpring.toFixed(2));
  } else if (config.pattern === 'svg-shape') {
    if (config.shapePath.trim()) {
      out.shapePath = config.shapePath.trim();
    } else {
      out.shapeTarget = config.shapeTarget;
    }
    out.shapeMode = config.shapeMode;
  } else if (config.pattern === 'shape-3d') {
    out.shapeTarget = config.shapeTarget;
    out.tiltX = Number(config.tiltX.toFixed(2));
  } else if (config.pattern === 'shape-morph') {
    out.morphSequence = [...config.morphSequence];
    if (config.morphProgress !== null) {
      out.morphProgress = Number(config.morphProgress.toFixed(3));
    }
    out.tiltX = Number(config.tiltX.toFixed(2));
  }
  return out;
}

function buildCompactAttachOptions(config: StudioConfig): Record<string, unknown> {
  const overrides = getPresetOverrides(config);
  const out: Record<string, unknown> = {};
  if (config.presetId) out.preset = config.presetId;
  if (config.style !== 'default' || overrides.style !== undefined) {
    out.style = config.style;
  }
  out.layer = config.layer;
  out.trigger = config.trigger;
  if (config.overflow === 'bleed') {
    out.overflow = 'bleed';
    out.bleedPadding = 44;
  } else {
    out.overflow = 'clip';
  }
  Object.assign(out, overrides);
  if (isTextPattern(config.pattern)) {
    Object.assign(out, buildTextOptions(config));
  }
  if (isShape3DPattern(config.pattern)) {
    Object.assign(out, buildShape3DOptions(config));
  }
  if (shouldEmitEmojis(config, overrides)) {
    out.emojis = [...config.emojis];
  }
  if (!('background' in out)) {
    out.background = config.background;
  }
  return out;
}

function needsWebGL(config: StudioConfig): boolean {
  return config.renderer === 'webgl' || (config.renderer === 'auto' && config.count >= 1000);
}

export function generateAgentChecklist(config: StudioConfig): string {
  const overrides = getPresetOverrides(config);
  const useWebGL = needsWebGL(config);
  const isText = isTextPattern(config.pattern);
  const isShape3D = isShape3DPattern(config.pattern);
  const includeText = isText || hasTextOverride(overrides);
  const includeShape3D = isShape3D || hasShape3DOverride(overrides);
  const includeEmojis = shouldEmitEmojis(config, overrides);

  const lines = [
    `## Phase 1 — Pre-Flight Inspection (Before Writing Code)`,
    `- [ ] Detect host stack & package manager (\`package.json\` -> React/Next.js, Vue/Nuxt, Svelte, Astro, or zero-build HTML/Django/Laravel/Rails/WordPress). Never introduce a bundler into a non-bundler site.`,
    `- [ ] Detect host surface theme (light vs. dark) and target element CSS (\`position\`, \`overflow\`, \`background\`, \`z-index\`). Ensure non-zero host dimensions.`,
    `- [ ] Install \`particlepro@${PACKAGE_VERSION}\` via the existing package manager, or load pinned CDN \`https://cdn.jsdelivr.net/npm/particlepro@${PACKAGE_VERSION}/dist/browser.global.js\` for zero-build sites.`,
    ``,
    `## Phase 2 — Implementation (Apply Verified Payload)`,
    config.presetId
      ? `- [ ] Register presets once before mounting in bundler builds: \`Particles.registerPresets(presetOptionsMap)\` from \`particlepro/presets\` (CDN \`browser.global.js\` auto-registers).`
      : `- [ ] Pass options directly to \`Particles.attach()\` or the matching framework adapter (\`particlepro/react\`, \`particlepro/vue\`, \`particlepro/svelte\`, \`particlepro/elements\`).`,
    `- [ ] Map Design Language (\`${config.style}\`) using the exact per-surface prop: \`style: "${config.style}"\` in JS/Vue/Svelte · \`designStyle="${config.style}"\` on React \`<ParticlePro>\` (never React CSS \`style\`) · \`design-style="${config.style}"\` on \`<particle-pro>\` · \`data-particles-style="${config.style}"\` in HTML.`,
    useWebGL
      ? `- [ ] Register opt-in WebGL2 GPU renderer before mounting: \`import { registerWebGLRenderer } from 'particlepro/webgl'; registerWebGLRenderer(Particles);\`.`
      : `- [ ] Use Canvas 2D (default) with \`autoPauseOffscreen: true\` and \`adaptiveFps: true\`.`,
    ...(includeEmojis
      ? [`- [ ] Pass custom \`emojis\` array in JS/React/Vue/Svelte or comma-separated \`emojis="..."\` / \`data-particles-emojis="..."\` in HTML.`]
      : []),
    ...(includeText || includeShape3D
      ? [`- [ ] For text/3D/SVG/morph targets, use pipe-delimited \`|\` strings in HTML attributes (\`text\`, \`morph-sequence\`) and keep \`shapePath\` pure SVG path \`d="..."\` syntax.`]
      : []),
    ...(config.overflow === 'bleed'
      ? [`- [ ] Preserve \`overflow: 'bleed'\` (\`bleedPadding: 44\`) and avoid \`overflow: hidden\` on the host container so sparks can escape rounded edges.`]
      : []),
    `- [ ] SSR & StrictMode safety: Add \`'use client'\` in Next.js App Router, never instantiate during SSR, and always call \`handle.destroy()\` on unmount.`,
    ``,
    `## Phase 3 — Verification (Confirm Before Finishing)`,
    `- [ ] Typecheck & build pass with zero \`particlepro\` import or option errors.`,
    `- [ ] Zero SSR hydration mismatches or \`window is not defined\` errors.`,
    `- [ ] Decorative canvas preserves \`aria-hidden="true"\`, \`pointer-events: none\`, \`respectReducedMotion: true\`, and \`background: 'transparent'\` over styled UI surfaces.`,
    `- [ ] Host interactive children (buttons/links/text) remain clickable and legible (\`position: relative; z-index: 1\` on \`layer: "${config.layer}"\`), with zero leaked canvases on unmount.`,
    ``,
    `## Phase 4 — Anti-Footguns (Never Do These)`,
    `- [ ] Never instantiate \`Particles\`, \`Particles.attach()\`, or \`Particles.burst()\` during SSR.`,
    `- [ ] Never omit \`Particles.registerPresets(presetOptionsMap)\` in bundler builds when referencing \`preset: '<id>'\`.`,
    `- [ ] Never pass a \`DesignStyle\` name into React's CSS \`style={...}\` prop or HTML \`style="..."\`.`,
    `- [ ] Never hand-roll \`<canvas>\` + \`ResizeObserver\` wrappers or disable \`respectReducedMotion: true\` without an explicit motion toggle.`,
  ];

  return lines.join('\n');
}

export function generateExportCode(target: ExportTarget, config: StudioConfig): string {
  const fullOptions = toParticleOptions(config);
  const attachObj = buildCompactAttachOptions(config);
  const useWebGL = needsWebGL(config);
  const is3d = is3dPattern(config.pattern);
  const isText = isTextPattern(config.pattern);
  const isShape3D = isShape3DPattern(config.pattern);

  switch (target) {
    case 'ai-agent': {
      const origin =
        typeof window !== 'undefined' && window.location.origin.startsWith('http')
          ? window.location.origin
          : 'https://particlepro.vercel.app';
      const overrides = getPresetOverrides(config);
      const includeText = isText || hasTextOverride(overrides);
      const includeShape3D = isShape3D || hasShape3DOverride(overrides);
      const includeEmojis = shouldEmitEmojis(config, overrides);

      const payload = {
        library: `particlepro@${PACKAGE_VERSION}`,
        ...(config.presetId ? { preset: config.presetId } : {}),
        layer: config.layer,
        trigger: config.trigger,
        overflow: config.overflow,
        ...(config.overflow === 'bleed' ? { bleedPadding: 44 } : {}),
        options: {
          ...overrides,
          pattern: config.pattern,
          style: config.style,
          shape: config.shape,
          ...(includeEmojis ? { emojis: [...config.emojis] } : {}),
          count: Math.round(config.count),
          colors: config.colors,
          background: config.background,
          renderer: config.renderer,
          ...(includeText ? buildTextOptions(config) : {}),
          ...(includeShape3D ? buildShape3DOptions(config) : {}),
          ...(is3d
            ? {
                rotation: Number(config.rotation.toFixed(2)),
                perspective: Math.round(config.perspective),
              }
            : {}),
          respectReducedMotion: config.respectReducedMotion,
        },
      };

      const lines = [
        `Add a ParticlePro (\`particlepro@${PACKAGE_VERSION}\`) UI particle effect to my target element using the verified configuration below.`,
        ``,
        `## Agent Contract & Reference Docs`,
        `- Universal Agent Contract: ${origin}/AGENTS.md`,
        `- Skill Playbook: ${origin}/SKILL.md`,
        `- LLM Docs Index: ${origin}/llms.txt`,
        `- JSON Schema: ${origin}/preset.schema.json`,
        ``,
        `## ParticlePro Studio Payload`,
        '```json',
        escapePromptJson(payload),
        '```',
        ``,
        generateAgentChecklist(config),
      ];

      return lines.join('\n');
    }

    case 'vanilla': {
      const imports = [`import { Particles } from 'particlepro';`];
      const boot: string[] = [];

      if (config.presetId) {
        imports.push(`import { presetOptionsMap } from 'particlepro/presets';`);
        boot.push(`Particles.registerPresets(presetOptionsMap);`);
      }
      if (useWebGL) {
        imports.push(`import { registerWebGLRenderer } from 'particlepro/webgl';`);
        boot.push(`registerWebGLRenderer(Particles);`);
      }

      return [
        ...imports,
        ...(boot.length ? ['', ...boot] : []),
        '',
        `const handle = Particles.attach('#target-element', ${formatJsObject(attachObj, 0)});`,
        '',
        `// Clean up on unmount / route change`,
        `// handle.destroy();`,
      ].join('\n');
    }

    case 'cdn': {
      const overrides = getPresetOverrides(config);
      const attrs: string[] = [];
      if (config.presetId) {
        attrs.push(`  data-particles="${config.presetId}"`);
      } else {
        attrs.push(
          `  data-particles='${JSON.stringify({
            pattern: config.pattern,
            style: config.style,
            shape: config.shape,
            count: Math.round(config.count),
          })}'`
        );
      }
      if (config.style !== 'default' || overrides.style !== undefined) {
        attrs.push(`  data-particles-style="${config.style}"`);
      }
      attrs.push(`  data-particles-layer="${config.layer}"`);
      attrs.push(`  data-particles-trigger="${config.trigger}"`);
      if (config.overflow === 'bleed') {
        attrs.push(`  data-particles-overflow="bleed"`);
        attrs.push(`  data-particles-bleed-padding="44"`);
      }
      attrs.push(`  data-particles-background="${config.background}"`);
      if (overrides.pattern !== undefined && config.presetId) {
        attrs.push(`  data-particles-pattern="${overrides.pattern}"`);
      }
      if (overrides.shape !== undefined && config.presetId) {
        attrs.push(`  data-particles-shape="${overrides.shape}"`);
      }
      if (overrides.count !== undefined) attrs.push(`  data-particles-count="${overrides.count}"`);
      if (overrides.speed !== undefined) attrs.push(`  data-particles-speed="${overrides.speed}"`);
      if (overrides.colors) attrs.push(`  data-particles-colors="${overrides.colors.join(',')}"`);
      if (overrides.renderer) attrs.push(`  data-particles-renderer="${overrides.renderer}"`);
      if (overrides.interactionMode) {
        attrs.push(`  data-particles-interaction-mode="${overrides.interactionMode}"`);
      }
      if (shouldEmitEmojis(config, overrides)) {
        attrs.push(`  data-particles-emojis="${formatAttrValue(config.emojis.join(','))}"`);
      }
      if (isText || config.pattern === 'text-3d' || hasTextOverride(overrides)) {
        attrs.push(`  data-particles-text="${formatAttrValue(config.text.join(' | '))}"`);
        attrs.push(`  data-particles-text-mode="${config.textMode}"`);
        attrs.push(`  data-particles-text-font="${formatAttrValue(config.textFont)}"`);
        attrs.push(`  data-particles-text-weight="${config.textWeight}"`);
        attrs.push(`  data-particles-text-spring="${Number(config.textSpring.toFixed(2))}"`);
        if (config.pattern !== 'text-3d') {
          attrs.push(`  data-particles-text-interval="${Number(config.textInterval.toFixed(1))}"`);
        }
      }
      if (isShape3D || hasShape3DOverride(overrides)) {
        if (
          config.pattern === 'shape-3d' ||
          (config.pattern === 'svg-shape' && !config.shapePath.trim()) ||
          overrides.shapeTarget !== undefined
        ) {
          attrs.push(`  data-particles-shape-target="${config.shapeTarget}"`);
        }
        if (config.shapePath.trim() || overrides.shapePath !== undefined) {
          attrs.push(`  data-particles-shape-path="${formatAttrValue(config.shapePath.trim())}"`);
        }
        if (config.pattern === 'svg-shape' || overrides.shapeMode !== undefined) {
          attrs.push(`  data-particles-shape-mode="${config.shapeMode}"`);
        }
        if (config.pattern === 'text-3d' || overrides.textDepth !== undefined) {
          attrs.push(`  data-particles-text-depth="${Number(config.textDepth.toFixed(2))}"`);
        }
        if (
          config.pattern === 'text-3d' ||
          config.pattern === 'shape-3d' ||
          config.pattern === 'shape-morph' ||
          overrides.tiltX !== undefined
        ) {
          attrs.push(`  data-particles-tilt-x="${Number(config.tiltX.toFixed(2))}"`);
        }
        if (config.pattern === 'shape-morph' || overrides.morphSequence !== undefined) {
          attrs.push(
            `  data-particles-morph-sequence="${formatAttrValue(config.morphSequence.join(' | '))}"`
          );
        }
        if (config.morphProgress !== null || overrides.morphProgress !== undefined) {
          attrs.push(
            `  data-particles-morph-progress="${
              config.morphProgress === null ? 'auto' : Number(config.morphProgress.toFixed(3))
            }"`
          );
        }
      }

      return [
        `<!-- Zero-JS HTML: works in static sites, Django, Laravel, Rails & WordPress -->`,
        `<section`,
        `  class="hero-panel"`,
        ...attrs,
        `>`,
        `  <div style="position: relative; z-index: 1">`,
        `    <h1>Your interface content</h1>`,
        `  </div>`,
        `</section>`,
        ``,
        `<!-- Load once before </body> (auto-registers 400 presets, 100 patterns, 17 shapes, 11 Design Languages & WebGL2) -->`,
        `<script src="https://cdn.jsdelivr.net/npm/particlepro@${PACKAGE_VERSION}/dist/browser.global.js" defer></script>`,
      ].join('\n');
    }

    case 'wc': {
      const overrides = getPresetOverrides(config);
      const attrs: string[] = [];
      if (config.presetId) {
        attrs.push(`  preset="${config.presetId}"`);
        if (overrides.pattern !== undefined) attrs.push(`  pattern="${overrides.pattern}"`);
        if (overrides.shape !== undefined) attrs.push(`  shape="${overrides.shape}"`);
      } else {
        attrs.push(`  pattern="${config.pattern}"`, `  shape="${config.shape}"`);
      }
      if (config.style !== 'default' || overrides.style !== undefined) {
        attrs.push(`  design-style="${config.style}"`);
      }
      attrs.push(`  layer="${config.layer}"`);
      attrs.push(`  trigger="${config.trigger}"`);
      attrs.push(`  background="${config.background}"`);
      if (overrides.count !== undefined || !config.presetId) {
        attrs.push(`  count="${Math.round(config.count)}"`);
      }
      if (overrides.speed !== undefined) attrs.push(`  speed="${overrides.speed}"`);
      if (overrides.colors) attrs.push(`  colors="${overrides.colors.join(',')}"`);
      if (config.renderer !== 'auto') attrs.push(`  renderer="${config.renderer}"`);
      if (config.linksEnabled) attrs.push(`  links="true"`);
      if (shouldEmitEmojis(config, overrides)) {
        attrs.push(`  emojis="${formatAttrValue(config.emojis.join(','))}"`);
      }
      if (isText || config.pattern === 'text-3d' || hasTextOverride(overrides)) {
        attrs.push(`  text="${formatAttrValue(config.text.join(' | '))}"`);
        attrs.push(`  text-mode="${config.textMode}"`);
        attrs.push(`  text-font="${formatAttrValue(config.textFont)}"`);
        attrs.push(`  text-weight="${config.textWeight}"`);
        attrs.push(`  text-spring="${Number(config.textSpring.toFixed(2))}"`);
        if (config.pattern !== 'text-3d') {
          attrs.push(`  text-interval="${Number(config.textInterval.toFixed(1))}"`);
        }
      }
      if (isShape3D || hasShape3DOverride(overrides)) {
        if (
          config.pattern === 'shape-3d' ||
          (config.pattern === 'svg-shape' && !config.shapePath.trim()) ||
          overrides.shapeTarget !== undefined
        ) {
          attrs.push(`  shape-target="${config.shapeTarget}"`);
        }
        if (config.shapePath.trim() || overrides.shapePath !== undefined) {
          attrs.push(`  shape-path="${formatAttrValue(config.shapePath.trim())}"`);
        }
        if (config.pattern === 'svg-shape' || overrides.shapeMode !== undefined) {
          attrs.push(`  shape-mode="${config.shapeMode}"`);
        }
        if (config.pattern === 'text-3d' || overrides.textDepth !== undefined) {
          attrs.push(`  text-depth="${Number(config.textDepth.toFixed(2))}"`);
        }
        if (
          config.pattern === 'text-3d' ||
          config.pattern === 'shape-3d' ||
          config.pattern === 'shape-morph' ||
          overrides.tiltX !== undefined
        ) {
          attrs.push(`  tilt-x="${Number(config.tiltX.toFixed(2))}"`);
        }
        if (config.pattern === 'shape-morph' || overrides.morphSequence !== undefined) {
          attrs.push(
            `  morph-sequence="${formatAttrValue(config.morphSequence.join(' | '))}"`
          );
        }
        if (config.morphProgress !== null || overrides.morphProgress !== undefined) {
          attrs.push(
            `  morph-progress="${
              config.morphProgress === null ? 'auto' : Number(config.morphProgress.toFixed(3))
            }"`
          );
        }
      }
      if (config.seed !== null) attrs.push(`  seed="${config.seed}"`);

      return [
        `<particle-pro`,
        ...attrs,
        `  style="display: block; position: relative; min-height: 360px;"`,
        `>`,
        `  <div style="position: relative; z-index: 1; padding: 2rem;">`,
        `    <h2>Native Web Component</h2>`,
        `    <p>Zero framework required. Shadow DOM isolated.</p>`,
        `  </div>`,
        `</particle-pro>`,
        ``,
        `<script src="https://cdn.jsdelivr.net/npm/particlepro@${PACKAGE_VERSION}/dist/browser.global.js" defer></script>`,
      ].join('\n');
    }

    case 'react': {
      const presetOverrides = getPresetOverrides(config);
      const overrides: Record<string, unknown> = { ...presetOverrides };
      const emitDesignStyle = config.style !== 'default' || overrides.style !== undefined;
      delete overrides.style;
      if (isText) {
        Object.assign(overrides, buildTextOptions(config));
      }
      if (isShape3D) {
        Object.assign(overrides, buildShape3DOptions(config));
      }
      if (shouldEmitEmojis(config, presetOverrides)) {
        overrides.emojis = [...config.emojis];
      }

      const webglLine = useWebGL
        ? `import { Particles } from 'particlepro';\nimport { registerWebGLRenderer } from 'particlepro/webgl';\n\nregisterWebGLRenderer(Particles);\n`
        : '';

      const props: string[] = [`      as="section"`];
      if (config.presetId) props.push(`      preset={${JSON.stringify(config.presetId)}}`);
      if (emitDesignStyle) props.push(`      designStyle="${config.style}"`);
      props.push(`      layer="${config.layer}"`);
      props.push(`      trigger="${config.trigger}"`);
      props.push(`      overflow="${config.overflow}"`);
      if (config.overflow === 'bleed') props.push(`      bleedPadding={44}`);
      props.push(`      background={${JSON.stringify(config.background)}}`);

      if (Object.keys(overrides).length > 0) {
        props.push(`      options={${formatJsObject(overrides as Record<string, unknown>, 6)}}`);
      }

      return [
        `'use client';`,
        ``,
        `import { ParticlePro } from 'particlepro/react';`,
        ...(webglLine ? [webglLine] : []),
        `export function ParticleSection() {`,
        `  return (`,
        `    <ParticlePro`,
        ...props,
        `      className="relative min-h-[420px] rounded-2xl"`,
        `    >`,
        `      <div className="relative z-10 p-10">`,
        `        <h2>Your UI Content</h2>`,
        `      </div>`,
        `    </ParticlePro>`,
        `  );`,
        `}`,
      ].join('\n');
    }

    case 'vue': {
      const presetOverrides = getPresetOverrides(config);
      const overrides: Record<string, unknown> = { ...presetOverrides };
      if (config.style !== 'default' || overrides.style !== undefined) {
        overrides.style = config.style;
      }
      if (isText) {
        Object.assign(overrides, buildTextOptions(config));
      }
      if (isShape3D) {
        Object.assign(overrides, buildShape3DOptions(config));
      }
      if (shouldEmitEmojis(config, presetOverrides)) {
        overrides.emojis = [...config.emojis];
      }
      if (!('background' in overrides)) {
        overrides.background = config.background;
      }

      const webglBlock = useWebGL
        ? `import { Particles } from 'particlepro';\nimport { registerWebGLRenderer } from 'particlepro/webgl';\nregisterWebGLRenderer(Particles);\n`
        : '';
      const hasOverrides = Object.keys(overrides).length > 0;

      return [
        `<script setup lang="ts">`,
        `import { ParticlePro } from 'particlepro/vue';`,
        ...(webglBlock ? [webglBlock] : []),
        ...(hasOverrides ? [`const options = ${formatJsObject(overrides, 0)};`] : []),
        `</script>`,
        ``,
        `<template>`,
        `  <ParticlePro`,
        ...(config.presetId ? [`    preset="${formatAttrValue(config.presetId)}"`] : []),
        `    layer="${config.layer}"`,
        `    trigger="${config.trigger}"`,
        `    overflow="${config.overflow}"`,
        ...(config.overflow === 'bleed' ? [`    :bleed-padding="44"`] : []),
        ...(hasOverrides ? [`    :options="options"`] : []),
        `    style="position: relative; min-height: 420px;"`,
        `  >`,
        `    <div style="position: relative; z-index: 1; padding: 2rem;">`,
        `      <h2>Vue 3 + ParticlePro</h2>`,
        `    </div>`,
        `  </ParticlePro>`,
        `</template>`,
      ].join('\n');
    }

    case 'svelte': {
      const webglBlock = useWebGL
        ? `  import { Particles } from 'particlepro';\n  import { registerWebGLRenderer } from 'particlepro/webgl';\n  registerWebGLRenderer(Particles);\n`
        : '';

      return [
        `<script lang="ts">`,
        `  import { particles } from 'particlepro/svelte';`,
        ...(webglBlock ? [webglBlock] : []),
        `  const particleConfig = ${formatJsObject(attachObj, 2)};`,
        `</script>`,
        ``,
        `<section`,
        `  class="particle-host"`,
        `  use:particles={particleConfig}`,
        `>`,
        `  <div style="position: relative; z-index: 1; padding: 2rem;">`,
        `    <h2>Svelte + ParticlePro</h2>`,
        `  </div>`,
        `</section>`,
      ].join('\n');
    }

    case 'json': {
      // Strictly conforms to schema/preset.schema.json ($defs/ParticleOptions)
      const overrides = getPresetOverrides(config);
      const includeText = isText || hasTextOverride(overrides);
      const includeShape3D = isShape3D || hasShape3DOverride(overrides);
      const includeEmojis = shouldEmitEmojis(config, overrides);
      const schemaValid: Record<string, unknown> = {
        ...(config.presetId ? { preset: config.presetId } : {}),
        pattern: fullOptions.pattern,
        style: fullOptions.style,
        shape: fullOptions.shape,
        ...(includeEmojis ? { emojis: [...config.emojis] } : {}),
        count: fullOptions.count,
        speed: fullOptions.speed,
        size: fullOptions.size,
        sizeVariation: fullOptions.sizeVariation,
        opacity: fullOptions.opacity,
        colors: fullOptions.colors,
        background: fullOptions.background,
        blendMode: fullOptions.blendMode,
        glow: fullOptions.glow,
        trail: fullOptions.trail,
        links: fullOptions.links,
        gravity: fullOptions.gravity,
        turbulence: fullOptions.turbulence,
        spread: fullOptions.spread,
        rotation: fullOptions.rotation,
        perspective: fullOptions.perspective,
        interaction: fullOptions.interaction,
        interactionMode: fullOptions.interactionMode,
        interactionStrength: fullOptions.interactionStrength,
        ...(includeText ? buildTextOptions(config) : {}),
        ...(includeShape3D
          ? {
              ...(config.pattern === 'text-3d'
                ? {
                    text: formatTextValue(config.text),
                    textFont: fullOptions.textFont,
                    textWeight: fullOptions.textWeight,
                    textMode: fullOptions.textMode,
                    textSpring: fullOptions.textSpring,
                  }
                : {}),
              shapeTarget: fullOptions.shapeTarget,
              ...(fullOptions.shapePath ? { shapePath: fullOptions.shapePath } : {}),
              shapeMode: fullOptions.shapeMode,
              textDepth: fullOptions.textDepth,
              tiltX: fullOptions.tiltX,
              morphSequence: fullOptions.morphSequence,
              morphProgress: fullOptions.morphProgress,
            }
          : {}),
        seed: fullOptions.seed,
        respectReducedMotion: fullOptions.respectReducedMotion,
        autoPauseOffscreen: true,
        adaptiveFps: true,
        renderer: fullOptions.renderer,
      };
      return JSON.stringify(schemaValid, null, 2);
    }
  }
}
