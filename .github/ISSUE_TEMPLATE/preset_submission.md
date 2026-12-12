---
name: Preset submission
about: Propose a new curated preset for packages/presets
title: "[Preset]: "
labels: preset
---

## Preset metadata
- **Preset ID** (kebab-case, unique): e.g. `emerald-fireflies`
- **Display Name**: e.g. `Emerald Fireflies`
- **Category**: (`ambient` | `cosmic-3d` | `weather` | `ui-bursts` | `geometric-cyber` | `organic-fluid` | `festive` | `cursor-scroll`)
- **Short description** (1 sentence):
- **Tags** (comma-separated):
- **Recommended layer**: (`background` | `foreground` | `overlay` | `border`)
- **Recommended trigger**: (`always` | `hover` | `click` | `focus` | `visible` | `scroll`)
- **Mobile safe** (`true` / `false`):

## ParticleOptions JSON
Paste the options object (you can copy this directly from ParticlePro Studio):

```json
{
  "pattern": "fireflies",
  "shape": "glow",
  "count": 80,
  "speed": 0.8,
  "size": 3,
  "opacity": 0.85,
  "colors": ["#34d399", "#6ee7b7", "#a7f3d0"],
  "background": "transparent",
  "blendMode": "lighter",
  "glow": 10
}
```

## Visual preview & contrast check
Attach a screenshot or short clip showing the preset in action (on dark and/or light surfaces, and with `prefers-reduced-motion: reduce` enabled).

## Checklist
- [ ] Options validate against `preset.schema.json`
- [ ] Tested in a real browser (not just synthetic unit tests)
- [ ] Readable contrast with foreground UI text when used as a background
- [ ] Ready to contribute under the MIT License
