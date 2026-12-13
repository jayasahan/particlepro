import React, { useEffect, useRef, useState } from 'react';
import {
  blendModes,
  builtinShapeTargets,
  designStyles,
  interactions,
  is3dPattern,
  patterns,
  renderers,
  shapeModes,
  shapes,
  type AttachLayer,
  type AttachTrigger,
  type BlendMode,
  type BuiltinShapeTarget,
  type DesignStyle,
  type InteractionMode,
  type OverflowMode,
  type ParticleShape,
  type PatternName,
  type RendererKind,
  type ShapeMode,
} from 'particlepro';
import {
  DESIGN_STYLE_LABELS,
  EMOJI_PACKS,
  QUICK_PALETTES,
  isEmojiActive,
  isShape3DPattern,
  isTextPattern,
  parseEmojiInput,
  type StudioConfig,
} from '../state';

interface InspectorProps {
  config: StudioConfig;
  onChange: (patch: Partial<StudioConfig>) => void;
  onReset: () => void;
}

const LAYERS: readonly AttachLayer[] = ['background', 'foreground', 'overlay', 'border'];
const TRIGGERS: readonly AttachTrigger[] = ['always', 'hover', 'click', 'visible', 'focus', 'scroll'];
const OVERFLOWS: readonly OverflowMode[] = ['clip', 'bleed'];

const TEXT_FONTS: readonly { label: string; value: string }[] = [
  { label: 'Space Grotesk', value: 'Space Grotesk, Inter, system-ui, sans-serif' },
  { label: 'Inter', value: 'Inter, system-ui, sans-serif' },
  { label: 'JetBrains Mono', value: 'JetBrains Mono, ui-monospace, monospace' },
  { label: 'Georgia Serif', value: 'Georgia, "Times New Roman", serif' },
  { label: 'Noto Serif SC', value: 'Songti SC, Noto Serif SC, Georgia, serif' },
];

const TEXT_WEIGHTS: readonly string[] = ['400', '600', '700', '800', '900'];

