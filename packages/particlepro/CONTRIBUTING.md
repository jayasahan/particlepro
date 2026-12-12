# Contributing to ParticlePro

Thank you for your interest in contributing to **ParticlePro** (`particlepro`)! Whether you are fixing a rendering edge case, proposing a new preset, improving framework adapters, adding browser tests, or polishing documentation, your contributions are welcome.

All participants in this project are expected to uphold our [Code of Conduct](CODE_OF_CONDUCT.md).

## Monorepo Architecture

ParticlePro is organized as an npm workspaces monorepo:

| Workspace | Package | Purpose |
| --- | --- | --- |
| `packages/core` | `@particlepro/core` | Zero-dependency simulation engine, 30 motion kernels, Canvas 2D renderer, `Particles.attach()` & `Particles.burst()` |
| `packages/presets` | `@particlepro/presets` | 160+ curated composable presets, palettes, search helpers, and JSON Schema |
| `packages/webgl` | `@particlepro/webgl` | Opt-in zero-dependency WebGL2 instanced GPU renderer |
| `packages/elements` | `@particlepro/elements` | Native `<particle-pro>` Web Component and declarative `data-particles` auto-boot |
| `packages/react` | `@particlepro/react` | SSR-safe & StrictMode-safe React component and hooks |
| `packages/vue` | `@particlepro/vue` | Vue 3 component and composable |
| `packages/svelte` | `@particlepro/svelte` | Svelte 4/5 action |
| `packages/particlepro` | `particlepro` | Unified published npm package re-exporting all subpaths + browser bundle + schema + AI Skill |
| `apps/web` | — | Interactive Studio, Preset Gallery, Documentation, and Vercel site |
| `skills/particlepro` | — | Distributable AI coding agent skill (`SKILL.md` & recipes) |

## Local Development Setup

**Prerequisites:** Node.js `>=20` and npm `>=10`.

```bash
git clone https://github.com/jayasahan/particlepro.git
cd particlepro
npm ci
```

> On Windows PowerShell, if `npm.ps1` is blocked by execution policy, invoke `npm.cmd` instead.

### Core Verification Commands

Run these before opening a pull request:

```bash
npm run build        # Build all workspace packages & packages/particlepro dist artifacts
npm run typecheck    # Strict TypeScript type-checking across all workspaces
npm test             # Run unit & contract tests
npm run check:pack   # Verify npm tarball contents, subpath exports, and publint compliance
```

Optional additional suites:

```bash
npm run dev:web      # Launch the interactive Studio & docs site locally
npm run build:web    # Production build of apps/web
npm run test:e2e     # End-to-end Playwright browser tests (when configured)
npm run bench        # Engine frame-time & projection benchmarks
```

## Contributing a New Preset

Presets live in `packages/presets` and are strictly typed against `PresetDefinition` in `packages/core/src/types.ts`.

To contribute a preset:

1. Open a [Preset Submission](.github/ISSUE_TEMPLATE/preset_submission.md) issue or submit a pull request directly.
2. Add your preset definition in the appropriate category module under `packages/presets/src/` with:
   - A unique, kebab-case `id` (e.g. `emerald-fireflies`)
   - A concise `name` and 1-sentence `description`
   - Valid `category` (`ambient`, `cosmic-3d`, `weather`, `ui-bursts`, `geometric-cyber`, `organic-fluid`, `festive`, or `cursor-scroll`)
   - Relevant search `tags`
   - `recommendedLayer` (`background` | `foreground` | `overlay` | `border`) and `recommendedTrigger` (`always` | `hover` | `click` | `focus` | `visible` | `scroll`)
   - `mobileSafe: true | false` (keep `count <= 180` and avoid heavy `links` + high `glow` combinations if marking `mobileSafe: true`)
   - Valid `options` conforming to `ParticleOptions` and `preset.schema.json`
3. Run `npm run build`, `npm run typecheck`, `npm test`, and `npm run check:pack` to regenerate and validate the catalog and schema.
4. Preview your preset in the Studio (`npm run dev:web`) on both dark and light surfaces, plus with `prefers-reduced-motion: reduce` enabled, and attach a screenshot or short clip in your PR.

## Contributing Core Patterns, Renderers, or Adapters

For substantial API, kernel, or WebGL shader changes, open an issue first so we can align on scope, bundle-size impact, and browser compatibility before you invest time.

Engineering guidelines:

- **Zero runtime dependencies** in `@particlepro/core`, `@particlepro/presets`, `@particlepro/webgl`, and `@particlepro/elements`.
- **SSR safety**: Never touch `window`, `document`, `ResizeObserver`, or `requestAnimationFrame` at module import time.
- **Deterministic cleanup**: Every listener, `ResizeObserver`, `IntersectionObserver`, `MutationObserver`, `MediaQueryList`, and `requestAnimationFrame` handle must be released on `destroy()`.
- **Accessibility**: Preserve `respectReducedMotion: true` defaults, `aria-hidden="true"` on managed canvases, and `pointer-events: none` on decorative layers.
- **No synthetic test claims**: Unit tests with JSDOM/Node mocks complement—not replace—manual or Playwright checks in a real browser.

## Pull Request Checklist

Before requesting review, please verify:

- [ ] `npm run build` succeeds cleanly
- [ ] `npm run typecheck` passes with zero errors
- [ ] `npm test` passes with new regression tests for bugs or new features
- [ ] `npm run check:pack` passes (`publint` + tarball inspection)
- [ ] Documentation (`README.md`, `packages/particlepro/README.md`, `skills/particlepro/SKILL.md`, `CHANGELOG.md`) is updated if public APIs or exports changed
- [ ] Visual/rendering changes include screenshots or a recording and were verified with `prefers-reduced-motion: reduce`
- [ ] No secrets, tokens, or unattributed third-party assets are included

## Licensing & AI-Assisted Contributions

Contributions are licensed under the project's [MIT License](LICENSE). Only submit work you have the right to contribute, and preserve third-party notices where required.

AI-assisted contributions are welcome provided the contributor has personally reviewed, understood, and tested every change and discloses any limitations in the pull request description.
