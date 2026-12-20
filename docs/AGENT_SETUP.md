# AI Agent Setup & Multi-Agent Guide for ParticlePro

ParticlePro is built **AI-agent-first**. Coding agents can integrate it reliably on the first try using our universal `AGENTS.md` contract, distributable Agent Skill (`SKILL.md`), strict JSON Schema, and Studio prompt exporter.

## 1. Machine-Readable Resources

| Resource | Repo / npm Path | Hosted URL (CORS `*`) |
| --- | --- | --- |
| **Universal Agent Contract** | [`AGENTS.md`](../AGENTS.md) (`particlepro/agents`) | https://particlepro.vercel.app/AGENTS.md |
| **Agent Skill Playbook** | [`skills/particlepro/SKILL.md`](../skills/particlepro/SKILL.md) (`particlepro/skill`) | https://particlepro.vercel.app/SKILL.md |
| **Integration Recipes** | [`skills/particlepro/references/integration-recipes.md`](../skills/particlepro/references/integration-recipes.md) | Included in `node_modules/particlepro/skills/particlepro/references/` |
| **Strict JSON Schema** | [`packages/particlepro/schema/preset.schema.json`](../packages/particlepro/schema/preset.schema.json) (`particlepro/schema`) | https://particlepro.vercel.app/preset.schema.json |
| **LLM Context Index** | `apps/web/public/llms.txt` & `llms-full.txt` | https://particlepro.vercel.app/llms.txt · `/llms-full.txt` |

---

## 2. Universal 1-Line Skill Install (Recommended)

Works across **Google Antigravity, Claude Code, Cursor, OpenAI Codex, GitHub Copilot, Windsurf, OpenCode**, and other Agent Skills-compatible tools:

```bash
npx skills add jayasahan/particlepro
```

---

## 3. Per-Agent Setup Matrix (All Common Coding Agents)

| Coding Agent | Instruction / Rules File | Skill Path | Setup Command |
| --- | --- | --- | --- |
| **Google Antigravity** | `AGENTS.md` / `.gemini/GEMINI.md` | `.agents/skills/particlepro/SKILL.md` | `npx skills add jayasahan/particlepro` |
| **Claude Code** | `CLAUDE.md` | `.claude/skills/particlepro/SKILL.md` | `npx skills add jayasahan/particlepro -a claude-code` |
| **Cursor** | `.cursor/rules/particlepro.mdc`, `AGENTS.md` | `.cursor/skills/particlepro/SKILL.md` | `npx skills add jayasahan/particlepro -a cursor` |
| **OpenAI Codex** | `AGENTS.md` | `.agents/skills/particlepro/SKILL.md` | `npx skills add jayasahan/particlepro -a codex` |
| **GitHub Copilot** | `.github/copilot-instructions.md`, `AGENTS.md` | `.github/skills/particlepro/SKILL.md` | `npx skills add jayasahan/particlepro -a github-copilot` |
| **Windsurf** | `.windsurf/rules/particlepro.md`, `AGENTS.md` | `.windsurf/skills/particlepro/SKILL.md` | `npx skills add jayasahan/particlepro -a windsurf` |
| **Cline** | `.clinerules/particlepro.md` | `.agents/skills/particlepro/SKILL.md` | `mkdir -p .clinerules && cp node_modules/particlepro/skills/particlepro/SKILL.md .clinerules/particlepro.md` |
| **Roo Code** | `.roo/rules/particlepro.md` | `.roo/skills/particlepro/SKILL.md` | `mkdir -p .roo/rules && cp node_modules/particlepro/skills/particlepro/SKILL.md .roo/rules/particlepro.md` |
| **OpenCode** | `AGENTS.md`, `CLAUDE.md` | `.opencode/skills/particlepro/SKILL.md` | `npx skills add jayasahan/particlepro -a opencode` |
| **Zed** | `AGENTS.md` / `.rules` | `.agents/skills/particlepro/SKILL.md` | `curl -fsSL https://particlepro.vercel.app/AGENTS.md >> AGENTS.md` |
| **Aider** | `CONVENTIONS.md` / `AGENTS.md` | — | `aider --read node_modules/particlepro/skills/particlepro/SKILL.md` |

---

## 4. Drop-In Rules Snippet (For `AGENTS.md` / `CLAUDE.md` / `.cursor/rules` / Copilot)

Paste this compact rule block into your project's agent instructions so your agent always follows the ParticlePro checklist:

```markdown
## ParticlePro UI Particles
- Read `node_modules/particlepro/AGENTS.md` and `node_modules/particlepro/skills/particlepro/SKILL.md` before adding or editing particle effects.
- Always start from a curated preset (`particlepro/presets`, 400 presets) and register once via `Particles.registerPresets(presetOptionsMap)` in bundler builds.
- Match the host light/dark surface using `DesignStyle` (`style` in JS/Vue/Svelte, `designStyle` in React `<ParticlePro>`, `design-style` on `<particle-pro>`, `data-particles-style` in HTML).
- Never instantiate during SSR; use `'use client'` in Next.js App Router and call `handle.destroy()` on unmount.
- Keep `background: 'transparent'` over styled elements, `respectReducedMotion: true`, `autoPauseOffscreen: true`, and `adaptiveFps: true`.
```

---

## 5. Studio Workflow ("Copy for AI Agent")

1. Open [ParticlePro Studio](https://particlepro.vercel.app).
2. Search the **400 curated presets** across 13 categories and test them in Hero, Button Burst, Card, Typography, or Cursor sandboxes.
3. Tune colors, Design Language, speed, links, layer, trigger, or WebGL2 mode.
4. Click **Copy for AI Agent** (or open tab **04 / AGENT KIT**) and paste directly into your coding agent.

---

## 6. Copyable Prompts

### Integrate ParticlePro into Any Project
```text
Integrate particlepro into [TARGET FILE / COMPONENT].
Read node_modules/particlepro/AGENTS.md and node_modules/particlepro/skills/particlepro/SKILL.md first, and follow the 4-Phase Agent Checklist.
Use preset "[PRESET_ID]" on layer "[background|foreground|overlay|border]" with trigger "[always|hover|click|visible]".
Use the matching subpath export (particlepro/react, particlepro/vue, particlepro/svelte, particlepro/elements, or particlepro).
Keep respectReducedMotion: true, autoPauseOffscreen: true, and ensure SSR safety and clean unmount teardown.
Verify typecheck, build, and reduced-motion behavior before finishing.
```

### Add Click Burst to CTA Buttons
```text
Add a tactile ParticlePro click burst with overflow bleed to [BUTTON COMPONENT / SELECTOR] using particlepro.
Read node_modules/particlepro/AGENTS.md and node_modules/particlepro/skills/particlepro/SKILL.md first.
Use Particles.burst() (or useParticleBurst in React / particleBurst in Svelte / data-particles-trigger="click" data-particles-overflow="bleed" in HTML).
Ensure clicks remain unblocked (pointer-events: none on overlay) and prefers-reduced-motion is respected.
```
