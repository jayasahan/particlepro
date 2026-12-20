---
name: particlepro
description: Add, customize, or audit UI particle effects on any DOM element, layer, or web stack using ParticlePro (`particlepro`). Activate for light/dark hero backgrounds, 11 Design Languages (modern-fluid, swiss-brutalist, editorial-pastel, liquid-glass, plushy, pencil-sketch, ink-blueprint, duotone, halftone, ink-wash), 100 motion kernels (Donghua Xianxia, dust & sparks, abstract shaders, holograms, plasma orbs, atomic orbitals, 3D magnetosphere, SVG paths, 3D extruded letters, morphing, typography & text fireworks, Matrix code, custom emoji, hover/click bursts), WebGL2 scenes, or ParticlePro Studio JSON handoffs in React, Next.js, Vue, Nuxt, Svelte, Astro, plain HTML, Django, Laravel, Rails, or WordPress.
---

# ParticlePro (`particlepro`) — AI Coding Agent Skill

ParticlePro is a zero-dependency, SSR-safe UI particle effects engine that attaches to **any DOM element** on **any stacking layer** across **any web stack** (Canvas 2D + opt-in WebGL2, **100 motion kernels**, **11 Design Languages**, **17 shapes** including custom `emoji`, **400 presets across 13 categories**, **66 palettes**).

For full copy-paste recipes (Next.js App Router, React, Vue 3, Svelte 4/5, Astro, Plain HTML, Django, Laravel, Rails, WordPress, WebGL2), read [references/integration-recipes.md](references/integration-recipes.md).

---

## Quick Agent Checklist (Follow In Order)

### Phase 1: Pre-Flight Inspection
- [ ] **Detect stack & package manager**: Check `package.json` (Next.js, React, Vue/Nuxt, Svelte/SvelteKit, Astro, Vite) vs. zero-build HTML/Django/Laravel/Rails/WordPress. Never introduce a bundler into a non-bundler site.
- [ ] **Inspect host theme (Light vs. Dark)**: Check the target surface background. Never drop glowing dark-mode neon particles onto a white/cream/paper page — match one of the 11 `DesignStyle` renderers.
- [ ] **Confirm target element & layer**: Verify non-zero dimensions and choose `layer` (`background` | `foreground` | `overlay` | `border`) + `trigger` (`visible` default for sections; `hover`/`click` for CTAs; `focus` for inputs).

### Phase 2: Implementation
- [ ] **Install cleanly**: `npm install particlepro` for bundlers, OR 1-line pinned CDN `<script src="https://cdn.jsdelivr.net/npm/particlepro@1/dist/browser.global.js" defer></script>` for zero-build HTML/CMS.
- [ ] **Start from a curated preset**: Register presets once (`Particles.registerPresets(presetOptionsMap)`) in JS/TS bundlers, pick a named preset from `particlepro/presets` (400 presets), and override only 1–3 tokens (`colors`, `count`, `speed`, `opacity`).
- [ ] **Map Design Language prop correctly**: `style` in JS/Vue/Svelte options · `designStyle` on React `<ParticlePro>` · `design-style` on `<particle-pro>` · `data-particles-style` in declarative HTML.
- [ ] **Backdrop, bleed & GPU**: Set `background: 'transparent'` over styled elements; use `overflow: 'bleed'` + `bleedPadding` for escaping sparks; register `particlepro/webgl` only when `count > 1000` or `renderer: 'webgl'`.

### Phase 3: Verification
- [ ] **Typecheck & build**: Run project typecheck (`tsc --noEmit`) and build (or validate JSON against `particlepro/schema`).
- [ ] **Lifecycle & StrictMode**: Confirm `'use client'` in Next.js App Router, client-only mount, and `handle.destroy()` on unmount.
- [ ] **Interaction & a11y**: Confirm buttons/links remain clickable (`pointer-events: none` on decorative layers), `aria-hidden="true"`, `respectReducedMotion: true`, `autoPauseOffscreen: true`, and mobile Canvas 2D `count <= 150`.

### Phase 4: Anti-Footguns (Never Do These)
- [ ] Never instantiate `Particles` during SSR.
- [ ] Never forget `Particles.registerPresets(presetOptionsMap)` when using `preset: '<id>'` in bundler builds.
- [ ] Never pass a `DesignStyle` string to React's CSS `style` prop or HTML `style="..."`.
- [ ] Never hand-roll `<canvas>` + `ResizeObserver` wrappers when `Particles.attach()` handles it automatically.

---

## 1. Choose the Right Installation Method

Match the host project's stack — do not introduce a bundler into a plain HTML or server-rendered site.

| Stack | Installation | Subpath / Script |
| --- | --- | --- |
| JS/TS bundler (Vite, Next, Nuxt, SvelteKit, Astro) | `npm install particlepro` | `particlepro`, `particlepro/presets`, `particlepro/react`, `particlepro/vue`, `particlepro/svelte`, `particlepro/webgl`, `particlepro/elements` |
| Plain HTML / Django / Laravel / Rails / WordPress | 1-line CDN `<script>` (pin major/exact version) | `https://cdn.jsdelivr.net/npm/particlepro@1/dist/browser.global.js` (or `https://unpkg.com/particlepro@1/dist/browser.global.js`) |

The browser bundle (`particlepro/browser` / `browser.global.js`) auto-registers all 400 presets, WebGL2 support, `<particle-pro>`, and `data-particles` on `DOMContentLoaded`.

---

