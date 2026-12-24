# ParticlePro

**Zero-dependency, universal UI particle effects engine — any element, any layer, any design language, any stack.**

[![npm version](https://img.shields.io/npm/v/particlepro?color=1a73e8&label=npm)](https://www.npmjs.com/package/particlepro)
[![npm downloads](https://img.shields.io/npm/dm/particlepro?color=10b981)](https://www.npmjs.com/package/particlepro)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](#bundle-size)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6.svg)](packages/particlepro/package.json)

**[Live Studio](https://particlepro.vercel.app)** · **[Documentation](https://particlepro.vercel.app)** · **[Changelog](CHANGELOG.md)** · **[Roadmap](ROADMAP.md)** · **[Contributing](CONTRIBUTING.md)** · **[Security](SECURITY.md)**

---

## What's New in `v1.5.1`

**100 built-in motion kernels** and **400 curated presets** across **13 categories** (`17` shapes, `11` Design Languages, `66` palettes), now with a complete **AI-Agent-First ecosystem** and full QA/security hardening:

- **Universal Agent Checklists & Discovery (`AGENTS.md` / `CLAUDE.md` / `SKILL.md`)** — Deterministic 4-Phase Agent Checklist so coding agents never get lost, `npx skills add jayasahan/particlepro`, full 11-agent setup matrix (Antigravity, Claude Code, Cursor, Codex, GitHub Copilot, Windsurf, Cline, Roo Code, OpenCode, Zed, Aider), and an interactive **Agent Kit** in ParticlePro Studio.
- **Donghua Xianxia Suite (+11 kernels, 39 presets)** — `ink-scroll-wash`, `gold-devouring-bugs`, `yin-yang-spiral`, `sakura-yin-yang`, `summoning-formation`, `seal-script-wall`, `sword-rain`, `lightning-network`, `spirit-sword-orbit`, `lotus-flame-array`, `moonlit-bubbles`.
- **Abstract Shader, Dust, Spark & Sculptural Kernels** — `stardust-veil`, `bokeh-dust`, `warp-sparks`, `hand-sparkler`, `spark-cascade`, `wave-mesh-ribbon`, `voxel-heightfield`, `nebula-wave-dunes`, `harmonic-line-wave`, `audio-halo-ring`, `holo-bust`, `plasma-orb-shell`, `atomic-orbital`, and milestone #100 3D `magnetic-dipole`.
- **Security & Standards Hardening** — Bounded grid link checks, ReDoS-safe color parsers, null-prototype preset lookup maps, validated `#config=` URL hashes, XSS-safe Studio codegen, hardened preview server and release workflow.

> Looking for earlier releases (`v1.0.0` – `v1.4.1`)? See **[CHANGELOG.md](CHANGELOG.md)**.

---

## Highlights

- **Attach to Any Element, Any Layer** — Mount on `<section>`, `<button>`, `<article>`, `<div>`, or `<canvas>` using `background`, `foreground`, `overlay`, or `border` layers with `overflow: 'bleed'` support.
- **11 Artistic Design Languages (`style`)** — Built for both light-mode and dark-mode UIs: `modern-fluid`, `editorial-pastel`, `swiss-brutalist`, `liquid-glass`, `plushy`, `pencil-sketch`, `ink-blueprint`, `duotone`, `halftone`, `ink-wash` (*Shuimo* 水墨), and `default`.
- **100 Motion Kernels & 400 Curated Presets** — Across 13 categories: Design Languages (`49`), Donghua Xianxia (`39`), Cosmic & 3D (`33`), Geometric & Cyber (`32`), Organic & Fluid (`31`), Ambient (`30`), 3D Shapes & SVG Morphs (`29`), Festive (`28`), UI Bursts (`28`), Cursor & Scroll (`28`), Typography & Text Fireworks (`27`), Weather (`26`), and Matrix Code (`20`).
- **Canvas 2D + Opt-In WebGL2 GPU Mode** — Default Canvas 2D renderer with zero deps; opt into instanced WebGL2 shaders (`particlepro/webgl`) for high-density scenes with automatic fallback.
- **Universal Stack Coverage** — First-party subpath exports for Vanilla JS/TS, `<particle-pro>` Web Component, zero-JS `data-particles` HTML, React 18/19, Vue 3, and Svelte 4/5.
- **SSR-Safe & Accessible** — Pure-math SVG path parser and text bitmap fallback, automatic `prefers-reduced-motion` support, `aria-hidden="true"`, `pointer-events: none`, and `IntersectionObserver` offscreen pausing.
- **AI-Agent Ready** — Ships with [`SKILL.md`](skills/particlepro/SKILL.md), strict [JSON Schema](packages/particlepro/schema/preset.schema.json), and Studio `/llms.txt` + **Copy for AI Agent**.

---

## Quick Start

### npm / Bundlers (Vite, Next.js, Nuxt, SvelteKit, Astro)

```bash
npm install particlepro
```

```ts
import { Particles } from 'particlepro';
import { presetOptionsMap } from 'particlepro/presets';

Particles.registerPresets(presetOptionsMap);

const handle = Particles.attach('#hero', {
  preset: 'antigravity-fluid-ring',
  layer: 'background',
  trigger: 'always',
  background: 'transparent',
});

// One-shot celebratory burst from any button or { x, y } point
document.querySelector('#cta')?.addEventListener('click', (e) => {
  Particles.burst(e.currentTarget as HTMLElement, {
    preset: 'swiss-click-stamp',
  });
});

// Call this only when the component unmounts
// or the effect is no longer needed.
// handle.destroy();
```

### React / Next.js App Router

```tsx
'use client';

import { ParticlePro } from 'particlepro/react';

export function Hero() {
  return (
    <ParticlePro
      as="section"
      preset="editorial-pastel-orbs"
      layer="background"
      trigger="visible"
      background="transparent"
      className="relative min-h-[420px]"
    >
      <div className="relative z-10 p-10">
        <h1>Your UI Content</h1>
      </div>
    </ParticlePro>
  );
}
```

### Vue 3 / Svelte / Zero-JS HTML

```html
<!-- Plain HTML / Django / Laravel / Rails / WordPress (zero build step) -->
<section
  data-particles="bagua-immortal-array"
  data-particles-layer="background"
  data-particles-trigger="visible"
  data-particles-background="transparent"
>
  <h1>Hello ParticlePro</h1>
</section>

<script src="https://cdn.jsdelivr.net/npm/particlepro@1.5.1/dist/browser.global.js" defer></script>
```

For full Vue 3, Svelte 4/5, Web Component (`<particle-pro>`), WebGL2, and backend template recipes, see **[docs/INTEGRATION.md](docs/INTEGRATION.md)**.

---

## Bundle Size

Measured directly by `scripts/build-all.mjs` (minified + gzip level 9, **0 runtime dependencies**):

| Subpath | Contents | Minified | Gzip |
| --- | --- | ---: | ---: |
| `particlepro` | Core engine, `attach`, `burst`, `burstText`, 100 patterns, 11 Design Languages, 17 shapes, Canvas 2D | `152.72 KB` | **`46.81 KB`** |
| `particlepro/presets` | 400 curated presets (13 categories), 66 palettes, search & compose helpers | `243.04 KB` | **`52.19 KB`** |
| `particlepro/webgl` | Opt-in WebGL2 instanced GPU renderer plugin | `9.82 KB` | **`3.63 KB`** |
| `particlepro/elements` | Native `<particle-pro>` Web Component & `data-particles-*` auto-init | `21.74 KB` | **`5.31 KB`** |
| `particlepro/react` | React 18/19 SSR & StrictMode-safe `<ParticlePro>` + hooks | `7.89 KB` | **`2.73 KB`** |
| `particlepro/vue` | Vue 3 / Nuxt `<ParticlePro>` + composables | `4.13 KB` | **`1.50 KB`** |
| `particlepro/svelte` | Svelte 4/5 `use:particles` & `use:particleBurst` actions | `1.39 KB` | **`0.69 KB`** |
| `particlepro/browser` | All-in-one CDN global script (`browser.global.js`) | `429.46 KB` | **`107.68 KB`** |

---

## Documentation & Resources

| Resource | Purpose |
| --- | --- |
| [ParticlePro Studio](https://particlepro.vercel.app) | Interactive visual playground, 6 UI sandboxes, benchmark & code exporter |
| [docs/INTEGRATION.md](docs/INTEGRATION.md) | Framework, CDN, WebGL2 & server-rendered backend guides |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Monorepo architecture, shared singletons & design principles |
| [docs/AGENT_SETUP.md](docs/AGENT_SETUP.md) | AI coding agent setup & copyable prompts |
| [AGENTS.md](AGENTS.md) | Universal Agent Contract & 4-Phase Checklist (`particlepro/agents`) |
| [skills/particlepro/SKILL.md](skills/particlepro/SKILL.md) | Distributable Agent Skill (`particlepro/skill` · `npx skills add jayasahan/particlepro`) |
| [packages/particlepro/schema/preset.schema.json](packages/particlepro/schema/preset.schema.json) | Draft 2020-12 JSON Schema (`particlepro/schema`) |
| [CHANGELOG.md](CHANGELOG.md) | Complete version-by-version release history |
| [ROADMAP.md](ROADMAP.md) | Shipped milestones & upcoming releases |

---

## Development

```bash
npm install
npm run build        # Build all workspaces, flagship package & CDN global
npm run build:web    # Build ParticlePro Studio (apps/web)
npm run typecheck    # Strict TypeScript check
npm test             # Run automated unit & contract tests
npm run check:pack   # publint + tarball audit + consumer ESM/CJS import test
```

## Contributing & Security

- Contributions are welcome — please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a PR.
- To report a security vulnerability privately, see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © [Jayasahan Hansana](https://github.com/jayasahan)
