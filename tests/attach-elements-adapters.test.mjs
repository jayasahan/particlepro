import { describe, it, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

function createLightweight2dContext() {
  return {
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    lineCap: 'butt',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    shadowBlur: 0,
    shadowColor: 'transparent',
    font: '12px sans-serif',
    textAlign: 'center',
    textBaseline: 'middle',
    setTransform() {},
    clearRect() {},
    fillRect() {},
    fillText() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    bezierCurveTo() {},
    arc() {},
    fill() {},
    stroke() {},
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    createRadialGradient() {
      return { addColorStop() {} };
    },
  };
}

// Install JSDOM globals BEFORE importing particlepro/elements so ParticleProElement
// inherits from jsdom's HTMLElement and can register in customElements.
const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'https://particlepro.test/',
  pretendToBeVisual: true,
});

const savedGlobals = new Map();
function setGlobal(key, value) {
  if (!savedGlobals.has(key)) {
    savedGlobals.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
  }
  Object.defineProperty(globalThis, key, {
    configurable: true,
    writable: true,
    value,
  });
}

let nextRafId = 1;
const rafQueue = new Map();
function mockRaf(cb) {
  const id = nextRafId++;
  rafQueue.set(id, cb);
  return id;
}
function mockCaf(id) {
  rafQueue.delete(id);
}
function flushRaf(now) {
  const batch = Array.from(rafQueue.entries());
  rafQueue.clear();
  for (const [, cb] of batch) {
    cb(now);
  }
}

class MockResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

class MockIntersectionObserver {
  constructor(cb) {
    this.cb = cb;
  }
  observe() {}
  unobserve() {}
  disconnect() {}
}

class MockPointerEvent extends dom.window.MouseEvent {
  constructor(type, init = {}) {
    super(type, init);
    this.pointerType = init.pointerType ?? 'mouse';
  }
}

dom.window.HTMLCanvasElement.prototype.getContext = function getContext(kind) {
  if (kind === '2d') {
    if (!this._mockCtx2d) {
      this._mockCtx2d = createLightweight2dContext();
    }
    return this._mockCtx2d;
  }
  // Explicitly return null for webgl / webgl2 to verify fallback behavior
  return null;
};

dom.window.HTMLElement.prototype.getBoundingClientRect = function getBoundingClientRect() {
  return {
    left: 40,
    top: 60,
    width: 240,
    height: 120,
    right: 280,
    bottom: 180,
    x: 40,
    y: 60,
    toJSON() {},
  };
};

dom.window.matchMedia = (query) => ({
  matches: false,
  media: query,
  addEventListener() {},
  removeEventListener() {},
});
dom.window.requestAnimationFrame = mockRaf;
dom.window.cancelAnimationFrame = mockCaf;
dom.window.ResizeObserver = MockResizeObserver;
dom.window.IntersectionObserver = MockIntersectionObserver;
dom.window.PointerEvent = MockPointerEvent;

for (const key of [
  'window',
  'document',
  'HTMLElement',
  'HTMLCanvasElement',
  'Element',
  'Node',
  'Event',
  'CustomEvent',
  'MouseEvent',
  'FocusEvent',
  'PointerEvent',
  'MutationObserver',
  'customElements',
  'getComputedStyle',
  'ResizeObserver',
  'IntersectionObserver',
  'requestAnimationFrame',
  'cancelAnimationFrame',
]) {
  setGlobal(key, dom.window[key]);
}

// Now dynamically import the built packages with jsdom active
const { Particles, scheduler, getRendererFactory } = await import('particlepro');
const { allPresets, presetOptionsMap } = await import('particlepro/presets');
const {
  registerWebGLRenderer,
  createWebGL2Renderer,
  isWebGL2Supported,
} = await import('particlepro/webgl');
const {
  ParticleProElement,
  defineParticleElement,
  initDeclarativeParticles,
  destroyDeclarativeParticles,
  getAttachedParticles,
} = await import('particlepro/elements');

Particles.registerPresets(presetOptionsMap);