## 2. Match the Host Site's Theme with Design Languages (`style`)

**Inspect whether the target page is light-mode or dark-mode before choosing a preset.** Never drop glowing neon dark-mode particles onto a crisp white, cream, or paper website.

ParticlePro's `style` option (`DesignStyle`) switches the particle renderer between **11 authentic Design Languages**:

| `style` (`DesignStyle`) | Aesthetic & Behavior | Best For |
| --- | --- | --- |
| `'default'` | Clean geometric & glowing particles | Dark SaaS, cosmic, gaming, general UI |
| `'modern-fluid'` | Antigravity-inspired fluid radial dashes & velocity-reactive motion (pairs with `pattern: 'fluid-ring'`) | Clean light OR dark modern AI / SaaS heroes |
| `'swiss-brutalist'` | High-contrast monochrome Swiss grid marks & crisp ink geometry | Minimalist, Swiss typographic, light editorial sites |
| `'editorial-pastel'` | Soft, airy translucent pastel spheres (pairs with `pattern: 'pastel-orbs'`) | Warm white / cream editorial & lifestyle sites |
| `'duotone'` | Risograph-style two-tone overprint layering | Indie studios, publications, creative portfolios |
| `'liquid-glass'` | Specular frosted-glass refraction & translucent highlights | iOS/macOS-inspired glassmorphic light/dark UI |
| `'plushy'` | Tactile 3D-shaded soft clay / plushy spheres | Playful consumer products, bright landing pages |
| `'pencil-sketch'` | Hand-drawn graphite strokes & notebook cross-hatching | Paper, education, docs & sketchbook aesthetics |
| `'ink-blueprint'` | Technical CAD drafting lines, ticks & blueprint ink | Engineering tools, architecture & developer docs |
| `'halftone'` | Vintage print Ben-Day dot screen shading | Creative agencies, posters & zine layouts |
| `'ink-wash'` | Traditional *Shuimo* (水墨画) sumi-ink wash & calligraphic diffusion | Light rice-paper art sites, Donghua/Xianxia & poetic editorial themes |

### Motion Kernels for Creative/Interactive UI, 2D/3D Custom Shapes, Particle Typography, Donghua Xianxia & Matrix Code
- **`pattern: 'agent-swarm'`**: Autonomous multi-agent swarm nodes with coordinated steering and constellation mesh links (`agent-swarm-network`).
- **`pattern: 'jellyfish'`**: Pulsing bioluminescent jellyfish bells with trailing undulating tentacles (`bioluminescent-jellyfish`).
- **`pattern: 'window-rain'`**: Realistic condensation and sliding raindrop beads streaking down glass panes (`window-raindrops-glass`).
- **`pattern: 'breathing-canvas'`**: Meditative rhythmic inhale/exhale radial pulse field tuned for calm, wellness, and focus UIs (`calm-breathing-canvas`).
- **`pattern: 'wave-3d'`**: Perspective-projected rolling 3D ocean/terrain particle mesh wave (`ocean-wave-3d`).
- **`pattern: 'particle-field-3d'`**: Immersive spatial 3D volumetric depth-layered particle field (`spatial-field-3d`).
- **`pattern: 'emoji-rain'`**: Cascading customizable emoji & Unicode glyph stream powered by `shape: 'emoji'` and `emojis` (`custom-emoji-party`).
- **`pattern: 'snake-game'`**: Autonomous retro arcade snake gliding, turning, and chasing targets across a dot grid (`retro-snake-arena`).
- **`pattern: 'ink-brush'`**: Expressive *Xieyi* painterly calligraphic ink-brush ribbon strokes (`xieyi-ink-brush-scroll`).
- **`pattern: 'spray-paint'`**: Interactive aerosol spray-can mist and splatter clouds reacting to pointer motion (`interactive-spray-can`).
- **`pattern: 'text-3d'`**: Depth-extruded rotating 3D particle letters (`textDepth`, `tiltX`, `rotation`) with perspective camera projection across all 11 Design Languages.
- **`pattern: 'svg-shape'`**: Zero-DOM pure-math SVG `<path d="...">` and 2D silhouette sampler (SSR/Node-safe). Renders any of the 8 built-in 2D vector targets (`shapeTarget`) or an arbitrary inline SVG path (`shapePath`) in `'outline'` or `'fill'` mode (`shapeMode`).
- **`pattern: 'shape-3d'`**: Rotating 3D parametric geometric sculptures (`torus-knot`, `mobius`, `icosahedron`, `octahedron`, `pyramid`, `astrolabe`, `hyperboloid`, `fibonacci-shell`) with configurable spin (`rotation`) and X-axis pitch tilt (`tiltX`).
- **`pattern: 'shape-morph'`**: Smooth spring-interpolated morphing across an ordered `morphSequence` mixing 2D shapes, 3D sculptures, custom SVG paths, and `text:...` targets — cycling automatically on `textInterval` or scrubbed directly with scroll/UI via `morphProgress` (`0..1`).
- **`pattern: 'text'`**: Interactive particle typography sampled via ParticlePro's zero-dep offscreen font sampler (with SSR/Node bitmap fallback and `document.fonts.ready` webfont refresh), featuring pointer scatter and spring-return-to-text physics (`textSpring`).
- **`pattern: 'text-fireworks'`**: Ballistic rockets launch, explode in mid-air, dynamically spell custom words/phrases, and cascade with gravity and fade.
- **`pattern: 'text-morph'`**: Smooth spring-interpolated word-to-word morphing cycling through an array or pipe-delimited sequence of words on `textInterval`.
- **`pattern: 'text-wave'`**: Flowing sinusoidal wave modulation across sampled particle letterforms.
- **`pattern: 'fluid-ring'`**: Spring-tracked hollow undulating radial dash field that smoothly follows the pointer and emits ripples/pulses on click. Pairs natively with `style: 'modern-fluid'`.
- **`pattern: 'pastel-orbs'`**: Soft, buoyant atmospheric spheres engineered for clean light and editorial hero backgrounds. Pairs natively with `style: 'editorial-pastel'`, `'liquid-glass'`, or `'plushy'`.
- **`pattern: 'flying-swords'`** (*Wan Jian Gui Zong*): Soaring formations of luminous spirit swords sweeping in unison. Pairs naturally with `shape: 'sword'` and `'default'` or `'ink-wash'` style.
- **`pattern: 'spirit-arrows'`**: Ethereal high-velocity arrow volleys with directional velocity arcs. Pairs naturally with `shape: 'arrow'`.
- **`pattern: 'bagua-array'`** (*Bagua Jianzhen*): Sacred rotating Bagua trigram rings and immortal sword-array geometry.
- **`pattern: 'hanzi-stream'`** (*Spirit Talisman Calligraphy*): Flowing calligraphic Hanzi talisman glyphs and mystic script streams. Pairs naturally with `shape: 'hanzi'` and `style: 'ink-wash'`.
- **`pattern: 'matrix-rain'`**: Cascading `101010100` binary streams, code arrays (`[]`, `{}`), and cyber symbols with bright leading head-character highlights. Pairs naturally with `shape: 'symbol'` (works on both dark cyber terminals and light Swiss terminal themes).

