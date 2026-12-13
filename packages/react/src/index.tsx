'use client';

import {
  createElement,
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type JSX as ReactJSX,
  type ReactNode,
  type RefObject,
  type SyntheticEvent,
} from 'react';
import {
  Particles as ParticleEngine,
  attachParticles,
  registerPresets,
  triggerBurst,
  triggerTextBurst,
  type AttachOptions,
  type AttachedParticles,
  type BurstHandle,
  type BurstOptions,
  type DesignStyle,
  type ParticleMetrics,
  type ParticleOptions,
  type TextBurstOptions,
} from '@particlepro/core';
import { presetOptionsMap } from '@particlepro/presets';

let presetsRegistered = false;

function ensurePresetsRegistered(): void {
  if (presetsRegistered) return;
  presetsRegistered = true;
  registerPresets(presetOptionsMap);
}

const NOOP_BURST_HANDLE: BurstHandle = {
  stop() {},
  promise: Promise.resolve(),
};

export interface ParticlesHandle {
  start: () => void;
  pause: () => void;
  configure: (options: Partial<ParticleOptions>) => void;
  burst: (options?: BurstOptions) => BurstHandle;
  getMetrics: () => ParticleMetrics | null;
  readonly instance: ParticleEngine | null;
}

export type ParticlesElementTag = keyof ReactJSX.IntrinsicElements;

export interface ParticlesProps extends Omit<AttachOptions, 'style'> {
  /** Optional options object; direct props override fields inside `options`. */
  options?: AttachOptions;
  /** Visual design language / artistic rendering method (maps to `options.style`). */
  designStyle?: DesignStyle;
  /** Wrapper HTML element tag (defaults to `'div'`). */
  as?: ParticlesElementTag;
  /** Additional CSS class name for the wrapper element. */
  className?: string;
  /** Inline styles for the wrapper element. */
  style?: CSSProperties;
  /** Optional element ID. */
  id?: string;
  /** Slotted content rendered inside the particle host container. */
  children?: ReactNode;
  /** Invoked once the underlying `Particles` engine instance is mounted. */
  onReady?: (instance: ParticleEngine) => void;
  /** Periodically invoked with live FPS and particle telemetry while mounted. */
  onMetrics?: (metrics: ParticleMetrics) => void;
  /** Polling interval in milliseconds for `onMetrics` (default `500`). */
  metricsInterval?: number;
}

type InternalController =
  | { kind: 'attached'; handle: AttachedParticles }
  | { kind: 'canvas'; instance: ParticleEngine; canvas: HTMLCanvasElement };

function extractParticleOptions(opts: AttachOptions): ParticleOptions {
  const {
    layer: _layer,
    trigger: _trigger,
    overflow: _overflow,
    zIndex: _zIndex,
    bleedPadding: _bleedPadding,
    burstDuration: _burstDuration,
    ...particleOpts
  } = opts;
  return particleOpts;
}

function serializeOptionsKey(opts: ParticleOptions): string {
  try {
    return JSON.stringify(opts);
  } catch {
    return String(Date.now());
  }
}

function isCanvasElement(el: HTMLElement): el is HTMLCanvasElement {
  return (
    typeof HTMLCanvasElement !== 'undefined' && el instanceof HTMLCanvasElement
  );
}

/**
 * React 18/19 SSR-safe and StrictMode-safe particle container component.
 * Wraps any children with a managed background, foreground, overlay, or border
 * particle layer — or renders directly onto a `<canvas>` when `as="canvas"`.
 */
