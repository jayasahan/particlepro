import React, { useMemo, useState } from 'react';
import { generateExportCode, PACKAGE_VERSION } from '../codegen';
import type { StudioConfig } from '../state';
import { copyToClipboard } from './ExportDrawer';

interface AgentReadyViewProps {
  config: StudioConfig;
  onBackToStudio: () => void;
}

const ENDPOINTS = [
  {
    path: '/SKILL.md',
    title: 'AI Coding Agent Skill',
    badge: 'Agent Playbook',
    description:
      'Prescriptive integration skill for Antigravity, Claude Code, Cursor, Codex & Copilot covering all 11 Design Languages, element attachment, SSR/StrictMode safety, WebGL2 thresholds, and a11y guardrails.',
  },
  {
    path: '/llms.txt',
    title: 'llms.txt Concise Index',
    badge: 'llmstxt.org',
    description:
      'Compact machine-readable discovery file with package subpaths, measured bundle sizes, Design Languages, 100 patterns (incl. Donghua Xianxia, dust & sparks, abstract shaders, holograms, atomic orbitals & 3D magnetosphere), 17 shapes (incl. custom emoji), 400 presets, CDN URLs, and mandatory agent guardrails.',
  },
  {
    path: '/llms-full.txt',
    title: 'llms-full.txt Complete Docs',
    badge: 'Full Reference',
    description:
      'Single-fetch complete API reference, all 13 preset categories (400 presets), 100 patterns, 17 shapes (incl. custom emoji), 11 Design Languages, 3D/SVG/Morph sampling, Particles.burstText(), and copy-paste recipes for React, Vue, Svelte, HTML, Django, Laravel, Rails, and WordPress.',
  },
  {
    path: '/preset.schema.json',
    title: 'JSON Schema (Draft 2020-12)',
    badge: 'Strict Validation',
    description:
      'Strict JSON Schema validating every ParticleOptions, DesignStyle, AttachOptions, and PresetDefinition property so agents never hallucinate invalid options.',
  },
] as const;

export const AgentReadyView: React.FC<AgentReadyViewProps> = ({ config, onBackToStudio }) => {
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);

  const prompt = useMemo(() => generateExportCode('ai-agent', config), [config]);

  const handleCopyPrompt = async () => {
    await copyToClipboard(prompt);
    setCopiedPrompt(true);
    window.setTimeout(() => setCopiedPrompt(false), 1800);
  };

  const skillCmd = 'npx skills add jayasahan/particlepro --skill particlepro';

  const handleCopyCmd = async () => {
    await copyToClipboard(skillCmd);
    setCopiedCmd(true);
    window.setTimeout(() => setCopiedCmd(false), 1800);
  };

  return (
    <div className="content-page">
      <header className="page-hero">
        <span className="kicker mono">04 / AI-AGENT NATIVE ECOSYSTEM · v{PACKAGE_VERSION}</span>
        <h1>Design visually. Paste straight into your coding agent.</h1>
        <p>
          Every static agent endpoint is served with open CORS headers from this deployment, and the
          live Studio payload below stays synchronized with your current canvas, Design Language, and
          attachment configuration.
        </p>
      </header>

      <section className="docs-section">
        <h2 className="section-title">
          <span className="section-index mono">4.1</span> Hosted Machine-Readable Endpoints
        </h2>
        <div className="agent-grid">
          {ENDPOINTS.map((ep) => (
            <article key={ep.path} className="swiss-card agent-endpoint-card">
              <div className="install-card-head">
                <h3 className="mono accent-text">{ep.path}</h3>
                <span className="tag-chip mono">{ep.badge}</span>
              </div>
              <h4>{ep.title}</h4>
              <p>{ep.description}</p>
              <a
                href={ep.path}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-fluid-glass"
              >
                Open {ep.path} ↗
              </a>
            </article>
          ))}
        </div>
      </section>

      <section className="docs-section">
        <div className="swiss-card skill-install-bar">
          <div>
            <h3>Install the ParticlePro Skill in Your Agent Workspace</h3>
            <p>
              Or reference <code>node_modules/particlepro/skills/particlepro/SKILL.md</code>{' '}
              directly after <code>npm install particlepro@{PACKAGE_VERSION}</code>.
            </p>
          </div>
          <div className="cmd-copy-box">
            <code className="mono">{skillCmd}</code>
            <button type="button" className="btn-subtle" onClick={handleCopyCmd}>
              {copiedCmd ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>
      </section>

      <section className="docs-section">
        <div className="section-head-row">
          <div>
            <h2 className="section-title">
              <span className="section-index mono">4.2</span> Live Studio &ldquo;Copy for AI Agent&rdquo; Prompt
            </h2>
            <p className="section-subtitle">
              Synced with your current Studio configuration (
              <span className="mono">{config.presetId ?? config.pattern}</span> ·{' '}
              <span className="mono">style: {config.style}</span> ·{' '}
              <span className="mono">{config.layer}</span> ·{' '}
              <span className="mono">{config.trigger}</span>).
            </p>
          </div>
          <div className="row-actions">
            <button type="button" className="btn-fluid-glass" onClick={onBackToStudio}>
              ← Tweak in Studio
            </button>
            <button
              type="button"
              className={`btn-brutal-primary${copiedPrompt ? ' is-copied' : ''}`}
              onClick={handleCopyPrompt}
            >
              {copiedPrompt ? 'Copied to Clipboard!' : 'Copy AI Agent Prompt'}
            </button>
          </div>
        </div>

        <div className="swiss-card">
          <pre className="export-code export-code--tall mono" tabIndex={0}>
            <code>{prompt}</code>
          </pre>
        </div>
      </section>
    </div>
  );
};