describe('ParticlePro Attach, Burst, WebGL, Elements, SSR & TypeScript Consumer Matrix', () => {
  before(() => {
    defineParticleElement('particle-pro');
  });

  afterEach(() => {
    document.body.innerHTML = '';
    assert.equal(scheduler.size, 0, 'scheduler must be empty after each test');
  });

  after(() => {
    for (const [key, desc] of savedGlobals.entries()) {
      if (desc) {
        Object.defineProperty(globalThis, key, desc);
      } else {
        delete globalThis[key];
      }
    }
    dom.window.close();
  });

  it('attaches particles across all 4 layers, bleed overflow, triggers, and restores host styles on destroy()', async () => {
    // 1. All 4 layers
    const layerExpectedZ = {
      background: '0',
      border: '5',
      foreground: '10',
      overlay: '9999',
    };

    for (const [layer, expectedZ] of Object.entries(layerExpectedZ)) {
      const host = document.createElement('div');
      const child = document.createElement('span');
      child.textContent = 'Content';
      host.appendChild(child);
      document.body.appendChild(host);

      const handle = Particles.attach(host, {
        layer,
        count: 14,
        seed: 5,
      });

      assert.equal(handle.canvas.getAttribute('aria-hidden'), 'true');
      assert.equal(handle.canvas.dataset.particleproLayer, layer);
      assert.equal(handle.canvas.style.pointerEvents, 'none');
      assert.equal(handle.canvas.style.zIndex, expectedZ);

      if (layer === 'background') {
        assert.equal(host.firstChild, handle.canvas, 'background canvas inserted before content');
        assert.equal(host.style.isolation, 'isolate');
      } else {
        assert.equal(host.lastChild, handle.canvas, `${layer} canvas appended after content`);
      }

      if (layer === 'border') {
        assert.equal(
          handle.instance.options.pattern,
          'border-orbit',
          'border layer defaults to border-orbit pattern'
        );
      }

      handle.destroy();
      assert.equal(handle.canvas.parentNode, null, 'canvas removed on destroy');
      assert.equal(host.style.position, '', 'host inline position restored');
      assert.equal(host.style.isolation, '', 'host inline isolation restored');
      assert.equal(host.style.overflow, '', 'host inline overflow restored');
    }

    // 2. overflow: 'bleed' negative inset + host style preservation
    {
      const host = document.createElement('button');
      host.style.overflow = 'hidden';
      host.style.position = 'static';
      document.body.appendChild(host);

      const handle = Particles.attach(host, {
        layer: 'foreground',
        overflow: 'bleed',
        bleedPadding: 32,
        count: 12,
        seed: 9,
      });

      assert.equal(handle.canvas.getAttribute('aria-hidden'), 'true');
      assert.equal(handle.canvas.style.top, '-32px');
      assert.equal(handle.canvas.style.left, '-32px');
      assert.equal(handle.canvas.style.width, 'calc(100% + 64px)');
      assert.equal(handle.canvas.style.height, 'calc(100% + 64px)');
      assert.equal(host.style.overflow, 'visible');
      assert.equal(host.style.position, 'relative');

      handle.destroy();
      assert.equal(host.style.overflow, 'hidden', 'original overflow restored on destroy');
      assert.equal(host.style.position, 'static', 'original position restored on destroy');
    }

    // 3. Triggers: always, hover, focus, click
    {
      // always
      const elAlways = document.createElement('div');
      document.body.appendChild(elAlways);
      const hAlways = Particles.attach(elAlways, { trigger: 'always', count: 8 });
      assert.equal(hAlways.instance.running, true);
      hAlways.destroy();

      // hover
      const elHover = document.createElement('div');
      document.body.appendChild(elHover);
      const hHover = Particles.attach(elHover, { trigger: 'hover', count: 8 });
      assert.equal(hHover.instance.running, false);
      assert.equal(hHover.canvas.style.opacity, '0');
      elHover.dispatchEvent(new Event('pointerenter'));
      assert.equal(hHover.instance.running, true);
      assert.equal(hHover.canvas.style.opacity, '1');
      elHover.dispatchEvent(new Event('pointerleave'));
      assert.equal(hHover.instance.running, false);
      assert.equal(hHover.canvas.style.opacity, '0');
      hHover.destroy();

      // focus
      const elFocus = document.createElement('input');
      document.body.appendChild(elFocus);
      const hFocus = Particles.attach(elFocus, { trigger: 'focus', count: 8 });
      assert.equal(hFocus.instance.running, false);
      elFocus.dispatchEvent(new Event('focusin'));
      assert.equal(hFocus.instance.running, true);
      assert.equal(hFocus.canvas.style.opacity, '1');
      elFocus.dispatchEvent(new Event('focusout'));
      assert.equal(hFocus.instance.running, false);
      assert.equal(hFocus.canvas.style.opacity, '0');
      hFocus.destroy();

      // click
      const elClick = document.createElement('button');
      document.body.appendChild(elClick);
      const hClick = Particles.attach(elClick, {
        trigger: 'click',
        burstDuration: 55,
        count: 8,
      });
      assert.equal(hClick.instance.running, false);
      elClick.dispatchEvent(new Event('click'));
      assert.equal(hClick.instance.running, true);
      assert.equal(hClick.canvas.style.opacity, '1');

      await new Promise((r) => setTimeout(r, 90));
      assert.equal(hClick.instance.running, false, 'click trigger auto-pauses after burstDuration');
      assert.equal(hClick.canvas.style.opacity, '0');
      hClick.destroy();
    }
  });

  it('triggers Particles.burst() anchored to an element and to { x, y } coordinates and cleans up overlay canvas', async () => {
    const btn = document.createElement('button');
    document.body.appendChild(btn);

    // 1. Anchored to an element — runs to completion
    const b1 = Particles.burst(btn, { count: 16, duration: 200, seed: 12 });
    const overlay1 = document.querySelector('canvas[data-particlepro-burst-overlay="true"]');
    assert.ok(overlay1, 'burst should mount shared fixed overlay canvas');
    assert.equal(overlay1.getAttribute('aria-hidden'), 'true');
    assert.equal(scheduler.size, 1);

    flushRaf(100);
    flushRaf(220);
    flushRaf(350);
    await b1.promise;

    assert.equal(
      document.querySelector('canvas[data-particlepro-burst-overlay="true"]'),
      null,
      'overlay canvas removed after burst finishes'
    );
    assert.equal(scheduler.size, 0);

    // 2. Anchored to { x, y } — manually stopped early
    const b2 = Particles.burst({ x: 180, y: 240 }, { count: 12, duration: 800, seed: 13 });
    assert.ok(document.querySelector('canvas[data-particlepro-burst-overlay="true"]'));
    flushRaf(400);
    b2.stop();
    await b2.promise;

    assert.equal(
      document.querySelector('canvas[data-particlepro-burst-overlay="true"]'),
      null,
      'overlay canvas removed immediately on stop()'
    );
    assert.equal(scheduler.size, 0);
  });

  it('triggers Particles.burstText() anchored to an element and to { x, y } coordinates and cleans up overlay canvas', async () => {
    const btn = document.createElement('button');
    document.body.appendChild(btn);

    // 1. Anchored to an element — advances across all phases to completion
    const tb1 = Particles.burstText(btn, 'SHIPPED!', {
      count: 60,
      duration: 250,
      seed: 42,
    });
    const overlay1 = document.querySelector('canvas[data-particlepro-burst-overlay="true"]');
    assert.ok(overlay1, 'burstText should mount shared fixed overlay canvas');
    assert.equal(overlay1.getAttribute('aria-hidden'), 'true');
    assert.equal(scheduler.size, 1);

    flushRaf(100);
    flushRaf(140); // launch phase
    flushRaf(190); // expand phase
    flushRaf(260); // hold phase
    flushRaf(320); // cascade phase
    flushRaf(380); // completion
    await tb1.promise;

    assert.equal(
      document.querySelector('canvas[data-particlepro-burst-overlay="true"]'),
      null,
      'overlay canvas removed after burstText finishes'
    );
    assert.equal(scheduler.size, 0);

    // 2. Anchored to { x, y } coordinates — manually stopped early with clean teardown
    const tb2 = Particles.burstText(
      { x: 220, y: 180 },
      'LAUNCH',
      { count: 60, duration: 900, textMode: 'outline', seed: 43 }
    );
    assert.ok(document.querySelector('canvas[data-particlepro-burst-overlay="true"]'));
    assert.equal(scheduler.size, 1);
    flushRaf(450);
    flushRaf(520);
    tb2.stop();
    await tb2.promise;

    assert.equal(
      document.querySelector('canvas[data-particlepro-burst-overlay="true"]'),
      null,
      'overlay canvas removed immediately on burstText stop()'
    );
    assert.equal(scheduler.size, 0);
  });

  it('shares renderer singleton in particlepro/webgl and falls back to Canvas 2D when WebGL2 is unavailable', () => {
    registerWebGLRenderer();
    assert.equal(
      getRendererFactory('webgl'),
      createWebGL2Renderer,
      'registerWebGLRenderer() must register into the shared particlepro core singleton'
    );
    assert.equal(isWebGL2Supported(), false, 'jsdom has no WebGL2 context');

    const canvas = document.createElement('canvas');
    document.body.appendChild(canvas);

    const pWebgl = new Particles(canvas, {
      renderer: 'webgl',
      count: 15,
      autoStart: false,
    });
    assert.equal(
      pWebgl.getMetrics().renderer,
      'canvas2d',
      'renderer: "webgl" must gracefully fall back to canvas2d when WebGL2 is unavailable'
    );
    pWebgl.destroy();

    const pAuto = new Particles(canvas, {
      renderer: 'auto',
      count: 15,
      autoStart: false,
    });
    assert.equal(pAuto.getMetrics().renderer, 'canvas2d');
    pAuto.destroy();
  });

  it('supports <particle-pro> Web Component lifecycle and initDeclarativeParticles() WeakMap idempotency', () => {
    // 1. <particle-pro> Web Component
    const el = document.createElement('particle-pro');
    el.setAttribute('preset', allPresets[0].id);
    el.setAttribute('count', '24');
    el.setAttribute('seed', '7');
    el.setAttribute('layer', 'foreground');

    const slotChild = document.createElement('p');
    slotChild.textContent = 'Slotted content';
    el.appendChild(slotChild);
    document.body.appendChild(el);

    assert.ok(el instanceof ParticleProElement);
    assert.ok(el.shadowRoot, 'Shadow DOM root must be attached');
    const shadowCanvas = el.shadowRoot.querySelector('canvas');
    assert.ok(shadowCanvas, 'Shadow DOM must contain a canvas');
    assert.equal(shadowCanvas.getAttribute('aria-hidden'), 'true');
    assert.equal(shadowCanvas.getAttribute('part'), 'canvas');
    assert.ok(el.shadowRoot.querySelector('slot'), 'Shadow DOM must contain a <slot>');

    assert.ok(el.instance, 'engine instance mounted on connect');
    assert.equal(el.getMetrics().particleCount, 24);
    assert.equal(el.getMetrics().running, true);

    // Attribute updates
    el.setAttribute('count', '42');
    assert.equal(el.getMetrics().particleCount, 42);

    el.setAttribute('pattern', 'snow');
    assert.equal(el.options.pattern, 'snow');

    // Imperative methods
    el.pause();
    assert.equal(el.getMetrics().running, false);

    el.start();
    assert.equal(el.getMetrics().running, true);

    el.configure({ count: 31 });
    assert.equal(el.getMetrics().particleCount, 31);

    // Disconnect cleanup
    el.remove();
    assert.equal(el.instance, null, 'disconnectedCallback must destroy and null instance');
    assert.equal(el.getMetrics(), null);
    assert.equal(scheduler.size, 0);

    // 1b. <particle-pro design-style="liquid-glass" style="height: 300px"> must apply
    //     options.style === 'liquid-glass' WITHOUT clobbering the inline CSS style attribute
    const styledEl = document.createElement('particle-pro');
    styledEl.setAttribute('design-style', 'liquid-glass');
    styledEl.setAttribute('style', 'height: 300px');
    styledEl.setAttribute('count', '16');
    document.body.appendChild(styledEl);

    assert.ok(styledEl.instance, 'styled <particle-pro> must mount instance');
    assert.equal(
      styledEl.options.style,
      'liquid-glass',
      'design-style attribute must map to options.style'
    );
    assert.equal(
      styledEl.instance.options.style,
      'liquid-glass',
      'underlying engine instance must receive options.style === "liquid-glass"'
    );
    assert.equal(
      styledEl.style.height,
      '300px',
      'inline CSS style.height must remain untouched'
    );
    assert.match(
      styledEl.getAttribute('style') ?? '',
      /height:\s*300px/i,
      'inline CSS style attribute must not be clobbered'
    );

    // Updating design-style dynamically must keep inline CSS style intact
    styledEl.setAttribute('design-style', 'plushy');
    assert.equal(styledEl.options.style, 'plushy');
    assert.equal(styledEl.style.height, '300px');

    styledEl.remove();
    assert.equal(styledEl.instance, null);
    assert.equal(scheduler.size, 0);

    // 1c. v1.2.0 <particle-pro design-style="ink-wash" pattern="bagua-array" shape="hanzi">
    const xianxiaEl = document.createElement('particle-pro');
    xianxiaEl.setAttribute('design-style', 'ink-wash');
    xianxiaEl.setAttribute('pattern', 'bagua-array');
    xianxiaEl.setAttribute('shape', 'hanzi');
    xianxiaEl.setAttribute('count', '24');
    document.body.appendChild(xianxiaEl);

    assert.ok(xianxiaEl.instance, 'v1.2.0 <particle-pro> with ink-wash/bagua-array/hanzi must mount');
    assert.equal(xianxiaEl.options.style, 'ink-wash');
    assert.equal(xianxiaEl.options.pattern, 'bagua-array');
    assert.equal(xianxiaEl.options.shape, 'hanzi');
    assert.equal(xianxiaEl.instance.options.style, 'ink-wash');
    assert.equal(xianxiaEl.instance.options.pattern, 'bagua-array');
    assert.equal(xianxiaEl.instance.options.shape, 'hanzi');
    assert.equal(xianxiaEl.getMetrics().particleCount, 24);
    assert.equal(xianxiaEl.getMetrics().running, true);

    xianxiaEl.remove();
    assert.equal(xianxiaEl.instance, null);
    assert.equal(scheduler.size, 0);

    // 1d. v1.3.0 <particle-pro pattern="text-morph" text="HELLO | WORLD" text-mode="outline" text-spring="0.16">
    const textEl = document.createElement('particle-pro');
    textEl.setAttribute('pattern', 'text-morph');
    textEl.setAttribute('text', 'HELLO | WORLD');
    textEl.setAttribute('text-mode', 'outline');
    textEl.setAttribute('text-spring', '0.16');
    textEl.setAttribute('count', '48');
    document.body.appendChild(textEl);

    assert.ok(textEl.instance, 'v1.3.0 <particle-pro> typography element must mount');
    assert.equal(textEl.options.pattern, 'text-morph');
    assert.deepEqual(
      textEl.options.text,
      ['HELLO', 'WORLD'],
      'pipe-separated text attribute must parse into word array ["HELLO", "WORLD"]'
    );
    assert.equal(textEl.options.textMode, 'outline');
    assert.equal(textEl.options.textSpring, 0.16);
    assert.deepEqual(textEl.instance.options.text, ['HELLO', 'WORLD']);
    assert.equal(textEl.instance.options.textMode, 'outline');
    assert.equal(textEl.instance.options.textSpring, 0.16);

    textEl.remove();
    assert.equal(textEl.instance, null);
    assert.equal(scheduler.size, 0);

    // 1e. v1.4.0 <particle-pro pattern="shape-morph" shape-target="torus-knot" morph-sequence="torus-knot | icosahedron | text:PRO" morph-progress="0.5">
    const morphEl = document.createElement('particle-pro');
    morphEl.setAttribute('pattern', 'shape-morph');
    morphEl.setAttribute('shape-target', 'torus-knot');
    morphEl.setAttribute('shape-mode', 'outline');
    morphEl.setAttribute('text-depth', '0.45');
    morphEl.setAttribute('tilt-x', '0.3');
    morphEl.setAttribute('morph-sequence', 'torus-knot | icosahedron | text:PRO');
    morphEl.setAttribute('morph-progress', '0.5');
    morphEl.setAttribute('count', '48');
    document.body.appendChild(morphEl);

    assert.ok(morphEl.instance, 'v1.4.0 <particle-pro> shape-morph element must mount');
    assert.equal(morphEl.options.pattern, 'shape-morph');
    assert.equal(morphEl.options.shapeTarget, 'torus-knot');
    assert.equal(morphEl.options.shapeMode, 'outline');
    assert.equal(morphEl.options.textDepth, 0.45);
    assert.equal(morphEl.options.tiltX, 0.3);
    assert.deepEqual(
      morphEl.options.morphSequence,
      ['torus-knot', 'icosahedron', 'text:PRO'],
      'pipe-separated morph-sequence attribute must parse into target array'
    );
    assert.equal(morphEl.options.morphProgress, 0.5);
    assert.equal(morphEl.instance.options.pattern, 'shape-morph');
    assert.equal(morphEl.instance.options.shapeTarget, 'torus-knot');
    assert.deepEqual(morphEl.instance.options.morphSequence, [
      'torus-knot',
      'icosahedron',
      'text:PRO',
    ]);
    assert.equal(morphEl.instance.options.morphProgress, 0.5);

    morphEl.remove();
    assert.equal(morphEl.instance, null);
    assert.equal(scheduler.size, 0);

    // 1f. v1.4.1 <particle-pro pattern="emoji-rain" shape="emoji" emojis="🚀,✨,🔥">
    const emojiEl = document.createElement('particle-pro');
    emojiEl.setAttribute('pattern', 'emoji-rain');
    emojiEl.setAttribute('shape', 'emoji');
    emojiEl.setAttribute('emojis', '🚀,✨,🔥');
    emojiEl.setAttribute('count', '30');
    document.body.appendChild(emojiEl);

    assert.ok(emojiEl.instance, 'v1.4.1 <particle-pro> emoji element must mount');
    assert.equal(emojiEl.options.pattern, 'emoji-rain');
    assert.equal(emojiEl.options.shape, 'emoji');
    assert.deepEqual(
      emojiEl.options.emojis,
      ['🚀', '✨', '🔥'],
      'comma-separated emojis attribute must parse into ["🚀", "✨", "🔥"]'
    );
    assert.equal(emojiEl.instance.options.pattern, 'emoji-rain');
    assert.equal(emojiEl.instance.options.shape, 'emoji');
    assert.deepEqual(emojiEl.instance.options.emojis, ['🚀', '✨', '🔥']);

    // Dynamic update of emojis attribute
    emojiEl.setAttribute('emojis', '🤖,⚡');
    assert.deepEqual(emojiEl.options.emojis, ['🤖', '⚡']);
    assert.deepEqual(emojiEl.instance.options.emojis, ['🤖', '⚡']);

    emojiEl.remove();
    assert.equal(emojiEl.instance, null);
    assert.equal(scheduler.size, 0);

    // 2. Declarative [data-particles] parsing + WeakMap idempotency + data-particles-style + data-particles-text + data-particles-shape-target + data-particles-emojis
    const container = document.createElement('section');
    const d1 = document.createElement('div');
    d1.setAttribute('data-particles', allPresets[1].id);
    d1.setAttribute('data-particles-layer', 'background');
    d1.setAttribute('data-particles-count', '18');
    d1.setAttribute('data-particles-style', 'swiss-brutalist');

    const d2 = document.createElement('div');
    d2.setAttribute(
      'data-particles',
      JSON.stringify({ pattern: 'constellation', count: 22, links: true })
    );
    d2.setAttribute('data-particles-colors', 'rgba(255, 0, 128, 0.8), #00f5ff');
    d2.setAttribute('data-particles-trigger', 'hover');
    d2.setAttribute('data-particles-overflow', 'bleed');

    const d3 = document.createElement('div');
    d3.setAttribute('data-particles', 'true');
    d3.setAttribute('data-particles-pattern', 'text');
    d3.setAttribute('data-particles-text', 'LAUNCH');
    d3.setAttribute('data-particles-text-mode', 'outline');
    d3.setAttribute('data-particles-count', '36');

    const d4 = document.createElement('div');
    d4.setAttribute('data-particles', 'true');
    d4.setAttribute('data-particles-pattern', 'svg-shape');
    d4.setAttribute('data-particles-shape-target', 'lotus');
    d4.setAttribute('data-particles-shape-mode', 'outline');
    d4.setAttribute('data-particles-count', '36');

    const d5 = document.createElement('div');
    d5.setAttribute('data-particles', 'true');
    d5.setAttribute('data-particles-pattern', 'emoji-rain');
    d5.setAttribute('data-particles-shape', 'emoji');
    d5.setAttribute('data-particles-emojis', '🤖,⚡');
    d5.setAttribute('data-particles-count', '28');

    container.appendChild(d1);
    container.appendChild(d2);
    container.appendChild(d3);
    container.appendChild(d4);
    container.appendChild(d5);
    document.body.appendChild(container);

    const firstPass = initDeclarativeParticles(container);
    assert.equal(firstPass.length, 5, 'first initDeclarativeParticles() mounts 5 elements');

    const secondPass = initDeclarativeParticles(container);
    assert.equal(
      secondPass.length,
      0,
      'second initDeclarativeParticles() is a WeakMap-guarded idempotent no-op'
    );

    const h1 = getAttachedParticles(d1);
    const h2 = getAttachedParticles(d2);
    const h3 = getAttachedParticles(d3);
    const h4 = getAttachedParticles(d4);
    const h5 = getAttachedParticles(d5);
    assert.ok(h1 && h2 && h3 && h4 && h5);
    assert.equal(h1.instance.options.count, 18);
    assert.equal(h1.instance.options.preset, allPresets[1].id);
    assert.equal(
      h1.instance.options.style,
      'swiss-brutalist',
      'data-particles-style="swiss-brutalist" must configure options.style'
    );
    assert.equal(h2.instance.options.pattern, 'constellation');
    assert.equal(h2.instance.options.links.enabled, true);
    assert.deepEqual(h2.instance.options.colors, ['rgba(255, 0, 128, 0.8)', '#00f5ff']);
    assert.equal(h2.instance.running, false, 'hover trigger starts paused');
    assert.equal(h3.instance.options.pattern, 'text');
    assert.deepEqual(
      h3.instance.options.text,
      ['LAUNCH'],
      'data-particles-text="LAUNCH" must configure options.text'
    );
    assert.equal(h3.instance.options.textMode, 'outline');
    assert.equal(h4.instance.options.pattern, 'svg-shape');
    assert.equal(
      h4.instance.options.shapeTarget,
      'lotus',
      'data-particles-shape-target="lotus" must configure options.shapeTarget'
    );
    assert.equal(h4.instance.options.shapeMode, 'outline');
    assert.equal(h5.instance.options.pattern, 'emoji-rain');
    assert.equal(h5.instance.options.shape, 'emoji');
    assert.deepEqual(
      h5.instance.options.emojis,
      ['🤖', '⚡'],
      'data-particles-emojis="🤖,⚡" must configure options.emojis'
    );

    destroyDeclarativeParticles(container);
    assert.equal(getAttachedParticles(d1), undefined);
    assert.equal(getAttachedParticles(d2), undefined);
    assert.equal(getAttachedParticles(d3), undefined);
    assert.equal(getAttachedParticles(d4), undefined);
    assert.equal(getAttachedParticles(d5), undefined);
    assert.equal(scheduler.size, 0);
  });

  it('imports all 7 entry points cleanly in SSR Node.js with zero DOM globals', () => {
    const ssrScript = `
      import assert from 'node:assert/strict';
      import { createRequire } from 'node:module';

      assert.equal(typeof globalThis.window, 'undefined');
      assert.equal(typeof globalThis.document, 'undefined');
      assert.equal(typeof globalThis.HTMLElement, 'undefined');

      const core = await import('particlepro');
      const presets = await import('particlepro/presets');
      const webgl = await import('particlepro/webgl');
      const elements = await import('particlepro/elements');
      const reactAdapter = await import('particlepro/react');
      const vueAdapter = await import('particlepro/vue');
      const svelteAdapter = await import('particlepro/svelte');

      assert.equal(typeof core.Particles, 'function');
      assert.equal(typeof core.Particles.burstText, 'function');
      assert.equal(typeof core.sampleTextPoints, 'function');
      assert.equal(typeof core.clearTextSampleCache, 'function');
      assert.equal(typeof core.parseSvgPathToPolylines, 'function');
      assert.equal(typeof core.sampleSvgPathPoints, 'function');
      assert.equal(typeof core.sampleShapeTargetPoints, 'function');
      assert.equal(typeof core.sampleText3DPoints, 'function');
      assert.equal(typeof core.sampleMorphTarget, 'function');
      assert.equal(typeof core.clearShapeSampleCache, 'function');
      assert.equal(core.patterns.length, 100);
      assert.equal(core.shapes.length, 17);
      assert.equal(core.builtinShapeTargets.length, 16);
      assert.deepEqual([...core.shapeModes], ['fill', 'outline']);
      assert.equal(core.sampleSvgPathPoints('M 0 0 L 10 0 L 5 10 Z', 12, 'outline', 42).length, 36);
      assert.equal(core.sampleShapeTargetPoints('torus-knot', 12, 'outline', 42).length, 36);
      assert.equal(core.sampleText3DPoints('PRO', 12, { seed: 42 }).length, 36);
      assert.equal(core.sampleMorphTarget('text:PRO', 12, { seed: 42 }).length, 36);
      assert.equal(presets.allPresets.length, 400);
      assert.equal(webgl.isWebGL2Supported(), false);
      assert.equal(elements.defineParticleElement(), false);
      assert.deepEqual(elements.initDeclarativeParticles(), []);
      assert.equal(typeof reactAdapter.Particles, 'object');
      assert.equal(typeof reactAdapter.useParticles, 'function');
      assert.equal(typeof reactAdapter.useParticleBurst, 'function');
      assert.equal(typeof reactAdapter.useParticleTextBurst, 'function');
      assert.equal(typeof vueAdapter.ParticlePro, 'object');
      assert.equal(typeof vueAdapter.useParticles, 'function');
      assert.equal(typeof vueAdapter.useParticleBurst, 'function');
      assert.equal(typeof vueAdapter.useParticleTextBurst, 'function');
      assert.equal(typeof svelteAdapter.particles, 'function');
      assert.equal(typeof svelteAdapter.particleBurst, 'function');

      // Also verify CJS require() for core & presets
      const require = createRequire(import.meta.url);
      const coreCjs = require('particlepro');
      const presetsCjs = require('particlepro/presets');
      assert.equal(typeof coreCjs.Particles, 'function');
      assert.equal(coreCjs.patterns.length, 100);
      assert.equal(coreCjs.shapes.length, 17);
      assert.equal(typeof coreCjs.sampleSvgPathPoints, 'function');
      assert.equal(typeof coreCjs.sampleShapeTargetPoints, 'function');
      assert.equal(typeof coreCjs.sampleText3DPoints, 'function');
      assert.equal(typeof coreCjs.sampleMorphTarget, 'function');
      assert.equal(coreCjs.builtinShapeTargets.length, 16);
      assert.equal(presetsCjs.allPresets.length, 400);
      console.log('SSR_OK');
    `;

    const out = execFileSync(process.execPath, ['--input-type=module', '-e', ssrScript], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
    });
    assert.match(out, /SSR_OK/);
  });

  it('passes tsc --noEmit consumer type checks across all 7 entry points under both Bundler and NodeNext', () => {
    const tmpDir = path.join(__dirname, '.tmp-tsc-consumer');
    fs.mkdirSync(tmpDir, { recursive: true });

    const consumerTsx = `
import {
  Particles as ParticleEngine,
  normalizeOptions,
  patterns,
  designStyles,
  shapes,
  textModes,
  builtinShapeTargets,
  shapeModes,
  sampleTextPoints,
  clearTextSampleCache,
  parseSvgPathToPolylines,
  sampleSvgPathPoints,
  sampleShapeTargetPoints,
  sampleText3DPoints,
  sampleMorphTarget,
  clearShapeSampleCache,
  type BuiltinShapeTarget,
  type DesignStyle,
  type MorphTargetOptions,
  type ParticleOptions,
  type AttachOptions,
  type ParticleMetrics,
  type Point2D,
  type Polyline2D,
  type PresetDefinition,
  type ShapeMode,
  type Text3DSampleOptions,
  type TextMode,
  type TextBurstOptions,
  type BurstHandle,
} from 'particlepro';
import {
  allPresets,
  presetOptionsMap,
  presetCategories,
  getPreset,
  searchPresets,
  composePresets,
  type PaletteName,
  type PresetCategoryMeta,
  type PresetSearchFilters,
} from 'particlepro/presets';
import {
  registerWebGLRenderer,
  createWebGL2Renderer,
  isWebGL2Supported,
} from 'particlepro/webgl';
import {
  ParticleProElement,
  defineParticleElement,
  initDeclarativeParticles,
  destroyDeclarativeParticles,
} from 'particlepro/elements';
import {
  Particles,
  ParticlePro as ReactParticlePro,
  useParticles as useReactParticles,
  useParticleBurst as useReactParticleBurst,
  useParticleTextBurst as useReactParticleTextBurst,
  type ParticlesProps,
  type ParticlesHandle,
} from 'particlepro/react';
import {
  ParticlePro as VueParticlePro,
  useParticles as useVueParticles,
  useParticleBurst as useVueParticleBurst,
  useParticleTextBurst as useVueParticleTextBurst,
} from 'particlepro/vue';
import {
  particles as svelteParticles,
  particleBurst as svelteParticleBurst,
} from 'particlepro/svelte';

registerWebGLRenderer();
ParticleEngine.registerPresets(presetOptionsMap);
defineParticleElement();

const chosenStyle: DesignStyle = designStyles[0]!;
const opts: ParticleOptions = normalizeOptions({
  pattern: patterns[0],
  style: chosenStyle,
  shape: shapes[0],
  count: 40,
  seed: 42,
});
const attachOpts: AttachOptions = { ...opts, layer: 'background', trigger: 'hover', overflow: 'bleed' };
const preset: PresetDefinition | undefined = getPreset(allPresets[0]!.id);
const filters: PresetSearchFilters = { style: 'liquid-glass', mobileSafe: true };
const found: PresetDefinition[] = searchPresets('aurora', filters);
const categories: readonly PresetCategoryMeta[] = presetCategories;
const paletteKey: PaletteName = 'aurora';
const merged: ParticleOptions = composePresets(allPresets[0]!, { count: 25 });
const reactPlushyCheck = <Particles designStyle="plushy" style={{ height: 400 }} />;
const reactInkWashCheck = (
  <Particles designStyle="ink-wash" pattern="bagua-array" shape="hanzi" style={{ height: 400 }} />
);
const chosenTextMode: TextMode = textModes[0]!;
const textBurstOpts: TextBurstOptions = {
  count: 80,
  duration: 1200,
  textMode: chosenTextMode,
  textWeight: 900,
};
const sampledCloud: Float32Array = sampleTextPoints('HELLO', 60, { mode: chosenTextMode, seed: 42 });
clearTextSampleCache();
const burstTextFn: (
  target: string | HTMLElement | { x: number; y: number },
  text: string,
  options?: TextBurstOptions
) => BurstHandle = ParticleEngine.burstText;
const reactTextCheck = (
  <Particles
    pattern="text-morph"
    text={['HELLO', 'WORLD']}
    textMode="outline"
    textSpring={0.16}
    style={{ height: 320 }}
  />
);
const chosenShapeTarget: BuiltinShapeTarget = builtinShapeTargets[0]!;
const chosenShapeMode: ShapeMode = shapeModes[0]!;
const parsedSvgPolys: Polyline2D[] = parseSvgPathToPolylines('M 0 0 L 10 0 L 5 10 Z');
const firstSvgPoint: Point2D | undefined = parsedSvgPolys[0]?.[0];
const sampledSvgCloud: Float32Array = sampleSvgPathPoints(
  'M 0 0 L 10 0 L 5 10 Z',
  60,
  chosenShapeMode,
  42
);
const sampledShapeCloud: Float32Array = sampleShapeTargetPoints(
  chosenShapeTarget,
  60,
  chosenShapeMode,
  42
);
const text3dSampleOpts: Text3DSampleOptions = {
  mode: chosenTextMode,
  depth: 0.45,
  aspect: 1.6,
  seed: 42,
};
const sampledText3dCloud: Float32Array = sampleText3DPoints('PRO', 60, text3dSampleOpts);
const morphTargetOpts: MorphTargetOptions = {
  textMode: chosenTextMode,
  shapeMode: chosenShapeMode,
  textDepth: 0.45,
  seed: 42,
};
const sampledMorphCloud: Float32Array = sampleMorphTarget('torus-knot', 60, morphTargetOpts);
clearShapeSampleCache();
const shape3dOptionsCheck: ParticleOptions = normalizeOptions({
  pattern: 'shape-morph',
  shapeTarget: chosenShapeTarget,
  shapePath: 'M 0 0 L 10 0 L 5 10 Z',
  shapeMode: chosenShapeMode,
  textDepth: 0.45,
  tiltX: 0.25,
  morphSequence: ['torus-knot', 'icosahedron', 'text:PRO'],
  morphProgress: 0.5,
});
const reactShapes3dCheck = (
  <Particles
    pattern="shape-morph"
    shapeTarget={chosenShapeTarget}
    shapePath="M 0 0 L 10 0 L 5 10 Z"
    shapeMode={chosenShapeMode}
    textDepth={0.45}
    tiltX={0.25}
    morphSequence={['torus-knot', 'icosahedron', 'text:PRO']}
    morphProgress={0.5}
    style={{ height: 360 }}
  />
);
const emojiOptionsCheck: ParticleOptions = normalizeOptions({
  pattern: 'emoji-rain',
  shape: 'emoji',
  emojis: ['🚀', '✨'],
  count: 40,
});
const reactEmojiCheck = <Particles shape="emoji" emojis={['🚀', '✨']} />;
const reactTextBurstHookCheck = () => {
  const fire = useReactParticleTextBurst('SHIPPED!', textBurstOpts);
  return fire({ x: 120, y: 120 }, 'LAUNCHED!', { count: 90 });
};
const vueTextBurstHookCheck = () => {
  const fire = useVueParticleTextBurst('SHIPPED!', textBurstOpts);
  return fire({ x: 120, y: 120 }, 'LAUNCHED!', { count: 90 });
};

const _typeEvidence: unknown[] = [
  attachOpts,
  preset,
  found,
  categories,
  paletteKey,
  merged,
  reactPlushyCheck,
  reactInkWashCheck,
  sampledCloud,
  burstTextFn,
  reactTextCheck,
  firstSvgPoint,
  sampledSvgCloud,
  sampledShapeCloud,
  sampledText3dCloud,
  sampledMorphCloud,
  shape3dOptionsCheck,
  reactShapes3dCheck,
  emojiOptionsCheck,
  reactEmojiCheck,
  reactTextBurstHookCheck,
  vueTextBurstHookCheck,
  createWebGL2Renderer,
  isWebGL2Supported(),
  ParticleProElement,
  initDeclarativeParticles,
  destroyDeclarativeParticles,
  Particles,
  ReactParticlePro,
  useReactParticles,
  useReactParticleBurst,
  useReactParticleTextBurst,
  VueParticlePro,
  useVueParticles,
  useVueParticleBurst,
  useVueParticleTextBurst,
  svelteParticles,
  svelteParticleBurst,
];
export type ConsumerCheck = {
  props: ParticlesProps;
  handle: ParticlesHandle;
  metrics: ParticleMetrics;
  evidence: typeof _typeEvidence;
};
`;

    const tscBin = path.join(REPO_ROOT, 'node_modules', 'typescript', 'bin', 'tsc');

    try {
      fs.writeFileSync(path.join(tmpDir, 'consumer.tsx'), consumerTsx, 'utf8');

      // 1. moduleResolution: "bundler"
      const bundlerConfig = path.join(tmpDir, 'tsconfig.bundler.json');
      fs.writeFileSync(
        bundlerConfig,
        JSON.stringify(
          {
            compilerOptions: {
              target: 'ES2022',
              module: 'ESNext',
              moduleResolution: 'bundler',
              jsx: 'react-jsx',
              strict: true,
              skipLibCheck: true,
              noEmit: true,
              lib: ['ES2022', 'DOM', 'DOM.Iterable'],
            },
            include: ['consumer.tsx'],
          },
          null,
          2
        ),
        'utf8'
      );
      execFileSync(process.execPath, [tscBin, '-p', bundlerConfig], {
        cwd: REPO_ROOT,
        encoding: 'utf8',
      });

      // 2. moduleResolution: "nodenext"
      const nodenextConfig = path.join(tmpDir, 'tsconfig.nodenext.json');
      fs.writeFileSync(
        nodenextConfig,
        JSON.stringify(
          {
            compilerOptions: {
              target: 'ES2022',
              module: 'NodeNext',
              moduleResolution: 'NodeNext',
              jsx: 'react-jsx',
              strict: true,
              skipLibCheck: true,
              noEmit: true,
              lib: ['ES2022', 'DOM', 'DOM.Iterable'],
            },
            include: ['consumer.tsx'],
          },
          null,
          2
        ),
        'utf8'
      );
      execFileSync(process.execPath, [tscBin, '-p', nodenextConfig], {
        cwd: REPO_ROOT,
        encoding: 'utf8',
      });
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
