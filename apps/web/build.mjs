import { rm, mkdir, copyFile, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rollup } from 'rollup';
import nodeResolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import typescript from '@rollup/plugin-typescript';
import terser from '@rollup/plugin-terser';

const webDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(webDir, '../..');
const distDir = path.join(webDir, 'dist');
const publicDir = path.join(webDir, 'public');
const pkgDist = path.join(repoRoot, 'packages/particlepro/dist');

const particleAliasMap = {
  particlepro: path.join(pkgDist, 'index.js'),
  'particlepro/presets': path.join(pkgDist, 'presets.js'),
  'particlepro/webgl': path.join(pkgDist, 'webgl.js'),
  'particlepro/elements': path.join(pkgDist, 'elements.js'),
};

function aliasPlugin(map) {
  return {
    name: 'particlepro-web-alias',
    resolveId(source) {
      if (source in map && existsSync(map[source])) {
        return map[source];
      }
      return null;
    },
  };
}

function replaceNodeEnvPlugin() {
  return {
    name: 'replace-node-env',
    transform(code) {
      if (!code.includes('process.env.NODE_ENV')) return null;
      return {
        code: code.replace(/\bprocess\.env\.NODE_ENV\b/g, '"production"'),
        map: null,
      };
    },
  };
}

async function measure(filePath) {
  const buf = await readFile(filePath);
  const gz = gzipSync(buf, { level: 9 });
  return {
    rawKb: (buf.byteLength / 1024).toFixed(2),
    gzKb: (gz.byteLength / 1024).toFixed(2),
  };
}

async function build() {
  const started = Date.now();
  console.log('Building ParticlePro Studio (apps/web)...\n');

  await rm(distDir, { recursive: true, force: true });
  await mkdir(distDir, { recursive: true });

  const bundle = await rollup({
    input: path.join(webDir, 'src/main.tsx'),
    plugins: [
      aliasPlugin(particleAliasMap),
      nodeResolve({
        browser: true,
        extensions: ['.ts', '.tsx', '.js', '.mjs', '.json'],
      }),
      commonjs(),
      replaceNodeEnvPlugin(),
      typescript({
        tsconfig: path.join(webDir, 'tsconfig.json'),
        declaration: false,
        declarationMap: false,
        sourceMap: false,
        noEmit: false,
        noEmitOnError: true,
      }),
      terser({
        format: { comments: false },
      }),
    ],
    onwarn(warning, warn) {
      if (warning.code === 'MODULE_LEVEL_DIRECTIVE') return;
      if (warning.code === 'THIS_IS_UNDEFINED') return;
      warn(warning);
    },
  });

  await bundle.write({
    file: path.join(distDir, 'app.js'),
    format: 'es',
    sourcemap: false,
  });
  await bundle.close();

  const copies = [
    [path.join(publicDir, 'index.html'), path.join(distDir, 'index.html')],
    [path.join(publicDir, 'styles.css'), path.join(distDir, 'styles.css')],
    [path.join(publicDir, 'llms.txt'), path.join(distDir, 'llms.txt')],
    [path.join(publicDir, 'llms-full.txt'), path.join(distDir, 'llms-full.txt')],
    [path.join(publicDir, 'og-image.png'), path.join(distDir, 'og-image.png')],
    [path.join(publicDir, 'robots.txt'), path.join(distDir, 'robots.txt')],
    [path.join(publicDir, 'sitemap.xml'), path.join(distDir, 'sitemap.xml')],
    [path.join(publicDir, 'manifest.json'), path.join(distDir, 'manifest.json')],
    [path.join(repoRoot, 'AGENTS.md'), path.join(distDir, 'AGENTS.md')],
    [path.join(repoRoot, 'packages/particlepro/schema/preset.schema.json'), path.join(distDir, 'preset.schema.json')],
    [path.join(repoRoot, 'skills/particlepro/SKILL.md'), path.join(distDir, 'SKILL.md')],
    [path.join(pkgDist, 'browser.global.js'), path.join(distDir, 'browser.global.js')],
  ];

  const metricsSrc = path.join(pkgDist, 'bundle-metrics.json');
  if (existsSync(metricsSrc)) {
    copies.push([metricsSrc, path.join(distDir, 'bundle-metrics.json')]);
  }

  for (const [src, dest] of copies) {
    if (!existsSync(src)) {
      throw new Error(`Missing required static asset: ${src}`);
    }
    await copyFile(src, dest);
  }

  // Emit content-hashed asset filenames and wire them into dist/index.html
  // so returning browsers always load the latest Studio bundle immediately.
  const appBuf = await readFile(path.join(distDir, 'app.js'));
  const cssBuf = await readFile(path.join(distDir, 'styles.css'));
  const appHash = createHash('sha256').update(appBuf).digest('hex').slice(0, 8);
  const cssHash = createHash('sha256').update(cssBuf).digest('hex').slice(0, 8);
  const hashedApp = `app.${appHash}.js`;
  const hashedCss = `styles.${cssHash}.css`;
  await copyFile(path.join(distDir, 'app.js'), path.join(distDir, hashedApp));
  await copyFile(path.join(distDir, 'styles.css'), path.join(distDir, hashedCss));

  const htmlPath = path.join(distDir, 'index.html');
  const html = (await readFile(htmlPath, 'utf8'))
    .replace('href="/styles.css"', `href="/${hashedCss}"`)
    .replace('src="/app.js"', `src="/${hashedApp}"`);
  await writeFile(htmlPath, html);

  const outputs = [
    'index.html',
    hashedCss,
    hashedApp,
    'browser.global.js',
    'og-image.png',
    'robots.txt',
    'sitemap.xml',
    'manifest.json',
    'AGENTS.md',
    'llms.txt',
    'llms-full.txt',
    'SKILL.md',
    'preset.schema.json',
  ];

  console.log('Built apps/web/dist artifacts:');
  for (const name of outputs) {
    const full = path.join(distDir, name);
    const { rawKb, gzKb } = await measure(full);
    console.log(`  - ${name.padEnd(22)} ${rawKb.padStart(7)} KB raw | ${gzKb.padStart(6)} KB gzip`);
  }

  console.log(`\nStudio build completed in ${((Date.now() - started) / 1000).toFixed(2)}s.`);
}

build().catch((err) => {
  console.error('Web build failed:', err);
  process.exit(1);
});
