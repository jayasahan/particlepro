import React, { useMemo, useRef, useState } from 'react';
import { EXPORT_TABS, generateExportCode, PACKAGE_VERSION, type ExportTarget } from '../codegen';
import type { StudioConfig } from '../state';

interface ExportDrawerProps {
  config: StudioConfig;
  activeTarget: ExportTarget;
  onTargetChange: (target: ExportTarget) => void;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export const ExportDrawer: React.FC<ExportDrawerProps> = ({
  config,
  activeTarget,
  onTargetChange,
}) => {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const preRef = useRef<HTMLPreElement | null>(null);

  const snippet = useMemo(() => generateExportCode(activeTarget, config), [activeTarget, config]);

  const handleCopy = async () => {
    const ok = await copyToClipboard(snippet);
    if (!ok && preRef.current) {
      const sel = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(preRef.current);
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section className={`export-drawer${expanded ? ' is-open' : ''}`} aria-label="Export code">
      <div className="export-header">
        <div className="export-tabs" role="tablist" aria-label="Export code targets">
          {EXPORT_TABS.map((tab) => {
            const active = tab.id === activeTarget;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`export-tab${active ? ' is-active' : ''}${tab.featured ? ' is-featured export-tab--agent' : ''}`}
                onClick={() => {
                  onTargetChange(tab.id);
                  if (!expanded) setExpanded(true);
                }}
              >
                {tab.featured ? <span className="signal-dot" aria-hidden="true" /> : null}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="export-actions">
          <button
            type="button"
            className={`btn-copy${copied ? ' is-copied' : ''}${activeTarget === 'ai-agent' ? ' is-featured' : ''}`}
            onClick={handleCopy}
          >
            {copied
              ? 'Copied!'
              : activeTarget === 'ai-agent'
                ? 'Copy AI Agent Prompt'
                : 'Copy Snippet'}
          </button>
          <button
            type="button"
            className="btn-subtle"
            onClick={() => setExpanded((e) => !e)}
            aria-expanded={expanded}
          >
            {expanded ? 'Collapse' : 'Expand'}
          </button>
        </div>
      </div>

      {expanded ? (
        <div className="export-body">
          {activeTarget === 'ai-agent' ? (
            <div className="agent-banner">
              <strong>AI Agent Handoff:</strong> Paste directly into{' '}
              <span>Antigravity</span>, <span>Claude Code</span>, <span>Cursor</span>,{' '}
              <span>Codex</span>, <span>Copilot</span>, <span>Windsurf</span>, <span>Cline</span>,
              or <span>OpenCode</span> — pinned to <code>particlepro@{PACKAGE_VERSION}</code> with
              exact <code>style: &quot;{config.style}&quot;</code>, 3-Phase Checklist,{' '}
              <code>/AGENTS.md</code>, and <code>/SKILL.md</code>.
            </div>
          ) : null}
          <pre ref={preRef} className="export-code mono" tabIndex={0}>
            <code>{snippet}</code>
          </pre>
        </div>
      ) : null}
    </section>
  );
};
