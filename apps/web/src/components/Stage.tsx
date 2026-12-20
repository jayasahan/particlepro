import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Particles,
  type AttachLayer,
  type AttachedParticles,
  type BuiltinShapeTarget,
  type InteractionMode,
  type ParticleMetrics,
} from 'particlepro';
import {
  DESIGN_LANGUAGE_SHOWCASE,
  EMOJI_PACKS,
  isLightBackgroundColor,
  isShape3DPattern,
  isTextPattern,
  parseEmojiInput,
  toParticleOptions,
  type DesignLanguageItem,
  type StageContext,
  type StudioConfig,
  type ThemeMode,
} from '../state';

interface StageProps {
  config: StudioConfig;
  theme: ThemeMode;
  context: StageContext;
  onContextChange: (ctx: StageContext) => void;
  onSelectDesignLanguage: (item: DesignLanguageItem, styleOnly: boolean) => void;
  onUpdateConfig: (patch: Partial<StudioConfig>) => void;
  onShareUrl: () => void;
  shareCopied: boolean;
  onJumpDocs: () => void;
}

const CONTEXT_TABS: readonly { id: StageContext; label: string }[] = [
  { id: 'hero', label: 'Hero Section' },
  { id: 'button-burst', label: 'CTA Button Burst' },
  { id: 'card', label: 'Interactive Card' },
  { id: 'background', label: 'Full Background' },
  { id: 'typography', label: 'Typography Accent' },
  { id: 'cursor-lab', label: 'Cursor & Pointer Lab' },
];

const CURSOR_MODES: readonly InteractionMode[] = [
  'repel',
  'attract',
  'connect',
  'vortex',
  'orbit',
  'bubble',
  'pulse',
  'scatter',
];

const SVG_SILHOUETTE_PILLS: readonly { id: BuiltinShapeTarget; label: string }[] = [
  { id: 'lotus', label: 'Lotus' },
  { id: 'infinity', label: 'Infinity' },
  { id: 'lightning', label: 'Lightning' },
  { id: 'crown', label: 'Crown' },
  { id: 'rocket', label: 'Rocket' },
  { id: 'shield', label: 'Shield' },
];

const SCULPTURE_3D_PILLS: readonly { id: BuiltinShapeTarget; label: string }[] = [
  { id: 'torus-knot', label: 'Torus Knot' },
  { id: 'mobius', label: 'Möbius' },
  { id: 'icosahedron', label: 'Icosahedron' },
  { id: 'pyramid', label: 'Pyramid' },
  { id: 'astrolabe', label: 'Astrolabe' },
  { id: 'hyperboloid', label: 'Hyperboloid' },
  { id: 'fibonacci-shell', label: 'Shell' },
  { id: 'octahedron', label: 'Octahedron' },
];

