---
name: particlepro
description: Add, customize, or audit UI particle effects on any web element, layer, or stack using ParticlePro (`particlepro`). Activate when the user asks for hero backgrounds, hover/click sparkles, confetti bursts, 3D starfields/galaxies, weather overlays, card border glows, WebGL2 particle scenes, or pastes a ParticlePro Studio "Copy for AI Agent" JSON payload into React, Next.js, Vue, Nuxt, Svelte, SvelteKit, Astro, plain HTML, Django, Laravel, Rails, or WordPress.
---

# ParticlePro (`particlepro`) — AI Coding Agent Skill

ParticlePro is a zero-dependency, SSR-safe UI particle effects engine that attaches to **any DOM element** on **any stacking layer** across **any web stack** (Canvas 2D + opt-in WebGL2, 30 motion kernels, 12 shapes, 160+ presets).

For full copy-paste recipes (Next.js App Router, React, Vue 3, Svelte 4/5, Astro, Plain HTML, Django, Laravel, Rails, WordPress, WebGL2), read [references/integration-recipes.md](references/integration-recipes.md).

---

## 1. Choose the Right Installation Method

Match the host project's stack — do not introduce a bundler into a plain HTML or server-rendered site.

| Stack | Installation | Subpath / Script |
| --- | --- | --- |
| JS/TS bundler (Vite, Next, Nuxt, SvelteKit, Astro) | `npm install particlepro` | `particlepro`, `particlepro/presets`, `particlepro/react`, `particlepro/vue`, `particlepro/svelte`, `particlepro/webgl`, `particlepro/elements` |
| Plain HTML / Django / Laravel / Rails / WordPress | 1-line CDN `<script>` (pin major/exact version) | `https://cdn.jsdelivr.net/npm/particlepro@1/dist/browser.global.js` (or `https://unpkg.com/particlepro@1/dist/browser.global.js`) |

The browser bundle (`particlepro/browser` / `browser.global.js`) auto-registers all presets, WebGL2 support, `<particle-pro>`, and `data-particles` on `DOMContentLoaded`.

---

## 2. Prefer Curated Presets Over Giant Hand-Rolled Configs

**Always start from a named preset** in `particlepro/presets` and override only 1–3 properties (e.g., `colors`, `count`, `speed`, `opacity`) to match the site's design tokens.

- Register presets once before referencing `preset: '<id>'` in JS/TS bundlers:
  ```ts
  import { Particles } from 'particlepro';
  import { presetOptionsMap } from 'particlepro/presets';

  Particles.registerPresets(presetOptionsMap);
  ```
- Discover presets programmatically with `searchPresets(query)`, `getPresetsByCategory(category)`, or `getPreset(id)` from `particlepro/presets`.
- Preset categories (`PresetCategory`): `ambient`, `cosmic-3d`, `weather`, `ui-bursts`, `geometric-cyber`, `organic-fluid`, `festive`, `cursor-scroll`.
- High-signal starter presets:
  - SaaS / Editorial Heroes: `saas-aurora-drift`, `velvet-dust-motes`, `soft-bokeh-orbs`, `minimal-dot-field`
  - Glass Cards: `glassmorphic-halo`
  - 3D Cosmic & AI Visuals: `deep-space-warp`, `spiral-galaxy-core`, `neutron-starfield`, `crystal-fibonacci-sphere`, `quantum-double-helix`
  - Weather: `gentle-snowfall`, `neon-cyber-rain`, `monsoon-downpour`
- Validate custom configs against the shipped JSON Schema at `particlepro/schema` (`schema/preset.schema.json`).
- Use CSS custom properties in `colors` so effects automatically follow light/dark themes:
  `colors: ['var(--accent)', 'var(--accent-soft)', '#ffffff']`.

---

## 3. Attach Effects to Any Element (`Particles.attach`)

Do not manually build wrapper `<canvas>` overlays with brittle `ResizeObserver` boilerplate. Use `Particles.attach(elementOrSelector, options)`:

```ts
import { Particles } from 'particlepro';
import { presetOptionsMap } from 'particlepro/presets';

Particles.registerPresets(presetOptionsMap);

const handle = Particles.attach('#hero-card', {
  preset: 'saas-aurora-drift',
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

## 4. One-Shot Click & Celebration Bursts (`Particles.burst`)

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

---

## 5. Framework & Zero-JS Integrations

### SSR & StrictMode Safety (Mandatory)
- **Never** instantiate `Particles`, `Particles.attach()`, or `Particles.burst()` during Server-Side Rendering (Next.js Server Components, Nuxt SSR, SvelteKit SSR, Astro frontmatter).
- In **Next.js App Router**, add `'use client'` at the top of any component mounting ParticlePro.
- Initialize inside mount effects (`useEffect`, `onMounted`, Svelte action) and **always** call `destroy()` in the cleanup callback so React 18/19 StrictMode double-mounts and SPA route transitions never leak canvases or RAF loops.

### React (`particlepro/react`)
Import React components/hooks from `particlepro/react` (or wrap `Particles.attach()` in `useEffect` with cleanup). Mark client components with `'use client'`.

### Vue 3 (`particlepro/vue`)
Import Vue 3 component/composable from `particlepro/vue` (or call `Particles.attach()` inside `onMounted` and `destroy()` in `onBeforeUnmount`).

### Svelte 4/5 (`particlepro/svelte`)
Use the Svelte action from `particlepro/svelte` (`use:particles={options}`), which handles mount, reactive `update()`, and `destroy()` automatically.

### Plain HTML / Django / Laravel / Rails / WordPress (Zero-JS)
Include `browser.global.js` once (e.g., before `</body>`) and annotate any element with `data-particles` or use `<particle-pro>`:

```html
<!-- Declarative attribute on any existing element -->
<section
  class="hero"
  data-particles="saas-aurora-drift"
  data-particles-layer="background"
  data-particles-trigger="visible"
