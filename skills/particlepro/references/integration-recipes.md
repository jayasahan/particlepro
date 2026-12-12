# ParticlePro — Framework & Stack Integration Recipes

Copy-paste, production-safe recipes for integrating `particlepro` across every major frontend framework, server-rendered template engine, and plain HTML setup.

---

## 1. Vanilla JS / TypeScript (Bundler)

```ts
import { Particles } from 'particlepro';
import { presetOptionsMap } from 'particlepro/presets';

// Register curated presets once at app bootstrap
Particles.registerPresets(presetOptionsMap);

// 1) Attach to a hero section (background layer, auto-pauses offscreen)
const heroParticles = Particles.attach('#hero', {
  preset: 'saas-aurora-drift',
  layer: 'background',
  trigger: 'visible',
  background: 'transparent',
  colors: ['var(--brand-primary)', 'var(--brand-secondary)', '#ffffff'],
});

// 2) Attach hover sparkles that bleed outside a CTA button
const ctaEl = document.querySelector<HTMLButtonElement>('#cta-btn');
const ctaParticles = ctaEl
  ? Particles.attach(ctaEl, {
      pattern: 'sparkle-pop',
      shape: 'star',
      count: 28,
      layer: 'overlay',
      trigger: 'hover',
      overflow: 'bleed',
      bleedPadding: 36,
      background: 'transparent',
    })
  : null;

// 3) One-shot celebration burst on click (auto-cleans up)
ctaEl?.addEventListener('click', (e) => {
  Particles.burst(e.currentTarget as HTMLElement, {
    pattern: 'confetti',
    shape: 'confetti',
    count: 44,
    duration: 1100,
    colors: ['#6366f1', '#22d3ee', '#f59e0b', '#ec4899'],
  });
});

// 4) Always clean up on SPA teardown
export function cleanup() {
  heroParticles.destroy();
  ctaParticles?.destroy();
}
```

---

## 2. Plain HTML (Zero Build Step, 1-Line CDN)

