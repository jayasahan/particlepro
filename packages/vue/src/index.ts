import {
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type PropType,
  type Ref,
  type ShallowRef,
} from 'vue';
import {
  Particles,
  attachParticles,
  registerPresets,
  triggerBurst,
  triggerTextBurst,
  type AttachLayer,
  type AttachOptions,
  type AttachTrigger,
  type AttachedParticles,
  type BurstHandle,
  type BurstOptions,
  type OverflowMode,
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

type InternalController =
  | { kind: 'attached'; handle: AttachedParticles }
  | { kind: 'canvas'; instance: Particles; canvas: HTMLCanvasElement };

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

function isCanvasElement(el: HTMLElement): el is HTMLCanvasElement {
  return (
    typeof HTMLCanvasElement !== 'undefined' && el instanceof HTMLCanvasElement
  );
}

function isHtmlElement(value: unknown): value is HTMLElement {
  return (
    typeof HTMLElement !== 'undefined' && value instanceof HTMLElement
  );
}

function getStructuralSignature(opts: AttachOptions): string {
  return JSON.stringify([
    opts.layer ?? null,
    opts.trigger ?? null,
    opts.overflow ?? null,
    opts.zIndex ?? null,
    opts.bleedPadding ?? null,
    opts.burstDuration ?? null,
  ]);
}

export interface UseParticlesReturn {
  readonly instance: ShallowRef<Particles | null>;
  start: () => void;
  pause: () => void;
  configure: (options: Partial<ParticleOptions>) => void;
  burst: (options?: BurstOptions) => BurstHandle;
  getMetrics: () => ParticleMetrics | null;
}

/**
 * Vue 3 composable that attaches particles to a template ref (`button`, `div`,
 * `section`, `canvas`, etc.) with reactive option updates and automatic unmount
 * cleanup. SSR-safe for Nuxt 3.
 */
export function useParticles<T extends HTMLElement = HTMLElement>(
  targetRef: Ref<T | null>,
  optionsSource: MaybeRefOrGetter<AttachOptions> = {}
): UseParticlesReturn {
  const instance = shallowRef<Particles | null>(null);
  let controller: InternalController | null = null;
  let lastStructuralSig = '';

  const destroyController = (): void => {
    if (!controller) return;
    if (controller.kind === 'attached') {
      controller.handle.destroy();
    } else {
      controller.instance.destroy();
    }
    controller = null;
    instance.value = null;
  };

  const mountController = (): void => {
    if (typeof window === 'undefined') return;
    const el = targetRef.value;
    if (!el) return;

    destroyController();
    ensurePresetsRegistered();

    const opts = toValue(optionsSource) ?? {};
    lastStructuralSig = getStructuralSignature(opts);

    if (isCanvasElement(el)) {
      const engine = new Particles(el, extractParticleOptions(opts));
      controller = { kind: 'canvas', instance: engine, canvas: el };
      instance.value = engine;
    } else {
      const handle = attachParticles(el, opts);
      controller = { kind: 'attached', handle };
      instance.value = handle.instance;
    }
  };

  onMounted(() => {
    mountController();
  });

  watch(targetRef, (nextEl) => {
    if (!nextEl) {
      destroyController();
    } else {
      mountController();
    }
  });

  watch(
    () => toValue(optionsSource),
    (nextOpts) => {
      if (typeof window === 'undefined') return;
      const resolved = nextOpts ?? {};
      if (!controller) {
        if (targetRef.value) {
          mountController();
        }
        return;
      }

      const nextSig = getStructuralSignature(resolved);
      if (nextSig !== lastStructuralSig) {
        mountController();
        return;
      }

      const particleOpts = extractParticleOptions(resolved);
      if (controller.kind === 'attached') {
        controller.handle.configure(particleOpts);
      } else {
        controller.instance.configure(particleOpts);
      }
    },
    { deep: true }
  );

  onBeforeUnmount(() => {
    destroyController();
  });

  const start = (): void => {
    if (!controller) return;
    if (controller.kind === 'attached') controller.handle.start();
    else controller.instance.start();
  };

  const pause = (): void => {
    if (!controller) return;
    if (controller.kind === 'attached') controller.handle.pause();
    else controller.instance.pause();
  };

  const configure = (next: Partial<ParticleOptions>): void => {
    if (!controller) return;
    if (controller.kind === 'attached') controller.handle.configure(next);
    else controller.instance.configure(next);
  };

  const burst = (burstOpts?: BurstOptions): BurstHandle => {
    if (typeof window === 'undefined') return NOOP_BURST_HANDLE;
    ensurePresetsRegistered();
    if (controller?.kind === 'attached') {
      return controller.handle.burst(burstOpts);
    }
    if (targetRef.value) {
      return triggerBurst(targetRef.value, burstOpts);
    }
    return NOOP_BURST_HANDLE;
  };

  const getMetrics = (): ParticleMetrics | null => {
    if (!controller) return null;
    return controller.kind === 'attached'
      ? controller.handle.getMetrics()
      : controller.instance.getMetrics();
  };

  return {
    instance,
    start,
    pause,
    configure,
    burst,
    getMetrics,
  };
}

export type VueParticleBurstTarget =
  | string
  | HTMLElement
  | Ref<HTMLElement | null>
  | { x: number; y: number }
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

function isVueRef(value: unknown): value is Ref<HTMLElement | null> {
  return typeof value === 'object' && value !== null && 'value' in value;
}

function resolveBurstTarget(
  targetOrEvent?: VueParticleBurstTarget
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

  if (isVueRef(targetOrEvent)) {
    return targetOrEvent.value ?? null;
  }

  if (isPointObject(targetOrEvent)) {
    return targetOrEvent;
  }

  if (typeof targetOrEvent === 'object' && targetOrEvent !== null) {
    const maybeEvent = targetOrEvent as {
      clientX?: unknown;
      clientY?: unknown;
      currentTarget?: unknown;
      target?: unknown;
    };

    const hasCoords =
      typeof maybeEvent.clientX === 'number' &&
      typeof maybeEvent.clientY === 'number' &&
      Number.isFinite(maybeEvent.clientX) &&
      Number.isFinite(maybeEvent.clientY) &&
      (maybeEvent.clientX !== 0 || maybeEvent.clientY !== 0);

    if (hasCoords) {
      return {
        x: maybeEvent.clientX as number,
        y: maybeEvent.clientY as number,
      };
    }

    if (isHtmlElement(maybeEvent.currentTarget)) {
      return maybeEvent.currentTarget;
    }

    if (isHtmlElement(maybeEvent.target)) {
      return maybeEvent.target;
    }
  }

  return {
    x: (window.innerWidth || 0) * 0.5,
    y: (window.innerHeight || 0) * 0.5,
  };
}

/**
 * Vue 3 composable returning a burst trigger helper usable directly in template
 * `@click="burst"` handlers or with template refs / coordinates. SSR-safe.
 */
export function useParticleBurst(
  defaultOptions?: MaybeRefOrGetter<BurstOptions>
): (
  targetOrEvent?: VueParticleBurstTarget,
  overrides?: BurstOptions
) => BurstHandle {
  return (
    targetOrEvent?: VueParticleBurstTarget,
    overrides?: BurstOptions
  ): BurstHandle => {
    if (typeof window === 'undefined') return NOOP_BURST_HANDLE;
    ensurePresetsRegistered();
    const resolved = resolveBurstTarget(targetOrEvent);
    if (!resolved) return NOOP_BURST_HANDLE;
    const base = defaultOptions !== undefined ? toValue(defaultOptions) : {};
    return triggerBurst(resolved, {
      ...base,
      ...overrides,
    });
  };
}

/**
 * Vue 3 composable returning a choreographed text-firework burst helper usable
 * directly in template `@click="burstText"` handlers or programmatically with
 * template refs / coordinates. SSR-safe.
 */
export function useParticleTextBurst(
  defaultText: MaybeRefOrGetter<string> = 'BOOM!',
  defaultOptions?: MaybeRefOrGetter<TextBurstOptions>
): (
  targetOrEvent?: VueParticleBurstTarget,
  textOrOverrides?: string | TextBurstOptions,
  overrides?: TextBurstOptions
) => BurstHandle {
  return (
    targetOrEvent?: VueParticleBurstTarget,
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
        : toValue(defaultText);
    const base = defaultOptions !== undefined ? toValue(defaultOptions) : {};
    const extraOpts =
      typeof textOrOverrides === 'object' && textOrOverrides !== null
        ? textOrOverrides
        : overrides;
    return triggerTextBurst(resolved, text, {
      ...base,
      ...extraOpts,
    });
  };
}

/**
 * Vue 3 `<ParticlePro>` component supporting default `<slot />`, reactive
 * `preset`/`options`/`layer`/`trigger`/`overflow` props, and exposed imperative
 * methods (`start`, `pause`, `configure`, `burst`, `getMetrics`, `instance`).
 */
export const ParticlePro = defineComponent({
  name: 'ParticlePro',
  props: {
    preset: {
      type: String,
      default: undefined,
    },
    options: {
      type: Object as PropType<AttachOptions>,
      default: undefined,
    },
    layer: {
      type: String as PropType<AttachLayer>,
      default: undefined,
    },
    trigger: {
      type: String as PropType<AttachTrigger>,
      default: undefined,
    },
    overflow: {
      type: String as PropType<OverflowMode>,
      default: undefined,
    },
    zIndex: {
      type: Number,
      default: undefined,
    },
    bleedPadding: {
      type: Number,
      default: undefined,
    },
    burstDuration: {
      type: Number,
      default: undefined,
    },
    as: {
      type: String,
      default: 'div',
    },
  },
  emits: {
    ready: (_instance: Particles) => true,
  },
  setup(props, { slots, expose, emit }) {
    const hostRef = ref<HTMLElement | null>(null);

    const resolveAttachOptions = (): AttachOptions => ({
      ...(props.options ?? {}),
      ...(props.preset !== undefined ? { preset: props.preset } : {}),
      ...(props.layer !== undefined ? { layer: props.layer } : {}),
      ...(props.trigger !== undefined ? { trigger: props.trigger } : {}),
      ...(props.overflow !== undefined ? { overflow: props.overflow } : {}),
      ...(props.zIndex !== undefined ? { zIndex: props.zIndex } : {}),
      ...(props.bleedPadding !== undefined
        ? { bleedPadding: props.bleedPadding }
        : {}),
      ...(props.burstDuration !== undefined
        ? { burstDuration: props.burstDuration }
        : {}),
    });

    const api = useParticles(hostRef, resolveAttachOptions);

    watch(api.instance, (engine) => {
      if (engine) {
        emit('ready', engine);
      }
    });

    expose({
      start: api.start,
      pause: api.pause,
      configure: api.configure,
      burst: api.burst,
      getMetrics: api.getMetrics,
      instance: api.instance,
    });

    return () =>
      h(
        props.as,
        {
          ref: hostRef,
          style: props.as === 'canvas' ? undefined : { position: 'relative' },
        },
        props.as === 'canvas' ? undefined : slots.default?.()
      );
  },
});
