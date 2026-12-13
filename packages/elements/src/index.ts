import type {
  AttachLayer,
  AttachTrigger,
  BlendMode,
  DesignStyle,
  InteractionMode,
  ParticleOptions,
  ParticleShape,
  PatternName,
  RendererKind,
  TextMode,
} from '@particlepro/core';
import {
  ParticleProElement,
  PARTICLE_PRO_ATTRIBUTES,
  defineParticleElement,
} from './element';
import {
  initDeclarativeParticles,
  observeDeclarativeParticles,
  getAttachedParticles,
  destroyDeclarativeParticles,
} from './declarative';

// Auto-register <particle-pro> safely in browser environments only (SSR-safe)
if (typeof window !== 'undefined' && typeof customElements !== 'undefined') {
  defineParticleElement();
}

export {
  ParticleProElement,
  PARTICLE_PRO_ATTRIBUTES,
  defineParticleElement,
  initDeclarativeParticles,
  observeDeclarativeParticles,
  getAttachedParticles,
  destroyDeclarativeParticles,
};

export interface ParticleProJSXAttributes {
  preset?: string;
  pattern?: PatternName;
  'design-style'?: DesignStyle;
  shape?: ParticleShape;
  count?: number | string;
  speed?: number | string;
  size?: number | string;
  opacity?: number | string;
  colors?: string;
  background?: string;
  'blend-mode'?: BlendMode;
  glow?: number | string;
  trail?: number | string;
  links?: boolean | number | string;
  spread?: number | string;
  rotation?: number | string;
  perspective?: number | string;
  interaction?: number | string;
  'interaction-mode'?: InteractionMode;
  'interaction-strength'?: number | string;
  renderer?: RendererKind;
  text?: string;
  'text-font'?: string;
  'text-weight'?: number | string;
  'text-mode'?: TextMode;
  'text-spring'?: number | string;
  'text-interval'?: number | string;
  seed?: number | string;
  paused?: boolean | string;
  'respect-reduced-motion'?: boolean | string;
  layer?: AttachLayer;
  trigger?: AttachTrigger;
  options?: ParticleOptions;
  id?: string;
  class?: string;
  className?: string;
  style?: string | Record<string, string | number | undefined>;
  slot?: string;
  part?: string;
  role?: string;
  tabIndex?: number;
  children?: unknown;
  [attr: `data-${string}`]: string | number | boolean | undefined;
  [attr: `aria-${string}`]: string | number | boolean | undefined;
}

declare global {
  interface HTMLElementTagNameMap {
    'particle-pro': ParticleProElement;
  }

  namespace JSX {
    interface IntrinsicElements {
      'particle-pro': ParticleProJSXAttributes;
    }
  }
}
