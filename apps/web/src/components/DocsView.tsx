import React, { useState } from 'react';
import { PACKAGE_VERSION } from '../codegen';
import { copyToClipboard } from './ExportDrawer';

interface BundleMetricRow {
  subpath: string;
  contents: string;
  rawKb: string;
  gzKb: string;
  note: string;
}

const BUNDLE_ROWS: readonly BundleMetricRow[] = [
  {
    subpath: 'particlepro',
    contents: 'Core engine, attach(), burst(), burstText(), 100 patterns (incl. Donghua Xianxia, Dust & Sparks, Abstract Shaders, Holograms, Plasma Orb, Atomic Orbitals & 3D Magnetosphere Dipole), 11 Design Languages, 17 shapes, Canvas 2D',
    rawKb: '152.72',
    gzKb: '46.81',
    note: 'Core ESM · 0 deps',
  },
  {
    subpath: 'particlepro/webgl',
    contents: 'Zero-dependency WebGL2 instanced GPU renderer plugin',
    rawKb: '9.82',
    gzKb: '3.63',
    note: 'Opt-in GPU',
  },
  {
    subpath: 'particlepro/react',
    contents: 'React 18/19 SSR & StrictMode-safe <ParticlePro designStyle=...> + useParticleTextBurst hooks',
    rawKb: '7.89',
    gzKb: '2.73',
    note: 'React 18/19',
  },
  {
    subpath: 'particlepro/vue',
    contents: 'Vue 3 / Nuxt <ParticlePro> component + composables',
    rawKb: '4.13',
    gzKb: '1.50',
    note: 'Vue 3 / Nuxt',
  },
  {
    subpath: 'particlepro/svelte',
    contents: 'Svelte 4/5 use:particles & use:particleBurst actions',
    rawKb: '1.39',
    gzKb: '0.69',
    note: 'Svelte 4/5',
  },
  {
    subpath: 'particlepro/elements',
    contents: 'Native <particle-pro design-style=... shape-target=... emojis=...> Web Component & data-particles-* auto-boot',
    rawKb: '21.74',
    gzKb: '5.31',
    note: 'Framework-free',
  },
  {
    subpath: 'particlepro/presets',
    contents: 'All 400 curated presets across 13 balanced categories (49 Design Language, 39 Donghua Xianxia, 33 Cosmic, 32 Geometric, 31 Organic, 30 Ambient, 29 3D Shapes, 28 Festive/UI/Cursor, 27 Typography, 26 Weather, 20 Matrix Code), 66 palettes',
    rawKb: '243.04',
    gzKb: '52.19',
    note: '400 presets',
  },
  {
    subpath: 'particlepro/browser',
    contents: 'All-in-one CDN browser.global.js (Core + 400 presets + 100 patterns + 17 shapes + 11 Design Languages + WebGL2 + WC)',
    rawKb: '429.46',
    gzKb: '107.68',
    note: 'Zero-build CDN',
  },
];

