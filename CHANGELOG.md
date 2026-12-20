# Changelog

All notable changes to **ParticlePro** (`particlepro`) are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.5.1] - 2026-12-21

Agent-First Ecosystem Polish — adding universal **`AGENTS.md`** & **`CLAUDE.md`** contracts with a deterministic **4-Phase Agent Checklist**, strict Agent Skills spec compliance (`SKILL.md` frontmatter `<= 1,024` chars + complete 100-pattern reference), 11-agent setup matrix, and a major **Studio Agent Kit** upgrade.

### Added

- **Universal Agent Contract (`AGENTS.md` & `CLAUDE.md`)**:
  - Added root `AGENTS.md` (exported as `particlepro/agents` and hosted with CORS `*` at `https://particlepro.vercel.app/AGENTS.md`) containing the **4-Phase Consumer Agent Checklist** (Pre-Flight Inspection → Implementation → Verification → Anti-Footguns) plus the Monorepo Maintainer Checklist.
  - Added root `CLAUDE.md` pointing Claude Code directly to `AGENTS.md` and `skills/particlepro/SKILL.md`.
- **Upgraded Studio Agent Kit (`04 / AGENT KIT`)**:
  - Interactive **10-Agent Workspace Setup Matrix** (`Antigravity`, `Claude Code`, `Cursor`, `OpenAI Codex`, `GitHub Copilot`, `Windsurf`, `Cline`, `Roo Code`, `OpenCode`, `Zed / Aider`) with exact target file paths, 1-click CLI/skill install commands, and copyable drop-in rules snippets.
  - Added `/AGENTS.md` to the hosted machine-readable endpoints grid with 1-click **Copy Full URL** + **Open ↗** buttons.
  - Upgraded Studio's **Copy for AI Agent** prompt (`codegen.ts`) to a structured 3-Phase Checklist (`generateAgentChecklist()`) with context-aware readiness pills and an interactive 4-Phase Checklist UI.

### Fixed

- **`SKILL.md` Spec Compliance & npm Packaging**:
  - Trimmed `skills/particlepro/SKILL.md` YAML frontmatter `description` below `1,024` chars (`agentskills.io` / Antigravity / Claude Code compliant), added the 4-Phase Agent Checklist at the top, and synced Section 10 and `llms-full.txt` from `55` to all **100 patterns**.
  - Updated `scripts/build-all.mjs` to sync both `AGENTS.md` and `skills/particlepro/references/integration-recipes.md` into `packages/particlepro` so `node_modules/particlepro/skills/particlepro/` has zero broken links.

## [1.5.0] - 2026-12-21

Milestone **v1.5.0** release — reaching exactly **100 built-in motion kernels** and **400 curated presets** across all **13 categories** (`17` shapes, `11` Design Languages, `66` palettes), paired with comprehensive QA and security hardening across core, presets, WebGL2, declarative elements, Studio, and CI/CD.

### Added

- **45 New Motion Kernels (55 → 100 built-in patterns)**:
  - **Donghua Xianxia (+11)**: `ink-scroll-wash`, `gold-devouring-bugs`, `yin-yang-spiral`, `sakura-yin-yang`, `summoning-formation`, `seal-script-wall`, `sword-rain`, `lightning-network`, `spirit-sword-orbit`, `lotus-flame-array`, `moonlit-bubbles`.
  - **Multi-Category & Kinetic (+12)**: `ascii-plasma`, `silk-ribbons`, `black-hole` (3D), `storm-lightning`, `petal-shatter`, `lissajous-orbit`, `metaball-drift`, `sky-lanterns`, `bento-border-glow`, `kinetic-halftone-wave`, `strange-attractor` (3D), `type-orbital-ring`.
  - **Cinematic Dust & Realistic Sparks (+5)**: `stardust-veil`, `bokeh-dust`, `warp-sparks` (3D), `hand-sparkler`, `spark-cascade`.
  - **Abstract Generative & Shader-Style (+8)**: `wave-mesh-ribbon`, `voxel-heightfield`, `nebula-wave-dunes`, `harmonic-line-wave`, `flow-halftone-field`, `emerald-bokeh-wave`, `radial-dot-tunnel`, `string-art-vortex`.
  - **Sculptural, Hologram, Plasma & Quantum Atomic (+8)**: `audio-halo-ring`, `noise-sphere` (3D), `holo-bust`, `stardust-release`, `data-grid-plane`, `contour-lines`, `plasma-orb-shell`, `atomic-orbital`.
  - **Milestone Pattern #100 (+1)**: `magnetic-dipole` (3D dipole magnetosphere field lines).
