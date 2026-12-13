# ParticlePro Product Roadmap

**Particle effects for any interface. Any element. Any layer. Any design language.**

This roadmap outlines the shipped foundation and upcoming product vision for **ParticlePro** (`particlepro`), stewarded by [Jayasahan Hansana](https://github.com/jayasahan) and the open-source community.

> **Live Studio:** [https://particlepro.vercel.app](https://particlepro.vercel.app) · **Changelog:** [CHANGELOG.md](CHANGELOG.md) · **Contributing:** [CONTRIBUTING.md](CONTRIBUTING.md)

---

## Release Overview

| Version | Status | Theme | Highlights |
| --- | --- | --- | --- |
| **v1.0.0** | Shipped | Universal Zero-Dep Engine | Core engine, 30 patterns, 168 presets, WebGL2 GPU renderer, element attachment + bleed, Web Component, React/Vue/Svelte, AI Agent Skill |
| **v1.1.0** | Current Release | Design Languages & Fluid Studio | 10 Design Language renderers, `fluid-ring` & `pastel-orbs` kernels, 210 total presets, Swiss Brutalist × iOS Fluid Light/Dark Studio |
| **v1.3.0** | Planned | Particle Typography & Text Fireworks | Offscreen font/text point-cloud sampling, typography particle styles, mid-air **Text Fireworks**, hover scatter & spring-return physics |
| **v1.4.0** | Planned | 2D/3D Custom Shapes, SVG Paths & 3D Extruded Letters | Arbitrary SVG `<path>` & polygon targets, extruded 3D geometric sculptures, rotating 3D particle letters, smooth shape/word morphing |
| **v1.5.0** | Planned | Custom Emoji, Image/Logo Particles & Community Packs | Native emoji/Unicode glyph particles, color-sampled image/logo particle clouds, expanded community preset packs |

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

### v1.1.0 — Design Languages & Fluid Studio *(Current Release)*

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

## Upcoming Milestones

### v1.3.0 — Particle Typography & Text Fireworks *(Planned)*

Bring headlines, brand wordmarks, and celebratory announcements to life with real particle typography:

- **Offscreen Font & Text Point-Cloud Sampling (`pattern: 'text'`)**: Render any string using system fonts, Google Fonts, or custom loaded webfonts into crisp, responsive particle formations with automatic resize re-sampling.
- **Typography Particle Styles**: Composable typographic aesthetics — from crisp Swiss stipple and glowing plasma letters to hand-sketched graphite typography and liquid glass droplets.
- **Text Fireworks**: Ballistic firework rockets that launch from any origin, burst in mid-air, and dynamically spell custom text strings (e.g., `"LAUNCHED"`, `"2027"`, `"THANK YOU"`) before cascading gracefully with gravity and fade.
- **Hover Scatter & Spring-Return-to-Text Physics**: Sweep the pointer across particle headlines to scatter letters organically, then watch individual particles spring back into razor-sharp readability.

---

### v1.4.0 — 2D/3D Custom Shapes, SVG Paths & 3D Extruded Letters *(Planned)*

Unlock arbitrary brand geometry and cinematic dimensional motion without shipping Three.js:

- **Arbitrary SVG `<path>` & Polygon Particle Targets**: Pass any inline SVG path data or polygon vertex list to sample contours or filled silhouettes directly into particle clouds.
- **Extruded 3D Geometric Sculptures & Rotating 3D Particle Letters**: Depth-extruded 3D typography and custom geometric forms with perspective camera projection, depth sorting, and smooth orbital rotation.
- **Smooth Shape-to-Shape & Word-to-Word Morphing**: Choreograph fluid spring-interpolated transitions between multiple shapes, icons, and text states driven by timers, interactions, or scroll progress.

---

### v1.5.0 — Custom Emoji, Image/Logo Particles & Community Packs *(Planned)*

Expand ParticlePro's expressive surface area and ecosystem:

- **Native Custom Emoji & Unicode Glyph Particles**: High-DPI cached glyph rendering so reactions, celebrations, seasonal confetti, and playful micro-interactions can use any emoji or Unicode symbol at 60 FPS.
- **Image & Logo Color-Sampled Particle Clouds**: Supply a PNG, WebP, or SVG logo/illustration and sample its pixel colors and alpha silhouette into an interactive, responsive particle field.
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
