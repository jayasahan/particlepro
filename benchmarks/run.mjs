import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { Particles } from 'particlepro';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RESULTS_PATH = path.join(__dirname, 'latest-results.json');

const COUNTS = [200, 500, 1000, 5000];
const PATTERNS = [
  { id: 'constellation', kind: '2D', label: 'constellation (2D)' },
  { id: 'galaxy', kind: '3D', label: 'galaxy (3D)' },
  { id: 'flowfield', kind: 'Flow-Field', label: 'flowfield (Flow-Field)' },
];

const VIEWPORT = { width: 1280, height: 720 };
const WARMUP_FRAMES = 20;
const MEASURED_FRAMES = 100;
const DT_SECONDS = 1 / 60;
const SEED = 42;

/**
 * Zero-allocation no-op Canvas 2D mock to isolate ParticlePro JS simulation,
 * 3D projection, sorting, and Canvas 2D command-dispatch overhead in Node.js.
 */
function createBenchCanvas(width, height) {
  let sink = 0;
  const ctx = {
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    shadowBlur: 0,
    shadowColor: 'transparent',
    setTransform() {},
    clearRect() {},
    fillRect() {},
    beginPath() {},
    closePath() {},
    moveTo(x, y) {
      sink += x + y;
    },
    lineTo(x, y) {
      sink += x + y;
    },
    bezierCurveTo() {},
    arc(x, y, r) {
      sink += x + y + r;
    },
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

  return {
    width,
    height,
    style: {},
    getContext(kind) {
      return kind === '2d' ? ctx : null;
    },
    getBoundingClientRect() {
      return { left: 0, top: 0, width, height, right: width, bottom: height };
    },
    addEventListener() {},
    removeEventListener() {},
    getSink() {
      return sink;
    },
  };
}

function round(val, digits = 3) {
  const factor = 10 ** digits;
  return Math.round(val * factor) / factor;
}

function runScenario(patternDef, count) {
  const canvas = createBenchCanvas(VIEWPORT.width, VIEWPORT.height);
  const instance = new Particles(canvas, {
    pattern: patternDef.id,
    shape: 'circle',
    count,
    seed: SEED,
    links: false,
    glow: 0,
    trail: 0,
    adaptiveFps: false,
    autoPauseOffscreen: false,
    respectReducedMotion: false,
    autoStart: false,
  });

  // Warmup for V8 TurboFan JIT stabilization
  for (let i = 0; i < WARMUP_FRAMES; i++) {
    instance.seek(i * DT_SECONDS);
  }

  const samples = new Array(MEASURED_FRAMES);
  for (let i = 0; i < MEASURED_FRAMES; i++) {
    const t = (WARMUP_FRAMES + i) * DT_SECONDS;
    const t0 = performance.now();
    instance.seek(t);
    samples[i] = performance.now() - t0;
  }

  const sinkCheck = canvas.getSink();
  instance.destroy();

  const sorted = [...samples].sort((a, b) => a - b);
  const sum = samples.reduce((acc, v) => acc + v, 0);
  const avgFrameMs = sum / MEASURED_FRAMES;
  const p95FrameMs = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
  const minFrameMs = sorted[0];
  const theoreticalMaxFps = avgFrameMs > 0 ? 1000 / avgFrameMs : 0;

  return {
    pattern: patternDef.id,
    kind: patternDef.kind,
    label: patternDef.label,
    count,
    frames: MEASURED_FRAMES,
    avgFrameMs: round(avgFrameMs, 3),
    p95FrameMs: round(p95FrameMs, 3),
    minFrameMs: round(minFrameMs, 3),
    theoreticalMaxFps: Math.round(theoreticalMaxFps),
    sinkFinite: Number.isFinite(sinkCheck),
  };
}

const cpus = os.cpus();
const environment = {
  node: process.version,
  platform: `${os.platform()} ${os.arch()}`,
  cpuModel: cpus[0]?.model?.trim() ?? 'unknown',
  cpuCores: cpus.length,
  viewport: `${VIEWPORT.width}x${VIEWPORT.height}`,
  seed: SEED,
  warmupFrames: WARMUP_FRAMES,
  measuredFrames: MEASURED_FRAMES,
};

const results = [];
for (const pat of PATTERNS) {
  for (const count of COUNTS) {
    results.push(runScenario(pat, count));
  }
}

const payload = {
  benchmark: 'ParticlePro Headless Node.js CPU Simulation & Mocked Canvas 2D Overhead',
  disclaimer:
    'Measures headless JS particle simulation, 3D projection/sorting, and mocked Canvas 2D call overhead in Node.js — NOT real browser rasterization or GPU/WebGL FPS.',
  generatedAt: new Date().toISOString(),
  environment,
  results,
};

fs.writeFileSync(RESULTS_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8');

console.log('');
console.log('# ParticlePro Headless CPU Simulation Benchmark');
console.log('');
console.log(
  '> **Scope:** Headless Node.js CPU simulation + projection + mocked Canvas 2D call overhead (**NOT** real browser rasterization or GPU FPS).'
);
console.log(
  `> **Environment:** Node ${environment.node} | ${environment.cpuModel} (${environment.cpuCores} cores) | ${environment.platform} | Viewport ${environment.viewport} | Seed ${SEED} | ${WARMUP_FRAMES} warmup + ${MEASURED_FRAMES} measured frames`
);
console.log('');
console.log('| Pattern | Particles | Avg Frame (ms) | P95 Frame (ms) | Theoretical Max FPS (CPU-only) |');
console.log('| --- | ---: | ---: | ---: | ---: |');
for (const row of results) {
  console.log(
    `| ${row.label} | ${row.count} | ${row.avgFrameMs.toFixed(3)} | ${row.p95FrameMs.toFixed(3)} | ${row.theoreticalMaxFps.toLocaleString('en-US')} |`
  );
}
console.log('');
console.log(`Saved JSON results to ${path.relative(process.cwd(), RESULTS_PATH)}`);
