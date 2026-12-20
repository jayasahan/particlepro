import {
  attachParticles,
  type AttachedParticles,
} from '@particlepro/core';
import { ensurePresetsRegistered } from './element';
import { parseDeclarativeAttributes } from './parse';

const attachedMap = new WeakMap<HTMLElement, AttachedParticles>();

function attachIfNeeded(el: HTMLElement): AttachedParticles | null {
  if (attachedMap.has(el)) {
    return null;
  }

  const options = parseDeclarativeAttributes(el);
  const rawHandle = attachParticles(el, options);

  const managedHandle: AttachedParticles = {
    get instance() {
      return rawHandle.instance;
    },
    get element() {
      return rawHandle.element;
    },
    get canvas() {
      return rawHandle.canvas;
    },
    configure(next) {
      rawHandle.configure(next);
      return managedHandle;
    },
    burst(burstOpts) {
      return rawHandle.burst(burstOpts);
    },
    start() {
      rawHandle.start();
      return managedHandle;
    },
    pause() {
      rawHandle.pause();
      return managedHandle;
    },
    getMetrics() {
      return rawHandle.getMetrics();
    },
    destroy() {
      attachedMap.delete(el);
      rawHandle.destroy();
    },
  };

  attachedMap.set(el, managedHandle);
  return managedHandle;
}

function collectTargets(root: ParentNode): HTMLElement[] {
  const targets: HTMLElement[] = [];
  if (
    typeof HTMLElement !== 'undefined' &&
    root instanceof HTMLElement &&
    root.hasAttribute('data-particles')
  ) {
    targets.push(root);
  }
  if (typeof root.querySelectorAll === 'function') {
    const nodes = root.querySelectorAll<HTMLElement>('[data-particles]');
    for (let i = 0; i < nodes.length; i += 1) {
      const node = nodes[i];
      if (node) targets.push(node);
    }
  }
  return targets;
}

/**
 * Returns the managed `AttachedParticles` handle for an element initialized via
 * `initDeclarativeParticles`, if present.
 */
export function getAttachedParticles(
  element: HTMLElement
): AttachedParticles | undefined {
  return attachedMap.get(element);
}

/**
 * Scans `root` (defaults to `document`) for `[data-particles]` elements and
 * attaches configured particle layers to each uninitialized element.
 * Safe no-op in SSR / Node.js environments.
 */
export function initDeclarativeParticles(root?: ParentNode): AttachedParticles[] {
  if (typeof document === 'undefined') {
    return [];
  }

  ensurePresetsRegistered();
  const scope: ParentNode = root ?? document;
  const elements = collectTargets(scope);
  const created: AttachedParticles[] = [];

  for (let i = 0; i < elements.length; i += 1) {
    const el = elements[i]!;
    const handle = attachIfNeeded(el);
    if (handle) {
      created.push(handle);
    }
  }

  return created;
}

/**
 * Destroys all declaratively initialized particle instances under `root`
 * (defaults to `document`).
 */
export function destroyDeclarativeParticles(root?: ParentNode): void {
  if (typeof document === 'undefined') return;
  const scope: ParentNode = root ?? document;
  const elements = collectTargets(scope);
  for (let i = 0; i < elements.length; i += 1) {
    const handle = attachedMap.get(elements[i]!);
    if (handle) {
      handle.destroy();
    }
  }
}

/**
 * Watches the DOM with `MutationObserver` to automatically initialize
 * `[data-particles]` elements injected dynamically (HTMX, Turbo, Livewire,
 * Django/Rails/Laravel partials) and clean up removed elements.
 * Returns a disconnect function. Safe no-op in SSR / Node.js environments.
 */
export function observeDeclarativeParticles(root?: Node): () => void {
  if (
    typeof document === 'undefined' ||
    typeof MutationObserver === 'undefined'
  ) {
    return () => {};
  }

  const targetNode: Node = root ?? document.body ?? document.documentElement;
  if (!targetNode) {
    return () => {};
  }

  if ('querySelectorAll' in targetNode) {
    initDeclarativeParticles(targetNode as ParentNode);
  }

  const observer = new MutationObserver((mutations) => {
    for (let i = 0; i < mutations.length; i += 1) {
      const mutation = mutations[i]!;

      if (mutation.type === 'childList') {
        for (let j = 0; j < mutation.addedNodes.length; j += 1) {
          const added = mutation.addedNodes[j];
          if (added && added.nodeType === 1) {
            initDeclarativeParticles(added as ParentNode);
          }
        }
        for (let j = 0; j < mutation.removedNodes.length; j += 1) {
          const removed = mutation.removedNodes[j];
          if (removed && removed.nodeType === 1) {
            destroyDeclarativeParticles(removed as ParentNode);
          }
        }
      } else if (
        mutation.type === 'attributes' &&
        mutation.target.nodeType === 1
      ) {
        const el = mutation.target as HTMLElement;
        if (el.hasAttribute('data-particles')) {
          const existing = attachedMap.get(el);
          if (existing) {
            try {
              const parsed = parseDeclarativeAttributes(el);
              const {
                layer: _layer,
                trigger: _trigger,
                overflow: _overflow,
                zIndex: _zIndex,
                bleedPadding: _bleedPadding,
                burstDuration: _burstDuration,
                ...particleOpts
              } = parsed;
              existing.configure(particleOpts);
            } catch {
              // Ignore invalid live attribute edits on an individual element
            }
          } else {
            ensurePresetsRegistered();
            try {
              attachIfNeeded(el);
            } catch {
              // Ignore invalid declarative config on an individual element
            }
          }
        } else {
          const existing = attachedMap.get(el);
          if (existing) {
            existing.destroy();
          }
        }
      }
    }
  });

  observer.observe(targetNode, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: [
      'data-particles',
      'data-particles-preset',
      'data-particles-pattern',
      'data-particles-style',
      'data-particles-design-style',
      'data-particles-shape',
      'data-particles-count',
      'data-particles-speed',
      'data-particles-size',
      'data-particles-size-variation',
      'data-particles-opacity',
      'data-particles-color',
      'data-particles-colors',
      'data-particles-background',
      'data-particles-gravity',
      'data-particles-turbulence',
      'data-particles-spread',
      'data-particles-trail',
      'data-particles-glow',
      'data-particles-blend-mode',
      'data-particles-perspective',
      'data-particles-rotation',
      'data-particles-interaction',
      'data-particles-interaction-mode',
      'data-particles-interaction-strength',
      'data-particles-links',
      'data-particles-links-distance',
      'data-particles-links-opacity',
      'data-particles-links-width',
      'data-particles-max-fps',
      'data-particles-adaptive-fps',
      'data-particles-pixel-ratio',
      'data-particles-renderer',
      'data-particles-seed',
      'data-particles-paused',
      'data-particles-respect-reduced-motion',
      'data-particles-text',
      'data-particles-text-font',
      'data-particles-text-weight',
      'data-particles-text-mode',
      'data-particles-text-spring',
      'data-particles-text-interval',
      'data-particles-shape-target',
      'data-particles-shape-path',
      'data-particles-shape-mode',
      'data-particles-text-depth',
      'data-particles-tilt-x',
      'data-particles-morph-sequence',
      'data-particles-morph-progress',
      'data-particles-emojis',
    ],
  });

  return () => {
    observer.disconnect();
  };
}