>
  <h1>Ship faster with confidence</h1>
</section>

<!-- Or native Web Component -->
<particle-pro preset="crystal-fibonacci-sphere" layer="background" trigger="visible">
  <div class="card-body">Interactive 3D backdrop</div>
</particle-pro>

<script src="https://cdn.jsdelivr.net/npm/particlepro@1/dist/browser.global.js" defer></script>
```

---

## 6. WebGL2 High-Count Mode (`particlepro/webgl`)

Canvas 2D is the default and ideal for `<= 600` particles. When a scene needs `1,000–50,000` particles (e.g., dense galaxy, warp tunnel, GPU flowfield), register the opt-in WebGL2 renderer:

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

## 7. Accessibility & Mobile Performance Guardrails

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

## 8. Consuming "Copy for AI Agent" JSON from ParticlePro Studio

When a user pastes a JSON snippet generated by ParticlePro Studio's **"Copy for AI Agent"** button, it typically contains fields like:

```json
{
  "library": "particlepro",
  "preset": "saas-aurora-drift",
  "layer": "background",
  "trigger": "visible",
  "overflow": "clip",
  "options": {
    "pattern": "aurora",
    "shape": "glow",
    "count": 68,
    "speed": 0.45,
    "colors": ["#38bdf8", "#818cf8", "#34d399"],
    "background": "transparent"
  }
}
```

Follow this exact workflow when you receive a Studio JSON payload:

1. **Inspect the user's project first** (`package.json`, framework, styling, target component/page).
2. **Install `particlepro`** with the project's existing package manager (or add the pinned CDN script for non-bundler HTML/CMS sites). Do not alter unrelated dependencies.
3. **Register presets** (`Particles.registerPresets(presetOptionsMap)`) if `preset` is present, and register WebGL2 (`registerWebGLRenderer(Particles)`) if `options.renderer === 'webgl'` or `options.count > 1000`.
4. **Merge top-level attachment props (`layer`, `trigger`, `overflow`, `bleedPadding`, `zIndex`, `burstDuration`) with `options`** into a single `AttachOptions` object passed to `Particles.attach()` (or to `<ParticlePro>` / `<particle-pro>`).
5. **Preserve host layout & readability**: Ensure the host element has a non-zero size and readable contrast; set `background: 'transparent'` if attaching onto an already-styled card or hero so the host's CSS background shines through.
6. **Verify**: Check TypeScript types (`tsc --noEmit` / project build), ensure `destroy()` runs on unmount, confirm links/buttons remain clickable, and check `prefers-reduced-motion: reduce`.

---

## 9. Complete Options Quick Reference (`ParticleOptions`)

- **30 Patterns**:
  - 2D Ambient/Weather: `snow`, `rain`, `fireflies`, `confetti`, `dust`, `bubbles`, `petals`, `embers`, `aurora`, `fog`
  - 2D Dynamic/Geometric: `wave`, `vortex`, `fountain`, `constellation`, `flowfield`, `matrix`, `ripples`, `border-orbit`
  - Perspective 3D: `stars`, `galaxy`, `sphere`, `helix`, `tunnel`, `torus`, `cube`, `dna`
  - Event/Burst: `burst`, `fireworks`, `sparkle-pop`, `shockwave`
- **12 Shapes**: `circle`, `glow`, `ring`, `star`, `diamond`, `square`, `triangle`, `hex`, `streak`, `confetti`, `spark`, `heart`
- **9 Interaction Modes**: `none`, `repel`, `attract`, `connect`, `vortex`, `orbit`, `bubble`, `pulse`, `scatter`
- **4 Blend Modes**: `source-over`, `lighter`, `screen`, `multiply`
- **Key Controls**: `preset`, `count` (`0..50000`), `speed` (`0..20`), `size` (`0.1..100`), `sizeVariation` (`0..1`), `opacity` (`0..1`), `colors`, `background`, `glow` (`0..30`), `trail` (`0..0.95`), `links` (`boolean | { enabled, distance, opacity, width }`), `gravity` (`-2..2`), `turbulence` (`0..3`), `spread` (`0.1..5`), `rotation` (`-10..10`), `perspective` (`100..5000`), `interaction` (`0..500`), `interactionStrength` (`0..5`), `pixelRatio` (`0.5..4`), `seed` (`number | null`), `respectReducedMotion`, `autoPauseOffscreen`, `adaptiveFps`, `maxFps` (`15..240`), `renderer` (`'canvas2d' | 'webgl' | 'auto'`), `autoStart`.
