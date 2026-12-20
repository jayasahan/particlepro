import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Particles, type RendererKind } from 'particlepro';
import { isWebGL2Supported } from 'particlepro/webgl';

const COUNTS = [200, 500, 1500, 5000] as const;

interface BenchmarkResult {
  count: number;
  rendererRequested: 'canvas2d' | 'webgl';
  rendererActual: 'canvas2d' | 'webgl';
  avgFps: number;
  avgFrameMs: number;
  p95FrameMs: number;
  samples: number;
  measuredAt: string;
}

export const BenchmarkView: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const abortRef = useRef<{ cancelled: boolean }>({ cancelled: false });

  const [webglAvailable] = useState(() => isWebGL2Supported());
  const [running, setRunning] = useState(false);
  const [statusText, setStatusText] = useState(
    'Pick a particle count or run the full matrix to measure live Canvas 2D vs WebGL2 performance on your GPU/CPU.'
  );
  const [activeRun, setActiveRun] = useState<{ count: number; renderer: 'canvas2d' | 'webgl' } | null>(
    null
  );
  const [results, setResults] = useState<Record<string, BenchmarkResult>>({});

  useEffect(() => {
    return () => {
      abortRef.current.cancelled = true;
    };
  }, []);

  const runSinglePass = useCallback(
    (count: number, renderer: 'canvas2d' | 'webgl'): Promise<BenchmarkResult | null> => {
      return new Promise((resolve) => {
        const canvas = canvasRef.current;
        if (!canvas) {
          resolve(null);
          return;
        }

        // Replace canvas node cleanly when switching 2D <-> WebGL2 context (HTMLCanvasElement locks its context type)
        const parent = canvas.parentElement;
        const freshCanvas = document.createElement('canvas');
        freshCanvas.className = canvas.className;
        freshCanvas.setAttribute('aria-hidden', 'true');
        if (parent) {
          parent.replaceChild(freshCanvas, canvas);
          canvasRef.current = freshCanvas;
        }

        setActiveRun({ count, renderer });
        setStatusText(
          `Running ${renderer === 'webgl' ? 'WebGL2 GPU' : 'Canvas 2D'} with ${count.toLocaleString()} particles (warming up + measuring 1.5s)...`
        );

        const inst = new Particles(freshCanvas, {
          pattern: 'galaxy',
          shape: 'glow',
          count,
          speed: 0.9,
          size: 2.2,
          opacity: 0.85,
          glow: renderer === 'canvas2d' && count > 1000 ? 0 : 6,
          blendMode: 'lighter',
          colors: ['#1a73e8', '#4285f4', '#9333ea', '#ea4335', '#fbbc04'],
          background: '#0e1116',
          renderer: renderer as RendererKind,
          adaptiveFps: false,
          autoPauseOffscreen: false,
          respectReducedMotion: false,
          maxFps: 240,
          seed: 42,
        });

        const warmupMs = 450;
        const measureMs = 1500;
        const startTime = performance.now();
        let lastFrame = startTime;
        const deltas: number[] = [];

        const step = (now: number) => {
          if (abortRef.current.cancelled) {
            inst.destroy();
            resolve(null);
            return;
          }

          const elapsed = now - startTime;
          const dt = now - lastFrame;
          lastFrame = now;

          if (elapsed >= warmupMs && dt > 0 && dt < 1000) {
            deltas.push(dt);
          }

          const timedOut = elapsed >= warmupMs + measureMs + 4000;
          if ((elapsed >= warmupMs + measureMs && deltas.length >= 10) || (timedOut && deltas.length > 0)) {
            const actual = inst.getMetrics().renderer;
            inst.destroy();

            const sorted = [...deltas].sort((a, b) => a - b);
            const sum = deltas.reduce((acc, v) => acc + v, 0);
            const avgFrameMs = sum / deltas.length;
            const avgFps = 1000 / avgFrameMs;
            const p95Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
            const p95FrameMs = sorted[p95Idx] ?? avgFrameMs;

            resolve({
              count,
              rendererRequested: renderer,
              rendererActual: actual,
              avgFps,
              avgFrameMs,
              p95FrameMs,
              samples: deltas.length,
              measuredAt: new Date().toLocaleTimeString(),
            });
            return;
          }

          window.requestAnimationFrame(step);
        };

        window.requestAnimationFrame(step);
      });
    },
    []
  );

  const runPairForCount = useCallback(
    async (count: number) => {
      if (running) return;
      abortRef.current = { cancelled: false };
      setRunning(true);

      const c2d = await runSinglePass(count, 'canvas2d');
      if (c2d) {
        setResults((prev) => ({ ...prev, [`${count}-canvas2d`]: c2d }));
      }

      if (!abortRef.current.cancelled && webglAvailable) {
        const wgl = await runSinglePass(count, 'webgl');
        if (wgl) {
          setResults((prev) => ({ ...prev, [`${count}-webgl`]: wgl }));
        }
      }

      setActiveRun(null);
      setRunning(false);
      setStatusText(
        `Completed live measurement for ${count.toLocaleString()} particles on your hardware.`
      );
    },
    [running, runSinglePass, webglAvailable]
  );

  const runFullMatrix = useCallback(async () => {
    if (running) return;
    abortRef.current = { cancelled: false };
    setRunning(true);

    for (const count of COUNTS) {
      if (abortRef.current.cancelled) break;
      const c2d = await runSinglePass(count, 'canvas2d');
      if (c2d) {
        setResults((prev) => ({ ...prev, [`${count}-canvas2d`]: c2d }));
      }
      if (abortRef.current.cancelled) break;
      if (webglAvailable) {
        const wgl = await runSinglePass(count, 'webgl');
        if (wgl) {
          setResults((prev) => ({ ...prev, [`${count}-webgl`]: wgl }));
        }
      }
    }

    setActiveRun(null);
    setRunning(false);
    setStatusText('Full Canvas 2D vs WebGL2 benchmark matrix completed on your device.');
  }, [running, runSinglePass, webglAvailable]);

  const stopBenchmark = useCallback(() => {
    abortRef.current.cancelled = true;
    setRunning(false);
    setActiveRun(null);
    setStatusText('Benchmark cancelled.');
  }, []);

  return (
    <div className="content-page">
      <header className="page-hero">
        <span className="kicker mono">03 / LIVE IN-BROWSER HARDWARE BENCHMARK</span>
        <h1>Canvas 2D vs WebGL2 — measured live on your device.</h1>
        <p>
          Zero synthetic or fabricated charts. Every number below is sampled directly from your
          browser&apos;s <code>requestAnimationFrame</code> timeline with <code>adaptiveFps: false</code>.
        </p>
      </header>

      <div className="bench-controls swiss-card">
        <div className="bench-btn-group" role="group" aria-label="Benchmark particle counts">
          {COUNTS.map((count) => (
            <button
              key={count}
              type="button"
              disabled={running}
              className="btn-fluid-glass mono"
              onClick={() => runPairForCount(count)}
            >
              Test {count.toLocaleString()}
            </button>
          ))}
          <button
            type="button"
            disabled={running}
            className="btn-brutal-primary"
            onClick={runFullMatrix}
          >
            Run Full Matrix (200 → 5,000)
          </button>
          {running ? (
            <button type="button" className="btn-danger" onClick={stopBenchmark}>
              Stop
            </button>
          ) : null}
        </div>

        <div className="bench-status-row">
          <span className={`status-dot${running ? ' is-running' : ''}`} aria-hidden="true" />
          <span>{statusText}</span>
          <span className={`renderer-badge mono${webglAvailable ? ' is-webgl' : ''}`}>
            {webglAvailable ? 'WebGL2 Supported' : 'WebGL2 Unavailable (Canvas 2D only)'}
          </span>
        </div>
      </div>

      {/* Live Benchmark Viewport */}
      <div className="bench-stage swiss-card">
        <canvas ref={canvasRef} className="bench-canvas" aria-hidden="true" />
        <div className="bench-stage-label mono">
          {activeRun
            ? `MEASURING: ${activeRun.renderer === 'webgl' ? 'WebGL2 GPU' : 'Canvas 2D'} · ${activeRun.count.toLocaleString()} particles (galaxy · glow)`
            : 'LIVE BENCHMARK STAGE — CLICK ANY TIER ABOVE TO MEASURE'}
        </div>
      </div>

      {/* Results Table */}
      <div className="table-wrap swiss-card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Particle Count</th>
              <th className="num">Canvas 2D FPS</th>
              <th className="num">Canvas 2D Frame</th>
              <th className="num">WebGL2 FPS</th>
              <th className="num">WebGL2 Frame</th>
              <th className="num">WebGL2 Speedup</th>
            </tr>
          </thead>
          <tbody>
            {COUNTS.map((count) => {
              const c2d = results[`${count}-canvas2d`];
              const wgl = results[`${count}-webgl`];
              const speedup =
                c2d && wgl && c2d.avgFrameMs > 0 && wgl.avgFrameMs > 0
                  ? c2d.avgFrameMs / wgl.avgFrameMs
                  : null;

              return (
                <tr key={count}>
                  <td className="mono strong-val">{count.toLocaleString()} particles</td>
                  <td className="num mono">
                    {c2d ? `${c2d.avgFps.toFixed(1)} fps` : <span className="muted">—</span>}
                  </td>
                  <td className="num mono">
                    {c2d ? (
                      `${c2d.avgFrameMs.toFixed(2)} ms (p95 ${c2d.p95FrameMs.toFixed(1)})`
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                  <td className="num mono accent-text">
                    {wgl ? `${wgl.avgFps.toFixed(1)} fps` : <span className="muted">—</span>}
                  </td>
                  <td className="num mono">
                    {wgl ? (
                      `${wgl.avgFrameMs.toFixed(2)} ms (p95 ${wgl.p95FrameMs.toFixed(1)})`
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                  <td className="num mono">
                    {speedup !== null ? (
                      <span className={speedup >= 1.15 ? 'accent-text strong-val' : ''}>
                        {speedup.toFixed(2)}×
                      </span>
                    ) : (
                      <span className="muted">Not measured</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
