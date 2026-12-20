import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  Particles,
  patterns,
  designStyles,
  shapes,
  interactions,
  blendModes,
  renderers,
  textModes,
  builtinShapeTargets,
  shapeModes,
  defaults,
  normalizeOptions,
  position,
  scheduler,
  is3dPattern,
  createRng,
  sampleTextPoints,
  clearTextSampleCache,
  parseSvgPathToPolylines,
  sampleSvgPathPoints,
  sampleShapeTargetPoints,
  sampleText3DPoints,
  sampleMorphTarget,
  clearShapeSampleCache,
} from 'particlepro';

/**
 * Lightweight, instrumented Canvas 2D + DOM environment harness for Node unit tests.
 * Note: This tests deterministic engine math, lifecycle, scheduling, validation, and
 * Canvas 2D command emission in Node — NOT real browser GPU compositing.
 */
function createCanvasMock(width = 400, height = 300, options = {}) {
  const withFillText = options.withFillText ?? true;
  const drawLog = [];
  const listeners = new Map();
  let totalActiveListeners = 0;

  const state = {
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    lineCap: 'butt',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    shadowBlur: 0,
    shadowColor: 'transparent',
    font: '12px sans-serif',
    textAlign: 'start',
    textBaseline: 'alphabetic',
  };

  function record(op, args) {
    drawLog.push({
      op,
      args,
      alpha: state.globalAlpha,
      gco: state.globalCompositeOperation,
      fillStyle: typeof state.fillStyle === 'string' ? state.fillStyle : '[gradient]',
      strokeStyle: state.strokeStyle,
      lineWidth: state.lineWidth,
      lineCap: state.lineCap,
      shadowBlur: state.shadowBlur,
    });
  }

  const ctx = {
    get fillStyle() {
      return state.fillStyle;
    },
    set fillStyle(v) {
      state.fillStyle = v;
    },
    get strokeStyle() {
      return state.strokeStyle;
    },
    set strokeStyle(v) {
      state.strokeStyle = v;
    },
    get lineWidth() {
      return state.lineWidth;
    },
    set lineWidth(v) {
      state.lineWidth = v;
    },
    get lineCap() {
      return state.lineCap;
    },
    set lineCap(v) {
      state.lineCap = v;
    },
    get globalAlpha() {
      return state.globalAlpha;
    },
    set globalAlpha(v) {
      state.globalAlpha = v;
    },
    get globalCompositeOperation() {
      return state.globalCompositeOperation;
    },
    set globalCompositeOperation(v) {
      state.globalCompositeOperation = v;
    },
    get shadowBlur() {
      return state.shadowBlur;
    },
    set shadowBlur(v) {
      state.shadowBlur = v;
    },
    get shadowColor() {
      return state.shadowColor;
    },
    set shadowColor(v) {
      state.shadowColor = v;
    },
    get font() {
      return state.font;
    },
    set font(v) {
      state.font = v;
    },
    get textAlign() {
      return state.textAlign;
    },
    set textAlign(v) {
      state.textAlign = v;
    },
    get textBaseline() {
      return state.textBaseline;
    },
    set textBaseline(v) {
      state.textBaseline = v;
    },
    setTransform(a, b, c, d, e, f) {
      record('setTransform', [a, b, c, d, e, f]);
    },
    clearRect(x, y, w, h) {
      record('clearRect', [x, y, w, h]);
    },
    fillRect(x, y, w, h) {
      record('fillRect', [x, y, w, h]);
    },
    beginPath() {
      record('beginPath', []);
    },
    closePath() {
      record('closePath', []);
    },
    moveTo(x, y) {
      record('moveTo', [x, y]);
    },
    lineTo(x, y) {
      record('lineTo', [x, y]);
    },
    bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x, y) {
      record('bezierCurveTo', [cp1x, cp1y, cp2x, cp2y, x, y]);
    },
    arc(x, y, r, s, e) {
      record('arc', [x, y, r, s, e]);
    },
    fill() {
      record('fill', []);
    },
    stroke() {
      record('stroke', []);
    },
    save() {
      record('save', []);
    },
    restore() {
      record('restore', []);
    },
    translate(x, y) {
      record('translate', [x, y]);
    },
    rotate(angle) {
      record('rotate', [angle]);
    },
    createRadialGradient(x0, y0, r0, x1, y1, r1) {
      const stops = [];
      record('createRadialGradient', [x0, y0, r0, x1, y1, r1]);
      return {
        addColorStop(offset, color) {
          stops.push([offset, color]);
        },
        stops,
      };
    },
  };

  if (withFillText) {
    ctx.fillText = (text, x, y) => {
      record('fillText', [text, x, y]);
    };
  }

  const canvas = {
    width: 0,
    height: 0,
    style: {},
    getContext(kind) {
      return kind === '2d' ? ctx : null;
    },
    getBoundingClientRect() {
      return { left: 0, top: 0, width, height, right: width, bottom: height };
    },
    addEventListener(type, fn) {
      let set = listeners.get(type);
      if (!set) {
        set = new Set();
        listeners.set(type, set);
      }
      if (!set.has(fn)) {
        set.add(fn);
        totalActiveListeners += 1;
      }
    },
    removeEventListener(type, fn) {
      const set = listeners.get(type);
      if (set && set.delete(fn)) {
        totalActiveListeners -= 1;
      }
    },
    dispatchEvent(type, event) {
      const set = listeners.get(type);
      if (!set) return;
      for (const fn of Array.from(set)) {
        fn(event);
      }
    },
    get activeListenerCount() {
      return totalActiveListeners;
    },
    drawLog,
    clearLog() {
      drawLog.length = 0;
    },
  };

  return canvas;
}

function installTestEnv() {
  const saved = {
    window: globalThis.window,
    document: globalThis.document,
    ResizeObserver: globalThis.ResizeObserver,
    IntersectionObserver: globalThis.IntersectionObserver,
    requestAnimationFrame: globalThis.requestAnimationFrame,
    cancelAnimationFrame: globalThis.cancelAnimationFrame,
  };

  const docListeners = new Map();
  let docListenerCount = 0;

  const mediaListeners = new Set();
  const motionMedia = {
    matches: false,
    media: '(prefers-reduced-motion: reduce)',
    addEventListener(type, fn) {
      if (type === 'change') mediaListeners.add(fn);
    },
    removeEventListener(type, fn) {
      if (type === 'change') mediaListeners.delete(fn);
    },
    setMatches(val) {
      motionMedia.matches = Boolean(val);
      for (const fn of Array.from(mediaListeners)) {
        fn({ matches: motionMedia.matches });
      }
    },
  };

  const resizeObservers = new Set();
  class MockResizeObserver {
    constructor(cb) {
      this.cb = cb;
      this.targets = new Set();
      resizeObservers.add(this);
    }
    observe(target) {
      this.targets.add(target);
    }
    unobserve(target) {
      this.targets.delete(target);
    }
    disconnect() {
      this.targets.clear();
      resizeObservers.delete(this);
    }
  }

  const intersectionObservers = new Set();
  class MockIntersectionObserver {
    constructor(cb) {
      this.cb = cb;
      this.targets = new Set();
      intersectionObservers.add(this);
    }
    observe(target) {
      this.targets.add(target);
    }
    unobserve(target) {
      this.targets.delete(target);
    }
    disconnect() {
      this.targets.clear();
      intersectionObservers.delete(this);
    }
    trigger(isIntersecting, target) {
      this.cb([{ isIntersecting, target: target ?? Array.from(this.targets)[0] }]);
    }
  }

  let nextRafId = 1;
  const rafCallbacks = new Map();
  let rafScheduleCalls = 0;
  let rafCancelCalls = 0;

  globalThis.requestAnimationFrame = (cb) => {
    rafScheduleCalls += 1;
    const id = nextRafId++;
    rafCallbacks.set(id, cb);
    return id;
  };

  globalThis.cancelAnimationFrame = (id) => {
    rafCancelCalls += 1;
    rafCallbacks.delete(id);
  };

  globalThis.ResizeObserver = MockResizeObserver;
  globalThis.IntersectionObserver = MockIntersectionObserver;

  globalThis.window = {
    devicePixelRatio: 1,
    matchMedia(query) {
      if (query.includes('prefers-reduced-motion')) {
        return motionMedia;
      }
      return {
        matches: false,
        media: query,
        addEventListener() {},
        removeEventListener() {},
      };
    },
  };

  globalThis.document = {
    hidden: false,
    addEventListener(type, fn) {
      let set = docListeners.get(type);
      if (!set) {
        set = new Set();
        docListeners.set(type, set);
      }
      if (!set.has(fn)) {
        set.add(fn);
        docListenerCount += 1;
      }
    },
    removeEventListener(type, fn) {
      const set = docListeners.get(type);
      if (set && set.delete(fn)) {
        docListenerCount -= 1;
      }
    },
    querySelector() {
      return null;
    },
  };

  return {
    motionMedia,
    resizeObservers,
    intersectionObservers,
    get docListenerCount() {
      return docListenerCount;
    },
    get mediaListenerCount() {
      return mediaListeners.size;
    },
    get pendingRafCount() {
      return rafCallbacks.size;
    },
    get rafScheduleCalls() {
      return rafScheduleCalls;
    },
    get rafCancelCalls() {
      return rafCancelCalls;
    },
    resetRafCounters() {
      rafScheduleCalls = 0;
      rafCancelCalls = 0;
    },
    flushRaf(timestamp) {
      const batch = Array.from(rafCallbacks.entries());
      rafCallbacks.clear();
      for (const [, cb] of batch) {
        cb(timestamp);
      }
      return batch.length;
    },
    triggerAllIntersections(isIntersecting) {
      for (const obs of Array.from(intersectionObservers)) {
        obs.trigger(isIntersecting);
      }
    },
    restore() {
      globalThis.window = saved.window;
      globalThis.document = saved.document;
      globalThis.ResizeObserver = saved.ResizeObserver;
      globalThis.IntersectionObserver = saved.IntersectionObserver;
      globalThis.requestAnimationFrame = saved.requestAnimationFrame;
      globalThis.cancelAnimationFrame = saved.cancelAnimationFrame;
    },
  };
}

function assertAllDrawArgsFinite(drawLog, label) {
  assert.ok(drawLog.length > 0, `${label}: expected at least one draw operation`);
  for (const entry of drawLog) {
    for (const arg of entry.args) {
      if (typeof arg === 'number') {
        assert.ok(
          Number.isFinite(arg),
          `${label}: non-finite number ${arg} in ${entry.op}(${JSON.stringify(entry.args)})`
        );
      }
    }
    assert.ok(
      Number.isFinite(entry.alpha),
      `${label}: non-finite alpha ${entry.alpha}`
    );
  }
}

