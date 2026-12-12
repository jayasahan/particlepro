import React, { useState } from 'react';
import { copyToClipboard } from './ExportDrawer';

interface BundleMetricRow {
  subpath: string;
  contents: string;
  rawKb: string;
  gzKb: string;
  budgetKb: number;
}

const BUNDLE_ROWS: readonly BundleMetricRow[] = [
  {
    subpath: 'particlepro',
    contents: 'Core engine, attach(), burst(), 30 patterns, 12 shapes, Canvas 2D',
    rawKb: '36.05',
    gzKb: '11.39',
    budgetKb: 12,
  },
  {
    subpath: 'particlepro/webgl',
    contents: 'Zero-dependency WebGL2 instanced GPU renderer plugin',
    rawKb: '9.73',
    gzKb: '3.59',
    budgetKb: 6,
  },
  {
    subpath: 'particlepro/react',
    contents: 'React 18/19 SSR & StrictMode-safe <ParticlePro> + hooks',
    rawKb: '6.89',
    gzKb: '2.40',
    budgetKb: 4,
  },
  {
    subpath: 'particlepro/vue',
    contents: 'Vue 3 / Nuxt <ParticlePro> component + composables',
    rawKb: '3.87',
    gzKb: '1.41',
    budgetKb: 3,
  },
  {
    subpath: 'particlepro/svelte',
    contents: 'Svelte 4/5 use:particles & use:particleBurst actions',
    rawKb: '1.39',
    gzKb: '0.69',
    budgetKb: 2,
  },
  {
    subpath: 'particlepro/elements',
    contents: 'Native <particle-pro> Web Component & data-particles auto-boot',
    rawKb: '15.52',
    gzKb: '4.16',
    budgetKb: 6,
  },
  {
    subpath: 'particlepro/presets',
    contents: 'All 168 curated presets, 36 palettes, search & compose utilities',
    rawKb: '91.26',
    gzKb: '20.72',
    budgetKb: 25,
  },
  {
    subpath: 'particlepro/browser',
    contents: 'All-in-one CDN browser.global.js (Core + 168 presets + WebGL2 + WC)',
    rawKb: '153.95',
    gzKb: '39.84',
    budgetKb: 45,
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
    description: 'Zero runtime dependencies. Tree-shakeable subpath exports.',
    code: `npm install particlepro\n\n// In your client entry:\nimport { Particles } from 'particlepro';\nimport { presetOptionsMap } from 'particlepro/presets';\nParticles.registerPresets(presetOptionsMap);\n\nconst handle = Particles.attach('#hero', {\n  preset: 'saas-aurora-drift',\n  layer: 'background',\n  trigger: 'visible',\n  background: 'transparent',\n});`,
  },
  {
    id: 'cdn',
    title: 'jsDelivr CDN (1-Line Zero Build)',
    tag: 'Plain HTML',
    description: 'Pin to @1 or @1.0.0. Auto-registers 168 presets, WebGL2 & Web Components.',
    code: `<script src="https://cdn.jsdelivr.net/npm/particlepro@1.0.0/dist/browser.global.js" defer></script>\n\n<!-- Trigger a celebratory burst anywhere -->\n<button onclick="ParticlePro.Particles.burst(this, { preset: 'cta-click-confetti' })">\n  Celebrate\n</button>`,
  },
  {
    id: 'wc',
    title: 'Native <particle-pro> Web Component',
    tag: 'Framework-Free',
    description: 'Shadow DOM isolated custom element — works in any HTML template or CMS.',
    code: `<particle-pro\n  preset="crystal-fibonacci-sphere"\n  layer="background"\n  trigger="visible"\n  background="transparent"\n  style="display:block;min-height:320px"\n>\n  <div style="position:relative;z-index:1;padding:2rem">\n    <h2>Interactive 3D Card</h2>\n  </div>\n</particle-pro>`,
  },
  {
    id: 'backend',
    title: 'Django / Laravel / Rails / Go / WordPress',
    tag: 'data-particles',
    description: 'Zero JavaScript required in templates — MutationObserver handles HTMX & Turbo.',
    code: `<section\n  class="hero"\n  data-particles="neon-cyber-rain"\n  data-particles-layer="background"\n  data-particles-trigger="visible"\n  data-particles-background="transparent"\n>\n  <h1>{{ page_title }}</h1>\n</section>`,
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
    particlepro: '30 patterns · 168 presets',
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
    feature: 'Accessibility (Reduced Motion + Offscreen Pause)',
    particlepro: 'On by default',
    tsparticles: 'Configurable',
    particlesjs: 'No',
    confetti: 'Opt-in flag',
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
        <span className="kicker mono">QUICKSTART &amp; ARCHITECTURE</span>
        <h1>Drop into any web stack in 30 seconds.</h1>
        <p>
          Zero dependencies, strict TypeScript, SSR &amp; React 19 StrictMode safe, and tree-shakeable
          down to <strong>11.39 KB gzip</strong>.
        </p>
      </header>

      {/* Install Cards */}
      <section className="docs-section" aria-labelledby="install-heading">
        <h2 id="install-heading" className="section-title">
          Installation &amp; Universal Integration
        </h2>
        <div className="install-grid">
          {INSTALL_CARDS.map((card) => (
            <article key={card.id} className="glass-card install-card">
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
              Measured Subpath Bundle Sizes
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
            View bundle-metrics.json
          </a>
        </div>

        <div className="table-wrap glass-card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Subpath</th>
                <th>Contents</th>
                <th className="num">Minified</th>
                <th className="num">Gzip</th>
                <th>Budget Utilization</th>
              </tr>
            </thead>
            <tbody>
              {BUNDLE_ROWS.map((row) => {
                const pct = Math.min(100, Math.round((parseFloat(row.gzKb) / row.budgetKb) * 100));
                return (
                  <tr key={row.subpath}>
                    <td className="mono accent-text">{row.subpath}</td>
                    <td>{row.contents}</td>
                    <td className="num mono">{row.rawKb} KB</td>
                    <td className="num mono strong-val">{row.gzKb} KB</td>
                    <td>
                      <div className="budget-cell">
                        <div className="budget-track" aria-hidden="true">
                          <div className="budget-fill" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="mono muted">{pct}% of {row.budgetKb} KB</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Competitor Comparison Matrix */}
      <section className="docs-section" aria-labelledby="compare-heading">
        <h2 id="compare-heading" className="section-title">
          How ParticlePro Compares
        </h2>
        <div className="table-wrap glass-card">
          <table className="data-table compare-table">
            <thead>
              <tr>
                <th>Capability</th>
                <th className="col-highlight">ParticlePro</th>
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
        <div className="glass-card ai-callout">
          <div>
            <span className="kicker mono">FIRST-CLASS AI CODING AGENT SUPPORT</span>
            <h2 id="ai-guide-heading">Built for Antigravity, Claude Code, Cursor &amp; Codex</h2>
            <p>
              ParticlePro ships machine-readable specs so coding agents generate valid, SSR-safe,
              accessible particle integrations on the very first pass.
            </p>
            <div className="ai-links-row">
              <a href="/llms.txt" target="_blank" rel="noopener noreferrer" className="btn-glass mono">
                /llms.txt
              </a>
              <a href="/llms-full.txt" target="_blank" rel="noopener noreferrer" className="btn-glass mono">
                /llms-full.txt
              </a>
              <a href="/SKILL.md" target="_blank" rel="noopener noreferrer" className="btn-glass mono">
                /SKILL.md
              </a>
              <a href="/preset.schema.json" target="_blank" rel="noopener noreferrer" className="btn-glass mono">
                /preset.schema.json
              </a>
              <button type="button" className="btn-primary-glow" onClick={onOpenAgentHub}>
                Open AI Agent Hub →
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
