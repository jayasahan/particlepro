import * as core from '@particlepro/core';
import * as presets from '@particlepro/presets';
import * as webgl from '@particlepro/webgl';
import * as elements from '@particlepro/elements';

// Auto-register presets and WebGL2 renderer for zero-config CDN / HTML usage
core.Particles.registerPresets(presets.presetOptionsMap);
webgl.registerWebGLRenderer(core.Particles);

if (typeof document !== 'undefined') {
  const boot = () => {
    elements.defineParticleElement();
    elements.initDeclarativeParticles();
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
}

export {
  core,
  presets,
  webgl,
  elements,
};

export * from '@particlepro/core';
export {
  allPresets,
  presetsById,
  presetOptionsMap,
  presetCategories,
  getPreset,
  searchPresets,
  getPresetsByCategory,
} from '@particlepro/presets';
export { createWebGL2Renderer, registerWebGLRenderer, isWebGL2Supported } from '@particlepro/webgl';
export {
  ParticleProElement,
  defineParticleElement,
  initDeclarativeParticles,
  observeDeclarativeParticles,
} from '@particlepro/elements';
