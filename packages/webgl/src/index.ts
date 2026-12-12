import { registerRenderer, type RendererFactory } from '@particlepro/core';
import { createWebGL2Renderer, isWebGL2Supported } from './webgl2';

export { createWebGL2Renderer, isWebGL2Supported };

/**
 * Registers the WebGL2 instanced GPU renderer plugin with ParticlePro.
 * Pass a custom Particles class or omit to register globally with `@particlepro/core`.
 */
export function registerWebGLRenderer(ParticlesClass?: {
  registerRenderer(name: string, factory: RendererFactory): void;
}): void {
  if (ParticlesClass && typeof ParticlesClass.registerRenderer === 'function') {
    ParticlesClass.registerRenderer('webgl', createWebGL2Renderer);
    return;
  }
  registerRenderer('webgl', createWebGL2Renderer);
}
