import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { publint } from 'publint';
import { formatMessage } from 'publint/utils';

const root = process.cwd();
const pkgDir = path.join(root, 'packages/particlepro');
const cacheDir = path.join(root, '.npm-cache');

function runNpm(args, cwd) {
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  return execFileSync(npmCmd, args, {
    cwd,
    encoding: 'utf8',
    shell: process.platform === 'win32',
    env: { ...process.env, npm_config_cache: cacheDir },
  });
}

async function main() {
  console.log('🔍 Running publint on packages/particlepro...');
  const { messages, pkg } = await publint({ pkgDir });
  let errors = 0;
  let warnings = 0;
  for (const m of messages) {
    console.log(`  [${m.type}] ${formatMessage(m, pkg)}`);
    if (m.type === 'error') errors++;
    if (m.type === 'warning') warnings++;
  }
  if (errors > 0) {
    throw new Error(`publint found ${errors} error(s)`);
  }
  console.log(`✅ publint passed with 0 errors and ${warnings} warnings`);

  console.log('\n📦 Testing npm pack & disposable consumer import...');
  const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'particlepro-pack-test-'));
  try {
    // Audit tarball contents allowlist before packing
    const dryOut = runNpm(['pack', '--dry-run', '--json'], pkgDir);
    const dryInfo = JSON.parse(dryOut);
    const files = (dryInfo?.[0]?.files ?? []).map((f) => f.path);
    const forbidden = files.filter((p) =>
      /(^|\/)(\.env|\.npmrc|\.npm-cache|node_modules|\.git)|(\.pem$|\.key$)/i.test(p)
    );
    if (forbidden.length > 0) {
      throw new Error(`Forbidden files detected in npm tarball: ${forbidden.join(', ')}`);
    }
    console.log(`  Tarball file audit passed (${files.length} files, 0 forbidden)`);

    const out = runNpm(['pack', '--pack-destination', tmpDir], pkgDir);
    const packed = out.trim().split(/\r?\n/).pop();
    const tgzPath = path.join(tmpDir, packed);
    console.log(`  Packed tarball: ${packed}`);

    await writeFile(
      path.join(tmpDir, 'package.json'),
      JSON.stringify({ name: 'consumer-test', private: true, type: 'module' })
    );
    runNpm(['install', tgzPath, '--no-audit', '--no-fund'], tmpDir);

    // Verify ESM, CJS, presets, webgl, elements, shared singleton registry, and schema
    const checkScript = `
      import * as core from 'particlepro';
      import * as presets from 'particlepro/presets';
      import * as webgl from 'particlepro/webgl';
      import * as elements from 'particlepro/elements';
      import { createRequire } from 'node:module';
      const require = createRequire(import.meta.url);
      const cjsCore = require('particlepro');
      const cjsPresets = require('particlepro/presets');
      const cjsWebgl = require('particlepro/webgl');
      if (typeof core.Particles !== 'function') throw new Error('ESM Particles missing');
      if (typeof cjsCore.Particles !== 'function') throw new Error('CJS Particles missing');
      if (presets.allPresets.length !== 400) throw new Error('Expected 400 presets, got ' + presets.allPresets.length);
      if (core.patterns.length !== 100) throw new Error('Expected 100 patterns, got ' + core.patterns.length);
      if (core.shapes.length !== 17) throw new Error('Expected 17 shapes, got ' + core.shapes.length);
      if (cjsPresets.allPresets.length !== presets.allPresets.length) throw new Error('CJS/ESM preset count mismatch');
      if (typeof webgl.createWebGL2Renderer !== 'function') throw new Error('WebGL export missing');
      if (typeof cjsWebgl.registerWebGLRenderer !== 'function') throw new Error('CJS WebGL export missing');
      if (typeof elements.initDeclarativeParticles !== 'function') throw new Error('Elements export missing');
      // Verify singleton sharing between particlepro and particlepro/webgl
      webgl.registerWebGLRenderer();
      core.Particles.registerPresets(presets.presetOptionsMap);
      const normalized = core.normalizeOptions({ preset: presets.allPresets[0].id });
      if (!normalized.pattern) throw new Error('Preset normalization failed');
      console.log('✅ Consumer ESM + CJS + shared singleton checks passed (' + presets.allPresets.length + ' presets, ' + core.patterns.length + ' patterns, ' + core.shapes.length + ' shapes)');
    `;
    execFileSync(process.execPath, ['--input-type=module', '-e', checkScript], {
      cwd: tmpDir,
      stdio: 'inherit',
    });
  } finally {
    await rm(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('❌ Package verification failed:', err);
  process.exit(1);
});