export const Particles = forwardRef<ParticlesHandle, ParticlesProps>(
  function Particles(props, forwardedRef) {
    const {
      options: optionsProp,
      as = 'div',
      className,
      style,
      id,
      children,
      onReady,
      onMetrics,
      metricsInterval = 500,
      layer,
      trigger,
      overflow,
      zIndex,
      bleedPadding,
      burstDuration,
      preset,
      pattern,
      designStyle,
      shape,
      count,
      speed,
      size,
      sizeVariation,
      opacity,
      colors,
      background,
      blendMode,
      glow,
      trail,
      links,
      gravity,
      turbulence,
      spread,
      rotation,
      perspective,
      interaction,
      interactionMode,
      interactionStrength,
      pixelRatio,
      seed,
      respectReducedMotion,
      autoPauseOffscreen,
      adaptiveFps,
      maxFps,
      renderer,
      text,
      textFont,
      textWeight,
      textMode,
      textSpring,
      textInterval,
      shapeTarget,
      shapePath,
      shapeMode,
      textDepth,
      tiltX,
      morphSequence,
      morphProgress,
      emojis,
      autoStart,
    } = props;

    const hostRef = useRef<HTMLElement | null>(null);
    const controllerRef = useRef<InternalController | null>(null);
    const [instanceState, setInstanceState] = useState<ParticleEngine | null>(
      null
    );

    const onReadyRef = useRef(onReady);
    onReadyRef.current = onReady;
    const onMetricsRef = useRef(onMetrics);
    onMetricsRef.current = onMetrics;

    const resolvedLayer = layer ?? optionsProp?.layer;
    const resolvedTrigger = trigger ?? optionsProp?.trigger;
    const resolvedOverflow = overflow ?? optionsProp?.overflow;
    const resolvedZIndex = zIndex ?? optionsProp?.zIndex;
    const resolvedBleedPadding = bleedPadding ?? optionsProp?.bleedPadding;
    const resolvedBurstDuration = burstDuration ?? optionsProp?.burstDuration;

    const mergedParticleOptions = useMemo<ParticleOptions>(() => {
      const base = optionsProp ? extractParticleOptions(optionsProp) : {};
      const overrides: ParticleOptions = {};

      if (preset !== undefined) overrides.preset = preset;
      if (pattern !== undefined) overrides.pattern = pattern;
      if (designStyle !== undefined) overrides.style = designStyle;
      if (shape !== undefined) overrides.shape = shape;
      if (count !== undefined) overrides.count = count;
      if (speed !== undefined) overrides.speed = speed;
      if (size !== undefined) overrides.size = size;
      if (sizeVariation !== undefined) overrides.sizeVariation = sizeVariation;
      if (opacity !== undefined) overrides.opacity = opacity;
      if (colors !== undefined) overrides.colors = colors;
      if (background !== undefined) overrides.background = background;
      if (blendMode !== undefined) overrides.blendMode = blendMode;
      if (glow !== undefined) overrides.glow = glow;
      if (trail !== undefined) overrides.trail = trail;
      if (links !== undefined) overrides.links = links;
      if (gravity !== undefined) overrides.gravity = gravity;
      if (turbulence !== undefined) overrides.turbulence = turbulence;
      if (spread !== undefined) overrides.spread = spread;
      if (rotation !== undefined) overrides.rotation = rotation;
      if (perspective !== undefined) overrides.perspective = perspective;
      if (interaction !== undefined) overrides.interaction = interaction;
      if (interactionMode !== undefined)
        overrides.interactionMode = interactionMode;
      if (interactionStrength !== undefined)
        overrides.interactionStrength = interactionStrength;
      if (pixelRatio !== undefined) overrides.pixelRatio = pixelRatio;
      if (seed !== undefined) overrides.seed = seed;
      if (respectReducedMotion !== undefined)
        overrides.respectReducedMotion = respectReducedMotion;
      if (autoPauseOffscreen !== undefined)
        overrides.autoPauseOffscreen = autoPauseOffscreen;
      if (adaptiveFps !== undefined) overrides.adaptiveFps = adaptiveFps;
      if (maxFps !== undefined) overrides.maxFps = maxFps;
      if (renderer !== undefined) overrides.renderer = renderer;
      if (text !== undefined) overrides.text = text;
      if (textFont !== undefined) overrides.textFont = textFont;
      if (textWeight !== undefined) overrides.textWeight = textWeight;
      if (textMode !== undefined) overrides.textMode = textMode;
      if (textSpring !== undefined) overrides.textSpring = textSpring;
      if (textInterval !== undefined) overrides.textInterval = textInterval;
      if (shapeTarget !== undefined) overrides.shapeTarget = shapeTarget;
      if (shapePath !== undefined) overrides.shapePath = shapePath;
      if (shapeMode !== undefined) overrides.shapeMode = shapeMode;
      if (textDepth !== undefined) overrides.textDepth = textDepth;
      if (tiltX !== undefined) overrides.tiltX = tiltX;
      if (morphSequence !== undefined) overrides.morphSequence = morphSequence;
      if (morphProgress !== undefined) overrides.morphProgress = morphProgress;
      if (emojis !== undefined) overrides.emojis = emojis;
      if (autoStart !== undefined) overrides.autoStart = autoStart;

      return { ...base, ...overrides };
    }, [
      optionsProp,
      preset,
      pattern,
      designStyle,
      shape,
      count,
      speed,
      size,
      sizeVariation,
      opacity,
      colors,
      background,
      blendMode,
      glow,
      trail,
      links,
      gravity,
      turbulence,
      spread,
      rotation,
      perspective,
      interaction,
      interactionMode,
      interactionStrength,
      pixelRatio,
      seed,
      respectReducedMotion,
      autoPauseOffscreen,
      adaptiveFps,
      maxFps,
      renderer,
      text,
      textFont,
      textWeight,
      textMode,
      textSpring,
      textInterval,
      shapeTarget,
      shapePath,
      shapeMode,
      textDepth,
      tiltX,
      morphSequence,
      morphProgress,
      emojis,
      autoStart,
    ]);

    const latestParticleOptionsRef = useRef(mergedParticleOptions);
    latestParticleOptionsRef.current = mergedParticleOptions;
    const optionsKey = useMemo(
      () => serializeOptionsKey(mergedParticleOptions),
      [mergedParticleOptions]
    );
    const appliedOptionsKeyRef = useRef<string | null>(null);

    // Mount / teardown only when structural wrapper or attachment configuration changes.
    useEffect(() => {
      if (typeof window === 'undefined') return undefined;
      const el = hostRef.current;
      if (!el) return undefined;

      ensurePresetsRegistered();

      let controller: InternalController;
      if (isCanvasElement(el)) {
        const instance = new ParticleEngine(
          el,
          latestParticleOptionsRef.current
        );
        controller = { kind: 'canvas', instance, canvas: el };
      } else {
        const attachOpts: AttachOptions = {
          ...latestParticleOptionsRef.current,
          ...(resolvedLayer !== undefined ? { layer: resolvedLayer } : {}),
          ...(resolvedTrigger !== undefined
            ? { trigger: resolvedTrigger }
            : {}),
          ...(resolvedOverflow !== undefined
            ? { overflow: resolvedOverflow }
            : {}),
          ...(resolvedZIndex !== undefined ? { zIndex: resolvedZIndex } : {}),
          ...(resolvedBleedPadding !== undefined
            ? { bleedPadding: resolvedBleedPadding }
            : {}),
          ...(resolvedBurstDuration !== undefined
            ? { burstDuration: resolvedBurstDuration }
            : {}),
        };
        const handle = attachParticles(el, attachOpts);
        controller = { kind: 'attached', handle };
      }

      controllerRef.current = controller;
      appliedOptionsKeyRef.current = serializeOptionsKey(
        latestParticleOptionsRef.current
      );
      const engine =
        controller.kind === 'attached'
          ? controller.handle.instance
          : controller.instance;
      setInstanceState(engine);
      onReadyRef.current?.(engine);

      return () => {
        if (controller.kind === 'attached') {
          controller.handle.destroy();
        } else {
          controller.instance.destroy();
        }
        if (controllerRef.current === controller) {
          controllerRef.current = null;
          appliedOptionsKeyRef.current = null;
        }
        setInstanceState(null);
      };
    }, [
      as,
      resolvedLayer,
      resolvedTrigger,
      resolvedOverflow,
      resolvedZIndex,
      resolvedBleedPadding,
      resolvedBurstDuration,
    ]);

    // Configure in-place on option updates without recreating the canvas.
    useEffect(() => {
      const controller = controllerRef.current;
      if (!controller || appliedOptionsKeyRef.current === optionsKey) return;
      appliedOptionsKeyRef.current = optionsKey;
      if (controller.kind === 'attached') {
        controller.handle.configure(latestParticleOptionsRef.current);
      } else {
        controller.instance.configure(latestParticleOptionsRef.current);
      }
    }, [optionsKey]);

    // Optional live metrics reporting.
    const hasMetricsCallback = typeof onMetrics === 'function';
    useEffect(() => {
      if (!hasMetricsCallback || !instanceState) return undefined;
      const interval = Math.max(50, metricsInterval);
      const timer = setInterval(() => {
        const ctrl = controllerRef.current;
        if (!ctrl) return;
        const metrics =
          ctrl.kind === 'attached'
            ? ctrl.handle.getMetrics()
            : ctrl.instance.getMetrics();
        onMetricsRef.current?.(metrics);
      }, interval);
      return () => {
        clearInterval(timer);
      };
    }, [hasMetricsCallback, instanceState, metricsInterval]);

    useImperativeHandle(
      forwardedRef,
      (): ParticlesHandle => ({
        start() {
          const ctrl = controllerRef.current;
          if (!ctrl) return;
          if (ctrl.kind === 'attached') ctrl.handle.start();
          else ctrl.instance.start();
        },
        pause() {
          const ctrl = controllerRef.current;
          if (!ctrl) return;
          if (ctrl.kind === 'attached') ctrl.handle.pause();
          else ctrl.instance.pause();
        },
        configure(next: Partial<ParticleOptions>) {
          const ctrl = controllerRef.current;
          if (!ctrl) return;
          if (ctrl.kind === 'attached') ctrl.handle.configure(next);
          else ctrl.instance.configure(next);
        },
        burst(burstOpts?: BurstOptions): BurstHandle {
          if (typeof window === 'undefined') return NOOP_BURST_HANDLE;
          ensurePresetsRegistered();
          const ctrl = controllerRef.current;
          if (ctrl?.kind === 'attached') {
            return ctrl.handle.burst(burstOpts);
          }
          if (hostRef.current) {
            return triggerBurst(hostRef.current, burstOpts);
          }
          return NOOP_BURST_HANDLE;
        },
        getMetrics(): ParticleMetrics | null {
          const ctrl = controllerRef.current;
          if (!ctrl) return null;
          return ctrl.kind === 'attached'
            ? ctrl.handle.getMetrics()
            : ctrl.instance.getMetrics();
        },
        get instance(): ParticleEngine | null {
          const ctrl = controllerRef.current;
          if (!ctrl) return null;
          return ctrl.kind === 'attached'
            ? ctrl.handle.instance
            : ctrl.instance;
        },
      }),
      []
    );

    const wrapperStyle: CSSProperties | undefined =
      as === 'canvas'
        ? style
        : {
            position: 'relative',
            ...style,
          };

    return createElement(
      as,
      {
        ref: hostRef,
        id,
        className,
        style: wrapperStyle,
      },
      as === 'canvas' ? undefined : children
    );
  }
);

