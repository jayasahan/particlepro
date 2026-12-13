import type {
  AttachLayer,
  AttachOptions,
  AttachTrigger,
  BurstOptions,
  OverflowMode,
  ParticleMetrics,
  ParticleOptions,
  ParticleShape,
} from './types';
import { createRng } from './prng';
import { normalizeOptions } from './options';
import { resolvePalette } from './colors';
import { drawParticleShape } from './canvas2d';
import { scheduler, type ScheduledTask } from './scheduler';
import type { Particles } from './engine';

const TAU = Math.PI * 2;

const ATTACH_LAYERS = new Set<AttachLayer>([
  'background',
  'foreground',
  'overlay',
  'border',
]);
const ATTACH_TRIGGERS = new Set<AttachTrigger>([
  'always',
  'hover',
  'click',
  'focus',
  'visible',
  'scroll',
]);
const OVERFLOW_MODES = new Set<OverflowMode>(['clip', 'bleed']);

export interface BurstHandle {
  stop(): void;
  promise: Promise<void>;
}

export interface AttachedParticles {
  readonly instance: Particles;
  readonly element: HTMLElement;
  readonly canvas: HTMLCanvasElement;
  configure(options: Partial<ParticleOptions>): AttachedParticles;
  burst(options?: BurstOptions): BurstHandle;
  start(): AttachedParticles;
  pause(): AttachedParticles;
  getMetrics(): ParticleMetrics;
  destroy(): void;
}

export type ParticlesConstructor = new (
  target: string | HTMLCanvasElement,
  options?: ParticleOptions
) => Particles;

/**
 * Internal implementation decoupled from the Particles class to avoid circular imports.
 */
