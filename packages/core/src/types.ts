export type PatternName =
  // 2D Ambient & Weather
  | 'snow'
  | 'rain'
  | 'fireflies'
  | 'confetti'
  | 'dust'
  | 'bubbles'
  | 'petals'
  | 'embers'
  | 'aurora'
  | 'fog'
  | 'pastel-orbs'
  // 2D Dynamic & Geometric
  | 'wave'
  | 'vortex'
  | 'fountain'
  | 'constellation'
  | 'flowfield'
  | 'matrix'
  | 'matrix-rain'
  | 'ripples'
  | 'border-orbit'
  | 'fluid-ring'
  // Chinese Donghua & Xianxia
  | 'flying-swords'
  | 'spirit-arrows'
  | 'bagua-array'
  | 'hanzi-stream'
  // Perspective 3D
  | 'stars'
  | 'galaxy'
  | 'sphere'
  | 'helix'
  | 'tunnel'
  | 'torus'
  | 'cube'
  | 'dna'
  // Event & Burst Kernels
  | 'burst'
  | 'fireworks'
  | 'sparkle-pop'
  | 'shockwave'
  // Particle Typography & Text Fireworks
  | 'text'
  | 'text-fireworks'
  | 'text-morph'
  | 'text-wave'
  // 2D/3D Custom Shapes, SVG Paths & 3D Extruded Letters (v1.4.0)
  | 'text-3d'
  | 'svg-shape'
  | 'shape-3d'
  | 'shape-morph'
  // Signature Creative & Interactive Patterns (v1.4.1)
  | 'agent-swarm'
  | 'jellyfish'
  | 'window-rain'
  | 'breathing-canvas'
  | 'wave-3d'
  | 'particle-field-3d'
  | 'emoji-rain'
  | 'snake-game'
  | 'ink-brush'
  | 'spray-paint'
  // Donghua Xianxia Expansion (pre-v1.5.0)
  | 'ink-scroll-wash'
  | 'gold-devouring-bugs'
  | 'yin-yang-spiral'
  | 'sakura-yin-yang'
  | 'summoning-formation'
  | 'seal-script-wall'
  | 'sword-rain'
  | 'lightning-network'
  | 'spirit-sword-orbit'
  | 'lotus-flame-array'
  | 'moonlit-bubbles'
  // Multi-Category Creative Expansion (pre-v1.5.0)
  | 'ascii-plasma'
  | 'silk-ribbons'
  | 'black-hole'
  | 'storm-lightning'
  | 'petal-shatter'
  | 'lissajous-orbit'
  | 'metaball-drift'
  | 'sky-lanterns'
  | 'bento-border-glow'
  | 'kinetic-halftone-wave'
  | 'strange-attractor'
  | 'type-orbital-ring'
  // Cinematic Dust & Realistic Sparks (pre-v1.5.0)
  | 'stardust-veil'
  | 'bokeh-dust'
  | 'warp-sparks'
  | 'hand-sparkler'
  | 'spark-cascade'
  // Abstract Generative & Shader-Inspired Patterns (pre-v1.5.0)
  | 'wave-mesh-ribbon'
  | 'voxel-heightfield'
  | 'nebula-wave-dunes'
  | 'harmonic-line-wave'
  | 'flow-halftone-field'
  | 'emerald-bokeh-wave'
  | 'radial-dot-tunnel'
  | 'string-art-vortex'
  // Sculptural, Hologram, Plasma & Quantum Atomic Patterns (pre-v1.5.0)
  | 'audio-halo-ring'
  | 'noise-sphere'
  | 'holo-bust'
  | 'stardust-release'
  | 'data-grid-plane'
  | 'contour-lines'
  | 'plasma-orb-shell'
  | 'atomic-orbital'
  // Milestone 100th Pattern (v1.5.0)
  | 'magnetic-dipole'
  | (string & {});

export type ParticleShape =
  | 'circle'
  | 'glow'
  | 'ring'
  | 'star'
  | 'diamond'
  | 'square'
  | 'triangle'
  | 'hex'
  | 'streak'
  | 'confetti'
  | 'spark'
  | 'heart'
  | 'sword'
  | 'arrow'
  | 'hanzi'
  | 'symbol'
  | 'emoji';

export type InteractionMode =
  | 'none'
  | 'repel'
  | 'attract'
  | 'connect'
  | 'vortex'
  | 'orbit'
  | 'bubble'
  | 'pulse'
  | 'scatter';

export type BlendMode = 'source-over' | 'lighter' | 'screen' | 'multiply';
export type DesignStyle =
  | 'default'
  | 'modern-fluid'
  | 'swiss-brutalist'
  | 'editorial-pastel'
  | 'duotone'
  | 'liquid-glass'
  | 'plushy'
  | 'pencil-sketch'
  | 'ink-blueprint'
  | 'halftone'
  | 'ink-wash';