- **96 New Curated Presets (304 → 400 total across 13 categories)**: Balanced across `design-languages` (49), `donghua-xianxia` (39), `cosmic-3d` (33), `geometric-cyber` (32), `organic-fluid` (31), `ambient` (30), `shapes-3d` (29), `festive` (28), `ui-bursts` (28), `cursor-scroll` (28), `typography-text` (27), `weather` (26), and `matrix-code` (20), plus **8 new palettes** (58 → 66).

### Fixed

- **Core Rendering & Physics**:
  - Added `'black-hole'`, `'magnetic-dipole'`, `'strange-attractor'`, and `'noise-sphere'` to dual-tilt 3D projection (`tiltX` & pointer parallax now active).
  - Fixed `renderBlackHoleCore()` compositing so the dark event horizon renders cleanly under additive `blendMode: 'lighter'`.
  - Fixed `renderStormLightningOverlay()` negative `time` modulo handling and unnested forked bolts from `createRadialGradient`.
  - Fixed `hand-sparkler` radial velocity distribution using normalized `d` instead of raw `p.d`.
  - Guarded `'heart'` shape rendering for minimal canvas mocks (`rotate`, `bezierCurveTo`, `restore`).
  - Redistributed `colorIndex` and truncated `projectedPool`/`textState` on `configure()` resizes/palette changes; reset `textInitialized` when text/shape options change while paused; deep-cloned options in `registerPreset()`/`getPreset()`.
  - Preserved `'transparent'` default background when switching presets via `AttachedParticles.configure()`.
- **Declarative Elements & Presets**:
  - Fixed `observeDeclarativeParticles()` passing attach-only keys (`layer`, `trigger`, `overflow`, `zIndex`, `bleedPadding`, `burstDuration`) to `existing.configure()`, expanded `attributeFilter`, and wrapped per-element updates safely.
  - Switched `presetsById` and `presetOptionsMap` to null-prototype maps (`Object.create(null)`) to prevent prototype-pollution lookups.
  - Cloned `text`, `morphSequence`, and `emojis` arrays in `composePresets()` / `definePreset()`.
- **Studio & Codegen**:
  - Added `'type-orbital-ring'` to `isTextPattern()`, added `sizeVariation`/`linksDistance` diffs to `getPresetOverrides()`, and emitted `:bleed-padding="44"` in Vue codegen.
  - Fixed `Stage.tsx` inline `backgroundColor` shorthand conflict and added wall-clock timeout handling in `BenchmarkView.tsx`.

### Security

- **Input & Hash Validation**: Capped `#config=` URL hash decoding (`32 KB`), validated `p`/`l`/`t`/`f` against allowlists, defaulted missing trigger to `'always'`, and hardened HTML/JSX/Vue/AI-agent codegen escaping against XSS and prompt injection.
- **Static Preview Server (`apps/web/serve.mjs`)**: Fixed path traversal check using `path.relative()`, wrapped `decodeURIComponent()` (`400`), removed error stack leakage (`500`), and added security headers.
- **Core, WebGL & Elements Hardening**: Bounded `renderLinks()` grid bucket and neighbor checks against `O(N²)` stalls, clamped canvas dimensions (`8192px`), bounded `bleedPadding` (`500`), `burstDuration` (`30000ms`), and concurrent bursts (`32`), fixed ReDoS regex backtracking in `colors.ts` and `webgl2.ts`, allowlisted declarative JSON keys, and validated custom element tag names.
- **Supply Chain & CI/CD**: Hardened `.github/workflows/release.yml` (least-privilege `contents: read` build, tag-on-`main` ancestry check, `choice` `npm_tag`, safe `env:` expansion) and `deploy-studio.yml` (`permissions: {}`), marked internal workspaces `private: true`, updated `.gitignore`, and switched `scripts/verify-pack.mjs` to `execFileSync` with tarball content auditing.