export function attachParticlesWith(
  ParticlesCtor: ParticlesConstructor,
  target: string | HTMLElement,
  options: AttachOptions = {}
): AttachedParticles {
  if (options === null || typeof options !== 'object' || Array.isArray(options)) {
    throw new TypeError('Attach options must be a plain object');
  }

  const element =
    typeof target === 'string'
      ? (typeof document !== 'undefined'
          ? document.querySelector<HTMLElement>(target)
          : null)
      : target;

  if (!element || typeof element.appendChild !== 'function') {
    throw new TypeError('Provide an HTMLElement or matching selector');
  }

  const {
    layer = 'background',
    trigger = 'always',
    overflow = 'clip',
    zIndex,
    bleedPadding = 48,
    burstDuration = 900,
    ...particleOpts
  } = options;

  if (!ATTACH_LAYERS.has(layer)) {
    throw new TypeError(`Unknown attach layer: ${String(layer)}`);
  }
  if (!ATTACH_TRIGGERS.has(trigger)) {
    throw new TypeError(`Unknown attach trigger: ${String(trigger)}`);
  }
  if (!OVERFLOW_MODES.has(overflow)) {
    throw new TypeError(`Unknown overflow mode: ${String(overflow)}`);
  }
  if (
    zIndex !== undefined &&
    (typeof zIndex !== 'number' || !Number.isFinite(zIndex))
  ) {
    throw new RangeError('zIndex must be a finite number');
  }
  if (
    typeof bleedPadding !== 'number' ||
    !Number.isFinite(bleedPadding) ||
    bleedPadding < 0
  ) {
    throw new RangeError('bleedPadding must be a non-negative finite number');
  }
  if (
    typeof burstDuration !== 'number' ||
    !Number.isFinite(burstDuration) ||
    burstDuration <= 0
  ) {
    throw new RangeError('burstDuration must be a positive finite number');
  }

  // Save original inline styles for leak-free restoration on destroy
  const prevPosition = element.style.position;
  const prevOverflow = element.style.overflow;
  const prevIsolation = element.style.isolation;

  let computedPos = '';
  let computedOverflow = '';
  if (typeof globalThis.getComputedStyle === 'function') {
    try {
      const style = globalThis.getComputedStyle(element);
      computedPos = style.position;
      computedOverflow = style.overflow;
    } catch {
      // Ignore mocked environment errors
    }
  }

  if (!computedPos || computedPos === 'static') {
    element.style.position = 'relative';
  }
  if (layer === 'background' && !prevIsolation) {
    element.style.isolation = 'isolate';
  }
  if (
    overflow === 'bleed' &&
    (computedOverflow === 'hidden' || computedOverflow === 'clip')
  ) {
    element.style.overflow = 'visible';
  }

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.particleproLayer = layer;
  canvas.style.position = 'absolute';
  canvas.style.pointerEvents = 'none';
  canvas.style.display = 'block';

  if (overflow === 'bleed') {
    canvas.style.top = `-${bleedPadding}px`;
    canvas.style.left = `-${bleedPadding}px`;
    canvas.style.width = `calc(100% + ${bleedPadding * 2}px)`;
    canvas.style.height = `calc(100% + ${bleedPadding * 2}px)`;
  } else {
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.borderRadius = 'inherit';
  }

  const defaultZ =
    layer === 'background'
      ? 0
      : layer === 'border'
        ? 5
        : layer === 'foreground'
          ? 10
          : 9999;
  canvas.style.zIndex = String(zIndex ?? defaultZ);

  if (layer === 'background' && element.firstChild) {
    element.insertBefore(canvas, element.firstChild);
  } else {
    element.appendChild(canvas);
  }

  const effectiveOptions: ParticleOptions = {
    ...particleOpts,
    background:
      particleOpts.background !== undefined
        ? particleOpts.background
        : 'transparent',
    pattern:
      particleOpts.pattern !== undefined
        ? particleOpts.pattern
        : layer === 'border' && particleOpts.preset === undefined
          ? 'border-orbit'
          : particleOpts.pattern,
    autoStart:
      trigger === 'always' ? (particleOpts.autoStart ?? true) : false,
  };

  if (effectiveOptions.pattern === undefined) {
    delete effectiveOptions.pattern;
  }

  let instance: Particles;
  try {
    instance = new ParticlesCtor(canvas, effectiveOptions);
  } catch (err) {
    canvas.remove();
    element.style.position = prevPosition;
    element.style.overflow = prevOverflow;
    element.style.isolation = prevIsolation;
    throw err;
  }

  const cleanups: Array<() => void> = [];

  // Forward host pointer events to the particle instance so hover interactions work
  // even though the managed canvas has pointer-events: none.
  const onHostPointerMove = (e: PointerEvent): void => {
    if (instance.destroyed) return;
    const rect = canvas.getBoundingClientRect();
    instance.setPointer([e.clientX - rect.left, e.clientY - rect.top]);
  };
  const onHostPointerDown = (e: PointerEvent): void => {
    if (instance.destroyed) return;
    const rect = canvas.getBoundingClientRect();
    instance.setPointer([e.clientX - rect.left, e.clientY - rect.top], true);
  };
  const onHostPointerLeave = (): void => {
    if (instance.destroyed) return;
    instance.setPointer(null);
  };

  element.addEventListener('pointermove', onHostPointerMove);
  element.addEventListener('pointerdown', onHostPointerDown);
  element.addEventListener('pointerleave', onHostPointerLeave);
  cleanups.push(() => {
    element.removeEventListener('pointermove', onHostPointerMove);
    element.removeEventListener('pointerdown', onHostPointerDown);
    element.removeEventListener('pointerleave', onHostPointerLeave);
  });

  // Trigger orchestration
  if (trigger === 'hover') {
    canvas.style.transition = 'opacity 220ms ease';
    canvas.style.opacity = '0';
    const onEnter = (): void => {
      if (instance.destroyed) return;
      canvas.style.opacity = '1';
      instance.start();
    };
    const onLeave = (): void => {
      if (instance.destroyed) return;
      canvas.style.opacity = '0';
      instance.pause();
    };
    element.addEventListener('pointerenter', onEnter);
    element.addEventListener('pointerleave', onLeave);
    cleanups.push(() => {
      element.removeEventListener('pointerenter', onEnter);
      element.removeEventListener('pointerleave', onLeave);
    });
  } else if (trigger === 'focus') {
    canvas.style.transition = 'opacity 200ms ease';
    canvas.style.opacity = '0';
    const onFocusIn = (): void => {
      if (instance.destroyed) return;
      canvas.style.opacity = '1';
      instance.start();
    };
    const onFocusOut = (): void => {
      if (instance.destroyed) return;
      canvas.style.opacity = '0';
      instance.pause();
    };
    element.addEventListener('focusin', onFocusIn);
    element.addEventListener('focusout', onFocusOut);
    cleanups.push(() => {
      element.removeEventListener('focusin', onFocusIn);
      element.removeEventListener('focusout', onFocusOut);
    });
  } else if (trigger === 'click') {
    canvas.style.transition = 'opacity 180ms ease';
    canvas.style.opacity = '0';
    let clickTimer: ReturnType<typeof setTimeout> | null = null;
    const onClick = (): void => {
      if (instance.destroyed) return;
      if (clickTimer !== null) {
        clearTimeout(clickTimer);
      }
      canvas.style.opacity = '1';
      instance.seek(0);
      instance.start();
      clickTimer = setTimeout(() => {
        clickTimer = null;
        if (!instance.destroyed) {
          canvas.style.opacity = '0';
          instance.pause();
        }
      }, burstDuration);
    };
    element.addEventListener('click', onClick);
    cleanups.push(() => {
      element.removeEventListener('click', onClick);
      if (clickTimer !== null) {
        clearTimeout(clickTimer);
        clickTimer = null;
      }
    });
  } else if (trigger === 'visible') {
    if (typeof IntersectionObserver === 'function') {
      const io = new IntersectionObserver((entries) => {
        const entry = entries[entries.length - 1];
        if (!entry || instance.destroyed) return;
        if (entry.isIntersecting) {
          instance.start();
        } else {
          instance.pause();
        }
      });
      io.observe(element);
      cleanups.push(() => io.disconnect());
    } else {
      instance.start();
    }
  } else if (trigger === 'scroll') {
    let scrollTimer: ReturnType<typeof setTimeout> | null = null;
    const onScroll = (): void => {
      if (instance.destroyed) return;
      instance.start();
      if (scrollTimer !== null) {
        clearTimeout(scrollTimer);
      }
      scrollTimer = setTimeout(() => {
        scrollTimer = null;
        if (!instance.destroyed) {
          instance.pause();
        }
      }, 180);
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('scroll', onScroll, { passive: true });
      cleanups.push(() => {
        window.removeEventListener('scroll', onScroll);
        if (scrollTimer !== null) {
          clearTimeout(scrollTimer);
          scrollTimer = null;
        }
      });
    }
  }

  let destroyed = false;

  const handle: AttachedParticles = {
    instance,
    element,
    canvas,
    configure(next: Partial<ParticleOptions>): AttachedParticles {
      instance.configure(next);
      return handle;
    },
    burst(burstOpts?: BurstOptions): BurstHandle {
      return triggerBurst(element, burstOpts);
    },
    start(): AttachedParticles {
      canvas.style.opacity = '1';
      instance.start();
      return handle;
    },
    pause(): AttachedParticles {
      instance.pause();
      return handle;
    },
    getMetrics(): ParticleMetrics {
      return instance.getMetrics();
    },
    destroy(): void {
      if (destroyed) return;
      destroyed = true;
      for (let i = 0; i < cleanups.length; i++) {
        cleanups[i]!();
      }
      cleanups.length = 0;
      instance.destroy();
      if (canvas.parentNode) {
        canvas.parentNode.removeChild(canvas);
      }
      element.style.position = prevPosition;
      element.style.overflow = prevOverflow;
      element.style.isolation = prevIsolation;
    },
  };

  return handle;
}

