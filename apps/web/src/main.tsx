import React from 'react';
import { createRoot } from 'react-dom/client';
import { Particles } from 'particlepro';
import { presetOptionsMap } from 'particlepro/presets';
import { registerWebGLRenderer } from 'particlepro/webgl';
import { App } from './App';

// Register all 264 curated presets and the zero-dependency WebGL2 GPU renderer once at startup
Particles.registerPresets(presetOptionsMap);
registerWebGLRenderer(Particles);

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}