### How to Pass Design Style Across Surfaces
- **Vanilla JS / `Particles.attach()` / `Particles.burst()`**: pass `style: 'swiss-brutalist'` directly in `ParticleOptions` / `AttachOptions`.
- **`<particle-pro>` Web Component**: use the **`design-style`** attribute (`<particle-pro preset="swiss-grid-mono" design-style="swiss-brutalist">`) — do **NOT** use the HTML `style` attribute, which is reserved for inline CSS.
- **Declarative `data-particles` HTML**: use **`data-particles-style`** (`<section data-particles="liquid-glass-bubbles" data-particles-style="liquid-glass">`).
- **React `<ParticlePro>` (`particlepro/react`)**: pass `options={{ style: 'modern-fluid' }}` (or select a Design Language preset via `preset="..."`), because the component's top-level `style` prop is React `CSSProperties` for the wrapper element.

---

## 3. Prefer Curated Presets Over Giant Hand-Rolled Configs

**Always start from a named preset** in `particlepro/presets` and override only 1–3 properties (e.g., `colors`, `count`, `speed`, `opacity`) to match the site's design tokens.

- Register presets once before referencing `preset: '<id>'` in JS/TS bundlers:
  ```ts
  import { Particles } from 'particlepro';
  import { presetOptionsMap } from 'particlepro/presets';

  Particles.registerPresets(presetOptionsMap);
  ```
- Discover presets programmatically with `searchPresets(query)`, `getPresetsByCategory(category)`, or `getPreset(id)` from `particlepro/presets`.
- Preset categories (`PresetCategory`, 13 total): `design-languages`, `shapes-3d`, `typography-text`, `donghua-xianxia`, `matrix-code`, `ambient`, `cosmic-3d`, `weather`, `ui-bursts`, `geometric-cyber`, `organic-fluid`, `festive`, `cursor-scroll`.
- **High-signal Signature Creative, Interactive & Emoji starter presets** (v1.4.1 — 16 new presets folded cleanly across existing categories):
  - AI & Multi-Agent Network: `agent-swarm-network` (`agent-swarm`)
  - Bioluminescent Organic Fluid: `bioluminescent-jellyfish` (`jellyfish`)
  - Atmospheric Glass Weather: `window-raindrops-glass` (`window-rain`)
  - Meditative / Wellness Ambient: `calm-breathing-canvas` (`breathing-canvas`)
  - Perspective 3D Spatial Fields & Waves: `ocean-wave-3d` (`wave-3d`), `spatial-field-3d` (`particle-field-3d`)
  - Custom Emoji Streams & Reaction Bursts: `custom-emoji-party` (`emoji-rain` + `shape: 'emoji'`), `emoji-reaction-burst` (`shape: 'emoji'` burst)
  - Retro Arcade & Interactive Art: `retro-snake-arena` (`snake-game`), `xieyi-ink-brush-scroll` (`ink-brush` + `ink-wash`), `interactive-spray-can` (`spray-paint`)
- **High-signal 2D/3D Custom Shapes, SVG Paths & Morphing starter presets** (`shapes-3d` — 29 presets):
  - 3D Extruded Typography: `text3d-swiss-monolith` (`text-3d` + `swiss-brutalist`)
  - 3D Parametric Sculpture: `sculpture-torus-knot` (`shape-3d` + `torus-knot`)
  - 2D Vector Silhouette & Ink Wash: `svg-lotus-inkwash` (`svg-shape` + `lotus` + `ink-wash`)
  - Multi-Stage Brand Morph: `morph-brand-story` (`shape-morph` across shapes & brand text)
  - Discover all 29 shape/SVG/3D presets programmatically via `getPresetsByCategory('shapes-3d')` or `searchPresets('morph')`.
