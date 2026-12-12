import React from 'react';
import {
  blendModes,
  interactions,
  is3dPattern,
  patterns,
  renderers,
  shapes,
  type AttachLayer,
  type AttachTrigger,
  type BlendMode,
  type InteractionMode,
  type OverflowMode,
  type ParticleShape,
  type PatternName,
  type RendererKind,
} from 'particlepro';
import { QUICK_PALETTES, type StudioConfig } from '../state';

interface InspectorProps {
  config: StudioConfig;
  onChange: (patch: Partial<StudioConfig>) => void;
  onReset: () => void;
}

const LAYERS: readonly AttachLayer[] = ['background', 'foreground', 'overlay', 'border'];
const TRIGGERS: readonly AttachTrigger[] = ['always', 'hover', 'click', 'visible', 'focus', 'scroll'];
const OVERFLOWS: readonly OverflowMode[] = ['clip', 'bleed'];

interface SliderRowProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix?: string;
  decimals?: number;
  onChange: (val: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  id,
  label,
  value,
  min,
  max,
  step,
  suffix = '',
  decimals = 2,
  onChange,
}) => {
  const formatted =
    decimals === 0 ? Math.round(value).toString() : Number(value).toFixed(decimals);
  return (
    <div className="slider-row">
      <div className="slider-label-row">
        <label htmlFor={id} className="ctrl-label">
          {label}
        </label>
        <span className="ctrl-val mono">
          {formatted}
          {suffix}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="ctrl-range"
      />
    </div>
  );
};

