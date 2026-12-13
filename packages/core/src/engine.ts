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
  type AttachedParticles,
} from './attach';
import type { AttachOptions } from './types';

const TAU = Math.PI * 2;
const GOLDEN_ANGLE = 2.399963229728653;
const FLUID_PULSE_DURATION = 1.6;
const FLUID_IDLE_MS = 4000;

interface FluidPulse {
  x: number;
  y: number;
  birthTime: number;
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
    const rect = this.canvas.getBoundingClientRect();
    this.width = rect.width;
    this.height = rect.height;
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
    if (
      options.preset !== undefined &&
      options.preset !== this.options.preset
    ) {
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
    const reseed = next.count !== prev.count || next.seed !== prev.seed;
    const rendererChanged = next.renderer !== prev.renderer;
    const offscreenChanged =
      next.autoPauseOffscreen !== prev.autoPauseOffscreen;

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

    if (next.pattern !== prev.pattern) {
      this.focalInitialized = false;
      this.pulses.length = 0;
    }

    if (reseed) {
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
        item.glyph = undefined;
      }
      poolIdx++;
      projected.push(item);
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
    const angle = this.time * o.rotation;
    const cosA = is3d ? Math.cos(angle) : 1;
    const sinA = is3d ? Math.sin(angle) : 0;

    const activePointer =
      this.pointer && !this.isReducedMotion() ? this.pointer : null;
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

    const canInteract =
      activePointer !== null &&
      o.interaction > 0 &&
      o.interactionStrength > 0 &&
      o.interactionMode !== 'none' &&
      o.interactionMode !== 'connect';

    const colorLen = Math.max(1, colors.length);
    const isStreakMotion = o.shape === 'streak' || o.pattern === 'rain';
    const isVelocityAligned =
      o.pattern === 'flying-swords' || o.pattern === 'spirit-arrows';
    const isBagua = o.pattern === 'bagua-array';
    const isMatrixRain = o.pattern === 'matrix-rain';
    const isHanziStream = o.pattern === 'hanzi-stream';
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
        const rz = x * sinA + z * cosA;
        x = rx;
        z = rz;
      }

      const depth = o.perspective + z * scale;
      if (depth <= 20) continue;

      const persp = o.perspective / depth;
      let sx = isBagua
        ? w * 0.5 + x * baguaUnit
        : w * 0.5 + x * (is3d ? scale : w * 0.5) * persp;
      let sy = isBagua
        ? h * 0.5 + y * baguaUnit
        : h * 0.5 + y * (is3d ? scale : h * 0.5) * persp;

      const sizeFactor = p.sizeFactor ?? 0.5;
      const sizeMult = Math.max(0.1, 1 + (sizeFactor - 0.5) * 2 * o.sizeVariation);
      let radius = Math.min(100, Math.max(0.1, o.size * sizeMult * persp));
      let interactForce = 0;

      if (canInteract && activePointer) {
        const [px, py] = activePointer;
        const dx = sx - px;
        const dy = sy - py;
        const dist = Math.hypot(dx, dy);

        if (dist < o.interaction) {
          const force = (1 - dist / o.interaction) * o.interactionStrength;
          interactForce = force;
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
      } else if (isMatrixRain) {
        rotation = 0;
      } else if (isHanziStream) {
        rotation = Math.sin(this.time * 0.65 + (p.phase ?? 0)) * 0.06;
      } else if (isStreakMotion) {
        rotation = rainAngle;
      } else {
        rotation = (p.phase ?? 0) + this.time * (0.6 + (p.d ?? 0.5) * 1.2);
      }

      let alpha = is3d
        ? Math.min(1, Math.max(0.15, o.opacity * Math.min(1.2, persp)))
        : o.opacity;
      let glyph: string | undefined;

      if (isMatrixRain) {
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
      } else if (isHanziStream) {
        const gIdx = (i + Math.floor(p.a * 97)) % XIANXIA_HANZI_POOL.length;
        glyph = XIANXIA_HANZI_POOL[gIdx];
        const yNorm = Math.max(0.02, Math.min(0.98, (y + 1) * 0.5));
        const edgeFade = Math.min(1, Math.sin(yNorm * Math.PI) * 1.45);
        alpha = Math.min(1, Math.max(0.06, o.opacity * edgeFade));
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

    if (is3d && projected.length > 1) {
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
    this.pointer = null;
    this.destroyed = true;
  }
}
