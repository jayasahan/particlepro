# ParticlePro Architecture

```mermaid
flowchart LR
  Core["@particlepro/core\n30 kernels · 12 shapes · 9 pointer modes\nSingleton rAF · IntersectionObserver\nElement attach + bleed overlay"]
  Presets["@particlepro/presets\nComposable genome · 168 presets\n36 palettes · JSON Schema"]
  WebGL["@particlepro/webgl\nGLSL ES 3.00 instanced SDF renderer\nZero external deps"]
  Elements["@particlepro/elements\n<particle-pro> Web Component\ndata-particles + MutationObserver"]
  Adapters["Framework Adapters\nReact 18/19 · Vue 3 · Svelte 4/5"]
  Flagship["particlepro (npm)\nZero-dep umbrella package\nShared sibling chunks + CDN global"]
  Studio["apps/web (Vercel)\nInteractive Studio · 6 UI sandboxes\nCopy for AI Agent · /llms.txt"]

  Core --> Presets
  Core --> WebGL
  Core --> Elements
  Presets --> Elements
  Core --> Adapters
  Presets --> Adapters
  Core --> Flagship
  Presets --> Flagship
  WebGL --> Flagship
  Elements --> Flagship
  Adapters --> Flagship
  Flagship --> Studio
```

## Design Principles

1. **Shared Singletons Across Subpaths:** `particlepro/webgl`, `particlepro/elements`, `particlepro/react`, `particlepro/vue`, and `particlepro/svelte` import sibling `./index.js` and `./presets.js` chunks in `dist/`, avoiding duplicate code and guaranteeing that `registerWebGLRenderer()` and `Particles.registerPresets()` share one registry.
2. **One Animation Loop Per Page:** `Scheduler` multiplexes all active `Particles` instances and viewport bursts onto a single `requestAnimationFrame` callback and stops automatically when idle.
3. **Composable Preset Genome:** Instead of shipping 168 separate renderer classes, each preset is a lightweight declarative recipe combining a motion kernel, shape, palette, blend mode, and interaction profile.
4. **Honest Performance:** Canvas 2D handles everyday UI effects at ~11.4 KB gzip; opt into WebGL2 (`+3.6 KB gzip`) for multi-thousand particle scenes without pulling in Three.js.