- **High-signal Particle Typography & Text Fireworks starter presets** (`typography-text` — 27 presets):
  - Mid-Air Text Fireworks: `text-fireworks-celebration`
  - Hero Multi-Word Morph: `text-morph-hero`
  - Light & Editorial Design Languages: `text-swiss-stipple` (`swiss-brutalist`), `text-liquid-glass` (`liquid-glass`), `text-pencil-sketch` (`pencil-sketch`), `text-ink-wash-calligraphy` (`ink-wash`)
  - Cyber & Xianxia Typography: `text-matrix-binary` (`matrix` binary glyph text), `text-xianxia-swords` (flying spirit sword letterforms)
  - Discover all 27 typography presets programmatically via `getPresetsByCategory('typography-text')` or `searchPresets('text')`.
- **High-signal Light-Theme & Design-Language starter presets** (category: `design-languages`):
  - Modern Fluid Hero (Light or Dark): `antigravity-fluid-ring` (`fluid-ring` + `modern-fluid`)
  - Warm Editorial / Cream Light Hero: `editorial-pastel-orbs` (`pastel-orbs` + `editorial-pastel`)
  - Minimalist / Swiss Typography Site: `swiss-grid-mono` (`swiss-brutalist`)
  - Frosted Glass / iOS Light UI: `liquid-glass-bubbles` (`liquid-glass`)
  - Playful Tactile 3D Landing Page: `plushy-pastel-balls` (`plushy`)
  - Paper / Notebook / Hand-Drawn Site: `pencil-sketch-notebook` (`pencil-sketch`)
  - Engineering / Technical Blueprint Docs: `ink-blueprint-constellation` (`ink-blueprint`)
  - Indie Print / Risograph Studio: `duotone-risograph-drift` (`duotone`)
- **High-signal Donghua Xianxia & Matrix Code starter presets** (`donghua-xianxia` — 39 presets, `matrix-code` — 20 presets):
  - Flying Spirit Swords (*Wan Jian Gui Zong*): `wan-jian-gui-zong` (dark azure), `wan-jian-shuimo` (light rice-paper `ink-wash`), `yujian-azure-flight` (transparent backdrop)
  - Sacred Bagua Sword Array (*Bagua Jianzhen*): `bagua-immortal-array` (dark golden Daoist), `bagua-ink-scroll` (light rice-paper `ink-wash`), `zhuxian-crimson-array` (crimson battle qi)
  - Spirit Arrows & Hanzi Talismans: `meteor-spirit-arrows`, `ink-archer-volley` (light `ink-wash`), `golden-talisman-runes`, `shuimo-calligraphy-drift` (light `ink-wash`), `sword-qi-burst` (click burst)
  - Matrix Binary & Cyber Code Rain: `matrix-binary-rain` (classic emerald `101010`), `matrix-array-syntax` (IDE brackets/arrays), `matrix-light-terminal` (light Swiss binary paper), `matrix-blueprint-data` (light `ink-blueprint`), `matrix-orbital-code` (3D binary sphere), `matrix-click-compile` (click burst), `matrix-cursor-decode` (interactive lens)
  - Discover all 39 Donghua Xianxia and 20 Matrix Code presets programmatically via `getPresetsByCategory('donghua-xianxia')`, `getPresetsByCategory('matrix-code')`, or `searchPresets(...)`.
- **High-signal Dark-Theme & Classic starter presets**:
  - SaaS / Editorial Heroes: `saas-aurora-drift`, `velvet-dust-motes`, `soft-bokeh-orbs`, `minimal-dot-field`
  - Glass Cards: `glassmorphic-halo`
  - 3D Cosmic & AI Visuals: `deep-space-warp`, `spiral-galaxy-core`, `neutron-starfield`, `crystal-fibonacci-sphere`, `quantum-double-helix`
  - Weather: `gentle-snowfall`, `neon-cyber-rain`, `monsoon-downpour`
- Validate custom configs against the shipped JSON Schema at `particlepro/schema` (`schema/preset.schema.json`).
- Use CSS custom properties in `colors` so effects automatically follow light/dark themes:
  `colors: ['var(--accent)', 'var(--accent-soft)', 'var(--foreground)']`.

---

## 4. Attach Effects to Any Element (`Particles.attach`)

Do not manually build wrapper `<canvas>` overlays with brittle `ResizeObserver` boilerplate. Use `Particles.attach(elementOrSelector, options)`:

```ts
import { Particles } from 'particlepro';
import { presetOptionsMap } from 'particlepro/presets';

Particles.registerPresets(presetOptionsMap);

const handle = Particles.attach('#hero-card', {
  preset: 'antigravity-fluid-ring',
  style: 'modern-fluid',    // DesignStyle
  layer: 'background',      // 'background' | 'foreground' | 'overlay' | 'border'
  trigger: 'visible',       // 'always' | 'hover' | 'click' | 'focus' | 'visible' | 'scroll'
  overflow: 'clip',         // 'clip' | 'bleed'
  background: 'transparent',
});

// Later, update live without recreating:
handle.configure({ speed: 0.8 });

// Always clean up on unmount / route teardown:
handle.destroy();
```

### Layering Rules (`AttachLayer`)
- `'background'` — Renders behind element content. Best for heroes, cards, panels, modals. Always set `background: 'transparent'` if the element already has a CSS background or gradient.
- `'foreground'` — Renders in front of content with `pointer-events: none` (e.g., gentle snowfall, atmospheric dust, light sparkles). Keep `opacity <= 0.6` so text stays legible.
- `'overlay'` — Full-bounds overlay layer (e.g., celebratory sweeps, focus highlights, hover shimmer).
- `'border'` — Perimeter/frame accent layer (pairs naturally with `pattern: 'border-orbit'` and `overflow: 'bleed'`).