// ── Shared Fixed Viewport Burst Manager ────────────────────────────

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  rotation: number;
  vr: number;
  drag: number;
}

interface ActiveBurst {
  particles: BurstParticle[];
  shape: ParticleShape;
  opacity: number;
  glow: number;
  gravity: number;
  blendMode: GlobalCompositeOperation;
  startTime: number | null;
  lastTime: number | null;
  duration: number;
  resolve: () => void;
  finished: boolean;
}

class ViewportBurstManager {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private width = 0;
  private height = 0;
  private readonly bursts = new Set<ActiveBurst>();

  private readonly task: ScheduledTask = {
    tick: (now: number) => this.tick(now),
  };

  private readonly onResize = (): void => {
    this.resizeCanvas();
  };

  private ensureCanvas(): CanvasRenderingContext2D | null {
    if (this.ctx && this.canvas) {
      return this.ctx;
    }
    if (typeof document === 'undefined' || !document.body) {
      return null;
    }

    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.dataset.particleproBurstOverlay = 'true';
    canvas.style.position = 'fixed';
    canvas.style.inset = '0';
    canvas.style.width = '100vw';
    canvas.style.height = '100vh';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '2147483640';

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return null;
    }

    document.body.appendChild(canvas);
    this.canvas = canvas;
    this.ctx = ctx;
    this.resizeCanvas();

