## Summary
Describe the problem being solved, user-visible behavior changes, and any linked issues (`Closes #...`).

## Packages / Areas Touched
- [ ] `packages/core`
- [ ] `packages/presets`
- [ ] `packages/webgl`
- [ ] `packages/elements`
- [ ] `packages/react` / `packages/vue` / `packages/svelte`
- [ ] `packages/particlepro`
- [ ] `apps/web`
- [ ] `skills/particlepro` / documentation / CI

## Verification Checklist
- [ ] `npm run build` passes
- [ ] `npm run typecheck` passes
- [ ] `npm test` passes (with regression tests added for bug fixes/features)
- [ ] `npm run check:pack` passes (`publint` + tarball inspection)
- [ ] Verified in a real browser for visual/rendering changes (desktop + mobile viewport, resize, teardown, and `prefers-reduced-motion: reduce`)
- [ ] Updated docs (`README.md`, `packages/particlepro/README.md`, `skills/particlepro/SKILL.md`, `CHANGELOG.md`) if public APIs or exports changed
- [ ] No secrets, tokens, or unattributed third-party assets included

## Screenshots / Recordings / Limitations
Attach screenshots, screen recordings, or performance measurements (device, browser, count, FPS) if applicable, and note any known limitations.
