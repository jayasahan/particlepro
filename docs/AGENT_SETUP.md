# AI Agent Setup & Copyable Prompts for ParticlePro

ParticlePro is built **AI-agent-first**. Coding agents (Antigravity, Claude Code, Cursor, Codex, GitHub Copilot) can integrate it reliably on the first try using our distributable Agent Skill, JSON Schema, and Studio prompt exporter.

## 1. Machine-Readable Resources

- **Agent Skill**: [skills/particlepro/SKILL.md](../skills/particlepro/SKILL.md) (also shipped inside npm as `particlepro/skill` and hosted at `/SKILL.md`)
- **Integration Recipes**: [skills/particlepro/references/integration-recipes.md](../skills/particlepro/references/integration-recipes.md)
- **Strict JSON Schema**: [packages/particlepro/schema/preset.schema.json](../packages/particlepro/schema/preset.schema.json) (`particlepro/schema`)
- **LLM Context Files** (hosted on ParticlePro Studio): `/llms.txt` and `/llms-full.txt`

## 2. Studio Workflow ("Copy for AI Agent")

1. Open ParticlePro Studio.
2. Search the 400 curated presets across 13 categories and test them in Hero, Button Burst, Card, Typography, or Cursor sandboxes.
3. Tweak colors, speed, links, layer, trigger, or WebGL2 mode.
4. Click **Copy for AI Agent** in the export drawer and paste directly into your coding agent.

## 3. Copyable Prompt — Integrate ParticlePro into Any Project

```text
Integrate particlepro@1.5.0 into [TARGET FILE / COMPONENT].
Read node_modules/particlepro/skills/particlepro/SKILL.md first.
Use preset "[PRESET_ID]" on layer "[background|foreground|overlay|border]" with trigger "[always|hover|click|visible]".
Use the matching subpath export (particlepro/react, particlepro/vue, particlepro/svelte, particlepro/elements, or particlepro).
Keep respectReducedMotion: true, autoPauseOffscreen: true, and ensure SSR safety and clean unmount teardown.
Verify build/typecheck and inspect in a browser if available.
```

## 4. Copyable Prompt — Add Click Burst to CTA Buttons

```text
Add a tactile ParticlePro click burst with overflow bleed to [BUTTON COMPONENT / SELECTOR] using particlepro@1.5.0.
Read node_modules/particlepro/skills/particlepro/SKILL.md first.
Use Particles.burst() (or useParticleBurst in React / particleBurst in Svelte / data-particles-trigger="click" data-particles-overflow="bleed" in HTML).
Ensure clicks remain unblocked (pointer-events: none on overlay) and prefers-reduced-motion is respected.
```