    if (typeof window !== 'undefined') {
      window.addEventListener('resize', this.onResize, { passive: true });
    }
    return ctx;
  }

  private resizeCanvas(): void {
    if (!this.canvas || !this.ctx || typeof window === 'undefined') {
      return;
    }
    const w = window.innerWidth || 0;
    const h = window.innerHeight || 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private teardownIfIdle(): void {
    if (this.bursts.size > 0) {
      return;
    }
    scheduler.remove(this.task);
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', this.onResize);
    }
    if (this.canvas && this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }
    this.canvas = null;
    this.ctx = null;
  }

  spawn(burst: ActiveBurst): BurstHandle {
    const ctx = this.ensureCanvas();
    if (!ctx) {
      burst.finished = true;
      burst.resolve();
      return {
        stop() {},
        promise: Promise.resolve(),
      };
    }

    const promise = new Promise<void>((resolve) => {
      burst.resolve = resolve;
    });

    const wasEmpty = this.bursts.size === 0;
    this.bursts.add(burst);
    if (wasEmpty) {
      scheduler.add(this.task);
    }

    return {
      stop: () => {
        if (!burst.finished) {
          burst.finished = true;
          this.bursts.delete(burst);
          burst.resolve();
          this.teardownIfIdle();
        }
      },
      promise,
    };
  }

  private tick(now: number): void {
    const ctx = this.ctx;
    if (!ctx) {
      this.teardownIfIdle();
      return;
    }

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.clearRect(0, 0, this.width, this.height);

    for (const burst of Array.from(this.bursts)) {
      if (burst.startTime === null) {
        burst.startTime = now;
        burst.lastTime = now;
      }

      const elapsed = now - burst.startTime;
      const dt = Math.min((now - (burst.lastTime ?? now)) / 1000, 0.05);
      burst.lastTime = now;

      const progress = Math.min(1, elapsed / burst.duration);
      if (progress >= 1) {
        burst.finished = true;
        this.bursts.delete(burst);
        burst.resolve();
        continue;
      }

      const fade = (1 - progress * progress) * burst.opacity;
      ctx.globalCompositeOperation = burst.blendMode;
      ctx.shadowBlur = burst.glow;

      const gravityPx = (420 + burst.gravity * 360) * dt;
      const parts = burst.particles;

      for (let i = 0; i < parts.length; i++) {
        const p = parts[i]!;
        const damp = Math.pow(p.drag, dt * 60);
        p.vx *= damp;
        p.vy = p.vy * damp + gravityPx;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.vr * dt;

        ctx.globalAlpha = Math.max(0, fade);
        if (burst.glow > 0) {
          ctx.shadowColor = p.color;
        }
        drawParticleShape(
          ctx,
          burst.shape,
          p.x,
          p.y,
          p.radius * (1 - progress * 0.25),
          p.rotation,
          p.color
        );
      }
    }

    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    if (this.bursts.size === 0) {
      this.teardownIfIdle();
    }
  }
}

const burstManager = new ViewportBurstManager();

/**
 * Triggers a one-shot celebratory or micro-interaction particle burst at an element or
 * viewport `{ x, y }` coordinate using a shared, auto-cleaning fixed overlay canvas.
 */
