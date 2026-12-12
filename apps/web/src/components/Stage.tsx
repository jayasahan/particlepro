import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Particles,
  type AttachLayer,
  type AttachedParticles,
  type InteractionMode,
  type ParticleMetrics,
} from 'particlepro';
import { toParticleOptions, type StageContext, type StudioConfig } from '../state';

interface StageProps {
  config: StudioConfig;
  context: StageContext;
  onContextChange: (ctx: StageContext) => void;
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

export const Stage: React.FC<StageProps> = ({
  config,
  context,
  onContextChange,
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
  const [cardLayer, setCardLayer] = useState<AttachLayer>('border');
  const [cardTrigger, setCardTrigger] = useState<'hover' | 'always'>('hover');
  const [burstCounter, setBurstCounter] = useState(0);
  const [metrics, setMetrics] = useState<ParticleMetrics>({
    fps: 60,
    frameTimeMs: 0,
    particleCount: config.count,
    renderer: 'canvas2d',
    running: true,
    visible: true,
    reducedMotion: false,
  });

  // Mount main stage Particles instance once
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

  // Forward stage pointer coordinates so overlays never block pointer interactions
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

    const onLeave = () => {
      const inst = engineRef.current;
      if (!inst || inst.destroyed) return;
      inst.setPointer(null);
    };

    stage.addEventListener('pointermove', onMove, { passive: true });
    stage.addEventListener('pointerleave', onLeave, { passive: true });
    return () => {
      stage.removeEventListener('pointermove', onMove);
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
          shape: config.shape === 'streak' ? 'spark' : config.shape,
          colors: config.colors,
          count: Math.min(72, Math.max(28, Math.round(config.count * 0.45))),
          speed: Math.max(1.2, config.speed),
          size: Math.max(2.5, Math.min(6, config.size)),
          glow: Math.max(8, config.glow),
          blendMode: 'lighter',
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
          shape: 'star',
          colors: config.colors,
          count: 34,
          speed: 1.35,
          size: 2.8,
          glow: 10,
          blendMode: 'lighter',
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
  }, [context, config.colors, config.shape, config.count, config.speed, config.size, config.glow, config.respectReducedMotion]);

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
        shape: config.shape === 'streak' ? 'star' : config.shape,
        colors: config.colors,
        count: 48,
        size: Math.max(3, Math.min(7, config.size + 1)),
        glow: Math.max(8, config.glow),
        blendMode: 'lighter',
        duration: 1150,
        respectReducedMotion: config.respectReducedMotion,
      }
    );
    setBurstCounter((c) => c + 1);
  }, [config.colors, config.shape, config.size, config.glow, config.respectReducedMotion]);

  const triggerElementBurst = useCallback(
    (el: HTMLElement, style: 'current' | 'confetti' | 'hearts') => {
      if (style === 'confetti') {
        Particles.burst(el, {
          pattern: 'confetti',
          shape: 'confetti',
          count: 54,
          size: 5.5,
          speed: 1.8,
          gravity: 0.45,
          colors: ['#5ef2d6', '#7c8cff', '#f472b6', '#fbbf24', '#38bdf8'],
          duration: 1300,
          respectReducedMotion: config.respectReducedMotion,
        });
      } else if (style === 'hearts') {
        Particles.burst(el, {
          pattern: 'sparkle-pop',
          shape: 'heart',
          count: 34,
          size: 5.5,
          speed: 1.4,
          glow: 10,
          colors: ['#fb7185', '#f472b6', '#fda4af', '#fde047'],
          duration: 1150,
          respectReducedMotion: config.respectReducedMotion,
        });
      } else {
        Particles.burst(el, {
          pattern: 'burst',
          shape: config.shape === 'streak' ? 'spark' : config.shape,
          count: 44,
          size: Math.max(3, Math.min(6.5, config.size + 0.8)),
          speed: 1.7,
          glow: Math.max(10, config.glow),
          blendMode: 'lighter',
          colors: config.colors,
          duration: 1100,
          respectReducedMotion: config.respectReducedMotion,
        });
      }
      setBurstCounter((c) => c + 1);
    },
    [config.colors, config.shape, config.size, config.glow, config.respectReducedMotion]
  );

  const stageBgStyle: React.CSSProperties =
    config.background === 'transparent'
      ? {
          background:
            'radial-gradient(circle at 22% 18%, rgba(124, 140, 255, 0.16), transparent 46%), radial-gradient(circle at 78% 80%, rgba(94, 242, 214, 0.14), transparent 50%), #060913',
        }
      : { backgroundColor: config.background };

  const canvasDimmed = context === 'button-burst' || context === 'card';
  const canvasForeground = context === 'typography' && config.layer === 'foreground';

  return (
    <section className="studio-stage-wrap" aria-label="Interactive preview stage">
      {/* Context switcher bar */}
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
      <div ref={stageRef} className="stage-viewport" style={stageBgStyle}>
        <canvas
          key={config.renderer}
          ref={canvasRef}
          className={`stage-canvas${canvasDimmed ? ' is-dimmed' : ''}${canvasForeground ? ' is-foreground' : ''}`}
          aria-hidden="true"
        />

        {/* Telemetry HUD Overlay */}
        <div className="telemetry-hud" role="region" aria-label="Live engine telemetry">
          <div className="hud-metrics">
            <div className="hud-stat">
              <span className="hud-label">FPS</span>
              <span className={`hud-value mono${metrics.fps >= 50 ? ' is-good' : ' is-warn'}`}>
                {paused ? '0' : Math.round(metrics.fps)}
              </span>
            </div>
            <div className="hud-stat">
              <span className="hud-label">FRAME</span>
              <span className="hud-value mono">{metrics.frameTimeMs.toFixed(1)}ms</span>
            </div>
            <div className="hud-stat">
              <span className="hud-label">COUNT</span>
              <span className="hud-value mono">{metrics.particleCount.toLocaleString()}</span>
            </div>
            <span
              className={`renderer-badge${metrics.renderer === 'webgl' ? ' is-webgl' : ''}`}
              title={`Active rendering backend: ${metrics.renderer === 'webgl' ? 'WebGL2 Instanced GPU' : 'Canvas 2D'}`}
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

        {/* Context 1: Hero Section */}
        {context === 'hero' && (
          <div className="stage-overlay stage-overlay--hero">
            <div className="hero-pill">
              <span className="hero-pill-dot" aria-hidden="true" />
              <span>Zero dependencies · Canvas 2D + WebGL2 · 168 Presets</span>
            </div>
            <h1 className="hero-title">
              Particle effects for any interface.
              <br />
              <span className="hero-gradient">Any element. Any layer.</span>
            </h1>
            <p className="hero-subtitle">
              Attach GPU-smooth particles to heroes, cards, buttons, inputs, or borders in 1 line of
              HTML, React, Vue, Svelte, or Vanilla JS.
            </p>
            <div className="hero-actions">
              <button
                type="button"
                className="btn-primary-glow"
                onClick={(e) => triggerElementBurst(e.currentTarget, 'current')}
              >
                Click for Live Burst
              </button>
              <button type="button" className="btn-glass" onClick={onJumpDocs}>
                Quickstart &amp; Bundle Sizes
              </button>
            </div>
          </div>
        )}

        {/* Context 2: CTA Button Burst */}
        {context === 'button-burst' && (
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
                <small>Uses live Studio palette &amp; shape</small>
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
        )}

        {/* Context 3: Interactive Card */}
        {context === 'card' && (
          <div className="stage-overlay stage-overlay--card">
            <div className="card-toolbar">
              <div className="card-toolbar-group" role="group" aria-label="Card particle layer">
                <span className="toolbar-label">Layer:</span>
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
                <span className="toolbar-label">Trigger:</span>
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
                <span className="card-tier-badge">
                  {cardTrigger === 'hover' ? 'Hover card to ignite particles' : 'Always-on attached layer'}
                </span>
                <h3>ParticlePro Enterprise UI</h3>
                <div className="card-price">
                  <span className="price-num mono">$0</span>
                  <span className="price-unit">MIT Open Source</span>
                </div>
                <ul className="card-features">
                  <li>Attach to any card, button, modal, or input</li>
                  <li>Automatic ResizeObserver &amp; offscreen pause</li>
                  <li>Respects OS prefers-reduced-motion</li>
                </ul>
                <button
                  type="button"
                  className="btn-primary-glow btn-full"
                  onClick={(e) => triggerElementBurst(e.currentTarget, 'current')}
                >
                  Trigger Card Burst
                </button>
              </div>
            </article>
          </div>
        )}

        {/* Context 4: Full Background */}
        {context === 'background' && (
          <div className="stage-floating-badge">
            <span className="badge-dot" style={{ background: config.colors[0] ?? '#5ef2d6' }} />
            <span className="mono">{config.presetId ?? config.pattern}</span>
            <span className="badge-sep">·</span>
            <span>{config.shape}</span>
            <span className="badge-sep">·</span>
            <span>{config.blendMode}</span>
          </div>
        )}

        {/* Context 5: Typography Accent */}
        {context === 'typography' && (
          <div className="stage-overlay stage-overlay--typo">
            <span className="typo-kicker mono">
              LAYER: {config.layer.toUpperCase()} · BLEND: {config.blendMode.toUpperCase()}
            </span>
            <h2 className="typo-display">
              LUMINOUS
              <br />
              <span>MOTION</span>
            </h2>
            <p className="typo-caption">
              Switch <strong>Layer</strong> in the Inspector between <code>background</code> and{' '}
              <code>foreground</code> to verify headline legibility with live particles.
            </p>
          </div>
        )}

        {/* Context 6: Cursor & Pointer Lab */}
        {context === 'cursor-lab' && (
          <div className="stage-overlay stage-overlay--cursor">
            <div className="cursor-lab-hint">
              Move your pointer across the canvas — radius{' '}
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
        )}
      </div>
    </section>
  );
};
