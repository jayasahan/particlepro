import React from 'react';
import { PACKAGE_VERSION } from '../codegen';
import type { NavTab, ThemeMode } from '../state';

interface HeaderProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  theme: ThemeMode;
  onThemeChange: (next: ThemeMode) => void;
  onQuickCopyAgent: () => void;
  agentCopied: boolean;
  totalPresets: number;
}

const NAV_ITEMS: readonly { id: NavTab; index: string; label: string; badge?: string }[] = [
  { id: 'studio', index: '01', label: 'STUDIO' },
  { id: 'docs', index: '02', label: 'DOCS' },
  { id: 'benchmark', index: '03', label: 'BENCHMARK' },
  { id: 'agent', index: '04', label: 'AGENT KIT', badge: 'SKILL' },
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  theme,
  onThemeChange,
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
              <span className="brand-ring" />
              <span className="brand-dot brand-dot--core" />
              <span className="brand-dot brand-dot--signal" />
            </span>
            <span className="brand-wordmark">
              Particle<span className="brand-accent">Pro</span>
            </span>
          </button>
          <span
            className="version-pill mono"
            title="Published package version, zero dependencies, and preset count"
          >
            v{PACKAGE_VERSION} · 0 DEPS · {totalPresets} PRESETS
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
                <span className="nav-index mono">{item.index} /</span>
                <span className="nav-label mono">{item.label}</span>
                {item.badge ? <span className="nav-badge mono">{item.badge}</span> : null}
              </button>
            );
          })}
        </nav>

        <div className="header-actions">
          <div className="theme-segmented" role="group" aria-label="Color theme">
            <button
              type="button"
              className={`theme-seg-btn${theme === 'light' ? ' is-active' : ''}`}
              aria-pressed={theme === 'light'}
              onClick={() => onThemeChange('light')}
              title="Switch to Swiss Light Paper theme"
            >
              <svg className="theme-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="8" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.5" />
                <path
                  d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </svg>
              <span>Light</span>
            </button>
            <button
              type="button"
              className={`theme-seg-btn${theme === 'dark' ? ' is-active' : ''}`}
              aria-pressed={theme === 'dark'}
              onClick={() => onThemeChange('dark')}
              title="Switch to Obsidian Dark theme"
            >
              <svg className="theme-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M13.2 9.8A5.5 5.5 0 0 1 6.2 2.8a5.6 5.6 0 1 0 7 7Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>
              <span>Dark</span>
            </button>
          </div>

          <a
            href="/llms.txt"
            target="_blank"
            rel="noopener noreferrer"
            className="header-ghost-link mono"
            title="View llmstxt.org index"
          >
            llms.txt
          </a>
          <a
            href="/SKILL.md"
            target="_blank"
            rel="noopener noreferrer"
            className="header-ghost-link mono"
            title="View AI Coding Agent Skill"
          >
            SKILL.md
          </a>
          <button
            type="button"
            className={`btn-agent-cta${agentCopied ? ' is-copied' : ''}`}
            onClick={onQuickCopyAgent}
            title="Copy structured version-pinned prompt + JSON for Antigravity, Cursor, Claude Code, or Codex"
          >
            <span className="signal-dot" aria-hidden="true" />
            <span>{agentCopied ? 'Copied for AI Agent!' : 'Copy for AI Agent'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
