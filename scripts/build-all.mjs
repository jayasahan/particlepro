import { rm, mkdir, copyFile, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { rollup } from 'rollup';
import nodeResolve from '@rollup/plugin-node-resolve';
import typescript from '@rollup/plugin-typescript';
import terser from '@rollup/plugin-terser';
import dts from 'rollup-plugin-dts';

const root = process.cwd();
const dtsTmp = path.join(root, '.dts-tmp');

const internalMap = {
  '@particlepro/core': path.join(root, 'packages/core/src/index.ts'),
  '@particlepro/presets': path.join(root, 'packages/presets/src/index.ts'),
  '@particlepro/webgl': path.join(root, 'packages/webgl/src/index.ts'),
  '@particlepro/elements': path.join(root, 'packages/elements/src/index.ts'),
  '@particlepro/react': path.join(root, 'packages/react/src/index.tsx'),
  '@particlepro/vue': path.join(root, 'packages/vue/src/index.ts'),
  '@particlepro/svelte': path.join(root, 'packages/svelte/src/index.ts'),
};

const internalDtsMap = {
  '@particlepro/core': path.join(dtsTmp, 'core/src/index.d.ts'),
  '@particlepro/presets': path.join(dtsTmp, 'presets/src/index.d.ts'),
  '@particlepro/webgl': path.join(dtsTmp, 'webgl/src/index.d.ts'),
  '@particlepro/elements': path.join(dtsTmp, 'elements/src/index.d.ts'),
  '@particlepro/react': path.join(dtsTmp, 'react/src/index.d.ts'),
  '@particlepro/vue': path.join(dtsTmp, 'vue/src/index.d.ts'),
  '@particlepro/svelte': path.join(dtsTmp, 'svelte/src/index.d.ts'),
};

function aliasPlugin(map) {
  return {
    name: 'internal-alias',
    resolveId(source) {
      if (source in map) return map[source];
      return null;
    },
  };
}

/** Rewrites `@particlepro/core` and `@particlepro/presets` to shared sibling subpath chunks (`./index.js` / `./presets.js`). */
function rewriteToSiblingChunksPlugin(rewriteMap) {
  return {
    name: 'rewrite-sibling-chunks',
    resolveId(source) {
      if (source in rewriteMap) {
        return { id: rewriteMap[source], external: true };
      }
      return null;
    },
  };
}

const externalPeers = ['react', 'react/jsx-runtime', 'vue', 'svelte'];
const isExternal = (id) =>
  externalPeers.includes(id) ||
  id.startsWith('react/') ||
  id.startsWith('vue/') ||
  id.startsWith('svelte/');

async function bundleEntry({
  input,
  esmOut,
  cjsOut,
  banner = '',
  external = isExternal,
  resolveMap = internalMap,
  esmRewrite = null,
  cjsRewrite = null,
  minify = true,
}) {
  const makePlugins = (rewriteMap) => [
    ...(rewriteMap ? [rewriteToSiblingChunksPlugin(rewriteMap)] : []),
    aliasPlugin(resolveMap),
    nodeResolve({ extensions: ['.ts', '.tsx', '.js', '.mjs'] }),
    typescript({
      tsconfig: path.join(root, 'tsconfig.base.json'),
      declaration: false,
      declarationMap: false,
      sourceMap: true,
    }),
    ...(minify ? [terser({ format: { comments: false } })] : []),
  ];

  // ESM build
  const esmBundle = await rollup({
    input,
    external,
    plugins: makePlugins(esmRewrite),
    onwarn(warning, warn) {
      if (warning.code === 'MODULE_LEVEL_DIRECTIVE' && warning.message.includes('use client')) return;
      warn(warning);
    },
  });
  await esmBundle.write({
    file: esmOut,
    format: 'esm',
    banner,
    sourcemap: true,
  });
  await esmBundle.close();

  // CJS build
  const cjsBundle = await rollup({
    input,
    external,
    plugins: makePlugins(cjsRewrite),
    onwarn(warning, warn) {
      if (warning.code === 'MODULE_LEVEL_DIRECTIVE' && warning.message.includes('use client')) return;
      warn(warning);
    },
  });
  await cjsBundle.write({
    file: cjsOut,
    format: 'cjs',
    banner,
    exports: 'named',
    sourcemap: true,
  });
  await cjsBundle.close();
}

async function bundleBrowserGlobal({ input, outFile, globalName }) {
  const bundle = await rollup({
    input,
    plugins: [
      aliasPlugin(internalMap),
      nodeResolve({ extensions: ['.ts', '.tsx', '.js', '.mjs'] }),
      typescript({
        tsconfig: path.join(root, 'tsconfig.base.json'),
        declaration: false,
        declarationMap: false,
        sourceMap: false,
      }),
      terser({ format: { comments: false } }),
    ],
  });
  await bundle.write({
    file: outFile,
    format: 'iife',
    name: globalName,
    sourcemap: false,
  });
  await bundle.close();
}

async function bundleDts({ input, outFile, outCtsFile = null, external = isExternal, map = internalDtsMap }) {
  const bundle = await rollup({
    input,
    external,
    plugins: [aliasPlugin(map), dts()],
  });
  await bundle.write({
    file: outFile,
    format: 'es',
  });
  await bundle.close();
  if (outCtsFile) {
    await copyFile(outFile, outCtsFile);
  }
}

async function formatSize(filePath) {
  const raw = await readFile(filePath);
  const gz = gzipSync(raw, { level: 9 });
  return {
    rawKb: (raw.byteLength / 1024).toFixed(2),
    gzKb: (gz.byteLength / 1024).toFixed(2),
    gzBytes: gz.byteLength,
  };
}

async function main() {
  const started = Date.now();
  console.log('🔨 Building ParticlePro monorepo...\n');

  // Clean previous outputs
  await rm(dtsTmp, { recursive: true, force: true });
  const workspaces = ['core', 'presets', 'webgl', 'elements', 'react', 'vue', 'svelte', 'particlepro'];
  for (const ws of workspaces) {
    await rm(path.join(root, 'packages', ws, 'dist'), { recursive: true, force: true });
    await mkdir(path.join(root, 'packages', ws, 'dist'), { recursive: true });
  }

  // 1. Emit raw TypeScript declarations once for all packages
  console.log('1/4 Generating TypeScript declarations...');
  execFileSync(process.execPath, [path.join(root, 'node_modules/typescript/bin/tsc'), '-p', 'tsconfig.build.json'], {
    stdio: 'inherit',
  });

  // 2. Build individual internal workspace packages
  console.log('2/4 Bundling workspace packages...');
  const wsConfigs = [
    { name: 'core', entry: 'index.ts', ext: isExternal },
    { name: 'presets', entry: 'index.ts', ext: (id) => id === '@particlepro/core' || isExternal(id) },
    { name: 'webgl', entry: 'index.ts', ext: (id) => id === '@particlepro/core' || isExternal(id) },
    { name: 'elements', entry: 'index.ts', ext: (id) => id.startsWith('@particlepro/') || isExternal(id) },
    { name: 'react', entry: 'index.tsx', ext: (id) => id.startsWith('@particlepro/') || isExternal(id), banner: "'use client';\n" },
    { name: 'vue', entry: 'index.ts', ext: (id) => id.startsWith('@particlepro/') || isExternal(id) },
    { name: 'svelte', entry: 'index.ts', ext: (id) => id.startsWith('@particlepro/') || isExternal(id) },
  ];

  for (const ws of wsConfigs) {
    const src = path.join(root, 'packages', ws.name, 'src', ws.entry);
    const outDir = path.join(root, 'packages', ws.name, 'dist');
    await bundleEntry({
      input: src,
      esmOut: path.join(outDir, 'index.js'),
      cjsOut: path.join(outDir, 'index.cjs'),
      banner: ws.banner ?? '',
      external: ws.ext,
      minify: true,
    });
    const dtsEntry = path.join(dtsTmp, ws.name, 'src', ws.entry.replace(/\.tsx?$/, '.d.ts'));
    await bundleDts({
      input: dtsEntry,
      outFile: path.join(outDir, 'index.d.ts'),
      external: ws.ext,
    });
  }

  // 3. Build flagship `particlepro` package with shared sibling chunks (zero duplication + shared singletons!)
  console.log('3/4 Bundling flagship `particlepro` package & CDN global...');
  const pkgOut = path.join(root, 'packages/particlepro/dist');
  const subpaths = [
    { name: 'index', banner: '', shareCore: false, sharePresets: false },
    { name: 'presets', banner: '', shareCore: true, sharePresets: false },
    { name: 'webgl', banner: '', shareCore: true, sharePresets: false },
    { name: 'elements', banner: '', shareCore: true, sharePresets: true },
    { name: 'react', banner: "'use client';\n", shareCore: true, sharePresets: true },
    { name: 'vue', banner: '', shareCore: true, sharePresets: true },
    { name: 'svelte', banner: '', shareCore: true, sharePresets: true },
  ];

  for (const sp of subpaths) {
    const esmRewrite = {};
    const cjsRewrite = {};
    if (sp.shareCore) {
      esmRewrite['@particlepro/core'] = './index.js';
      cjsRewrite['@particlepro/core'] = './index.cjs';
    }
    if (sp.sharePresets) {
      esmRewrite['@particlepro/presets'] = './presets.js';
      cjsRewrite['@particlepro/presets'] = './presets.cjs';
    }
    await bundleEntry({
      input: path.join(root, 'packages/particlepro/src', `${sp.name}.ts`),
      esmOut: path.join(pkgOut, `${sp.name}.js`),
      cjsOut: path.join(pkgOut, `${sp.name}.cjs`),
      banner: sp.banner,
      external: isExternal,
      esmRewrite: Object.keys(esmRewrite).length ? esmRewrite : null,
      cjsRewrite: Object.keys(cjsRewrite).length ? cjsRewrite : null,
      minify: true,
    });
    await bundleDts({
      input: path.join(dtsTmp, 'particlepro/src', `${sp.name}.d.ts`),
      outFile: path.join(pkgOut, `${sp.name}.d.ts`),
      outCtsFile: path.join(pkgOut, `${sp.name}.d.cts`),
      external: isExternal,
    });
  }

  await bundleBrowserGlobal({
    input: path.join(root, 'packages/particlepro/src/browser.ts'),
    outFile: path.join(pkgOut, 'browser.global.js'),
    globalName: 'ParticlePro',
  });

  // Sync OSS metadata & AI-agent contract files into packages/particlepro for clean npm pack
  for (const docFile of ['LICENSE', 'README.md', 'AGENTS.md', 'CHANGELOG.md', 'CONTRIBUTING.md', 'SECURITY.md']) {
    const srcPath = path.join(root, docFile);
    if (existsSync(srcPath)) {
      await copyFile(srcPath, path.join(root, 'packages/particlepro', docFile));
    }
  }
  const skillSrc = path.join(root, 'skills/particlepro/SKILL.md');
  if (existsSync(skillSrc)) {
    await mkdir(path.join(root, 'packages/particlepro/skills/particlepro'), { recursive: true });
    await copyFile(skillSrc, path.join(root, 'packages/particlepro/skills/particlepro/SKILL.md'));
  }
  const recipesSrc = path.join(root, 'skills/particlepro/references/integration-recipes.md');
  if (existsSync(recipesSrc)) {
    await mkdir(path.join(root, 'packages/particlepro/skills/particlepro/references'), { recursive: true });
    await copyFile(
      recipesSrc,
      path.join(root, 'packages/particlepro/skills/particlepro/references/integration-recipes.md')
    );
  }

  // Clean temp dts directory
  await rm(dtsTmp, { recursive: true, force: true });

  // 4. Print measured bundle sizes & enforce budgets
  console.log('\n4/4 Measured `particlepro` bundle sizes (minified + gzip):');
  const targets = [
    { label: 'particlepro (core ESM)', file: 'index.js', maxGzKb: 50 },
    { label: 'particlepro/presets (400 presets)', file: 'presets.js', maxGzKb: 56 },
    { label: 'particlepro/webgl (WebGL2 GPU)', file: 'webgl.js', maxGzKb: 6 },
    { label: 'particlepro/elements (WC + data-*)', file: 'elements.js', maxGzKb: 6 },
    { label: 'particlepro/react (React adapter)', file: 'react.js', maxGzKb: 4 },
    { label: 'particlepro/vue (Vue adapter)', file: 'vue.js', maxGzKb: 3 },
    { label: 'particlepro/svelte (Svelte action)', file: 'svelte.js', maxGzKb: 2 },
    { label: 'CDN browser.global.js (all-in-one)', file: 'browser.global.js', maxGzKb: 112 },
  ];

  const report = [];
  let overBudget = 0;
  for (const t of targets) {
    const full = path.join(pkgOut, t.file);
    const { rawKb, gzKb, gzBytes } = await formatSize(full);
    const ok = gzBytes <= t.maxGzKb * 1024;
    if (!ok) overBudget++;
    report.push({ ...t, rawKb, gzKb, ok });
    console.log(`  ${ok ? '✅' : '⚠️'} ${t.label.padEnd(38)} ${rawKb.padStart(7)} KB min | ${gzKb.padStart(6)} KB gzip (budget ${t.maxGzKb} KB)`);
  }

  // Write machine-readable size metrics artifact for docs & studio
  await writeFile(
    path.join(pkgOut, 'bundle-metrics.json'),
    JSON.stringify({ builtAt: new Date().toISOString(), targets: report }, null, 2) + '\n'
  );

  console.log(`\n✨ Build complete in ${((Date.now() - started) / 1000).toFixed(2)}s (${overBudget} budget warnings)`);
}

main().catch((err) => {
  console.error('❌ Build failed:', err);
  process.exit(1);
});
