# ParticlePro Integration Guide

ParticlePro (`particlepro`) is a zero-dependency universal UI particle engine that works across plain HTML, server-rendered templates (Django, Laravel, Rails, Go, ASP.NET, WordPress, Webflow), Web Components, React, Vue 3, and Svelte.

## 1. Choose an Installation Route

| Stack / Use Case | Installation | Runtime Footprint (gzip) |
| :--- | :--- | ---: |
| **Modern JS / TS Bundler** | `npm install particlepro` | Core: `46.81 KB` |
| **React 18 / 19 (Next.js, Vite, Remix)** | `import { ParticlePro, useParticleBurst } from 'particlepro/react'` | `+2.73 KB` |
| **Vue 3 / Nuxt** | `import { ParticlePro, useParticles } from 'particlepro/vue'` | `+1.50 KB` |
| **Svelte 4 / 5 / SvelteKit** | `import { particles, particleBurst } from 'particlepro/svelte'` | `+0.69 KB` |
| **WebGL2 GPU Renderer (5k–50k particles)** | `import { registerWebGLRenderer } from 'particlepro/webgl'` | `+3.63 KB` |
| **400 Curated Presets** | `import { presetOptionsMap, getPreset } from 'particlepro/presets'` | `+52.19 KB` (tree-shakeable) |
| **Zero-JS HTML / CDN / Django / Laravel / Rails / WordPress** | `<script src="https://cdn.jsdelivr.net/npm/particlepro@1.5.0/dist/browser.global.js"></script>` | `107.68 KB` all-in-one |

## 2. Plain HTML & Server-Rendered Templates (Zero JS Required)

Load the pinned CDN script once, then decorate any element with `data-particles` or `<particle-pro>`:

```html
<!-- 1-line button click burst with overflow bleed -->
<button
  data-particles="cta-ember-burst"
  data-particles-trigger="click"
  data-particles-overflow="bleed"
>
  Launch Rocket
</button>

<!-- Standards-based Web Component hero section -->
<particle-pro preset="saas-aurora-drift" layer="background" style="min-height: 420px;">
  <h1>Hello ParticlePro</h1>
</particle-pro>

<script src="https://cdn.jsdelivr.net/npm/particlepro@1.5.0/dist/browser.global.js"></script>
```

Because `browser.global.js` auto-registers all 400 presets, `<particle-pro>`, WebGL2 support, and `data-particles` scanning on `DOMContentLoaded`, it works out of the box in **Django/Jinja**, **Laravel/Blade**, **Rails/ERB**, **Go/Templ**, **ASP.NET/Blazor**, **WordPress**, **Shopify**, and **Webflow**.

For dynamic partial swaps (HTMX, Turbo, Livewire), call `ParticlePro.observeDeclarativeParticles()`.

## 3. Vanilla JavaScript / TypeScript (`Particles.attach` & `Particles.burst`)

```ts
import { Particles } from 'particlepro';
import { presetOptionsMap } from 'particlepro/presets';

Particles.registerPresets(presetOptionsMap);

// Attach to any DOM element on any layer
const hero = Particles.attach('#hero', {
  preset: 'saas-aurora-drift',
  layer: 'background',
  trigger: 'always',
});

// One-shot celebratory burst anchored to any button or { x, y }
document.querySelector('#checkout')?.addEventListener('click', (e) => {
  Particles.burst(e.currentTarget as HTMLElement, {
    preset: 'confetti-celebration',
    count: 56,
  });
});

// Always destroy on SPA route teardown
hero.destroy();
```

## 4. High-Density GPU Mode (WebGL2)

```ts
import { Particles } from 'particlepro';
import { registerWebGLRenderer } from 'particlepro/webgl';

registerWebGLRenderer(Particles);

const scene = Particles.attach('#cosmic', {
  pattern: 'galaxy',
  count: 8000,
  renderer: 'webgl', // falls back automatically to Canvas 2D if WebGL2 is unavailable
});
```

## 5. Framework Examples (SSR & StrictMode Safe)

### React / Next.js App Router
```tsx
'use client';
import { Particles, useParticleBurst } from 'particlepro/react';

export function Hero() {
  const burst = useParticleBurst({ preset: 'cta-ember-burst', count: 48 });
  return (
    <Particles preset="saas-aurora-drift" layer="background" className="min-h-[420px]">
      <h1>ParticlePro</h1>
      <button onClick={burst}>Celebrate</button>
    </Particles>
  );
}
```

### Vue 3
```ts
import { ParticlePro } from 'particlepro/vue';
// <ParticlePro preset="saas-aurora-drift" layer="background"><h1>Hello</h1></ParticlePro>
```

### Svelte 4 / 5
```svelte
<script>
  import { particles } from 'particlepro/svelte';
</script>
<button use:particles={{ preset: 'cta-ember-burst', trigger: 'click', overflow: 'bleed' }}>
  Click me
</button>
```

## 6. Accessibility & Performance Checklist

- Keep `respectReducedMotion: true` (default) so users with OS reduced motion get a calm static preview and zero pointer motion.
- Keep `autoPauseOffscreen: true` (default) so scrolled-away particle sections consume 0% CPU.
- Use `colors: ['var(--brand-primary)', 'var(--accent)']` to stay synced with CSS light/dark themes.
- On mobile, stay under 300–500 Canvas 2D particles or opt into `renderer: 'webgl'` (`particlepro/webgl`).
- Always call `.destroy()` when tearing down custom manual instances.
