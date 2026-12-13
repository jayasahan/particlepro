# Changelog

All notable changes to **ParticlePro** (`particlepro`) are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-12-13

Introduces **10 Design Languages**, two new organic/editorial motion kernels (`fluid-ring` and `pastel-orbs`), **42 new presets** (bringing the catalog to **210 curated presets**), declarative style attributes for HTML/Web Components, and a redesigned **Swiss Brutalist × iOS Fluid Light/Dark Studio**.

### Added

- **10 Design Language Renderers (`style: DesignStyle`)**: Added a first-class `style` option (`default`, `modern-fluid`, `swiss-brutalist`, `editorial-pastel`, `duotone`, `liquid-glass`, `plushy`, `pencil-sketch`, `ink-blueprint`, `halftone`) so particles seamlessly match modern light-mode, editorial, brutalist, frosted-glass, playful 3D, and print-inspired interfaces.
- **2 New Procedural Motion Kernels (32 total)**:
  - `fluid-ring`: Spring-tracked hollow undulating radial dash field with organic pointer tracking and interactive click pulses.
  - `pastel-orbs`: Soft, buoyant atmospheric spheres crafted for clean light and editorial pastel hero canvases.
- **42 New Design-Language Presets (210 total)**: Added the new `design-languages` preset category (`PresetCategory`) with 42 curated presets — including `antigravity-fluid-ring`, `editorial-pastel-orbs`, `swiss-grid-mono`, `liquid-glass-bubbles`, `plushy-pastel-balls`, `pencil-sketch-notebook`, `ink-blueprint-constellation`, and `duotone-risograph-drift` — expanding the catalog from 168 to 210 presets across 9 categories.
- **Declarative HTML & Web Component Style Attributes**: Added `design-style` on `<particle-pro>` (avoiding collision with the native HTML `style` attribute) and `data-particles-style` for zero-JS `data-particles` elements.
- **Public Product Roadmap (`ROADMAP.md`)**: Published the transparent product roadmap detailing shipped milestones and upcoming v1.3–v1.5 features (Particle Typography & Text Fireworks, 2D/3D Custom SVG Shapes & Extruded Letters, Custom Emoji & Image/Logo Particles).

### Changed