const SURFACE_SWATCHES: readonly { label: string; value: string }[] = [
  { label: 'Pure White', value: '#ffffff' },
  { label: 'Swiss Paper', value: '#f5f5f2' },
  { label: 'Gallery Gray', value: '#f3f3f3' },
  { label: 'Obsidian', value: '#0e1116' },
  { label: 'Midnight', value: '#060913' },
];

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
  const activeText = isTextPattern(config.pattern);
  const activeShape3D = isShape3DPattern(config.pattern);
  const activeEmoji = isEmojiActive(config);
  const isTransparent = config.background === 'transparent';

  const canonicalText = config.text.join(' | ');
  const [textDraft, setTextDraft] = useState(canonicalText);
  const lastCommittedTextRef = useRef(canonicalText);

  const canonicalMorph = config.morphSequence.join(' | ');
  const [morphDraft, setMorphDraft] = useState(canonicalMorph);
  const lastCommittedMorphRef = useRef(canonicalMorph);

  const canonicalEmojis = config.emojis.join(' ');
  const [emojiDraft, setEmojiDraft] = useState(canonicalEmojis);
  const lastCommittedEmojiRef = useRef(canonicalEmojis);

  useEffect(() => {
    if (canonicalText !== lastCommittedTextRef.current) {
      lastCommittedTextRef.current = canonicalText;
      setTextDraft(canonicalText);
    }
  }, [canonicalText]);

  useEffect(() => {
    if (canonicalMorph !== lastCommittedMorphRef.current) {
      lastCommittedMorphRef.current = canonicalMorph;
      setMorphDraft(canonicalMorph);
    }
  }, [canonicalMorph]);

  useEffect(() => {
    if (canonicalEmojis !== lastCommittedEmojiRef.current) {
      lastCommittedEmojiRef.current = canonicalEmojis;
      setEmojiDraft(canonicalEmojis);
    }
  }, [canonicalEmojis]);

  const handleTextChange = (raw: string) => {
    setTextDraft(raw);
    const words = raw
      .split('|')
      .map((w) => w.trim())
      .filter((w) => w.length > 0);
    if (words.length > 0) {
      lastCommittedTextRef.current = words.join(' | ');
      onChange({ text: words });
    }
  };

  const handleMorphChange = (raw: string) => {
    setMorphDraft(raw);
    const steps = raw
      .split('|')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (steps.length > 0) {
      lastCommittedMorphRef.current = steps.join(' | ');
      onChange({ morphSequence: steps });
    }
  };

  const handleEmojiChange = (raw: string) => {
    setEmojiDraft(raw);
    const parsed = parseEmojiInput(raw);
    if (parsed.length > 0) {
      lastCommittedEmojiRef.current = parsed.join(' ');
      onChange({ emojis: parsed });
    }
  };

  const handleSelectEmojiPack = (packEmojis: readonly string[]) => {
    const next = [...packEmojis];
    const joined = next.join(' ');
    lastCommittedEmojiRef.current = joined;
    setEmojiDraft(joined);
    onChange({ emojis: next });
  };

  const hasPresetFontOption = TEXT_FONTS.some((f) => f.value === config.textFont);
  const hasPresetWeightOption = TEXT_WEIGHTS.includes(String(config.textWeight));

  const handleColorEdit = (index: number, hex: string) => {
    const next = [...config.colors];
    next[index] = hex;
    onChange({ colors: next });
  };

  const handleAddColor = () => {
    if (config.colors.length >= 8) return;
    onChange({ colors: [...config.colors, '#1a73e8'] });
  };

  const handleRemoveColor = (index: number) => {
    if (config.colors.length <= 1) return;
    onChange({ colors: config.colors.filter((_, i) => i !== index) });
  };

  return (
    <aside className="studio-inspector" aria-label="Live parameter inspector">
      <div className="panel-header">
        <div className="panel-header-copy">
          <span className="panel-kicker mono">03 / PARAMETERS</span>
          <h2 className="panel-title">Inspector</h2>
          <p className="panel-subtitle mono">
            {config.presetId ? config.presetId : 'custom config'}
          </p>
        </div>
        <button type="button" className="btn-subtle" onClick={onReset} title="Reset parameters">
          Reset
        </button>
      </div>

      <div className="inspector-scroll">
        {/* Core Engine & Design Language */}
        <section className="ctrl-section">
          <h3 className="ctrl-heading">Engine &amp; Design Language</h3>

          <div className="field field--featured">
            <label htmlFor="ctrl-style" className="ctrl-label">
              Design Language ({designStyles.length})
            </label>
            <select
              id="ctrl-style"
              className="ctrl-select ctrl-select--featured"
              value={config.style}
              onChange={(e) => onChange({ style: e.target.value as DesignStyle })}
            >
              {designStyles.map((s) => (
                <option key={s} value={s}>
                  {DESIGN_STYLE_LABELS[s] ?? s}
                </option>
              ))}
            </select>
          </div>

          <div className="ctrl-grid-2">
            <div className="field">
              <label htmlFor="ctrl-pattern" className="ctrl-label">
                Pattern ({patterns.length})
              </label>
              <select
                id="ctrl-pattern"
                className="ctrl-select"
                value={config.pattern}
                onChange={(e) => onChange({ pattern: e.target.value as PatternName })}
              >
                {patterns.map((p) => {
                  const tag =
                    p === 'text-3d'
                      ? ' (3D Text)'
                      : p === 'svg-shape'
                        ? ' (SVG)'
                        : p === 'shape-3d'
                          ? ' (3D Shape)'
                          : p === 'shape-morph'
                            ? ' (Morph)'
                            : p === 'wave-3d' || p === 'particle-field-3d' || is3dPattern(p)
                              ? ' (3D)'
                              : isTextPattern(p)
                                ? ' (Text)'
                                : '';
                  return (
                    <option key={p} value={p}>
                      {p}
                      {tag}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="field">
              <label htmlFor="ctrl-shape" className="ctrl-label">
                Shape ({shapes.length})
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

        {/* Custom Emoji (visible when shape is 'emoji' or pattern is 'emoji-rain') */}
        {activeEmoji ? (
          <section className="ctrl-section is-highlighted" aria-label="Custom emoji settings">
            <div className="ctrl-heading-row">
              <h3 className="ctrl-heading">Custom Emoji</h3>
              <span className="pill-text mono">EMOJI ACTIVE</span>
            </div>

            <div className="field">
              <label htmlFor="ctrl-emojis" className="ctrl-label">
                Emojis (spaces, commas, or paste directly)
              </label>
              <input
                id="ctrl-emojis"
                type="text"
                value={emojiDraft}
                onChange={(e) => handleEmojiChange(e.target.value)}
                placeholder="🚀 ✨ 🔥 🎉 💜"
                className="ctrl-input"
                spellCheck={false}
              />
            </div>

            <div className="field">
              <span className="ctrl-label">Quick Emoji Packs</span>
              <div className="emoji-pack-grid" role="group" aria-label="Quick emoji packs">
                {EMOJI_PACKS.map((pack) => {
                  const isActive = pack.emojis.join(' ') === canonicalEmojis;
                  return (
                    <button
                      key={pack.id}
                      type="button"
                      aria-pressed={isActive}
                      className={`emoji-pack-btn${isActive ? ' is-active' : ''}`}
                      onClick={() => handleSelectEmojiPack(pack.emojis)}
                    >
                      {pack.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        ) : null}

        {/* 3D & Custom Shapes (visible when text-3d, svg-shape, shape-3d, or shape-morph is active) */}
        {activeShape3D ? (
          <section className="ctrl-section is-highlighted" aria-label="3D and custom shape settings">
            <div className="ctrl-heading-row">
              <h3 className="ctrl-heading">3D &amp; Custom Shapes</h3>
              <span className="pill-3d mono">v1.4 ACTIVE</span>
            </div>

            <div className="field">
              <label htmlFor="ctrl-shape-target" className="ctrl-label">
                Shape Target ({builtinShapeTargets.length})
              </label>
              <select
                id="ctrl-shape-target"
                className="ctrl-select"
                value={config.shapeTarget}
                onChange={(e) =>
                  onChange({
                    shapeTarget: e.target.value as BuiltinShapeTarget,
                    ...(config.pattern === 'svg-shape' ? { shapePath: '' } : {}),
                  })
                }
              >
                {builtinShapeTargets.map((target) => (
                  <option key={target} value={target}>
                    {target}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="ctrl-shape-path" className="ctrl-label">
                SVG Path (<code>d=&quot;...&quot;</code>)
              </label>
              <input
                id="ctrl-shape-path"
                type="text"
                value={config.shapePath}
                onChange={(e) => onChange({ shapePath: e.target.value })}
                placeholder="M 50 10 L 90 90 L 10 90 Z"
                className="ctrl-input mono"
                spellCheck={false}
              />
            </div>

            <div className="field">
              <span className="ctrl-label">Shape Mode</span>
              <div className="inspector-segmented" role="group" aria-label="Shape sampling mode">
                {shapeModes.map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={config.shapeMode === mode}
                    className={`inspector-seg-btn${config.shapeMode === mode ? ' is-active' : ''}`}
                    onClick={() => onChange({ shapeMode: mode as ShapeMode })}
                  >
                    {mode === 'outline' ? 'Outline' : 'Fill'}
                  </button>
                ))}
              </div>
            </div>

            <SliderRow
              id="sl-text-depth"
              label="3D Extrusion Depth"
              value={config.textDepth}
              min={0.05}
              max={1.5}
              step={0.05}
              decimals={2}
              onChange={(textDepth) => onChange({ textDepth })}
            />

            <SliderRow
              id="sl-tilt-x"
              label="Camera Pitch Tilt"
              value={config.tiltX}
              min={-1.5}
              max={1.5}
              step={0.05}
              suffix=" rad"
              decimals={2}
              onChange={(tiltX) => onChange({ tiltX })}
            />

            <div className="field">
              <label htmlFor="ctrl-morph-seq" className="ctrl-label">
                Morph Sequence (use <code>|</code> between targets)
              </label>
              <input
                id="ctrl-morph-seq"
                type="text"
                value={morphDraft}
                onChange={(e) => handleMorphChange(e.target.value)}
                placeholder="icosahedron | torus-knot | text:PRO"
                className="ctrl-input mono"
                spellCheck={false}
              />
            </div>

            <div className="field">
              <span className="ctrl-label">Morph Scrub</span>
              <div className="inspector-segmented" role="group" aria-label="Morph scrub mode">
                <button
                  type="button"
                  aria-pressed={config.morphProgress === null}
                  className={`inspector-seg-btn${config.morphProgress === null ? ' is-active' : ''}`}
                  onClick={() => onChange({ morphProgress: null })}
                >
                  Auto Cycle
                </button>
                <button
                  type="button"
                  aria-pressed={config.morphProgress !== null}
                  className={`inspector-seg-btn${config.morphProgress !== null ? ' is-active' : ''}`}
                  onClick={() => onChange({ morphProgress: config.morphProgress ?? 0.5 })}
                >
                  Manual Scrub
                </button>
              </div>
            </div>

            {config.morphProgress !== null ? (
              <SliderRow
                id="sl-morph-progress"
                label="Morph Progress"
                value={Math.round(config.morphProgress * 100)}
                min={0}
                max={100}
                step={1}
                suffix="%"
                decimals={0}
                onChange={(pct) => onChange({ morphProgress: Number((pct / 100).toFixed(2)) })}
              />
            ) : null}
          </section>
        ) : null}

        {/* Typography (always visible when a text pattern or text-3d is active) */}
        {activeText || config.pattern === 'text-3d' ? (
          <section className="ctrl-section is-highlighted" aria-label="Particle typography settings">
            <div className="ctrl-heading-row">
              <h3 className="ctrl-heading">Typography</h3>
              <span className="pill-text mono">TEXT ACTIVE</span>
            </div>

            <div className="field">
              <label htmlFor="ctrl-text" className="ctrl-label">
                Text (use <code>|</code> to cycle words)
              </label>
              <input
                id="ctrl-text"
                type="text"
                value={textDraft}
                onChange={(e) => handleTextChange(e.target.value)}
                placeholder="PARTICLEPRO or WORD1 | WORD2"
                className="ctrl-input mono"
                spellCheck={false}
              />
            </div>

            <div className="ctrl-grid-2">
              <div className="field">
                <label htmlFor="ctrl-text-font" className="ctrl-label">
                  Font Family
                </label>
                <select
                  id="ctrl-text-font"
                  className="ctrl-select"
                  value={config.textFont}
                  onChange={(e) => onChange({ textFont: e.target.value })}
                >
                  {!hasPresetFontOption ? (
                    <option value={config.textFont}>
                      {config.textFont.split(',')[0]?.replace(/["']/g, '') || config.textFont}
                    </option>
                  ) : null}
                  {TEXT_FONTS.map((f) => (
                    <option key={f.label} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="ctrl-text-weight" className="ctrl-label">
                  Weight
                </label>
                <select
                  id="ctrl-text-weight"
                  className="ctrl-select"
                  value={String(config.textWeight)}
                  onChange={(e) => onChange({ textWeight: e.target.value })}
                >
                  {!hasPresetWeightOption ? (
                    <option value={String(config.textWeight)}>{String(config.textWeight)}</option>
                  ) : null}
                  {TEXT_WEIGHTS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field">
              <span className="ctrl-label">Mode</span>
              <div className="inspector-segmented" role="group" aria-label="Typography fill mode">
                <button
                  type="button"
                  aria-pressed={config.textMode === 'fill'}
                  className={`inspector-seg-btn${config.textMode === 'fill' ? ' is-active' : ''}`}
                  onClick={() => onChange({ textMode: 'fill' })}
                >
                  Fill
                </button>
                <button
                  type="button"
                  aria-pressed={config.textMode === 'outline'}
                  className={`inspector-seg-btn${config.textMode === 'outline' ? ' is-active' : ''}`}
                  onClick={() => onChange({ textMode: 'outline' })}
                >
                  Outline
                </button>
              </div>
            </div>

            <SliderRow
              id="sl-text-spring"
              label="Spring Stiffness"
              value={config.textSpring}
              min={0.02}
              max={0.5}
              step={0.01}
              decimals={2}
              onChange={(textSpring) => onChange({ textSpring })}
            />
            <SliderRow
              id="sl-text-interval"
              label="Cycle Interval"
              value={config.textInterval}
              min={1}
              max={12}
              step={0.2}
              suffix="s"
              decimals={1}
              onChange={(textInterval) => onChange({ textInterval })}
            />
          </section>
        ) : null}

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
            max={36}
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
            {active3d ? <span className="pill-3d mono">3D ACTIVE</span> : null}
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
          {config.linksEnabled ? (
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
          ) : null}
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
              {config.colors.length < 8 ? (
                <button type="button" className="btn-link-sm" onClick={handleAddColor}>
                  + Add color
                </button>
              ) : null}
            </div>
            <div className="color-inputs-row">
              {config.colors.map((hex, idx) => (
                <div key={idx} className="color-pill">
                  <input
                    type="color"
                    value={/^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#1a73e8'}
                    aria-label={`Particle color ${idx + 1}`}
                    onChange={(e) => handleColorEdit(idx, e.target.value)}
                  />
                  <span className="mono">{hex}</span>
                  {config.colors.length > 1 ? (
                    <button
                      type="button"
                      className="color-del"
                      onClick={() => handleRemoveColor(idx)}
                      aria-label={`Remove color ${idx + 1}`}
                    >
                      ×
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-row">
            <div className="surface-quick-row" role="group" aria-label="Quick canvas surfaces">
              <span className="ctrl-label">Canvas</span>
              <div className="surface-dots">
                {SURFACE_SWATCHES.map((sw) => (
                  <button
                    key={sw.value}
                    type="button"
                    className={`surface-dot${
                      config.background.toLowerCase() === sw.value ? ' is-active' : ''
                    }`}
                    style={{ backgroundColor: sw.value }}
                    title={`${sw.label} (${sw.value})`}
                    aria-label={`Set canvas background to ${sw.label}`}
                    onClick={() => onChange({ background: sw.value, lastOpaqueBg: sw.value })}
                  />
                ))}
              </div>
            </div>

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
            {!isTransparent ? (
              <div className="color-pill color-pill--wide">
                <input
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(config.background) ? config.background : '#ffffff'}
                  aria-label="Canvas background color"
                  onChange={(e) =>
                    onChange({ background: e.target.value, lastOpaqueBg: e.target.value })
                  }
                />
                <span className="mono">{config.background}</span>
              </div>
            ) : null}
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
              {config.seed !== null ? (
                <button
                  type="button"
                  className="btn-subtle"
                  onClick={() => onChange({ seed: null })}
                >
                  Clear
                </button>
              ) : null}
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