export function triggerBurst(
  targetOrPoint: string | HTMLElement | { x: number; y: number },
  options: BurstOptions = {}
): BurstHandle {
  if (options === null || typeof options !== 'object' || Array.isArray(options)) {
    throw new TypeError('Burst options must be a plain object');
  }

  const { duration = 1100, origin, ...rest } = options;

  if (typeof duration !== 'number' || !Number.isFinite(duration) || duration <= 0) {
    throw new RangeError('duration must be a positive finite number');
  }

  let resolvedOrigin: { x: number; y: number };
  let styleElement: Element | null = null;

  if (origin) {
    if (
      typeof origin.x !== 'number' ||
      typeof origin.y !== 'number' ||
      !Number.isFinite(origin.x) ||
      !Number.isFinite(origin.y)
    ) {
      throw new RangeError('origin.x and origin.y must be finite numbers');
    }
    resolvedOrigin = { x: origin.x, y: origin.y };
  } else if (typeof targetOrPoint === 'string') {
    const el =
      typeof document !== 'undefined'
        ? document.querySelector(targetOrPoint)
        : null;
    if (!el) {
      throw new TypeError(`Burst target selector not found: ${targetOrPoint}`);
    }
    styleElement = el;
    const rect = el.getBoundingClientRect();
    resolvedOrigin = {
      x: rect.left + rect.width * 0.5,
      y: rect.top + rect.height * 0.5,
    };
  } else if (
    targetOrPoint &&
    typeof (targetOrPoint as Element).getBoundingClientRect === 'function'
  ) {
    styleElement = targetOrPoint as Element;
    const rect = (targetOrPoint as Element).getBoundingClientRect();
    resolvedOrigin = {
      x: rect.left + rect.width * 0.5,
      y: rect.top + rect.height * 0.5,
    };
  } else if (
    targetOrPoint &&
    typeof targetOrPoint === 'object' &&
    'x' in targetOrPoint &&
    'y' in targetOrPoint &&
    typeof targetOrPoint.x === 'number' &&
    typeof targetOrPoint.y === 'number' &&
    Number.isFinite(targetOrPoint.x) &&
    Number.isFinite(targetOrPoint.y)
  ) {
    resolvedOrigin = { x: targetOrPoint.x, y: targetOrPoint.y };
  } else {
    throw new TypeError(
      'Provide a target element, CSS selector, or { x, y } point'
    );
  }

  const normalized = normalizeOptions({
    count: 36,
    size: 4,
    speed: 1,
    shape: 'confetti',
    background: 'transparent',
    ...rest,
  });

  // Honor prefers-reduced-motion cleanly
  const prefersReduced =
    normalized.respectReducedMotion &&
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReduced || normalized.count === 0) {
    return {
      stop() {},
      promise: Promise.resolve(),
    };
  }

  const palette = resolvePalette(normalized.colors, styleElement);
  const rng = createRng(normalized.seed);
  const speedScale = 260 * normalized.speed * normalized.spread;
  const particles: BurstParticle[] = new Array(normalized.count);

  for (let i = 0; i < normalized.count; i++) {
    const angle = rng() * TAU;
    const velocity = (0.35 + rng() * 0.85) * speedScale;
    const sizeMult = Math.max(
      0.2,
      1 + (rng() - 0.5) * 2 * normalized.sizeVariation
    );
    particles[i] = {
      x: resolvedOrigin.x,
      y: resolvedOrigin.y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity - 80 * normalized.speed,
      radius: Math.max(0.5, normalized.size * sizeMult),
      color: palette[Math.floor(rng() * palette.length)] ?? '#ffffff',
      rotation: rng() * TAU,
      vr: (rng() - 0.5) * 10,
      drag: 0.94 + rng() * 0.03,
    };
  }

  const burst: ActiveBurst = {
    particles,
    shape: normalized.shape,
    opacity: normalized.opacity,
    glow: normalized.glow,
    gravity: normalized.gravity,
    blendMode: normalized.blendMode,
    startTime: null,
    lastTime: null,
    duration,
    resolve: () => {},
    finished: false,
  };

  return burstManager.spawn(burst);
}
