# Publishing & Deployment Guide

This guide covers releasing **`particlepro`** to npm with 2FA and cryptographic Sigstore provenance, verifying jsDelivr/UNPKG CDN delivery, and deploying the interactive Studio & docs site (`apps/web`) to Vercel.

> **Important:** Never commit npm tokens, `.npmrc` auth lines, or Vercel secrets into Git.

---

## 1. Pre-Release Checklist

Before tagging or publishing a new version:

1. **Sync package versions** across workspace manifests (`packages/*/package.json`), especially `packages/particlepro/package.json`.
2. **Update `CHANGELOG.md`** with the new version heading, date, and user-facing changes.
3. **Ensure `README.md` and `packages/particlepro/README.md` are synced** so npm displays the exact same documentation as GitHub.
4. **Run the full local verification pipeline** (Node.js `>=20`):

```bash
npm ci
npm run build
npm run typecheck
npm test
npm run check:pack
npx publint packages/particlepro
```

5. **Inspect the tarball locally** before publishing:

```bash
cd packages/particlepro
npm pack --dry-run
```

Confirm the archive includes only `dist/`, `schema/`, `skills/`, `README.md`, `LICENSE`, `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, and `package.json` — and no source tests, `.env` files, or build caches.

6. **Smoke-test the packed `.tgz` in a disposable project**:

```bash
cd packages/particlepro
npm pack
# In a temporary folder outside this repo:
mkdir -p /tmp/particlepro-smoke && cd /tmp/particlepro-smoke
npm init -y
npm install /path/to/packages/particlepro/particlepro-1.0.0.tgz
node -e "import('particlepro').then(m => console.log(Object.keys(m)))"
node -e "import('particlepro/presets').then(m => console.log(m.allPresets.length))"
```

---

## 2. Publishing `particlepro` to npm

### Option A: Automated Release with Provenance via GitHub Actions (Recommended)

This is the preferred production flow because GitHub Actions generates verifiable **npm provenance attestations** (`id-token: write` + `--provenance`).

#### One-Time Setup
1. Enable **2FA** on your npm account (`https://www.npmjs.com/settings/<user>/tfa`) — require 2FA for authentication and writes, or configure **npm Trusted Publishing (OIDC)** / a scoped **Automation Token** stored as `NPM_TOKEN` in GitHub Repository Settings → Secrets and variables → Actions.
2. Confirm the repository URL in `packages/particlepro/package.json` matches `https://github.com/jayasahan/particlepro` (required by `--provenance`).

#### Triggering a Release
1. Commit your version bump and `CHANGELOG.md` updates on `main`:
   ```bash
   git add -A
   git commit -m "chore(release): v1.0.0"
   git push origin main
   ```
2. **Optional Dry Run**: Go to **Actions → Release particlepro → Run workflow** with `dry_run: true` to validate the exact CI build, tests, `publint`, and `npm publish --dry-run`.
3. **Publish by Git Tag**:
   ```bash
   git tag -a v1.0.0 -m "particlepro v1.0.0"
   git push origin v1.0.0
   ```
   The `.github/workflows/release.yml` workflow will:
   - Build all workspaces, run `npm run typecheck`, `npm test`, `npm run check:pack`, and `npx publint packages/particlepro`
   - Verify the Git tag (`v1.0.0`) matches `packages/particlepro/package.json` (`1.0.0`)
   - Publish `packages/particlepro` with `npm publish --provenance --access public`
   - Poll jsDelivr and UNPKG CDN URLs to confirm availability
4. Create a **GitHub Release** for `v1.0.0` pasting the matching section from `CHANGELOG.md`.

### Option B: Manual Local Publish (With 2FA)

If publishing manually from a local machine (note: `--provenance` is only available in supported CI environments like GitHub Actions):

```bash
npm login
cd packages/particlepro
npm publish --access public
```

Complete the npm 2FA OTP prompt when asked.

---

## 3. Verifying npm, Provenance & CDN Delivery

After publication, verify every distribution channel:

### 1. npm Registry & Signatures
```bash
npm view particlepro version dist-tags exports
npm audit signatures
```

### 2. jsDelivr CDN
Verify the browser bundle, ESM entry, JSON schema, and Agent Skill are served with HTTP `200`:

```bash
# Browser zero-config global + Web Component + data-particles auto-boot
curl -I "https://cdn.jsdelivr.net/npm/particlepro@1.0.0/dist/browser.global.js"

# Core ESM bundle
curl -I "https://cdn.jsdelivr.net/npm/particlepro@1.0.0/dist/index.js"

# Preset JSON Schema
curl -I "https://cdn.jsdelivr.net/npm/particlepro@1.0.0/schema/preset.schema.json"

# Distributable Agent Skill
curl -I "https://cdn.jsdelivr.net/npm/particlepro@1.0.0/skills/particlepro/SKILL.md"
```

### 3. UNPKG CDN
```bash
curl -I "https://unpkg.com/particlepro@1.0.0/dist/browser.global.js"
curl -I "https://unpkg.com/particlepro@1.0.0/dist/index.js"
```

### 4. Real-Browser CDN Smoke Test
Create a minimal HTML file pointing to the pinned CDN URL and verify both `<particle-pro>` and `data-particles`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>ParticlePro CDN Smoke Test</title>
  </head>
  <body style="margin:0;min-height:100vh;background:#090e20;color:#fff;font-family:system-ui">
    <section data-particles="saas-aurora-drift" data-particles-layer="background" style="position:relative;padding:4rem">
      <h1>CDN Smoke Test</h1>
    </section>
    <script src="https://cdn.jsdelivr.net/npm/particlepro@1.0.0/dist/browser.global.js"></script>
  </body>
</html>
```

> Always recommend pinning exact versions (`@1.0.0`) or major ranges (`@1`) in production `<script>` tags.

---

## 4. Deploying `apps/web` to Vercel

The interactive Studio, Preset Gallery, Documentation, and `llms.txt` / `llms-full.txt` live in `apps/web`.

### Via Vercel Dashboard (Recommended for Git-Driven Preview + Production Deploys)
1. Import `https://github.com/jayasahan/particlepro` in Vercel.
2. Configure Project Settings:
   - **Root Directory**: `apps/web`
   - **Install Command**: `cd ../.. && npm ci`
   - **Build Command**: `cd ../.. && npm run build && npm run build:web`
   - **Output Directory**: Leave default (auto-detected by framework preset, e.g. `.next` or `dist`)
   - **Node.js Version**: `22.x`
3. Deploy and verify:
   - Studio canvas renders smoothly in Canvas 2D and WebGL2 modes
   - Preset Gallery search, live preview, and "Copy for AI Agent" button work
   - `/llms.txt` and `/llms-full.txt` return HTTP `200` with `text/plain; charset=utf-8`
   - `prefers-reduced-motion: reduce` freezes animations cleanly

### Via Vercel CLI
```bash
# From repository root:
npm run build
npx vercel link --cwd apps/web
npx vercel --cwd apps/web          # Preview deployment
npx vercel --prod --cwd apps/web   # Production deployment (only after preview check!)
```

---

## 5. Versioning Policy

ParticlePro follows **Semantic Versioning (`MAJOR.MINOR.PATCH`)**:
- **Patch (`1.0.x`)**: Bug fixes, rendering corrections, documentation/skill updates, performance optimizations with no breaking API changes.
- **Minor (`1.x.0`)**: New presets, new motion kernels, new shapes, new optional properties or framework helpers.
- **Major (`x.0.0`)**: Breaking changes to public options, subpath exports, or lifecycle semantics.

Never unpublish or overwrite an existing version; always cut a forward patch release if an issue is discovered after publishing.
