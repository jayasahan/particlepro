import type { ActionReturn } from 'svelte/action';
import {
  Particles,
  attachParticles,
  registerPresets,
  triggerBurst,
  type AttachOptions,
  type AttachedParticles,
  type BurstOptions,
  type ParticleOptions,
} from '@particlepro/core';
import { presetOptionsMap } from '@particlepro/presets';

let presetsRegistered = false;

function ensurePresetsRegistered(): void {
  if (presetsRegistered) return;
  presetsRegistered = true;
  registerPresets(presetOptionsMap);
}

type InternalController =
  | { kind: 'attached'; handle: AttachedParticles }
  | { kind: 'canvas'; instance: Particles };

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

function isCanvasElement(node: HTMLElement): node is HTMLCanvasElement {
  return (
    typeof HTMLCanvasElement !== 'undefined' &&
    node instanceof HTMLCanvasElement
  );
}

/**
 * Svelte 4/5 action that attaches a ParticlePro effect to any DOM element
 * (`<section>`, `<button>`, `<div>`, or `<canvas>`).
 *
 * Example:
 * ```svelte
 * <button use:particles={{ preset: 'cta-ember-burst', trigger: 'click', overflow: 'bleed' }}>
 *   Launch
 * </button>
 * ```
 */
export function particles(
  node: HTMLElement,
  params?: AttachOptions
): ActionReturn<AttachOptions | undefined> {
  if (typeof window === 'undefined') {
    return {
      update() {},
      destroy() {},
    };
  }

  ensurePresetsRegistered();

  let controller: InternalController | null = null;
  let structuralSig = '';

  const mount = (opts: AttachOptions): void => {
    structuralSig = getStructuralSignature(opts);
    if (isCanvasElement(node)) {
      controller = {
        kind: 'canvas',
        instance: new Particles(node, extractParticleOptions(opts)),
      };
    } else {
      controller = {
        kind: 'attached',
        handle: attachParticles(node, opts),
      };
    }
  };

  const teardown = (): void => {
    if (!controller) return;
    if (controller.kind === 'attached') {
      controller.handle.destroy();
    } else {
      controller.instance.destroy();
    }
    controller = null;
  };

  mount(params ?? {});

  return {
    update(nextParams?: AttachOptions) {
      const resolved = nextParams ?? {};
      const nextSig = getStructuralSignature(resolved);

      if (!controller || nextSig !== structuralSig) {
        teardown();
        mount(resolved);
        return;
      }

      const particleOpts = extractParticleOptions(resolved);
      if (controller.kind === 'attached') {
        controller.handle.configure(particleOpts);
      } else {
        controller.instance.configure(particleOpts);
      }
    },
    destroy() {
      teardown();
    },
  };
}

/**
 * Convenience Svelte 4/5 action that triggers a celebratory one-shot particle
 * burst whenever the element is clicked (or activated via keyboard).
 *
 * Example:
 * ```svelte
 * <button use:particleBurst={{ preset: 'cta-confetti-pop', count: 40 }}>
 *   Celebrate
 * </button>
 * ```
 */
export function particleBurst(
  node: HTMLElement,
  params?: BurstOptions
): ActionReturn<BurstOptions | undefined> {
  if (typeof window === 'undefined') {
    return {
      update() {},
      destroy() {},
    };
  }

  let currentParams: BurstOptions = params ? { ...params } : {};

  const onClick = (event: MouseEvent): void => {
    ensurePresetsRegistered();
    const hasPointerCoords =
      Number.isFinite(event.clientX) &&
      Number.isFinite(event.clientY) &&
      (event.clientX !== 0 || event.clientY !== 0);

    const target =
      currentParams.origin !== undefined
        ? node
        : hasPointerCoords
          ? { x: event.clientX, y: event.clientY }
          : node;

    triggerBurst(target, currentParams);
  };

  node.addEventListener('click', onClick);

  return {
    update(nextParams?: BurstOptions) {
      currentParams = nextParams ? { ...nextParams } : {};
    },
    destroy() {
      node.removeEventListener('click', onClick);
    },
  };
}