const INSTALL_CARDS: readonly {
  id: string;
  title: string;
  tag: string;
  description: string;
  code: string;
}[] = [
  {
    id: 'npm',
    title: 'npm / Bundlers (Vite, Next, Nuxt, Astro)',
    tag: 'ESM + CJS + TS',
    description: 'Zero runtime dependencies. Tree-shakeable subpath exports with full Design Languages.',
    code: `npm install particlepro@${PACKAGE_VERSION}\n\nimport { Particles } from 'particlepro';\nimport { presetOptionsMap } from 'particlepro/presets';\nParticles.registerPresets(presetOptionsMap);\n\nconst handle = Particles.attach('#hero', {\n  preset: 'antigravity-fluid-ring',\n  style: 'modern-fluid',\n  layer: 'background',\n  trigger: 'always',\n  background: '#ffffff',\n});`,
  },
  {
    id: 'cdn',
    title: 'jsDelivr CDN (1-Line Zero Build)',
    tag: 'Plain HTML',
    description: `Pin to @${PACKAGE_VERSION}. Auto-registers 400 presets, 100 patterns, 17 shapes (incl. custom emoji), 11 Design Languages, Donghua Xianxia suite, dust & sparks, abstract shaders, holograms, plasma orbs, atomic orbitals & 3D magnetosphere.`,
    code: `<script src="https://cdn.jsdelivr.net/npm/particlepro@${PACKAGE_VERSION}/dist/browser.global.js" defer></script>\n\n<!-- Trigger a celebratory burst anywhere -->\n<button onclick="ParticlePro.Particles.burst(this, { preset: 'swiss-click-stamp' })">\n  Celebrate\n</button>`,
  },
  {
    id: 'wc',
    title: 'Native <particle-pro> Web Component',
    tag: 'Framework-Free',
    description: 'Shadow DOM isolated custom element with native design-style attribute support.',
    code: `<particle-pro\n  preset="editorial-pastel-orbs"\n  design-style="editorial-pastel"\n  layer="background"\n  trigger="visible"\n  background="#f3f3f3"\n  style="display:block;min-height:320px"\n>\n  <div style="position:relative;z-index:1;padding:2rem">\n    <h2>Editorial Surface</h2>\n  </div>\n</particle-pro>`,
  },
  {
    id: 'backend',
    title: 'Django / Laravel / Rails / Go / WordPress',
    tag: 'data-particles',
    description: 'Zero JavaScript in templates — MutationObserver handles HTMX, Turbo & LiveView swaps.',
    code: `<section\n  class="hero"\n  data-particles="swiss-grid-mono"\n  data-particles-style="swiss-brutalist"\n  data-particles-layer="background"\n  data-particles-trigger="visible"\n  data-particles-background="#f5f5f2"\n>\n  <h1>{{ page_title }}</h1>\n</section>`,
  },
];