/** Alias for `<Particles />` matching the `ParticlePro` brand name. */
export const ParticlePro = Particles;

/**
 * Attaches particles to any existing React element ref (`button`, `section`,
 * `div`, `canvas`, etc.) with StrictMode-safe mount/update/unmount lifecycle.
 */
export function useParticles<T extends HTMLElement = HTMLElement>(
  targetRef: RefObject<T | null>,
  options: AttachOptions = {}
): ParticlesHandle {
  const controllerRef = useRef<InternalController | null>(null);
  const [instanceState, setInstanceState] = useState<ParticleEngine | null>(
    null
  );

  const {
    layer,
    trigger,
    overflow,
    zIndex,
    bleedPadding,
    burstDuration,
  } = options;

  const particleOptionsKey = serializeOptionsKey(
    extractParticleOptions(options)
  );
  const particleOptions = useMemo(
    () => extractParticleOptions(options),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [particleOptionsKey]
  );
  const latestOptionsRef = useRef(particleOptions);
  latestOptionsRef.current = particleOptions;
  const appliedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const el = targetRef.current;
    if (!el) return undefined;

    ensurePresetsRegistered();

    let controller: InternalController;
    if (isCanvasElement(el)) {
      const instance = new ParticleEngine(el, latestOptionsRef.current);
      controller = { kind: 'canvas', instance, canvas: el };
    } else {
      const handle = attachParticles(el, {
        ...latestOptionsRef.current,
        ...(layer !== undefined ? { layer } : {}),
        ...(trigger !== undefined ? { trigger } : {}),
        ...(overflow !== undefined ? { overflow } : {}),
        ...(zIndex !== undefined ? { zIndex } : {}),
        ...(bleedPadding !== undefined ? { bleedPadding } : {}),
        ...(burstDuration !== undefined ? { burstDuration } : {}),
      });
      controller = { kind: 'attached', handle };
    }

    controllerRef.current = controller;
    appliedKeyRef.current = serializeOptionsKey(latestOptionsRef.current);
    setInstanceState(
      controller.kind === 'attached'
        ? controller.handle.instance
        : controller.instance
    );

    return () => {
      if (controller.kind === 'attached') {
        controller.handle.destroy();
      } else {
        controller.instance.destroy();
      }
      if (controllerRef.current === controller) {
        controllerRef.current = null;
        appliedKeyRef.current = null;
      }
      setInstanceState(null);
    };
  }, [
    targetRef,
    layer,
    trigger,
    overflow,
    zIndex,
    bleedPadding,
    burstDuration,
  ]);

  useEffect(() => {
    const ctrl = controllerRef.current;
    if (!ctrl || appliedKeyRef.current === particleOptionsKey) return;
    appliedKeyRef.current = particleOptionsKey;
    if (ctrl.kind === 'attached') {
      ctrl.handle.configure(particleOptions);
    } else {
      ctrl.instance.configure(particleOptions);
    }
  }, [particleOptions, particleOptionsKey]);

  const start = useCallback((): void => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    if (ctrl.kind === 'attached') ctrl.handle.start();
    else ctrl.instance.start();
  }, []);

  const pause = useCallback((): void => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    if (ctrl.kind === 'attached') ctrl.handle.pause();
    else ctrl.instance.pause();
  }, []);

  const configure = useCallback((next: Partial<ParticleOptions>): void => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    if (ctrl.kind === 'attached') ctrl.handle.configure(next);
    else ctrl.instance.configure(next);
  }, []);

  const burst = useCallback(
    (burstOpts?: BurstOptions): BurstHandle => {
      if (typeof window === 'undefined') return NOOP_BURST_HANDLE;
      ensurePresetsRegistered();
      const ctrl = controllerRef.current;
      if (ctrl?.kind === 'attached') {
        return ctrl.handle.burst(burstOpts);
      }
      if (targetRef.current) {
        return triggerBurst(targetRef.current, burstOpts);
      }
      return NOOP_BURST_HANDLE;
    },
    [targetRef]
  );

  const getMetrics = useCallback((): ParticleMetrics | null => {
    const ctrl = controllerRef.current;
    if (!ctrl) return null;
    return ctrl.kind === 'attached'
      ? ctrl.handle.getMetrics()
      : ctrl.instance.getMetrics();
  }, []);

  return useMemo<ParticlesHandle>(
    () => ({
      start,
      pause,
      configure,
      burst,
      getMetrics,
      instance: instanceState,
    }),
    [start, pause, configure, burst, getMetrics, instanceState]
  );
}