### Activation Triggers (`AttachTrigger`)
- `'visible'` — Runs only while the element is in the viewport (recommended default for page sections).
- `'always'` — Always active while visible on screen.
- `'hover'` — Activates on pointer hover (great for cards, CTAs, feature tiles).
- `'click'` — Emits a timed burst (`burstDuration`, ms) on click.
- `'focus'` — Emits/activates on keyboard or pointer focus (great for inputs, search bars, command palettes).
- `'scroll'` — Responds to scroll progress / movement.

### Bleeding Outside Rounded Buttons & Cards (`overflow: 'bleed'`)
When sparks, confetti, or border orbits should fly **beyond** a button or card boundary, set:
```ts
Particles.attach(ctaButton, {
  pattern: 'sparkle-pop',
  shape: 'star',
  layer: 'overlay',
  trigger: 'hover',
  overflow: 'bleed',
  bleedPadding: 40, // extra CSS pixels around the host element
});
```

---

## 5. One-Shot Bursts, Custom Emoji Particles, Particle Typography & 2D/3D Custom Shapes (`Particles.burst`, `emojis`, `Particles.burstText`, SVG/3D/Morph)

### One-Shot Click & Celebration Bursts (`Particles.burst`)

Use `Particles.burst()` for button clicks, checkout confirmations, likes, form submissions, and achievements. It spawns an ephemeral overlay burst and cleans itself up automatically.

```ts
import { Particles } from 'particlepro';

button.addEventListener('click', (event) => {
  Particles.burst(event.currentTarget as HTMLElement, {
    pattern: 'confetti',
    shape: 'confetti',
    count: 42,
    duration: 1100,
    colors: ['#6366f1', '#22d3ee', '#f59e0b', '#ec4899'],
  });
});

// Or trigger at exact viewport coordinates:
Particles.burst({ x: 420, y: 260 }, {
  pattern: 'sparkle-pop',
  shape: 'spark',
  count: 28,
  duration: 850,
});
```

### Custom Emoji Particles (`shape: 'emoji'` & `emojis` Option)

Use `shape: 'emoji'` (17th built-in `ParticleShape`) together with `emojis: readonly string[]` on **any** pattern (`emoji-rain`, `confetti`, `fountain`, `bubbles`, `burst`, etc.) or one-shot `Particles.burst()` reaction:

```ts
// Continuous custom emoji rain
Particles.attach('#party-banner', {
  pattern: 'emoji-rain',
  shape: 'emoji',
  emojis: ['🚀', '✨', '🔥'],
  count: 42,
  layer: 'foreground',
  trigger: 'visible',
  background: 'transparent',
});

// One-shot custom emoji reaction burst from a button
Particles.burst('#react-btn', {
  preset: 'emoji-reaction-burst',
  shape: 'emoji',
  emojis: ['🚀', '✨', '🔥'],
  count: 28,
  duration: 1200,
});
```

In **Zero-JS HTML / Web Components** (`emojis` on `<particle-pro>` and `data-particles-emojis` on any element):

```html
<particle-pro
  pattern="emoji-rain"
  shape="emoji"
  emojis="🚀, ✨, 🔥"
  count="40"
  layer="background"
></particle-pro>

<section
  data-particles="custom-emoji-party"
  data-particles-shape="emoji"
  data-particles-emojis="🚀, ✨, 🔥"
  data-particles-layer="background"
></section>
```

### Particle Typography & One-Shot Text Fireworks (`Particles.burstText` & `useParticleTextBurst`)

All 4 typography kernels (`text`, `text-fireworks`, `text-morph`, `text-wave`) work with any of the 11 Design Languages and accept 6 dedicated options:

| Option | Type | Default / Range | Purpose |
| --- | --- | --- | --- |
| `text` | `string \| readonly string[]` | supports `\n` multiline or word array | Text or word sequence to sample (`"A \| B \| C"` in HTML attributes) |
| `textFont` | `string` | CSS font family | System font, Google Font, or custom webfont (`document.fonts.ready` auto-refreshes) |
| `textWeight` | `number \| string` | `400..900` or `'bold'` | Font weight used by the offscreen sampler |
| `textMode` | `'fill' \| 'outline'` | `'fill'` | Filled letter interiors or crisp hollow contours |
| `textSpring` | `number` | `0.02..0.5` | Spring stiffness for scatter-return & word morphing |
| `textInterval` | `number` | `1..20` (seconds) | Hold/cycle interval for `text-morph` and `text-fireworks` |

```ts
// Attach a continuous particle headline or text fireworks banner
Particles.attach('#hero-headline', {
  pattern: 'text-fireworks',
  text: ['LAUNCHED', 'PARTICLEPRO'],
  textMode: 'fill',
  textSpring: 0.14,
  textInterval: 3.5,
  layer: 'background',
  trigger: 'visible',
});

// Fire a self-cleaning one-shot Text Firework burst from any element or { x, y } point
Particles.burstText('#deploy-btn', 'SHIPPED!', {
  colors: ['#6366f1', '#22d3ee', '#f59e0b', '#ec4899'],
  count: 260,
  duration: 2400,
});
```

In **React** (`particlepro/react`), use `useParticleTextBurst()` for click celebrations:

```tsx
'use client';
import { useParticleTextBurst } from 'particlepro/react';

export function CelebrateButton() {
  const burstText = useParticleTextBurst({ colors: ['#6366f1', '#22d3ee', '#f59e0b'] });
  return <button onClick={(e) => burstText(e.currentTarget, 'SHIPPED!')}>Ship It</button>;
}
```

In **Zero-JS HTML / Web Components**:

```html
<particle-pro
  pattern="text-morph"
  text="ANY ELEMENT | ANY LAYER | ANY STYLE"
  text-mode="outline"
  design-style="swiss-brutalist"
  layer="background"
></particle-pro>

<section
  data-particles="text-swiss-stipple"
  data-particles-text="PARTICLEPRO"
  data-particles-text-mode="outline"
></section>
```

### 2D/3D Custom Shapes, SVG Paths, 3D Extruded Letters & Scroll-Scrubbable Morphing

All 4 dimensional kernels (`text-3d`, `svg-shape`, `shape-3d`, `shape-morph`) work with all 11 Design Languages, require zero browser SVG DOM (100% SSR/Node-safe pure-math SVG `<path>` parsing), and accept **7 dedicated options**:

| Option | Type | Default / Range | Purpose |
| --- | --- | --- | --- |
| `shapeTarget` | `BuiltinShapeTarget` | 16 built-in names | Built-in 2D vector silhouette (`svg-shape`) or 3D parametric sculpture (`shape-3d`) |
| `shapePath` | `string` | SVG `<path d="...">` | Arbitrary inline SVG path string parsed in pure math for `svg-shape` or `shape-morph` |
| `shapeMode` | `'fill' \| 'outline'` | `'outline'` / `'fill'` | Sample perimeter contour (`'outline'`) or filled interior (`'fill'`) for 2D/SVG shapes |
| `textDepth` | `number` | `0.05..1.5` | Z-axis extrusion thickness for `text-3d` |
| `tiltX` | `number` | `-1.5..1.5` (radians) | 3D camera X-axis pitch tilt for `text-3d`, `shape-3d`, and `shape-morph` |
| `morphSequence` | `readonly string[]` | e.g. `['torus-knot', 'icosahedron', 'text:PRO']` | Ordered list of `BuiltinShapeTarget` names, SVG paths, or `text:<word>` states for `shape-morph` |
| `morphProgress` | `number \| null` | `0..1` or `null` | Manual/scroll-driven morph scrub in `[0, 1]` (`null` = automatic cycle on `textInterval`) |

**16 Built-In Shape Targets (`BuiltinShapeTarget`)**:
- **8 2D Vector Silhouettes**: `infinity`, `lotus`, `lightning`, `crown`, `shield`, `rocket`, `heart-vector`, `star-burst`
- **8 3D Parametric Sculptures**: `torus-knot`, `mobius`, `icosahedron`, `octahedron`, `pyramid`, `astrolabe`, `hyperboloid`, `fibonacci-shell`

```ts
// 1. 3D Extruded Rotating Letters
Particles.attach('#hero-3d', {
  pattern: 'text-3d',
  text: 'PARTICLEPRO',
  textDepth: 0.45,
  tiltX: 0.25,
  rotation: 0.35,
  style: 'swiss-brutalist',
  layer: 'background',
  trigger: 'visible',
});

// 2. Arbitrary SVG <path d="..."> Silhouette (zero-DOM pure-math parser)
Particles.attach('#logo-particles', {
  pattern: 'svg-shape',
  shapePath: 'M 50 10 L 90 90 L 10 90 Z',
  shapeMode: 'outline',
  style: 'ink-wash',
  layer: 'background',
  trigger: 'visible',
});

// 3. Scroll-Scrubbable Shape-to-Word Morph
const morph = Particles.attach('#story', {
  pattern: 'shape-morph',
  morphSequence: ['torus-knot', 'icosahedron', 'lotus', 'text:PRO'],
  morphProgress: 0, // update on scroll via morph.configure({ morphProgress: t })
  tiltX: 0.3,
  layer: 'background',
  trigger: 'visible',
});
```

In **Zero-JS HTML / Web Components** (`shape-target`, `shape-path`, `shape-mode`, `text-depth`, `tilt-x`, `morph-sequence`, `morph-progress`):

```html
<particle-pro
  pattern="shape-3d"
  shape-target="torus-knot"
  tilt-x="0.35"
  layer="background"
></particle-pro>

<particle-pro
  pattern="svg-shape"
  shape-path="M 50 10 L 90 90 L 10 90 Z"
  shape-mode="outline"
  design-style="ink-wash"
  layer="background"
></particle-pro>

<particle-pro
  pattern="shape-morph"
  morph-sequence="torus-knot | icosahedron | text:PRO"
  morph-progress="0.5"
  layer="background"
></particle-pro>
```

---

## 6. Framework & Zero-JS Integrations

### SSR & StrictMode Safety (Mandatory)
- **Never** instantiate `Particles`, `Particles.attach()`, or `Particles.burst()` during Server-Side Rendering (Next.js Server Components, Nuxt SSR, SvelteKit SSR, Astro frontmatter).
- In **Next.js App Router**, add `'use client'` at the top of any component mounting ParticlePro.
- Initialize inside mount effects (`useEffect`, `onMounted`, Svelte action) and **always** call `destroy()` in the cleanup callback so React 18/19 StrictMode double-mounts and SPA route transitions never leak canvases or RAF loops.