const ROADMAP_ITEMS: readonly {
  version: string;
  status: 'SHIPPED' | 'NEXT' | 'PLANNED';
  title: string;
  summary: string;
  highlights: readonly string[];
}[] = [
  {
    version: 'v1.1.0',
    status: 'SHIPPED',
    title: '10 Design Languages & Light-Surface Engine',
    summary:
      'Architectural visual rendering methods built directly into Canvas 2D — moving far beyond generic dark neon dots.',
    highlights: [
      '10 artistic styles: modern-fluid, editorial-pastel, swiss-brutalist, liquid-glass, plushy, pencil-sketch, ink-blueprint, duotone, halftone, default',
      'Flagship fluid-ring interactive spectrum ring (with click radial pulse waves) & matte pastel-orbs motion kernels',
      '210 curated presets across 9 categories + Swiss Brutalist × iOS Fluid light-first Studio',
    ],
  },
  {
    version: 'v1.2.0',
    status: 'SHIPPED',
    title: 'Donghua Xianxia & Matrix Code',
    summary:
      'Cinematic Eastern ink-wash sword formations, sacred Bagua arrays, Hanzi glyph streams, and crisp binary/code Matrix rain across light and dark canvases.',
    highlights: [
      '11th Design Language: ink-wash (水墨) with sumi-e brushwork & vermilion seal strokes + 4 new shapes (sword, arrow, hanzi, symbol)',
      '5 new motion kernels: flying-swords, spirit-arrows, bagua-array, hanzi-stream, and matrix-rain (37 patterns total)',
      '30 new presets across Donghua Xianxia (18) & Matrix Code (12) — 240 curated presets & 58 palettes',
    ],
  },
  {
    version: 'v1.3.0',
    status: 'SHIPPED',
    title: 'Particle Typography & Text Fireworks',
    summary:
      'Sample any headline, countdown sequence, or celebratory announcement into kinetic particle lettering that assembles with spring physics, morphs between words, and bursts as mid-air text fireworks.',
    highlights: [
      '4 new typography motion kernels: text, text-fireworks, text-morph, and text-wave (41 patterns total) with Fill & Outline sampling',
      'One-shot Particles.burstText() & React useParticleTextBurst() launching mid-air text fireworks from any button or coordinate',
      '24 new Typography & Text presets across all 11 Design Languages — 264 curated presets across 12 categories',
    ],
  },
  {
    version: 'v1.4.0',
    status: 'SHIPPED',
    title: '2D/3D Custom Shapes, SVG Paths, 3D Extruded Letters & Morphing',
    summary:
      'Pure-math zero-DOM SVG path sampling, 16 built-in 2D vector silhouettes and parametric 3D sculptures, volumetric Z-extruded 3D particle lettering, and automatic or scroll-scrubbed shape-to-word morphing.',
    highlights: [
      '4 new motion kernels: text-3d, svg-shape, shape-3d, and shape-morph (45 patterns total) with Fill & Outline sampling',
      'Pure-math SVG <path d="..."> parser + 16 built-in targets (torus-knot, mobius, icosahedron, astrolabe, lotus, infinity, rocket, shield) & morphProgress scroll scrubbing',
      '24 new 3D & Shapes presets across light & dark Design Languages — 288 curated presets across 13 categories',
    ],
  },
  {
    version: 'v1.4.1',
    status: 'SHIPPED',
    title: '10 Signature Creative & Interactive Patterns + Custom Emoji Engine',
    summary:
      'Ten new creative, spatial 3D, organic, and interactive motion kernels alongside first-class customizable emoji & Unicode particle rendering across every adapter.',
    highlights: [
      '10 new motion kernels (55 patterns total): agent-swarm, jellyfish, window-rain, breathing-canvas, wave-3d, particle-field-3d, emoji-rain, snake-game, ink-brush, spray-paint',
      '17th shape (shape: "emoji") with customizable emojis arrays, <particle-pro emojis="...">, and data-particles-emojis support',
      '16 new curated presets folded seamlessly into existing categories — 304 curated presets total',
    ],
  },
  {
    version: 'v1.5.0',
    status: 'SHIPPED',
    title: '100 Motion Kernels, 400 Curated Presets & Security Hardening',
    summary:
      'Milestone v1.5.0 adds 45 new procedural kernels across Donghua Xianxia, dust & realistic sparks, abstract shaders, holograms, plasma orbs, atomic orbitals, and 3D magnetic dipole — plus comprehensive QA and security hardening.',
    highlights: [
      '45 new motion kernels (100 total) and 96 new curated presets (400 total across 13 categories, 66 palettes)',
      'QA fixes: dual-tilt 3D projection, black-hole compositing, lightning modulo, live declarative attribute updates, null-prototype preset maps',
      'Security hardening: bounded link checks, ReDoS-safe color parsing, validated URL hashes, XSS-safe codegen, hardened server & release CI',
    ],
  },
  {
    version: 'v1.6.0',
    status: 'NEXT',
    title: 'Image/Logo Particle Clouds & Sprite Atlases',
    summary:
      'Sample any brand logo or raster image into color-accurate 2D/3D particle clouds and render custom SVG or image sticker atlases at 60fps.',
    highlights: [
      'Sample PNG/SVG brand logos & illustrations into interactive particle clouds with spring dispersion',
      'Automatic DPR-aware offscreen sprite atlas caching for custom SVG & image stickers with zero per-frame rasterization cost',
      'Native support across Particles.attach(), Particles.burst(), <particle-pro>, React, Vue, and Svelte adapters',
    ],
  },
];