export type ParticleBurstTarget =
  | string
  | HTMLElement
  | RefObject<HTMLElement | null>
  | { x: number; y: number }
  | SyntheticEvent<HTMLElement>
  | MouseEvent
  | PointerEvent
  | Event;

function isPointObject(value: unknown): value is { x: number; y: number } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'x' in value &&
    'y' in value &&
    typeof (value as { x: unknown }).x === 'number' &&
    typeof (value as { y: unknown }).y === 'number'
  );
}

function isRefObject(value: unknown): value is RefObject<HTMLElement | null> {
  return typeof value === 'object' && value !== null && 'current' in value;
}

function isHtmlElement(value: unknown): value is HTMLElement {
  return (
    typeof HTMLElement !== 'undefined' && value instanceof HTMLElement
  );
}

function resolveBurstTarget(
  targetOrEvent?: ParticleBurstTarget
): string | HTMLElement | { x: number; y: number } | null {
  if (typeof window === 'undefined') return null;

  if (targetOrEvent === undefined) {
    return {
      x: (window.innerWidth || 0) * 0.5,
      y: (window.innerHeight || 0) * 0.5,
    };
  }

  if (typeof targetOrEvent === 'string') {
    return targetOrEvent;
  }

  if (isHtmlElement(targetOrEvent)) {
    return targetOrEvent;
  }

  if (isRefObject(targetOrEvent)) {
    return targetOrEvent.current ?? null;
  }

  if (isPointObject(targetOrEvent)) {
    return targetOrEvent;
  }

  // Handle React SyntheticEvent or native MouseEvent / PointerEvent / Event
  if (typeof targetOrEvent === 'object' && targetOrEvent !== null) {
    const maybePointer = targetOrEvent as {
      clientX?: unknown;
      clientY?: unknown;
      currentTarget?: unknown;
      target?: unknown;
    };

    const hasPointerCoords =
      typeof maybePointer.clientX === 'number' &&
      typeof maybePointer.clientY === 'number' &&
      Number.isFinite(maybePointer.clientX) &&
      Number.isFinite(maybePointer.clientY) &&
      (maybePointer.clientX !== 0 || maybePointer.clientY !== 0);

    if (hasPointerCoords) {
      return {
        x: maybePointer.clientX as number,
        y: maybePointer.clientY as number,
      };
    }

    if (isHtmlElement(maybePointer.currentTarget)) {
      return maybePointer.currentTarget;
    }

    if (isHtmlElement(maybePointer.target)) {
      return maybePointer.target;
    }
  }

  return {
    x: (window.innerWidth || 0) * 0.5,
    y: (window.innerHeight || 0) * 0.5,
  };
}