describe('ParticlePro Core Engine', () => {
  let env;

  beforeEach(() => {
    env = installTestEnv();
  });

  afterEach(() => {
    assert.equal(
      scheduler.size,
      0,
      'scheduler must have 0 active tasks after each test'
    );
    env.restore();
  });

  it('produces byte-identical particle positions and canvas draw calls for deterministic seed: 42', () => {
    const c1 = createCanvasMock(400, 300);
    const c2 = createCanvasMock(400, 300);
    const c3 = createCanvasMock(400, 300);

    const opts = {
      seed: 42,
      pattern: 'galaxy',
      shape: 'star',
      count: 60,
      links: { enabled: true, distance: 110, opacity: 0.3, width: 1 },
      autoStart: false,
    };

    const p1 = new Particles(c1, opts);
    const p2 = new Particles(c2, opts);
    const p3 = new Particles(c3, { ...opts, seed: 99 });

    assert.deepEqual(p1.points, p2.points, 'seed 42 seed points must be identical');
    assert.notDeepEqual(p1.points, p3.points, 'different seeds must produce different points');

    c1.clearLog();
    c2.clearLog();
    c3.clearLog();

    p1.seek(1.75);
    p2.seek(1.75);
    p3.seek(1.75);

    const serialized1 = JSON.stringify(c1.drawLog);
    const serialized2 = JSON.stringify(c2.drawLog);
    const serialized3 = JSON.stringify(c3.drawLog);

    assert.ok(c1.drawLog.length > 60, 'expected substantial draw call log');
    assert.equal(serialized1, serialized2, 'seed 42 draw calls must be byte-identical');
    assert.notEqual(serialized1, serialized3, 'seed 99 draw calls must differ');

    // Also verify createRng directly
    const rngA = createRng(42);
    const rngB = createRng(42);
    for (let i = 0; i < 20; i++) {
      assert.equal(rngA(), rngB());
    }

    p1.destroy();
    p2.destroy();
    p3.destroy();
  });

  it('evaluates all 100 built-in patterns (milestone #100 magnetic-dipole included!) to strictly finite [x, y, z] across extreme times and boundary seeds', () => {
    assert.equal(patterns.length, 100, 'expected exactly 100 built-in patterns');
    assert.ok(patterns.includes('fluid-ring'), 'patterns must include fluid-ring');
    assert.ok(patterns.includes('pastel-orbs'), 'patterns must include pastel-orbs');
    for (const v12Pattern of [
      'flying-swords',
      'spirit-arrows',
      'bagua-array',
      'hanzi-stream',
      'matrix-rain',
    ]) {
      assert.ok(patterns.includes(v12Pattern), `patterns must include ${v12Pattern}`);
    }
    for (const v13Pattern of ['text', 'text-fireworks', 'text-morph', 'text-wave']) {
      assert.ok(patterns.includes(v13Pattern), `patterns must include ${v13Pattern}`);
    }
    for (const v14Pattern of ['text-3d', 'svg-shape', 'shape-3d', 'shape-morph']) {
      assert.ok(patterns.includes(v14Pattern), `patterns must include ${v14Pattern}`);
    }
    for (const v141Pattern of [
      'agent-swarm',
      'jellyfish',
      'window-rain',
      'breathing-canvas',
      'wave-3d',
      'particle-field-3d',
      'emoji-rain',
      'snake-game',
      'ink-brush',
      'spray-paint',
    ]) {
      assert.ok(patterns.includes(v141Pattern), `patterns must include ${v141Pattern}`);
    }
    for (const dxPattern of [
      'ink-scroll-wash',
      'gold-devouring-bugs',
      'yin-yang-spiral',
      'sakura-yin-yang',
      'summoning-formation',
      'seal-script-wall',
      'sword-rain',
      'lightning-network',
      'spirit-sword-orbit',
      'lotus-flame-array',
      'moonlit-bubbles',
    ]) {
      assert.ok(patterns.includes(dxPattern), `patterns must include ${dxPattern}`);
      assert.equal(is3dPattern(dxPattern), false, `${dxPattern} must be classified as 2D`);
    }
    for (const mc3d of ['black-hole', 'strange-attractor']) {
      assert.ok(patterns.includes(mc3d), `patterns must include ${mc3d}`);
      assert.equal(is3dPattern(mc3d), true, `${mc3d} must be classified as 3D`);
    }
    for (const mc2d of [
      'ascii-plasma',
      'silk-ribbons',
      'storm-lightning',
      'petal-shatter',
      'lissajous-orbit',
      'metaball-drift',
      'sky-lanterns',
      'bento-border-glow',
      'kinetic-halftone-wave',
      'type-orbital-ring',
    ]) {
      assert.ok(patterns.includes(mc2d), `patterns must include ${mc2d}`);
      assert.equal(is3dPattern(mc2d), false, `${mc2d} must be classified as 2D`);
    }
    assert.ok(patterns.includes('warp-sparks'), 'patterns must include warp-sparks');
    assert.equal(is3dPattern('warp-sparks'), true, 'warp-sparks must be classified as 3D');
    for (const ds2d of ['stardust-veil', 'bokeh-dust', 'hand-sparkler', 'spark-cascade']) {
      assert.ok(patterns.includes(ds2d), `patterns must include ${ds2d}`);
      assert.equal(is3dPattern(ds2d), false, `${ds2d} must be classified as 2D`);
    }
    for (const absPat of [
      'wave-mesh-ribbon',
      'voxel-heightfield',
      'nebula-wave-dunes',
      'harmonic-line-wave',
      'flow-halftone-field',
      'emerald-bokeh-wave',
      'radial-dot-tunnel',
      'string-art-vortex',
    ]) {
      assert.ok(patterns.includes(absPat), `patterns must include ${absPat}`);
      assert.equal(is3dPattern(absPat), false, `${absPat} must be classified as 2D`);
    }
    assert.ok(patterns.includes('noise-sphere'), 'patterns must include noise-sphere');
    assert.equal(is3dPattern('noise-sphere'), true, 'noise-sphere must be classified as 3D');
    for (const s2d of [
      'audio-halo-ring',
      'holo-bust',
      'stardust-release',
      'data-grid-plane',
      'contour-lines',
      'plasma-orb-shell',
      'atomic-orbital',
    ]) {
      assert.ok(patterns.includes(s2d), `patterns must include ${s2d}`);
      assert.equal(is3dPattern(s2d), false, `${s2d} must be classified as 2D`);
    }
    assert.ok(patterns.includes('magnetic-dipole'), 'patterns must include magnetic-dipole');
    assert.equal(is3dPattern('magnetic-dipole'), true, 'magnetic-dipole must be classified as 3D');
    assert.equal(is3dPattern('text-3d'), true, 'text-3d must be classified as 3D');
    assert.equal(is3dPattern('shape-3d'), true, 'shape-3d must be classified as 3D');
    assert.equal(is3dPattern('shape-morph'), true, 'shape-morph must be classified as 3D');
    assert.equal(is3dPattern('svg-shape'), false, 'svg-shape must be classified as 2D');
    assert.equal(is3dPattern('wave-3d'), true, 'wave-3d must be classified as 3D');
    assert.equal(is3dPattern('particle-field-3d'), true, 'particle-field-3d must be classified as 3D');
    for (const v141Pattern2d of [
      'agent-swarm',
      'jellyfish',
      'window-rain',
      'breathing-canvas',
      'emoji-rain',
      'snake-game',
      'ink-brush',
      'spray-paint',
    ]) {
      assert.equal(is3dPattern(v141Pattern2d), false, `${v141Pattern2d} must be classified as 2D`);
    }

    assert.equal(builtinShapeTargets.length, 16, 'expected exactly 16 built-in shape targets');
    assert.deepEqual([...shapeModes], ['fill', 'outline'], 'shapeModes must equal ["fill", "outline"]');

    const times = [0, 0.5, 1, 100, 10000];
    const boundaryVals = [0, 0.5, 1];
    const seedPoints = [];

    for (const v of boundaryVals) {
      seedPoints.push({
        a: v,
        b: v,
        c: v,
        d: v,
        sizeFactor: v,
        colorIndex: 0,
        phase: v * Math.PI * 2,
      });
    }
    // Cross-boundary combinations (e.g., a=0, b=1, c=0.5, d=0)
    seedPoints.push(
      { a: 0, b: 1, c: 0, d: 1, sizeFactor: 0, colorIndex: 0, phase: 0 },
      { a: 1, b: 0, c: 1, d: 0, sizeFactor: 1, colorIndex: 1, phase: Math.PI },
      { a: 0, b: 0.5, c: 1, d: 0.5, sizeFactor: 0.5, colorIndex: 2, phase: 1 }
    );

    for (const pat of patterns) {
      const normalized = normalizeOptions({
        pattern: pat,
        gravity: 0.5,
        turbulence: 1.2,
        spread: 1.5,
      });

      for (const t of times) {
        for (const pt of seedPoints) {
          const coords = position(pat, pt, t, normalized.spread, normalized);
          assert.equal(coords.length, 3, `${pat} must return a 3-tuple`);
          for (let axis = 0; axis < 3; axis++) {
            assert.ok(
              typeof coords[axis] === 'number' && Number.isFinite(coords[axis]),
              `${pat} produced non-finite axis[${axis}]=${coords[axis]} at t=${t}, point=${JSON.stringify(pt)}`
            );
          }
        }
      }
    }
  });

  it('strictly validates options and isolates mutable arrays/objects from external mutation', () => {
    // Unknown top-level and nested keys
    assert.throws(() => normalizeOptions({ unknownKey: 123 }), TypeError);
    assert.throws(() => normalizeOptions({ links: { bogus: true } }), TypeError);
    assert.throws(() => normalizeOptions(null), TypeError);
    assert.throws(() => normalizeOptions([]), TypeError);

    // Invalid enums
    assert.deepEqual([...textModes], ['fill', 'outline']);
    assert.deepEqual([...shapeModes], ['fill', 'outline']);
    assert.equal(builtinShapeTargets.length, 16);
    assert.throws(() => normalizeOptions({ pattern: 'not-a-pattern' }), TypeError);
    assert.throws(() => normalizeOptions({ style: 'invalid-style' }), TypeError);
    assert.throws(() => normalizeOptions({ shape: 'octagon' }), TypeError);
    assert.throws(() => normalizeOptions({ interactionMode: 'explode' }), TypeError);
    assert.throws(() => normalizeOptions({ blendMode: 'overlay' }), TypeError);
    assert.throws(() => normalizeOptions({ renderer: 'webgpu' }), TypeError);
    assert.throws(() => normalizeOptions({ textMode: 'stroke' }), TypeError);
    assert.throws(() => normalizeOptions({ textMode: 123 }), TypeError);

    // Invalid v1.4.0 shape/SVG/3D/morph options
    assert.throws(() => normalizeOptions({ shapeTarget: 'dodecahedron' }), TypeError);
    assert.throws(() => normalizeOptions({ shapeTarget: 123 }), TypeError);
    assert.throws(() => normalizeOptions({ shapePath: 123 }), TypeError);
    assert.throws(() => normalizeOptions({ shapePath: null }), TypeError);
    assert.throws(() => normalizeOptions({ shapePath: ['M 0 0 L 10 10'] }), TypeError);
    assert.throws(() => normalizeOptions({ shapeMode: 'stroke' }), TypeError);
    assert.throws(() => normalizeOptions({ shapeMode: 42 }), TypeError);
    assert.throws(() => normalizeOptions({ morphSequence: [] }), TypeError);
    assert.throws(() => normalizeOptions({ morphSequence: ['torus-knot', '   '] }), TypeError);
    assert.throws(() => normalizeOptions({ morphSequence: [123] }), TypeError);
    assert.throws(() => normalizeOptions({ morphSequence: 'torus-knot' }), TypeError);

    // Invalid typography options: text, textFont, textWeight
    assert.throws(() => normalizeOptions({ text: '' }), TypeError);
    assert.throws(() => normalizeOptions({ text: '   ' }), TypeError);
    assert.throws(() => normalizeOptions({ text: [] }), TypeError);
    assert.throws(() => normalizeOptions({ text: ['OK', '   '] }), TypeError);
    assert.throws(() => normalizeOptions({ text: [42] }), TypeError);
    assert.throws(() => normalizeOptions({ text: 42 }), TypeError);
    assert.throws(() => normalizeOptions({ textFont: '' }), TypeError);
    assert.throws(() => normalizeOptions({ textFont: '   ' }), TypeError);
    assert.throws(() => normalizeOptions({ textFont: 123 }), TypeError);
    assert.throws(() => normalizeOptions({ textWeight: '' }), TypeError);
    assert.throws(() => normalizeOptions({ textWeight: '   ' }), TypeError);
    assert.throws(() => normalizeOptions({ textWeight: true }), TypeError);
    assert.throws(() => normalizeOptions({ textWeight: 99 }), RangeError);
    assert.throws(() => normalizeOptions({ textWeight: 901 }), RangeError);
    assert.throws(() => normalizeOptions({ textWeight: Number.NaN }), RangeError);

    // NaN / Infinity / -Infinity
    assert.throws(() => normalizeOptions({ speed: Number.NaN }), RangeError);
    assert.throws(() => normalizeOptions({ size: Number.POSITIVE_INFINITY }), RangeError);
    assert.throws(() => normalizeOptions({ gravity: Number.NEGATIVE_INFINITY }), RangeError);
    assert.throws(() => normalizeOptions({ links: { distance: Number.NaN } }), RangeError);

    // Out-of-range numeric bounds
    const outOfRangeCases = [
      { count: -1 },
      { count: 50001 },
      { speed: -0.1 },
      { speed: 20.1 },
      { size: 0.05 },
      { size: 101 },
      { sizeVariation: -0.01 },
      { sizeVariation: 1.1 },
      { opacity: -0.1 },
      { opacity: 1.5 },
      { glow: -1 },
      { glow: 31 },
      { trail: -0.1 },
      { trail: 0.96 },
      { gravity: -2.1 },
      { gravity: 2.1 },
      { turbulence: -0.1 },
      { turbulence: 3.1 },
      { spread: 0.05 },
      { spread: 5.1 },
      { rotation: -11 },
      { rotation: 11 },
      { perspective: 50 },
      { perspective: 5001 },
      { interaction: -1 },
      { interaction: 501 },
      { interactionStrength: -0.1 },
      { interactionStrength: 5.1 },
      { pixelRatio: 0.4 },
      { pixelRatio: 4.5 },
      { maxFps: 10 },
      { maxFps: 241 },
      { textSpring: 0.01 },
      { textSpring: 0.51 },
      { textSpring: Number.NaN },
      { textInterval: 0.9 },
      { textInterval: 20.1 },
      { textInterval: Number.POSITIVE_INFINITY },
      { textDepth: 0.04 },
      { textDepth: 1.51 },
      { textDepth: Number.NaN },
      { tiltX: -1.51 },
      { tiltX: 1.51 },
      { tiltX: Number.POSITIVE_INFINITY },
      { morphProgress: -0.01 },
      { morphProgress: 1.01 },
      { morphProgress: Number.NaN },
      { morphProgress: Number.NEGATIVE_INFINITY },
      { morphProgress: '0.5' },
    ];
    for (const bad of outOfRangeCases) {
      assert.throws(
        () => normalizeOptions(bad),
        RangeError,
        `expected RangeError for ${JSON.stringify(bad)}`
      );
    }

    // Non-integer count & seed
    assert.throws(() => normalizeOptions({ count: 12.5 }), TypeError);
    assert.throws(() => normalizeOptions({ seed: 3.14 }), TypeError);
    assert.throws(() => normalizeOptions({ seed: '42' }), TypeError);

    // Empty / invalid color arrays
    assert.throws(() => normalizeOptions({ colors: [] }), TypeError);
    assert.throws(() => normalizeOptions({ colors: ['   '] }), TypeError);
    assert.throws(() => normalizeOptions({ colors: [123] }), TypeError);
    assert.throws(() => normalizeOptions({ colors: '#ffffff' }), TypeError);

    // Invalid v1.4.1 emojis option
    assert.throws(() => normalizeOptions({ emojis: [] }), TypeError);
    assert.throws(() => normalizeOptions({ emojis: [''] }), TypeError);
    assert.throws(() => normalizeOptions({ emojis: ['   '] }), TypeError);
    assert.throws(() => normalizeOptions({ emojis: ['🚀', ''] }), TypeError);
    assert.throws(() => normalizeOptions({ emojis: [123] }), TypeError);
    assert.throws(() => normalizeOptions({ emojis: [null] }), TypeError);
    assert.throws(() => normalizeOptions({ emojis: '🚀' }), TypeError);
    assert.throws(() => normalizeOptions({ emojis: null }), TypeError);

    // Color array, text array, morphSequence array, emojis array & links isolation from external mutation
    const inputColors = ['#ff0000', '#00ff00'];
    const inputText = ['HELLO', 'WORLD'];
    const inputMorphSeq = ['  torus-knot ', 'icosahedron', ' text:PRO '];
    const inputEmojis = ['  🤖 ', '⚡'];
    const inputLinks = { enabled: true, distance: 140 };
    const normalized = normalizeOptions({
      colors: inputColors,
      text: inputText,
      textFont: '  Inter, sans-serif  ',
      textWeight: 700,
      textMode: 'outline',
      textSpring: 0.2,
      textInterval: 4.5,
      shapeTarget: 'mobius',
      shapePath: 'M 0 0 L 10 0 L 5 10 Z',
      shapeMode: 'fill',
      textDepth: 0.65,
      tiltX: -0.4,
      morphSequence: inputMorphSeq,
      morphProgress: 0.5,
      emojis: inputEmojis,
      links: inputLinks,
    });

    inputColors.push('#0000ff');
    inputColors[0] = '#111111';
    inputText.push('MUTATED');
    inputText[0] = 'CHANGED';
    inputMorphSeq.push('MUTATED_TARGET');
    inputMorphSeq[0] = 'CHANGED_TARGET';
    inputEmojis.push('🔥');
    inputEmojis[0] = '💥';
    inputLinks.distance = 999;

    assert.deepEqual(normalized.colors, ['#ff0000', '#00ff00']);
    assert.deepEqual(normalized.text, ['HELLO', 'WORLD']);
    assert.equal(normalized.textFont, 'Inter, sans-serif');
    assert.equal(normalized.textWeight, '700');
    assert.equal(normalized.textMode, 'outline');
    assert.equal(normalized.textSpring, 0.2);
    assert.equal(normalized.textInterval, 4.5);
    assert.equal(normalized.shapeTarget, 'mobius');
    assert.equal(normalized.shapePath, 'M 0 0 L 10 0 L 5 10 Z');
    assert.equal(normalized.shapeMode, 'fill');
    assert.equal(normalized.textDepth, 0.65);
    assert.equal(normalized.tiltX, -0.4);
    assert.deepEqual(normalized.morphSequence, ['torus-knot', 'icosahedron', 'text:PRO']);
    assert.equal(normalized.morphProgress, 0.5);
    assert.deepEqual(normalized.emojis, ['🤖', '⚡']);
    assert.equal(normalized.links.distance, 140);

    // morphProgress boundary values (null, 0, 1) and empty shapePath are valid
    assert.equal(normalizeOptions({ morphProgress: null }).morphProgress, null);
    assert.equal(normalizeOptions({ morphProgress: 0 }).morphProgress, 0);
    assert.equal(normalizeOptions({ morphProgress: 1 }).morphProgress, 1);
    assert.equal(normalizeOptions({ shapePath: '' }).shapePath, '');

    // Single string text normalizes into a single-element trimmed array
    const singleTextNorm = normalizeOptions({ text: '  LAUNCH  ', textWeight: 'bold' });
    assert.deepEqual(singleTextNorm.text, ['LAUNCH']);
    assert.equal(singleTextNorm.textWeight, 'bold');

    // Defaults remain unmutated
    const defaultNorm = normalizeOptions();
    defaultNorm.colors.push('#deadbeef');
    defaultNorm.text.push('EXTRA');
    defaultNorm.morphSequence.push('EXTRA_SHAPE');
    defaultNorm.emojis.push('🦄');
    assert.equal(defaults.colors.includes('#deadbeef'), false);
    assert.equal(defaults.text.includes('EXTRA'), false);
    assert.equal(defaults.morphSequence.includes('EXTRA_SHAPE'), false);
    assert.equal(defaults.emojis.includes('🦄'), false);
  });

  it('survives 50 consecutive mount + configure + render + destroy cycles with zero listener, observer, or scheduler leaks and throws post-destroy', () => {
    const canvas = createCanvasMock(320, 240);
    let lastInstance = null;

    for (let i = 0; i < 50; i++) {
      const inst = new Particles(canvas, {
        pattern: patterns[i % patterns.length],
        shape: shapes[i % shapes.length],
        count: 25,
        seed: i + 1,
        autoStart: true,
      });
      inst.configure({ speed: 1.5, count: 30, links: i % 2 === 0 });
      inst.render();
      env.flushRaf(16 * (i + 1));
      inst.destroy();
      // Idempotent second destroy must not throw
      inst.destroy();
      lastInstance = inst;
    }

    assert.equal(canvas.activeListenerCount, 0, '0 lingering canvas listeners');
    assert.equal(env.docListenerCount, 0, '0 lingering document listeners');
    assert.equal(env.mediaListenerCount, 0, '0 lingering matchMedia listeners');
    assert.equal(env.resizeObservers.size, 0, '0 active ResizeObservers');
    assert.equal(env.intersectionObservers.size, 0, '0 active IntersectionObservers');
    assert.equal(scheduler.size, 0, '0 active scheduler tasks');
    assert.equal(scheduler.active, false, 'scheduler rAF must be inactive');
    assert.equal(env.pendingRafCount, 0, '0 pending rAF callbacks');

    // Post-destroy calls must throw
    assert.equal(lastInstance.destroyed, true);
    assert.throws(() => lastInstance.render(), /destroyed/i);
    assert.throws(() => lastInstance.configure({ count: 10 }), /destroyed/i);
    assert.throws(() => lastInstance.start(), /destroyed/i);
    assert.throws(() => lastInstance.resize(), /destroyed/i);
    assert.throws(() => lastInstance.seek(1), /destroyed/i);
    assert.throws(() => lastInstance.setPointer([10, 10]), /destroyed/i);
  });

  it('shares a single rAF callback across 3 concurrent instances and cancels rAF when all pause/destroy', () => {
    const c1 = createCanvasMock(200, 200);
    const c2 = createCanvasMock(200, 200);
    const c3 = createCanvasMock(200, 200);

    env.resetRafCounters();

    const p1 = new Particles(c1, { count: 15, seed: 1, autoStart: true });
    const p2 = new Particles(c2, { count: 15, seed: 2, autoStart: true });
    const p3 = new Particles(c3, { count: 15, seed: 3, autoStart: true });

    assert.equal(scheduler.size, 3, 'scheduler should track all 3 instances');
    assert.equal(scheduler.active, true, 'scheduler should be active');
    assert.equal(env.pendingRafCount, 1, '3 instances must share exactly 1 pending rAF callback');
    assert.equal(env.rafScheduleCalls, 1, 'only 1 requestAnimationFrame call on mount of 3 instances');

    c1.clearLog();
    c2.clearLog();
    c3.clearLog();

    // Advance two frames so all 3 render and advance time
    env.flushRaf(100);
    assert.equal(env.pendingRafCount, 1, 'still 1 shared rAF callback after tick');
    env.flushRaf(120);

    assert.ok(c1.drawLog.length > 0 && c2.drawLog.length > 0 && c3.drawLog.length > 0);
    assert.ok(p1.time > 0 && p2.time > 0 && p3.time > 0);

    // Pause 1 and destroy 1 -> still 1 active task
    p1.pause();
    p2.destroy();
    assert.equal(scheduler.size, 1);
    assert.equal(scheduler.active, true);
    assert.equal(env.pendingRafCount, 1);

    // Pause final instance -> cancels rAF completely
    const cancelsBefore = env.rafCancelCalls;
    p3.pause();
    assert.equal(scheduler.size, 0);
    assert.equal(scheduler.active, false);
    assert.equal(env.pendingRafCount, 0);
    assert.equal(env.rafCancelCalls, cancelsBefore + 1, 'cancelAnimationFrame must be called');

    p1.destroy();
    p3.destroy();
  });

  it('pauses drawing offscreen via IntersectionObserver and resumes when intersecting again', () => {
    const canvas = createCanvasMock(300, 200);
    const p = new Particles(canvas, {
      count: 20,
      seed: 7,
      autoPauseOffscreen: true,
      autoStart: true,
    });

    assert.equal(env.intersectionObservers.size, 1);
    assert.equal(p.getMetrics().visible, true);

    // Render 2 baseline frames
    env.flushRaf(100);
    env.flushRaf(120);
    const timeBeforeOffscreen = p.time;
    assert.ok(timeBeforeOffscreen > 0);

    // Scroll offscreen
    env.triggerAllIntersections(false);
    assert.equal(p.getMetrics().visible, false);

    canvas.clearLog();
    env.flushRaf(140);
    env.flushRaf(160);
    assert.equal(canvas.drawLog.length, 0, 'no draw calls while offscreen');
    assert.equal(p.time, timeBeforeOffscreen, 'time must not advance while offscreen');

    // Scroll back onscreen
    env.triggerAllIntersections(true);
    assert.equal(p.getMetrics().visible, true);

    env.flushRaf(180);
    env.flushRaf(200);
    assert.ok(canvas.drawLog.length > 0, 'drawing must resume when back onscreen');
    assert.ok(p.time > timeBeforeOffscreen, 'time must resume advancing');

    p.destroy();
  });

  it('freezes animation and suppresses pointer interaction under prefers-reduced-motion: reduce', () => {
    env.motionMedia.matches = true;

    const cReduced = createCanvasMock(300, 300);
    const pReduced = new Particles(cReduced, {
      pattern: 'constellation',
      count: 30,
      seed: 42,
      interaction: 250,
      interactionMode: 'repel',
      interactionStrength: 3,
      respectReducedMotion: true,
      autoStart: true,
    });

    assert.equal(pReduced.getMetrics().reducedMotion, true);

    // Animation frames must NOT advance time or redraw
    cReduced.clearLog();
    env.flushRaf(100);
    env.flushRaf(120);
    assert.equal(pReduced.time, 0, 'time must remain frozen under reduced motion');
    assert.equal(cReduced.drawLog.length, 0, 'tick must skip rendering under reduced motion');

    // Pointer interaction must be suppressed when respectReducedMotion: true
    cReduced.clearLog();
    pReduced.setPointer(null);
    pReduced.render();
    const withoutPointer = JSON.stringify(cReduced.drawLog);

    cReduced.clearLog();
    pReduced.setPointer([150, 150]);
    pReduced.render();
    const withPointer = JSON.stringify(cReduced.drawLog);

    assert.equal(
      withPointer,
      withoutPointer,
      'pointer displacement must be suppressed when respectReducedMotion is true'
    );

    // When respectReducedMotion is false, animation and pointer should remain active
    const cAllowed = createCanvasMock(300, 300);
    const pAllowed = new Particles(cAllowed, {
      pattern: 'constellation',
      count: 30,
      seed: 42,
      interaction: 250,
      interactionMode: 'repel',
      interactionStrength: 3,
      respectReducedMotion: false,
      autoStart: true,
    });

    assert.equal(pAllowed.getMetrics().reducedMotion, false);
    env.flushRaf(140);
    env.flushRaf(160);
    assert.ok(pAllowed.time > 0, 'respectReducedMotion: false should still animate');

    pReduced.destroy();
    pAllowed.destroy();
  });

  it('draws all 17 shapes (including sword, arrow, hanzi, symbol, emoji with and without ctx.fillText), all 9 interaction modes, connect strokes, inter-particle links, and motion trails cleanly', () => {
    assert.equal(shapes.length, 17, 'expected 17 built-in shapes');
    for (const extraShape of ['sword', 'arrow', 'hanzi', 'symbol', 'emoji']) {
      assert.ok(shapes.includes(extraShape), `shapes must include ${extraShape}`);
    }
    assert.equal(interactions.length, 9, 'expected 9 built-in interaction modes');
    assert.equal(blendModes.length, 4);
    assert.equal(renderers.length, 3);

    // 1. All 17 shapes (with ctx.fillText available)
    for (const shape of shapes) {
      const canvas = createCanvasMock(300, 200, { withFillText: true });
      const p = new Particles(canvas, {
        pattern: 'constellation',
        shape,
        count: 18,
        seed: 11,
        glow: shape === 'glow' ? 6 : 0,
        autoStart: false,
      });
      canvas.clearLog();
      p.seek(0.5);
      assertAllDrawArgsFinite(canvas.drawLog, `shape=${shape}`);
      const drewPrimitive = canvas.drawLog.some(
        (entry) =>
          entry.op === 'fill' || entry.op === 'stroke' || entry.op === 'fillText'
      );
      assert.ok(drewPrimitive, `shape=${shape} must invoke fill, stroke, or fillText`);
      if (shape === 'hanzi' || shape === 'symbol' || shape === 'emoji') {
        const textOps = canvas.drawLog.filter((entry) => entry.op === 'fillText');
        assert.ok(
          textOps.length > 0,
          `shape=${shape} must invoke ctx.fillText when available`
        );
        for (const op of textOps) {
          assert.equal(typeof op.args[0], 'string');
          assert.ok(op.args[0].length > 0, `shape=${shape} must pass non-empty glyph`);
        }
      }
      p.destroy();
    }

    // 1b. Glyph/custom shapes ('sword', 'arrow', 'hanzi', 'symbol', 'emoji') without ctx.fillText
    for (const shape of ['sword', 'arrow', 'hanzi', 'symbol', 'emoji']) {
      const canvas = createCanvasMock(300, 200, { withFillText: false });
      const p = new Particles(canvas, {
        pattern: 'constellation',
        shape,
        count: 18,
        seed: 11,
        autoStart: false,
      });
      canvas.clearLog();
      p.seek(0.5);
      assertAllDrawArgsFinite(canvas.drawLog, `shape=${shape} (no fillText)`);
      const drewFallback = canvas.drawLog.some(
        (entry) => entry.op === 'fill' || entry.op === 'stroke'
      );
      assert.ok(
        drewFallback,
        `shape=${shape} must render cleanly via fill/stroke when ctx.fillText is absent`
      );
      assert.equal(
        canvas.drawLog.some((entry) => entry.op === 'fillText'),
        false,
        `shape=${shape} must not invoke missing ctx.fillText`
      );
      p.destroy();
    }

    // 2. All 9 interaction modes with pointer centered on canvas
    for (const mode of interactions) {
      const canvas = createCanvasMock(300, 200);
      const p = new Particles(canvas, {
        pattern: 'constellation',
        count: 35,
        seed: 22,
        interaction: 300,
        interactionMode: mode,
        interactionStrength: 2,
        autoStart: false,
      });
      p.setPointer([150, 100]);
      canvas.clearLog();
      p.seek(0.8);
      assertAllDrawArgsFinite(canvas.drawLog, `interactionMode=${mode}`);

      if (mode === 'connect') {
        const strokeCalls = canvas.drawLog.filter((e) => e.op === 'stroke');
        assert.ok(
          strokeCalls.length > 0,
          'interactionMode: "connect" must invoke ctx.stroke() when pointer is near particles'
        );
      }
      p.destroy();
    }

    // 3. Inter-particle links: true
    {
      const canvas = createCanvasMock(200, 200);
      const p = new Particles(canvas, {
        pattern: 'constellation',
        count: 40,
        seed: 5,
        links: true,
        autoStart: false,
      });
      canvas.clearLog();
      p.seek(0.2);
      const strokes = canvas.drawLog.filter((e) => e.op === 'stroke');
      assert.ok(strokes.length > 0, 'links: true must draw inter-particle stroke edges');
      p.destroy();
    }

    // 4. Trail > 0 for both solid background and transparent background
    {
      const cSolid = createCanvasMock(200, 200);
      const pSolid = new Particles(cSolid, {
        count: 10,
        seed: 3,
        trail: 0.8,
        background: '#090e20',
        autoStart: false,
      });
      cSolid.clearLog();
      pSolid.seek(0.4);
      const fadeRect = cSolid.drawLog.find(
        (e) => e.op === 'fillRect' && e.alpha < 1 && e.gco === 'source-over'
      );
      assert.ok(fadeRect, 'solid bg with trail > 0 must fade with semi-transparent fillRect');
      pSolid.destroy();

      const cTrans = createCanvasMock(200, 200);
      const pTrans = new Particles(cTrans, {
        count: 10,
        seed: 3,
        trail: 0.75,
        background: 'transparent',
        autoStart: false,
      });
      cTrans.clearLog();
      pTrans.seek(0.4);
      const destOutRect = cTrans.drawLog.find(
        (e) => e.op === 'fillRect' && e.gco === 'destination-out'
      );
      assert.ok(destOutRect, 'transparent bg with trail > 0 must fade with destination-out fillRect');
      pTrans.destroy();
    }
  });

  it('reports accurate telemetry from getMetrics()', () => {
    const canvas = createCanvasMock(320, 240);
    const p = new Particles(canvas, {
      count: 48,
      seed: 10,
      autoStart: false,
      adaptiveFps: false,
    });

    const pausedMetrics = p.getMetrics();
    assert.deepEqual(Object.keys(pausedMetrics).sort(), [
      'fps',
      'frameTimeMs',
      'particleCount',
      'reducedMotion',
      'renderer',
      'running',
      'visible',
    ]);
    assert.equal(pausedMetrics.running, false);
    assert.equal(pausedMetrics.fps, 0);
    assert.equal(pausedMetrics.particleCount, 48);
    assert.equal(pausedMetrics.renderer, 'canvas2d');
    assert.equal(pausedMetrics.visible, true);
    assert.equal(pausedMetrics.reducedMotion, false);
    assert.equal(typeof pausedMetrics.frameTimeMs, 'number');

    p.start();
    env.flushRaf(100);
    env.flushRaf(116.67);
    env.flushRaf(133.34);

    const liveMetrics = p.getMetrics();
    assert.equal(liveMetrics.running, true);
    assert.ok(liveMetrics.fps >= 55 && liveMetrics.fps <= 65, `expected ~60fps, got ${liveMetrics.fps}`);
    assert.equal(liveMetrics.particleCount, 48);
    assert.equal(liveMetrics.renderer, 'canvas2d');
    assert.equal(liveMetrics.visible, true);
    assert.equal(liveMetrics.reducedMotion, false);
    assert.ok(liveMetrics.frameTimeMs >= 0 && Number.isFinite(liveMetrics.frameTimeMs));

    p.destroy();
  });

  it('supports custom pattern registration via Particles.registerPattern()', () => {
    Particles.registerPattern(
      'my-custom',
      (point, time, spread) => [
        Math.cos(point.a * Math.PI * 2 + time) * 0.5 * spread,
        Math.sin(point.b * Math.PI * 2 + time) * 0.5 * spread,
        0,
      ],
      false
    );

    Particles.registerPattern(
      'my-custom-3d',
      (point, time, spread) => [
        (point.a - 0.5) * spread,
        (point.b - 0.5) * spread,
        Math.sin(time + point.c) * 0.4,
      ],
      true
    );

    assert.equal(is3dPattern('my-custom'), false);
    assert.equal(is3dPattern('my-custom-3d'), true);

    const normalized = normalizeOptions({ pattern: 'my-custom', count: 12 });
    assert.equal(normalized.pattern, 'my-custom');

    const coords = position(
      'my-custom',
      { a: 0, b: 0.25, c: 0, d: 0, sizeFactor: 0.5, colorIndex: 0, phase: 0 },
      0,
      1,
      normalized
    );
    assert.ok(Math.abs(coords[0] - 0.5) < 1e-6);
    assert.ok(Math.abs(coords[1] - 0.5) < 1e-6);
    assert.equal(coords[2], 0);

    const canvas = createCanvasMock(200, 200);
    const p = new Particles(canvas, {
      pattern: 'my-custom',
      count: 12,
      seed: 77,
      autoStart: false,
    });
    canvas.clearLog();
    p.seek(1.0);
    assertAllDrawArgsFinite(canvas.drawLog, 'pattern=my-custom');
    p.destroy();
  });

  it('exposes all 11 designStyles and renders each on both light and dark backgrounds (including ink-wash on #f6f4ee and #090b10) with strictly finite coordinates', () => {
    const expectedStyles = [
      'default',
      'modern-fluid',
      'swiss-brutalist',
      'editorial-pastel',
      'duotone',
      'liquid-glass',
      'plushy',
      'pencil-sketch',
      'ink-blueprint',
      'halftone',
      'ink-wash',
    ];
    assert.equal(designStyles.length, 11, 'expected exactly 11 built-in design styles');
    assert.deepEqual([...designStyles], expectedStyles);

    const backgrounds = ['#f5f5f2', '#0e1116'];
    for (const style of designStyles) {
      for (const background of backgrounds) {
        const canvas = createCanvasMock(320, 240);
        const p = new Particles(canvas, {
          pattern: 'constellation',
          style,
          shape: 'circle',
          background,
          colors: ['#2563eb', '#ec4899', '#f59e0b'],
          count: 24,
          size: 6,
          sizeVariation: 0.65,
          glow: 4,
          seed: 42,
          autoStart: false,
        });
        assert.equal(p.options.style, style);

        canvas.clearLog();
        p.seek(1.25);
        assertAllDrawArgsFinite(canvas.drawLog, `style=${style} bg=${background}`);

        const drewPrimitive = canvas.drawLog.some(
          (entry) => entry.op === 'fill' || entry.op === 'stroke'
        );
        assert.ok(
          drewPrimitive,
          `style=${style} on ${background} must invoke fill or stroke`
        );
        p.destroy();
      }
    }

    // Dedicated ink-wash check on light rice-paper (#f6f4ee) and dark midnight (#090b10)
    const inkWashSurfaces = [
      { background: '#f6f4ee', expectedSealColor: '#c93b2b', label: 'light rice-paper' },
      { background: '#090b10', expectedSealColor: '#f3c969', label: 'dark midnight' },
    ];
    for (const { background, expectedSealColor, label } of inkWashSurfaces) {
      const canvas = createCanvasMock(320, 240);
      const p = new Particles(canvas, {
        pattern: 'flying-swords',
        style: 'ink-wash',
        shape: 'sword',
        background,
        colors: ['#1a1a1a', '#4a5568', '#c93b2b'],
        count: 24,
        size: 6,
        sizeVariation: 0.35,
        seed: 42,
        autoStart: false,
      });
      assert.equal(p.options.style, 'ink-wash');

      canvas.clearLog();
      p.seek(1.0);
      assertAllDrawArgsFinite(canvas.drawLog, `ink-wash on ${label} (${background})`);

      const drewFill = canvas.drawLog.some((entry) => entry.op === 'fill');
      const drewStroke = canvas.drawLog.some((entry) => entry.op === 'stroke');
      assert.ok(drewFill && drewStroke, `ink-wash on ${label} must invoke both fill and stroke`);
      const drewSealAccent = canvas.drawLog.some(
        (entry) => entry.op === 'fill' && entry.fillStyle === expectedSealColor
      );
      assert.ok(
        drewSealAccent,
        `ink-wash on ${label} (${background}) must draw ${expectedSealColor} spirit seal fleck`
      );
      p.destroy();
    }
  });

  it('renders fluid-ring deterministically for seed: 42, responds cleanly to pointerdown pulse ripples, and freezes under prefers-reduced-motion: reduce', () => {
    // 1. Deterministic seeding (seed: 42 byte-identical; seed: 99 differs)
    const c1 = createCanvasMock(400, 300);
    const c2 = createCanvasMock(400, 300);
    const c3 = createCanvasMock(400, 300);

    const fluidOpts = {
      pattern: 'fluid-ring',
      style: 'modern-fluid',
      shape: 'circle',
      background: '#f5f5f2',
      colors: ['#2563eb', '#7c3aed', '#ec4899', '#f97316'],
      count: 64,
      size: 2.5,
      seed: 42,
      autoStart: false,
    };

    const p1 = new Particles(c1, fluidOpts);
    const p2 = new Particles(c2, fluidOpts);
    const p3 = new Particles(c3, { ...fluidOpts, seed: 99 });

    assert.deepEqual(p1.points, p2.points, 'fluid-ring seed 42 points must be identical');
    assert.notDeepEqual(p1.points, p3.points, 'fluid-ring seed 99 points must differ');

    c1.clearLog();
    c2.clearLog();
    c3.clearLog();
    p1.seek(1.2);
    p2.seek(1.2);
    p3.seek(1.2);

    assertAllDrawArgsFinite(c1.drawLog, 'fluid-ring seed=42');
    assert.equal(
      JSON.stringify(c1.drawLog),
      JSON.stringify(c2.drawLog),
      'fluid-ring seed 42 draw calls must be byte-identical'
    );
    assert.notEqual(
      JSON.stringify(c1.drawLog),
      JSON.stringify(c3.drawLog),
      'fluid-ring seed 99 draw calls must differ'
    );

    p1.destroy();
    p2.destroy();
    p3.destroy();

    // 2. pointerdown pulse ripple perturbs fluid-ring cleanly with finite draw args
    const cBase = createCanvasMock(400, 300);
    const cPulse = createCanvasMock(400, 300);
    const liveOpts = {
      ...fluidOpts,
      autoStart: true,
      adaptiveFps: false,
      interactionStrength: 2,
    };

    const pBase = new Particles(cBase, liveOpts);
    const pPulse = new Particles(cPulse, liveOpts);

    // Sync focal point on both canvases; only cPulse receives pointerdown to trigger a pulse ripple
    cBase.dispatchEvent('pointermove', { clientX: 200, clientY: 150, pointerType: 'mouse' });
    cPulse.dispatchEvent('pointerdown', { clientX: 200, clientY: 150, pointerType: 'mouse' });

    env.flushRaf(100);
    env.flushRaf(140);
    cBase.clearLog();
    cPulse.clearLog();
    env.flushRaf(180);

    assertAllDrawArgsFinite(cBase.drawLog, 'fluid-ring base frame');
    assertAllDrawArgsFinite(cPulse.drawLog, 'fluid-ring pointerdown pulse frame');
    assert.notEqual(
      JSON.stringify(cPulse.drawLog),
      JSON.stringify(cBase.drawLog),
      'pointerdown pulse ripple must perturb fluid-ring output relative to hover-only baseline'
    );

    pBase.destroy();
    pPulse.destroy();

    // 3. prefers-reduced-motion: reduce freezes fluid-ring cleanly
    env.motionMedia.matches = true;
    const cReduced = createCanvasMock(400, 300);
    const pReduced = new Particles(cReduced, {
      ...fluidOpts,
      respectReducedMotion: true,
      autoStart: true,
    });

    assert.equal(pReduced.getMetrics().reducedMotion, true);

    cReduced.clearLog();
    env.flushRaf(220);
    env.flushRaf(260);
    assert.equal(pReduced.time, 0, 'fluid-ring time must remain frozen under reduced motion');
    assert.equal(
      cReduced.drawLog.length,
      0,
      'fluid-ring tick must skip redrawing under reduced motion'
    );

    // Pointer move & click pulse must not shift or ripple fluid-ring under reduced motion
    cReduced.clearLog();
    pReduced.render();
    assertAllDrawArgsFinite(cReduced.drawLog, 'fluid-ring reduced-motion baseline');
    const staticSnapshot = JSON.stringify(cReduced.drawLog);

    cReduced.clearLog();
    cReduced.dispatchEvent('pointermove', { clientX: 80, clientY: 60, pointerType: 'mouse' });
    cReduced.dispatchEvent('pointerdown', { clientX: 80, clientY: 60, pointerType: 'mouse' });
    pReduced.render();
    assertAllDrawArgsFinite(cReduced.drawLog, 'fluid-ring reduced-motion post-pointerdown');
    assert.equal(
      JSON.stringify(cReduced.drawLog),
      staticSnapshot,
      'fluid-ring must stay statically centered with zero pulse perturbation under reduced motion'
    );

    pReduced.destroy();
  });

  it('renders v1.2.0 Donghua Xianxia & Matrix Code kernels: bagua-array concentric formation strokes, flying-swords & spirit-arrows finite velocity-tangent rotations, and matrix-rain glyphs across time steps', () => {
    // 1. bagua-array draws concentric formation strokes + rotating trigram geometry
    {
      const canvas = createCanvasMock(400, 300, { withFillText: true });
      const p = new Particles(canvas, {
        pattern: 'bagua-array',
        shape: 'hanzi',
        colors: ['#f5d078', '#fbbf24', '#fef3c7'],
        background: '#090a12',
        count: 32,
        size: 8,
        spread: 1,
        opacity: 0.9,
        links: false,
        seed: 42,
        autoStart: false,
      });

      canvas.clearLog();
      p.seek(0.75);
      assertAllDrawArgsFinite(canvas.drawLog, 'bagua-array t=0.75');

      const concentricArcs = canvas.drawLog.filter(
        (entry) =>
          entry.op === 'arc' &&
          Math.abs(entry.args[0] - 200) < 1e-6 &&
          Math.abs(entry.args[1] - 150) < 1e-6 &&
          entry.args[2] > 10
      );
      const distinctRadii = new Set(
        concentricArcs.map((entry) => Math.round(entry.args[2] * 100) / 100)
      );
      assert.ok(
        distinctRadii.size >= 4,
        `bagua-array must draw at least 4 concentric formation circles, got ${distinctRadii.size}`
      );

      const strokeCalls = canvas.drawLog.filter((entry) => entry.op === 'stroke');
      assert.ok(
        strokeCalls.length >= 6,
        `bagua-array must stroke concentric rings, octagon, octagram, and Bagua trigrams (got ${strokeCalls.length} strokes)`
      );

      const frameA = JSON.stringify(canvas.drawLog);
      canvas.clearLog();
      p.seek(2.25);
      assertAllDrawArgsFinite(canvas.drawLog, 'bagua-array t=2.25');
      assert.notEqual(
        JSON.stringify(canvas.drawLog),
        frameA,
        'bagua-array formation must rotate across time steps'
      );

      p.destroy();
    }

    // 2. flying-swords and spirit-arrows compute finite velocity-tangent rotations
    for (const { pattern, shape } of [
      { pattern: 'flying-swords', shape: 'sword' },
      { pattern: 'spirit-arrows', shape: 'arrow' },
    ]) {
      const canvas = createCanvasMock(400, 300);
      const p = new Particles(canvas, {
        pattern,
        shape,
        colors: ['#38bdf8', '#93c5fd', '#ffffff'],
        background: '#070b14',
        count: 28,
        speed: 1.15,
        size: 7,
        interaction: 180,
        interactionMode: 'attract',
        interactionStrength: 1.25,
        seed: 42,
        autoStart: false,
      });

      const rotationSnapshots = [];
      for (const t of [0.2, 1.4, 2.8]) {
        canvas.clearLog();
        p.seek(t);
        assertAllDrawArgsFinite(canvas.drawLog, `${pattern} t=${t}`);

        const rotations = canvas.drawLog
          .filter((entry) => entry.op === 'rotate')
          .map((entry) => entry.args[0]);

        assert.equal(
          rotations.length,
          28,
          `${pattern} must emit a velocity-tangent rotate() call for all 28 ${shape} particles`
        );
        for (const ang of rotations) {
          assert.ok(
            typeof ang === 'number' && Number.isFinite(ang),
            `${pattern} produced non-finite tangent rotation: ${ang}`
          );
        }
        assert.ok(
          rotations.some((ang) => Math.abs(ang) > 1e-4),
          `${pattern} tangent rotations must reflect non-zero velocity direction`
        );
        rotationSnapshots.push(rotations);
      }

      assert.notDeepEqual(
        rotationSnapshots[0],
        rotationSnapshots[1],
        `${pattern} velocity-tangent rotations must update cleanly across time steps`
      );

      // Exercise pointer-attract steering branch and verify finite rotations
      p.setPointer([200, 150]);
      canvas.clearLog();
      p.seek(1.4);
      assertAllDrawArgsFinite(canvas.drawLog, `${pattern} with attract pointer`);
      const pointerRotations = canvas.drawLog
        .filter((entry) => entry.op === 'rotate')
        .map((entry) => entry.args[0]);
      assert.equal(pointerRotations.length, 28);
      assert.ok(pointerRotations.every((ang) => Number.isFinite(ang)));

      p.destroy();
    }

    // 3. matrix-rain renders glyphs cleanly across time steps (with and without ctx.fillText)
    {
      const canvas = createCanvasMock(400, 300, { withFillText: true });
      const p = new Particles(canvas, {
        pattern: 'matrix-rain',
        shape: 'symbol',
        colors: ['#10b981', '#34d399', '#6ee7b7'],
        background: '#050a07',
        count: 40,
        speed: 1.15,
        size: 7.5,
        seed: 42,
        autoStart: false,
      });

      const logsByTime = [];
      for (const t of [0, 0.5, 1.5, 3.0]) {
        canvas.clearLog();
        p.seek(t);
        assertAllDrawArgsFinite(canvas.drawLog, `matrix-rain t=${t}`);

        const textCalls = canvas.drawLog.filter((entry) => entry.op === 'fillText');
        assert.equal(
          textCalls.length,
          40,
          `matrix-rain must emit fillText for all 40 particles at t=${t}`
        );
        for (const call of textCalls) {
          const [glyph, gx, gy] = call.args;
          assert.equal(typeof glyph, 'string');
          assert.ok(glyph.trim().length > 0, `matrix-rain glyph must be non-empty at t=${t}`);
          assert.ok(Number.isFinite(gx) && Number.isFinite(gy));
        }
        logsByTime.push(JSON.stringify(textCalls));
      }

      assert.notEqual(
        logsByTime[0],
        logsByTime[2],
        'matrix-rain glyphs and positions must evolve cleanly across time steps'
      );
      p.destroy();

      // Verify clean fallback when ctx.fillText is absent
      const fallbackCanvas = createCanvasMock(400, 300, { withFillText: false });
      const pFallback = new Particles(fallbackCanvas, {
        pattern: 'matrix-rain',
        shape: 'symbol',
        count: 24,
        seed: 42,
        autoStart: false,
      });
      fallbackCanvas.clearLog();
      pFallback.seek(1.0);
      assertAllDrawArgsFinite(fallbackCanvas.drawLog, 'matrix-rain fallback (no fillText)');
      assert.ok(fallbackCanvas.drawLog.some((entry) => entry.op === 'fill'));
      pFallback.destroy();
    }
  });

  it('samples deterministic text point clouds via sampleTextPoints() & clearTextSampleCache() and renders all 4 v1.3.0 Typography Kernels cleanly', () => {
    // 1. sampleTextPoints() in 'fill' and 'outline' modes, multi-line, Unicode, determinism & cache clear
    clearTextSampleCache();

    for (const mode of textModes) {
      const ptsA = sampleTextPoints('HELLO', 120, {
        mode,
        aspect: 1.6,
        seed: 42,
      });
      const ptsB = sampleTextPoints('HELLO', 120, {
        mode,
        aspect: 1.6,
        seed: 42,
      });
      const ptsOtherSeed = sampleTextPoints('HELLO', 120, {
        mode,
        aspect: 1.6,
        seed: 99,
      });

      assert.ok(ptsA instanceof Float32Array, `mode=${mode}: must return Float32Array`);
      assert.equal(ptsA.length, 240, `mode=${mode}: expected length 240 (120 * 2)`);
      for (let i = 0; i < ptsA.length; i++) {
        assert.ok(
          Number.isFinite(ptsA[i]),
          `mode=${mode}: coordinate[${i}] must be finite, got ${ptsA[i]}`
        );
      }
      assert.deepEqual(
        Array.from(ptsA),
        Array.from(ptsB),
        `mode=${mode}: same seed must return byte-identical samples`
      );
      assert.notDeepEqual(
        Array.from(ptsA),
        Array.from(ptsOtherSeed),
        `mode=${mode}: different seeds must produce different samples`
      );

      // Clear cache and confirm re-sampling produces byte-identical output
      clearTextSampleCache();
      const ptsAfterClear = sampleTextPoints('HELLO', 120, {
        mode,
        aspect: 1.6,
        seed: 42,
      });
      assert.notEqual(
        ptsAfterClear,
        ptsA,
        `mode=${mode}: clearTextSampleCache() must evict cached Float32Array instance`
      );
      assert.deepEqual(
        Array.from(ptsAfterClear),
        Array.from(ptsA),
        `mode=${mode}: post-clear re-sample with same seed must remain byte-identical`
      );
    }

    // Multi-line and Unicode inputs
    const multiLine = sampleTextPoints('HELLO\nWORLD', 120, {
      mode: 'fill',
      aspect: 1.5,
      seed: 42,
    });
    assert.ok(multiLine instanceof Float32Array);
    assert.equal(multiLine.length, 240);
    assert.ok(multiLine.every((v) => Number.isFinite(v)), 'multi-line samples must be strictly finite');

    const unicodePts = sampleTextPoints('剑阵', 120, {
      mode: 'outline',
      aspect: 1.5,
      seed: 42,
    });
    assert.ok(unicodePts instanceof Float32Array);
    assert.equal(unicodePts.length, 240);
    assert.ok(unicodePts.every((v) => Number.isFinite(v)), 'Unicode samples must be strictly finite');

    // 2. 'text' kernel: damped spring-return physics, pointer scatter without NaN, and reduced-motion snap
    {
      const canvas = createCanvasMock(400, 300);
      const p = new Particles(canvas, {
        pattern: 'text',
        text: 'HELLO',
        textMode: 'fill',
        textSpring: 0.16,
        count: 80,
        size: 3,
        interaction: 220,
        interactionMode: 'scatter',
        interactionStrength: 2.5,
        adaptiveFps: false,
        seed: 42,
        autoStart: true,
      });

      // Baseline resting frame (no pointer)
      canvas.clearLog();
      env.flushRaf(100);
      assertAllDrawArgsFinite(canvas.drawLog, 'text baseline');
      const baselineArcs = canvas.drawLog.filter((e) => e.op === 'arc');
      assert.equal(baselineArcs.length, 80, 'text must render all 80 particles');
      const baselineSnapshot = JSON.stringify(baselineArcs.map((e) => [e.args[0], e.args[1]]));

      // Apply pointer scatter at canvas center across several live rAF ticks
      p.setPointer([200, 150]);
      let ts = 120;
      for (let step = 0; step < 5; step++) {
        canvas.clearLog();
        env.flushRaf(ts);
        assertAllDrawArgsFinite(canvas.drawLog, `text scatter step=${step}`);
        ts += 20;
      }
      const scatteredArcs = canvas.drawLog.filter((e) => e.op === 'arc');
      const scatteredSnapshot = JSON.stringify(scatteredArcs.map((e) => [e.args[0], e.args[1]]));
      assert.notEqual(
        scatteredSnapshot,
        baselineSnapshot,
        'pointer scatter must displace text particles from resting targets'
      );

      // Compute average distance from resting target right after scatter
      const avgDist = (arcs) => {
        let sum = 0;
        for (let i = 0; i < Math.min(arcs.length, baselineArcs.length); i++) {
          sum += Math.hypot(
            arcs[i].args[0] - baselineArcs[i].args[0],
            arcs[i].args[1] - baselineArcs[i].args[1]
          );
        }
        return sum / Math.max(1, baselineArcs.length);
      };
      const distScattered = avgDist(scatteredArcs);
      assert.ok(distScattered > 1, `expected measurable scatter displacement, got ${distScattered}`);

      // Release pointer and step spring-return physics -> particles must spring back toward resting text
      p.setPointer(null);
      for (let step = 1; step <= 60; step++) {
        canvas.clearLog();
        env.flushRaf(ts);
        assertAllDrawArgsFinite(canvas.drawLog, `text spring-return step=${step}`);
        ts += 20;
      }
      const returnedArcs = canvas.drawLog.filter((e) => e.op === 'arc');
      const distReturned = avgDist(returnedArcs);
      assert.ok(
        distReturned < distScattered * 0.35,
        `spring-return must pull particles back toward text (scattered=${distScattered.toFixed(2)}, returned=${distReturned.toFixed(2)})`
      );
      p.destroy();

      // Reduced motion: 'text' snaps cleanly to static text and ignores pointer scatter
      env.motionMedia.matches = true;
      const cReduced = createCanvasMock(400, 300);
      const pReduced = new Particles(cReduced, {
        pattern: 'text',
        text: 'HELLO',
        count: 80,
        size: 3,
        interaction: 220,
        interactionMode: 'scatter',
        interactionStrength: 3,
        respectReducedMotion: true,
        seed: 42,
        autoStart: false,
      });

      cReduced.clearLog();
      pReduced.seek(0.2);
      assertAllDrawArgsFinite(cReduced.drawLog, 'text reduced-motion baseline');
      const reducedSnapA = JSON.stringify(cReduced.drawLog);

      pReduced.setPointer([200, 150]);
      cReduced.clearLog();
      pReduced.seek(1.5);
      assertAllDrawArgsFinite(cReduced.drawLog, 'text reduced-motion with pointer');
      assert.equal(
        JSON.stringify(cReduced.drawLog),
        reducedSnapA,
        'text pattern must snap statically and suppress pointer scatter under reduced motion'
      );
      pReduced.destroy();
      env.motionMedia.matches = false;
    }

    // 3. 'text-fireworks': all 4 choreographed phases + static spelled text under reduced motion
    {
      const textInterval = 4.0;
      const period = Math.max(2.0, textInterval * 1.15);
      const canvas = createCanvasMock(400, 300);
      const p = new Particles(canvas, {
        pattern: 'text-fireworks',
        text: ['PARTICLEPRO', 'SHIPPED!'],
        textInterval,
        count: 80,
        size: 3,
        gravity: 0.2,
        seed: 42,
        autoStart: false,
      });

      const phases = [
        { name: 'launch', u: 0.1 },
        { name: 'explosion', u: 0.32 },
        { name: 'sparkling-hold', u: 0.55 },
        { name: 'gravity-cascade', u: 0.85 },
      ];
      const phaseSnapshots = {};

      for (const phase of phases) {
        canvas.clearLog();
        p.seek(phase.u * period);
        assertAllDrawArgsFinite(canvas.drawLog, `text-fireworks ${phase.name} (u=${phase.u})`);
        const arcs = canvas.drawLog.filter((e) => e.op === 'arc');
        assert.ok(arcs.length > 0, `text-fireworks ${phase.name} must emit particle draws`);
        phaseSnapshots[phase.name] = arcs;
      }

      // Phase 1 (launch) uses ballistic rocket + sparkling tail (<= 36 particles),
      // while Phase 2 & 3 expand and hold the full word cloud (80 particles).
      assert.ok(
        phaseSnapshots.launch.length <= 36,
        `launch phase should draw compact rocket tail (<= 36), got ${phaseSnapshots.launch.length}`
      );
      assert.equal(
        phaseSnapshots.explosion.length,
        80,
        'explosion phase must project all 80 letter particles'
      );
      assert.equal(
        phaseSnapshots['sparkling-hold'].length,
        80,
        'sparkling-hold phase must hold all 80 letter particles'
      );

      // Phase 4 (gravity cascade) falls downward relative to Phase 3 (higher screen y)
      const meanY = (arcs) =>
        arcs.reduce((acc, e) => acc + e.args[1], 0) / Math.max(1, arcs.length);
      assert.ok(
        meanY(phaseSnapshots['gravity-cascade']) > meanY(phaseSnapshots['sparkling-hold']),
        'gravity-cascade phase must fall below sparkling-hold vertical centroid'
      );
      p.destroy();

      // Reduced motion renders static spelled text (all 80 particles even at u = 0.1 launch time)
      env.motionMedia.matches = true;
      const cReduced = createCanvasMock(400, 300);
      const pReduced = new Particles(cReduced, {
        pattern: 'text-fireworks',
        text: ['PARTICLEPRO', 'SHIPPED!'],
        textInterval,
        count: 80,
        size: 3,
        respectReducedMotion: true,
        seed: 42,
        autoStart: false,
      });

      cReduced.clearLog();
      pReduced.seek(0.1 * period);
      assertAllDrawArgsFinite(cReduced.drawLog, 'text-fireworks reduced-motion u=0.1');
      const reducedLaunchArcs = cReduced.drawLog.filter((e) => e.op === 'arc');
      assert.equal(
        reducedLaunchArcs.length,
        80,
        'text-fireworks under reduced motion must render full static spelled text instead of rocket launch'
      );
      const snap1 = JSON.stringify(reducedLaunchArcs);

      cReduced.clearLog();
      pReduced.seek(0.55 * period);
      assertAllDrawArgsFinite(cReduced.drawLog, 'text-fireworks reduced-motion u=0.55');
      const reducedHoldArcs = cReduced.drawLog.filter((e) => e.op === 'arc');
      assert.equal(
        JSON.stringify(reducedHoldArcs),
        snap1,
        'text-fireworks under reduced motion must stay statically spelled within the cycle'
      );
      pReduced.destroy();
      env.motionMedia.matches = false;
    }

    // 4. 'text-morph' and 'text-wave' render finite geometry cleanly across multiple cycle intervals
    for (const pattern of ['text-morph', 'text-wave']) {
      const canvas = createCanvasMock(400, 300);
      const p = new Particles(canvas, {
        pattern,
        text: ['HELLO', 'WORLD', 'PARTICLEPRO'],
        textMode: pattern === 'text-morph' ? 'fill' : 'outline',
        textInterval: 2.0,
        textSpring: 0.18,
        count: 64,
        size: 3,
        seed: 42,
        autoStart: false,
      });

      const cycleFrames = [];
      for (const t of [0.2, 2.4, 4.6, 6.8]) {
        canvas.clearLog();
        p.seek(t);
        assertAllDrawArgsFinite(canvas.drawLog, `${pattern} t=${t}`);
        const arcs = canvas.drawLog.filter((e) => e.op === 'arc');
        assert.equal(arcs.length, 64, `${pattern} must render all 64 particles at t=${t}`);
        cycleFrames.push(JSON.stringify(arcs.map((e) => [e.args[0], e.args[1]])));
      }

      assert.notEqual(
        cycleFrames[0],
        cycleFrames[1],
        `${pattern} must transition geometry across cycle intervals`
      );
      assert.notEqual(
        cycleFrames[1],
        cycleFrames[2],
        `${pattern} must continue cycling across subsequent words`
      );
      p.destroy();
    }
  });

  it('v1.4.0 SVG Path Parser, 3D Sculptures, 3D Extruded Letters & Morphing: parses all SVG commands, samples all 16 shapes + 3D text + morph specs, and renders all 4 kernels cleanly', () => {
    clearShapeSampleCache();

    // 1. parseSvgPathToPolylines handles M/L/H/V/C/S/Q/T/A/Z (plus relative commands)
    const fullCmdPath =
      'M 10 10 L 40 10 H 60 V 30 ' +
      'C 70 30 80 40 80 50 S 70 70 60 70 ' +
      'Q 50 85 40 70 T 20 70 ' +
      'A 12 12 0 0 1 10 58 ' +
      'l 0 -20 h 5 v -10 c 2 -4 6 -4 8 0 s 4 4 6 0 q 4 -6 8 0 t 8 0 a 5 5 0 1 0 5 5 Z';
    const polylines = parseSvgPathToPolylines(fullCmdPath);
    assert.ok(Array.isArray(polylines) && polylines.length >= 1, 'must parse at least 1 subpath');
    let totalVertices = 0;
    for (const poly of polylines) {
      assert.ok(poly.length >= 2, 'each subpath must have >= 2 vertices');
      for (const pt of poly) {
        totalVertices += 1;
        assert.equal(pt.length, 2, 'each vertex must be a 2D [x, y] pair');
        assert.ok(
          Number.isFinite(pt[0]) && Number.isFinite(pt[1]),
          `parsed SVG vertex must be strictly finite, got ${JSON.stringify(pt)}`
        );
      }
    }
    assert.ok(totalVertices > 40, `expected curve/arc subdivision (> 40 vertices), got ${totalVertices}`);

    // Graceful degradation on empty / malformed paths without throwing or NaN
    const malformedPaths = [
      '',
      '   ',
      'not-a-valid-path!!!',
      'M 10',
      'M 0 0 C 10 10',
      'M 0 0 A 10 10 0 9 9 20 20',
      'M 0 0 A 0 0 0 0 1 10 10',
      'Z Z Z',
      'M 1e999 2e999 L 10 20',
    ];
    for (const badPath of malformedPaths) {
      const parsed = parseSvgPathToPolylines(badPath);
      assert.ok(Array.isArray(parsed), `malformed path "${badPath}" must return an array`);
      for (const poly of parsed) {
        for (const [x, y] of poly) {
          assert.ok(
            Number.isFinite(x) && Number.isFinite(y),
            `malformed path "${badPath}" emitted non-finite vertex [${x}, ${y}]`
          );
        }
      }
      // sampleSvgPathPoints must also fall back gracefully with strictly finite Float32Array
      const fallbackPts = sampleSvgPathPoints(badPath, 24, 'outline', 42);
      assert.ok(fallbackPts instanceof Float32Array);
      assert.equal(fallbackPts.length, 72);
      assert.ok(
        fallbackPts.every((v) => Number.isFinite(v)),
        `sampleSvgPathPoints fallback for "${badPath}" must be strictly finite`
      );
    }

    // 2. sampleSvgPathPoints returns finite Float32Array in both 'outline' and 'fill' modes and is deterministic for same seed
    const diamondPath = 'M 50 5 L 95 50 L 50 95 L 5 50 Z';
    for (const mode of shapeModes) {
      clearShapeSampleCache();
      const a = sampleSvgPathPoints(diamondPath, 96, mode, 42);
      const b = sampleSvgPathPoints(diamondPath, 96, mode, 42);
      assert.ok(a instanceof Float32Array, `svg mode=${mode}: must return Float32Array`);
      assert.equal(a.length, 96 * 3, `svg mode=${mode}: expected packed stride-3 length 288`);
      assert.ok(a.every((v) => Number.isFinite(v)), `svg mode=${mode}: all coords must be finite`);
      assert.deepEqual(
        Array.from(a),
        Array.from(b),
        `svg mode=${mode}: same seed must return byte-identical samples`
      );

      clearShapeSampleCache();
      const afterClear = sampleSvgPathPoints(diamondPath, 96, mode, 42);
      assert.notEqual(afterClear, a, `clearShapeSampleCache() must evict cached Float32Array`);
      assert.deepEqual(
        Array.from(afterClear),
        Array.from(a),
        `svg mode=${mode}: post-clear re-sample with same seed must remain byte-identical`
      );
    }
    const fillSeed42 = sampleSvgPathPoints(diamondPath, 96, 'fill', 42);
    const fillSeed99 = sampleSvgPathPoints(diamondPath, 96, 'fill', 99);
    assert.notDeepEqual(
      Array.from(fillSeed42),
      Array.from(fillSeed99),
      'svg fill mode must vary deterministically across different seeds'
    );

    // 3. sampleShapeTargetPoints returns strictly finite [x, y, z] across all 16 built-in targets
    assert.equal(builtinShapeTargets.length, 16);
    const targets3d = new Set([
      'torus-knot',
      'mobius',
      'icosahedron',
      'octahedron',
      'pyramid',
      'astrolabe',
      'hyperboloid',
      'fibonacci-shell',
    ]);
    for (const target of builtinShapeTargets) {
      for (const mode of shapeModes) {
        const pts = sampleShapeTargetPoints(target, 90, mode, 42);
        assert.ok(pts instanceof Float32Array, `target=${target} (${mode}) must return Float32Array`);
        assert.equal(pts.length, 270, `target=${target} (${mode}) expected length 270`);
        let minZ = Infinity;
        let maxZ = -Infinity;
        for (let i = 0; i < pts.length; i += 3) {
          const x = pts[i];
          const y = pts[i + 1];
          const z = pts[i + 2];
          assert.ok(
            Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z),
            `target=${target} (${mode}) produced non-finite [${x}, ${y}, ${z}]`
          );
          if (z < minZ) minZ = z;
          if (z > maxZ) maxZ = z;
        }
        if (targets3d.has(target)) {
          assert.ok(
            maxZ - minZ > 0.2,
            `3D target=${target} (${mode}) must have non-trivial Z depth spread, got ${maxZ - minZ}`
          );
        }
      }
    }

    // 4. sampleText3DPoints generates volumetric front/side/back Z-depth spread matching depth
    const expectedDepth = 0.6;
    const text3dPts = sampleText3DPoints('PRO', 200, {
      mode: 'fill',
      depth: expectedDepth,
      seed: 42,
    });
    assert.ok(text3dPts instanceof Float32Array);
    assert.equal(text3dPts.length, 200 * 3);
    let minTextZ = Infinity;
    let maxTextZ = -Infinity;
    let frontFaceCount = 0;
    let backFaceCount = 0;
    let sideWallCount = 0;
    const halfDepth = expectedDepth * 0.5;
    for (let i = 0; i < text3dPts.length; i += 3) {
      const x = text3dPts[i];
      const y = text3dPts[i + 1];
      const z = text3dPts[i + 2];
      assert.ok(
        Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z),
        `sampleText3DPoints produced non-finite [${x}, ${y}, ${z}]`
      );
      if (z < minTextZ) minTextZ = z;
      if (z > maxTextZ) maxTextZ = z;
      if (Math.abs(z - halfDepth) < 1e-5) frontFaceCount += 1;
      else if (Math.abs(z + halfDepth) < 1e-5) backFaceCount += 1;
      else if (z > -halfDepth && z < halfDepth) sideWallCount += 1;
    }
    assert.ok(
      Math.abs(maxTextZ - minTextZ - expectedDepth) < 1e-4,
      `sampleText3DPoints Z-depth spread (${maxTextZ - minTextZ}) must match depth (${expectedDepth})`
    );
    assert.ok(frontFaceCount > 0, 'sampleText3DPoints must populate front face');
    assert.ok(sideWallCount > 0, 'sampleText3DPoints must populate side extrusion walls');
    assert.ok(backFaceCount > 0, 'sampleText3DPoints must populate back face');

    // 5. sampleMorphTarget resolves 'text:PRO', 'text3d:3D', 'svg:M 0 0 L 10 0 L 5 10 Z', and 'torus-knot'
    const morphSpecs = [
      { spec: 'text:PRO', expect3d: false },
      { spec: 'text3d:3D', expect3d: true },
      { spec: 'svg:M 0 0 L 10 0 L 5 10 Z', expect3d: false },
      { spec: 'torus-knot', expect3d: true },
    ];
    for (const { spec, expect3d } of morphSpecs) {
      const cloud = sampleMorphTarget(spec, 96, {
        textDepth: 0.5,
        shapeMode: 'outline',
        seed: 42,
      });
      assert.ok(cloud instanceof Float32Array, `sampleMorphTarget("${spec}") must return Float32Array`);
      assert.equal(cloud.length, 96 * 3, `sampleMorphTarget("${spec}") expected length 288`);
      let minZ = Infinity;
      let maxZ = -Infinity;
      for (let i = 0; i < cloud.length; i += 3) {
        const x = cloud[i];
        const y = cloud[i + 1];
        const z = cloud[i + 2];
        assert.ok(
          Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z),
          `sampleMorphTarget("${spec}") produced non-finite [${x}, ${y}, ${z}]`
        );
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      }
      if (expect3d) {
        assert.ok(
          maxZ - minZ > 0.2,
          `sampleMorphTarget("${spec}") must preserve 3D Z-depth spread, got ${maxZ - minZ}`
        );
      } else {
        assert.ok(
          Math.abs(minZ) < 1e-6 && Math.abs(maxZ) < 1e-6,
          `sampleMorphTarget("${spec}") should lie on the z=0 plane`
        );
      }
    }

    // 6. Rendering 'text-3d', 'svg-shape', 'shape-3d', and 'shape-morph' (auto-cycle, scroll-scrubbed 0/0.5/1, and reduced motion)
    const kernel3dConfigs = [
      {
        label: 'text-3d',
        options: {
          pattern: 'text-3d',
          text: 'PRO',
          textDepth: 0.45,
          tiltX: 0.25,
          rotation: 0.45,
          count: 72,
          seed: 42,
          autoStart: false,
        },
      },
      {
        label: 'shape-3d',
        options: {
          pattern: 'shape-3d',
          shapeTarget: 'torus-knot',
          shapeMode: 'outline',
          tiltX: 0.3,
          rotation: 0.5,
          count: 72,
          seed: 42,
          autoStart: false,
        },
      },
      {
        label: 'shape-morph (auto-cycle)',
        options: {
          pattern: 'shape-morph',
          morphSequence: ['torus-knot', 'icosahedron', 'text:PRO'],
          morphProgress: null,
          textInterval: 2.0,
          tiltX: 0.25,
          rotation: 0.35,
          count: 72,
          seed: 42,
          autoStart: false,
        },
      },
    ];

    for (const { label, options } of kernel3dConfigs) {
      const canvas = createCanvasMock(400, 300);
      const p = new Particles(canvas, options);

      const snapshots = [];
      for (const t of [0.2, 2.4, 4.6]) {
        canvas.clearLog();
        p.seek(t);
        assertAllDrawArgsFinite(canvas.drawLog, `${label} t=${t}`);
        const arcs = canvas.drawLog.filter((e) => e.op === 'arc');
        assert.equal(arcs.length, 72, `${label} must draw all 72 particles at t=${t}`);
        snapshots.push(JSON.stringify(arcs.map((e) => [e.args[0], e.args[1]])));
      }
      assert.notEqual(
        snapshots[0],
        snapshots[1],
        `${label} must animate cleanly across time steps`
      );
      p.destroy();
    }

    // 6a. 'svg-shape': custom SVG path resting frame + live rAF spring physics & pointer displacement
    {
      const canvas = createCanvasMock(400, 300);
      const p = new Particles(canvas, {
        pattern: 'svg-shape',
        shapeTarget: 'lotus',
        shapePath: 'M 10 50 Q 50 5 90 50 Q 50 95 10 50 Z',
        shapeMode: 'outline',
        turbulence: 0.25,
        textSpring: 0.2,
        interaction: 200,
        interactionMode: 'repel',
        interactionStrength: 2.0,
        adaptiveFps: false,
        count: 72,
        seed: 42,
        autoStart: true,
      });

      canvas.clearLog();
      env.flushRaf(100);
      assertAllDrawArgsFinite(canvas.drawLog, 'svg-shape initial rAF frame');
      const initialArcs = canvas.drawLog.filter((e) => e.op === 'arc');
      assert.equal(initialArcs.length, 72, 'svg-shape must draw all 72 particles');
      const initialSnap = JSON.stringify(initialArcs.map((e) => [e.args[0], e.args[1]]));

      p.setPointer([200, 150]);
      env.flushRaf(120);
      canvas.clearLog();
      env.flushRaf(140);
      assertAllDrawArgsFinite(canvas.drawLog, 'svg-shape live rAF + pointer frame');
      const activeArcs = canvas.drawLog.filter((e) => e.op === 'arc');
      assert.equal(activeArcs.length, 72);
      assert.notEqual(
        JSON.stringify(activeArcs.map((e) => [e.args[0], e.args[1]])),
        initialSnap,
        'svg-shape must respond cleanly to shimmer/pointer physics across live rAF frames'
      );
      p.destroy();
    }

    // 6b. Scroll-scrubbed 'shape-morph' with explicit morphProgress: 0, 0.5, 1
    {
      const canvas = createCanvasMock(400, 300);
      const p = new Particles(canvas, {
        pattern: 'shape-morph',
        morphSequence: ['torus-knot', 'icosahedron', 'text:PRO'],
        morphProgress: 0,
        rotation: 0,
        tiltX: 0.2,
        count: 72,
        seed: 42,
        autoStart: false,
      });

      const scrubFrames = [];
      for (const progress of [0, 0.5, 1]) {
        p.configure({ morphProgress: progress });
        canvas.clearLog();
        p.seek(0.5);
        assertAllDrawArgsFinite(canvas.drawLog, `shape-morph morphProgress=${progress}`);
        const arcs = canvas.drawLog.filter((e) => e.op === 'arc');
        assert.equal(arcs.length, 72, `shape-morph morphProgress=${progress} must draw 72 particles`);
        scrubFrames.push(JSON.stringify(arcs.map((e) => [e.args[0], e.args[1]])));
      }

      assert.notEqual(scrubFrames[0], scrubFrames[1], 'morphProgress 0 and 0.5 must produce distinct frames');
      assert.notEqual(scrubFrames[1], scrubFrames[2], 'morphProgress 0.5 and 1 must produce distinct frames');
      assert.notEqual(scrubFrames[0], scrubFrames[2], 'morphProgress 0 and 1 must produce distinct frames');
      p.destroy();
    }

    // 6c. Reduced-motion static frame across all 4 v1.4.0 patterns
    env.motionMedia.matches = true;
    for (const pat of ['text-3d', 'svg-shape', 'shape-3d', 'shape-morph']) {
      const cReduced = createCanvasMock(400, 300);
      const pReduced = new Particles(cReduced, {
        pattern: pat,
        text: 'PRO',
        shapeTarget: pat === 'svg-shape' ? 'lotus' : 'torus-knot',
        morphSequence: ['torus-knot', 'icosahedron', 'text:PRO'],
        respectReducedMotion: true,
        count: 60,
        seed: 42,
        autoStart: false,
      });

      cReduced.clearLog();
      pReduced.seek(0.2);
      assertAllDrawArgsFinite(cReduced.drawLog, `${pat} reduced-motion t=0.2`);
      const snapA = JSON.stringify(cReduced.drawLog);

      pReduced.setPointer([200, 150]);
      cReduced.clearLog();
      pReduced.seek(3.5);
      assertAllDrawArgsFinite(cReduced.drawLog, `${pat} reduced-motion t=3.5`);
      assert.equal(
        JSON.stringify(cReduced.drawLog),
        snapA,
        `${pat} must hold a static finite frame under prefers-reduced-motion: reduce`
      );
      pReduced.destroy();
    }
    env.motionMedia.matches = false;
  });

  it('v1.4.1 10 Creative Patterns & Custom Emoji: renders all 10 new patterns (including pointer active on spray-paint & agent-swarm and custom emojis on emoji-rain) with strictly finite coordinates and non-empty draw calls', () => {
    const v141Specs = [
      {
        pattern: 'agent-swarm',
        options: {
          shape: 'arrow',
          count: 48,
          links: { enabled: true, distance: 120, opacity: 0.35, width: 1 },
          interaction: 220,
          interactionMode: 'attract',
          interactionStrength: 1.5,
        },
        pointer: [200, 150],
      },
      {
        pattern: 'jellyfish',
        options: {
          shape: 'glow',
          count: 48,
          glow: 6,
        },
      },
      {
        pattern: 'window-rain',
        options: {
          shape: 'circle',
          count: 48,
          trail: 0.35,
        },
      },
      {
        pattern: 'breathing-canvas',
        options: {
          shape: 'circle',
          count: 48,
        },
      },
      {
        pattern: 'wave-3d',
        options: {
          shape: 'circle',
          count: 64,
          tiltX: 0.35,
          rotation: 0.4,
        },
      },
      {
        pattern: 'particle-field-3d',
        options: {
          shape: 'circle',
          count: 64,
          tiltX: 0.25,
          rotation: 0.35,
        },
      },
      {
        pattern: 'emoji-rain',
        options: {
          shape: 'emoji',
          emojis: ['🤖', '⚡'],
          count: 36,
          size: 12,
        },
        expectCustomEmojis: ['🤖', '⚡'],
      },
      {
        pattern: 'snake-game',
        options: {
          shape: 'square',
          count: 48,
        },
      },
      {
        pattern: 'ink-brush',
        options: {
          shape: 'circle',
          style: 'ink-wash',
          count: 48,
          trail: 0.4,
        },
      },
      {
        pattern: 'spray-paint',
        options: {
          shape: 'circle',
          count: 60,
          interaction: 240,
          interactionMode: 'attract',
          interactionStrength: 1.8,
          trail: 0.6,
        },
        pointer: [180, 140],
      },
    ];

    assert.equal(v141Specs.length, 10, 'must cover all 10 v1.4.1 patterns');

    for (const spec of v141Specs) {
      const canvas = createCanvasMock(400, 300, { withFillText: true });
      const p = new Particles(canvas, {
        pattern: spec.pattern,
        seed: 42,
        autoStart: false,
        ...spec.options,
      });

      const snapshots = [];
      for (const t of [0.25, 1.5, 3.25]) {
        canvas.clearLog();
        p.seek(t);
        assertAllDrawArgsFinite(canvas.drawLog, `v1.4.1 ${spec.pattern} t=${t}`);
        const drewPrimitive = canvas.drawLog.some(
          (e) => e.op === 'fill' || e.op === 'stroke' || e.op === 'fillText'
        );
        assert.ok(
          drewPrimitive,
          `v1.4.1 ${spec.pattern} must emit non-empty draw calls at t=${t}`
        );

        if (spec.expectCustomEmojis) {
          const textOps = canvas.drawLog.filter((e) => e.op === 'fillText');
          assert.equal(
            textOps.length,
            spec.options.count,
            `emoji-rain must emit fillText for all ${spec.options.count} particles at t=${t}`
          );
          const allowed = new Set(spec.expectCustomEmojis);
          const seen = new Set();
          for (const op of textOps) {
            assert.ok(
              allowed.has(op.args[0]),
              `emoji-rain emitted unexpected glyph "${op.args[0]}", expected one of ${JSON.stringify(spec.expectCustomEmojis)}`
            );
            seen.add(op.args[0]);
          }
          assert.equal(
            seen.size,
            spec.expectCustomEmojis.length,
            'emoji-rain must cycle through all provided custom emojis'
          );
        }

        snapshots.push(JSON.stringify(canvas.drawLog));
      }

      assert.notEqual(
        snapshots[0],
        snapshots[1],
        `v1.4.1 ${spec.pattern} must animate across time steps`
      );

      // Active pointer verification for interactive patterns (spray-paint & agent-swarm)
      if (spec.pointer) {
        p.setPointer(spec.pointer);
        canvas.clearLog();
        p.seek(2.1);
        assertAllDrawArgsFinite(canvas.drawLog, `v1.4.1 ${spec.pattern} with active pointer`);
        const drewWithPointer = canvas.drawLog.some(
          (e) => e.op === 'fill' || e.op === 'stroke' || e.op === 'fillText'
        );
        assert.ok(
          drewWithPointer,
          `v1.4.1 ${spec.pattern} must emit non-empty draw calls with active pointer`
        );

        // Also advance live rAF ticks with pointer moving to verify stateful physics never yields NaN
        p.start();
        let ts = 100;
        for (let step = 0; step < 4; step++) {
          p.setPointer([spec.pointer[0] + step * 15, spec.pointer[1] - step * 8]);
          canvas.clearLog();
          env.flushRaf(ts);
          assertAllDrawArgsFinite(
            canvas.drawLog,
            `v1.4.1 ${spec.pattern} live rAF pointer step=${step}`
          );
          ts += 20;
        }
        p.pause();
      }

      p.destroy();
    }

    // Verify emoji-rain gracefully falls back when ctx.fillText is absent
    {
      const fallbackCanvas = createCanvasMock(400, 300, { withFillText: false });
      const pFallback = new Particles(fallbackCanvas, {
        pattern: 'emoji-rain',
        shape: 'emoji',
        emojis: ['🤖', '⚡'],
        count: 24,
        seed: 42,
        autoStart: false,
      });
      fallbackCanvas.clearLog();
      pFallback.seek(1.0);
      assertAllDrawArgsFinite(fallbackCanvas.drawLog, 'emoji-rain fallback (no fillText)');
      assert.ok(fallbackCanvas.drawLog.some((e) => e.op === 'fill' || e.op === 'stroke'));
      assert.equal(fallbackCanvas.drawLog.some((e) => e.op === 'fillText'), false);
      pFallback.destroy();
    }
  });

  it('renders all 11 Donghua Xianxia expansion patterns cleanly with strictly finite Canvas 2D operations and animated frames', () => {
    const specs = [
      { pattern: 'ink-scroll-wash', options: { style: 'ink-wash', shape: 'circle', colors: ['#18181b', '#dc2626'], background: '#f5f2eb', count: 48 } },
      { pattern: 'gold-devouring-bugs', options: { shape: 'glow', colors: ['#fde047', '#f59e0b'], background: '#080705', count: 60 } },
      { pattern: 'yin-yang-spiral', options: { shape: 'glow', colors: ['#f8fafc', '#7dd3fc', '#0f172a', '#334155'], background: '#050b12', count: 64 } },
      { pattern: 'sakura-yin-yang', options: { shape: 'circle', colors: ['#f472b6', '#fbcfe8', '#e0f2fe', '#7dd3fc'], background: '#0e0812', count: 64 } },
      { pattern: 'summoning-formation', options: { shape: 'spark', colors: ['#fbbf24', '#38bdf8'], background: '#0b0905', count: 64 } },
      { pattern: 'seal-script-wall', options: { shape: 'hanzi', colors: ['#f0fdfa', '#5eead4'], background: '#0c1618', count: 48 } },
      { pattern: 'sword-rain', options: { shape: 'sword', colors: ['#38bdf8', '#e0f2fe'], background: '#050814', count: 48 } },
      { pattern: 'lightning-network', options: { shape: 'glow', colors: ['#0ea5e9', '#7dd3fc'], background: '#040914', count: 40 } },
      { pattern: 'spirit-sword-orbit', options: { shape: 'sword', colors: ['#38bdf8', '#7dd3fc'], background: '#060c14', count: 42 } },
      { pattern: 'lotus-flame-array', options: { shape: 'spark', colors: ['#f472b6', '#fb7185', '#c084fc'], background: '#0d0611', count: 60 } },
      { pattern: 'moonlit-bubbles', options: { style: 'liquid-glass', shape: 'circle', colors: ['#7dd3fc', '#e0f2fe'], background: '#04121b', count: 36 } },
    ];

    for (const spec of specs) {
      const canvas = createCanvasMock(480, 320);
      const p = new Particles(canvas, {
        pattern: spec.pattern,
        seed: 42,
        autoStart: false,
        ...spec.options,
      });

      const frames = [];
      for (const t of [0.25, 1.85]) {
        canvas.clearLog();
        p.seek(t);
        assertAllDrawArgsFinite(canvas.drawLog, `donghua ${spec.pattern} t=${t}`);
        assert.ok(
          canvas.drawLog.some((e) => e.op === 'fill' || e.op === 'stroke' || e.op === 'fillText'),
          `donghua ${spec.pattern} must emit draw commands at t=${t}`
        );
        frames.push(JSON.stringify(canvas.drawLog));
      }

      assert.notEqual(frames[0], frames[1], `donghua ${spec.pattern} must animate over time`);
      p.destroy();
    }
  });

  it('renders all 12 multi-category expansion patterns cleanly with strictly finite Canvas 2D operations and animated frames', () => {
    const specs = [
      { pattern: 'ascii-plasma', options: { shape: 'symbol', colors: ['#00ff66', '#22c55e'], background: '#050c08', count: 64 } },
      { pattern: 'silk-ribbons', options: { shape: 'glow', colors: ['#34d399', '#22d3ee', '#818cf8'], background: '#060a14', count: 60 } },
      { pattern: 'black-hole', options: { shape: 'glow', colors: ['#fbbf24', '#f59e0b'], background: '#030408', count: 80 } },
      { pattern: 'storm-lightning', options: { shape: 'streak', colors: ['#e0f2fe', '#7dd3fc'], background: '#050812', count: 60 } },
      { pattern: 'petal-shatter', options: { shape: 'diamond', colors: ['#67e8f9', '#c084fc', '#f472b6'], background: 'transparent', count: 48 } },
      { pattern: 'lissajous-orbit', options: { shape: 'glow', colors: ['#00f5ff', '#ff2a85', '#7c3aed'], background: '#050814', count: 60 } },
      { pattern: 'metaball-drift', options: { style: 'liquid-glass', shape: 'circle', colors: ['#60a5fa', '#a78bfa'], background: '#070b14', count: 36 } },
      { pattern: 'sky-lanterns', options: { shape: 'glow', colors: ['#ff7b00', '#ffb703', '#ffd166'], background: '#090710', count: 42 } },
      { pattern: 'bento-border-glow', options: { shape: 'spark', colors: ['#00f5ff', '#7c3aed'], background: '#07090f', count: 48 } },
      { pattern: 'kinetic-halftone-wave', options: { style: 'swiss-brutalist', shape: 'circle', colors: ['#111111', '#e63946'], background: '#f5f5f2', count: 54 } },
      { pattern: 'strange-attractor', options: { shape: 'glow', colors: ['#34d399', '#818cf8'], background: '#050814', count: 72 } },
      { pattern: 'type-orbital-ring', options: { shape: 'symbol', text: 'PARTICLEPRO', colors: ['#1a73e8', '#9333ea'], background: '#060812', count: 32 } },
    ];

    for (const spec of specs) {
      const canvas = createCanvasMock(480, 320);
      const p = new Particles(canvas, {
        pattern: spec.pattern,
        seed: 42,
        autoStart: false,
        ...spec.options,
      });

      const frames = [];
      for (const t of [0.15, 1.45]) {
        canvas.clearLog();
        p.seek(t);
        assertAllDrawArgsFinite(canvas.drawLog, `multi-cat ${spec.pattern} t=${t}`);
        assert.ok(
          canvas.drawLog.some((e) => e.op === 'fill' || e.op === 'stroke' || e.op === 'fillText'),
          `multi-cat ${spec.pattern} must emit draw commands at t=${t}`
        );
        frames.push(JSON.stringify(canvas.drawLog));
      }

      assert.notEqual(frames[0], frames[1], `multi-cat ${spec.pattern} must animate over time`);
      p.destroy();
    }
  });

  it('renders all 5 cinematic dust and spark patterns cleanly with finite Canvas 2D draws and active pointer tracking on hand-sparkler', () => {
    const specs = [
      { pattern: 'stardust-veil', options: { shape: 'glow', colors: ['#ffffff', '#93c5fd'], background: '#03060c', count: 64 } },
      { pattern: 'bokeh-dust', options: { shape: 'glow', colors: ['#fbbf24', '#fef3c7'], background: '#0c0802', count: 56 } },
      { pattern: 'warp-sparks', options: { shape: 'square', colors: ['#ff5a1f', '#fde047', '#ffffff'], background: '#050404', count: 60 } },
      { pattern: 'hand-sparkler', options: { shape: 'glow', colors: ['#ffffff', '#fef08a', '#fb923c'], background: '#0b0a08', count: 60 }, pointer: [180, 140] },
      { pattern: 'spark-cascade', options: { shape: 'glow', colors: ['#fde047', '#fbbf24', '#f59e0b'], background: '#050402', count: 64 } },
    ];

    for (const spec of specs) {
      const canvas = createCanvasMock(480, 320);
      const p = new Particles(canvas, {
        pattern: spec.pattern,
        seed: 42,
        autoStart: false,
        ...spec.options,
      });

      const frames = [];
      for (const t of [0.2, 1.35]) {
        canvas.clearLog();
        p.seek(t);
        assertAllDrawArgsFinite(canvas.drawLog, `dust-spark ${spec.pattern} t=${t}`);
        assert.ok(canvas.drawLog.some((e) => e.op === 'fill' || e.op === 'stroke'));
        frames.push(JSON.stringify(canvas.drawLog));
      }
      assert.notEqual(frames[0], frames[1], `dust-spark ${spec.pattern} must animate over time`);

      if (spec.pointer) {
        p.setPointer(spec.pointer);
        canvas.clearLog();
        p.seek(1.9);
        assertAllDrawArgsFinite(canvas.drawLog, `dust-spark ${spec.pattern} with pointer`);
        assert.ok(canvas.drawLog.some((e) => e.op === 'fill' || e.op === 'stroke'));
      }
      p.destroy();
    }
  });

  it('renders all 8 abstract generative shader-style patterns cleanly with finite Canvas 2D draws and animated frames', () => {
    const specs = [
      { pattern: 'wave-mesh-ribbon', options: { shape: 'circle', colors: ['#00f5ff', '#84cc16'], background: '#030812', count: 80 } },
      { pattern: 'voxel-heightfield', options: { shape: 'square', colors: ['#38bdf8', '#f472b6'], background: '#070812', count: 72 } },
      { pattern: 'nebula-wave-dunes', options: { shape: 'glow', colors: ['#f472b6', '#38bdf8'], background: '#06020b', count: 80 } },
      { pattern: 'harmonic-line-wave', options: { shape: 'circle', colors: ['#ec4899', '#00f5ff'], background: '#05020c', count: 48 } },
      { pattern: 'flow-halftone-field', options: { shape: 'circle', colors: ['#00e5ff', '#06b6d4'], background: '#030b14', count: 72 } },
      { pattern: 'emerald-bokeh-wave', options: { shape: 'glow', colors: ['#22c55e', '#86efac'], background: '#030804', count: 64 } },
      { pattern: 'radial-dot-tunnel', options: { shape: 'circle', colors: ['#ffffff', '#94a3b8'], background: '#000000', count: 96 } },
      { pattern: 'string-art-vortex', options: { shape: 'circle', colors: ['#a855f7', '#f97316', '#fbbf24'], background: '#020205', count: 64 } },
    ];

    for (const spec of specs) {
      const canvas = createCanvasMock(480, 320);
      const p = new Particles(canvas, {
        pattern: spec.pattern,
        seed: 42,
        autoStart: false,
        ...spec.options,
      });

      const frames = [];
      for (const t of [0.2, 1.4]) {
        canvas.clearLog();
        p.seek(t);
        assertAllDrawArgsFinite(canvas.drawLog, `abstract ${spec.pattern} t=${t}`);
        assert.ok(canvas.drawLog.some((e) => e.op === 'fill' || e.op === 'stroke'));
        frames.push(JSON.stringify(canvas.drawLog));
      }
      assert.notEqual(frames[0], frames[1], `abstract ${spec.pattern} must animate over time`);
      p.destroy();
    }
  });

  it('renders all 8 sculptural, hologram, plasma, and quantum atomic patterns cleanly with finite Canvas 2D draws and animated frames', () => {
    const specs = [
      { pattern: 'audio-halo-ring', options: { shape: 'circle', colors: ['#ec4899', '#fde047', '#38bdf8'], background: '#08102d', count: 64 } },
      { pattern: 'noise-sphere', options: { shape: 'circle', colors: ['#38bdf8', '#c084fc', '#fb923c'], background: '#000000', count: 80 } },
      { pattern: 'holo-bust', options: { shape: 'circle', colors: ['#00f5ff', '#7dd3fc'], background: '#02060f', count: 64 } },
      { pattern: 'stardust-release', options: { shape: 'glow', colors: ['#22d3ee', '#ec4899'], background: '#04080e', count: 64 } },
      { pattern: 'data-grid-plane', options: { shape: 'circle', colors: ['#3b82f6', '#e0f2fe'], background: '#03081a', count: 72 } },
      { pattern: 'contour-lines', options: { shape: 'circle', colors: ['#ffffff', '#94a3b8'], background: '#000000', count: 80 } },
      { pattern: 'plasma-orb-shell', options: { shape: 'glow', colors: ['#38bdf8', '#ec4899'], background: '#07090f', count: 56 } },
      { pattern: 'atomic-orbital', options: { shape: 'circle', colors: ['#f97316', '#94a3b8', '#38bdf8'], background: '#060a14', count: 60 } },
    ];

    for (const spec of specs) {
      const canvas = createCanvasMock(480, 320);
      const p = new Particles(canvas, {
        pattern: spec.pattern,
        seed: 42,
        autoStart: false,
        ...spec.options,
      });

      const frames = [];
      for (const t of [0.25, 1.5]) {
        canvas.clearLog();
        p.seek(t);
        assertAllDrawArgsFinite(canvas.drawLog, `sculptural ${spec.pattern} t=${t}`);
        assert.ok(canvas.drawLog.some((e) => e.op === 'fill' || e.op === 'stroke'));
        frames.push(JSON.stringify(canvas.drawLog));
      }
      assert.notEqual(frames[0], frames[1], `sculptural ${spec.pattern} must animate over time`);
      p.destroy();
    }
  });

  it('renders milestone 100th pattern magnetic-dipole cleanly with finite 3D Canvas 2D draws and animated frames', () => {
    const canvas = createCanvasMock(480, 320);
    const p = new Particles(canvas, {
      pattern: 'magnetic-dipole',
      shape: 'glow',
      colors: ['#34d399', '#22d3ee', '#818cf8'],
      background: '#040814',
      count: 96,
      seed: 42,
      autoStart: false,
    });
    const frames = [];
    for (const t of [0.25, 1.6]) {
      canvas.clearLog();
      p.seek(t);
      assertAllDrawArgsFinite(canvas.drawLog, `magnetic-dipole t=${t}`);
      assert.ok(canvas.drawLog.some((e) => e.op === 'fill' || e.op === 'stroke'));
      frames.push(JSON.stringify(canvas.drawLog));
    }
    assert.notEqual(frames[0], frames[1], 'magnetic-dipole must animate over time');
    p.destroy();
  });
});