Works directly in static sites, landing pages, and any CMS.

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>ParticlePro Plain HTML</title>
    <style>
      body { margin: 0; font-family: system-ui, sans-serif; background: #090e20; color: #fff; }
      .hero { position: relative; min-height: 70vh; display: grid; place-items: center; padding: 3rem; }
      .cta { padding: 0.9rem 1.8rem; border-radius: 999px; border: 0; background: #6366f1; color: #fff; font-weight: 600; cursor: pointer; }
    </style>
  </head>
  <body>
    <!-- Declarative data-particles on any existing element -->
    <section
      class="hero"
      data-particles="saas-aurora-drift"
      data-particles-layer="background"
      data-particles-trigger="visible"
      data-particles-background="transparent"
    >
      <div style="text-align:center;position:relative;z-index:1">
        <h1>Any element. Any layer. Any stack.</h1>
        <button id="celebrate" class="cta" type="button">Celebrate</button>
      </div>
    </section>

    <!-- Native <particle-pro> Web Component -->
    <particle-pro
      preset="crystal-fibonacci-sphere"
      layer="background"
      trigger="visible"
      background="transparent"
      style="display:block;min-height:320px;position:relative"
    >
      <div style="padding:2rem;position:relative;z-index:1">
        <h2>Interactive 3D Card</h2>
        <p>Works without React, Vue, or a bundler.</p>
      </div>
    </particle-pro>

    <!-- Pin exact or major version in production -->
    <script src="https://cdn.jsdelivr.net/npm/particlepro@1/dist/browser.global.js"></script>
    <script>
      document.getElementById('celebrate').addEventListener('click', (event) => {
        ParticlePro.Particles.burst(event.currentTarget, {
          pattern: 'confetti',
          shape: 'confetti',
          count: 40,
          duration: 1100,
        });
      });
    </script>
  </body>
</html>
```

### Declarative `data-particles-*` Attribute Cheat Sheet
- `data-particles="<preset-id>"` or JSON string `data-particles='{"pattern":"snow","count":80}'`
- `data-particles-preset`, `data-particles-pattern`, `data-particles-shape`
- `data-particles-layer`: `background` | `foreground` | `overlay` | `border`
- `data-particles-trigger`: `always` | `hover` | `click` | `focus` | `visible` | `scroll`
- `data-particles-overflow`: `clip` | `bleed`
- `data-particles-bleed-padding`, `data-particles-z-index`, `data-particles-burst-duration`
- `data-particles-count`, `data-particles-speed`, `data-particles-size`, `data-particles-opacity`
- `data-particles-colors`: comma-separated colors (`#38bdf8, var(--accent), rgba(255,255,255,0.8)`) or JSON array
- `data-particles-background`, `data-particles-blend-mode`, `data-particles-glow`, `data-particles-trail`, `data-particles-links`
- `data-particles-interaction`, `data-particles-interaction-mode`, `data-particles-interaction-strength`
- `data-particles-renderer`: `canvas2d` | `webgl` | `auto`
- `data-particles-seed`, `data-particles-respect-reduced-motion`

---

## 3. React & Next.js App Router (SSR + StrictMode Safe)

Always add `'use client'` in Next.js App Router files that render particles.

### Option A: Using `particlepro/react`
```tsx
'use client';

import { ParticlePro, useParticleBurst } from 'particlepro/react';

export function HeroSection() {
  const burst = useParticleBurst();

  return (
    <ParticlePro
      as="section"
      preset="saas-aurora-drift"
      layer="background"
      trigger="visible"
      background="transparent"
      className="relative min-h-[70vh] flex items-center justify-center"
    >
      <div className="relative z-10 text-center">
        <h1 className="text-4xl font-bold">Welcome</h1>
        <button
          type="button"
          onClick={(e) =>
            burst(e.currentTarget, {
              pattern: 'confetti',
              shape: 'confetti',
              count: 42,
              duration: 1000,
            })
          }
        >
          Launch
        </button>
      </div>
    </ParticlePro>
  );
}
```

### Option B: Direct `Particles.attach()` Hook (Zero Wrapper Overhead)
```tsx
'use client';

import { useEffect, useRef } from 'react';
import { Particles, type AttachOptions } from 'particlepro';
import { presetOptionsMap } from 'particlepro/presets';

let presetsRegistered = false;

export function HeroWithParticles({ options }: { options?: AttachOptions }) {
  const hostRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    if (!presetsRegistered) {
      Particles.registerPresets(presetOptionsMap);
      presetsRegistered = true;
    }

    const handle = Particles.attach(el, {
      preset: 'saas-aurora-drift',
      layer: 'background',
      trigger: 'visible',
      background: 'transparent',
      ...options,
    });

    // StrictMode-safe cleanup: cancels RAF, observers, and removes managed canvas
    return () => {
      handle.destroy();
    };
  }, [options]);

  return (
    <section ref={hostRef} className="relative min-h-[60vh]">
      <div className="relative z-10 p-12">Hero Content</div>
    </section>
  );
}
```

---

## 4. Vue 3 & Nuxt 3

### Option A: Using `particlepro/vue`
```vue
<script setup lang="ts">
import { ParticlePro } from 'particlepro/vue';
import { Particles } from 'particlepro';

function celebrate(event: MouseEvent) {
  Particles.burst(event.currentTarget as HTMLElement, {
    pattern: 'sparkle-pop',
    shape: 'star',
    count: 32,
  });
}
</script>

<template>
  <ParticlePro
    preset="velvet-dust-motes"
    layer="background"
    trigger="visible"
    background="transparent"
    class="relative min-h-[400px]"
  >
    <div class="relative z-10 p-8">
      <h2>Vue 3 + ParticlePro</h2>
      <button type="button" @click="celebrate">Sparkle</button>
    </div>
  </ParticlePro>
</template>
```

### Option B: Direct Composable Lifecycle (Nuxt SSR Safe)
```vue
<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue';
import { Particles } from 'particlepro';
import { presetOptionsMap } from 'particlepro/presets';

const cardRef = ref<HTMLElement | null>(null);
let handle: ReturnType<typeof Particles.attach> | null = null;

onMounted(() => {
  if (!cardRef.value) return;
  Particles.registerPresets(presetOptionsMap);
  handle = Particles.attach(cardRef.value, {
    preset: 'glassmorphic-halo',
    layer: 'background',
    trigger: 'hover',
    background: 'transparent',
  });
});

onBeforeUnmount(() => {
  handle?.destroy();
  handle = null;
});
</script>

<template>
  <article ref="cardRef" class="card">Hover me</article>
</template>
```

---

## 5. Svelte 4 / 5 & SvelteKit

Svelte actions only execute in the browser, making them naturally SSR-safe in SvelteKit.

```svelte
<script lang="ts">
  import { particles } from 'particlepro/svelte';
  import { Particles } from 'particlepro';

  let speed = $state(0.6);

  function onCelebrate(event: MouseEvent) {
    Particles.burst(event.currentTarget as HTMLElement, {
      pattern: 'confetti',
      shape: 'confetti',
      count: 40,
    });
  }
</script>

<section
  class="hero"
  use:particles={{
    preset: 'spiral-galaxy-core',
    layer: 'background',
    trigger: 'visible',
    speed,
    background: 'transparent',
  }}
>
  <button type="button" onclick={onCelebrate}>Celebrate</button>
</section>
```

---

## 6. Astro

Use a client `<script>` block or `<particle-pro>` custom element — Astro bundles ES modules automatically for the browser:

```astro
---
// Frontmatter runs on the server — do not instantiate Particles here
---

<section id="astro-hero" class="relative min-h-[70vh]">
  <div class="relative z-10 p-12">
    <h1>Astro + ParticlePro</h1>
  </div>
</section>

<script>
  import { Particles } from 'particlepro';
  import { presetOptionsMap } from 'particlepro/presets';

  Particles.registerPresets(presetOptionsMap);

  const hero = document.getElementById('astro-hero');
  if (hero) {
    const handle = Particles.attach(hero, {
      preset: 'deep-space-warp',
      layer: 'background',
      trigger: 'visible',
      background: 'transparent',
    });

    document.addEventListener('astro:before-swap', () => handle.destroy(), { once: true });
  }
</script>
```

---

## 7. Server-Rendered Backends (Django, Laravel, Rails, WordPress)

Server frameworks simply emit HTML with `data-particles` and load `browser.global.js` once in the base layout.

### Django (`base.html` / Jinja2)
```html
<section
  class="hero"
  data-particles="gentle-snowfall"
  data-particles-layer="foreground"
  data-particles-trigger="visible"
  data-particles-opacity="0.5"
>
  <h1>{{ page_title }}</h1>
</section>

<script src="https://cdn.jsdelivr.net/npm/particlepro@1/dist/browser.global.js" defer></script>
```

### Laravel Blade (`layouts/app.blade.php`)
```blade
<div
  class="pricing-card"
  data-particles="glassmorphic-halo"
  data-particles-layer="background"
  data-particles-trigger="hover"
>
  {{ $slot }}
</div>

@push('scripts')
  <script src="https://cdn.jsdelivr.net/npm/particlepro@1/dist/browser.global.js" defer></script>
@endpush
```

### Ruby on Rails (Turbo-safe)
Include `browser.global.js` in `application.html.erb`, or import `particlepro/elements` in your JS entrypoint and call `initDeclarativeParticles()` on `turbo:load` (or call `observeDeclarativeParticles()` once to auto-handle Turbo Drive swaps).

### WordPress
Enqueue the script in `functions.php` and add `data-particles="velvet-dust-motes"` (or a Custom HTML `<particle-pro>` block) to any section:

```php
function enqueue_particlepro_script() {
  wp_enqueue_script(
    'particlepro',
    'https://cdn.jsdelivr.net/npm/particlepro@1/dist/browser.global.js',
    array(),
    '1.0.0',
    array( 'in_footer' => true, 'strategy' => 'defer' )
  );
}
add_action( 'wp_enqueue_scripts', 'enqueue_particlepro_script' );
```

---

## 8. WebGL2 High-Count Mode (1,000–50,000 Particles)

```ts
import { Particles } from 'particlepro';
import { registerWebGLRenderer, isWebGL2Supported } from 'particlepro/webgl';

registerWebGLRenderer(Particles);

const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

const handle = Particles.attach('#gpu-hero', {
  pattern: 'galaxy',
  shape: 'glow',
  count: isMobile ? 1200 : isWebGL2Supported() ? 8000 : 400,
  renderer: 'auto', // WebGL2 when available, automatic Canvas 2D fallback
  layer: 'background',
  trigger: 'visible',
  adaptiveFps: true,
  autoPauseOffscreen: true,
});
```

---

## 9. Consuming a ParticlePro Studio "Copy for AI Agent" Payload

When a user pastes a Studio payload:

```json
{
  "library": "particlepro",
  "preset": "neon-cyber-rain",
  "layer": "background",
  "trigger": "visible",
  "overflow": "clip",
  "options": {
    "pattern": "rain",
    "shape": "streak",
    "count": 160,
    "speed": 2.8,
    "colors": ["#22d3ee", "#f472b6", "#a78bfa"],
    "background": "transparent"
  }
}
```

Translate it directly into `Particles.attach(targetElement, attachOptions)`:

```ts
import { Particles, type AttachOptions } from 'particlepro';
import { presetOptionsMap } from 'particlepro/presets';

Particles.registerPresets(presetOptionsMap);

const attachOptions: AttachOptions = {
  preset: 'neon-cyber-rain',
  layer: 'background',
  trigger: 'visible',
  overflow: 'clip',
  pattern: 'rain',
  shape: 'streak',
  count: 160,
  speed: 2.8,
  colors: ['#22d3ee', '#f472b6', '#a78bfa'],
  background: 'transparent',
};

const handle = Particles.attach('#target-section', attachOptions);
```

Always confirm:
1. `respectReducedMotion` remains `true`.
2. `background` is `'transparent'` when the host already has CSS backgrounds/gradients.
3. `handle.destroy()` is wired into the framework's teardown lifecycle.
4. Links, buttons, and scrolling remain 100% unobstructed.