const COMPARISON_ROWS: readonly {
  feature: string;
  particlepro: string;
  tsparticles: string;
  particlesjs: string;
  confetti: string;
  vanta: string;
}[] = [
  {
    feature: 'Runtime Dependencies',
    particlepro: '0 (pure TS)',
    tsparticles: 'Multi-package plugins',
    particlesjs: '0 (unmaintained)',
    confetti: '0',
    vanta: 'Three.js / p5.js',
  },
  {
    feature: 'Built-In Design Languages (Light & Dark)',
    particlepro: '11 artistic styles',
    tsparticles: 'Manual styling',
    particlesjs: 'No',
    confetti: 'No',
    vanta: 'Fixed shaders',
  },
  {
    feature: 'Attach to Any Element + Layer',
    particlepro: 'Built-in (bg/fg/overlay/border)',
    tsparticles: 'Manual CSS wrapper',
    particlesjs: 'Manual CSS wrapper',
    confetti: 'Viewport only',
    vanta: 'Background only',
  },
  {
    feature: 'Triggers (hover / click / visible / scroll)',
    particlepro: 'Built-in 6 triggers',
    tsparticles: 'Partial',
    particlesjs: 'No',
    confetti: 'Manual click call',
    vanta: 'No',
  },
  {
    feature: 'Overflow Bleed Beyond Buttons/Cards',
    particlepro: "Built-in (overflow: 'bleed')",
    tsparticles: 'No',
    particlesjs: 'No',
    confetti: 'Viewport only',
    vanta: 'No',
  },
  {
    feature: 'Canvas 2D + Opt-In WebGL2 GPU',
    particlepro: 'Both (canvas2d / webgl / auto)',
    tsparticles: 'Canvas 2D',
    particlesjs: 'Canvas 2D',
    confetti: 'Canvas 2D',
    vanta: 'WebGL only',
  },
  {
    feature: 'Built-In 2D & 3D Presets',
    particlepro: '100 patterns · 400 presets',
    tsparticles: 'Separate npm presets',
    particlesjs: '1 network pattern',
    confetti: 'Confetti bursts only',
    vanta: '~12 shaders',
  },
  {
    feature: 'Zero-JS Web Component & data-* HTML',
    particlepro: 'Built-in (<particle-pro>)',
    tsparticles: 'No',
    particlesjs: 'No',
    confetti: 'No',
    vanta: 'No',
  },
  {
    feature: 'React / Vue / Svelte First-Party Adapters',
    particlepro: 'Single package subpaths',
    tsparticles: 'Separate npm packages',
    particlesjs: 'Community wrappers',
    confetti: 'Manual',
    vanta: 'Manual',
  },
  {
    feature: 'AI-Agent Ready (SKILL.md + Schema + llms.txt)',
    particlepro: 'Built-in + Studio Export',
    tsparticles: 'No',
    particlesjs: 'No',
    confetti: 'No',
    vanta: 'No',
  },
];