/**
 * Returns a stable burst trigger function suitable for direct attachment to
 * React event handlers (`onClick={burst}`) or programmatic calls
 * (`burst(buttonRef, { count: 48 })`).
 */
export function useParticleBurst(
  defaultOptions?: BurstOptions
): (targetOrEvent?: ParticleBurstTarget, overrides?: BurstOptions) => BurstHandle {
  const defaultsRef = useRef(defaultOptions);
  defaultsRef.current = defaultOptions;

  return useCallback(
    (
      targetOrEvent?: ParticleBurstTarget,
      overrides?: BurstOptions
    ): BurstHandle => {
      if (typeof window === 'undefined') return NOOP_BURST_HANDLE;
      ensurePresetsRegistered();
      const resolved = resolveBurstTarget(targetOrEvent);
      if (!resolved) return NOOP_BURST_HANDLE;
      const merged: BurstOptions = {
        ...defaultsRef.current,
        ...overrides,
      };
      return triggerBurst(resolved, merged);
    },
    []
  );
}

/**
 * Returns a stable text-firework burst trigger function suitable for direct
 * attachment to React event handlers (`onClick={burstText}`) or programmatic
 * calls (`burstText(buttonRef, 'SHIPPED!', { count: 320 })`).
 */
export function useParticleTextBurst(
  defaultText = 'BOOM!',
  defaultOptions?: TextBurstOptions
): (
  targetOrEvent?: ParticleBurstTarget,
  textOrOverrides?: string | TextBurstOptions,
  overrides?: TextBurstOptions
) => BurstHandle {
  const defaultTextRef = useRef(defaultText);
  defaultTextRef.current = defaultText;
  const defaultsRef = useRef(defaultOptions);
  defaultsRef.current = defaultOptions;

  return useCallback(
    (
      targetOrEvent?: ParticleBurstTarget,
      textOrOverrides?: string | TextBurstOptions,
      overrides?: TextBurstOptions
    ): BurstHandle => {
      if (typeof window === 'undefined') return NOOP_BURST_HANDLE;
      ensurePresetsRegistered();
      const resolved = resolveBurstTarget(targetOrEvent);
      if (!resolved) return NOOP_BURST_HANDLE;
      const text =
        typeof textOrOverrides === 'string'
          ? textOrOverrides
          : defaultTextRef.current;
      const extraOpts =
        typeof textOrOverrides === 'object' && textOrOverrides !== null
          ? textOrOverrides
          : overrides;
      return triggerTextBurst(resolved, text, {
        ...defaultsRef.current,
        ...extraOpts,
      });
    },
    []
  );
}
