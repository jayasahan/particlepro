import type {
  NormalizedParticleOptions,
  ParticleMetrics,
  ParticleOptions,
  ParticleRenderer,
  ParticleSeedPoint,
  ProjectedParticle,
  RendererFactory,
} from './types';
import { createRng } from './prng';
import {
  is3dPattern,
  normalizeOptions,
  registerPreset,
  registerPresets,
} from './options';
import { position, registerPattern } from './patterns';
import { parseColorRgb, resolveColor, resolvePalette } from './colors';
import {
  Canvas2DRenderer,
  MATRIX_SYMBOL_POOL,
  XIANXIA_HANZI_POOL,
} from './canvas2d';
import { scheduler, type ScheduledTask } from './scheduler';
import {
  attachParticlesWith,
  triggerBurst,
  triggerTextBurst,
  type AttachedParticles,
} from './attach';
import { clearTextSampleCache, sampleTextPoints } from './text-sampler';
import {
  clearShapeSampleCache,
  sampleMorphTarget,
  sampleShapeTargetPoints,
  sampleSvgPathPoints,
  sampleText3DPoints,
} from './shape-sampler';
import type { AttachOptions, PatternName } from './types';

const TAU = Math.PI * 2;
const GOLDEN_ANGLE = 2.399963229728653;
const FLUID_PULSE_DURATION = 1.6;
const FLUID_IDLE_MS = 4000;

interface FluidPulse {
  x: number;
  y: number;
  birthTime: number;
}

interface TextParticleState {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

function isTextPattern(pattern: PatternName): boolean {
  return (
    pattern === 'text' ||
    pattern === 'text-fireworks' ||
    pattern === 'text-morph' ||
    pattern === 'text-wave'
  );
}

function isShapePattern(pattern: PatternName): boolean {
  return (
    pattern === 'svg-shape' ||
    pattern === 'text-3d' ||
    pattern === 'shape-3d' ||
    pattern === 'shape-morph'
  );
}

const rendererRegistry = new Map<string, RendererFactory>();

/**
 * Registers a pluggable renderer factory (e.g. `'webgl'` from `@particlepro/webgl`).
 */
export function registerRenderer(name: string, factory: RendererFactory): void {
  if (typeof name !== 'string' || !name.trim()) {
    throw new TypeError('Renderer name must be a non-empty string');
  }
  if (typeof factory !== 'function') {
    throw new TypeError('Renderer factory must be a function');
  }
  rendererRegistry.set(name, factory);
}

/**
 * Looks up a registered renderer factory by name.
 */
export function getRendererFactory(name: string): RendererFactory | undefined {
  return rendererRegistry.get(name);
}

function nowMs(): number {
  if (
    typeof performance !== 'undefined' &&
    typeof performance.now === 'function'
  ) {
    return performance.now();
  }
  return Date.now();
}

/**
 * Attaches a managed particle canvas to any DOM element (button, card, hero, modal, input)
 * with configurable stacking layer, overflow behavior (clip or bleed), and activation trigger.
 */
export function attachParticles(
  target: string | HTMLElement,
  options: AttachOptions = {}
): AttachedParticles {
  return attachParticlesWith(Particles, target, options);
}

export class Particles {
  static attach = attachParticles;
  static burst = triggerBurst;
  static burstText = triggerTextBurst;
  static registerPattern = registerPattern;
  static registerRenderer = registerRenderer;
  static registerPreset = registerPreset;
  static registerPresets = registerPresets;

  readonly canvas: HTMLCanvasElement;
  options: NormalizedParticleOptions;
  points: ParticleSeedPoint[] = [];
  width = 0;
  height = 0;
  time = 0;
  running = false;
  destroyed = false;
  pointer: [number, number] | null = null;

  private renderer: ParticleRenderer;
  private resolvedColors: string[] = [];
  private resolvedRgb: Array<[number, number, number] | null> = [];
  private resolvedBackground = '';
  private visible = true;
  private adaptiveScale = 1;
  private lastTime: number | null = null;
  private lastRenderTime = 0;
  private emaFrameMs = 16.67;
  private emaRenderMs = 0;
  private sampleCount = 0;
  private sampleDeltaSum = 0;
  private recoveryFrames = 0;
  private projectedPool: ProjectedParticle[] = [];
  private focalX = 0;
  private focalY = 0;
  private focalVx = 0;
  private focalVy = 0;
  private focalInitialized = false;
  private lastPointerMoveMs = 0;
  private pulses: FluidPulse[] = [];
  private textState: TextParticleState[] = [];
  private textInitialized = false;
  private lastTextFrameMs = 0;

  private readonly motion: MediaQueryList | null;
  private readonly resizeObserver: ResizeObserver | null;
  private intersectionObserver: IntersectionObserver | null = null;

  private readonly task: ScheduledTask = {
    tick: (now: number) => this.tick(now),
  };

  private readonly onMotion = (): void => {
    this.lastTime = null;
    if (!this.destroyed) {
      this.render();
    }
  };

  private readonly onVisibility = (): void => {
    this.lastTime = null;
  };

  private readonly onPointer = (e: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer = [e.clientX - rect.left, e.clientY - rect.top];
    this.lastPointerMoveMs = nowMs();
    if (!this.running && !this.destroyed) {
      this.render();
    }
  };

  private readonly onPointerDown = (e: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    this.pointer = [px, py];
    this.lastPointerMoveMs = nowMs();
    this.pushFluidPulse(px, py);
    if (!this.running && !this.destroyed) {
      this.render();
    }
  };

  private readonly onLeave = (): void => {
    this.pointer = null;
    this.lastPointerMoveMs = 0;
    if (!this.running && !this.destroyed) {
      this.render();
    }
  };

  private readonly onUp = (e: PointerEvent): void => {
    if (e.pointerType !== 'mouse') {
      this.onLeave();
    }
  };

  constructor(
    target: string | HTMLCanvasElement,
    options: ParticleOptions = {}
  ) {
    this.options = normalizeOptions(options);
    const resolved =
      typeof target === 'string'
        ? (typeof document !== 'undefined'
            ? document.querySelector<HTMLCanvasElement>(target)
            : null)
        : target;

    if (!resolved || typeof resolved.getContext !== 'function') {
      throw new TypeError('Provide a canvas element or matching selector');
    }

    this.canvas = resolved;
    this.renderer = this.createRenderer(this.options.renderer);
    this.refreshResolvedColors();

    this.motion =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    this.canvas.addEventListener('pointermove', this.onPointer);
    this.canvas.addEventListener('pointerleave', this.onLeave);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointerup', this.onUp);
    this.canvas.addEventListener('pointercancel', this.onLeave);

    if (
      typeof document !== 'undefined' &&
      typeof document.addEventListener === 'function'
    ) {
      document.addEventListener('visibilitychange', this.onVisibility);
    }

    if (this.motion) {
      if (typeof this.motion.addEventListener === 'function') {
        this.motion.addEventListener('change', this.onMotion);
      } else if (typeof this.motion.addListener === 'function') {
        this.motion.addListener(this.onMotion);
      }
    }

    if (typeof ResizeObserver === 'function') {
      this.resizeObserver = new ResizeObserver(() => {
        if (!this.destroyed) {
          this.resize();
        }
      });
      this.resizeObserver.observe(this.canvas);
    } else {
      this.resizeObserver = null;
    }

    this.setupIntersectionObserver();
    this.seed();
    this.resize();

    if (
      typeof document !== 'undefined' &&
      document.fonts &&
      typeof document.fonts.ready?.then === 'function'
    ) {
      void document.fonts.ready.then(
        () => {
          clearTextSampleCache();
          clearShapeSampleCache();
          if (
            !this.destroyed &&
            (isTextPattern(this.options.pattern) ||
              this.options.pattern === 'text-3d' ||
              this.options.pattern === 'shape-morph')
          ) {
            this.textInitialized = false;
            this.render();
          }
        },
        () => {
          // Ignore font loading rejection in restricted environments
        }
      );
    }

    if (this.options.autoStart) {
      this.start();
    }
  }

  private createRenderer(kind: NormalizedParticleOptions['renderer']): ParticleRenderer {
    if (kind === 'webgl' || kind === 'auto') {
      const factory = rendererRegistry.get('webgl');
      if (factory) {
        try {
          const instance = factory(this.canvas);
          if (instance) {
            return instance;
          }
        } catch {
          // Gracefully fall back to Canvas 2D
        }
      }
    }
    return new Canvas2DRenderer(this.canvas);
  }

  private setupIntersectionObserver(): void {
    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect();
      this.intersectionObserver = null;
    }
    this.visible = true;

    if (
      this.options.autoPauseOffscreen &&
      typeof IntersectionObserver === 'function'
    ) {
      try {
        this.intersectionObserver = new IntersectionObserver((entries) => {
          const entry = entries[entries.length - 1];
          if (entry) {
            this.visible = entry.isIntersecting;
            if (!this.visible) {
              this.lastTime = null;
            }
          }
        });
        this.intersectionObserver.observe(this.canvas);
      } catch {
        this.visible = true;
      }
    }
  }

  private refreshResolvedColors(): void {
    this.resolvedColors = resolvePalette(this.options.colors, this.canvas);
    this.resolvedRgb = this.resolvedColors.map((c) => parseColorRgb(c));
    this.resolvedBackground = resolveColor(
      this.options.background,
      this.canvas
    );
  }

  private pushFluidPulse(x: number, y: number): void {
    if (
      this.options.pattern !== 'fluid-ring' ||
      this.isReducedMotion() ||
      !Number.isFinite(x) ||
      !Number.isFinite(y)
    ) {
      return;
    }
    this.pulses.push({ x, y, birthTime: this.time });
    if (this.pulses.length > 6) {
      this.pulses.shift();
    }
  }

  private isReducedMotion(): boolean {
    return Boolean(this.options.respectReducedMotion && this.motion?.matches);
  }

  private assertAlive(): void {
    if (this.destroyed) {
      throw new Error('This particle instance has been destroyed');
    }
  }

  seed(): void {
    const rng = createRng(this.options.seed);
    const count = this.options.count;
    const colorLen = Math.max(1, this.options.colors.length);
    const next: ParticleSeedPoint[] = new Array(count);

    for (let i = 0; i < count; i++) {
      next[i] = {
        a: rng(),
        b: rng(),
        c: rng(),
        d: rng(),
        sizeFactor: rng(),
        colorIndex: Math.floor(rng() * colorLen),
        phase: rng() * TAU,
      };
    }

    this.points = next;
    this.textInitialized = false;
  }

  /**
   * Updates pointer coordinates programmatically (used by host-element attachment
   * when the managed canvas has `pointer-events: none`).
   */
  setPointer(pointer: [number, number] | null, pulse = false): this {
    this.assertAlive();
    this.pointer = pointer;
    this.lastPointerMoveMs = pointer ? nowMs() : 0;
    if (pulse && pointer) {
      this.pushFluidPulse(pointer[0], pointer[1]);
    }
    if (!this.running) {
      this.render();
    }
    return this;
  }

  resize(): this {
    this.assertAlive();
    const prevW = this.width;
    const prevH = this.height;
    const rect = this.canvas.getBoundingClientRect();
    this.width = rect.width;
    this.height = rect.height;
    if (
      prevW === 0 ||
      prevH === 0 ||
      Math.abs(this.width - prevW) > 2 ||
      Math.abs(this.height - prevH) > 2
    ) {
      this.textInitialized = false;
    }
    const baseDpr =
      typeof window !== 'undefined' && window.devicePixelRatio
        ? window.devicePixelRatio
        : 1;
    const ratio = Math.max(
      0.5,
      Math.min(baseDpr, this.options.pixelRatio) *
        (this.options.adaptiveFps ? Math.max(0.75, this.adaptiveScale) : 1)
    );
    this.renderer.resize(this.width, this.height, ratio);
    this.render();
    return this;
  }

