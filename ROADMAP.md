# ParticlePro Product Roadmap

**Particle effects for any interface. Any element. Any layer. Any design language.**

This roadmap outlines the shipped foundation and upcoming product vision for **ParticlePro** (`particlepro`), stewarded by [Jayasahan Hansana](https://github.com/jayasahan) and the open-source community.

> **Live Studio:** [https://particlepro.vercel.app](https://particlepro.vercel.app) · **Changelog:** [CHANGELOG.md](CHANGELOG.md) · **Contributing:** [CONTRIBUTING.md](CONTRIBUTING.md)

---

## Release Overview

| Version | Status | Theme | Highlights |
| --- | --- | --- | --- |
| **v1.0.0** | Shipped | Universal Zero-Dep Engine | Core engine, 30 patterns, 168 presets, WebGL2 GPU renderer, element attachment + bleed, Web Component, React/Vue/Svelte, AI Agent Skill |
| **v1.1.0** | Shipped | Design Languages & Fluid Studio | 10 Design Language renderers, `fluid-ring` & `pastel-orbs` kernels, 210 total presets, Swiss Brutalist × iOS Fluid Light/Dark Studio |
| **v1.2.0** | Shipped | Donghua Xianxia & Matrix Code | `flying-swords`, `spirit-arrows`, `bagua-array`, `hanzi-stream` & `matrix-rain` kernels (37 total), `ink-wash` (*Shuimo* 水墨画) design language (11 total), 16 shapes, 240 total presets across 11 categories, Studio polish |
| **v1.3.0** | Shipped | Particle Typography & Text Fireworks | Zero-dep offscreen font sampler (SSR/Node bitmap fallback & `document.fonts.ready` refresh), 4 typography kernels (`text`, `text-fireworks`, `text-morph`, `text-wave` — 41 total), `Particles.burstText()`, `useParticleTextBurst`, 6 text options, 24 typography presets (264 total across 12 categories), Studio live text input bar |
| **v1.4.0** | Shipped | 2D/3D Custom Shapes, SVG Paths & 3D Extruded Letters | Zero-DOM pure-math SVG `<path>` parser, 16 built-in 2D vector & 3D parametric targets, 4 new kernels (`text-3d`, `svg-shape`, `shape-3d`, `shape-morph` — 45 total), scroll-scrubbable `morphProgress`, 24 new presets (288 total across 13 categories), Studio 3D/SVG/Morph bar & Technical SEO/GEO upgrade |
| **v1.4.1** | Shipped | Signature Creative Patterns & Custom Emoji Particles | 10 new creative & interactive kernels (`agent-swarm`, `jellyfish`, `window-rain`, `breathing-canvas`, `wave-3d`, `particle-field-3d`, `emoji-rain`, `snake-game`, `ink-brush`, `spray-paint` — 55 total), native `emoji` shape + `emojis` option (17 shapes), `<particle-pro emojis="...">` / `data-particles-emojis`, 16 new presets across existing categories (304 total across 13 categories) |
| **v1.5.0** | Current Release | 100 Patterns, 400 Presets & Security Hardening | +45 motion kernels (**100 total**) across Donghua Xianxia, dust & sparks, abstract shaders, holograms, plasma & atomic orbitals, and milestone 3D `magnetic-dipole`; **400 curated presets** across 13 categories (`66` palettes); QA & security hardening; crisp OSS README & docs |
| **v1.6.0** | Next | Image/Logo Particle Clouds & Sprite Atlases | Color-sampled PNG/SVG brand logos & illustrations, DPR-aware offscreen sprite atlas caching, community preset packs |

---

## Shipped & Current Releases

### v1.0.0 — Universal Zero-Dependency Foundation *(Shipped)*

Established ParticlePro as a universal, SSR-safe UI particle engine that attaches to any DOM element on any stacking layer across any web stack:

- **Zero-Dependency Core Engine (`particlepro`)**: Element attachment (`Particles.attach`) across 4 layers (`background`, `foreground`, `overlay`, `border`), 6 triggers (`always`, `hover`, `click`, `focus`, `visible`, `scroll`), `overflow: 'bleed'` beyond rounded buttons/cards, and self-cleaning one-shot bursts (`Particles.burst`).
- **30 Procedural Motion Kernels & 168 Curated Presets**: 2D Ambient & Weather, 2D Dynamic & Geometric, Perspective 3D, and Event/Burst kernels across 8 categories with 12 shapes and 9 pointer interaction modes.
- **Opt-In WebGL2 GPU Renderer (`particlepro/webgl`)**: Zero-dependency instanced WebGL2 rendering up to 50,000 particles with automatic Canvas 2D fallback (`renderer: 'auto'`).
- **Universal Stack Coverage**: Native `<particle-pro>` Web Component, zero-JS `data-particles` HTML, and first-party React, Vue, and Svelte subpath adapters.
- **AI-Agent Enablement & Distribution**: Distributable Agent Skill (`SKILL.md`), JSON Schema (`particlepro/schema`), npm with provenance, jsDelivr/UNPKG CDN, GitHub Packages, and the live ParticlePro Studio on Vercel.

---

### v1.1.0 — Design Languages & Fluid Studio *(Shipped)*

Most particle libraries look stuck in dark-mode 2016 neon dots. **v1.1.0** makes particles first-class citizens of modern **light-mode, editorial, brutalist, and tactile design systems**:

- **10 Authentic Design Language Renderers (`style`)**:
  - `default` — Clean crisp geometric/glow rendering
  - `modern-fluid` — Antigravity-inspired fluid radial dashes and velocity-reactive motion
  - `swiss-brutalist` — High-contrast monochrome Swiss grid geometry and crisp ink primitives
  - `editorial-pastel` — Soft, airy pastel forms tuned for warm light & editorial surfaces
  - `duotone` — Risograph-style two-tone overprint layering
  - `liquid-glass` — Specular frosted-glass refraction highlights inspired by modern translucent UI
  - `plushy` — Tactile 3D-shaded soft clay / plushy spheres
  - `pencil-sketch` — Hand-drawn graphite strokes and notebook cross-hatching
  - `ink-blueprint` — Technical CAD drafting lines, architectural crosshairs, and blueprint ink
  - `halftone` — Vintage print Ben-Day dot screen shading
- **2 New Motion Kernels (32 Built-In Patterns)**:
  - `fluid-ring` — Spring-tracked hollow undulating radial dash field with smooth pointer following and interactive click pulses.
  - `pastel-orbs` — Buoyant, soft-edged atmospheric spheres crafted for light and editorial hero canvases.
- **42 New Design-Language Presets (210 Total)**: Added the `design-languages` preset category featuring light- and dark-ready presets including `antigravity-fluid-ring`, `editorial-pastel-orbs`, `swiss-grid-mono`, `liquid-glass-bubbles`, `plushy-pastel-balls`, `pencil-sketch-notebook`, `ink-blueprint-constellation`, and `duotone-risograph-drift`.
- **Declarative Attributes**: `design-style` on `<particle-pro>` and `data-particles-style` for zero-JS HTML integration.
- **Redesigned ParticlePro Studio ([particlepro.vercel.app](https://particlepro.vercel.app))**: Rebuilt with a **Swiss Brutalist × iOS Fluid** Light/Dark interface so designers, engineers, and AI agents can preview every effect against light and dark surfaces in real time.

---

### v1.2.0 — Chinese Donghua Xianxia & Matrix Code *(Shipped)*

Brings cinematic **Chinese Donghua / Xianxia** sword arrays, talisman calligraphy, and *Shuimo* ink-wash aesthetics alongside crisp **Matrix & Cyber Code** streams — built for both dark midnight canvases and light rice-paper / Swiss terminal surfaces:

- **Chinese Donghua & Xianxia Effects**:
  - **4 New Xianxia Motion Kernels**:
    - `flying-swords` (*Wan Jian Gui Zong*) — soaring formations of luminous spirit swords sweeping across the viewport.
    - `spirit-arrows` — high-velocity ethereal arrow volleys with crisp directional trajectories.
    - `bagua-array` (*Bagua Jianzhen*) — sacred rotating trigram rings and celestial sword-array geometry.
    - `hanzi-stream` (*Spirit Talisman Calligraphy*) — drifting calligraphic Hanzi talisman glyphs and mystic script streams.
  - **`ink-wash` (*Shuimo* 水墨画) Design Language (11 Total)**: Soft sumi-ink wash diffusion and painterly brushstroke character crafted for traditional light rice-paper and dark ink aesthetics.
  - **3 New Xianxia Shapes**: `sword`, `arrow`, and `hanzi`.
  - **18 Curated Donghua Presets (`donghua-xianxia`)**: Dark midnight cultivation scenes paired with serene light rice-paper *Shuimo* variants, including `wan-jian-gui-zong` and `bagua-immortal-array`.
- **Matrix & Cyber Code Effects**:
  - **`matrix-rain` Motion Kernel (37 Built-In Patterns)**: Cascading `101010100` binary streams, code arrays (`[]`, `{}`), and cyber symbols featuring bright leading head-character highlights.
  - **New `symbol` Shape (16 Built-In Shapes)**: Renders sharp typographic code glyphs, brackets, binary digits, and cyber symbols.
  - **12 Curated Matrix Code Presets (`matrix-code`)**: Spans classic emerald binary cascades (`matrix-binary-rain`), clean light Swiss terminal themes, and 3D binary spheres — bringing the catalog to **240 curated presets across 11 categories**.
- **Studio Refinements ([particlepro.vercel.app](https://particlepro.vercel.app))**:
  - **Calm `fluid-ring` Default Landing Look**: Tuned default landing preset (`count: 365`, `speed: 0.2`, `size: 1.7`) for a composed, editorial first impression.
  - **Action Invitation Polish**: Subtle animated invitation glow on the **Copy for AI Agent** and **Copy Snippet** buttons.

---

### v1.3.0 — Particle Typography & Text Fireworks *(Shipped)*

Brings headlines, brand wordmarks, interactive hero statements, and celebratory announcements to life with real particle typography and mid-air text fireworks — across all **11 Design Languages** with zero runtime dependencies:

- **Zero-Dependency Offscreen Font Sampler**: Samples any string (including multiline `\n` text and word sequences) using system fonts, Google Fonts, or custom webfonts into responsive particle point clouds, with automatic **SSR/Node bitmap fallback** and **`document.fonts.ready` refresh** once webfonts finish loading.
- **4 New Particle Typography & Text Fireworks Kernels (41 Built-In Patterns)**:
  - `text` — Crisp interactive particle typography with hover scatter and spring-return-to-text physics.
  - `text-fireworks` — Ballistic firework rockets that launch, burst in mid-air to spell custom words or phrases, and cascade with gravity and fade.
  - `text-morph` — Smooth spring-interpolated word-to-word morphing cycling through multi-word sequences on a configurable interval.
  - `text-wave` — Flowing wave modulation rippling across sampled particle letterforms.
- **One-Shot Text Firework Bursts (`Particles.burstText()` & `useParticleTextBurst`)**: Fire self-cleaning celebratory text fireworks from any DOM element or viewport `{ x, y }` coordinate in vanilla JS/TS or React (`particlepro/react`).
- **6 New Typography Options (`ParticleOptions`)**: `text` (`string | readonly string[]`), `textFont`, `textWeight`, `textMode` (`'fill' | 'outline'`), `textSpring` (`0.02..0.5`), and `textInterval` (`1..20`s), alongside declarative attributes on `<particle-pro>` (`text`, `text-mode`, etc.) and `data-particles-text`.
- **24 New Curated Typography Presets (`typography-text` — 264 Total Across 12 Categories)**: Ready-to-drop light and dark typography compositions across every Design Language — including `text-fireworks-celebration`, `text-swiss-stipple`, `text-liquid-glass`, `text-pencil-sketch`, `text-ink-wash-calligraphy`, `text-morph-hero`, `text-matrix-binary`, and `text-xianxia-swords`.
- **Live Text Input Bar in ParticlePro Studio ([particlepro.vercel.app](https://particlepro.vercel.app))**: Type any custom headline, tagline, or pipe-separated morph sequence directly in Studio to preview and export for code or AI agents in real time.

---

### v1.4.x — 2D/3D Custom Shapes, Signature Creative Patterns & Custom Emoji Particles *(Shipped — Current Release: v1.4.1)*

#### v1.4.0 — 2D/3D Custom Shapes, SVG Paths & 3D Extruded Letters *(Shipped)*

Unlocks arbitrary SVG brand geometry, 3D parametric sculptures, depth-extruded rotating 3D particle typography, and scroll-scrubbable shape-to-word morphing — with zero runtime dependencies and zero Three.js overhead:

- **Zero-DOM Pure-Math SVG `<path>` Parser**: Parses arbitrary SVG `<path d="...">` strings purely in JavaScript math (no browser SVG DOM required, 100% SSR/Node-safe) and samples perimeter outlines (`shapeMode: 'outline'`) or filled interiors (`shapeMode: 'fill'`) directly into responsive particle clouds.
- **16 Built-In 2D Vector & 3D Parametric Targets (`BuiltinShapeTarget`)**:
  - **8 2D Vector Silhouettes**: `infinity`, `lotus`, `lightning`, `crown`, `shield`, `rocket`, `heart-vector`, `star-burst`.
  - **8 3D Parametric Sculptures**: `torus-knot`, `mobius`, `icosahedron`, `octahedron`, `pyramid`, `astrolabe`, `hyperboloid`, `fibonacci-shell`.
- **4 New 2D/3D Shape, SVG & Morphing Kernels (45 Built-In Patterns)**:
  - `text-3d` — Rotating, depth-extruded 3D particle letters (`textDepth`, `tiltX`) with perspective projection and crisp depth perception across all 11 Design Languages.
  - `svg-shape` — Samples any built-in 2D silhouette (`shapeTarget`) or custom SVG `<path d="...">` string (`shapePath`) in `'outline'` or `'fill'` mode (`shapeMode`).
  - `shape-3d` — Rotating 3D parametric sculptures (`torus-knot`, `mobius`, `icosahedron`, `octahedron`, `pyramid`, `astrolabe`, `hyperboloid`, `fibonacci-shell`) with configurable Y-axis spin (`rotation`) and X-axis pitch tilt (`tiltX`).
  - `shape-morph` — Smooth spring-interpolated transitions across ordered sequences of 2D shapes, 3D sculptures, custom SVG paths, and `text:...` targets (`morphSequence`), driven automatically on `textInterval` or scrubbed directly with scroll/UI via `morphProgress` (`0..1`).
- **7 New Shape, 3D & Morph Options (`ParticleOptions`)**: `shapeTarget`, `shapePath`, `shapeMode` (`'fill' | 'outline'`), `textDepth` (`0.05..1.5`), `tiltX` (`-1.5..1.5`), `morphSequence`, and scroll-scrubbable `morphProgress` (`0..1 | null`), plus declarative attributes on `<particle-pro>` (`shape-target`, `shape-path`, `shape-mode`, `text-depth`, `tilt-x`, `morph-sequence`, `morph-progress`) and `data-particles-*`.
- **24 New Curated 2D/3D Shape & Morph Presets (`shapes-3d` — 288 Total Across 13 Categories)**: Light- and dark-ready dimensional compositions spanning every Design Language — including `text3d-swiss-monolith`, `sculpture-torus-knot`, `svg-lotus-inkwash`, and `morph-brand-story`.
- **ParticlePro Studio 3D/SVG/Morph Bar & Technical SEO/GEO Upgrade ([particlepro.vercel.app](https://particlepro.vercel.app))**: Interactive 3D/SVG/Morph studio bar (target switcher, custom SVG path editor, 3D extrusion/tilt & morph-progress scrub controls) paired with a full Technical SEO and Generative Engine Optimization (GEO) upgrade for instant search & AI-agent discoverability.

#### v1.4.1 — Signature Creative Patterns & Custom Emoji Particles *(Shipped — Final v1.4 Milestone)*

Completes the **v1.4** series by shipping custom emoji particles ahead of schedule alongside **10 signature creative & interactive motion kernels**:

- **10 New Creative & Interactive Patterns (55 Built-In Patterns)**: `agent-swarm`, `jellyfish`, `window-rain`, `breathing-canvas`, `wave-3d`, `particle-field-3d`, `emoji-rain`, `snake-game`, `ink-brush`, and `spray-paint`.
- **Custom Emoji Particles (`shape: 'emoji'` & `emojis` Option — 17 Built-In Shapes)**: Native emoji and Unicode glyph rendering across any pattern or burst (`emojis: ['🚀', '✨', '🔥']`), plus zero-JS `<particle-pro emojis="...">` and `data-particles-emojis` attributes.
- **16 New Curated Presets Across Existing Categories (304 Total Across 13 Categories)**: Cleanly integrated into existing categories without category sprawl — including `agent-swarm-network`, `bioluminescent-jellyfish`, `window-raindrops-glass`, `calm-breathing-canvas`, `ocean-wave-3d`, `spatial-field-3d`, `custom-emoji-party`, `emoji-reaction-burst`, `retro-snake-arena`, `xieyi-ink-brush-scroll`, and `interactive-spray-can`.

---

## Upcoming Milestones

### v1.5.0 — Image & Logo Color-Sampled Particle Clouds, Custom Sprite Atlases & Community Preset Packs *(Next)*

With native custom emoji particles already shipped early in **v1.4.1**, **v1.5.0** focuses on rich raster/vector sampling, custom sprite rendering, and community-driven preset ecosystems:

- **Image & Logo Color-Sampled Particle Clouds**: Supply a PNG, WebP, or SVG logo/illustration and sample its pixel colors and alpha silhouette into an interactive, responsive particle field.
- **Custom Sprite Atlases**: High-DPI custom raster/vector sprite sheets and texture atlases for brand icons, illustrated confetti, and game-ready particle effects at 60 FPS.
- **Community Preset Packs**: Curated, tree-shakeable preset collections contributed by designers and developers across industries (editorial, gaming, fintech, creative portfolios, seasonal themes).

---

## Guiding Product Principles

Every milestone on this roadmap obeys four non-negotiable engineering standards:

1. **Zero Runtime Dependencies**: Core and subpath modules stay lean, fast, tree-shakeable, and free of third-party bloat.
2. **Light & Dark First-Class Citizenship**: Every new feature must shine on crisp white/cream editorial sites as naturally as on dark cosmic canvases.
3. **Accessibility & Mobile Performance by Default**: `prefers-reduced-motion`, offscreen `IntersectionObserver` pausing, adaptive FPS, and non-blocking pointer behavior remain built-in defaults.
4. **AI-Agent Native Developer Experience**: Every new option, pattern, and preset ships with strict TypeScript types, JSON Schema definitions, and updated `SKILL.md` / `llms.txt` guidance.

---

## Propose a Feature or Community Preset

ParticlePro is built in the open, and community ideas directly shape upcoming releases:

- **Feature & Pattern Proposals**: Open a proposal or vote on upcoming milestones in [GitHub Discussions](https://github.com/jayasahan/particlepro/discussions) or [GitHub Issues](https://github.com/jayasahan/particlepro/issues).
- **Contribute a Preset or Design Language**: Share your custom presets, palettes, or rendering ideas by following [CONTRIBUTING.md](CONTRIBUTING.md).
- **Try Ideas in Studio First**: Prototype configurations live at [particlepro.vercel.app](https://particlepro.vercel.app) and paste the exported JSON directly into an issue or PR!
