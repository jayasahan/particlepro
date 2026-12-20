import {
  Particles,
  registerPresets,
  triggerBurst,
  triggerTextBurst,
  type AttachLayer,
  type AttachTrigger,
  type BurstHandle,
  type BurstOptions,
  type ParticleMetrics,
  type ParticleOptions,
  type TextBurstOptions,
} from '@particlepro/core';
import { presetOptionsMap } from '@particlepro/presets';
import { parseElementAttributes } from './parse';

let presetsRegistered = false;

export function ensurePresetsRegistered(): void {
  if (presetsRegistered) return;
  presetsRegistered = true;
  registerPresets(presetOptionsMap);
}

export const PARTICLE_PRO_ATTRIBUTES = [
  'preset',
  'pattern',
  'design-style',
  'shape',
  'count',
  'speed',
  'size',
  'opacity',
  'colors',
  'background',
  'blend-mode',
  'glow',
  'trail',
  'links',
  'spread',
  'rotation',
  'perspective',
  'interaction',
  'interaction-mode',
  'interaction-strength',
  'renderer',
  'text',
  'text-font',
  'text-weight',
  'text-mode',
  'text-spring',
  'text-interval',
  'shape-target',
  'shape-path',
  'shape-mode',
  'text-depth',
  'tilt-x',
  'morph-sequence',
  'morph-progress',
  'emojis',
  'seed',
  'paused',
  'respect-reduced-motion',
  'layer',
  'trigger',
] as const;

const SHADOW_STYLES = `
:host {
  display: block;
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  isolation: isolate;
}
canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  pointer-events: none;
  z-index: -1;
}
:host([layer="border"]) canvas {
  z-index: 5;
}
:host([layer="foreground"]) canvas {
  z-index: 10;
}
:host([layer="overlay"]) canvas {
  z-index: 9999;
}
`;

// SSR-safe base class: never accesses global HTMLElement when imported in Node.js
const BaseHTMLElement: typeof HTMLElement =
  typeof HTMLElement !== 'undefined'
    ? HTMLElement
    : (class {} as unknown as typeof HTMLElement);

export class ParticleProElement extends BaseHTMLElement {
  static get observedAttributes(): readonly string[] {
    return PARTICLE_PRO_ATTRIBUTES;
  }

  private _instance: Particles | null = null;
  private _canvas: HTMLCanvasElement | null = null;
  private _optionsOverride: ParticleOptions = {};
  private _mounted = false;
  private _activeTrigger: AttachTrigger = 'always';
  private _triggerCleanups: Array<() => void> = [];
  private _pointerCleanups: Array<() => void> = [];

  constructor() {
    super();
    if (typeof this.attachShadow === 'function') {
      this.ensureShadow();
    }
  }

  private ensureShadow(): HTMLCanvasElement | null {
    if (this._canvas) return this._canvas;
    if (typeof document === 'undefined' || typeof this.attachShadow !== 'function') {
      return null;
    }

    const root = this.shadowRoot ?? this.attachShadow({ mode: 'open' });
    const existingCanvas = root.querySelector('canvas');
    if (existingCanvas) {
      this._canvas = existingCanvas;
      return existingCanvas;
    }

    const style = document.createElement('style');
    style.textContent = SHADOW_STYLES;

    const canvas = document.createElement('canvas');
    canvas.setAttribute('part', 'canvas');
    canvas.setAttribute('aria-hidden', 'true');

    const slot = document.createElement('slot');

    root.appendChild(style);
    root.appendChild(canvas);
    root.appendChild(slot);

    this._canvas = canvas;
    return canvas;
  }

  private buildMergedOptions(): {
    particleOptions: ParticleOptions;
    paused: boolean;
    layer: AttachLayer;
    trigger: AttachTrigger;
  } {
    const attrParsed = parseElementAttributes(this);
    const {
      paused = false,
      layer = 'background',
      trigger = 'always',
      ...attrParticleOpts
    } = attrParsed;

    const merged: ParticleOptions = {
      background: 'transparent',
      ...attrParticleOpts,
      ...this._optionsOverride,
    };

    if (
      layer === 'border' &&
      merged.pattern === undefined &&
      merged.preset === undefined
    ) {
      merged.pattern = 'border-orbit';
    }

    merged.autoStart =
      paused || trigger !== 'always' ? false : (merged.autoStart ?? true);

    return { particleOptions: merged, paused, layer, trigger };
  }

