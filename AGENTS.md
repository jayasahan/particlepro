# AGENTS.md — ParticlePro Universal AI Agent Contract

> **Package:** `particlepro` (zero runtime dependencies · Canvas 2D + opt-in WebGL2 · **100 motion kernels** · **400 curated presets** · **17 shapes** · **11 Design Languages** · **66 palettes**)
> **Live Studio & Docs:** https://particlepro.vercel.app
> **Full Skill Playbook:** [`skills/particlepro/SKILL.md`](skills/particlepro/SKILL.md) (also hosted at https://particlepro.vercel.app/SKILL.md)
> **JSON Schema:** [`packages/particlepro/schema/preset.schema.json`](packages/particlepro/schema/preset.schema.json) (hosted at https://particlepro.vercel.app/preset.schema.json)

---

## Mandatory 4-Phase Agent Checklist (Integrating `particlepro` into Any App)

Follow these phases in order so you never miss SSR, theme matching, preset registration, or cleanup.

### Phase 1 — Pre-Flight Inspection (Before Writing Code)
- [ ] **Detect host stack & package manager**: Inspect `package.json` (`next`, `react`, `vue`, `nuxt`, `svelte`, `astro`, `vite`) vs. non-bundler sites (plain HTML, Django, Laravel, Rails, Go, WordPress). Never introduce a bundler into a non-bundler site.
- [ ] **Detect host surface theme (Light vs. Dark)**: Inspect the target section's CSS background. Never place glowing dark-mode neon dots on a white, cream, or paper UI — pick a matching `DesignStyle` (`modern-fluid`, `swiss-brutalist`, `editorial-pastel`, `liquid-glass`, `plushy`, `pencil-sketch`, `ink-blueprint`, `duotone`, `halftone`, `ink-wash`, or `default`).
- [ ] **Inspect target element layout**: Confirm the host element has non-zero dimensions (`min-height` / `width`) and choose `layer` (`background` | `foreground` | `overlay` | `border`) and `trigger` (`visible` default for sections; `hover`/`click` for CTAs; `focus` for inputs).

### Phase 2 — Implementation
- [ ] **Install via host's native route**:
  - Bundler apps: `npm install particlepro` (or `pnpm`/`yarn`/`bun`).
  - Zero-build HTML / CMS: `<script src="https://cdn.jsdelivr.net/npm/particlepro@1/dist/browser.global.js" defer></script>` (auto-registers all 400 presets, WebGL2, `<particle-pro>`, and `data-particles`).
- [ ] **Start from a curated preset**: In JS/TS bundler builds, call `Particles.registerPresets(presetOptionsMap)` from `particlepro/presets` **once** before referencing `preset: '<id>'`. Override only 1–3 tokens (`colors`, `count`, `speed`, `opacity`) and prefer CSS variables (`var(--accent)`).
- [ ] **Use the exact per-surface Design Language prop**:
  - Vanilla JS / Vue / Svelte options: `style: 'modern-fluid'`
  - React `<ParticlePro>`: `designStyle="modern-fluid"` (or `options={{ style: 'modern-fluid' }}`) — **never** pass a `DesignStyle` string to React's CSS `style` prop
  - Web Component `<particle-pro>`: `design-style="modern-fluid"` — **never** HTML `style="..."`
  - Declarative HTML: `data-particles-style="modern-fluid"`
- [ ] **Backdrop, overflow & GPU thresholds**:
  - Set `background: 'transparent'` whenever the host element already has a CSS background or gradient.
  - Use `overflow: 'bleed'` + `bleedPadding` when button/card sparks should escape rounded corners (do not add `overflow: hidden` to the host).
  - Only import `registerWebGLRenderer(Particles)` from `particlepro/webgl` when `count > 1000` or `renderer: 'webgl'`.
- [ ] **SSR & teardown safety**: Add `'use client'` in Next.js App Router, mount only on client, and always call `handle.destroy()` on unmount / route change.

### Phase 3 — Verification (Confirm Before Finishing)
- [ ] **Typecheck & build pass** with zero `particlepro` import or option errors (or validate JSON against `particlepro/schema`).
- [ ] **Zero SSR / hydration errors** (`window is not defined`, mismatch warnings).
- [ ] **Zero leaked canvases or rAF loops** after React StrictMode double-mount or route navigation.
- [ ] **Interactive children remain clickable & legible** (`aria-hidden="true"`, `pointer-events: none` on decorative layers; content at `position: relative; z-index: 1` when `layer: 'background'`).
- [ ] **Accessibility & mobile guardrails intact**: `respectReducedMotion: true`, `autoPauseOffscreen: true`, `adaptiveFps: true`, and mobile Canvas 2D `count <= 150`.

### Phase 4 — Anti-Footguns (Never Do These)
- [ ] **Never** instantiate `Particles`, `Particles.attach()`, or `Particles.burst()` during SSR.
- [ ] **Never** omit `Particles.registerPresets(presetOptionsMap)` in bundler builds when using `preset: '<id>'`.
- [ ] **Never** pass a `DesignStyle` name into React `style={...}` or HTML `style="..."`.
- [ ] **Never** hand-roll `<canvas>` + `ResizeObserver` wrappers when `Particles.attach()` or framework adapters handle sizing, DPR, offscreen pause, and cleanup automatically.
- [ ] **Never** disable `respectReducedMotion: true` without an explicit user-facing motion toggle.

---

## Contributing to This Monorepo (Repo Maintainer Checklist)

If you are an agent modifying the `particlepro` monorepo itself:

- **Workspace layout**: `packages/core` (engine, 100 patterns, 17 shapes, 11 Design Languages), `packages/presets` (400 presets, 66 palettes), `packages/webgl`, `packages/elements`, `packages/react`, `packages/vue`, `packages/svelte`, `packages/particlepro` (flagship npm umbrella), `apps/web` (ParticlePro Studio).
- **Hard invariants**:
  - `particlepro` must stay at **0 runtime dependencies**.
  - Every pattern must evaluate to strictly finite `[x, y, z]` across all times and seeds.
  - Keep `presetsById` / `presetOptionsMap` null-prototype (`Object.create(null)`), validate all options strictly, and never expose unescaped strings in Studio codegen.
- **Required verification before committing**:
  ```bash
  npm run build        # Build workspaces, flagship package & CDN global (0 budget warnings)
  npm run build:web    # Build Studio (apps/web)
  npm run typecheck    # Strict TypeScript check (0 errors)
  npm test             # Run automated unit & contract tests (all passing)
  npm run check:pack   # publint + tarball audit + consumer ESM/CJS import verification
  ```
- **Windows PowerShell note**: Use `;` instead of `&&` and invoke `npm.cmd` when running in Windows PowerShell 5.1.