## [1.4.1] - 2026-12-14

Final polished **v1.4** release — introducing **10 signature creative & interactive patterns** (`agent-swarm`, `jellyfish`, `window-rain`, `breathing-canvas`, `wave-3d`, `particle-field-3d`, `emoji-rain`, `snake-game`, `ink-brush`, `spray-paint` for **55 built-in patterns**), native **custom `emoji` particles** (`shape: 'emoji'` for **17 built-in shapes** + `emojis` option and `<particle-pro emojis="...">` / `data-particles-emojis`), and **16 new curated presets** folded cleanly into existing categories (**304 total presets across 13 categories**).

### Added

- **10 New Signature Creative & Interactive Motion Kernels (55 built-in patterns)**:
  - `agent-swarm`: Autonomous multi-agent swarm nodes with coordinated boids-style flocking, orbital steering, and constellation links (`agent-swarm-network`).
  - `jellyfish`: Pulsing bioluminescent jellyfish bells with trailing undulating tentacles drifting through deep-water currents (`bioluminescent-jellyfish`).
  - `window-rain`: Atmospheric raindrops beading, condensing, and sliding down glass panes (`window-raindrops-glass`).
  - `breathing-canvas`: Meditative rhythmic inhale/exhale radial pulse field crafted for wellness, focus, and calm ambient interfaces (`calm-breathing-canvas`).
  - `wave-3d`: True perspective-projected rolling 3D ocean and terrain particle wave mesh (`ocean-wave-3d`).
  - `particle-field-3d`: Immersive spatial 3D volumetric depth-layered particle field (`spatial-field-3d`).
  - `emoji-rain`: Cascading customizable emoji and Unicode glyph rain powered by the `emojis` option (`custom-emoji-party`).
  - `snake-game`: Autonomous retro arcade snake gliding, turning, and pursuing targets across a luminous dot grid (`retro-snake-arena`).
  - `ink-brush`: Expressive *Xieyi* painterly ink-brush ribbon strokes with calligraphic momentum and organic flow (`xieyi-ink-brush-scroll`).
  - `spray-paint`: Interactive aerosol spray-can mist and splatter clouds that react dynamically to pointer motion (`interactive-spray-can`).
- **Custom Emoji Particles (`shape: 'emoji'` & `emojis` Option — 17 Built-In Shapes)**:
  - Added `'emoji'` to `ParticleShape` (bringing total shapes from 16 to **17**) and `emojis?: readonly string[]` to `ParticleOptions` so any pattern or one-shot burst (e.g., `emoji-rain`, `confetti`, `Particles.burst(...)`) can render custom emoji or Unicode glyph palettes such as `emojis: ['🚀', '✨', '🔥']`.
- **Declarative HTML & Web Component Emoji Attributes**:
  - Added `emojis="..."` on `<particle-pro>` and `data-particles-emojis="..."` for zero-JS HTML integration.
- **16 New Curated Presets Across Existing Categories (304 total across 13 categories)**:
  - Added 16 new light- and dark-ready presets seamlessly into existing categories (no category bloat), including `agent-swarm-network`, `bioluminescent-jellyfish`, `window-raindrops-glass`, `calm-breathing-canvas`, `ocean-wave-3d`, `spatial-field-3d`, `custom-emoji-party`, `emoji-reaction-burst`, `retro-snake-arena`, `xieyi-ink-brush-scroll`, and `interactive-spray-can`.

### Changed

