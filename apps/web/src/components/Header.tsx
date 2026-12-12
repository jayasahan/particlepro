import React from 'react';
import type { NavTab } from '../state';

interface HeaderProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onQuickCopyAgent: () => void;
  agentCopied: boolean;
  totalPresets: number;
}

const NAV_ITEMS: readonly { id: NavTab; label: string; badge?: string }[] = [
  { id: 'studio', label: 'Interactive Studio' },
  { id: 'docs', label: 'Quickstart & Docs' },
  { id: 'benchmark', label: 'Live Benchmark' },
  { id: 'agent', label: 'AI Agent Hub', badge: 'SKILL' },
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  onQuickCopyAgent,
  agentCopied,
  totalPresets,
}) => {
  return (
    <header className="site-header">
      <div className="header-inner">
        <div className="brand-group">
          <button
            type="button"
            className="brand-link"
            onClick={() => onTabChange('studio')}
            aria-label="ParticlePro Studio home"
          >
            <span className="brand-mark" aria-hidden="true">
              <span className="brand-dot brand-dot--core" />
              <span className="brand-dot brand-dot--a" />
              <span className="brand-dot brand-dot--b" />
            </span>
            <span className="brand-wordmark">
              Particle<span className="brand-accent">Pro</span>
            </span>
          </button>
          <span className="version-pill" title="Published package version & zero dependencies">
            v1.0.0 · 0 deps · {totalPresets} presets
          </span>
        </div>

        <nav className="main-nav" aria-label="Primary sections" role="tablist">
          {NAV_ITEMS.map((item) => {
            const selected = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                className={`nav-tab${selected ? ' is-active' : ''}`}
                onClick={() => onTabChange(item.id)}
              >
                <span>{item.label}</span>
                {item.badge && <span className="nav-badge">{item.badge}</span>}
              </button>
            );
          })}
        </nav>

        <div className="header-actions">
          <a
            href="/llms.txt"
            target="_blank"
            rel="noopener noreferrer"
            className="header-ghost-link"
            title="View llmstxt.org index"
          >
            llms.txt
          </a>
          <a
            href="/SKILL.md"
            target="_blank"
            rel="noopener noreferrer"
            className="header-ghost-link"
            title="View AI Coding Agent Skill"
          >
            SKILL.md
          </a>
          <button
            type="button"
            className={`btn-agent-cta${agentCopied ? ' is-copied' : ''}`}
            onClick={onQuickCopyAgent}
            title="Copy structured version-pinned prompt + JSON for Cursor, Claude Code, Antigravity, or Codex"
          >
            <span className="spark-dot" aria-hidden="true" />
            {agentCopied ? 'Copied for AI Agent!' : 'Copy for AI Agent'}
          </button>
        </div>
      </div>
    </header>
  );
};