- **Swiss Brutalist × iOS Fluid Light/Dark Studio**: Redesigned the interactive ParticlePro Studio at [particlepro.vercel.app](https://particlepro.vercel.app) with first-class Light/Dark surface switching, Design Language controls, and updated AI-agent export payloads.
- **Updated Documentation & AI Agent Skill (`SKILL.md`)**: Added Design Language guidance, `fluid-ring` / `pastel-orbs` docs, `design-style` / `data-particles-style` usage, and light-theme preset recommendations so AI coding agents match both light and dark sites accurately.

## [1.0.0] - 2026-12-12

Complete evolution from the `0.1.0` Ukussa Particles prototype into **ParticlePro** (`particlepro`) — a universal, zero-dependency UI particle effects engine for any element, any layer, and any web stack.

### Added

- **Universal Element Attachment (`Particles.attach`)**: Attach particle effects to any DOM element (heroes, cards, buttons, inputs, modals, sections) with explicit stacking `layer` (`background`, `foreground`, `overlay`, `border`), activation `trigger` (`always`, `hover`, `click`, `focus`, `visible`, `scroll`), and `overflow` (`clip` or `bleed` with `bleedPadding`).
- **One-Shot Bursts (`Particles.burst`)**: Ephemeral celebration and micro-interaction bursts anchored to any element or viewport `{ x, y }` coordinate with automatic cleanup.
- **30 Procedural Motion Kernels**: Expanded from 12 to 30 built-in patterns across 2D Ambient & Weather (`snow`, `rain`, `fireflies`, `confetti`, `dust`, `bubbles`, `petals`, `embers`, `aurora`, `fog`), 2D Dynamic & Geometric (`wave`, `vortex`, `fountain`, `constellation`, `flowfield`, `matrix`, `ripples`, `border-orbit`), Perspective 3D (`stars`, `galaxy`, `sphere`, `helix`, `tunnel`, `torus`, `cube`, `dna`), and Event & Burst Kernels (`burst`, `fireworks`, `sparkle-pop`, `shockwave`), plus custom kernel registration.
- **12 Particle Shapes & Rich Visual Controls**: Added `shape` (`circle`, `glow`, `ring`, `star`, `diamond`, `square`, `triangle`, `hex`, `streak`, `confetti`, `spark`, `heart`), `blendMode`, `glow`, `trail`, inter-particle `links`, `gravity`, `turbulence`, `sizeVariation`, CSS custom property (`var(--accent)`) color resolution, and deterministic `seed`.
- **160+ Composable Presets (`particlepro/presets`)**: Tree-shakeable preset catalog spanning 8 categories (`ambient`, `cosmic-3d`, `weather`, `ui-bursts`, `geometric-cyber`, `organic-fluid`, `festive`, `cursor-scroll`) with search helpers and JSON Schema (`particlepro/schema`).
- **Opt-In WebGL2 GPU Renderer (`particlepro/webgl`)**: Zero-dependency instanced WebGL2 renderer supporting high particle counts with automatic fallback to Canvas 2D (`renderer: 'auto'`).
- **Native Web Component & Declarative HTML (`particlepro/elements` & `particlepro/browser`)**: Zero-JS `<particle-pro>` custom element and `data-particles` auto-boot for plain HTML, Django, Laravel, Rails, WordPress, and static sites via npm or CDN.
- **First-Party Framework Adapters**: SSR-safe and StrictMode-safe adapters exported via `particlepro/react`, `particlepro/vue`, and `particlepro/svelte`.
- **Performance & Accessibility Safeguards**: `autoPauseOffscreen` via `IntersectionObserver`, `adaptiveFps` frame-budget scaling, `maxFps` cap, `respectReducedMotion: true` default, `aria-hidden="true"`, and non-blocking `pointer-events: none` on decorative layers.
- **AI-Agent Enablement**: Distributable Agent Skill (`particlepro/skill` / `skills/particlepro/SKILL.md`), integration recipes, machine-readable preset catalog & JSON Schema (`particlepro/schema`), and Studio "Copy for AI Agent" export.
- **Monorepo & Supply-Chain Tooling**: npm workspaces architecture, TypeScript strict checking, automated packaging validation (`publint` + tarball inspection), and GitHub Actions CI + npm provenance release workflow.

### Changed

- Renamed the published package from the provisional `ukussa-particles` (`0.1.0`) to `particlepro` (`1.0.0`) with clean subpath exports (`particlepro`, `particlepro/presets`, `particlepro/webgl`, `particlepro/elements`, `particlepro/react`, `particlepro/vue`, `particlepro/svelte`, `particlepro/browser`, `particlepro/schema`, `particlepro/skill`).
- Upgraded `count` ceiling from `10000` to `50000` (with WebGL2 GPU rendering support for high counts).

## [0.1.0] - 2026-04-01

Initial prototype released as Ukussa Particles:

- Eight selectable pointer interactions (`repel`, `attract`, `connect`, `vortex`, `orbit`, `bubble`, `pulse`, `scatter`) with radius and strength controls.
- Twelve initial procedural patterns (`snow`, `rain`, `fireflies`, `confetti`, `wave`, `vortex`, `fountain`, `stars`, `galaxy`, `sphere`, `helix`, `tunnel`) with Canvas 2D perspective 3D projection.
- ESM, CommonJS, browser global build, and TypeScript declarations.
- Live `configure()`, automatic `ResizeObserver` sizing, `prefers-reduced-motion` support, and deterministic `destroy()` cleanup.
- Interactive demo playground, Node tests, and initial publishing guide.

[1.1.0]: https://github.com/jayasahan/particlepro/releases/tag/v1.1.0
[1.0.0]: https://github.com/jayasahan/particlepro/releases/tag/v1.0.0
[0.1.0]: https://github.com/jayasahan/particlepro/releases/tag/v0.1.0
