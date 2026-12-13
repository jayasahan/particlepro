import React, { useCallback, useEffect, useState } from 'react';
import type { PresetDefinition } from 'particlepro';
import { allPresets, getPreset } from 'particlepro/presets';
import { generateExportCode, type ExportTarget } from './codegen';
import { AgentReadyView } from './components/AgentReadyView';
import { BenchmarkView } from './components/BenchmarkView';
import { DocsView } from './components/DocsView';
import { copyToClipboard, ExportDrawer } from './components/ExportDrawer';
import { Header } from './components/Header';
import { Inspector } from './components/Inspector';
import { PresetSidebar } from './components/PresetSidebar';
import { Stage } from './components/Stage';
import {
  DEFAULT_PRESET_ID,
  THEME_STORAGE_KEY,
  createDefaultConfig,
  decodeConfigFromHash,
  encodeConfigToHash,
  getInitialStudioConfig,
  getInitialTheme,
  studioConfigFromPreset,
  type DesignLanguageItem,
  type NavTab,
  type StageContext,
  type StudioConfig,
  type ThemeMode,
} from './state';

const LIGHT_PAPER_BACKGROUNDS = new Set([
  '#ffffff',
  '#fff',
  '#f5f5f2',
  '#f5f5f3',
  '#f6f6f4',
  '#f4f6fb',
  '#eef3fb',
]);

export const App: React.FC = () => {
  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());
  const [activeTab, setActiveTab] = useState<NavTab>('studio');
  const [stageContext, setStageContext] = useState<StageContext>('hero');
  const [exportTarget, setExportTarget] = useState<ExportTarget>('ai-agent');
  const [config, setConfig] = useState<StudioConfig>(() =>
    getInitialStudioConfig(getInitialTheme())
  );

  const [shareCopied, setShareCopied] = useState(false);
  const [agentCopied, setAgentCopied] = useState(false);

  // Sync [data-theme] attribute, theme-color meta tag, and localStorage
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.getElementById('theme-color-meta');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#0b0c0f' : '#f5f5f2');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage restrictions
    }
  }, [theme]);

  // Sync URL hash restoration if user navigates browser history / pastes #config=...
  useEffect(() => {
    const onHashChange = () => {
      const decoded = decodeConfigFromHash(window.location.hash);
      if (decoded) {
        setConfig(decoded);
        setActiveTab('studio');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleThemeChange = useCallback((nextTheme: ThemeMode) => {
    setTheme(nextTheme);
    setConfig((prev) => {
      // Seamlessly flip light <-> dark surfaces while preserving tuned fluid-ring parameters
      if (nextTheme === 'dark') {
        if (prev.presetId === 'liquid-glass-bubbles' || prev.presetId === 'liquid-glass-prism') {
          const darkGlass = getPreset('liquid-glass-dark-orbs');
          if (darkGlass) return studioConfigFromPreset(darkGlass);
        }
        if (
          (prev.presetId === 'antigravity-fluid-ring' || prev.pattern === 'fluid-ring') &&
          LIGHT_PAPER_BACKGROUNDS.has(prev.background.toLowerCase())
        ) {
          return { ...prev, background: '#0e1116', lastOpaqueBg: '#0e1116' };
        }
      } else {
        if (prev.presetId === 'liquid-glass-dark-orbs') {
          const lightGlass = getPreset('liquid-glass-bubbles');
          if (lightGlass) return studioConfigFromPreset(lightGlass);
        }
        if (prev.presetId === 'antigravity-fluid-ring-dark') {
          return {
            ...prev,
            presetId: DEFAULT_PRESET_ID,
            background: '#ffffff',
            lastOpaqueBg: '#ffffff',
            blendMode: 'source-over',
            glow: 0,
          };
        }
        if (
          (prev.presetId === 'antigravity-fluid-ring' || prev.pattern === 'fluid-ring') &&
          prev.background.toLowerCase() === '#0e1116'
        ) {
          return { ...prev, background: '#ffffff', lastOpaqueBg: '#ffffff' };
        }
      }
      return prev;
    });
  }, []);

  const handleSelectPreset = useCallback((preset: PresetDefinition) => {
    setConfig(studioConfigFromPreset(preset));
  }, []);

  const handleSelectDesignLanguage = useCallback(
    (item: DesignLanguageItem, styleOnly: boolean) => {
      if (styleOnly) {
        setConfig((prev) => ({ ...prev, style: item.style }));
        return;
      }
      const targetPresetId =
        theme === 'dark' && item.darkPresetId ? item.darkPresetId : item.presetId;
      const preset = getPreset(targetPresetId) ?? getPreset(item.presetId);
      if (preset) {
        setConfig(studioConfigFromPreset(preset));
      } else {
        setConfig((prev) => ({ ...prev, style: item.style }));
      }
    },
    [theme]
  );

  const handleUpdateConfig = useCallback((patch: Partial<StudioConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleReset = useCallback(() => {
    if (!config.presetId || config.presetId === DEFAULT_PRESET_ID) {
      setConfig(createDefaultConfig(theme));
      return;
    }
    const preset = getPreset(config.presetId);
    if (preset) {
      setConfig(studioConfigFromPreset(preset));
    } else {
      setConfig(createDefaultConfig(theme));
    }
  }, [config.presetId, theme]);

  const handleShareUrl = useCallback(async () => {
    const hash = encodeConfigToHash(config);
    const fullUrl = `${window.location.origin}${window.location.pathname}${hash}`;
    window.history.replaceState(null, '', hash);
    await copyToClipboard(fullUrl);
    setShareCopied(true);
    window.setTimeout(() => setShareCopied(false), 1800);
  }, [config]);

  const handleQuickCopyAgent = useCallback(async () => {
    const prompt = generateExportCode('ai-agent', config);
    await copyToClipboard(prompt);
    setAgentCopied(true);
    window.setTimeout(() => setAgentCopied(false), 1800);
  }, [config]);

  return (
    <div className="app-shell">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        theme={theme}
        onThemeChange={handleThemeChange}
        onQuickCopyAgent={handleQuickCopyAgent}
        agentCopied={agentCopied}
        totalPresets={allPresets.length}
      />

      <main id="main-content" className="app-main">
        {activeTab === 'studio' ? (
          <div className="studio-layout">
            <PresetSidebar
              activePresetId={config.presetId}
              onSelectPreset={handleSelectPreset}
            />

            <div className="studio-center">
              <Stage
                config={config}
                theme={theme}
                context={stageContext}
                onContextChange={setStageContext}
                onSelectDesignLanguage={handleSelectDesignLanguage}
                onUpdateConfig={handleUpdateConfig}
                onShareUrl={handleShareUrl}
                shareCopied={shareCopied}
                onJumpDocs={() => setActiveTab('docs')}
              />

              <ExportDrawer
                config={config}
                activeTarget={exportTarget}
                onTargetChange={setExportTarget}
              />
            </div>

            <Inspector
              config={config}
              onChange={handleUpdateConfig}
              onReset={handleReset}
            />
          </div>
        ) : null}

        {activeTab === 'docs' ? (
          <DocsView onOpenAgentHub={() => setActiveTab('agent')} />
        ) : null}

        {activeTab === 'benchmark' ? <BenchmarkView /> : null}

        {activeTab === 'agent' ? (
          <AgentReadyView
            config={config}
            onBackToStudio={() => setActiveTab('studio')}
          />
        ) : null}
      </main>
    </div>
  );
};
