import React, { useMemo, useState } from 'react';
import { is3dPattern } from 'particlepro';
import {
  generateAgentChecklist,
  generateExportCode,
  PACKAGE_VERSION,
} from '../codegen';
import {
  isEmojiActive,
  isShape3DPattern,
  isTextPattern,
  type StudioConfig,
} from '../state';
import { copyToClipboard } from './ExportDrawer';

interface AgentReadyViewProps {
  config: StudioConfig;
  onBackToStudio: () => void;
}

interface AgentProfile {
  id: string;
  label: string;
  targetFile: string;
  skillPath: string;
  installCmd: string;
  note: string;
  rulesSnippet: string;
}

const UNIVERSAL_RULES_BODY = `## ParticlePro UI Particles
- Read \`node_modules/particlepro/AGENTS.md\` and \`node_modules/particlepro/skills/particlepro/SKILL.md\` before adding or editing particle effects.
- Always start from a curated preset (\`particlepro/presets\`, 400 presets) and register once via \`Particles.registerPresets(presetOptionsMap)\` in bundler builds.
- Match the host light/dark surface using \`DesignStyle\` (\`style\` in JS/Vue/Svelte, \`designStyle\` in React \`<ParticlePro>\`, \`design-style\` on \`<particle-pro>\`, \`data-particles-style\` in HTML).
- Never instantiate during SSR; use \`'use client'\` in Next.js App Router and always call \`handle.destroy()\` on unmount.
- Keep \`background: 'transparent'\` over styled elements, \`respectReducedMotion: true\`, \`autoPauseOffscreen: true\`, and \`adaptiveFps: true\`.`;

