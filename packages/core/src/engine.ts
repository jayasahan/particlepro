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
import { resolveColor, resolvePalette } from './colors';
import { Canvas2DRenderer } from './canvas2d';
import { scheduler, type ScheduledTask } from './scheduler';
import {
  attachParticlesWith,
  triggerBurst,
  type AttachedParticles,
} from './attach';
import type { AttachOptions } from './types';

const TAU = Math.PI * 2;
const GOLDEN_ANGLE = 2.399963229728653;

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
    if (!this.running && !this.destroyed) {
      this.render();
    }
  };

  private readonly onLeave = (): void => {
    this.pointer = null;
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
    this.canvas.addEventListener('pointerdown', this.onPointer);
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
    this.resolvedBackground = resolveColor(
      this.options.background,
      this.canvas
    );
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
  setPointer(pointer: [number, number] | null): this {
    this.assertAlive();
    this.pointer = pointer;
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
    const canInteract =
      activePointer !== null &&
      o.interaction > 0 &&
      o.interactionStrength > 0 &&
      o.interactionMode !== 'none' &&
      o.interactionMode !== 'connect';

    const drawCount = o.adaptiveFps
      ? Math.round(this.points.length * this.adaptiveScale)
      : this.points.length;

    const colors = this.resolvedColors;
    const colorLen = Math.max(1, colors.length);
    const isStreakMotion = o.shape === 'streak' || o.pattern === 'rain';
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
      let sx = w * 0.5 + x * (is3d ? scale : w * 0.5) * persp;
      let sy = h * 0.5 + y * (is3d ? scale : h * 0.5) * persp;

      const sizeFactor = p.sizeFactor ?? 0.5;
      const sizeMult = Math.max(0.1, 1 + (sizeFactor - 0.5) * 2 * o.sizeVariation);
      let radius = Math.min(100, Math.max(0.1, o.size * sizeMult * persp));

      if (canInteract && activePointer) {
        const [px, py] = activePointer;
        const dx = sx - px;
        const dy = sy - py;
        const dist = Math.hypot(dx, dy);

        if (dist < o.interaction) {
          const force = (1 - dist / o.interaction) * o.interactionStrength;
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
      const color = colors[colorIdx % colorLen] ?? '#ffffff';
      const rotation = isStreakMotion
        ? rainAngle
        : (p.phase ?? 0) + this.time * (0.6 + (p.d ?? 0.5) * 1.2);
      const alpha = is3d
        ? Math.min(1, Math.max(0.15, o.opacity * Math.min(1.2, persp)))
        : o.opacity;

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
      this.resolvedBackground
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
    this.canvas.removeEventListener('pointerdown', this.onPointer);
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
    this.pointer = null;
    this.destroyed = true;
  }
}