- **Updated Documentation, Roadmap & AI Agent Skill (`SKILL.md`)**: Documented all 55 patterns, 17 shapes (including `emoji`), the `emojis` option and declarative HTML attributes, 304 curated presets across 13 categories, and refined the `v1.5.0` roadmap focus to **Image & Logo Color-Sampled Particle Clouds, Custom Sprite Atlases & Community Preset Packs**.

## [1.4.0] - 2026-12-14

Introduces **2D/3D Custom Shapes, SVG Paths & 3D Extruded Letters** — adding a **zero-DOM pure-math SVG `<path>` parser**, **16 built-in 2D vector & 3D parametric targets** (`BuiltinShapeTarget`), **4 new dimensional shape & morphing kernels** (`text-3d`, `svg-shape`, `shape-3d`, `shape-morph` for **45 built-in patterns**), **7 new options** including scroll-scrubbable `morphProgress`, **24 new curated presets** in the `shapes-3d` category (**288 total across 13 categories**), a Studio 3D/SVG/Morph bar, and a Technical SEO/GEO upgrade.

### Added

- **Zero-DOM Pure-Math SVG `<path>` Parser**: Parses arbitrary inline SVG `<path d="...">` strings purely in math with zero browser DOM dependency (100% SSR/Node-safe) and samples perimeter outlines (`shapeMode: 'outline'`) or filled interiors (`shapeMode: 'fill'`) directly into responsive particle clouds.
- **16 Built-In 2D Vector & 3D Parametric Targets (`BuiltinShapeTarget`)**:
  - **8 2D Vector Silhouettes**: `infinity`, `lotus`, `lightning`, `crown`, `shield`, `rocket`, `heart-vector`, `star-burst`.
  - **8 3D Parametric Sculptures**: `torus-knot`, `mobius`, `icosahedron`, `octahedron`, `pyramid`, `astrolabe`, `hyperboloid`, `fibonacci-shell`.
- **4 New 2D/3D Shape, SVG & Morphing Motion Kernels (45 built-in patterns)**:
  - `text-3d`: Depth-extruded rotating 3D particle letters (`textDepth`, `tiltX`) with perspective camera projection and smooth orbital spin across all 11 Design Languages.
  - `svg-shape`: Renders built-in 2D silhouettes (`shapeTarget`) or arbitrary custom SVG `<path d="...">` strings (`shapePath`) in `'outline'` or `'fill'` mode (`shapeMode`).
  - `shape-3d`: True 3D perspective parametric sculptures with Y-axis rotation (`rotation`) and X-axis pitch tilt (`tiltX`).
  - `shape-morph`: Smooth spring-interpolated morphing across ordered sequences of 2D shapes, 3D sculptures, custom SVG paths, and `text:...` targets (`morphSequence`), supporting both automatic cycling (`textInterval`) and manual/scroll-driven scrubbing (`morphProgress`).