### React (`particlepro/react`)
Import React components/hooks (`ParticlePro`, `useParticles`, `useParticleBurst`, `useParticleTextBurst`) from `particlepro/react` (or wrap `Particles.attach()` in `useEffect` with cleanup). Mark client components with `'use client'`. Remember to pass custom `DesignStyle` via `options={{ style: 'modern-fluid' }}` (or `designStyle="modern-fluid"`, or via a named `preset`) since top-level `style` is React inline `CSSProperties`.

### Vue 3 (`particlepro/vue`)
Import Vue 3 component/composable from `particlepro/vue` (or call `Particles.attach()` inside `onMounted` and `destroy()` in `onBeforeUnmount`).

### Svelte 4/5 (`particlepro/svelte`)
Use the Svelte action from `particlepro/svelte` (`use:particles={options}`), which handles mount, reactive `update()`, and `destroy()` automatically.

### Plain HTML / Django / Laravel / Rails / WordPress (Zero-JS)
Include `browser.global.js` once (e.g., before `</body>`) and annotate any element with `data-particles` or use `<particle-pro>`:

```html
<!-- Declarative attribute on any existing element (light-mode hero example) -->
<section
  class="hero"
  data-particles="antigravity-fluid-ring"
  data-particles-style="modern-fluid"
  data-particles-layer="background"
  data-particles-trigger="visible"
  data-particles-background="transparent"
>
  <h1>Ship faster with confidence</h1>
</section>

<!-- Or native Web Component (use design-style, not HTML style) -->
<particle-pro
  preset="editorial-pastel-orbs"
  design-style="editorial-pastel"
  layer="background"
  trigger="visible"
>
  <div class="card-body">Editorial pastel backdrop</div>
</particle-pro>

<script src="https://cdn.jsdelivr.net/npm/particlepro@1/dist/browser.global.js" defer></script>
```

---

## 7. WebGL2 High-Count Mode (`particlepro/webgl`)

Canvas 2D is the default and ideal for `<= 600` particles and all 11 artistic Design Languages (`style`). When a scene needs `1,000–50,000` particles (e.g., dense galaxy, warp tunnel, GPU flowfield), register the opt-in WebGL2 renderer:

```ts
import { Particles } from 'particlepro';
import { registerWebGLRenderer } from 'particlepro/webgl';

registerWebGLRenderer(Particles);

const handle = Particles.attach('#hero', {
  pattern: 'galaxy',
  count: 4000,
  renderer: 'auto', // uses WebGL2 when supported, gracefully falls back to Canvas 2D
});
```

---

## 8. Accessibility & Mobile Performance Guardrails

Always enforce these non-negotiable rules:

1. **Reduced Motion**: Keep `respectReducedMotion: true` (the default). Never disable it unless the user explicitly asks for an opt-in override paired with a visible pause toggle.
2. **Screen Readers**: Managed canvases set `aria-hidden="true"`. Keep all meaningful text, links, and controls outside the canvas.
3. **Non-Blocking Pointer Input**: Never trap clicks or scroll gestures behind a decorative canvas. Decorative `background`/`foreground`/`overlay` layers must preserve normal scrolling and keep buttons/links clickable (`pointer-events: none`).
4. **Pause Control**: For persistent full-viewport ambient scenes, consider exposing a keyboard-accessible pause/resume control (`handle.pause()` / `handle.start()`).
5. **Mobile Performance Budgets**:
   - Keep `autoPauseOffscreen: true` and `adaptiveFps: true` enabled (both default `true`).
   - Prefer presets where `mobileSafe: true`.
   - On mobile viewports (`window.innerWidth < 768`), cap Canvas 2D `count <= 150`, `pixelRatio <= 1.5`, and avoid high `glow` + all-pairs `links` simultaneously.

---

## 9. Consuming "Copy for AI Agent" JSON from ParticlePro Studio

When a user pastes a JSON snippet generated by ParticlePro Studio's **"Copy for AI Agent"** button, it typically contains fields like:

```json
{
  "library": "particlepro",
  "preset": "antigravity-fluid-ring",
  "layer": "background",
  "trigger": "visible",
  "overflow": "clip",
  "options": {
    "pattern": "fluid-ring",
    "style": "modern-fluid",
    "shape": "streak",
    "count": 160,
    "speed": 0.65,
    "colors": ["#111827", "#3b82f6", "#6366f1"],
    "background": "transparent"
  }
}
```

Follow this exact workflow when you receive a Studio JSON payload:

1. **Inspect the user's project first** (`package.json`, framework, light/dark styling, target component/page).
2. **Install `particlepro`** with the project's existing package manager (or add the pinned CDN script for non-bundler HTML/CMS sites). Do not alter unrelated dependencies.
3. **Register presets** (`Particles.registerPresets(presetOptionsMap)`) if `preset` is present, and register WebGL2 (`registerWebGLRenderer(Particles)`) if `options.renderer === 'webgl'` or `options.count > 1000`.
4. **Merge top-level attachment props (`layer`, `trigger`, `overflow`, `bleedPadding`, `zIndex`, `burstDuration`) with `options`** into a single `AttachOptions` object passed to `Particles.attach()` (or to `<ParticlePro options={...}>` / `<particle-pro design-style="...">`).
5. **Preserve host layout & readability**: Ensure the host element has a non-zero size and readable contrast; set `background: 'transparent'` if attaching onto an already-styled card or hero so the host's CSS background shines through.
6. **Verify**: Check TypeScript types (`tsc --noEmit` / project build), ensure `destroy()` runs on unmount, confirm links/buttons remain clickable, and check `prefers-reduced-motion: reduce`.