export const Stage: React.FC<StageProps> = ({
  config,
  theme,
  context,
  onContextChange,
  onSelectDesignLanguage,
  onUpdateConfig,
  onShareUrl,
  shareCopied,
  onJumpDocs,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<Particles | null>(null);

  // Interactive sandbox element refs
  const bleedBtnRef = useRef<HTMLButtonElement | null>(null);
  const hoverBtnRef = useRef<HTMLButtonElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);

  const [paused, setPaused] = useState(false);
  const [styleOnlyMode, setStyleOnlyMode] = useState(false);
  const [cardLayer, setCardLayer] = useState<AttachLayer>('border');
  const [cardTrigger, setCardTrigger] = useState<'hover' | 'always'>('hover');
  const [burstCounter, setBurstCounter] = useState(0);
  const canonicalText = config.text.join(' | ');
  const [textDraft, setTextDraft] = useState(canonicalText);
  const lastCommittedTextRef = useRef(canonicalText);
  const canonicalMorph = config.morphSequence.join(' | ');
  const [morphDraft, setMorphDraft] = useState(canonicalMorph);
  const lastCommittedMorphRef = useRef(canonicalMorph);
  const canonicalEmojis = config.emojis.join(' ');
  const [emojiDraft, setEmojiDraft] = useState(canonicalEmojis);
  const lastCommittedEmojiRef = useRef(canonicalEmojis);
  const [metrics, setMetrics] = useState<ParticleMetrics>({
    fps: 60,
    frameTimeMs: 0,
    particleCount: config.count,
    renderer: 'canvas2d',
    running: true,
    visible: true,
    reducedMotion: false,
  });

  // Mount main stage Particles instance; remount cleanly if renderer backend switches
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const instance = new Particles(canvas, {
      ...toParticleOptions(config),
      autoPauseOffscreen: false,
    });
    engineRef.current = instance;

    const poll = window.setInterval(() => {
      if (!instance.destroyed) {
        setMetrics(instance.getMetrics());
      }
    }, 250);

    return () => {
      window.clearInterval(poll);
      instance.destroy();
      engineRef.current = null;
    };
    // Remount fresh canvas element when switching renderer backend (HTML5 canvas cannot swap 2D/WebGL2 contexts)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.renderer]);

  // Keep live text bar input synchronized when preset or inspector updates config.text
  useEffect(() => {
    if (canonicalText !== lastCommittedTextRef.current) {
      lastCommittedTextRef.current = canonicalText;
      setTextDraft(canonicalText);
    }
  }, [canonicalText]);

  // Keep live morph sequence input synchronized when preset or inspector updates config.morphSequence
  useEffect(() => {
    if (canonicalMorph !== lastCommittedMorphRef.current) {
      lastCommittedMorphRef.current = canonicalMorph;
      setMorphDraft(canonicalMorph);
    }
  }, [canonicalMorph]);

  // Keep live emoji input synchronized when preset or inspector updates config.emojis
  useEffect(() => {
    if (canonicalEmojis !== lastCommittedEmojiRef.current) {
      lastCommittedEmojiRef.current = canonicalEmojis;
      setEmojiDraft(canonicalEmojis);
    }
  }, [canonicalEmojis]);

  // Configure live instance smoothly on option changes
  useEffect(() => {
    const inst = engineRef.current;
    if (!inst || inst.destroyed) return;
    inst.configure({
      ...toParticleOptions(config),
      autoPauseOffscreen: false,
    });
    if (paused) {
      inst.pause();
    } else {
      inst.start();
    }
  }, [config, paused]);

  // Forward stage pointermove, pointerdown (for fluid-ring click pulse waves!), and pointerleave
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const onMove = (e: PointerEvent) => {
      const inst = engineRef.current;
      const canvas = canvasRef.current;
      if (!inst || !canvas || inst.destroyed) return;
      const rect = canvas.getBoundingClientRect();
      inst.setPointer([e.clientX - rect.left, e.clientY - rect.top]);
    };

    const onDown = (e: PointerEvent) => {
      const inst = engineRef.current;
      const canvas = canvasRef.current;
      if (!inst || !canvas || inst.destroyed) return;
      const rect = canvas.getBoundingClientRect();
      inst.setPointer([e.clientX - rect.left, e.clientY - rect.top], true);
    };

    const onLeave = () => {
      const inst = engineRef.current;
      if (!inst || inst.destroyed) return;
      inst.setPointer(null);
    };

    stage.addEventListener('pointermove', onMove, { passive: true });
    stage.addEventListener('pointerdown', onDown, { passive: true });
    stage.addEventListener('pointerleave', onLeave, { passive: true });
    return () => {
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerdown', onDown);
      stage.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  // Attach real CTA button particle sandboxes when `button-burst` tab is active
  useEffect(() => {
    if (context !== 'button-burst') return;
    const handles: AttachedParticles[] = [];

    if (bleedBtnRef.current) {
      handles.push(
        Particles.attach(bleedBtnRef.current, {
          pattern: 'sparkle-pop',
          style: config.style,
          shape: config.shape === 'streak' ? 'spark' : config.shape,
          emojis: config.emojis,
          colors: config.colors,
          count: Math.min(72, Math.max(28, Math.round(config.count * 0.45))),
          speed: Math.max(1.2, config.speed),
          size: Math.max(2.5, Math.min(6, config.size)),
          glow: Math.max(4, config.glow),
          blendMode: config.blendMode,
          background: 'transparent',
          layer: 'overlay',
          trigger: 'click',
          overflow: 'bleed',
          bleedPadding: 64,
          burstDuration: 1100,
          respectReducedMotion: config.respectReducedMotion,
        })
      );
    }

    if (hoverBtnRef.current) {
      handles.push(
        Particles.attach(hoverBtnRef.current, {
          pattern: 'border-orbit',
          style: config.style,
          shape: config.style === 'swiss-brutalist' ? 'square' : 'star',
          colors: config.colors,
          count: 34,
          speed: 1.35,
          size: 2.8,
          glow: 6,
          blendMode: config.blendMode,
          background: 'transparent',
          layer: 'border',
          trigger: 'hover',
          overflow: 'bleed',
          bleedPadding: 42,
          respectReducedMotion: config.respectReducedMotion,
        })
      );
    }

    return () => {
      for (const h of handles) h.destroy();
    };
  }, [
    context,
    config.colors,
    config.style,
    config.shape,
    config.emojis,
    config.count,
    config.speed,
    config.size,
    config.glow,
    config.blendMode,
    config.respectReducedMotion,
  ]);

  // Attach real Interactive Card sandbox when `card` tab is active
  useEffect(() => {
    if (context !== 'card' || !cardRef.current) return;

    const handle = Particles.attach(cardRef.current, {
      ...toParticleOptions(config),
      pattern: cardLayer === 'border' ? 'border-orbit' : config.pattern,
      count: Math.min(180, Math.max(28, config.count)),
      background: 'transparent',
      layer: cardLayer,
      trigger: cardTrigger,
      overflow: cardLayer === 'border' ? 'bleed' : config.overflow,
      bleedPadding: 34,
    });

    return () => {
      handle.destroy();
    };
  }, [context, cardLayer, cardTrigger, config]);

  const handleTogglePause = useCallback(() => {
    setPaused((prev) => {
      const next = !prev;
      const inst = engineRef.current;
      if (inst && !inst.destroyed) {
        if (next) inst.pause();
        else inst.start();
      }
      return next;
    });
  }, []);

  const handleStageBurst = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    Particles.burst(
      { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 },
      {
        pattern: 'sparkle-pop',
        style: config.style,
        shape: config.shape === 'streak' ? 'star' : config.shape,
        emojis: config.emojis,
        colors: config.colors,
        count: 48,
        size: Math.max(3, Math.min(7, config.size + 1)),
        glow: Math.max(4, config.glow),
        blendMode: config.blendMode,
        duration: 1150,
        respectReducedMotion: config.respectReducedMotion,
      }
    );
    setBurstCounter((c) => c + 1);
  }, [
    config.colors,
    config.style,
    config.shape,
    config.emojis,
    config.size,
    config.glow,
    config.blendMode,
    config.respectReducedMotion,
  ]);

  const triggerElementBurst = useCallback(
    (el: HTMLElement, mode: 'current' | 'confetti' | 'hearts') => {
      if (mode === 'confetti') {
        Particles.burst(el, {
          pattern: 'confetti',
          shape: 'confetti',
          count: 54,
          size: 5.5,
          speed: 1.8,
          gravity: 0.45,
          colors: ['#1a73e8', '#ff3b30', '#fbbc04', '#9333ea', '#10b981'],
          duration: 1300,
          respectReducedMotion: config.respectReducedMotion,
        });
      } else if (mode === 'hearts') {
        Particles.burst(el, {
          pattern: 'sparkle-pop',
          shape: 'heart',
          count: 34,
          size: 5.5,
          speed: 1.4,
          glow: 6,
          colors: ['#ff3b30', '#f43f5e', '#fb7185', '#fda4af'],
          duration: 1150,
          respectReducedMotion: config.respectReducedMotion,
        });
      } else {
        Particles.burst(el, {
          pattern: 'burst',
          style: config.style,
          shape: config.shape === 'streak' ? 'spark' : config.shape,
          emojis: config.emojis,
          count: 44,
          size: Math.max(3, Math.min(6.5, config.size + 0.8)),
          speed: 1.7,
          glow: Math.max(4, config.glow),
          blendMode: config.blendMode,
          colors: config.colors,
          duration: 1100,
          respectReducedMotion: config.respectReducedMotion,
        });
      }
      setBurstCounter((c) => c + 1);
    },
    [
      config.colors,
      config.style,
      config.shape,
      config.emojis,
      config.size,
      config.glow,
      config.blendMode,
      config.respectReducedMotion,
    ]
  );

  const handleTextDraftChange = useCallback(
    (raw: string) => {
      setTextDraft(raw);
      const words = raw
        .split('|')
        .map((w) => w.trim())
        .filter((w) => w.length > 0);
      if (words.length > 0) {
        lastCommittedTextRef.current = words.join(' | ');
        onUpdateConfig({ text: words });
      }
    },
    [onUpdateConfig]
  );

  const handleMorphDraftChange = useCallback(
    (raw: string) => {
      setMorphDraft(raw);
      const steps = raw
        .split('|')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
      if (steps.length > 0) {
        lastCommittedMorphRef.current = steps.join(' | ');
        onUpdateConfig({ morphSequence: steps });
      }
    },
    [onUpdateConfig]
  );

  const handleEmojiDraftChange = useCallback(
    (raw: string) => {
      setEmojiDraft(raw);
      const parsed = parseEmojiInput(raw);
      if (parsed.length > 0) {
        lastCommittedEmojiRef.current = parsed.join(' ');
        onUpdateConfig({ emojis: parsed });
      }
    },
    [onUpdateConfig]
  );

  const handleSelectEmojiPack = useCallback(
    (packEmojis: readonly string[]) => {
      const next = [...packEmojis];
      const joined = next.join(' ');
      lastCommittedEmojiRef.current = joined;
      setEmojiDraft(joined);
      onUpdateConfig({ emojis: next });
    },
    [onUpdateConfig]
  );

  const handleLaunchTextFirework = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const activeText = config.text[0] || 'PARTICLEPRO';
    Particles.burstText(
      { x: rect.left + rect.width * 0.5, y: rect.bottom - 36 },
      activeText,
      {
        colors: config.colors,
        style: config.style,
        textFont: config.textFont,
        textWeight: config.textWeight,
        textMode: config.textMode,
        respectReducedMotion: config.respectReducedMotion,
      }
    );
    setBurstCounter((c) => c + 1);
  }, [
    config.text,
    config.colors,
    config.style,
    config.textFont,
    config.textWeight,
    config.textMode,
    config.respectReducedMotion,
  ]);

  const stageIsLight = isLightBackgroundColor(config.background, theme);
  const stageBgStyle: React.CSSProperties =
    config.background === 'transparent'
      ? {
          background:
            theme === 'light'
              ? 'radial-gradient(circle at 18% 18%, rgba(26, 115, 232, 0.08), transparent 46%), radial-gradient(circle at 82% 82%, rgba(255, 59, 48, 0.06), transparent 48%), #ffffff'
              : 'radial-gradient(circle at 20% 18%, rgba(59, 130, 246, 0.14), transparent 46%), radial-gradient(circle at 80% 80%, rgba(255, 69, 58, 0.10), transparent 50%), #0e1116',
        }
      : { backgroundColor: config.background };

  const canvasDimmed = context === 'button-burst' || context === 'card';
  const canvasForeground = context === 'typography' && config.layer === 'foreground';
  const textPatternActive = isTextPattern(config.pattern);
  const shape3DPatternActive = isShape3DPattern(config.pattern);
  const emojiRainActive = config.pattern === 'emoji-rain';
  const showLiveTextBar =
    !shape3DPatternActive && !emojiRainActive && (textPatternActive || context === 'typography');

  return (
    <section className="studio-stage-wrap" aria-label="Interactive preview stage">
      {/* One-Click Design Language Showcase Bar */}
      <div className="design-lang-bar" role="region" aria-label="Design Language Showcase">
        <div className="design-lang-bar-head">
          <span className="design-lang-kicker mono">
            <span className="signal-dot" aria-hidden="true" />
            v1.5.1 DESIGN LANGUAGES &amp; 3D
          </span>
          <label
            className="style-lock-toggle mono"
            title="When enabled, clicking a Design Language changes only style without replacing your current pattern"
          >
            <input
              type="checkbox"
              checked={styleOnlyMode}
              onChange={(e) => setStyleOnlyMode(e.target.checked)}
            />
            <span>Style only</span>
          </label>
        </div>

        <div className="design-lang-strip" role="group" aria-label="Select a design language">
          {DESIGN_LANGUAGE_SHOWCASE.map((item) => {
            const active =
              item.matchByPreset || item.style === 'default'
                ? config.presetId === item.presetId || config.presetId === item.darkPresetId
                : config.style === item.style && !textPatternActive && !shape3DPatternActive;
            return (
              <button
                key={item.presetId}
                type="button"
                aria-pressed={active}
                className={`design-lang-pill${active ? ' is-active' : ''}`}
                onClick={() => onSelectDesignLanguage(item, styleOnlyMode)}
                title={
                  styleOnlyMode
                    ? `Apply style: "${item.style}" onto current pattern`
                    : `Load ${item.label} showcase preset (${item.presetId})`
                }
              >
                <span className="dl-swatch" aria-hidden="true">
                  {item.swatch.slice(0, 3).map((hex, i) => (
                    <span key={i} style={{ backgroundColor: hex }} />
                  ))}
                </span>
                <span className="dl-label">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* UI Context Switcher Bar */}
      <div className="stage-context-bar" role="tablist" aria-label="UI context sandboxes">
        {CONTEXT_TABS.map((tab) => {
          const active = context === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`context-tab${active ? ' is-active' : ''}`}
              onClick={() => {
                onContextChange(tab.id);
                if (tab.id === 'cursor-lab' && config.interactionMode === 'none') {
                  onUpdateConfig({
                    interactionMode: 'repel',
                    interaction: Math.max(160, config.interaction),
                    interactionStrength: Math.max(1.4, config.interactionStrength),
                  });
                }
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Live Canvas Stage */}
      <div
        ref={stageRef}
        className="stage-viewport"
        data-stage-tone={stageIsLight ? 'light' : 'dark'}
        style={stageBgStyle}
      >
        <canvas
          key={config.renderer}
          ref={canvasRef}
          className={`stage-canvas${canvasDimmed ? ' is-dimmed' : ''}${
            canvasForeground ? ' is-foreground' : ''
          }`}
          aria-hidden="true"
        />

        {/* Floating iOS Fluid Glass Telemetry HUD */}
        <div className="telemetry-hud" role="region" aria-label="Live engine telemetry">
          <div className="hud-metrics">
            <div className="hud-stat">
              <span className="hud-label mono">FPS</span>
              <span className={`hud-value mono${metrics.fps >= 50 ? ' is-good' : ' is-warn'}`}>
                {paused ? '0' : Math.round(metrics.fps)}
              </span>
            </div>
            <div className="hud-stat">
              <span className="hud-label mono">FRAME</span>
              <span className="hud-value mono">{metrics.frameTimeMs.toFixed(1)}ms</span>
            </div>
            <div className="hud-stat">
              <span className="hud-label mono">COUNT</span>
              <span className="hud-value mono">{metrics.particleCount.toLocaleString()}</span>
            </div>
            <span className="hud-style-badge mono" title={`Active Design Language: ${config.style}`}>
              {config.style}
            </span>
            <span
              className={`renderer-badge mono${metrics.renderer === 'webgl' ? ' is-webgl' : ''}`}
              title={`Active rendering backend: ${
                metrics.renderer === 'webgl' ? 'WebGL2 Instanced GPU' : 'Canvas 2D'
              }`}
            >
              {metrics.renderer === 'webgl' ? 'WebGL2' : 'Canvas 2D'}
            </span>
          </div>

          <div className="hud-controls">
            <button
              type="button"
              className="hud-btn"
              onClick={handleTogglePause}
              aria-pressed={paused}
              title={paused ? 'Resume animation' : 'Pause animation'}
            >
              {paused ? 'Resume' : 'Pause'}
            </button>
            <button
              type="button"
              className="hud-btn hud-btn--accent"
              onClick={handleStageBurst}
              title="Trigger a one-shot Particles.burst() at the center of the stage"
            >
              Trigger Burst
            </button>
            <button
              type="button"
              className={`hud-btn${shareCopied ? ' is-copied' : ''}`}
              onClick={onShareUrl}
              title="Encode current studio config into a shareable #config= URL"
            >
              {shareCopied ? 'Link Copied!' : 'Share URL'}
            </button>
          </div>
        </div>

        {/* Context 1: Swiss Brutalist × iOS Fluid Hero Section */}
        {context === 'hero' ? (
          textPatternActive ? (
            <div className="stage-text-chip mono">
              <span className="signal-dot" aria-hidden="true" />
              <span>v1.5.1 · PARTICLE TYPOGRAPHY · {config.pattern.toUpperCase()}</span>
            </div>
          ) : shape3DPatternActive ? (
            <div className="stage-text-chip mono">
              <span className="signal-dot" aria-hidden="true" />
              <span>v1.5.1 · 3D &amp; CUSTOM SHAPES · {config.pattern.toUpperCase()}</span>
            </div>
          ) : (
            <div className="stage-overlay stage-overlay--hero">
              <div className="hero-pill mono">
                <span className="signal-dot" aria-hidden="true" />
                <span>v1.5.1 · 11 DESIGN LANGUAGES · 400 PRESETS</span>
              </div>
              <h1 className="hero-title">
                Universal UI particles.
                <br />
                <span className="hero-title-emphasis">Any surface. Any aesthetic.</span>
              </h1>
              <p className="hero-subtitle">
                From liquid-fluid rings and matte pastel orbs to Swiss brutalism, plushy clay, and
                WebGL2 3D — attach in 1 line with zero dependencies.
                {config.pattern === 'fluid-ring' ? (
                  <span className="hero-hint mono"> · Move or click anywhere to pulse the ring</span>
                ) : null}
              </p>
              <div className="hero-actions">
                <button
                  type="button"
                  className="btn-brutal-primary"
                  onClick={(e) => triggerElementBurst(e.currentTarget, 'current')}
                >
                  Click for Live Burst
                </button>
                <button type="button" className="btn-fluid-glass" onClick={onJumpDocs}>
                  Quickstart &amp; Specs
                </button>
              </div>
            </div>
          )
        ) : null}

        {/* Context 2: CTA Button Burst */}
        {context === 'button-burst' ? (
          <div className="stage-overlay stage-overlay--buttons">
            <div className="sandbox-caption">
              <h2>Element-Attached Overflow Bleed &amp; Click Bursts</h2>
              <p>
                Real <code>Particles.attach(&#123; trigger: &apos;click&apos;, overflow: &apos;bleed&apos; &#125;)</code> and{' '}
                <code>Particles.burst()</code> — particles fly cleanly <strong>outside</strong> button borders.
              </p>
            </div>
            <div className="button-lab-row">
              <button
                ref={bleedBtnRef}
                type="button"
                className="lab-cta lab-cta--primary"
                onClick={(e) => triggerElementBurst(e.currentTarget, 'current')}
              >
                <span>Click · Overflow Bleed Burst</span>
                <small>Uses live Studio style, palette &amp; shape</small>
              </button>

              <button
                type="button"
                className="lab-cta lab-cta--confetti"
                onClick={(e) => triggerElementBurst(e.currentTarget, 'confetti')}
              >
                <span>Launch Confetti Celebration</span>
                <small>One-shot Particles.burst()</small>
              </button>

              <button
                ref={hoverBtnRef}
                type="button"
                className="lab-cta lab-cta--orbit"
                onClick={(e) => triggerElementBurst(e.currentTarget, 'hearts')}
              >
                <span>Hover Orbit · Click Hearts</span>
                <small>layer: &apos;border&apos; · trigger: &apos;hover&apos;</small>
              </button>
            </div>
            <div className="sandbox-counter mono">
              Bursts fired this session: <strong>{burstCounter}</strong>
            </div>
          </div>
        ) : null}

        {/* Context 3: Interactive Card */}
        {context === 'card' ? (
          <div className="stage-overlay stage-overlay--card">
            <div className="card-toolbar">
              <div className="card-toolbar-group" role="group" aria-label="Card particle layer">
                <span className="toolbar-label mono">LAYER:</span>
                {(['border', 'foreground', 'background'] as const).map((layer) => (
                  <button
                    key={layer}
                    type="button"
                    aria-pressed={cardLayer === layer}
                    className={`mini-chip${cardLayer === layer ? ' is-active' : ''}`}
                    onClick={() => setCardLayer(layer)}
                  >
                    {layer}
                  </button>
                ))}
              </div>
              <div className="card-toolbar-group" role="group" aria-label="Card trigger mode">
                <span className="toolbar-label mono">TRIGGER:</span>
                {(['hover', 'always'] as const).map((trig) => (
                  <button
                    key={trig}
                    type="button"
                    aria-pressed={cardTrigger === trig}
                    className={`mini-chip${cardTrigger === trig ? ' is-active' : ''}`}
                    onClick={() => setCardTrigger(trig)}
                  >
                    {trig}
                  </button>
                ))}
              </div>
            </div>

            <article ref={cardRef} className="demo-pricing-card">
              <div className="demo-card-content">
                <span className="card-tier-badge mono">
                  {cardTrigger === 'hover' ? 'HOVER CARD TO IGNITE' : 'ALWAYS-ON ATTACHED LAYER'}
                </span>
                <h3>ParticlePro v1.5.1 Engine</h3>
                <div className="card-price">
                  <span className="price-num mono">$0</span>
                  <span className="price-unit">MIT Open Source</span>
                </div>
                <ul className="card-features">
                  <li>11 Design Languages &amp; 400 curated presets</li>
                  <li>Attach to any card, button, modal, or input</li>
                  <li>Automatic ResizeObserver, offscreen pause &amp; reduced-motion</li>
                </ul>
                <button
                  type="button"
                  className="btn-brutal-primary btn-full"
                  onClick={(e) => triggerElementBurst(e.currentTarget, 'current')}
                >
                  Trigger Card Burst
                </button>
              </div>
            </article>
          </div>
        ) : null}

        {/* Context 4: Full Background */}
        {context === 'background' ? (
          <div className="stage-floating-badge">
            <span className="badge-dot" style={{ backgroundColor: config.colors[0] ?? '#1a73e8' }} />
            <span className="mono">{config.presetId ?? config.pattern}</span>
            <span className="badge-sep">/</span>
            <span className="mono">{config.style}</span>
            <span className="badge-sep">/</span>
            <span>{config.shape}</span>
          </div>
        ) : null}

        {/* Context 5: Typography Accent */}
        {context === 'typography' ? (
          textPatternActive || shape3DPatternActive ? (
            <div className="stage-text-chip mono">
              <span className="signal-dot" aria-hidden="true" />
              <span>
                {shape3DPatternActive
                  ? `3D & SHAPES · ${config.pattern.toUpperCase()} · ${config.style.toUpperCase()}`
                  : `PARTICLE TYPOGRAPHY · ${config.style.toUpperCase()} · ${config.textMode.toUpperCase()}`}
              </span>
            </div>
          ) : (
            <div className="stage-overlay stage-overlay--typo">
              <span className="typo-kicker mono">
                STYLE: {config.style.toUpperCase()} · LAYER: {config.layer.toUpperCase()} · BLEND:{' '}
                {config.blendMode.toUpperCase()}
              </span>
              <h2 className="typo-display">
                KINETIC
                <br />
                <span>PRECISION</span>
              </h2>
              <p className="typo-caption">
                Switch <strong>Layer</strong> in the Inspector between <code>background</code> and{' '}
                <code>foreground</code> to verify editorial headline contrast with live particles.
              </p>
            </div>
          )
        ) : null}

        {/* Context 6: Cursor & Pointer Lab */}
        {context === 'cursor-lab' ? (
          <div className="stage-overlay stage-overlay--cursor">
            <div className="cursor-lab-hint">
              Move or click across the canvas — radius{' '}
              <span className="mono">{Math.round(config.interaction)}px</span> · strength{' '}
              <span className="mono">{config.interactionStrength.toFixed(1)}×</span>
            </div>
            <div className="cursor-mode-dock" role="group" aria-label="Pointer interaction modes">
              {CURSOR_MODES.map((mode) => {
                const active = config.interactionMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={active}
                    className={`cursor-mode-btn${active ? ' is-active' : ''}`}
                    onClick={() =>
                      onUpdateConfig({
                        interactionMode: mode,
                        interaction: Math.max(140, config.interaction),
                        interactionStrength: Math.max(1.2, config.interactionStrength),
                      })
                    }
                  >
                    {mode}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
        {/* Contextual Live Text Control Bar (Typography patterns & Typography Accent tab) */}
        {showLiveTextBar ? (
          <div
            className="stage-text-bar"
            role="region"
            aria-label="Live particle typography controls"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="stage-text-input-wrap">
              <span className="stage-text-kicker mono" aria-hidden="true">
                TEXT
              </span>
              <input
                type="text"
                className="stage-text-input mono"
                aria-label="Particle text"
                value={textDraft}
                onChange={(e) => handleTextDraftChange(e.target.value)}
                placeholder="HELLO or HAPPY | NEW YEAR | 2027"
                spellCheck={false}
              />
            </div>

            <div className="stage-text-mode" role="group" aria-label="Text sampling mode">
              <button
                type="button"
                aria-pressed={config.textMode === 'fill'}
                className={`stage-text-mode-btn${config.textMode === 'fill' ? ' is-active' : ''}`}
                onClick={() => onUpdateConfig({ textMode: 'fill' })}
              >
                Fill
              </button>
              <button
                type="button"
                aria-pressed={config.textMode === 'outline'}
                className={`stage-text-mode-btn${config.textMode === 'outline' ? ' is-active' : ''}`}
                onClick={() => onUpdateConfig({ textMode: 'outline' })}
              >
                Outline
              </button>
            </div>

            <button
              type="button"
              className="hud-btn hud-btn--accent stage-text-launch"
              onClick={handleLaunchTextFirework}
              title="Launch a one-shot Particles.burstText() firework with your active text"
            >
              Launch Text Firework
            </button>
          </div>
        ) : null}

        {/* Contextual 3D / SVG / Morph Control Bar (v1.4.0 patterns) */}
        {shape3DPatternActive ? (
          <div
            className="stage-text-bar stage-shape-bar"
            role="region"
            aria-label="Live 3D, SVG, and morph controls"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {config.pattern === 'text-3d' ? (
              <>
                <div className="stage-text-input-wrap">
                  <span className="stage-text-kicker mono" aria-hidden="true">
                    TEXT
                  </span>
                  <input
                    type="text"
                    className="stage-text-input stage-text-input--sm mono"
                    aria-label="3D extruded text"
                    value={textDraft}
                    onChange={(e) => handleTextDraftChange(e.target.value)}
                    placeholder="PRO"
                    spellCheck={false}
                  />
                </div>

                <label className="stage-bar-slider">
                  <span className="stage-text-kicker mono">DEPTH</span>
                  <input
                    type="range"
                    min={0.05}
                    max={1.5}
                    step={0.05}
                    value={config.textDepth}
                    aria-label="3D extrusion depth"
                    onChange={(e) => onUpdateConfig({ textDepth: parseFloat(e.target.value) })}
                  />
                  <span className="stage-bar-val mono">{config.textDepth.toFixed(2)}</span>
                </label>

                <label className="stage-bar-slider">
                  <span className="stage-text-kicker mono">TILT</span>
                  <input
                    type="range"
                    min={-1.2}
                    max={1.2}
                    step={0.05}
                    value={config.tiltX}
                    aria-label="3D pitch tilt"
                    onChange={(e) => onUpdateConfig({ tiltX: parseFloat(e.target.value) })}
                  />
                  <span className="stage-bar-val mono">{config.tiltX.toFixed(2)}</span>
                </label>

                <div className="stage-text-mode" role="group" aria-label="3D text fill mode">
                  <button
                    type="button"
                    aria-pressed={config.textMode === 'fill'}
                    className={`stage-text-mode-btn${config.textMode === 'fill' ? ' is-active' : ''}`}
                    onClick={() => onUpdateConfig({ textMode: 'fill' })}
                  >
                    Fill
                  </button>
                  <button
                    type="button"
                    aria-pressed={config.textMode === 'outline'}
                    className={`stage-text-mode-btn${config.textMode === 'outline' ? ' is-active' : ''}`}
                    onClick={() => onUpdateConfig({ textMode: 'outline' })}
                  >
                    Outline
                  </button>
                </div>
              </>
            ) : null}

            {config.pattern === 'svg-shape' ? (
              <>
                <div className="stage-bar-pills" role="group" aria-label="Built-in SVG silhouettes">
                  {SVG_SILHOUETTE_PILLS.map((pill) => {
                    const active = !config.shapePath.trim() && config.shapeTarget === pill.id;
                    return (
                      <button
                        key={pill.id}
                        type="button"
                        aria-pressed={active}
                        className={`stage-bar-pill${active ? ' is-active' : ''}`}
                        onClick={() => onUpdateConfig({ shapeTarget: pill.id, shapePath: '' })}
                      >
                        {pill.label}
                      </button>
                    );
                  })}
                </div>

                <div className="stage-text-input-wrap">
                  <span className="stage-text-kicker mono" aria-hidden="true">
                    SVG d
                  </span>
                  <input
                    type="text"
                    className="stage-text-input stage-text-input--sm mono"
                    aria-label="Custom SVG path d attribute"
                    value={config.shapePath}
                    onChange={(e) => onUpdateConfig({ shapePath: e.target.value })}
                    placeholder='Paste d="M..."'
                    spellCheck={false}
                  />
                </div>

                <div className="stage-text-mode" role="group" aria-label="SVG sampling mode">
                  <button
                    type="button"
                    aria-pressed={config.shapeMode === 'outline'}
                    className={`stage-text-mode-btn${config.shapeMode === 'outline' ? ' is-active' : ''}`}
                    onClick={() => onUpdateConfig({ shapeMode: 'outline' })}
                  >
                    Outline
                  </button>
                  <button
                    type="button"
                    aria-pressed={config.shapeMode === 'fill'}
                    className={`stage-text-mode-btn${config.shapeMode === 'fill' ? ' is-active' : ''}`}
                    onClick={() => onUpdateConfig({ shapeMode: 'fill' })}
                  >
                    Fill
                  </button>
                </div>
              </>
            ) : null}

            {config.pattern === 'shape-3d' ? (
              <div className="stage-bar-pills" role="group" aria-label="Built-in 3D sculptures">
                {SCULPTURE_3D_PILLS.map((pill) => {
                  const active = config.shapeTarget === pill.id;
                  return (
                    <button
                      key={pill.id}
                      type="button"
                      aria-pressed={active}
                      className={`stage-bar-pill${active ? ' is-active' : ''}`}
                      onClick={() => onUpdateConfig({ shapeTarget: pill.id })}
                    >
                      {pill.label}
                    </button>
                  );
                })}
              </div>
            ) : null}

            {config.pattern === 'shape-morph' ? (
              <>
                <div className="stage-text-input-wrap">
                  <span className="stage-text-kicker mono" aria-hidden="true">
                    MORPH
                  </span>
                  <input
                    type="text"
                    className="stage-text-input mono"
                    aria-label="Morph sequence separated by pipe"
                    value={morphDraft}
                    onChange={(e) => handleMorphDraftChange(e.target.value)}
                    placeholder="icosahedron | torus-knot | text:PRO"
                    spellCheck={false}
                  />
                </div>

                <div className="stage-text-mode" role="group" aria-label="Morph playback mode">
                  <button
                    type="button"
                    aria-pressed={config.morphProgress === null}
                    className={`stage-text-mode-btn${config.morphProgress === null ? ' is-active' : ''}`}
                    onClick={() => onUpdateConfig({ morphProgress: null })}
                  >
                    Auto
                  </button>
                  <button
                    type="button"
                    aria-pressed={config.morphProgress !== null}
                    className={`stage-text-mode-btn${config.morphProgress !== null ? ' is-active' : ''}`}
                    onClick={() => onUpdateConfig({ morphProgress: config.morphProgress ?? 0.5 })}
                  >
                    Scrub
                  </button>
                </div>

                {config.morphProgress !== null ? (
                  <label className="stage-bar-slider stage-bar-slider--wide">
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={config.morphProgress}
                      aria-label="Morph progress scrub"
                      onChange={(e) => onUpdateConfig({ morphProgress: parseFloat(e.target.value) })}
                    />
                    <span className="stage-bar-val mono">
                      {Math.round(config.morphProgress * 100)}%
                    </span>
                  </label>
                ) : null}
              </>
            ) : null}
          </div>
        ) : null}

        {/* Contextual Emoji Rain Frosted Control Bar (v1.4.1 emoji-rain pattern) */}
        {emojiRainActive ? (
          <div
            className="stage-text-bar stage-shape-bar"
            role="region"
            aria-label="Live custom emoji controls"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="stage-text-input-wrap">
              <span className="stage-text-kicker mono" aria-hidden="true">
                EMOJIS
              </span>
              <input
                type="text"
                className="stage-text-input stage-text-input--sm"
                aria-label="Custom emojis for emoji rain"
                value={emojiDraft}
                onChange={(e) => handleEmojiDraftChange(e.target.value)}
                placeholder="🚀 ✨ 🔥 🎉 💜"
                spellCheck={false}
              />
            </div>

            <div className="stage-bar-pills" role="group" aria-label="Quick emoji packs">
              {EMOJI_PACKS.map((pack) => {
                const active = pack.emojis.join(' ') === canonicalEmojis;
                return (
                  <button
                    key={pack.id}
                    type="button"
                    aria-pressed={active}
                    className={`stage-bar-pill${active ? ' is-active' : ''}`}
                    onClick={() => handleSelectEmojiPack(pack.emojis)}
                  >
                    {pack.label}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
};