export type RendererKind = 'canvas2d' | 'webgl' | 'auto';
export type TextMode = 'fill' | 'outline';
export type ShapeMode = 'fill' | 'outline';
export type BuiltinShapeTarget =
  | 'infinity'
  | 'lotus'
  | 'lightning'
  | 'crown'
  | 'shield'
  | 'rocket'
  | 'heart-vector'
  | 'star-burst'
  | 'torus-knot'
  | 'mobius'
  | 'icosahedron'
  | 'octahedron'
  | 'pyramid'
  | 'astrolabe'
  | 'hyperboloid'
  | 'fibonacci-shell';
export type AttachLayer = 'background' | 'foreground' | 'overlay' | 'border';
export type AttachTrigger = 'always' | 'hover' | 'click' | 'focus' | 'visible' | 'scroll';
export type OverflowMode = 'clip' | 'bleed';

export interface LinksOptions {
  enabled: boolean;
  distance: number;
  opacity: number;
  width: number;
}

export interface ParticleSeedPoint {
  a: number;
  b: number;
  c: number;
  d: number;
  sizeFactor: number;
  colorIndex: number;
  phase: number;
}

export interface ProjectedParticle {
  x: number;
  y: number;
  z: number;
  radius: number;
  alpha: number;
  color: string;
  rotation: number;
  index: number;
  /** Optional glyph/character override for hanzi & matrix symbol streams. */
  glyph?: string;
}

export interface ParticleOptions {
  /** Named preset from registered presets (merged under explicit overrides). */
  preset?: string;
  /** Motion kernel name (100 built-in or custom registered). */
  pattern?: PatternName;
  /** Visual design language / artistic rendering method. */
  style?: DesignStyle;
  /** Visual particle shape. */
  shape?: ParticleShape;
  /** Particle count (0..50000). */
  count?: number;
  /** Animation speed multiplier (0..20). */
  speed?: number;
  /** Base particle radius in CSS pixels (0.1..100). */
  size?: number;
  /** Random size variation factor (0..1). */
  sizeVariation?: number;
  /** Base opacity (0..1). */
  opacity?: number;
  /** Nonempty array of CSS colors or CSS custom properties like var(--accent). */
  colors?: readonly string[];
  /** Canvas background CSS color or 'transparent'. */
  background?: string;
  /** Canvas composite/blend mode. */
  blendMode?: BlendMode;
  /** Glow halo intensity in CSS pixels (0..30). */
  glow?: number;
  /** Frame motion trail persistence (0..0.95). */
  trail?: number;
  /** Inter-particle constellation links (boolean or detailed config). */
  links?: boolean | Partial<LinksOptions>;
  /** Vertical gravity offset (-2..2). */
  gravity?: number;
  /** Organic curl/wave turbulence (0..3). */
  turbulence?: number;
  /** Pattern spatial extent (0.1..5). */
  spread?: number;
  /** 3D Y-axis rotation speed in radians/sec (-10..10). */
  rotation?: number;
  /** Perspective camera distance (100..5000). */
  perspective?: number;
  /** Pointer interaction radius in CSS pixels (0..500). */
  interaction?: number;
  /** Pointer interaction mode. */
  interactionMode?: InteractionMode;
  /** Pointer interaction multiplier (0..5). */
  interactionStrength?: number;
  /** Maximum device pixel ratio cap (0.5..4). */
  pixelRatio?: number;
  /** Optional integer seed for 100% deterministic particle layout. */
  seed?: number | null;
  /** Freeze animation and suppress pointer effects when OS requests reduced motion. */
  respectReducedMotion?: boolean;
  /** Automatically pause rendering when canvas is scrolled out of the viewport. */
  autoPauseOffscreen?: boolean;
  /** Automatically dial back DPR/density if frame times exceed budget. */
  adaptiveFps?: boolean;
  /** Maximum target frames per second (15..240). */
  maxFps?: number;
  /** Rendering backend ('canvas2d' | 'webgl' | 'auto'). */
  renderer?: RendererKind;
  /** Text string (supports '\n' multiline) or array of words for text / text-fireworks / text-morph / text-wave. */
  text?: string | readonly string[];
  /** CSS font family used by the offscreen text sampler. */
  textFont?: string;
  /** CSS font weight (400..900 or keyword like 'bold') used by the text sampler. */
  textWeight?: number | string;
  /** Sample filled letter interiors ('fill') or crisp hollow contours ('outline'). */
  textMode?: TextMode;
  /** Spring stiffness (0.02..0.5) controlling return-to-text & morph speed. */
  textSpring?: number;
  /** Hold/cycle interval in seconds (1..20) for text-morph and text-fireworks sequences. */
  textInterval?: number;
  /** Built-in 2D vector silhouette or 3D parametric sculpture target for svg-shape / shape-3d. */
  shapeTarget?: BuiltinShapeTarget;
  /** Arbitrary SVG <path d="..."> string for svg-shape or shape-morph. */
  shapePath?: string;
  /** Sample perimeter contour ('outline') or filled interior ('fill') for SVG/2D shapes. */
  shapeMode?: ShapeMode;
  /** Z-axis extrusion thickness for text-3d (0.05..1.5). */
  textDepth?: number;
  /** 3D camera X-axis pitch tilt in radians (-1.5..1.5). */
  tiltX?: number;
  /** Ordered sequence of shape/SVG/text targets for shape-morph (e.g. ['torus-knot', 'icosahedron', 'text:PRO']). */
  morphSequence?: readonly string[];
  /** Optional manual/scroll-driven morph scrub in [0, 1] (null = automatic timer cycle). */
  morphProgress?: number | null;
  /** Custom emoji or Unicode glyph array used when shape is 'emoji' or pattern is 'emoji-rain'. */
  emojis?: readonly string[];
  /** Start animating immediately on construction. */
  autoStart?: boolean;
}