---

## 10. Complete Options Quick Reference (`ParticleOptions`)

- **100 Patterns**:
  - 2D Ambient & Weather (16): `snow`, `rain`, `fireflies`, `confetti`, `dust`, `bubbles`, `petals`, `embers`, `aurora`, `fog`, `pastel-orbs`, `window-rain`, `breathing-canvas`, `storm-lightning`, `sky-lanterns`, `stardust-veil`
  - 2D Dynamic, Kinetic & Creative (18): `wave`, `vortex`, `fountain`, `constellation`, `flowfield`, `matrix`, `matrix-rain`, `ascii-plasma`, `ripples`, `border-orbit`, `bento-border-glow`, `fluid-ring`, `agent-swarm`, `jellyfish`, `emoji-rain`, `snake-game`, `ink-brush`, `spray-paint`
  - Silk, Halftone, Lissajous, Dust & Sparks (9): `silk-ribbons`, `petal-shatter`, `lissajous-orbit`, `metaball-drift`, `kinetic-halftone-wave`, `bokeh-dust`, `hand-sparkler`, `spark-cascade`, `stardust-release`
  - Chinese Donghua & Xianxia (15): `flying-swords`, `spirit-arrows`, `bagua-array`, `hanzi-stream`, `ink-scroll-wash`, `gold-devouring-bugs`, `yin-yang-spiral`, `sakura-yin-yang`, `summoning-formation`, `seal-script-wall`, `sword-rain`, `lightning-network`, `spirit-sword-orbit`, `lotus-flame-array`, `moonlit-bubbles`
  - Abstract Generative & Shader-Style (8): `wave-mesh-ribbon`, `voxel-heightfield`, `nebula-wave-dunes`, `harmonic-line-wave`, `flow-halftone-field`, `emerald-bokeh-wave`, `radial-dot-tunnel`, `string-art-vortex`
  - Sculptural, Hologram, Plasma & Quantum Atomic (7): `audio-halo-ring`, `holo-bust`, `data-grid-plane`, `contour-lines`, `plasma-orb-shell`, `atomic-orbital`, `type-orbital-ring`
  - Perspective 3D (15): `stars`, `galaxy`, `sphere`, `helix`, `tunnel`, `torus`, `cube`, `dna`, `wave-3d`, `particle-field-3d`, `black-hole`, `strange-attractor`, `warp-sparks`, `noise-sphere`, `magnetic-dipole`
  - Event & Burst (4): `burst`, `fireworks`, `sparkle-pop`, `shockwave`
  - Particle Typography & Text Fireworks (4): `text`, `text-fireworks`, `text-morph`, `text-wave`
  - 2D/3D Custom Shapes, SVG Paths & Morphing (4): `text-3d`, `svg-shape`, `shape-3d`, `shape-morph`
- **16 Built-In Shape Targets (`BuiltinShapeTarget`)**: `infinity`, `lotus`, `lightning`, `crown`, `shield`, `rocket`, `heart-vector`, `star-burst` (2D vectors); `torus-knot`, `mobius`, `icosahedron`, `octahedron`, `pyramid`, `astrolabe`, `hyperboloid`, `fibonacci-shell` (3D parametric sculptures)
- **11 Design Languages (`style`)**: `default`, `modern-fluid`, `swiss-brutalist`, `editorial-pastel`, `duotone`, `liquid-glass`, `plushy`, `pencil-sketch`, `ink-blueprint`, `halftone`, `ink-wash`
- **17 Shapes**: `circle`, `glow`, `ring`, `star`, `diamond`, `square`, `triangle`, `hex`, `streak`, `confetti`, `spark`, `heart`, `sword`, `arrow`, `hanzi`, `symbol`, `emoji`
- **9 Interaction Modes**: `none`, `repel`, `attract`, `connect`, `vortex`, `orbit`, `bubble`, `pulse`, `scatter`
- **4 Blend Modes**: `source-over`, `lighter`, `screen`, `multiply`
- **Key Controls**: `preset`, `pattern`, `style`, `shape`, `emojis` (`readonly string[]`), `count` (`0..50000`), `speed` (`0..20`), `size` (`0.1..100`), `sizeVariation` (`0..1`), `opacity` (`0..1`), `colors`, `background`, `glow` (`0..30`), `trail` (`0..0.95`), `links` (`boolean | { enabled, distance, opacity, width }`), `gravity` (`-2..2`), `turbulence` (`0..3`), `spread` (`0.1..5`), `rotation` (`-10..10`), `perspective` (`100..5000`), `interaction` (`0..500`), `interactionStrength` (`0..5`), `pixelRatio` (`0.5..4`), `seed` (`number | null`), `respectReducedMotion`, `autoPauseOffscreen`, `adaptiveFps`, `maxFps` (`15..240`), `renderer` (`'canvas2d' | 'webgl' | 'auto'`), `text` (`string | string[]`), `textFont`, `textWeight`, `textMode` (`'fill' | 'outline'`), `textSpring` (`0.02..0.5`), `textInterval` (`1..20`), `shapeTarget` (`BuiltinShapeTarget`), `shapePath` (`string`), `shapeMode` (`'fill' | 'outline'`), `textDepth` (`0.05..1.5`), `tiltX` (`-1.5..1.5`), `morphSequence` (`readonly string[]`), `morphProgress` (`number | null` in `0..1`), `autoStart`.