  configure(options: Partial<ParticleOptions>): this {
    this.assertAlive();
    if (
      options === null ||
      typeof options !== 'object' ||
      Array.isArray(options)
    ) {
      throw new TypeError('options must be a plain object');
    }

    let next: NormalizedParticleOptions;
    if (options.preset !== undefined) {
      next = normalizeOptions(options);
    } else {
      const mergedInput: ParticleOptions = {
        ...this.options,
        ...options,
      };
      delete mergedInput.preset;
      if (
        options.links !== undefined &&
        typeof options.links === 'object' &&
        options.links !== null &&
        !Array.isArray(options.links)
      ) {
        mergedInput.links = {
          ...this.options.links,
          ...options.links,
        };
      }
      next = normalizeOptions(mergedInput);
      if (this.options.preset !== undefined) {
        next.preset = this.options.preset;
      }
    }

    const prev = this.options;
    const reseed =
      next.count !== prev.count ||
      next.seed !== prev.seed ||
      next.colors.length !== prev.colors.length;
    const rendererChanged = next.renderer !== prev.renderer;
    const offscreenChanged =
      next.autoPauseOffscreen !== prev.autoPauseOffscreen;
    const textChanged =
      next.text.join('\0') !== prev.text.join('\0') ||
      next.textFont !== prev.textFont ||
      next.textWeight !== prev.textWeight ||
      next.textMode !== prev.textMode ||
      next.shapeTarget !== prev.shapeTarget ||
      next.shapePath !== prev.shapePath ||
      next.shapeMode !== prev.shapeMode ||
      next.morphSequence.join('\0') !== prev.morphSequence.join('\0');

    this.options = next;
    if (!next.adaptiveFps) {
      this.adaptiveScale = 1;
    }

    if (rendererChanged) {
      this.renderer.destroy();
      this.renderer = this.createRenderer(next.renderer);
    }

    this.refreshResolvedColors();

    if (offscreenChanged) {
      this.setupIntersectionObserver();
    }

    if (next.pattern !== prev.pattern || textChanged) {
      this.focalInitialized = false;
      this.pulses.length = 0;
      this.textInitialized = false;
    }

    if (reseed) {
      this.projectedPool.length = Math.min(this.projectedPool.length, next.count);
      this.textState.length = Math.min(this.textState.length, next.count);
      this.seed();
    }

    this.resize();
    return this;
  }

  start(): this {
    this.assertAlive();
    if (this.running) {
      return this;
    }
    this.running = true;
    this.lastTime = null;
    this.lastRenderTime = 0;
    scheduler.add(this.task);
    return this;
  }

  pause(): this {
    this.running = false;
    scheduler.remove(this.task);
    this.lastTime = null;
    return this;
  }

  seek(time: number): this {
    this.assertAlive();
    if (typeof time !== 'number' || !Number.isFinite(time)) {
      throw new RangeError('time must be a finite number');
    }
    this.time = time;
    this.focalInitialized = false;
    this.pulses.length = 0;
    this.textInitialized = false;
    this.render();
    return this;
  }

  private tick(now: number): void {
    if (!this.running || this.destroyed) {
      return;
    }

    const docHidden = typeof document !== 'undefined' && Boolean(document.hidden);
    if (
      docHidden ||
      (this.options.autoPauseOffscreen && !this.visible) ||
      this.isReducedMotion()
    ) {
      this.lastTime = null;
      return;
    }

    const minInterval = 1000 / this.options.maxFps;
    if (this.lastRenderTime > 0 && now - this.lastRenderTime < minInterval - 0.5) {
      return;
    }

    const dtMs = this.lastTime !== null ? now - this.lastTime : 16.67;
    if (this.lastTime !== null) {
      this.time += Math.min(dtMs / 1000, 0.05) * this.options.speed;
    }
    this.lastTime = now;
    this.lastRenderTime = now;

    const startRender = nowMs();
    this.render();
    const renderDuration = Math.max(0, nowMs() - startRender);

    if (dtMs > 0 && dtMs < 250) {
      this.emaFrameMs = this.emaFrameMs * 0.9 + dtMs * 0.1;
    }
    this.emaRenderMs = this.emaRenderMs * 0.85 + renderDuration * 0.15;

    if (this.options.adaptiveFps && dtMs > 0 && dtMs < 200) {
      this.sampleCount++;
      this.sampleDeltaSum += dtMs;
      if (this.sampleCount >= 30) {
        const avgMs = this.sampleDeltaSum / this.sampleCount;
        this.sampleCount = 0;
        this.sampleDeltaSum = 0;

        if (avgMs > 22 && this.adaptiveScale > 0.5) {
          this.adaptiveScale = Math.max(
            0.5,
            Math.round((this.adaptiveScale - 0.1) * 10) / 10
          );
          this.recoveryFrames = 0;
          this.applyDprOnly();
        } else if (avgMs < 17.5 && this.adaptiveScale < 1) {
          this.recoveryFrames += 30;
          if (this.recoveryFrames >= 60) {
            this.adaptiveScale = Math.min(
              1,
              Math.round((this.adaptiveScale + 0.1) * 10) / 10
            );
            this.recoveryFrames = 0;
            this.applyDprOnly();
          }
        }
      }
    }
  }

  private applyDprOnly(): void {
    const baseDpr =
      typeof window !== 'undefined' && window.devicePixelRatio
        ? window.devicePixelRatio
        : 1;
    const ratio = Math.max(
      0.5,
      Math.min(baseDpr, this.options.pixelRatio) *
        Math.max(0.75, this.adaptiveScale)
    );
    this.renderer.resize(this.width, this.height, ratio);
  }

  private renderFluidRing(
    o: NormalizedParticleOptions,
    w: number,
    h: number,
    drawCount: number,
    activePointer: [number, number] | null,
    colors: readonly string[]
  ): ProjectedParticle[] {
    const projected: ProjectedParticle[] = [];
    if (drawCount <= 0 || w <= 0 || h <= 0) {
      return projected;
    }

    const reducedMotion = this.isReducedMotion();
    const t = this.time;
    const minDim = Math.max(1, Math.min(w, h));

    // 1. Focal tracking: static center under reduced motion; smooth spring lerp toward
    //    active pointer or gentle autonomous Lissajous breathing drift when absent/idle.
    if (reducedMotion) {
      this.focalX = w * 0.5;
      this.focalY = h * 0.5;
      this.focalVx = 0;
      this.focalVy = 0;
      this.focalInitialized = true;
      this.pulses.length = 0;
    } else {
      const pointerFresh =
        activePointer !== null &&
        (this.lastPointerMoveMs === 0 ||
          nowMs() - this.lastPointerMoveMs < FLUID_IDLE_MS);

      const targetX = pointerFresh && activePointer
        ? activePointer[0]
        : w * (0.5 + Math.sin(t * 0.37) * 0.14 + Math.cos(t * 0.21) * 0.06);
      const targetY = pointerFresh && activePointer
        ? activePointer[1]
        : h * (0.5 + Math.cos(t * 0.29) * 0.12 + Math.sin(t * 0.17) * 0.05);

      if (!this.focalInitialized) {
        this.focalX = pointerFresh && activePointer ? w * 0.5 : targetX;
        this.focalY = pointerFresh && activePointer ? h * 0.5 : targetY;
        this.focalVx = 0;
        this.focalVy = 0;
        this.focalInitialized = true;
      }

      const prevFx = this.focalX;
      const prevFy = this.focalY;
      this.focalX += (targetX - this.focalX) * 0.085;
      this.focalY += (targetY - this.focalY) * 0.085;
      this.focalVx = this.focalVx * 0.8 + (this.focalX - prevFx) * 0.2;
      this.focalVy = this.focalVy * 0.8 + (this.focalY - prevFy) * 0.2;

      // Prune expired click pulses
      if (this.pulses.length > 0) {
        let write = 0;
        for (let k = 0; k < this.pulses.length; k++) {
          const pulse = this.pulses[k]!;
          const age = t - pulse.birthTime;
          if (age >= 0 && age < FLUID_PULSE_DURATION) {
            this.pulses[write++] = pulse;
          }
        }
        this.pulses.length = write;
      }
    }

    const fx = this.focalX;
    const fy = this.focalY;
    const fvx = this.focalVx;
    const fvy = this.focalVy;
    const speedMag = Math.hypot(fvx, fvy);
    const velAngle = speedMag > 0.05 ? Math.atan2(fvy, fvx) : 0;

    // 2. Parse RGB palette once per render for smooth multi-stop angular spectrum
    const rgbStops: Array<[number, number, number]> = [];
    for (let c = 0; c < this.resolvedRgb.length; c++) {
      const rgb = this.resolvedRgb[c];
      if (rgb) {
        rgbStops.push(rgb);
      }
    }
    const rgbCount = rgbStops.length;
    const colorLen = Math.max(1, colors.length);

    // 3. Clean jittered uniform grid across (w, h) using deterministic seed points
    const aspect = w / h;
    const cols = Math.max(1, Math.round(Math.sqrt(drawCount * aspect)));
    const rows = Math.max(1, Math.ceil(drawCount / cols));
    const cellW = w / cols;
    const cellH = h / rows;

    const baseRadius = minDim * 0.34 * o.spread;
    const bandWidth1 = Math.max(12, baseRadius * 0.26);
    const bandWidth2 = Math.max(24, baseRadius * 0.56);
    const invTwoBw1Sq = 1 / (2 * bandWidth1 * bandWidth1);
    const invTwoBw2Sq = 1 / (2 * bandWidth2 * bandWidth2);
    const innerCut = baseRadius * 0.28;
    const innerSpan = Math.max(1, baseRadius * 0.22);
    const pulseWidth = Math.max(16, minDim * 0.08);
    const invTwoPwSq = 1 / (2 * pulseWidth * pulseWidth);
    const pulseMaxR = minDim * 0.85;
    const activePulses = this.pulses;
    const pulseLen = activePulses.length;

    let poolIdx = 0;

    for (let i = 0; i < drawCount; i++) {
      const p = this.points[i];
      if (!p) continue;

      const col = i % cols;
      const row = Math.floor(i / cols);
      let sx = (col + 0.5 + (p.a - 0.5) * 0.76) * cellW;
      let sy = (row + 0.5 + (p.b - 0.5) * 0.76) * cellH;

      const dx = sx - fx;
      const dy = sy - fy;
      const dist = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);

      // 3-frequency undulating ring radius
      const wave =
        Math.sin(angle * 3 + t * 0.85) * 0.55 +
        Math.cos(angle * 5 - t * 0.65) * 0.28 +
        Math.sin(angle * 2 - t * 0.45 + p.phase * 0.12) * 0.17;
      const ringR = baseRadius + wave * baseRadius * 0.24;

      // Two layered Gaussian bands + hollow inner fade
      const deltaR = dist - ringR;
      const deltaRSq = deltaR * deltaR;
      const band1 = Math.exp(-deltaRSq * invTwoBw1Sq);
      const band2 = Math.exp(-deltaRSq * invTwoBw2Sq) * 0.42;
      const innerFade =
        dist <= innerCut ? 0 : Math.min(1, (dist - innerCut) / innerSpan);

      // Click pulse ripples: boost intensity & gently push radially outward
      let pulseBoost = 0;
      if (pulseLen > 0) {
        for (let k = 0; k < pulseLen; k++) {
          const pulse = activePulses[k]!;
          const progress = (t - pulse.birthTime) / FLUID_PULSE_DURATION;
          if (progress < 0 || progress >= 1) continue;
          const pdx = sx - pulse.x;
          const pdy = sy - pulse.y;
          const pDist = Math.hypot(pdx, pdy);
          const pDelta = pDist - progress * pulseMaxR;
          const envelope =
            Math.exp(-(pDelta * pDelta) * invTwoPwSq) * (1 - progress);
          if (envelope > 0.01) {
            pulseBoost += envelope * 0.9;
            if (pDist > 0.001) {
              const push = envelope * 14 * o.interactionStrength;
              sx += (pdx / pDist) * push;
              sy += (pdy / pDist) * push;
            }
          }
        }
      }

      const ringIntensity = Math.min(
        1,
        (band1 + band2) * innerFade + pulseBoost
      );

      // Multi-stop angular spectrum interpolation
      let color: string;
      if (rgbCount >= 2) {
        const rawU = angle / TAU + t * 0.035 + (deltaR / minDim) * 0.35;
        const u = ((rawU % 1) + 1) % 1;
        const scaled = u * rgbCount;
        const idx0 = Math.floor(scaled) % rgbCount;
        const idx1 = (idx0 + 1) % rgbCount;
        const frac = scaled - Math.floor(scaled);
        const c0 = rgbStops[idx0]!;
        const c1 = rgbStops[idx1]!;
        const cr = Math.round(c0[0] + (c1[0] - c0[0]) * frac);
        const cg = Math.round(c0[1] + (c1[1] - c0[1]) * frac);
        const cb = Math.round(c0[2] + (c1[2] - c0[2]) * frac);
        color = `rgb(${cr},${cg},${cb})`;
      } else {
        const colorIdx = p.colorIndex !== undefined ? p.colorIndex : i;
        color = colors[colorIdx % colorLen] ?? '#ffffff';
      }

      // Radial orientation + velocity flow tilt
      const flowTilt =
        Math.sin(angle * 2 + t * 0.6) * 0.14 +
        (speedMag > 0.05
          ? Math.sin(velAngle - angle) * Math.min(0.45, speedMag * 0.035)
          : 0);
      const rotation = angle + flowTilt;

      const sizeFactor = p.sizeFactor ?? 0.5;
      const sizeMult = Math.max(
        0.1,
        1 + (sizeFactor - 0.5) * 2 * o.sizeVariation
      );
      const baseR = Math.min(100, Math.max(0.1, o.size * sizeMult));
      const radius = Math.min(
        100,
        Math.max(0.5, baseR * (0.38 + ringIntensity * 1.15))
      );
      const alpha = Math.min(
        1,
        Math.max(0.06, o.opacity * (0.12 + ringIntensity * 0.88))
      );

      const emojiGlyph =
        o.shape === 'emoji' && o.emojis.length > 0
          ? o.emojis[i % o.emojis.length]
          : undefined;

      let item = this.projectedPool[poolIdx];
      if (!item) {
        item = {
          x: sx,
          y: sy,
          z: 0,
          radius,
          alpha,
          color,
          rotation,
          index: i,
          glyph: emojiGlyph,
        };
        this.projectedPool[poolIdx] = item;
      } else {
        item.x = sx;
        item.y = sy;
        item.z = 0;
        item.radius = radius;
        item.alpha = alpha;
        item.color = color;
        item.rotation = rotation;
        item.index = i;
        item.glyph = emojiGlyph;
      }
      poolIdx++;
      projected.push(item);
    }