export interface NormalizedParticleOptions {
  preset?: string;
  pattern: PatternName;
  style: DesignStyle;
  shape: ParticleShape;
  count: number;
  speed: number;
  size: number;
  sizeVariation: number;
  opacity: number;
  colors: string[];
  background: string;
  blendMode: BlendMode;
  glow: number;
  trail: number;
  links: LinksOptions;
  gravity: number;
  turbulence: number;
  spread: number;
  rotation: number;
  perspective: number;
  interaction: number;
  interactionMode: InteractionMode;
  interactionStrength: number;
  pixelRatio: number;
  seed: number | null;
  respectReducedMotion: boolean;
  autoPauseOffscreen: boolean;
  adaptiveFps: boolean;
  maxFps: number;
  renderer: RendererKind;
  text: string[];
  textFont: string;
  textWeight: string;
  textMode: TextMode;
  textSpring: number;
  textInterval: number;
  shapeTarget: BuiltinShapeTarget;
  shapePath: string;
  shapeMode: ShapeMode;
  textDepth: number;
  tiltX: number;
  morphSequence: string[];
  morphProgress: number | null;
  emojis: string[];
  autoStart: boolean;
}

export interface AttachOptions extends ParticleOptions {
  /** Stacking layer relative to the host element. */
  layer?: AttachLayer;
  /** Activation trigger for element-attached particles. */
  trigger?: AttachTrigger;
  /** Whether particles clip inside the element bounds or bleed beyond them. */
  overflow?: OverflowMode;
  /** Optional explicit CSS z-index for the managed canvas. */
  zIndex?: number;
  /** Extra padding in CSS pixels around element when overflow is 'bleed'. */
  bleedPadding?: number;
  /** Burst duration in milliseconds when trigger is 'click' or 'focus'. */
  burstDuration?: number;
}

export interface BurstOptions extends ParticleOptions {
  /** Number of particles in the one-shot burst (default 36). */
  count?: number;
  /** Duration of the burst in milliseconds (default 1100). */
  duration?: number;
  /** Origin coordinates in viewport pixels (inferred automatically if an Element is passed). */
  origin?: { x: number; y: number };
}

export interface TextBurstOptions extends BurstOptions {
  /** Text string to spell in mid-air after the rocket bursts. */
  text?: string | readonly string[];
}

export interface ParticleMetrics {
  fps: number;
  frameTimeMs: number;
  particleCount: number;
  renderer: 'canvas2d' | 'webgl';
  running: boolean;
  visible: boolean;
  reducedMotion: boolean;
}

export type PatternKernel = (
  point: ParticleSeedPoint,
  time: number,
  spread: number,
  options: NormalizedParticleOptions
) => [number, number, number];

export interface ParticleRenderer {
  readonly kind: 'canvas2d' | 'webgl';
  resize(width: number, height: number, pixelRatio: number): void;
  render(
    particles: readonly ProjectedParticle[],
    options: NormalizedParticleOptions,
    width: number,
    height: number,
    pointer: readonly [number, number] | null,
    resolvedColors: readonly string[],
    resolvedBackground: string,
    time?: number
  ): void;
  clear(width: number, height: number): void;
  destroy(): void;
}

export type RendererFactory = (canvas: HTMLCanvasElement) => ParticleRenderer | null;

export type PresetCategory =
  | 'design-languages'
  | 'shapes-3d'
  | 'typography-text'
  | 'donghua-xianxia'
  | 'matrix-code'
  | 'ambient'
  | 'cosmic-3d'
  | 'weather'
  | 'ui-bursts'
  | 'geometric-cyber'
  | 'organic-fluid'
  | 'festive'
  | 'cursor-scroll';

export interface PresetDefinition {
  id: string;
  name: string;
  category: PresetCategory;
  description: string;
  tags: readonly string[];
  recommendedLayer: AttachLayer;
  recommendedTrigger: AttachTrigger;
  mobileSafe: boolean;
  options: ParticleOptions;
}