const AGENT_PROFILES: readonly AgentProfile[] = [
  {
    id: 'antigravity',
    label: 'Antigravity',
    targetFile: 'AGENTS.md · .agents/skills/particlepro/SKILL.md',
    skillPath: '.agents/skills/particlepro/SKILL.md',
    installCmd: 'npx skills add jayasahan/particlepro',
    note: 'Installs the Agent Skill (with 4-Phase Checklist & integration recipes) directly into .agents/skills/particlepro/.',
    rulesSnippet: UNIVERSAL_RULES_BODY,
  },
  {
    id: 'claude-code',
    label: 'Claude Code',
    targetFile: 'CLAUDE.md · .claude/skills/particlepro/SKILL.md',
    skillPath: '.claude/skills/particlepro/SKILL.md',
    installCmd: 'npx skills add jayasahan/particlepro -a claude-code',
    note: 'Registers the ParticlePro Skill in .claude/skills/ and pairs with a concise CLAUDE.md pointer.',
    rulesSnippet: `# ParticlePro Rules (CLAUDE.md)\n\n${UNIVERSAL_RULES_BODY}`,
  },
  {
    id: 'cursor',
    label: 'Cursor',
    targetFile: '.cursor/rules/particlepro.mdc',
    skillPath: '.cursor/skills/particlepro/SKILL.md',
    installCmd: 'npx skills add jayasahan/particlepro -a cursor',
    note: 'Drop the .mdc rule into .cursor/rules/particlepro.mdc or install the skill via skills.sh.',
    rulesSnippet: `---\ndescription: ParticlePro UI particle effects integration rules & checklist\nglobs: ["**/*.tsx", "**/*.jsx", "**/*.vue", "**/*.svelte", "**/*.html", "**/*.astro"]\nalwaysApply: false\n---\n\n${UNIVERSAL_RULES_BODY}`,
  },
  {
    id: 'codex',
    label: 'OpenAI Codex',
    targetFile: 'AGENTS.md',
    skillPath: '.agents/skills/particlepro/SKILL.md',
    installCmd: 'npx skills add jayasahan/particlepro -a codex',
    note: 'Codex automatically reads repo-root AGENTS.md and .agents/skills/particlepro/SKILL.md.',
    rulesSnippet: UNIVERSAL_RULES_BODY,
  },
  {
    id: 'copilot',
    label: 'GitHub Copilot',
    targetFile: '.github/copilot-instructions.md',
    skillPath: '.github/skills/particlepro/SKILL.md',
    installCmd: 'npx skills add jayasahan/particlepro -a github-copilot',
    note: 'Adds ParticlePro instructions to .github/copilot-instructions.md and .github/skills/particlepro/.',
    rulesSnippet: UNIVERSAL_RULES_BODY,
  },
  {
    id: 'windsurf',
    label: 'Windsurf',
    targetFile: '.windsurf/rules/particlepro.md',
    skillPath: '.windsurf/skills/particlepro/SKILL.md',
    installCmd: 'npx skills add jayasahan/particlepro -a windsurf',
    note: 'Works with Windsurf workspace rules (.windsurf/rules/particlepro.md) and AGENTS.md.',
    rulesSnippet: UNIVERSAL_RULES_BODY,
  },
  {
    id: 'cline',
    label: 'Cline',
    targetFile: '.clinerules/particlepro.md',
    skillPath: '.agents/skills/particlepro/SKILL.md',
    installCmd:
      'mkdir -p .clinerules && cp node_modules/particlepro/skills/particlepro/SKILL.md .clinerules/particlepro.md',
    note: 'Copies the self-contained ParticlePro Skill directly into Cline workspace rules.',
    rulesSnippet: UNIVERSAL_RULES_BODY,
  },
  {
    id: 'roo-code',
    label: 'Roo Code',
    targetFile: '.roo/rules/particlepro.md',
    skillPath: '.roo/skills/particlepro/SKILL.md',
    installCmd:
      'mkdir -p .roo/rules && cp node_modules/particlepro/skills/particlepro/SKILL.md .roo/rules/particlepro.md',
    note: 'Copies the ParticlePro Skill directly into Roo Code workspace rules.',
    rulesSnippet: UNIVERSAL_RULES_BODY,
  },
  {
    id: 'opencode',
    label: 'OpenCode',
    targetFile: 'AGENTS.md · .opencode/skills/particlepro/SKILL.md',
    skillPath: '.opencode/skills/particlepro/SKILL.md',
    installCmd: 'npx skills add jayasahan/particlepro -a opencode',
    note: 'Installs the skill for OpenCode and shares the universal AGENTS.md contract.',
    rulesSnippet: UNIVERSAL_RULES_BODY,
  },
  {
    id: 'zed-aider',
    label: 'Zed / Aider',
    targetFile: 'AGENTS.md · CONVENTIONS.md',
    skillPath: 'node_modules/particlepro/skills/particlepro/SKILL.md',
    installCmd: 'aider --read node_modules/particlepro/skills/particlepro/SKILL.md',
    note: 'Zed natively reads AGENTS.md / .rules; pass --read to Aider or append /AGENTS.md to CONVENTIONS.md.',
    rulesSnippet: UNIVERSAL_RULES_BODY,
  },
];

const ENDPOINTS = [
  {
    path: '/AGENTS.md',
    title: 'Universal Agent Contract & Checklist',
    badge: 'AGENTS.md',
    description:
      'Deterministic 4-Phase Agent Checklist (Pre-Flight, Implementation, Verification, Anti-Footguns) plus monorepo invariants so agents never miss SSR, theme matching, or cleanup.',
  },
  {
    path: '/SKILL.md',
    title: 'AI Coding Agent Skill Playbook',
    badge: 'Agent Skills Spec',
    description:
      'Prescriptive integration playbook for Antigravity, Claude Code, Cursor, Codex, Copilot, Windsurf, Cline, Roo Code & OpenCode covering all 11 Design Languages, 100 patterns, 400 presets, and a11y guardrails.',
  },
  {
    path: '/llms.txt',
    title: 'llms.txt Concise Index',
    badge: 'llmstxt.org',
    description:
      'Compact machine-readable discovery index with package subpaths, measured bundle sizes, Design Languages, 100 patterns, 17 shapes (incl. emoji), 400 presets, and CDN URLs.',
  },
  {
    path: '/llms-full.txt',
    title: 'llms-full.txt Complete Docs',
    badge: 'Full Reference',
    description:
      'Single-fetch API reference, all 13 preset categories (400 presets), all 100 patterns, 17 shapes, 11 Design Languages, 3D/SVG/Morph sampling, and copy-paste recipes for every major stack.',
  },
  {
    path: '/preset.schema.json',
    title: 'JSON Schema (Draft 2020-12)',
    badge: 'Strict Validation',
    description:
      'Strict JSON Schema validating every ParticleOptions, DesignStyle, AttachOptions, and PresetDefinition property so agents never hallucinate invalid keys or ranges.',
  },
] as const;