    return projected;
  }

  private renderTextPattern(
    o: NormalizedParticleOptions,
    w: number,
    h: number,
    drawCount: number,
    activePointer: [number, number] | null,
    colors: readonly string[]
  ): ProjectedParticle[] {
    const projected: ProjectedParticle[] = [];
    if (drawCount <= 0 || w <= 0 || h <= 0) {
      return projected;
    }

    const reducedMotion = this.isReducedMotion();
    const t = this.time;
    const aspect = w / h;
    const words = o.text.length > 0 ? o.text : ['PARTICLEPRO'];
    const wordCount = words.length;
    const colorLen = Math.max(1, colors.length);
    const canInteract =
      activePointer !== null &&
      o.interaction > 0 &&
      o.interactionStrength > 0 &&
      o.interactionMode !== 'none' &&
      o.interactionMode !== 'connect';

    let poolIdx = 0;
    const pushProjected = (
      sx: number,
      sy: number,
      radius: number,
      alpha: number,
      color: string,
      rotation: number,
      index: number
    ): void => {
      const emojiGlyph =
        o.shape === 'emoji' && o.emojis.length > 0
          ? o.emojis[index % o.emojis.length]
          : undefined;
      let item = this.projectedPool[poolIdx];
      if (!item) {
        item = {
          x: sx,
          y: sy,
          z: 0,
          radius,
          alpha,
          color,
          rotation,
          index,
          glyph: emojiGlyph,
        };
        this.projectedPool[poolIdx] = item;
      } else {
        item.x = sx;
        item.y = sy;
        item.z = 0;
        item.radius = radius;
        item.alpha = alpha;
        item.color = color;
        item.rotation = rotation;
        item.index = index;
        item.glyph = emojiGlyph;
      }
      poolIdx++;
      projected.push(item);
    };

    if (o.pattern === 'text-fireworks') {
      const period = Math.max(2.0, o.textInterval * 1.15);
      const rawCycle = Math.floor(t / period);
      const cycleIdx = ((rawCycle % wordCount) + wordCount) % wordCount;
      const activeWord = words[cycleIdx] ?? 'PARTICLEPRO';
      const pts = sampleTextPoints(activeWord, drawCount, {
        font: o.textFont,
        weight: o.textWeight,
        mode: o.textMode,
        aspect,
        seed: o.seed,
      });

      const apexX = w * 0.5;
      const apexY = h * 0.44;
      const drift = Math.sin(cycleIdx * GOLDEN_ANGLE) * Math.min(w * 0.08, 48);
      const launchX = w * 0.5 + drift;
      const launchY = h * 0.96;

      if (reducedMotion) {
        for (let i = 0; i < drawCount; i++) {
          const p = this.points[i];
          if (!p) continue;
          const tx = w * 0.5 + (pts[i * 2] ?? 0) * (w * 0.5) * o.spread;
          const ty = apexY + (pts[i * 2 + 1] ?? 0) * (h * 0.46) * o.spread;
          const sizeMult = Math.max(
            0.1,
            1 + ((p.sizeFactor ?? 0.5) - 0.5) * 2 * o.sizeVariation
          );
          const radius = Math.min(100, Math.max(0.1, o.size * sizeMult));
          const colorIdx = p.colorIndex !== undefined ? p.colorIndex : i;
          const color = colors[colorIdx % colorLen] ?? '#ffffff';
          pushProjected(tx, ty, radius, o.opacity, color, p.phase ?? 0, i);
        }
        return projected;
      }

      const u = (((t % period) + period) % period) / period;

      if (u < 0.22) {
        // Stage 1: Ballistic rocket launch with sparkling tail (~35 particles)
        const p1 = u / 0.22;
        const climb = 1 - Math.pow(1 - p1, 2.2);
        const headX =
          launchX +
          (apexX - launchX) * p1 +
          Math.sin(p1 * Math.PI * 3) * 4 * (1 - p1);
        const headY = launchY + (apexY - launchY) * climb;
        const tailCount = Math.min(36, drawCount);

        for (let i = 0; i < tailCount; i++) {
          const p = this.points[i];
          if (!p) continue;
          const sizeMult = Math.max(
            0.1,
            1 + ((p.sizeFactor ?? 0.5) - 0.5) * 2 * o.sizeVariation
          );
          const baseR = Math.min(100, Math.max(0.1, o.size * sizeMult));
          const colorIdx = p.colorIndex !== undefined ? p.colorIndex : i;
          const color = colors[colorIdx % colorLen] ?? '#ffffff';
          const rot = (p.phase ?? 0) + t * 4;

          if (i === 0) {
            pushProjected(
              headX,
              headY,
              Math.min(100, baseR * 2.1),
              Math.min(1, o.opacity * 1.15),
              color,
              rot,
              i
            );
          } else {
            const tailFrac = i / Math.max(1, tailCount - 1);
            const tp = Math.max(0, p1 - tailFrac * 0.24);
            const tClimb = 1 - Math.pow(1 - tp, 2.2);
            const sx =
              launchX +
              (apexX - launchX) * tp +
              Math.sin((p.phase ?? 0) + t * 18) * (2 + tailFrac * 7);
            const sy = launchY + (apexY - launchY) * tClimb + tailFrac * 10;
            const alpha =
              o.opacity *
              (1 - tailFrac) *
              (0.65 + 0.35 * Math.sin(t * 24 + (p.phase ?? 0)));
            if (alpha > 0.01) {
              pushProjected(
                sx,
                sy,
                Math.max(0.3, baseR * (1.35 - tailFrac * 0.9)),
                Math.min(1, alpha),
                color,
                rot,
                i
              );
            }
          }
        }
        return projected;
      }

      const gAccel = 180 + o.gravity * 120;
      const isExpand = u < 0.42;
      const isHold = u >= 0.42 && u < 0.72;
      const p2 = isExpand ? (u - 0.22) / 0.2 : 1;
      const ease2 = isExpand ? 1 - Math.pow(1 - p2, 3) : 1;
      const flash2 = isExpand && p2 < 0.18 ? 1 - p2 / 0.18 : 0;
      const p3 = isHold ? (u - 0.42) / 0.3 : 0;
      const p4 = !isExpand && !isHold ? (u - 0.72) / 0.28 : 0;
      const fallSec = p4 * period * 0.28;
      const fade4 = !isExpand && !isHold ? Math.pow(1 - p4, 1.6) : 1;

      for (let i = 0; i < drawCount; i++) {
        const p = this.points[i];
        if (!p) continue;
        const tx = w * 0.5 + (pts[i * 2] ?? 0) * (w * 0.5) * o.spread;
        const ty = apexY + (pts[i * 2 + 1] ?? 0) * (h * 0.46) * o.spread;

        const sizeMult = Math.max(
          0.1,
          1 + ((p.sizeFactor ?? 0.5) - 0.5) * 2 * o.sizeVariation
        );
        const baseR = Math.min(100, Math.max(0.1, o.size * sizeMult));
        const colorIdx = p.colorIndex !== undefined ? p.colorIndex : i;
        const color = colors[colorIdx % colorLen] ?? '#ffffff';
        const phase = p.phase ?? 0;

        let sx: number;
        let sy: number;
        let radius: number;
        let alpha: number;

        if (isExpand) {
          // Stage 2: Apex flash & cubic ease-out explosion into letters
          sx = apexX + (tx - apexX) * ease2;
          sy = apexY + (ty - apexY) * ease2;
          radius = Math.min(100, baseR * (1 + flash2 * 1.4));
          alpha = Math.min(1, o.opacity * (0.75 + 0.25 * ease2 + flash2 * 0.35));
        } else if (isHold) {
          // Stage 3: Crisp sparkling mid-air hold
          sx = tx + Math.sin(t * 1.8 + phase) * 1.2;
          sy = ty + Math.cos(t * 1.5 + p.c * TAU) * 1.2 + p3 * 4;
          const twinkle = 0.72 + 0.28 * Math.sin(t * 9 + phase * 6);
          radius = Math.min(100, baseR * (0.9 + 0.2 * twinkle));
          alpha = Math.min(1, o.opacity * twinkle);
        } else {
          // Stage 4: Gravity willow cascade & smooth fade
          const outAng = Math.atan2(ty - apexY, tx - apexX);
          const driftMag = (14 + p.c * 24) * p4;
          sx =
            tx +
            Math.cos(outAng) * driftMag +
            Math.sin(t * 3 + phase) * 2.5 * p4;
          sy =
            ty +
            4 +
            Math.sin(outAng) * driftMag * 0.4 +
            0.5 * gAccel * fallSec * fallSec * (0.75 + (p.d ?? 0.5) * 0.5);
          const twinkle = 0.75 + 0.25 * Math.sin(t * 12 + phase * 6);
          alpha = Math.max(0, o.opacity * fade4 * twinkle);
          if (alpha <= 0.008) continue;
          radius = Math.max(0.2, baseR * (1 - p4 * 0.45));
        }

        if (canInteract && activePointer) {
          const dx = sx - activePointer[0];
          const dy = sy - activePointer[1];
          const dist = Math.hypot(dx, dy);
          if (dist < o.interaction) {
            const force = (1 - dist / o.interaction) * o.interactionStrength;
            const dir = dist > 0.001 ? Math.atan2(dy, dx) : i * GOLDEN_ANGLE;
            sx += Math.cos(dir) * o.interaction * force * 0.45;
            sy += Math.sin(dir) * o.interaction * force * 0.45;
          }
        }

        const rot = phase + t * (0.6 + (p.d ?? 0.5) * 1.2);
        pushProjected(sx, sy, radius, alpha, color, rot, i);
      }

      return projected;
    }

    if (o.pattern === 'text-wave') {
      const wIdx =
        wordCount > 1
          ? ((Math.floor(t / o.textInterval) % wordCount) + wordCount) %
            wordCount
          : 0;
      const activeWord = words[wIdx] ?? 'PARTICLEPRO';
      const pts = sampleTextPoints(activeWord, drawCount, {
        font: o.textFont,
        weight: o.textWeight,
        mode: o.textMode,
        aspect,
        seed: o.seed,
      });

      for (let i = 0; i < drawCount; i++) {
        const p = this.points[i];
        if (!p) continue;
        const tx = w * 0.5 + (pts[i * 2] ?? 0) * (w * 0.5) * o.spread;
        const ty = h * 0.5 + (pts[i * 2 + 1] ?? 0) * (h * 0.5) * o.spread;
        const phase = p.phase ?? 0;

        let sx = reducedMotion
          ? tx
          : tx + Math.cos(ty * 0.014 + t * 1.6 + phase * 0.15) * 4.5 * o.spread;
        let sy = reducedMotion
          ? ty
          : ty + Math.sin(tx * 0.018 + t * 2.2) * 14 * o.spread;

        const sizeMult = Math.max(
          0.1,
          1 + ((p.sizeFactor ?? 0.5) - 0.5) * 2 * o.sizeVariation
        );
        let radius = Math.min(100, Math.max(0.1, o.size * sizeMult));

        if (canInteract && activePointer) {
          const [px, py] = activePointer;
          const dx = sx - px;
          const dy = sy - py;
          const dist = Math.hypot(dx, dy);
          if (dist < o.interaction) {
            const force = (1 - dist / o.interaction) * o.interactionStrength;
            const dir = dist > 0.001 ? Math.atan2(dy, dx) : i * GOLDEN_ANGLE;
            const ux = Math.cos(dir);
            const uy = Math.sin(dir);
            switch (o.interactionMode) {
              case 'repel':
                sx += ux * o.interaction * force;
                sy += uy * o.interaction * force;
                break;
              case 'attract': {
                const pull = Math.min(1, force);
                sx -= dx * pull;
                sy -= dy * pull;
                break;
              }
              case 'vortex': {
                const spin = dir + force * 2;
                sx = px + Math.cos(spin) * dist;
                sy = py + Math.sin(spin) * dist;
                break;
              }
              case 'orbit': {
                const blend = Math.min(1, force);
                const ring = o.interaction * 0.65;
                const spin = dir + t * o.interactionStrength;
                sx += (px + Math.cos(spin) * ring - sx) * blend;
                sy += (py + Math.sin(spin) * ring - sy) * blend;
                break;
              }
              case 'bubble':
                radius = Math.min(100, radius * (1 + force * 3));
                break;
              case 'pulse': {
                const wave = Math.sin((dist / o.interaction) * TAU * 2 - t * 4);
                sx += ux * wave * force * 20;
                sy += uy * wave * force * 20;
                break;
              }
              case 'scatter': {
                const sa = i * GOLDEN_ANGLE;
                sx += Math.cos(sa) * force * o.interaction;
                sy += Math.sin(sa) * force * o.interaction;
                break;
              }
            }
          }
        }

        const colorIdx = p.colorIndex !== undefined ? p.colorIndex : i;
        const color = colors[colorIdx % colorLen] ?? '#ffffff';
        const rot = phase + t * (0.6 + (p.d ?? 0.5) * 1.2);
        pushProjected(sx, sy, radius, o.opacity, color, rot, i);
      }

      return projected;
    }

    // 'text' & 'text-morph': Real damped spring-return physics with pointer velocity impulses
    const activeWordIdx =
      o.pattern === 'text-morph'
        ? ((Math.floor(t / o.textInterval) % wordCount) + wordCount) % wordCount
        : 0;
    const activeWord = words[activeWordIdx] ?? 'PARTICLEPRO';
    const pts = sampleTextPoints(activeWord, drawCount, {
      font: o.textFont,
      weight: o.textWeight,
      mode: o.textMode,
      aspect,
      seed: o.seed,
    });

    const now = nowMs();
    const rawDt =
      this.lastTextFrameMs > 0 ? now - this.lastTextFrameMs : 16.67;
    this.lastTextFrameMs = now;
    const dtScale = Math.max(0.25, Math.min(2.0, rawDt / 16.67));

    const springK = o.textSpring;
    const damping = Math.max(0.72, 0.88 - springK * 0.22);
    const dampStep = Math.pow(damping, dtScale);
    const shimmerAmp = o.turbulence * 0.6 * 6;

    for (let i = 0; i < drawCount; i++) {
      const p = this.points[i];
      if (!p) continue;
      const tx = w * 0.5 + (pts[i * 2] ?? 0) * (w * 0.5) * o.spread;
      const ty = h * 0.5 + (pts[i * 2 + 1] ?? 0) * (h * 0.5) * o.spread;
      const phase = p.phase ?? 0;

      let st = this.textState[i];
      if (!st) {
        st = { x: tx, y: ty, vx: 0, vy: 0 };
        this.textState[i] = st;
      }

      const sizeMult = Math.max(
        0.1,
        1 + ((p.sizeFactor ?? 0.5) - 0.5) * 2 * o.sizeVariation
      );
      let radius = Math.min(100, Math.max(0.1, o.size * sizeMult));

      if (reducedMotion || !this.textInitialized) {
        st.x = tx;
        st.y = ty;
        st.vx = 0;
        st.vy = 0;
      } else {
        const goalX =
          shimmerAmp > 0 ? tx + Math.sin(t * 2.1 + phase) * shimmerAmp : tx;
        const goalY =
          shimmerAmp > 0 ? ty + Math.cos(t * 1.9 + p.c * TAU) * shimmerAmp : ty;

        st.vx += (goalX - st.x) * springK * dtScale;
        st.vy += (goalY - st.y) * springK * dtScale;

        if (canInteract && activePointer) {
          const [px, py] = activePointer;
          const dx = st.x - px;
          const dy = st.y - py;
          const dist = Math.hypot(dx, dy);
          if (dist < o.interaction) {
            const force = (1 - dist / o.interaction) * o.interactionStrength;
            const dir = dist > 0.001 ? Math.atan2(dy, dx) : i * GOLDEN_ANGLE;
            const ux = Math.cos(dir);
            const uy = Math.sin(dir);
            const impulse = (10 + o.interaction * 0.12) * force * dtScale;

            switch (o.interactionMode) {
              case 'repel':
                st.vx += ux * impulse;
                st.vy += uy * impulse;
                break;
              case 'attract':
                st.vx -= ux * impulse * 0.75;
                st.vy -= uy * impulse * 0.75;
                break;
              case 'vortex':
                st.vx += (-uy * 1.1 + ux * 0.2) * impulse;
                st.vy += (ux * 1.1 + uy * 0.2) * impulse;
                break;
              case 'orbit': {
                const ring = o.interaction * 0.65;
                const spin = dir + t * o.interactionStrength;
                st.vx +=
                  (px + Math.cos(spin) * ring - st.x) * 0.14 * force * dtScale;
                st.vy +=
                  (py + Math.sin(spin) * ring - st.y) * 0.14 * force * dtScale;
                break;
              }
              case 'bubble':
                radius = Math.min(100, radius * (1 + force * 2.4));
                break;
              case 'pulse': {
                const wave = Math.sin((dist / o.interaction) * TAU * 2 - t * 4);
                st.vx += ux * wave * impulse * 0.9;
                st.vy += uy * wave * impulse * 0.9;
                break;
              }
              case 'scatter': {
                const sa = i * GOLDEN_ANGLE + phase * 0.25;
                st.vx += Math.cos(sa) * impulse * 1.25;
                st.vy += Math.sin(sa) * impulse * 1.25;
                break;
              }
            }
          }
        }

        st.vx *= dampStep;
        st.vy *= dampStep;
        st.x += st.vx * dtScale;
        st.y += st.vy * dtScale;
      }

      const colorIdx = p.colorIndex !== undefined ? p.colorIndex : i;
      const color = colors[colorIdx % colorLen] ?? '#ffffff';
      const rot = phase + t * (0.5 + (p.d ?? 0.5) * 0.8);
      pushProjected(st.x, st.y, radius, o.opacity, color, rot, i);
    }

    this.textInitialized = true;
    return projected;
  }

  private renderShapePattern(
    o: NormalizedParticleOptions,
    w: number,
    h: number,
    drawCount: number,
    activePointer: [number, number] | null,
    colors: readonly string[]
  ): ProjectedParticle[] {
    const projected: ProjectedParticle[] = [];
    if (drawCount <= 0 || w <= 0 || h <= 0) {
      return projected;
    }

    const reducedMotion = this.isReducedMotion();
    const t = reducedMotion ? 0 : this.time;
    const colorLen = Math.max(1, colors.length);
    const canInteract =
      activePointer !== null &&
      o.interaction > 0 &&
      o.interactionStrength > 0 &&
      o.interactionMode !== 'none' &&
      o.interactionMode !== 'connect';

    let poolIdx = 0;
    const pushProjected = (
      sx: number,
      sy: number,
      z: number,
      radius: number,
      alpha: number,
      color: string,
      rotation: number,
      index: number
    ): void => {
      const emojiGlyph =
        o.shape === 'emoji' && o.emojis.length > 0
          ? o.emojis[index % o.emojis.length]
          : undefined;
      let item = this.projectedPool[poolIdx];
      if (!item) {
        item = {
          x: sx,
          y: sy,
          z,
          radius,
          alpha,
          color,
          rotation,
          index,
          glyph: emojiGlyph,
        };
        this.projectedPool[poolIdx] = item;
      } else {
        item.x = sx;
        item.y = sy;
        item.z = z;
        item.radius = radius;
        item.alpha = alpha;
        item.color = color;
        item.rotation = rotation;
        item.index = index;
        item.glyph = emojiGlyph;
      }
      poolIdx++;
      projected.push(item);
    };

    // 1. 'svg-shape': 2D damped spring-return physics locked onto custom SVG path or built-in silhouette
    if (o.pattern === 'svg-shape') {
      const pathStr = o.shapePath.trim();
      const pts = pathStr
        ? sampleSvgPathPoints(pathStr, drawCount, o.shapeMode, o.seed)
        : sampleShapeTargetPoints(o.shapeTarget, drawCount, o.shapeMode, o.seed);

      const unit = Math.min(w, h) * 0.45 * o.spread;
      const now = nowMs();
      const rawDt =
        this.lastTextFrameMs > 0 ? now - this.lastTextFrameMs : 16.67;
      this.lastTextFrameMs = now;
      const dtScale = Math.max(0.25, Math.min(2.0, rawDt / 16.67));

      const springK = o.textSpring;
      const damping = Math.max(0.72, 0.88 - springK * 0.22);
      const dampStep = Math.pow(damping, dtScale);
      const shimmerAmp = o.turbulence * 0.6 * 6;

      for (let i = 0; i < drawCount; i++) {
        const p = this.points[i];
        if (!p) continue;
        const tx = w * 0.5 + (pts[i * 3] ?? 0) * unit;
        const ty = h * 0.5 + (pts[i * 3 + 1] ?? 0) * unit;
        const phase = p.phase ?? 0;

        let st = this.textState[i];
        if (!st) {
          st = { x: tx, y: ty, vx: 0, vy: 0 };
          this.textState[i] = st;
        }

        const sizeMult = Math.max(
          0.1,
          1 + ((p.sizeFactor ?? 0.5) - 0.5) * 2 * o.sizeVariation
        );
        let radius = Math.min(100, Math.max(0.1, o.size * sizeMult));

        if (reducedMotion || !this.textInitialized) {
          st.x = tx;
          st.y = ty;
          st.vx = 0;
          st.vy = 0;
        } else {
          const goalX =
            shimmerAmp > 0 ? tx + Math.sin(t * 2.1 + phase) * shimmerAmp : tx;
          const goalY =
            shimmerAmp > 0
              ? ty + Math.cos(t * 1.9 + p.c * TAU) * shimmerAmp
              : ty;

          st.vx += (goalX - st.x) * springK * dtScale;
          st.vy += (goalY - st.y) * springK * dtScale;

          if (canInteract && activePointer) {
            const [px, py] = activePointer;
            const dx = st.x - px;
            const dy = st.y - py;
            const dist = Math.hypot(dx, dy);
            if (dist < o.interaction) {
              const force = (1 - dist / o.interaction) * o.interactionStrength;
              const dir = dist > 0.001 ? Math.atan2(dy, dx) : i * GOLDEN_ANGLE;
              const ux = Math.cos(dir);
              const uy = Math.sin(dir);
              const impulse = (10 + o.interaction * 0.12) * force * dtScale;

              switch (o.interactionMode) {
                case 'repel':
                  st.vx += ux * impulse;
                  st.vy += uy * impulse;
                  break;
                case 'attract':
                  st.vx -= ux * impulse * 0.75;
                  st.vy -= uy * impulse * 0.75;
                  break;
                case 'vortex':
                  st.vx += (-uy * 1.1 + ux * 0.2) * impulse;
                  st.vy += (ux * 1.1 + uy * 0.2) * impulse;
                  break;
                case 'orbit': {
                  const ring = o.interaction * 0.65;
                  const spin = dir + t * o.interactionStrength;
                  st.vx +=
                    (px + Math.cos(spin) * ring - st.x) * 0.14 * force * dtScale;
                  st.vy +=
                    (py + Math.sin(spin) * ring - st.y) * 0.14 * force * dtScale;
                  break;
                }
                case 'bubble':
                  radius = Math.min(100, radius * (1 + force * 2.4));
                  break;
                case 'pulse': {
                  const wave = Math.sin(
                    (dist / o.interaction) * TAU * 2 - t * 4
                  );
                  st.vx += ux * wave * impulse * 0.9;
                  st.vy += uy * wave * impulse * 0.9;
                  break;
                }
                case 'scatter': {
                  const sa = i * GOLDEN_ANGLE + phase * 0.25;
                  st.vx += Math.cos(sa) * impulse * 1.25;
                  st.vy += Math.sin(sa) * impulse * 1.25;
                  break;
                }
              }
            }
          }

          st.vx *= dampStep;
          st.vy *= dampStep;
          st.x += st.vx * dtScale;
          st.y += st.vy * dtScale;
        }

        const colorIdx = p.colorIndex !== undefined ? p.colorIndex : i;
        const color = colors[colorIdx % colorLen] ?? '#ffffff';
        const rot = phase + t * (0.5 + (p.d ?? 0.5) * 0.8);
        pushProjected(st.x, st.y, 0, radius, o.opacity, color, rot, i);
      }

      this.textInitialized = true;
      return projected;
    }

    // 2. 3D Geometry Patterns: 'text-3d', 'shape-3d', 'shape-morph'
    const scale = Math.min(w, h) * 0.42;
    const aspect = w / Math.max(1, h);

    let ptsA: Float32Array;
    let ptsB: Float32Array | null = null;
    let morphEase = 0;

    if (o.pattern === 'text-3d') {
      const word = o.text[0] ?? 'PARTICLEPRO';
      ptsA = sampleText3DPoints(word, drawCount, {
        font: o.textFont,
        weight: o.textWeight,
        mode: o.textMode,
        depth: o.textDepth,
        aspect,
        seed: o.seed,
      });
    } else if (o.pattern === 'shape-3d') {
      ptsA = sampleShapeTargetPoints(
        o.shapeTarget,
        drawCount,
        o.shapeMode,
        o.seed
      );
    } else {
      // 'shape-morph'
      const seq =
        o.morphSequence.length > 0
          ? o.morphSequence
          : ['torus-knot', 'icosahedron', 'text:PRO'];
      const morphOpts = {
        font: o.textFont,
        weight: o.textWeight,
        textMode: o.textMode,
        shapeMode: o.shapeMode,
        textDepth: o.textDepth,
        seed: o.seed,
      };
      if (seq.length === 1) {
        ptsA = sampleMorphTarget(seq[0]!, drawCount, morphOpts);
      } else if (o.morphProgress !== null) {
        const clamped = Math.max(0, Math.min(1, o.morphProgress));
        const u = clamped * (seq.length - 1);
        const idxA = Math.min(seq.length - 1, Math.floor(u));
        const idxB = Math.min(seq.length - 1, idxA + 1);
        const frac = u - idxA;
        morphEase = frac * frac * (3 - 2 * frac);
        ptsA = sampleMorphTarget(seq[idxA]!, drawCount, morphOpts);
        ptsB =
          idxB !== idxA
            ? sampleMorphTarget(seq[idxB]!, drawCount, morphOpts)
            : null;
      } else if (reducedMotion) {
        ptsA = sampleMorphTarget(seq[0]!, drawCount, morphOpts);
      } else {
        const interval = Math.max(1, o.textInterval);
        const rawCycle = t / interval;
        const baseIdx = Math.floor(rawCycle);
        const idxA = ((baseIdx % seq.length) + seq.length) % seq.length;
        const idxB = (idxA + 1) % seq.length;
        const phaseU = ((rawCycle % 1) + 1) % 1;
        const frac = phaseU > 0.6 ? (phaseU - 0.6) / 0.4 : 0;
        morphEase = frac * frac * (3 - 2 * frac);
        ptsA = sampleMorphTarget(seq[idxA]!, drawCount, morphOpts);
        ptsB =
          morphEase > 0
            ? sampleMorphTarget(seq[idxB]!, drawCount, morphOpts)
            : null;
      }
    }

    // Dual-axis 3D rotation (Y yaw + X pitch tilt) + subtle pointer 3D parallax
    let parallaxY = 0;
    let parallaxX = 0;
    if (
      !reducedMotion &&
      activePointer !== null &&
      o.interaction > 0 &&
      o.interactionMode !== 'none'
    ) {
      const nx = Math.max(-1, Math.min(1, (activePointer[0] / w - 0.5) * 2));
      const ny = Math.max(-1, Math.min(1, (activePointer[1] / h - 0.5) * 2));
      parallaxY = nx * 0.28;
      parallaxX = -ny * 0.24;
    }

    const angleY = t * o.rotation + parallaxY;
    const angleX = o.tiltX + parallaxX;
    const cosY = Math.cos(angleY);
    const sinY = Math.sin(angleY);
    const cosX = Math.cos(angleX);
    const sinX = Math.sin(angleX);
    const turbAmp = !reducedMotion && o.turbulence > 0 ? o.turbulence * 0.035 : 0;
    const isText3d = o.pattern === 'text-3d';

    for (let i = 0; i < drawCount; i++) {
      const p = this.points[i];
      if (!p) continue;
      const base = i * 3;
      let x = ptsA[base] ?? 0;
      let y = ptsA[base + 1] ?? 0;
      let z = ptsA[base + 2] ?? 0;

      if (ptsB && morphEase > 0) {
        x += ((ptsB[base] ?? 0) - x) * morphEase;
        y += ((ptsB[base + 1] ?? 0) - y) * morphEase;
        z += ((ptsB[base + 2] ?? 0) - z) * morphEase;
      }

      x *= o.spread;
      y *= o.spread;
      z *= o.spread;

      if (turbAmp > 0) {
        const ph = p.phase ?? 0;
        x += Math.sin(y * 3.1 + t * 1.4 + ph) * turbAmp;
        y += Math.cos(x * 3.1 - t * 1.2 + (p.d ?? 0.5) * TAU) * turbAmp;
      }

      // Rotate around Y then pitch around X
      const rx = x * cosY - z * sinY;
      const rz1 = x * sinY + z * cosY;
      const ry = y * cosX - rz1 * sinX;
      const rz = y * sinX + rz1 * cosX;

      // Right-handed view: +rz points toward camera -> camZ = -rz (smaller = closer)
      const camZ = -rz;
      const depth = o.perspective + camZ * scale;
      if (depth <= 20) continue;

      const persp = o.perspective / depth;
      let sx = w * 0.5 + rx * scale * persp;
      let sy = h * 0.5 + ry * scale * persp;

      const sizeMult = Math.max(
        0.1,
        1 + ((p.sizeFactor ?? 0.5) - 0.5) * 2 * o.sizeVariation
      );
      let radius = Math.min(100, Math.max(0.1, o.size * sizeMult * persp));

      if (canInteract && activePointer) {
        const [px, py] = activePointer;
        const dx = sx - px;
        const dy = sy - py;
        const dist = Math.hypot(dx, dy);
        if (dist < o.interaction) {
          const force = (1 - dist / o.interaction) * o.interactionStrength;
          const dir = dist > 0.001 ? Math.atan2(dy, dx) : i * GOLDEN_ANGLE;
          const ux = Math.cos(dir);
          const uy = Math.sin(dir);
          switch (o.interactionMode) {
            case 'repel':
              sx += ux * o.interaction * force * 0.75;
              sy += uy * o.interaction * force * 0.75;
              break;
            case 'attract': {
              const pull = Math.min(1, force) * 0.7;
              sx -= dx * pull;
              sy -= dy * pull;
              break;
            }
            case 'vortex': {
              const spin = dir + force * 1.8;
              sx = px + Math.cos(spin) * dist;
              sy = py + Math.sin(spin) * dist;
              break;
            }
            case 'orbit': {
              const blend = Math.min(1, force);
              const ring = o.interaction * 0.65;
              const spin = dir + t * o.interactionStrength;
              sx += (px + Math.cos(spin) * ring - sx) * blend;
              sy += (py + Math.sin(spin) * ring - sy) * blend;
              break;
            }
            case 'bubble':
              radius = Math.min(100, radius * (1 + force * 2.5));
              break;
            case 'pulse': {
              const wave = Math.sin((dist / o.interaction) * TAU * 2 - t * 4);
              sx += ux * wave * force * 18;
              sy += uy * wave * force * 18;
              break;
            }
            case 'scatter': {
              const sa = i * GOLDEN_ANGLE;
              sx += Math.cos(sa) * force * o.interaction * 0.85;
              sy += Math.sin(sa) * force * o.interaction * 0.85;
              break;
            }
          }
        }
      }

      let alpha: number;
      if (isText3d) {
        // Front faces pop crisply over side bevels and rear face
        const depthBoost = Math.max(0.32, Math.min(1.18, 0.72 + rz * 0.95));
        alpha = Math.min(1, Math.max(0.18, o.opacity * depthBoost));
      } else {
        alpha = Math.min(1, Math.max(0.16, o.opacity * Math.min(1.22, persp)));
      }

      const colorIdx = p.colorIndex !== undefined ? p.colorIndex : i;
      const color = colors[colorIdx % colorLen] ?? '#ffffff';
      const rot = (p.phase ?? 0) + t * (0.5 + (p.d ?? 0.5) * 0.9);
      pushProjected(sx, sy, camZ, radius, alpha, color, rot, i);
    }

    if (projected.length > 1) {
      projected.sort((a, b) => b.z - a.z);
    }

    return projected;
  }

  render(): this {
    this.assertAlive();
    const o = this.options;
    const w = this.width;
    const h = this.height;
    const scale = Math.min(w, h) * 0.4;
    const is3d = is3dPattern(o.pattern);
    const isDualTilt3d =
      o.pattern === 'wave-3d' ||
      o.pattern === 'particle-field-3d' ||
      o.pattern === 'black-hole' ||
      o.pattern === 'magnetic-dipole' ||
      o.pattern === 'strange-attractor' ||
      o.pattern === 'noise-sphere';

    const activePointer =
      this.pointer && !this.isReducedMotion() ? this.pointer : null;

    let parallaxY = 0;
    let parallaxX = 0;
    if (
      isDualTilt3d &&
      activePointer !== null &&
      o.interaction > 0 &&
      o.interactionMode !== 'none'
    ) {
      const nx = Math.max(
        -1,
        Math.min(1, (activePointer[0] / Math.max(1, w) - 0.5) * 2)
      );
      const ny = Math.max(
        -1,
        Math.min(1, (activePointer[1] / Math.max(1, h) - 0.5) * 2)
      );
      parallaxY = nx * 0.32;
      parallaxX = -ny * 0.26;
    }

    const angle = this.time * o.rotation + parallaxY;
    const cosA = is3d ? Math.cos(angle) : 1;
    const sinA = is3d ? Math.sin(angle) : 0;
    const angleX = isDualTilt3d ? o.tiltX + parallaxX : 0;
    const cosX = isDualTilt3d ? Math.cos(angleX) : 1;
    const sinX = isDualTilt3d ? Math.sin(angleX) : 0;

    const drawCount = o.adaptiveFps
      ? Math.round(this.points.length * this.adaptiveScale)
      : this.points.length;

    const colors = this.resolvedColors;

    if (o.pattern === 'fluid-ring') {
      const fluidProjected = this.renderFluidRing(
        o,
        w,
        h,
        drawCount,
        activePointer,
        colors
      );
      this.renderer.render(
        fluidProjected,
        o,
        w,
        h,
        activePointer,
        colors,
        this.resolvedBackground,
        this.time
      );
      return this;
    }

    if (isTextPattern(o.pattern)) {
      const textProjected = this.renderTextPattern(
        o,
        w,
        h,
        drawCount,
        activePointer,
        colors
      );
      this.renderer.render(
        textProjected,
        o,
        w,
        h,
        activePointer,
        colors,
        this.resolvedBackground,
        this.time
      );
      return this;
    }

    if (isShapePattern(o.pattern)) {
      const shapeProjected = this.renderShapePattern(
        o,
        w,
        h,
        drawCount,
        activePointer,
        colors
      );
      this.renderer.render(
        shapeProjected,
        o,
        w,
        h,
        activePointer,
        colors,
        this.resolvedBackground,
        this.time
      );
      return this;
    }

    const canInteract =
      activePointer !== null &&
      o.interaction > 0 &&
      o.interactionStrength > 0 &&
      o.interactionMode !== 'none' &&
      o.interactionMode !== 'connect';

    const colorLen = Math.max(1, colors.length);
    const isStreakMotion = o.shape === 'streak' || o.pattern === 'rain';
    const isAgentSwarm = o.pattern === 'agent-swarm';
    const isInkScrollWash = o.pattern === 'ink-scroll-wash';
    const isGoldBugs = o.pattern === 'gold-devouring-bugs';
    const isYinYangSpiral = o.pattern === 'yin-yang-spiral';
    const isSakuraYinYang = o.pattern === 'sakura-yin-yang';
    const isSummoning = o.pattern === 'summoning-formation';
    const isSealScriptWall = o.pattern === 'seal-script-wall';
    const isSwordRain = o.pattern === 'sword-rain';
    const isLightningNet = o.pattern === 'lightning-network';
    const isSpiritSwordOrbit = o.pattern === 'spirit-sword-orbit';
    const isLotusFlame = o.pattern === 'lotus-flame-array';
    const isMoonlitBubbles = o.pattern === 'moonlit-bubbles';
    const isAsciiPlasma = o.pattern === 'ascii-plasma';
    const isSilkRibbons = o.pattern === 'silk-ribbons';
    const isBlackHole = o.pattern === 'black-hole';
    const isStormLightning = o.pattern === 'storm-lightning';
    const isPetalShatter = o.pattern === 'petal-shatter';
    const isLissajous = o.pattern === 'lissajous-orbit';
    const isMetaball = o.pattern === 'metaball-drift';
    const isSkyLanterns = o.pattern === 'sky-lanterns';
    const isBentoBorder = o.pattern === 'bento-border-glow';
    const isKineticWave = o.pattern === 'kinetic-halftone-wave';
    const isStrangeAttractor = o.pattern === 'strange-attractor';
    const isTypeOrbital = o.pattern === 'type-orbital-ring';
    const isStardustVeil = o.pattern === 'stardust-veil';
    const isBokehDust = o.pattern === 'bokeh-dust';
    const isWarpSparks = o.pattern === 'warp-sparks';
    const isHandSparkler = o.pattern === 'hand-sparkler';
    const isSparkCascade = o.pattern === 'spark-cascade';
    const isWaveMesh = o.pattern === 'wave-mesh-ribbon';
    const isVoxel = o.pattern === 'voxel-heightfield';
    const isNebulaDunes = o.pattern === 'nebula-wave-dunes';
    const isHarmonicLine = o.pattern === 'harmonic-line-wave';
    const isFlowHalftone = o.pattern === 'flow-halftone-field';
    const isEmeraldBokeh = o.pattern === 'emerald-bokeh-wave';
    const isRadialTunnel = o.pattern === 'radial-dot-tunnel';
    const isStringArt = o.pattern === 'string-art-vortex';
    const isAudioHalo = o.pattern === 'audio-halo-ring';
    const isNoiseSphere = o.pattern === 'noise-sphere';
    const isHoloBust = o.pattern === 'holo-bust';
    const isStardustRelease = o.pattern === 'stardust-release';
    const isDataGrid = o.pattern === 'data-grid-plane';
    const isContourLines = o.pattern === 'contour-lines';
    const isPlasmaOrb = o.pattern === 'plasma-orb-shell';
    const isAtomicOrbital = o.pattern === 'atomic-orbital';
    const isVelocityAligned =
      o.pattern === 'flying-swords' ||
      o.pattern === 'spirit-arrows' ||
      isAgentSwarm ||
      o.pattern === 'ink-brush' ||
      isInkScrollWash ||
      isGoldBugs ||
      isSwordRain ||
      isPetalShatter ||
      isBentoBorder ||
      isHandSparkler ||
      isSparkCascade;
    const isBagua = o.pattern === 'bagua-array';
    const isSquareUnit =
      isBagua ||
      isYinYangSpiral ||
      isSakuraYinYang ||
      isSummoning ||
      isLissajous ||
      isRadialTunnel ||
      isStringArt ||
      isAudioHalo ||
      isPlasmaOrb ||
      isAtomicOrbital ||
      isHoloBust;
    const isMatrixRain = o.pattern === 'matrix-rain';
    const isHanziStream = o.pattern === 'hanzi-stream';
    const isBreathingCanvas = o.pattern === 'breathing-canvas';
    const isWindowRain = o.pattern === 'window-rain';
    const isSnakeGame = o.pattern === 'snake-game';
    const isSprayPaint = o.pattern === 'spray-paint';
    const isEmojiRain = o.pattern === 'emoji-rain';
    const breathPhase = isBreathingCanvas
      ? 0.5 - 0.5 * Math.cos(this.time * (Math.PI / 4))
      : 0;
    const baguaUnit = Math.min(w, h) * 0.44;
    const rainAngle = Math.atan2(0.6, 0.08);

    const projected: ProjectedParticle[] = [];
    let poolIdx = 0;

    for (let i = 0; i < drawCount; i++) {
      const p = this.points[i];
      if (!p) continue;

      let [x, y, z] = position(o.pattern, p, this.time, o.spread, o);
      if (is3d) {
        const rx = x * cosA - z * sinA;
        const rz1 = x * sinA + z * cosA;
        if (isDualTilt3d) {
          const ry = y * cosX - rz1 * sinX;
          const rz = y * sinX + rz1 * cosX;
          x = rx;
          y = ry;
          z = rz;
        } else {
          x = rx;
          z = rz1;
        }
      }

      const depth = o.perspective + z * scale;
      if (depth <= 20) continue;

      const persp = o.perspective / depth;
      let sx = isSquareUnit
        ? w * 0.5 + x * baguaUnit
        : w * 0.5 + x * (is3d ? scale : w * 0.5) * persp;
      let sy = isSquareUnit
        ? h * 0.5 + y * baguaUnit
        : h * 0.5 + y * (is3d ? scale : h * 0.5) * persp;

      const sizeFactor = p.sizeFactor ?? 0.5;
      const sizeMult = Math.max(0.1, 1 + (sizeFactor - 0.5) * 2 * o.sizeVariation);
      let radius = Math.min(100, Math.max(0.1, o.size * sizeMult * persp));
      let interactForce = 0;

      // Interactive aerosol nozzle cloud for spray-paint (~55% of mist tracks live cursor)
      const isNozzleParticle = isSprayPaint && activePointer !== null && p.a < 0.55;
      // Live pointer-anchored incandescent hand-sparkler core
      if (isHandSparkler && activePointer && p.c < 0.74) {
        sx = activePointer[0] + x * (w * 0.42);
        sy = activePointer[1] + y * (h * 0.42);
      }
      if (isNozzleParticle && activePointer) {
        const [px, py] = activePointer;
        const u1 = Math.max(0.002, Math.min(0.998, p.b));
        const spreadPx = Math.max(18, o.interaction * 0.48) * o.spread;
        const gaussR = Math.min(2.6, Math.sqrt(-2 * Math.log(u1))) * spreadPx;
        const scatterAng = p.c * TAU + (p.phase ?? 0) * 0.25 + this.time * 0.35;
        const isDrip = (p.d ?? 0) > 0.86;
        const dripFrac = isDrip
          ? (((p.a * 2 + this.time * 0.22) % 1) + 1) % 1
          : 0;
        sx = px + Math.cos(scatterAng) * gaussR * (isDrip ? 0.32 : 1);
        sy =
          py +
          Math.sin(scatterAng) * gaussR * (isDrip ? 0.32 : 1) +
          (isDrip ? dripFrac * spreadPx * 1.45 : 0);
      }

      // Swarm leader steering for agent-swarm under attract/orbit
      if (
        isAgentSwarm &&
        activePointer &&
        o.interaction > 0 &&
        o.interactionStrength > 0 &&
        (o.interactionMode === 'attract' || o.interactionMode === 'orbit')
      ) {
        const [px, py] = activePointer;
        const ldx = px - sx;
        const ldy = py - sy;
        const ldist = Math.hypot(ldx, ldy);
        const leaderRange = Math.max(180, o.interaction * 3);
        const leaderPull = Math.min(
          0.55,
          (1 / (1 + ldist / leaderRange)) * 0.45 * o.interactionStrength
        );
        if (o.interactionMode === 'attract') {
          sx += ldx * leaderPull;
          sy += ldy * leaderPull;
        } else {
          const ringR = Math.max(36, o.interaction * 0.65);
          const orbitAng =
            Math.atan2(sy - py, sx - px) +
            this.time * 0.8 * o.interactionStrength;
          sx += (px + Math.cos(orbitAng) * ringR - sx) * leaderPull;
          sy += (py + Math.sin(orbitAng) * ringR - sy) * leaderPull;
        }
        interactForce = leaderPull;
      }

      if (canInteract && activePointer && !isNozzleParticle) {
        const [px, py] = activePointer;
        const dx = sx - px;
        const dy = sy - py;
        const dist = Math.hypot(dx, dy);

        if (dist < o.interaction) {
          const force = (1 - dist / o.interaction) * o.interactionStrength;
          if (force > interactForce) {
            interactForce = force;
          }
          const dir = dist > 0 ? Math.atan2(dy, dx) : i * GOLDEN_ANGLE;
          const ux = Math.cos(dir);
          const uy = Math.sin(dir);

          switch (o.interactionMode) {
            case 'repel':
              sx += ux * o.interaction * force;
              sy += uy * o.interaction * force;
              break;
            case 'attract': {
              const pull = Math.min(1, force);
              sx -= dx * pull;
              sy -= dy * pull;
              break;
            }
            case 'vortex': {
              const spin = dir + force * 2;
              sx = px + Math.cos(spin) * dist;
              sy = py + Math.sin(spin) * dist;
              break;
            }
            case 'orbit': {
              const blend = Math.min(1, force);
              const ring = o.interaction * 0.65;
              const spin = dir + this.time * o.interactionStrength;
              sx += (px + Math.cos(spin) * ring - sx) * blend;
              sy += (py + Math.sin(spin) * ring - sy) * blend;
              break;
            }
            case 'bubble':
              radius = Math.min(100, radius * (1 + force * 3));
              break;
            case 'pulse': {
              const wave = Math.sin(
                (dist / o.interaction) * TAU * 2 - this.time * 4
              );
              sx += ux * wave * force * 20;
              sy += uy * wave * force * 20;
              break;
            }
            case 'scatter': {
              const scatterAngle = i * GOLDEN_ANGLE;
              sx += Math.cos(scatterAngle) * force * o.interaction;
              sy += Math.sin(scatterAngle) * force * o.interaction;
              break;
            }
          }
        }
      }

      const colorIdx = p.colorIndex !== undefined ? p.colorIndex : i;
      let color = colors[colorIdx % colorLen] ?? '#ffffff';
      if (isInkScrollWash) {
        // First half = sumi ink colors (indices 0..half-1), second half = vermilion/accent colors
        if (colorLen >= 2) {
          const half = Math.max(1, Math.floor(colorLen * 0.5));
          const idx =
            p.c < 0.5
              ? colorIdx % half
              : half + (colorIdx % Math.max(1, colorLen - half));
          color = colors[idx] ?? color;
        }
      } else if (isYinYangSpiral || isSakuraYinYang) {
        // Clean dual-arm Taiji polarity using first half vs second half of palette
        if (colorLen >= 2) {
          const half = Math.max(1, Math.floor(colorLen * 0.5));
          const idx =
            p.c < 0.5
              ? colorIdx % half
              : half + (colorIdx % Math.max(1, colorLen - half));
          color = colors[idx] ?? color;
        }
      } else if (isPlasmaOrb && colorLen >= 2) {
        const half = Math.max(1, Math.floor(colorLen * 0.5));
        color =
          p.c < 0.48
            ? (colors[colorIdx % half] ?? color)
            : (colors[half + (colorIdx % Math.max(1, colorLen - half))] ?? color);
      } else if (isNoiseSphere && colorLen >= 2) {
        // Map vertical latitude y smoothly across palette gradient (like thermal sphere)
        const lat = Math.max(0, Math.min(0.999, (y + 0.9) / 1.8));
        color = colors[Math.floor(lat * colorLen)] ?? color;
      } else if (isAudioHalo && colorLen >= 2) {
        const angNorm = ((Math.atan2(y, x) / TAU) + 1) % 1;
        color = colors[Math.floor(angNorm * colorLen) % colorLen] ?? color;
      } else if (isAtomicOrbital && colorLen >= 2) {
        if (p.c < 0.26) {
          color = colors[colorIdx % Math.min(2, colorLen)] ?? color;
        } else {
          color = colors[colorLen - 1] ?? color;
        }
      }
      let rotation: number;

      if (isVelocityAligned) {
        const dt = 0.012;
        const [x2, y2] = position(o.pattern, p, this.time + dt, o.spread, o);
        let vx = (x2 - x) * w;
        let vy = (y2 - y) * h;
        if (Math.abs(x2 - x) > 0.9 || Math.abs(y2 - y) > 0.9) {
          const [x0, y0] = position(o.pattern, p, this.time - dt, o.spread, o);
          vx = (x - x0) * w;
          vy = (y - y0) * h;
        }
        rotation = vx !== 0 || vy !== 0 ? Math.atan2(vy, vx) : 0;

        if (
          interactForce > 0 &&
          activePointer &&
          (o.interactionMode === 'attract' || o.interactionMode === 'orbit')
        ) {
          const targetAng =
            o.interactionMode === 'attract'
              ? Math.atan2(activePointer[1] - sy, activePointer[0] - sx)
              : Math.atan2(sy - activePointer[1], sx - activePointer[0]) +
                Math.PI / 2;
          const diff = Math.atan2(
            Math.sin(targetAng - rotation),
            Math.cos(targetAng - rotation)
          );
          rotation += diff * Math.min(0.75, interactForce * 0.55);
        }
      } else if (isBagua) {
        if (p.c >= 0.86) {
          rotation = Math.atan2(y, x);
        } else if (p.c >= 0.22 && p.c < 0.58) {
          rotation = Math.atan2(y, x) - Math.PI / 2;
        } else {
          rotation = Math.atan2(y, x) + Math.PI / 2;
        }
      } else if (isSpiritSwordOrbit) {
        rotation = p.c < 0.78 ? -Math.PI / 2 + Math.sin(this.time * 1.1 + (p.phase ?? 0)) * 0.08 : (p.phase ?? 0) + this.time * 0.9;
      } else if (isSealScriptWall) {
        rotation = Math.sin(this.time * 0.45 + (p.phase ?? 0)) * 0.04;
      } else if (isSummoning) {
        rotation = Math.atan2(y, x) + Math.PI / 2;
      } else if (isWarpSparks) {
        // Radial perspective streak angle flying straight toward viewer from center
        rotation = Math.atan2(sy - h * 0.5, sx - w * 0.5);
      } else if (
        isBokehDust ||
        isStardustVeil ||
        isWaveMesh ||
        isVoxel ||
        isNebulaDunes ||
        isHarmonicLine ||
        isFlowHalftone ||
        isEmeraldBokeh ||
        isRadialTunnel ||
        isStringArt ||
        isAudioHalo ||
        isHoloBust ||
        isStardustRelease ||
        isDataGrid ||
        isContourLines ||
        isPlasmaOrb ||
        isAtomicOrbital
      ) {
        rotation = 0;
      } else if (isAsciiPlasma || isKineticWave || isTypeOrbital || isSkyLanterns) {
        rotation = isSkyLanterns
          ? Math.sin(this.time * 0.8 + (p.phase ?? 0)) * 0.08
          : 0;
      } else if (isStormLightning) {
        rotation = p.c < 0.84 ? Math.atan2(0.85, -0.14) : 0;
      } else if (isMatrixRain || isSnakeGame) {
        rotation = 0;
      } else if (isHanziStream) {
        rotation = Math.sin(this.time * 0.65 + (p.phase ?? 0)) * 0.06;
      } else if (isEmojiRain) {
        rotation = Math.sin(this.time * 1.4 + (p.phase ?? 0)) * 0.25;
      } else if (isStreakMotion) {
        rotation = rainAngle;
      } else {
        rotation = (p.phase ?? 0) + this.time * (0.6 + (p.d ?? 0.5) * 1.2);
      }

      let alpha = is3d
        ? Math.min(1, Math.max(0.15, o.opacity * Math.min(1.2, persp)))
        : o.opacity;

      if (isSpiritSwordOrbit) {
        const depthNorm = (z + 0.65) / 1.3;
        radius = Math.min(100, Math.max(0.5, radius * (0.68 + depthNorm * 0.52)));
        alpha = Math.min(1, Math.max(0.12, alpha * (0.34 + depthNorm * 0.72)));
      } else if (isLotusFlame) {
        if (p.c >= 0.8) {
          const liftFade = Math.max(0.1, Math.min(1, 1 - Math.abs(y) * 0.85));
          alpha = Math.min(1, alpha * liftFade * 0.9);
        } else if (p.c >= 0.38) {
          radius = Math.min(100, radius * 1.15);
        }
      } else if (isSealScriptWall) {
        const edgeDist = Math.max(Math.abs(x), Math.abs(y));
        const edgeFade = Math.max(0.14, 1 - Math.max(0, edgeDist - 0.65) * 1.3);
        const coreGlow = Math.exp(-Math.pow(Math.hypot(x, y) - 0.42, 2) * 12) * 0.45;
        alpha = Math.min(1, Math.max(0.08, o.opacity * Math.min(1, edgeFade * 0.72 + coreGlow)));
      } else if (isGoldBugs) {
        const twinkle = 0.62 + 0.38 * Math.sin(this.time * 7.5 + (p.phase ?? 0) * 3);
        alpha = Math.min(1, Math.max(0.12, o.opacity * twinkle));
        if (p.c >= 0.86) {
          radius = Math.max(0.4, radius * 0.65);
        }
      } else if (isMoonlitBubbles) {
        const shimmer = 0.78 + 0.22 * Math.sin(this.time * 1.3 + (p.phase ?? 0));
        alpha = Math.min(1, Math.max(0.15, o.opacity * shimmer));
      } else if (isLightningNet) {
        if (p.c >= 0.78) {
          radius = Math.max(0.4, radius * 0.52);
          alpha = Math.min(1, o.opacity * 0.72);
        } else {
          const pulse = 0.82 + 0.24 * Math.sin(this.time * 3.4 + (p.phase ?? 0));
          radius = Math.min(100, radius * pulse);
        }
      } else if (isAudioHalo) {
        const band = Math.floor(p.c * 5);
        radius = Math.max(0.8, o.size * (0.65 + (4 - band) * 0.12));
        alpha = Math.min(1, o.opacity * (0.5 + (4 - band) * 0.12));
      } else if (isDataGrid) {
        const vNorm = Math.max(0.05, Math.min(1, z));
        radius = Math.min(100, Math.max(0.8, o.size * (0.35 + vNorm * 1.1)));
        alpha = Math.min(1, Math.max(0.14, o.opacity * (0.28 + vNorm * 0.72)));
      } else if (isContourLines) {
        const bright = Math.max(0.15, Math.min(1, 0.5 + Math.sin(x * 2.2 - this.time * 0.8) * 0.5));
        radius = Math.max(0.8, o.size * (0.55 + bright * 0.65));
        alpha = Math.min(1, o.opacity * (0.22 + bright * 0.72));
      } else if (isAtomicOrbital) {
        if (p.c < 0.26) {
          radius = Math.min(100, o.size * 1.55);
          alpha = Math.min(1, o.opacity * 0.96);
        } else if (p.a < 0.16) {
          radius = Math.min(100, o.size * 1.3);
          alpha = 1;
        } else {
          radius = Math.max(0.6, o.size * 0.42);
          alpha = Math.min(1, o.opacity * 0.35);
        }
      } else if (isHoloBust) {
        if (p.c >= 0.78) {
          radius = Math.max(0.8, radius * 1.4);
          alpha = Math.min(1, o.opacity * 0.34);
        } else {
          radius = Math.max(0.8, radius * 0.85);
          alpha = Math.min(1, o.opacity * (0.65 + 0.35 * Math.sin(this.time * 3 + (p.phase ?? 0))));
        }
      } else if (isStardustRelease) {
        const twinkle = 0.55 + 0.45 * Math.sin(this.time * 3.8 + (p.phase ?? 0));
        alpha = Math.min(1, o.opacity * twinkle);
      } else if (isPlasmaOrb) {
        radius = Math.max(0.8, radius * (p.c < 0.48 ? 0.95 : 1.15));
        alpha = Math.min(1, o.opacity * (p.c < 0.48 ? 0.95 : 0.75));
      } else if (isNoiseSphere) {
        const rim = Math.min(1, Math.hypot(x, y) / 0.82);
        alpha = Math.min(1, Math.max(0.18, o.opacity * (0.38 + rim * 0.62)));
      } else if (isWaveMesh || isNebulaDunes) {
        const depthNorm = Math.max(0.1, Math.min(1, (z + 0.5)));
        radius = Math.min(100, Math.max(0.7, radius * (0.45 + depthNorm * 0.95)));
        alpha = Math.min(1, Math.max(0.14, o.opacity * (0.28 + depthNorm * 0.72)));
      } else if (isVoxel) {
        const depthNorm = Math.max(0.1, Math.min(1, (z + 0.5)));
        radius = Math.min(100, Math.max(1.8, o.size * (0.52 + depthNorm * 0.78)));
        alpha = Math.min(1, Math.max(0.24, o.opacity * (0.4 + depthNorm * 0.6)));
      } else if (isFlowHalftone) {
        const wDist = Math.hypot(x, y);
        const swell = 0.42 + 0.88 * (0.5 + 0.5 * Math.sin(wDist * 5.2 - this.time * 1.9 + x * 1.4));
        radius = Math.min(100, Math.max(0.9, o.size * swell));
        alpha = Math.min(1, Math.max(0.2, o.opacity * (0.38 + swell * 0.48)));
      } else if (isEmeraldBokeh) {
        const distRidge = Math.abs(p.b - 0.5) * 2;
        radius = Math.min(100, Math.max(1.1, o.size * (0.42 + distRidge * 2.1)));
        alpha = Math.min(1, Math.max(0.12, o.opacity * (0.92 - distRidge * 0.66)));
      } else if (isRadialTunnel) {
        const rNorm = Math.hypot(x, y);
        const wave = 0.35 + 0.95 * (0.5 + 0.5 * Math.sin(rNorm * 9.5 - this.time * 2.6));
        radius = Math.min(100, Math.max(0.8, o.size * wave));
        alpha = Math.min(1, Math.max(0.16, o.opacity * (0.3 + wave * 0.68)));
      } else if (isHarmonicLine) {
        radius = Math.max(0.6, radius * 0.58);
        alpha = Math.min(1, o.opacity * 0.42);
      } else if (isStringArt) {
        radius = Math.max(1.1, radius * 0.92);
        alpha = Math.min(1, o.opacity * 0.9);
      } else if (isStardustVeil) {
        if (p.c > 0.78) {
          // Soft distant bokeh dust orbs floating off the glittering ribbon
          radius = Math.min(100, Math.max(2.5, radius * 2.8));
          alpha = Math.min(1, o.opacity * (0.28 + 0.28 * Math.sin(this.time * 1.4 + (p.phase ?? 0))));
        } else {
          // Razor-sharp shimmering glitter micro-dust points
          radius = Math.max(0.55, radius * 0.42);
          alpha = Math.min(1, o.opacity * (0.42 + 0.58 * Math.sin(this.time * 4.5 + (p.phase ?? 0) * 3)));
        }
      } else if (isBokehDust) {
        if (p.c > 0.72) {
          radius = Math.min(100, Math.max(5, radius * 4.4));
          alpha = Math.min(1, o.opacity * (0.14 + 0.14 * Math.sin(this.time * 0.9 + (p.phase ?? 0))));
        } else {
          radius = Math.max(0.7, radius * 0.58);
          const twinkle = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(this.time * 3.2 + (p.phase ?? 0) * 2), 2);
          alpha = Math.min(1, o.opacity * twinkle);
        }
      } else if (isHandSparkler) {
        if (p.c >= 0.74) {
          radius = Math.min(100, Math.max(6, radius * 4.6));
          alpha = Math.min(1, o.opacity * 0.18);
        } else {
          const life = (((p.b + this.time * (1.25 + (p.d ?? 0.5) * 0.95)) % 1) + 1) % 1;
          alpha = Math.min(1, Math.max(0.05, o.opacity * (1 - Math.pow(life, 1.4))));
          radius = Math.max(0.7, radius * (0.65 + (1 - life) * 0.85));
        }
      } else if (isSparkCascade) {
        const life = (((p.b + this.time * (0.38 + (p.d ?? 0.5) * 0.34)) % 1) + 1) % 1;
        alpha = Math.min(1, Math.max(0.08, o.opacity * (1 - life * 0.75)));
        radius = Math.max(0.6, radius * (0.52 + (1 - life) * 0.72));
      } else if (isWarpSparks) {
        const depthBoost = Math.max(0.25, Math.min(2.6, persp));
        radius = Math.min(100, Math.max(0.8, radius * depthBoost * 0.95));
        alpha = Math.min(1, Math.max(0.15, o.opacity * Math.min(1.2, depthBoost)));
      } else if (isAsciiPlasma) {
        const wave =
          Math.sin(x * 3.4 + this.time * 1.45) +
          Math.cos(y * 3.1 - this.time * 1.2) +
          Math.sin((x + y) * 2.5 + this.time * 1.7);
        const norm = Math.max(0, Math.min(1, (wave + 3) / 6));
        radius = Math.min(100, Math.max(2, o.size * (0.65 + norm * 0.75)));
        alpha = Math.min(1, Math.max(0.14, o.opacity * (0.24 + norm * 0.76)));
      } else if (isKineticWave) {
        const wave =
          0.5 + 0.5 * Math.sin(x * 3.2 + y * 2.4 - this.time * 2.0);
        radius = Math.min(100, Math.max(1.2, o.size * (0.35 + wave * 1.25)));
        alpha = Math.min(1, Math.max(0.15, o.opacity * (0.28 + wave * 0.72)));
      } else if (isTypeOrbital) {
        const depthNorm = (z + 0.65) / 1.3;
        radius = Math.min(100, Math.max(2, o.size * (0.6 + depthNorm * 0.68)));
        alpha = Math.min(1, Math.max(0.15, o.opacity * (0.25 + depthNorm * 0.75)));
      } else if (isSkyLanterns) {
        if (p.c >= 0.68) {
          radius = Math.max(0.5, radius * 0.36);
          alpha = Math.min(1, o.opacity * (0.45 + 0.4 * Math.sin(this.time * 4 + (p.phase ?? 0))));
        } else {
          const depthScale = 0.72 + (p.d ?? 0.5) * 0.7;
          radius = Math.min(100, radius * 1.35 * depthScale);
        }
      } else if (isBentoBorder) {
        const pulse = 0.4 + 0.6 * Math.sin(p.a * Math.PI * 2 + this.time * 3.2);
        alpha = Math.min(1, Math.max(0.16, o.opacity * (0.35 + pulse * 0.65)));
        radius = Math.min(100, radius * (0.7 + pulse * 0.65));
      } else if (isStormLightning) {
        if (p.c < 0.84) {
          radius = Math.max(0.6, radius * 0.82);
        } else {
          alpha = Math.min(1, o.opacity * 0.35);
          radius = Math.min(100, radius * 1.5);
        }
      } else if (isBlackHole) {
        const distCore = Math.hypot(x, y);
        if (p.c < 0.62 && distCore < 0.24) {
          alpha = 0.08;
        }
      } else if (isStrangeAttractor || isMetaball || isSilkRibbons || isLissajous || isPetalShatter) {
        const pulse = 0.78 + 0.22 * Math.sin(this.time * 2.2 + (p.phase ?? 0));
        alpha = Math.min(1, Math.max(0.12, alpha * pulse));
      } else if (isBreathingCanvas) {
        const breathMod = 0.72 + 0.38 * breathPhase;
        radius = Math.min(100, Math.max(0.1, radius * breathMod));
        alpha = Math.min(1, Math.max(0.08, alpha * breathMod));
      } else if (isWindowRain) {
        if (p.c >= 0.65) {
          radius = Math.min(100, radius * 1.35);
          alpha = Math.min(1, alpha * 1.05);
        } else {
          radius = Math.max(0.3, radius * 0.55);
          alpha = Math.max(0.08, alpha * 0.72);
        }
      } else if (isSnakeGame) {
        if (p.c >= 0.94) {
          const foodPulse = 0.9 + 0.16 * Math.sin(this.time * 5 + (p.phase ?? 0));
          radius = Math.min(100, radius * 1.25 * foodPulse);
        } else if (p.b < 0.065) {
          radius = Math.min(100, radius * 1.35);
        }
      }

      let glyph: string | undefined;

      if (isEmojiRain || o.shape === 'emoji') {
        glyph =
          o.emojis.length > 0 ? o.emojis[i % o.emojis.length] : '✨';
      } else if (isMatrixRain) {
        const isHead = p.b < 0.085;
        const headProx = 1 - p.b;
        const headFade = isHead ? 1 : 0.1 + Math.pow(headProx, 1.45) * 0.88;
        alpha = Math.min(1, Math.max(0.06, o.opacity * headFade));
        if (isHead) {
          const rgb = this.resolvedRgb[colorIdx % colorLen];
          if (rgb) {
            const hr = Math.round(rgb[0] + (255 - rgb[0]) * 0.72);
            const hg = Math.round(rgb[1] + (255 - rgb[1]) * 0.72);
            const hb = Math.round(rgb[2] + (255 - rgb[2]) * 0.72);
            color = `rgb(${hr},${hg},${hb})`;
          } else {
            color = '#ecfff5';
          }
        }
        const tick = Math.floor(this.time * 5 + (p.phase ?? 0) * 10);
        const poolLen = MATRIX_SYMBOL_POOL.length;
        const gIdx = (((i * 7 + tick) % poolLen) + poolLen) % poolLen;
        glyph = MATRIX_SYMBOL_POOL[gIdx];
      } else if (isAsciiPlasma) {
        const densityPool = ['.', ':', '-', '=', '+', '*', '#', '%', '@'];
        const wave =
          Math.sin(x * 3.4 + this.time * 1.45) +
          Math.cos(y * 3.1 - this.time * 1.2) +
          Math.sin((x + y) * 2.5 + this.time * 1.7);
        const norm = Math.max(0, Math.min(0.999, (wave + 3) / 6));
        glyph = densityPool[Math.floor(norm * densityPool.length)];
      } else if (isTypeOrbital) {
        const str = (o.text.length > 0 ? o.text[0]! : 'PARTICLEPRO').replace(/\s+/g, ' ');
        const chars = str.length > 0 ? str : 'PARTICLEPRO';
        glyph = chars[i % chars.length];
      } else if (isHanziStream || isSealScriptWall) {
        const gIdx = (i + Math.floor(p.a * 97)) % XIANXIA_HANZI_POOL.length;
        glyph = XIANXIA_HANZI_POOL[gIdx];
        if (isHanziStream) {
          const yNorm = Math.max(0.02, Math.min(0.98, (y + 1) * 0.5));
          const edgeFade = Math.min(1, Math.sin(yNorm * Math.PI) * 1.45);
          alpha = Math.min(1, Math.max(0.06, o.opacity * edgeFade));
        }
      } else if (o.shape === 'hanzi') {
        const gIdx = (i + Math.floor(p.a * 97)) % XIANXIA_HANZI_POOL.length;
        glyph = XIANXIA_HANZI_POOL[gIdx];
      } else if (o.shape === 'symbol') {
        const tick = Math.floor(this.time * 3 + (p.phase ?? 0) * 6);
        const poolLen = MATRIX_SYMBOL_POOL.length;
        const gIdx = (((i * 7 + tick) % poolLen) + poolLen) % poolLen;
        glyph = MATRIX_SYMBOL_POOL[gIdx];
      }

      let item = this.projectedPool[poolIdx];
      if (!item) {
        item = {
          x: sx,
          y: sy,
          z,
          radius,
          alpha,
          color,
          rotation,
          index: i,
          glyph,
        };
        this.projectedPool[poolIdx] = item;
      } else {
        item.x = sx;
        item.y = sy;
        item.z = z;
        item.radius = radius;
        item.alpha = alpha;
        item.color = color;
        item.rotation = rotation;
        item.index = i;
        item.glyph = glyph;
      }
      poolIdx++;
      projected.push(item);
    }

    if ((is3d || isSpiritSwordOrbit || isLotusFlame || isTypeOrbital) && projected.length > 1) {
      projected.sort((a, b) => b.z - a.z);
    }

    this.renderer.render(
      projected,
      o,
      w,
      h,
      activePointer,
      colors,
      this.resolvedBackground,
      this.time
    );

    return this;
  }

  getMetrics(): ParticleMetrics {
    const activeCount = this.options.adaptiveFps
      ? Math.round(this.points.length * this.adaptiveScale)
      : this.points.length;
    const fps =
      this.running && this.emaFrameMs > 0
        ? Math.round(Math.min(240, 1000 / this.emaFrameMs))
        : 0;

    return {
      fps,
      frameTimeMs: Math.round(this.emaRenderMs * 100) / 100,
      particleCount: activeCount,
      renderer: this.renderer.kind,
      running: this.running,
      visible: this.visible,
      reducedMotion: this.isReducedMotion(),
    };
  }

  destroy(): void {
    if (this.destroyed) {
      return;
    }
    this.pause();

    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect();
      this.intersectionObserver = null;
    }

    this.canvas.removeEventListener('pointermove', this.onPointer);
    this.canvas.removeEventListener('pointerleave', this.onLeave);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointerup', this.onUp);
    this.canvas.removeEventListener('pointercancel', this.onLeave);

    if (
      typeof document !== 'undefined' &&
      typeof document.removeEventListener === 'function'
    ) {
      document.removeEventListener('visibilitychange', this.onVisibility);
    }

    if (this.motion) {
      if (typeof this.motion.removeEventListener === 'function') {
        this.motion.removeEventListener('change', this.onMotion);
      } else if (typeof this.motion.removeListener === 'function') {
        this.motion.removeListener(this.onMotion);
      }
    }

    this.renderer.destroy();
    this.points = [];
    this.projectedPool = [];
    this.pulses = [];
    this.textState = [];
    this.textInitialized = false;
    this.pointer = null;
    this.destroyed = true;
  }
}