export const Inspector: React.FC<InspectorProps> = ({ config, onChange, onReset }) => {
  const active3d = is3dPattern(config.pattern);
  const isTransparent = config.background === 'transparent';

  const handleColorEdit = (index: number, hex: string) => {
    const next = [...config.colors];
    next[index] = hex;
    onChange({ colors: next });
  };

  const handleAddColor = () => {
    if (config.colors.length >= 6) return;
    onChange({ colors: [...config.colors, '#5ef2d6'] });
  };

  const handleRemoveColor = (index: number) => {
    if (config.colors.length <= 1) return;
    onChange({ colors: config.colors.filter((_, i) => i !== index) });
  };

  return (
    <aside className="studio-inspector" aria-label="Live parameter inspector">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Inspector</h2>
          <p className="panel-subtitle mono">
            {config.presetId ? `preset: ${config.presetId}` : 'custom config'}
          </p>
        </div>
        <button type="button" className="btn-subtle" onClick={onReset} title="Reset parameters">
          Reset
        </button>
      </div>

      <div className="inspector-scroll">
        {/* Core Engine */}
        <section className="ctrl-section">
          <h3 className="ctrl-heading">Engine &amp; Geometry</h3>

          <div className="ctrl-grid-2">
            <div className="field">
              <label htmlFor="ctrl-pattern" className="ctrl-label">
                Pattern (30)
              </label>
              <select
                id="ctrl-pattern"
                className="ctrl-select"
                value={config.pattern}
                onChange={(e) => onChange({ pattern: e.target.value as PatternName })}
              >
                {patterns.map((p) => (
                  <option key={p} value={p}>
                    {p}
                    {is3dPattern(p) ? ' (3D)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="ctrl-shape" className="ctrl-label">
                Shape (12)
              </label>
              <select
                id="ctrl-shape"
                className="ctrl-select"
                value={config.shape}
                onChange={(e) => onChange({ shape: e.target.value as ParticleShape })}
              >
                {shapes.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="ctrl-grid-2">
            <div className="field">
              <label htmlFor="ctrl-renderer" className="ctrl-label">
                Renderer
              </label>
              <select
                id="ctrl-renderer"
                className="ctrl-select"
                value={config.renderer}
                onChange={(e) => onChange({ renderer: e.target.value as RendererKind })}
              >
                {renderers.map((r) => (
                  <option key={r} value={r}>
                    {r === 'canvas2d' ? 'Canvas 2D' : r === 'webgl' ? 'WebGL2 GPU' : 'Auto'}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="ctrl-blend" className="ctrl-label">
                Blend Mode
              </label>
              <select
                id="ctrl-blend"
                className="ctrl-select"
                value={config.blendMode}
                onChange={(e) => onChange({ blendMode: e.target.value as BlendMode })}
              >
                {blendModes.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Motion & Optics */}
        <section className="ctrl-section">
          <h3 className="ctrl-heading">Motion &amp; Optics</h3>
          <SliderRow
            id="sl-count"
            label="Count"
            value={config.count}
            min={0}
            max={5000}
            step={config.count >= 500 ? 50 : 5}
            decimals={0}
            onChange={(count) => onChange({ count })}
          />
          <SliderRow
            id="sl-speed"
            label="Speed"
            value={config.speed}
            min={0}
            max={6}
            step={0.05}
            suffix="×"
            onChange={(speed) => onChange({ speed })}
          />
          <SliderRow
            id="sl-size"
            label="Size"
            value={config.size}
            min={0.5}
            max={18}
            step={0.2}
            suffix="px"
            decimals={1}
            onChange={(size) => onChange({ size })}
          />
          <SliderRow
            id="sl-opacity"
            label="Opacity"
            value={config.opacity}
            min={0.05}
            max={1}
            step={0.02}
            onChange={(opacity) => onChange({ opacity })}
          />
          <SliderRow
            id="sl-spread"
            label="Spread"
            value={config.spread}
            min={0.2}
            max={3}
            step={0.05}
            onChange={(spread) => onChange({ spread })}
          />
          <SliderRow
            id="sl-glow"
            label="Glow Halo"
            value={config.glow}
            min={0}
            max={24}
            step={0.5}
            suffix="px"
            decimals={1}
            onChange={(glow) => onChange({ glow })}
          />
          <SliderRow
            id="sl-trail"
            label="Motion Trail"
            value={config.trail}
            min={0}
            max={0.92}
            step={0.02}
            onChange={(trail) => onChange({ trail })}
          />
          <SliderRow
            id="sl-gravity"
            label="Gravity"
            value={config.gravity}
            min={-1.5}
            max={1.5}
            step={0.05}
            onChange={(gravity) => onChange({ gravity })}
          />
          <SliderRow
            id="sl-turbulence"
            label="Turbulence"
            value={config.turbulence}
            min={0}
            max={2.5}
            step={0.05}
            onChange={(turbulence) => onChange({ turbulence })}
          />
        </section>

        {/* 3D Camera (highlighted for 3D patterns) */}
        <section className={`ctrl-section${active3d ? ' is-highlighted' : ''}`}>
          <div className="ctrl-heading-row">
            <h3 className="ctrl-heading">3D Perspective</h3>
            {active3d && <span className="pill-3d">3D ACTIVE</span>}
          </div>
          <SliderRow
            id="sl-rotation"
            label="Rotation"
            value={config.rotation}
            min={-4}
            max={4}
            step={0.05}
            suffix=" rad/s"
            onChange={(rotation) => onChange({ rotation })}
          />
          <SliderRow
            id="sl-perspective"
            label="Perspective"
            value={config.perspective}
            min={200}
            max={2500}
            step={20}
            suffix="px"
            decimals={0}
            onChange={(perspective) => onChange({ perspective })}
          />
        </section>

        {/* Pointer Interaction & Constellation Links */}
        <section className="ctrl-section">
          <h3 className="ctrl-heading">Pointer &amp; Links</h3>
          <div className="field">
            <label htmlFor="ctrl-interaction-mode" className="ctrl-label">
              Interaction Mode
            </label>
            <select
              id="ctrl-interaction-mode"
              className="ctrl-select"
              value={config.interactionMode}
              onChange={(e) => onChange({ interactionMode: e.target.value as InteractionMode })}
            >
              {interactions.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <SliderRow
            id="sl-interaction"
            label="Interaction Radius"
            value={config.interaction}
            min={0}
            max={320}
            step={5}
            suffix="px"
            decimals={0}
            onChange={(interaction) => onChange({ interaction })}
          />
          <SliderRow
            id="sl-strength"
            label="Interaction Strength"
            value={config.interactionStrength}
            min={0}
            max={3}
            step={0.1}
            suffix="×"
            decimals={1}
            onChange={(interactionStrength) => onChange({ interactionStrength })}
          />

          <label className="switch-row">
            <span>Constellation Links</span>
            <input
              type="checkbox"
              checked={config.linksEnabled}
              onChange={(e) => onChange({ linksEnabled: e.target.checked })}
            />
          </label>
          {config.linksEnabled && (
            <SliderRow
              id="sl-links-dist"
              label="Link Distance"
              value={config.linksDistance}
              min={40}
              max={240}
              step={5}
              suffix="px"
              decimals={0}
              onChange={(linksDistance) => onChange({ linksDistance })}
            />
          )}
        </section>

        {/* Palette & Background */}
        <section className="ctrl-section">
          <h3 className="ctrl-heading">Palette &amp; Surface</h3>
          <div className="palette-grid" role="group" aria-label="Quick palettes">
            {QUICK_PALETTES.map((pal) => (
              <button
                key={pal.id}
                type="button"
                className="palette-chip"
                title={pal.label}
                onClick={() => onChange({ colors: [...pal.colors] })}
              >
                <span className="palette-strip" aria-hidden="true">
                  {pal.colors.slice(0, 4).map((hex, i) => (
                    <span key={i} style={{ backgroundColor: hex }} />
                  ))}
                </span>
                <span className="palette-name">{pal.label}</span>
              </button>
            ))}
          </div>

          <div className="custom-colors">
            <div className="slider-label-row">
              <span className="ctrl-label">Active Colors ({config.colors.length})</span>
              {config.colors.length < 6 && (
                <button type="button" className="btn-link-sm" onClick={handleAddColor}>
                  + Add color
                </button>
              )}
            </div>
            <div className="color-inputs-row">
              {config.colors.map((hex, idx) => (
                <div key={idx} className="color-pill">
                  <input
                    type="color"
                    value={/^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#5ef2d6'}
                    aria-label={`Particle color ${idx + 1}`}
                    onChange={(e) => handleColorEdit(idx, e.target.value)}
                  />
                  <span className="mono">{hex}</span>
                  {config.colors.length > 1 && (
                    <button
                      type="button"
                      className="color-del"
                      onClick={() => handleRemoveColor(idx)}
                      aria-label={`Remove color ${idx + 1}`}
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-row">
            <label className="switch-row">
              <span>Transparent Background</span>
              <input
                type="checkbox"
                checked={isTransparent}
                onChange={(e) =>
                  onChange({
                    background: e.target.checked ? 'transparent' : config.lastOpaqueBg,
                  })
                }
              />
            </label>
            {!isTransparent && (
              <div className="color-pill color-pill--wide">
                <input
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(config.background) ? config.background : '#060913'}
                  aria-label="Canvas background color"
                  onChange={(e) =>
                    onChange({ background: e.target.value, lastOpaqueBg: e.target.value })
                  }
                />
                <span className="mono">{config.background}</span>
              </div>
            )}
          </div>
        </section>

        {/* Attachment & Determinism */}
        <section className="ctrl-section">
          <h3 className="ctrl-heading">Attachment &amp; A11y</h3>
          <div className="ctrl-grid-3">
            <div className="field">
              <label htmlFor="ctrl-layer" className="ctrl-label">
                Layer
              </label>
              <select
                id="ctrl-layer"
                className="ctrl-select"
                value={config.layer}
                onChange={(e) => onChange({ layer: e.target.value as AttachLayer })}
              >
                {LAYERS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="ctrl-trigger" className="ctrl-label">
                Trigger
              </label>
              <select
                id="ctrl-trigger"
                className="ctrl-select"
                value={config.trigger}
                onChange={(e) => onChange({ trigger: e.target.value as AttachTrigger })}
              >
                {TRIGGERS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="ctrl-overflow" className="ctrl-label">
                Overflow
              </label>
              <select
                id="ctrl-overflow"
                className="ctrl-select"
                value={config.overflow}
                onChange={(e) => onChange({ overflow: e.target.value as OverflowMode })}
              >
                {OVERFLOWS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="seed-row">
            <label htmlFor="ctrl-seed" className="ctrl-label">
              Deterministic Seed
            </label>
            <div className="seed-controls">
              <input
                id="ctrl-seed"
                type="number"
                placeholder="Random"
                value={config.seed === null ? '' : config.seed}
                onChange={(e) => {
                  const val = e.target.value.trim();
                  onChange({ seed: val === '' ? null : parseInt(val, 10) || 0 });
                }}
                className="ctrl-input mono"
              />
              <button
                type="button"
                className="btn-subtle"
                onClick={() => onChange({ seed: Math.floor(Math.random() * 999999) })}
              >
                Randomize
              </button>
              {config.seed !== null && (
                <button
                  type="button"
                  className="btn-subtle"
                  onClick={() => onChange({ seed: null })}
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <label className="switch-row">
            <span>Respect prefers-reduced-motion</span>
            <input
              type="checkbox"
              checked={config.respectReducedMotion}
              onChange={(e) => onChange({ respectReducedMotion: e.target.checked })}
            />
          </label>
        </section>
      </div>
    </aside>
  );
};
