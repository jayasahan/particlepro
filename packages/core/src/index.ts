export type {
  AttachLayer,
  AttachOptions,
  AttachTrigger,
  BlendMode,
  BurstOptions,
  DesignStyle,
  InteractionMode,
  LinksOptions,
  NormalizedParticleOptions,
  OverflowMode,
  ParticleMetrics,
  ParticleOptions,
  ParticleRenderer,
  ParticleSeedPoint,
  ParticleShape,
  PatternKernel,
  PatternName,
  PresetCategory,
  PresetDefinition,
  ProjectedParticle,
  RendererFactory,
  RendererKind,
} from './types';

export { createRng, type Rng } from './prng';
export { resolveColor, resolvePalette } from './colors';
export { Scheduler, scheduler, type ScheduledTask } from './scheduler';
export {
  registerPattern,
  getPattern,
  hasCustomPattern,
  isCustom3dPattern,
  position,
} from './patterns';
export {
  patterns,
  designStyles,
  shapes,
  interactions,
  blendModes,
  renderers,
  defaults,
  is3dPattern,
  registerPreset,
  registerPresets,
  getPreset,
  listRegisteredPresets,
  normalizeOptions,
} from './options';
export { Canvas2DRenderer, drawParticleShape } from './canvas2d';
export {
  Particles,
  attachParticles,
  registerRenderer,
  getRendererFactory,
} from './engine';
export {
  triggerBurst,
  type AttachedParticles,
  type BurstHandle,
} from './attach';