export const DocsView: React.FC<{ onOpenAgentHub: () => void }> = ({ onOpenAgentHub }) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyCard = async (id: string, text: string) => {
    await copyToClipboard(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
  };

  return (
    <div className="content-page">
      <header className="page-hero">
        <span className="kicker mono">02 / DOCUMENTATION &amp; ARCHITECTURE · v{PACKAGE_VERSION}</span>
        <h1>Drop into any web stack in 30 seconds.</h1>
        <p>
          Zero dependencies, strict TypeScript, <strong>11 Design Languages</strong>,{' '}
          <strong>100 motion kernels</strong>, <strong>17 shapes</strong>,{' '}
          <strong>400 curated presets</strong> across <strong>13 categories</strong>, SSR &amp;
          React 19 StrictMode safe, and tree-shakeable down to <strong>46.81 KB gzip</strong>.
        </p>
      </header>

      {/* Install Cards */}
      <section className="docs-section" aria-labelledby="install-heading">
        <h2 id="install-heading" className="section-title">
          <span className="section-index mono">2.1</span> Installation &amp; Universal Integration
        </h2>
        <div className="install-grid">
          {INSTALL_CARDS.map((card) => (
            <article key={card.id} className="swiss-card install-card">
              <div className="install-card-head">
                <div>
                  <h3>{card.title}</h3>
                  <p>{card.description}</p>
                </div>
                <span className="tag-chip mono">{card.tag}</span>
              </div>
              <pre className="code-block mono" tabIndex={0}>
                <code>{card.code}</code>
              </pre>
              <button
                type="button"
                className={`btn-subtle${copiedId === card.id ? ' is-copied' : ''}`}
                onClick={() => handleCopyCard(card.id, card.code)}
              >
                {copiedId === card.id ? 'Copied!' : 'Copy snippet'}
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* Measured Bundle Size Table */}
      <section className="docs-section" aria-labelledby="bundle-heading">
        <div className="section-head-row">
          <div>
            <h2 id="bundle-heading" className="section-title">
              <span className="section-index mono">2.2</span> Measured Subpath Bundle Sizes (v{PACKAGE_VERSION})
            </h2>
            <p className="section-subtitle">
              Real minified + gzipped output verified by <code>npm run build</code> and{' '}
              <code>packages/particlepro/dist/bundle-metrics.json</code>.
            </p>
          </div>
          <a
            href="/bundle-metrics.json"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-subtle mono"
          >
            View bundle-metrics.json ↗
          </a>
        </div>

        <div className="table-wrap swiss-card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Subpath</th>
                <th>Contents</th>
                <th className="num">Minified</th>
                <th className="num">Gzip</th>
                <th>Profile</th>
              </tr>
            </thead>
            <tbody>
              {BUNDLE_ROWS.map((row) => {
                const gz = parseFloat(row.gzKb);
                const pct = Math.min(100, Math.round((gz / 82) * 100));
                return (
                  <tr key={row.subpath}>
                    <td className="mono accent-text">{row.subpath}</td>
                    <td>{row.contents}</td>
                    <td className="num mono">{row.rawKb} KB</td>
                    <td className="num mono strong-val">{row.gzKb} KB</td>
                    <td>
                      <div className="budget-cell">
                        <div className="budget-track" aria-hidden="true">
                          <div className="budget-fill" style={{ width: `${Math.max(8, pct)}%` }} />
                        </div>
                        <span className="mono muted">{row.note}</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Product Roadmap (v1.1.0 -> v1.5.0) */}
      <section className="docs-section" aria-labelledby="roadmap-heading">
        <div className="section-head-row">
          <div>
            <h2 id="roadmap-heading" className="section-title">
              <span className="section-index mono">2.3</span> Product Roadmap
            </h2>
            <p className="section-subtitle">
              Public engineering milestones from <code>v1.1.0</code> through{' '}
              <code>v1.5.0</code> — zero breaking API changes across the 1.x line.
            </p>
          </div>
        </div>

        <div className="roadmap-grid">
          {ROADMAP_ITEMS.map((item) => (
            <article
              key={item.version}
              className={`swiss-card roadmap-card${
                item.status === 'SHIPPED' ? ' is-shipped' : ''
              }`}
            >
              <div className="roadmap-head">
                <span className="roadmap-ver mono">{item.version}</span>
                <span
                  className={`roadmap-status mono roadmap-status--${item.status.toLowerCase()}`}
                >
                  {item.status}
                </span>
              </div>
              <h3>{item.title}</h3>
              <p>{item.summary}</p>
              <ul className="roadmap-list">
                {item.highlights.map((hl, i) => (
                  <li key={i}>{hl}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      {/* Competitor Comparison Matrix */}
      <section className="docs-section" aria-labelledby="compare-heading">
        <h2 id="compare-heading" className="section-title">
          <span className="section-index mono">2.4</span> How ParticlePro Compares
        </h2>
        <div className="table-wrap swiss-card">
          <table className="data-table compare-table">
            <thead>
              <tr>
                <th>Capability</th>
                <th className="col-highlight">ParticlePro v{PACKAGE_VERSION}</th>
                <th>tsParticles</th>
                <th>particles.js</th>
                <th>canvas-confetti</th>
                <th>Vanta.js</th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.feature}>
                  <td className="strong-val">{row.feature}</td>
                  <td className="col-highlight">{row.particlepro}</td>
                  <td>{row.tsparticles}</td>
                  <td>{row.particlesjs}</td>
                  <td>{row.confetti}</td>
                  <td>{row.vanta}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* AI Agent Integration Guide */}
      <section className="docs-section" aria-labelledby="ai-guide-heading">
        <div className="swiss-card ai-callout">
          <div>
            <span className="kicker mono">FIRST-CLASS AI CODING AGENT SUPPORT</span>
            <h2 id="ai-guide-heading">Built for Antigravity, Claude Code, Cursor &amp; Codex</h2>
            <p>
              ParticlePro ships machine-readable specs so coding agents generate valid, SSR-safe,
              accessible particle integrations on the very first pass.
            </p>
            <div className="ai-links-row">
              <a href="/llms.txt" target="_blank" rel="noopener noreferrer" className="btn-fluid-glass mono">
                /llms.txt
              </a>
              <a href="/llms-full.txt" target="_blank" rel="noopener noreferrer" className="btn-fluid-glass mono">
                /llms-full.txt
              </a>
              <a href="/SKILL.md" target="_blank" rel="noopener noreferrer" className="btn-fluid-glass mono">
                /SKILL.md
              </a>
              <a href="/preset.schema.json" target="_blank" rel="noopener noreferrer" className="btn-fluid-glass mono">
                /preset.schema.json
              </a>
              <button type="button" className="btn-brutal-primary" onClick={onOpenAgentHub}>
                Open AI Agent Hub →
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