  private bindPointerForwarding(): void {
    this.unbindPointerForwarding();
    if (!this._canvas || !this._instance) return;

    const onPointerMove = (e: PointerEvent): void => {
      if (!this._instance || this._instance.destroyed || !this._canvas) return;
      const rect = this._canvas.getBoundingClientRect();
      this._instance.setPointer([e.clientX - rect.left, e.clientY - rect.top]);
    };
    const onPointerDown = (e: PointerEvent): void => {
      if (!this._instance || this._instance.destroyed || !this._canvas) return;
      const rect = this._canvas.getBoundingClientRect();
      this._instance.setPointer([e.clientX - rect.left, e.clientY - rect.top], true);
    };
    const onPointerLeave = (): void => {
      if (!this._instance || this._instance.destroyed) return;
      this._instance.setPointer(null);
    };

    this.addEventListener('pointermove', onPointerMove);
    this.addEventListener('pointerdown', onPointerDown);
    this.addEventListener('pointerleave', onPointerLeave);

    this._pointerCleanups.push(() => {
      this.removeEventListener('pointermove', onPointerMove);
      this.removeEventListener('pointerdown', onPointerDown);
      this.removeEventListener('pointerleave', onPointerLeave);
    });
  }

  private unbindPointerForwarding(): void {
    for (let i = 0; i < this._pointerCleanups.length; i += 1) {
      this._pointerCleanups[i]!();
    }
    this._pointerCleanups.length = 0;
  }

  private bindTrigger(trigger: AttachTrigger, paused: boolean): void {
    this.unbindTrigger();
    this._activeTrigger = trigger;

    const canvas = this._canvas;
    const instance = this._instance;
    if (!canvas || !instance) return;

    canvas.style.transition = '';
    canvas.style.opacity = '1';

    if (paused) {
      instance.pause();
      return;
    }

    if (trigger === 'always') {
      instance.start();
      return;
    }

    if (trigger === 'hover') {
      canvas.style.transition = 'opacity 220ms ease';
      canvas.style.opacity = '0';
      instance.pause();
      const onEnter = (): void => {
        if (!this._instance || this._instance.destroyed) return;
        canvas.style.opacity = '1';
        this._instance.start();
      };
      const onLeave = (): void => {
        if (!this._instance || this._instance.destroyed) return;
        canvas.style.opacity = '0';
        this._instance.pause();
      };
      this.addEventListener('pointerenter', onEnter);
      this.addEventListener('pointerleave', onLeave);
      this._triggerCleanups.push(() => {
        this.removeEventListener('pointerenter', onEnter);
        this.removeEventListener('pointerleave', onLeave);
      });
    } else if (trigger === 'focus') {
      canvas.style.transition = 'opacity 200ms ease';
      canvas.style.opacity = '0';
      instance.pause();
      const onFocusIn = (): void => {
        if (!this._instance || this._instance.destroyed) return;
        canvas.style.opacity = '1';
        this._instance.start();
      };
      const onFocusOut = (): void => {
        if (!this._instance || this._instance.destroyed) return;
        canvas.style.opacity = '0';
        this._instance.pause();
      };
      this.addEventListener('focusin', onFocusIn);
      this.addEventListener('focusout', onFocusOut);
      this._triggerCleanups.push(() => {
        this.removeEventListener('focusin', onFocusIn);
        this.removeEventListener('focusout', onFocusOut);
      });
    } else if (trigger === 'click') {
      canvas.style.transition = 'opacity 180ms ease';
      canvas.style.opacity = '0';
      instance.pause();
      let timer: ReturnType<typeof setTimeout> | null = null;
      const onClick = (): void => {
        if (!this._instance || this._instance.destroyed) return;
        if (timer !== null) clearTimeout(timer);
        canvas.style.opacity = '1';
        this._instance.seek(0);
        this._instance.start();
        timer = setTimeout(() => {
          timer = null;
          if (this._instance && !this._instance.destroyed) {
            canvas.style.opacity = '0';
            this._instance.pause();
          }
        }, 900);
      };
      this.addEventListener('click', onClick);
      this._triggerCleanups.push(() => {
        this.removeEventListener('click', onClick);
        if (timer !== null) {
          clearTimeout(timer);
          timer = null;
        }
      });
    } else if (trigger === 'visible') {
      if (typeof IntersectionObserver === 'function') {
        instance.pause();
        const io = new IntersectionObserver((entries) => {
          const entry = entries[entries.length - 1];
          if (!entry || !this._instance || this._instance.destroyed) return;
          if (entry.isIntersecting) {
            this._instance.start();
          } else {
            this._instance.pause();
          }
        });
        io.observe(this);
        this._triggerCleanups.push(() => io.disconnect());
      } else {
        instance.start();
      }
    } else if (trigger === 'scroll') {
      instance.pause();
      let timer: ReturnType<typeof setTimeout> | null = null;
      const onScroll = (): void => {
        if (!this._instance || this._instance.destroyed) return;
        this._instance.start();
        if (timer !== null) clearTimeout(timer);
        timer = setTimeout(() => {
          timer = null;
          if (this._instance && !this._instance.destroyed) {
            this._instance.pause();
          }
        }, 180);
      };
      if (typeof window !== 'undefined') {
        window.addEventListener('scroll', onScroll, { passive: true });
        this._triggerCleanups.push(() => {
          window.removeEventListener('scroll', onScroll);
          if (timer !== null) {
            clearTimeout(timer);
            timer = null;
          }
        });
      }
    }
  }