interface ChecklistRow {
  id: string;
  phase: '01 Pre-Flight' | '02 Implementation' | '03 Verification' | '04 Anti-Footguns';
  text: string;
}

export const AgentReadyView: React.FC<AgentReadyViewProps> = ({ config, onBackToStudio }) => {
  const [selectedAgentId, setSelectedAgentId] = useState<string>('antigravity');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedChecklist, setCopiedChecklist] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [copiedRules, setCopiedRules] = useState(false);
  const [copiedEndpoint, setCopiedEndpoint] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});

  const activeAgent = useMemo(
    () => AGENT_PROFILES.find((a) => a.id === selectedAgentId) ?? AGENT_PROFILES[0]!,
    [selectedAgentId]
  );

  const prompt = useMemo(() => generateExportCode('ai-agent', config), [config]);
  const checklistMd = useMemo(() => generateAgentChecklist(config), [config]);

  const needsWebGL =
    config.renderer === 'webgl' || (config.renderer === 'auto' && config.count >= 1000);
  const is3d = is3dPattern(config.pattern);
  const textActive = isTextPattern(config.pattern);
  const shape3dActive = isShape3DPattern(config.pattern);
  const emojiActive = isEmojiActive(config);

  const checklistRows = useMemo<readonly ChecklistRow[]>(() => {
    return [
      {
        id: 'pre-stack',
        phase: '01 Pre-Flight',
        text: 'Inspect package.json & stack (React/Next, Vue/Nuxt, Svelte, Astro, or zero-build HTML/CMS). Never add a bundler to a static site.',
      },
      {
        id: 'pre-theme',
        phase: '01 Pre-Flight',
        text: `Match host light/dark surface using style "${config.style}" and verify target element has non-zero dimensions.`,
      },
      {
        id: 'impl-presets',
        phase: '02 Implementation',
        text: config.presetId
          ? `Call Particles.registerPresets(presetOptionsMap) once before mounting preset "${config.presetId}" (auto-registered in CDN global).`
          : `Pass custom "${config.pattern}" options directly to Particles.attach() or the matching framework adapter.`,
      },
      {
        id: 'impl-style-prop',
        phase: '02 Implementation',
        text: `Use exact per-surface style prop: style (JS/Vue/Svelte), designStyle (React), design-style (<particle-pro>), data-particles-style (HTML).`,
      },
      {
        id: 'impl-renderer',
        phase: '02 Implementation',
        text: needsWebGL
          ? 'Call registerWebGLRenderer(Particles) from particlepro/webgl before mounting (active WebGL2 / >1000 particles).'
          : 'Keep default Canvas 2D renderer with autoPauseOffscreen: true and adaptiveFps: true.',
      },
      {
        id: 'impl-ssr',
        phase: '02 Implementation',
        text: 'Add "use client" in Next.js App Router, mount client-side only, and call handle.destroy() on unmount.',
      },
      {
        id: 'ver-build',
        phase: '03 Verification',
        text: 'Run typecheck & build with zero particlepro errors and zero SSR hydration warnings.',
      },
      {
        id: 'ver-a11y',
        phase: '03 Verification',
        text: `Confirm aria-hidden="true", pointer-events: none, respectReducedMotion: true, and clickable UI above layer "${config.layer}".`,
      },
      {
        id: 'anti-backdrop',
        phase: '04 Anti-Footguns',
        text:
          config.background === 'transparent'
            ? 'Background is transparent — host CSS gradients/colors shine through cleanly.'
            : `Background is "${config.background}" — switch to "transparent" if attaching over an already-styled UI surface.`,
      },
      {
        id: 'anti-raw-canvas',
        phase: '04 Anti-Footguns',
        text: 'Never hand-roll <canvas> + ResizeObserver wrappers or pass DesignStyle into React/HTML inline style="...".',
      },
    ];
  }, [config.background, config.layer, config.pattern, config.presetId, config.style, needsWebGL]);

  const completedCount = checklistRows.filter((row) => Boolean(checkedIds[row.id])).length;

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopyPrompt = async () => {
    await copyToClipboard(prompt);
    setCopiedPrompt(true);
    window.setTimeout(() => setCopiedPrompt(false), 1800);
  };

  const handleCopyChecklist = async () => {
    await copyToClipboard(checklistMd);
    setCopiedChecklist(true);
    window.setTimeout(() => setCopiedChecklist(false), 1800);
  };

  const handleCopyCmd = async () => {
    await copyToClipboard(activeAgent.installCmd);
    setCopiedCmd(true);
    window.setTimeout(() => setCopiedCmd(false), 1800);
  };

  const handleCopyRules = async () => {
    await copyToClipboard(activeAgent.rulesSnippet);
    setCopiedRules(true);
    window.setTimeout(() => setCopiedRules(false), 1800);
  };

  const handleCopyEndpoint = async (epPath: string) => {
    const origin =
      typeof window !== 'undefined' && window.location.origin.startsWith('http')
        ? window.location.origin
        : 'https://particlepro.vercel.app';
    await copyToClipboard(`${origin}${epPath}`);
    setCopiedEndpoint(epPath);
    window.setTimeout(() => setCopiedEndpoint((cur) => (cur === epPath ? null : cur)), 1800);
  };

  return (
    <div className="content-page">
      <header className="page-hero">
        <span className="kicker mono">04 / AI-AGENT NATIVE ECOSYSTEM · v{PACKAGE_VERSION}</span>
        <h1>Design visually. Paste straight into any coding agent.</h1>
        <p>
          First-class support for <strong>10+ coding agents</strong> with a deterministic{' '}
          <strong>4-Phase Agent Checklist</strong>, open-CORS discovery endpoints, drop-in workspace
          rules, and a live Studio handoff payload synced to your active canvas.
        </p>
      </header>

      {/* 4.1 Interactive Agent Workspace Setup Matrix */}
      <section className="docs-section">
        <h2 className="section-title">
          <span className="section-index mono">4.1</span> Setup for Your Coding Agent
        </h2>
        <p className="section-subtitle">
          Pick your agent below to copy its exact skill install command and drop-in workspace rules
          snippet — or reference <code>node_modules/particlepro/AGENTS.md</code> and{' '}
          <code>node_modules/particlepro/skills/particlepro/SKILL.md</code> after installing.
        </p>

        <div className="agent-switcher-bar" role="tablist" aria-label="Coding agents">
          {AGENT_PROFILES.map((agent) => {
            const active = agent.id === activeAgent.id;
            return (
              <button
                key={agent.id}
                id={`agent-tab-${agent.id}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls="agent-setup-panel"
                className={`cat-pill agent-switcher-pill${active ? ' is-active' : ''}`}
                onClick={() => setSelectedAgentId(agent.id)}
              >
                {agent.label}
              </button>
            );
          })}
        </div>

        <div
          id="agent-setup-panel"
          className="swiss-card agent-setup-card"
          role="tabpanel"
          aria-labelledby={`agent-tab-${activeAgent.id}`}
        >
          <div className="agent-setup-head">
            <div>
              <h3>{activeAgent.label} Workspace Setup</h3>
              <p>{activeAgent.note}</p>
            </div>
            <span className="tag-chip mono">{activeAgent.targetFile}</span>
          </div>

          <div className="agent-setup-block">
            <span className="agent-block-label mono">1. CLI / SKILL INSTALL COMMAND</span>
            <div className="cmd-copy-box">
              <code className="mono">{activeAgent.installCmd}</code>
              <button type="button" className="btn-subtle" onClick={handleCopyCmd}>
                {copiedCmd ? 'Copied!' : 'Copy'}
              </button>
            </div>
          </div>

          <div className="agent-setup-block">
            <div className="agent-block-head">
              <span className="agent-block-label mono">
                2. DROP-IN RULES SNIPPET ({activeAgent.targetFile.split(' · ')[0]})
              </span>
              <button type="button" className="btn-subtle" onClick={handleCopyRules}>
                {copiedRules ? 'Copied Rules!' : 'Copy Rules Snippet'}
              </button>
            </div>
            <pre className="code-block mono" tabIndex={0}>
              <code>{activeAgent.rulesSnippet}</code>
            </pre>
          </div>
        </div>
      </section>

      {/* 4.2 Hosted Machine-Readable Endpoints */}
      <section className="docs-section">
        <h2 className="section-title">
          <span className="section-index mono">4.2</span> Hosted Machine-Readable Endpoints (CORS *)
        </h2>
        <div className="agent-grid agent-grid--five">
          {ENDPOINTS.map((ep) => (
            <article key={ep.path} className="swiss-card agent-endpoint-card">
              <div className="install-card-head">
                <h3 className="mono accent-text">{ep.path}</h3>
                <span className="tag-chip mono">{ep.badge}</span>
              </div>
              <h4>{ep.title}</h4>
              <p>{ep.description}</p>
              <div className="agent-endpoint-actions">
                <button
                  type="button"
                  className="btn-subtle"
                  onClick={() => handleCopyEndpoint(ep.path)}
                >
                  {copiedEndpoint === ep.path ? 'Copied URL!' : 'Copy Full URL'}
                </button>
                <a
                  href={ep.path}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-fluid-glass"
                >
                  Open ↗
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 4.3 Live Studio Handoff Prompt + Context-Aware Readiness Strip */}
      <section className="docs-section">
        <div className="section-head-row">
          <div>
            <h2 className="section-title">
              <span className="section-index mono">4.3</span> Live Studio &ldquo;Copy for AI
              Agent&rdquo; Prompt
            </h2>
            <div className="agent-readiness-strip">
              <span className="tag-chip mono">
                {config.presetId ? `preset: ${config.presetId}` : `pattern: ${config.pattern}`}
              </span>
              <span className="tag-chip mono">style: {config.style}</span>
              <span className="tag-chip mono">layer: {config.layer}</span>
              <span className="tag-chip mono">trigger: {config.trigger}</span>
              <span className="tag-chip mono">
                {needsWebGL ? 'WebGL2 GPU' : 'Canvas 2D'}
              </span>
              {is3d ? <span className="tag-chip mono">3D Camera</span> : null}
              {textActive ? <span className="tag-chip mono">Text Sampler</span> : null}
              {shape3dActive ? <span className="tag-chip mono">SVG / 3D Shape</span> : null}
              {emojiActive ? <span className="tag-chip mono">Custom Emojis</span> : null}
              {config.overflow === 'bleed' ? (
                <span className="tag-chip mono">Overflow: bleed</span>
              ) : null}
            </div>
          </div>
          <div className="row-actions">
            <button type="button" className="btn-fluid-glass" onClick={onBackToStudio}>
              ← Tweak in Studio
            </button>
            <button type="button" className="btn-fluid-glass" onClick={handleCopyChecklist}>
              {copiedChecklist ? 'Checklist Copied!' : 'Copy Checklist Only'}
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

      {/* 4.4 Interactive 4-Phase Agent Checklist */}
      <section className="docs-section">
        <div className="section-head-row">
          <div>
            <h2 className="section-title">
              <span className="section-index mono">4.4</span> Interactive 4-Phase Agent Checklist
            </h2>
            <p className="section-subtitle">
              Track every pre-flight, implementation, verification, and anti-footgun step for your
              current configuration ({completedCount}/{checklistRows.length} checked).
            </p>
          </div>
          <div className="row-actions">
            {completedCount > 0 ? (
              <button
                type="button"
                className="btn-subtle"
                onClick={() => setCheckedIds({})}
              >
                Reset
              </button>
            ) : null}
            <button type="button" className="btn-subtle" onClick={handleCopyChecklist}>
              {copiedChecklist ? 'Copied Markdown!' : 'Copy Markdown Checklist'}
            </button>
          </div>
        </div>

        <div className="swiss-card agent-checklist-card">
          <div className="agent-checklist-grid">
            {checklistRows.map((row) => {
              const checked = Boolean(checkedIds[row.id]);
              return (
                <label
                  key={row.id}
                  className={`agent-check-row${checked ? ' is-checked' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCheck(row.id)}
                  />
                  <div className="agent-check-copy">
                    <span className="agent-check-phase mono">{row.phase}</span>
                    <span>{row.text}</span>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