- **7 New Shape, 3D & Morph Options (`ParticleOptions`)**: Added `shapeTarget` (`BuiltinShapeTarget`), `shapePath` (`string`), `shapeMode` (`'fill' | 'outline'`), `textDepth` (`0.05..1.5`), `tiltX` (`-1.5..1.5` radians), `morphSequence` (`readonly string[]`), and `morphProgress` (`number | null` in `[0, 1]`).
- **Declarative HTML & Web Component Shape/Morph Attributes**: Added `shape-target`, `shape-path`, `shape-mode`, `text-depth`, `tilt-x`, `morph-sequence` (pipe-delimited target lists), and `morph-progress` attributes on `<particle-pro>` and corresponding `data-particles-*` attributes for zero-JS HTML integration.
- **24 New 2D/3D Shape & Morph Presets (`shapes-3d` — 288 total across 13 categories)**: Added the `shapes-3d` preset category (`PresetCategory`) pairing 3D extruded typography, parametric sculptures, custom SVG silhouettes, and brand-story morphs with all 11 Design Languages — including `text3d-swiss-monolith`, `sculpture-torus-knot`, `svg-lotus-inkwash`, and `morph-brand-story`.
- **ParticlePro Studio 3D/SVG/Morph Bar & Technical SEO/GEO Upgrade**: Added an interactive 3D/SVG/Morph toolbar in ParticlePro Studio ([particlepro.vercel.app](https://particlepro.vercel.app)) for live target switching, custom SVG `<path>` editing, 3D extrusion/tilt tuning, and `morphProgress` scrubbing, alongside a Technical SEO & Generative Engine Optimization (GEO) upgrade across the documentation site.

### Changed

- **Updated Documentation, Roadmap & AI Agent Skill (`SKILL.md`)**: Documented the v1.4.0 2D/3D shape, SVG path, 3D extruded letter, and scroll-scrubbable morph kernels, 7 new options, 16 `BuiltinShapeTarget` names, HTML attributes, and 288 curated presets across 13 categories.

## [1.3.0] - 2026-12-13

Introduces **Particle Typography & Text Fireworks** — adding a zero-dependency offscreen font sampler (with SSR/Node bitmap fallback and `document.fonts.ready` refresh), **4 new typography motion kernels** (`text`, `text-fireworks`, `text-morph`, `text-wave` for **41 built-in patterns**), one-shot **`Particles.burstText()`** and React **`useParticleTextBurst`** celebrations, **6 new typography options**, **24 new curated typography presets** (**264 total across 12 categories**), and a live text input bar in ParticlePro Studio.

### Added

- **Zero-Dependency Offscreen Font Sampler**: Samples arbitrary text strings (including multiline `\n` text and word arrays) from system fonts, Google Fonts, or custom loaded webfonts into crisp filled or outlined particle point clouds, with deterministic **SSR/Node bitmap fallback** and automatic **`document.fonts.ready` refresh**.
- **4 Particle Typography & Text Fireworks Motion Kernels (41 built-in patterns)**:
  - `text`: Interactive particle typography with hover scatter and spring-return-to-text physics.
  - `text-fireworks`: Ballistic firework rockets that launch, burst in mid-air to spell custom words, and cascade with gravity and fade.
  - `text-morph`: Smooth spring-interpolated morphing between sequences of words on a configurable interval.
  - `text-wave`: Flowing sinusoidal wave motion rippling across sampled letterforms.
- **One-Shot Text Fireworks API (`Particles.burstText()` & `useParticleTextBurst`)**: Launch self-cleaning mid-air text fireworks anchored to any DOM element or `{ x, y }` viewport coordinate via `Particles.burstText()` in core (`TextBurstOptions`) and `useParticleTextBurst()` in `particlepro/react`.
- **6 New Typography Options (`ParticleOptions`)**: Added `text` (`string | readonly string[]`), `textFont` (`string`), `textWeight` (`number | string`), `textMode` (`'fill' | 'outline'`), `textSpring` (`0.02..0.5`), and `textInterval` (`1..20` seconds).
- **Declarative HTML & Web Component Typography Attributes**: Added `text`, `text-font`, `text-weight`, `text-mode`, `text-spring`, and `text-interval` attributes on `<particle-pro>` (supporting pipe-delimited word lists such as `text="ANY ELEMENT | ANY LAYER | ANY STYLE"`) and `data-particles-text*` attributes for zero-JS HTML integration.
- **24 New Typography Presets (`typography-text` — 264 total across 12 categories)**: Added the `typography-text` preset category (`PresetCategory`) combining typography kernels with all 11 Design Languages — including `text-fireworks-celebration`, `text-swiss-stipple`, `text-liquid-glass`, `text-pencil-sketch`, `text-ink-wash-calligraphy`, `text-morph-hero`, `text-matrix-binary`, and `text-xianxia-swords`.
- **ParticlePro Studio Live Text Input Bar**: Added a live text editor bar in ParticlePro Studio ([particlepro.vercel.app](https://particlepro.vercel.app)) for instant interactive particle typography previewing and code/AI-agent export.

### Changed

- **Updated Documentation, Roadmap & AI Agent Skill (`SKILL.md`)**: Documented the v1.3.0 Particle Typography & Text Fireworks kernels, 6 text options, `Particles.burstText()`, `useParticleTextBurst()`, declarative text attributes, and 264 curated presets across 12 categories.

## [1.2.0] - 2026-12-13

Introduces the **Chinese Donghua Xianxia & Matrix Code Edition** — adding **5 new motion kernels** (`flying-swords`, `spirit-arrows`, `bagua-array`, `hanzi-stream`, `matrix-rain` for **37 built-in patterns**), the **`ink-wash` (*Shuimo* 水墨画)** Design Language (**11 total**), **4 new particle shapes** (`sword`, `arrow`, `hanzi`, `symbol` for **16 total**), **30 new curated presets** across 2 new categories (**240 total across 11 categories**), and ParticlePro Studio refinements.

### Added

- **4 Chinese Donghua & Xianxia Motion Kernels**:
  - `flying-swords` (*Wan Jian Gui Zong*): Soaring spirit sword formations sweeping across the canvas.
  - `spirit-arrows`: High-velocity ethereal arrow volleys with crisp directional flow.
  - `bagua-array` (*Bagua Jianzhen*): Sacred rotating Bagua trigram rings and immortal sword-array formations.
  - `hanzi-stream` (*Spirit Talisman Calligraphy*): Flowing calligraphic Hanzi talisman glyphs and mystic script streams.
- **Matrix & Cyber Code Kernel (`matrix-rain`)**: Cascading `101010100` binary digits, code arrays (`[]`, `{}`), and cyber symbols with bright head-character highlighting — bringing the engine to **37 built-in patterns**.
- **`ink-wash` (*Shuimo* 水墨画) Design Language (11 total)**: Added `'ink-wash'` to `DesignStyle` for traditional painterly ink-wash rendering across both dark midnight and light rice-paper surfaces.
- **4 New Particle Shapes (16 total)**: Added `sword`, `arrow`, `hanzi`, and `symbol` to `ParticleShape`, along with optional `glyph` overrides on `ProjectedParticle` for calligraphic Hanzi and Matrix symbol streams.
- **30 New Curated Presets Across 2 New Categories (240 total across 11 categories)**:
  - `donghua-xianxia` (**18 presets**): Dark midnight cultivation scenes and serene light rice-paper *Shuimo* variants, including `wan-jian-gui-zong`, `wan-jian-shuimo`, `bagua-immortal-array`, `bagua-ink-scroll`, `meteor-spirit-arrows`, and `shuimo-calligraphy-drift`.
  - `matrix-code` (**12 presets**): Classic emerald binary cascades (`matrix-binary-rain`), IDE bracket/array streams (`matrix-array-syntax`), clean light Swiss terminal themes (`matrix-light-terminal`), and 3D binary spheres (`matrix-orbital-code`).

### Changed

- **ParticlePro Studio Refinements**: Tuned the default landing `fluid-ring` configuration (`count: 365`, `speed: 0.2`, `size: 1.7`) for a calmer editorial entrance, and added a subtle animated invitation glow to the **Copy for AI Agent** and **Copy Snippet** buttons.
- **Updated Documentation, Roadmap & AI Agent Skill (`SKILL.md`)**: Documented the v1.2.0 Donghua Xianxia & Matrix Code kernels, `ink-wash` design language, 4 new shapes, and 240 curated presets across 11 categories so developers and AI coding agents can wire them immediately.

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

[1.4.1]: https://github.com/jayasahan/particlepro/releases/tag/v1.4.1
[1.4.0]: https://github.com/jayasahan/particlepro/releases/tag/v1.4.0
[1.3.0]: https://github.com/jayasahan/particlepro/releases/tag/v1.3.0
[1.2.0]: https://github.com/jayasahan/particlepro/releases/tag/v1.2.0
[1.1.0]: https://github.com/jayasahan/particlepro/releases/tag/v1.1.0
[1.0.0]: https://github.com/jayasahan/particlepro/releases/tag/v1.0.0
[0.1.0]: https://github.com/jayasahan/particlepro/releases/tag/v0.1.0
