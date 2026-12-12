import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const arg = process.argv[2];

if (!arg) {
  console.error('Usage: npm run version:bump -- <patch|minor|major|X.Y.Z>');
  process.exit(1);
}

const packagePaths = [
  'packages/core/package.json',
  'packages/presets/package.json',
  'packages/webgl/package.json',
  'packages/elements/package.json',
  'packages/react/package.json',
  'packages/vue/package.json',
  'packages/svelte/package.json',
  'packages/particlepro/package.json',
  'apps/web/package.json',
];

function computeNextVersion(current, input) {
  if (/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(input)) return input;
  const match = current.match(/^(\d+)\.(\d+)\.(\d+)/);
  if (!match) throw new Error(`Invalid current version: ${current}`);
  let [major, minor, patch] = match.slice(1).map(Number);
  if (input === 'major') {
    major += 1;
    minor = 0;
    patch = 0;
  } else if (input === 'minor') {
    minor += 1;
    patch = 0;
  } else if (input === 'patch') {
    patch += 1;
  } else {
    throw new Error(`Unsupported version bump "${input}". Use patch, minor, major, or X.Y.Z.`);
  }
  return `${major}.${minor}.${patch}`;
}

async function main() {
  const mainPkgPath = path.join(root, 'packages/particlepro/package.json');
  const mainPkg = JSON.parse(await readFile(mainPkgPath, 'utf8'));
  const next = computeNextVersion(mainPkg.version, arg);

  for (const rel of packagePaths) {
    const full = path.join(root, rel);
    const json = JSON.parse(await readFile(full, 'utf8'));
    json.version = next;
    await writeFile(full, JSON.stringify(json, null, 2) + '\n');
  }

  console.log(`✅ Bumped all workspace packages from ${mainPkg.version} -> ${next}`);
  console.log('Next steps:');
  console.log(`  1. Update CHANGELOG.md for ${next}`);
  console.log(`  2. git add . && git commit -m "chore(release): v${next}"`);
  console.log('  3. Merge/push to main — GitHub Actions will automatically build, test, tag, create the GitHub Release, publish to GitHub Packages, and publish to npm!');
}

main().catch((err) => {
  console.error('❌ Version bump failed:', err.message);
  process.exit(1);
});