  private unbindTrigger(): void {
    for (let i = 0; i < this._triggerCleanups.length; i += 1) {
      this._triggerCleanups[i]!();
    }
    this._triggerCleanups.length = 0;
  }

  connectedCallback(): void {
    if (this._mounted) return;
    ensurePresetsRegistered();
    const canvas = this.ensureShadow();
    if (!canvas) return;

    this._mounted = true;
    const { particleOptions, paused, trigger } = this.buildMergedOptions();
    this._instance = new Particles(canvas, particleOptions);
    this.bindPointerForwarding();
    this.bindTrigger(trigger, paused);
  }

  disconnectedCallback(): void {
    this._mounted = false;
    this.unbindTrigger();
    this.unbindPointerForwarding();
    if (this._instance) {
      this._instance.destroy();
      this._instance = null;
    }
  }

  attributeChangedCallback(
    name: string,
    oldValue: string | null,
    newValue: string | null
  ): void {
    if (oldValue === newValue || !this._mounted || !this._instance) return;

    const { particleOptions, paused, trigger } = this.buildMergedOptions();
    this._instance.configure(particleOptions);

    if (name === 'trigger' || name === 'paused' || trigger !== this._activeTrigger) {
      this.bindTrigger(trigger, paused);
    }
  }

  get options(): ParticleOptions {
    if (this._instance) {
      return { ...this._instance.options };
    }
    return this.buildMergedOptions().particleOptions;
  }

  set options(value: ParticleOptions) {
    this._optionsOverride = value ? { ...value } : {};
    if (this._mounted && this._instance) {
      const { particleOptions, paused, trigger } = this.buildMergedOptions();
      this._instance.configure(particleOptions);
      if (paused) {
        this._instance.pause();
      } else if (trigger === 'always' && particleOptions.autoStart !== false) {
        this._instance.start();
      }
    }
  }

  get instance(): Particles | null {
    return this._instance;
  }

  start(): this {
    if (this._canvas) {
      this._canvas.style.opacity = '1';
    }
    this._instance?.start();
    return this;
  }

  pause(): this {
    this._instance?.pause();
    return this;
  }

  configure(options: ParticleOptions): this {
    this._optionsOverride = { ...this._optionsOverride, ...options };
    if (this._instance) {
      this._instance.configure(options);
    }
    return this;
  }

  burst(options?: BurstOptions): BurstHandle {
    ensurePresetsRegistered();
    return triggerBurst(this, options);
  }

  burstText(text: string, options?: TextBurstOptions): BurstHandle {
    ensurePresetsRegistered();
    return triggerTextBurst(this, text, options);
  }

  getMetrics(): ParticleMetrics | null {
    return this._instance ? this._instance.getMetrics() : null;
  }
}

/**
 * Idempotently defines the `<particle-pro>` custom element in browser environments.
 * Safe no-op in SSR / Node.js runtimes.
 */
const CUSTOM_ELEMENT_NAME_RE = /^[a-z][a-z0-9._-]*-[a-z0-9._-]*$/;

export function defineParticleElement(tagName = 'particle-pro'): boolean {
  if (typeof window === 'undefined' || typeof customElements === 'undefined') {
    return false;
  }
  if (!CUSTOM_ELEMENT_NAME_RE.test(tagName)) {
    throw new TypeError(`Invalid custom element tag name: ${tagName}`);
  }
  if (!customElements.get(tagName)) {
    customElements.define(tagName, ParticleProElement);
  }
  return true;
}
