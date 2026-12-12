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
  decodeConfigFromHash,
  encodeConfigToHash,
  getInitialStudioConfig,
  studioConfigFromPreset,
  type NavTab,
  type StageContext,
  type StudioConfig,
} from './state';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavTab>('studio');
  const [stageContext, setStageContext] = useState<StageContext>('hero');
  const [exportTarget, setExportTarget] = useState<ExportTarget>('ai-agent');
  const [config, setConfig] = useState<StudioConfig>(() => getInitialStudioConfig());

  const [shareCopied, setShareCopied] = useState(false);
  const [agentCopied, setAgentCopied] = useState(false);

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

  const handleSelectPreset = useCallback((preset: PresetDefinition) => {
    setConfig(studioConfigFromPreset(preset));
  }, []);

  const handleUpdateConfig = useCallback((patch: Partial<StudioConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleReset = useCallback(() => {
    const preset = getPreset(config.presetId ?? DEFAULT_PRESET_ID) ?? getPreset(DEFAULT_PRESET_ID);
    if (preset) {
      setConfig(studioConfigFromPreset(preset));
    }
  }, [config.presetId]);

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
        onQuickCopyAgent={handleQuickCopyAgent}
        agentCopied={agentCopied}
        totalPresets={allPresets.length}
      />

      <main id="main-content" className="app-main">
        {activeTab === 'studio' && (
          <div className="studio-layout">
            <PresetSidebar
              activePresetId={config.presetId}
              onSelectPreset={handleSelectPreset}
            />

            <div className="studio-center">
              <Stage
                config={config}
                context={stageContext}
                onContextChange={setStageContext}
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
        )}

        {activeTab === 'docs' && (
          <DocsView onOpenAgentHub={() => setActiveTab('agent')} />
        )}

        {activeTab === 'benchmark' && <BenchmarkView />}

        {activeTab === 'agent' && (
          <AgentReadyView
            config={config}
            onBackToStudio={() => setActiveTab('studio')}
          />
        )}
      </main>
    </div>
  );
};
