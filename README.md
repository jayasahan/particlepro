# ParticlePro (`particlepro`)

**Particle effects for any interface. Any element. Any layer. Any design language.**

A zero-dependency, SSR-safe UI particle effects engine that attaches to **any DOM element** (heroes, cards, buttons, inputs, modals, sections) on **any stacking layer** (`background`, `foreground`, `overlay`, `border`) with **55 procedural motion kernels**, **11 Design Languages**, **17 shapes** (including custom `emoji`), **304 curated presets (13 categories)**, **Signature Creative & Interactive Patterns**, **2D/3D Custom Shapes, SVG Paths & 3D Extruded Letters**, **Particle Typography & Text Fireworks**, **Canvas 2D + opt-in WebGL2**, native **`<particle-pro>`** Web Components, declarative **`data-particles`** HTML, first-party **React / Vue / Svelte** adapters, and a distributable **AI Agent Skill**.

[![Live Studio](https://img.shields.io/badge/Live%20Studio-particlepro.vercel.app-5ef2d6?style=flat&logo=vercel&logoColor=060913)](https://particlepro.vercel.app)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](packages/particlepro/package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6.svg)](packages/core/src/types.ts)

> **Interactive Studio & Docs:** [https://particlepro.vercel.app](https://particlepro.vercel.app) · **Roadmap:** [ROADMAP.md](ROADMAP.md) · **AI Agent Context:** [`/llms.txt`](https://particlepro.vercel.app/llms.txt) · [`/SKILL.md`](https://particlepro.vercel.app/SKILL.md) · [`/preset.schema.json`](https://particlepro.vercel.app/preset.schema.json)

---

## Why ParticlePro?

| Capability | **ParticlePro** | tsParticles | particles.js | canvas-confetti | Vanta.js |
| --- | --- | --- | --- | --- | --- |
| **Runtime dependencies** | **0** | Multiple modular packages | 0 (unmaintained) | 0 | Three.js / p5.js required |
| **11 Design Languages (Swiss Brutalist, Liquid Glass, Plushy 3D, Ink Wash, Pencil Sketch, etc.)** | **Built-in (`style`)** | No | No | No | No |
| **Attach to any element + layer (`background`/`foreground`/`overlay`/`border`)** | **Built-in (`Particles.attach`)** | Manual container CSS | Manual container CSS | Viewport only | Background only |
| **Triggers (`always`, `hover`, `click`, `focus`, `visible`, `scroll`)** | **Built-in** | Partial | No | Click via manual call | No |
| **Overflow bleed beyond rounded buttons/cards** | **Built-in (`overflow: 'bleed'`)** | No | No | Viewport only | No |
| **One-shot UI & Text Firework bursts (`Particles.burst` & `Particles.burstText`)** | **Built-in** | Separate confetti plugin | No | Confetti only | No |
| **55 built-in 2D + 3D + SVG + Typography + Creative patterns & 304 curated presets (13 categories)** | **Built-in (tree-shakeable)** | Separate preset bundles | 1 network pattern | Confetti bursts | ~12 WebGL shaders |
| **Canvas 2D + opt-in WebGL2 GPU mode** | **Both (`canvas2d` / `webgl` / `auto`)** | Canvas 2D | Canvas 2D | Canvas 2D | WebGL only (Three.js) |
| **Zero-JS `<particle-pro>` & `data-particles` HTML** | **Built-in** | No | No | No | No |
| **React / Vue / Svelte adapters in one package** | **Subpath exports (`particlepro/*`)** | Separate npm packages | Community wrappers | Manual | Manual |
| **Accessibility (`prefers-reduced-motion`, offscreen pause, adaptive FPS)** | **On by default** | Configurable | No | `disableForReducedMotion` | Manual |
| **AI-Agent ready (`SKILL.md`, JSON Schema, Studio export)** | **Built-in** | No | No | No | No |

---

## Design Languages (11 Built-In Renderers)

Most particle engines only look right on dark neon backgrounds. ParticlePro ships **11 authentic Design Language renderers** via the `style` option (`DesignStyle`) so particles belong natively on **light, editorial, Swiss brutalist, frosted-glass, playful 3D, ink-wash, and print-inspired UIs**:

| `style` | Visual Aesthetic | Ideal Surfaces |
| --- | --- | --- |
| `default` | Crisp geometric & glowing primitives | Dark & universal UI |
| `modern-fluid` | Antigravity-inspired fluid radial dashes & velocity-reactive motion | Modern Light & Dark SaaS heroes |
| `swiss-brutalist` | High-contrast monochrome Swiss grid marks & razor-sharp ink geometry | Minimalist, editorial & Swiss layouts |
| `editorial-pastel` | Soft, airy translucent pastel spheres & gentle gradients | Warm cream / white editorial sites |
| `duotone` | Risograph-style two-tone overprint layering | Indie publications, studios & portfolios |
| `liquid-glass` | Specular frosted-glass refraction & luminous highlights | iOS/macOS-inspired glass & light UI |
| `plushy` | Tactile 3D-shaded soft clay / plushy spheres | Playful consumer apps & landing pages |
| `pencil-sketch` | Hand-drawn graphite strokes & notebook cross-hatching | Paper, education & sketchbook themes |
| `ink-blueprint` | Architectural CAD drafting lines, ticks & blueprint ink | Engineering tools & technical docs |
| `halftone` | Vintage print Ben-Day dot screen shading | Creative agencies, posters & zines |
| `ink-wash` | Traditional *Shuimo* (水墨画) sumi-ink brush diffusion & wash | Rice-paper light themes, Donghua Xianxia & artistic heroes |

```ts
import { Particles } from 'particlepro';
import { presetOptionsMap } from 'particlepro/presets';

Particles.registerPresets(presetOptionsMap);

// Render an Antigravity-style spring-tracked radial dash field on a clean light hero
Particles.attach('#light-hero', {
  preset: 'antigravity-fluid-ring',
  pattern: 'fluid-ring',
  style: 'modern-fluid', // try 'swiss-brutalist' | 'liquid-glass' | 'plushy' | 'pencil-sketch' | 'halftone'
  layer: 'background',
  trigger: 'visible',
  background: 'transparent',
});
```

In plain HTML, use `design-style` on `<particle-pro>` (avoiding collision with inline CSS `style`) or `data-particles-style` on any element:

```html
<particle-pro preset="swiss-grid-mono" design-style="swiss-brutalist" layer="background"></particle-pro>
<section data-particles="liquid-glass-bubbles" data-particles-style="liquid-glass"></section>
```

---

## Signature Creative Patterns & Custom Emoji Particles (New in v1.4.1)

ParticlePro v1.4.1 completes the **v1.4** milestone with **10 expressive new creative & interactive patterns** (`agent-swarm`, `jellyfish`, `window-rain`, `breathing-canvas`, `wave-3d`, `particle-field-3d`, `emoji-rain`, `snake-game`, `ink-brush`, `spray-paint` — **55 built-in patterns** total), native **custom `emoji` particles** (`shape: 'emoji'` for **17 shapes** + `emojis` array), and **16 new presets** seamlessly integrated into existing categories (**304 total across 13 categories**):

### Vanilla JS / TypeScript (Custom `emojis` & Creative Patterns)

```ts
import { Particles } from 'particlepro';
import { presetOptionsMap } from 'particlepro/presets';

Particles.registerPresets(presetOptionsMap);

// 1. Custom Emoji Rain — pass any emoji or Unicode glyph array
Particles.attach('#celebration-banner', {
  pattern: 'emoji-rain',
  shape: 'emoji',
  emojis: ['🚀', '✨', '🔥', '🎉'],
  count: 48,
  speed: 0.9,
  layer: 'foreground',
  trigger: 'visible',
  background: 'transparent',
});

// 2. Autonomous AI Agent Swarm Network (or try 'jellyfish', 'window-rain', 'wave-3d', 'ink-brush', 'spray-paint')
Particles.attach('#ai-hero', {
  preset: 'agent-swarm-network',
  layer: 'background',
  trigger: 'visible',
  background: 'transparent',
});

// 3. One-shot Custom Emoji Reaction Burst from any button
document.querySelector('#react-btn')?.addEventListener('click', (e) => {
  Particles.burst(e.currentTarget as HTMLElement, {
    preset: 'emoji-reaction-burst',
    shape: 'emoji',
    emojis: ['🚀', '✨', '🔥'],
    count: 28,
    duration: 1200,
  });
});
```

### Zero-JS HTML & Web Component (`emojis` & `data-particles-emojis`)

```html
<particle-pro
  pattern="emoji-rain"
  shape="emoji"
  emojis="🚀, ✨, 🔥"
  count="40"
  layer="background"
  trigger="visible"
></particle-pro>

<section
  data-particles="custom-emoji-party"
  data-particles-shape="emoji"
  data-particles-emojis="🚀, ✨, 🔥, 💜"
  data-particles-layer="background"
></section>
```

---

## 2D/3D Custom Shapes, SVG Paths & 3D Extruded Letters (v1.4.0)

Render rotating depth-extruded 3D typography, arbitrary inline SVG `<path d="...">` geometry, **16 built-in 2D vector & 3D parametric sculptures**, and scroll-scrubbable shape-to-word morphs — powered by a **zero-DOM pure-math SVG `<path>` parser** (100% SSR/Node-safe, zero Three.js), **4 dedicated kernels** (`text-3d`, `svg-shape`, `shape-3d`, `shape-morph`), **7 new options** (`shapeTarget`, `shapePath`, `shapeMode`, `textDepth`, `tiltX`, `morphSequence`, `morphProgress`), and **24 curated presets** (`shapes-3d`) across all **11 Design Languages**:

### Vanilla JS / TypeScript (`text-3d`, custom `svg-shape` & scroll-scrubbable `shape-morph`)

```ts
import { Particles } from 'particlepro';
import { presetOptionsMap } from 'particlepro/presets';

Particles.registerPresets(presetOptionsMap);

// 1. Depth-extruded rotating 3D particle letters
Particles.attach('#hero-3d-title', {
  pattern: 'text-3d',
  text: 'PARTICLEPRO',
  textDepth: 0.45,
  tiltX: 0.25,
  rotation: 0.35,
  style: 'swiss-brutalist',
  layer: 'background',
  trigger: 'visible',
});

// 2. Arbitrary SVG <path d="..."> parsed in pure math (zero DOM required)
Particles.attach('#brand-mark', {
  pattern: 'svg-shape',
  shapePath: 'M 50 8 L 62 38 L 94 38 L 68 58 L 78 90 L 50 70 L 22 90 L 32 58 L 6 38 L 38 38 Z',
  shapeMode: 'outline', // 'outline' | 'fill'
  style: 'ink-wash',
  layer: 'background',
  trigger: 'visible',
});

// 3. Scroll-scrubbable 3D sculpture & brand-word morphing
const story = Particles.attach('#story-stage', {
  pattern: 'shape-morph',
  morphSequence: ['torus-knot', 'icosahedron', 'lotus', 'text:PRO'],
  morphProgress: 0, // null = automatic timer cycle; 0..1 = manual / scroll scrub
  tiltX: 0.3,
  layer: 'background',
  trigger: 'visible',
});

window.addEventListener(
  'scroll',
  () => {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    story.configure({ morphProgress: progress });
  },
  { passive: true }
);
```

### Zero-JS Web Component (`<particle-pro>`)

```html
<!-- 3D Parametric Sculpture -->
<particle-pro
  pattern="shape-3d"
  shape-target="torus-knot"
  tilt-x="0.35"
  layer="background"
  trigger="visible"
></particle-pro>

<!-- Arbitrary Inline SVG Path -->
<particle-pro
  pattern="svg-shape"
  shape-path="M 50 10 L 90 90 L 10 90 Z"
  shape-mode="outline"
  design-style="ink-wash"
  layer="background"
></particle-pro>

<!-- Multi-Stage Shape-to-Word Morph -->
<particle-pro
  pattern="shape-morph"
  morph-sequence="torus-knot | icosahedron | text:PRO"
  morph-progress="0.5"
  layer="background"
></particle-pro>
```

---

## Particle Typography & Text Fireworks (v1.3)

Turn any headline, brand wordmark, or celebration message into interactive particle typography — powered by a **zero-dependency offscreen font sampler** (with SSR/Node bitmap fallback and automatic `document.fonts.ready` refresh), **4 dedicated kernels** (`text`, `text-fireworks`, `text-morph`, `text-wave`), **6 text controls** (`text`, `textFont`, `textWeight`, `textMode`, `textSpring`, `textInterval`), and **24 curated typography presets** (`typography-text`) spanning all **11 Design Languages**:

### Vanilla JS / TypeScript (`pattern: 'text-fireworks'` & `Particles.burstText`)

```ts
import { Particles } from 'particlepro';
import { presetOptionsMap } from 'particlepro/presets';

Particles.registerPresets(presetOptionsMap);

// Continuous Text Fireworks hero banner — rockets launch and spell words in mid-air
Particles.attach('#launch-hero', {
  pattern: 'text-fireworks',
  text: ['LAUNCHED', 'PARTICLEPRO', '2026'],
  textFont: 'Inter, system-ui, sans-serif',
  textWeight: 800,
  textMode: 'fill', // 'fill' | 'outline'
  textSpring: 0.14,
  textInterval: 3.5,
  layer: 'background',
  trigger: 'visible',
});

// One-shot mid-air Text Firework burst from any button or { x, y } coordinate
document.querySelector('#btn')?.addEventListener('click', () => {
  Particles.burstText('#btn', 'SHIPPED!', {
    colors: ['#6366f1', '#22d3ee', '#f59e0b', '#ec4899'],
    count: 260,
    duration: 2400,
  });
});
```

### Zero-JS Web Component (`<particle-pro>`)

```html
<!-- Pipe-separated words automatically morph on text-interval -->
<particle-pro
  pattern="text-morph"
  text="ANY ELEMENT | ANY LAYER | ANY STYLE"
  text-mode="outline"
  design-style="swiss-brutalist"
  layer="background"
  trigger="visible"
></particle-pro>
```

### React (`useParticleTextBurst`)

```tsx
'use client';

import { useParticleTextBurst } from 'particlepro/react';

export function ShipButton() {
  const burstText = useParticleTextBurst({
    colors: ['#6366f1', '#22d3ee', '#f59e0b'],
  });

  return (
    <button
      type="button"
      onClick={(e) => burstText(e.currentTarget, 'SHIPPED!')}
    >
      Deploy Release
    </button>
  );
}
```

---

## Donghua Xianxia & Matrix Code (v1.2)

ParticlePro v1.2 expands into two expressive cinematic realms — **Chinese Donghua / Xianxia** and **Matrix / Cyber Code** — engineered for both dark midnight canvases and crisp light rice-paper or Swiss terminal surfaces:

- **Chinese Donghua & Xianxia (`donghua-xianxia` — 18 presets)**: 4 bespoke kernels (`flying-swords` *Wan Jian Gui Zong*, `spirit-arrows`, `bagua-array` *Bagua Jianzhen* with sacred rotating trigram rings, `hanzi-stream` *Spirit Talisman Calligraphy*), the **`ink-wash` (*Shuimo* 水墨画)** Design Language, and `sword`, `arrow`, and `hanzi` shapes.
- **Matrix & Cyber Code (`matrix-code` — 12 presets)**: The `matrix-rain` kernel cascading `101010100` binary digits, `[]`/`{}` arrays, and cyber symbols with bright head-character highlighting, the `symbol` shape, light Swiss terminal themes, and 3D binary spheres.

```ts
import { Particles } from 'particlepro';
import { presetOptionsMap } from 'particlepro/presets';

Particles.registerPresets(presetOptionsMap);

// 1. Wan Jian Gui Zong — soaring spirit sword formation
Particles.attach('#xianxia-hero', {
  preset: 'wan-jian-gui-zong',
  layer: 'background',
  trigger: 'visible',
});

// 2. Bagua Jianzhen — sacred rotating trigram sword array
Particles.attach('#bagua-stage', {
  preset: 'bagua-immortal-array',
  layer: 'background',
  trigger: 'visible',
});

// 3. Matrix Binary Rain — cascading 101010100 & cyber symbols with head highlight
Particles.attach('#terminal-banner', {
  preset: 'matrix-binary-rain',
  layer: 'background',
  trigger: 'visible',
});
```

```html
<!-- Zero-JS HTML examples -->
<particle-pro preset="wan-jian-gui-zong" design-style="ink-wash" layer="background"></particle-pro>
<section data-particles="bagua-immortal-array" data-particles-layer="background"></section>
<section data-particles="matrix-binary-rain" data-particles-layer="background"></section>
```

---

## Quickstart

### Install via npm

```bash
npm install particlepro
```

### 1. Vanilla JS / TypeScript (`Particles.attach` & `Particles.burst`)

```ts
import { Particles } from 'particlepro';
import { presetOptionsMap } from 'particlepro/presets';

// Register the 304 curated presets once at startup
Particles.registerPresets(presetOptionsMap);

// Attach to any element on any layer with automatic resize, offscreen pause & reduced motion
const hero = Particles.attach('#hero-section', {
  preset: 'saas-aurora-drift',
  layer: 'background',        // 'background' | 'foreground' | 'overlay' | 'border'
  trigger: 'visible',         // 'always' | 'hover' | 'click' | 'focus' | 'visible' | 'scroll'
  overflow: 'clip',           // 'clip' | 'bleed'
  background: 'transparent',
  colors: ['var(--accent)', '#818cf8', '#ffffff'],
});

// Fire a self-cleaning celebration burst from any button or { x, y } point
document.querySelector('#launch-btn')?.addEventListener('click', (event) => {
  Particles.burst(event.currentTarget as HTMLElement, {
    pattern: 'confetti',
    shape: 'confetti',
    count: 42,
    duration: 1100,
    colors: ['#6366f1', '#22d3ee', '#f59e0b', '#ec4899'],
  });
});

// Update live or tear down cleanly on route change
hero.configure({ speed: 0.7 });
hero.destroy();
```

### 2. 1-Line Plain HTML / CDN (`data-particles` & `<particle-pro>`)

Works with zero build step in plain HTML, Django, Laravel, Rails, WordPress, or static sites. Pin an exact or major version in production:

```html
<!-- Attach directly to any existing element with data-particles -->
<section
  class="hero"
  data-particles="antigravity-fluid-ring"
  data-particles-style="modern-fluid"
  data-particles-layer="background"
  data-particles-trigger="visible"
  data-particles-background="transparent"
>
  <h1>Any element. Any layer. Any design language.</h1>
</section>

<!-- Or use the native <particle-pro> Web Component -->
<particle-pro preset="editorial-pastel-orbs" design-style="editorial-pastel" layer="background" trigger="visible">
  <div class="card-content">Light-mode editorial backdrop</div>
</particle-pro>

<!-- Auto-registers presets, WebGL2, <particle-pro>, and data-particles -->
<script src="https://cdn.jsdelivr.net/npm/particlepro@1/dist/browser.global.js" defer></script>
```

> Also available on UNPKG: `https://unpkg.com/particlepro@1/dist/browser.global.js`.

### 3. React & Next.js (`particlepro/react`)

SSR-safe and React 18/19 StrictMode-safe (add `'use client'` in Next.js App Router):

```tsx
'use client';

import { ParticlePro, useParticleBurst } from 'particlepro/react';

export function Hero() {
  const burst = useParticleBurst();

  return (
    <ParticlePro
      as="section"
      preset="antigravity-fluid-ring"
      options={{ style: 'modern-fluid' }}
      layer="background"
      trigger="visible"
      background="transparent"
      className="relative min-h-[60vh] flex items-center justify-center"
    >
      <button
        type="button"
        onClick={(e) =>
          burst(e.currentTarget, { pattern: 'sparkle-pop', shape: 'star', count: 32 })
        }
      >
        Celebrate
      </button>
    </ParticlePro>
  );
}
```

### 4. Vue 3 & Nuxt (`particlepro/vue`)

```vue
<script setup lang="ts">
import { ParticlePro } from 'particlepro/vue';
</script>

<template>
  <ParticlePro
    preset="velvet-dust-motes"
    layer="background"
    trigger="visible"
    background="transparent"
    class="relative min-h-[360px]"
  >
    <div class="relative z-10 p-8">Vue 3 + ParticlePro</div>
  </ParticlePro>
</template>
```

### 5. Svelte 4 / 5 & SvelteKit (`particlepro/svelte`)

```svelte
<script lang="ts">
  import { particles } from 'particlepro/svelte';
</script>

<section
  class="hero"
  use:particles={{
    preset: 'spiral-galaxy-core',
    layer: 'background',
    trigger: 'visible',
    background: 'transparent',
  }}
>
  <h1>Svelte + ParticlePro</h1>
</section>
```

### 6. WebGL2 GPU Mode (`particlepro/webgl`)

Canvas 2D is the lightweight default for typical UI effects (`<= 600` particles) and all 11 Design Languages. Register the opt-in zero-dependency WebGL2 instanced renderer when you want `1,000–50,000` particles with automatic Canvas 2D fallback:

```ts
import { Particles } from 'particlepro';
import { registerWebGLRenderer } from 'particlepro/webgl';

registerWebGLRenderer(Particles);

const scene = Particles.attach('#gpu-hero', {
  pattern: 'galaxy',
  shape: 'glow',
  count: 5000,
  renderer: 'auto', // Uses WebGL2 when supported, falls back to Canvas 2D
  layer: 'background',
  trigger: 'visible',
});
```

---

## Subpath Exports & Bundle Size Budgets

Import only what you need — every subpath is tree-shakeable ESM + CJS with strict TypeScript declarations.

> **Note:** Target budgets below are engineering ceilings; exact measured sizes for each release are generated by `npm run build` and verified in CI via `npm run check:pack`.

| Subpath | Contents | Target Gzip Budget |
| --- | --- | --- |
| `particlepro` | Core engine (`Particles`, `attach`, `burst`, `burstText`, 55 patterns, 11 design languages, 17 shapes, Canvas 2D) | `< 14 KB` |
| `particlepro/presets` | 304 presets across 13 categories, palettes, `getPreset`, `searchPresets`, `getPresetsByCategory` | `< 12 KB` (tree-shakeable) |
| `particlepro/webgl` | Zero-dependency WebGL2 instanced GPU renderer plugin | `< 5 KB` |
| `particlepro/elements` | Native `<particle-pro>` Web Component & `data-particles` auto-boot | `< 4 KB` |
| `particlepro/react` | React 18/19 SSR-safe component & hooks (`useParticles`, `useParticleBurst`, `useParticleTextBurst`) | `< 3 KB` (excl. peer `react`) |
| `particlepro/vue` | Vue 3 component & composable | `< 3 KB` (excl. peer `vue`) |
| `particlepro/svelte` | Svelte 4/5 action (`use:particles`) | `< 2 KB` (excl. peer `svelte`) |
| `particlepro/browser` | All-in-one CDN global script (`dist/browser.global.js`) | `< 32 KB` |
| `particlepro/schema` | Machine-readable JSON Schema (`schema/preset.schema.json`) | Static JSON |
| `particlepro/skill` | Distributable AI Agent Skill (`skills/particlepro/SKILL.md`) | Static Markdown |

---

## Patterns, Design Languages, Shapes & Interactions

- **55 Built-In Patterns**:
  - **2D Ambient & Weather (11)**: `snow`, `rain`, `fireflies`, `confetti`, `dust`, `bubbles`, `petals`, `embers`, `aurora`, `fog`, `pastel-orbs`
  - **2D Dynamic & Geometric (10)**: `wave`, `vortex`, `fountain`, `constellation`, `flowfield`, `matrix`, `matrix-rain`, `ripples`, `border-orbit`, `fluid-ring`
  - **Chinese Donghua & Xianxia (4)**: `flying-swords`, `spirit-arrows`, `bagua-array`, `hanzi-stream`
  - **Perspective 3D (8)**: `stars`, `galaxy`, `sphere`, `helix`, `tunnel`, `torus`, `cube`, `dna`
  - **Event & Burst Kernels (4)**: `burst`, `fireworks`, `sparkle-pop`, `shockwave`
  - **Particle Typography & Text Fireworks (4)**: `text`, `text-fireworks`, `text-morph`, `text-wave`
  - **2D/3D Custom Shapes, SVG Paths & 3D Extruded Letters (4)**: `text-3d`, `svg-shape`, `shape-3d`, `shape-morph`
  - **Signature Creative & Interactive Patterns (10)**: `agent-swarm`, `jellyfish`, `window-rain`, `breathing-canvas`, `wave-3d`, `particle-field-3d`, `emoji-rain`, `snake-game`, `ink-brush`, `spray-paint`
  - Plus custom user-registered kernels (`Particles.registerPattern(...)`)
- **16 Built-In Shape Targets (`shapeTarget`)**:
  - **2D Vector Silhouettes (8)**: `infinity`, `lotus`, `lightning`, `crown`, `shield`, `rocket`, `heart-vector`, `star-burst`
  - **3D Parametric Sculptures (8)**: `torus-knot`, `mobius`, `icosahedron`, `octahedron`, `pyramid`, `astrolabe`, `hyperboloid`, `fibonacci-shell`
- **11 Design Languages (`style`)**: `default`, `modern-fluid`, `swiss-brutalist`, `editorial-pastel`, `duotone`, `liquid-glass`, `plushy`, `pencil-sketch`, `ink-blueprint`, `halftone`, `ink-wash`
- **304 Curated Presets** across 13 categories: `design-languages`, `shapes-3d`, `typography-text`, `donghua-xianxia`, `matrix-code`, `ambient`, `cosmic-3d`, `weather`, `ui-bursts`, `geometric-cyber`, `organic-fluid`, `festive`, `cursor-scroll`
- **17 Shapes**: `circle`, `glow`, `ring`, `star`, `diamond`, `square`, `triangle`, `hex`, `streak`, `confetti`, `spark`, `heart`, `sword`, `arrow`, `hanzi`, `symbol`, `emoji`
- **9 Pointer Interactions**: `none`, `repel`, `attract`, `connect`, `vortex`, `orbit`, `bubble`, `pulse`, `scatter`
- **Accessibility & Performance Built In**:
  - `respectReducedMotion: true` (default) freezes motion & suppresses pointer effects when OS requests reduced motion
  - `autoPauseOffscreen: true` (default) pauses rendering via `IntersectionObserver` when scrolled out of view
  - `adaptiveFps: true` (default) scales DPR/budget gracefully on constrained devices
  - `aria-hidden="true"` and non-blocking `pointer-events: none` on decorative layers

---

## AI-Agent Ready

ParticlePro is engineered from day one for AI coding agents (**Antigravity**, **Claude Code**, **Cursor**, **Codex**, **GitHub Copilot**):

- **Distributable Agent Skill**: [`skills/particlepro/SKILL.md`](skills/particlepro/SKILL.md) (also exported from the npm package at `particlepro/skill`) with light/dark Design Language guidance and copy-paste framework & CMS recipes in [`skills/particlepro/references/integration-recipes.md`](skills/particlepro/references/integration-recipes.md).
- **JSON Schema & Preset Catalog**: Machine-readable validation schema exported at `particlepro/schema` (`schema/preset.schema.json`) so agents generate valid options every time.
- **ParticlePro Studio "Copy for AI Agent"**: Design an effect visually in the Light/Dark Studio, click **Copy for AI Agent**, and paste the structured JSON directly into your coding agent — it knows how to install `particlepro`, wire the exact design language/layer/trigger/preset, and enforce SSR + reduced-motion safeguards.
- **LLM Documentation Endpoints**: `llms.txt` and `llms-full.txt` hosted on the ParticlePro documentation site for instant agent ingestion.

---

## Documentation & Community

- [Product Roadmap](ROADMAP.md) — shipped v1.0–v1.4.1 milestones and upcoming v1.5 features (Image & Logo Color-Sampled Particle Clouds, Custom Sprite Atlases & Community Preset Packs)
- [Integration Guide](docs/INTEGRATION.md) — layouts, lifecycles, troubleshooting, and deployment
- [Publishing & Release Guide](docs/PUBLISHING.md) — npm 2FA/provenance, jsDelivr/UNPKG verification, and Vercel deployment
- [AI Agent Skill](skills/particlepro/SKILL.md) & [Integration Recipes](skills/particlepro/references/integration-recipes.md)
- [Contributing Guide](CONTRIBUTING.md) — monorepo workflow, adding presets, and PR checklist
- [Changelog](CHANGELOG.md) — version history and release notes
- [Security Policy](SECURITY.md) — private vulnerability reporting and npm provenance verification
- [Code of Conduct](CODE_OF_CONDUCT.md) — Contributor Covenant v2.1
- [MIT License](LICENSE) — Copyright © 2026 [Jayasahan Hansana](https://github.com/jayasahan)
