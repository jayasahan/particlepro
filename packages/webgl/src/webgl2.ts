import type {
  BlendMode,
  NormalizedParticleOptions,
  ParticleRenderer,
  ParticleShape,
  ProjectedParticle,
} from '@particlepro/core';

const NAMED_COLORS: Record<string, string> = {
  transparent: '#00000000',
  black: '#000000',
  white: '#ffffff',
  red: '#ff0000',
  green: '#008000',
  blue: '#0000ff',
  yellow: '#ffff00',
  cyan: '#00ffff',
  magenta: '#ff00ff',
  orange: '#ffa500',
  purple: '#800080',
  pink: '#ffc0cb',
  gold: '#ffd700',
  silver: '#c0c0c0',
  gray: '#808080',
  grey: '#808080',
};

function clamp01(n: number): number {
  return n < 0 ? 0 : n > 1 ? 1 : n;
}

function hueToRgb(p: number, q: number, t: number): number {
  let u = t;
  if (u < 0) u += 1;
  if (u > 1) u -= 1;
  if (u < 1 / 6) return p + (q - p) * 6 * u;
  if (u < 1 / 2) return q;
  if (u < 2 / 3) return p + (q - p) * (2 / 3 - u) * 6;
  return p;
}

function parseCssColorToRgba(input: string): [number, number, number, number] {
  const lower = input.trim().toLowerCase();
  if (!lower || lower === 'transparent' || lower === 'none') {
    return [0, 0, 0, 0];
  }
  const normalized = NAMED_COLORS[lower] ?? lower;

  if (normalized.startsWith('#')) {
    const hex = normalized.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      const r = parseInt(hex.charAt(0) + hex.charAt(0), 16);
      const g = parseInt(hex.charAt(1) + hex.charAt(1), 16);
      const b = parseInt(hex.charAt(2) + hex.charAt(2), 16);
      const a = hex.length === 4 ? parseInt(hex.charAt(3) + hex.charAt(3), 16) / 255 : 1;
      if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b) && Number.isFinite(a)) {
        return [r / 255, g / 255, b / 255, a];
      }
    } else if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
      if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b) && Number.isFinite(a)) {
        return [r / 255, g / 255, b / 255, a];
      }
    }
  }

  const rgbMatch = /^rgba?\(([^)]{1,120})\)$/.exec(normalized);
  if (rgbMatch && rgbMatch[1]) {
    const parts = rgbMatch[1].replace('/', ' ').split(/[\s,]+/).filter(Boolean);
    if (parts.length >= 3) {
      const ch = (token: string): number =>
        token.endsWith('%') ? clamp01(parseFloat(token) / 100) : clamp01(parseFloat(token) / 255);
      const r = ch(parts[0]!);
      const g = ch(parts[1]!);
      const b = ch(parts[2]!);
      const aToken = parts[3];
      const a = aToken
        ? aToken.endsWith('%') ? clamp01(parseFloat(aToken) / 100) : clamp01(parseFloat(aToken))
        : 1;
      if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b) && Number.isFinite(a)) {
        return [r, g, b, a];
      }
    }
  }

  const hslMatch = /^hsla?\(([^)]{1,120})\)$/.exec(normalized);
  if (hslMatch && hslMatch[1]) {
    const parts = hslMatch[1].replace('/', ' ').split(/[\s,]+/).filter(Boolean);
    if (parts.length >= 3) {
      const h = (((parseFloat(parts[0]!) % 360) + 360) % 360) / 360;
      const s = clamp01(parseFloat(parts[1]!) / 100);
      const l = clamp01(parseFloat(parts[2]!) / 100);
      const aToken = parts[3];
      const a = aToken
        ? aToken.endsWith('%') ? clamp01(parseFloat(aToken) / 100) : clamp01(parseFloat(aToken))
        : 1;
      if (Number.isFinite(h) && Number.isFinite(s) && Number.isFinite(l) && Number.isFinite(a)) {
        if (s === 0) return [l, l, l, a];
        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        const p = 2 * l - q;
        return [hueToRgb(p, q, h + 1 / 3), hueToRgb(p, q, h), hueToRgb(p, q, h - 1 / 3), a];
      }
    }
  }

  return [1, 1, 1, 1];
}

const SHAPE_IDS: Record<ParticleShape, number> = {
  circle: 0,
  glow: 1,
  ring: 2,
  star: 3,
  diamond: 4,
  square: 5,
  triangle: 6,
  hex: 7,
  streak: 8,
  confetti: 9,
  spark: 10,
  heart: 11,
  sword: 8,
  arrow: 8,
  hanzi: 5,
  symbol: 5,
  emoji: 0,
};

// 9 floats per instance: x, y, radius, rotation, r, g, b, a, shapeId
const FLOATS_PER_INSTANCE = 9;
const BYTES_PER_INSTANCE = FLOATS_PER_INSTANCE * 4;
const INITIAL_CAPACITY = 512;

const VERTEX_SHADER_SOURCE = `#version 300 es
precision highp float;

layout(location = 0) in vec2 a_quad;
layout(location = 1) in vec2 a_pos;
layout(location = 2) in float a_radius;
layout(location = 3) in float a_rotation;
layout(location = 4) in vec4 a_color;
layout(location = 5) in float a_shape;

uniform vec2 u_resolution;
uniform float u_glow;

out vec2 v_uv;
out vec4 v_color;
out float v_shape;
out float v_glow;

void main() {
  float expand = 1.0 + u_glow * 0.14;
  float shapeScale = (a_shape == 1.0) ? 2.4 : (a_shape == 8.0 ? 3.2 : (a_shape == 10.0 ? 1.7 : 1.35));
  float extent = a_radius * shapeScale * expand;

  float c = cos(a_rotation);
  float s = sin(a_rotation);
  vec2 rotated = vec2(
    a_quad.x * c - a_quad.y * s,
    a_quad.x * s + a_quad.y * c
  );

  vec2 pixelPos = a_pos + rotated * extent;
  vec2 clip = (pixelPos / max(u_resolution, vec2(1.0))) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);

  v_uv = a_quad * shapeScale * expand;
  v_color = a_color;
  v_shape = a_shape;
  v_glow = u_glow;
}
`;

const FRAGMENT_SHADER_SOURCE = `#version 300 es
precision highp float;

in vec2 v_uv;
in vec4 v_color;
in float v_shape;
in float v_glow;

out vec4 outColor;

float sdEquilateralTriangle(vec2 p, float r) {
  const float k = 1.7320508;
  p.x = abs(p.x) - r;
  p.y = p.y + r / k;
  if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) * 0.5;
  p.x -= clamp(p.x, -2.0 * r, 0.0);
  return -length(p) * sign(p.y);
}

float sdHexagon(vec2 p, float r) {
  const vec3 k = vec3(-0.8660254, 0.5, 0.5773503);
  p = abs(p);
  p -= 2.0 * min(dot(k.xy, p), 0.0) * k.xy;
  p -= vec2(clamp(p.x, -k.z * r, k.z * r), r);
  return length(p) * sign(p.y);
}

float sdStar5(vec2 p, float r) {
  float a = atan(p.y, p.x);
  float d = length(p);
  float wave = 0.52 + 0.48 * cos(5.0 * a + 1.5707963);
  return d - r * (0.48 + 0.52 * wave);
}

float sdSpark4(vec2 p, float r) {
  vec2 ap = abs(p);
  float crossD = min(max(ap.x * 3.2, ap.y), max(ap.y * 3.2, ap.x)) - r;
  float core = length(p) - r * 0.35;
  return min(crossD, core);
}

float sdHeart(vec2 p) {
  p.y = -p.y + 0.25;
  p *= 1.15;
  float a = dot(p, p) - 0.55;
  return a * a * a - p.x * p.x * p.y * p.y * p.y;
}

void main() {
  vec2 p = v_uv;
  int s = int(v_shape + 0.5);
  float alpha = 0.0;
  float aa = max(0.06, fwidth(length(p)) * 1.25);

  if (s == 1) {
    // Soft radial glow halo
    float d = length(p) / 2.2;
    alpha = exp(-d * d * 4.2) * smoothstep(1.0, 0.75, d);
  } else {
    float dist = 0.0;
    if (s == 0) {
      dist = length(p) - 1.0;
    } else if (s == 2) {
      dist = abs(length(p) - 0.86) - 0.16;
    } else if (s == 3) {
      dist = sdStar5(p, 1.15);
    } else if (s == 4) {
      dist = (abs(p.x) / 0.85 + abs(p.y) / 1.25) - 1.0;
    } else if (s == 5) {
      dist = max(abs(p.x), abs(p.y)) - 0.92;
    } else if (s == 6) {
      dist = sdEquilateralTriangle(vec2(p.x, -p.y), 0.95);
    } else if (s == 7) {
      dist = sdHexagon(p, 0.95);
    } else if (s == 8) {
      vec2 q = abs(p) - vec2(2.8, 0.28);
      dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
    } else if (s == 9) {
      vec2 q = abs(p) - vec2(1.05, 0.55);
      dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
    } else if (s == 10) {
      dist = sdSpark4(p, 1.4);
    } else {
      dist = sdHeart(p);
    }

    float coreAlpha = 1.0 - smoothstep(-aa, aa, dist);
    if (v_glow > 0.0) {
      float halo = exp(-max(dist, 0.0) * (3.2 / (1.0 + v_glow * 0.12))) * min(0.75, v_glow * 0.045);
      alpha = clamp(max(coreAlpha, halo), 0.0, 1.0);
    } else {
      alpha = coreAlpha;
    }
  }

  float finalAlpha = v_color.a * alpha;
  if (finalAlpha <= 0.004) {
    discard;
  }
  outColor = vec4(v_color.rgb, finalAlpha);
}
`;

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function applyBlendMode(gl: WebGL2RenderingContext, mode: BlendMode): void {
  switch (mode) {
    case 'lighter':
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      break;
    case 'screen':
      gl.blendFunc(gl.ONE_MINUS_DST_COLOR, gl.ONE);
      break;
    case 'multiply':
      gl.blendFunc(gl.DST_COLOR, gl.ONE_MINUS_SRC_ALPHA);
      break;
    default:
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      break;
  }
}

/**
 * Checks whether the current runtime environment supports WebGL2 rendering.
 */
export function isWebGL2Supported(): boolean {
  if (typeof WebGL2RenderingContext === 'undefined') {
    return false;
  }
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return false;
  }
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2');
    return gl !== null;
  } catch {
    return false;
  }
}

/**
 * Creates a zero-dependency WebGL2 instanced GPU renderer for ParticlePro.
 * Returns `null` cleanly if WebGL2 is unavailable so the engine falls back to Canvas 2D.
 */
export function createWebGL2Renderer(
  canvas: HTMLCanvasElement
): ParticleRenderer | null {
  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false,
    });
  } catch {
    return null;
  }

  if (!gl) {
    return null;
  }

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SOURCE);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SOURCE);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }

  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }

  const vao = gl.createVertexArray();
  const quadBuffer = gl.createBuffer();
  const instanceBuffer = gl.createBuffer();

  if (!vao || !quadBuffer || !instanceBuffer) {
    if (vao) gl.deleteVertexArray(vao);
    if (quadBuffer) gl.deleteBuffer(quadBuffer);
    if (instanceBuffer) gl.deleteBuffer(instanceBuffer);
    gl.deleteProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }

  const uResolution = gl.getUniformLocation(program, 'u_resolution');
  const uGlow = gl.getUniformLocation(program, 'u_glow');

  gl.bindVertexArray(vao);

  // Unit quad (TRIANGLE_STRIP)
  const quadVerts = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, quadVerts, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  // Dynamic per-instance interleaved buffer
  let capacity = INITIAL_CAPACITY;
  let instanceData = new Float32Array(capacity * FLOATS_PER_INSTANCE);

  gl.bindBuffer(gl.ARRAY_BUFFER, instanceBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, instanceData.byteLength, gl.DYNAMIC_DRAW);

  // location 1: a_pos (vec2)
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, BYTES_PER_INSTANCE, 0);
  gl.vertexAttribDivisor(1, 1);

  // location 2: a_radius (float)
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 1, gl.FLOAT, false, BYTES_PER_INSTANCE, 8);
  gl.vertexAttribDivisor(2, 1);

  // location 3: a_rotation (float)
  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 1, gl.FLOAT, false, BYTES_PER_INSTANCE, 12);
  gl.vertexAttribDivisor(3, 1);

  // location 4: a_color (vec4)
  gl.enableVertexAttribArray(4);
  gl.vertexAttribPointer(4, 4, gl.FLOAT, false, BYTES_PER_INSTANCE, 16);
  gl.vertexAttribDivisor(4, 1);

  // location 5: a_shape (float)
  gl.enableVertexAttribArray(5);
  gl.vertexAttribPointer(5, 1, gl.FLOAT, false, BYTES_PER_INSTANCE, 32);
  gl.vertexAttribDivisor(5, 1);

  gl.bindVertexArray(null);
  gl.enable(gl.BLEND);

  const colorCache = new Map<string, [number, number, number, number]>();
  const ctx = gl;

  function getCachedRgba(color: string): [number, number, number, number] {
    let cached = colorCache.get(color);
    if (!cached) {
      if (colorCache.size > 256) {
        colorCache.clear();
      }
      cached = parseCssColorToRgba(color);
      colorCache.set(color, cached);
    }
    return cached;
  }

  let destroyed = false;

  return {
    kind: 'webgl',

    resize(width: number, height: number, pixelRatio: number): void {
      if (destroyed) return;
      const bw = Math.min(8192, Math.max(1, Math.round(width * pixelRatio)));
      const bh = Math.min(8192, Math.max(1, Math.round(height * pixelRatio)));
      canvas.width = bw;
      canvas.height = bh;
      ctx.viewport(0, 0, bw, bh);
    },

    clear(): void {
      if (destroyed) return;
      ctx.clearColor(0, 0, 0, 0);
      ctx.clear(ctx.COLOR_BUFFER_BIT);
    },

    render(
      particles: readonly ProjectedParticle[],
      options: NormalizedParticleOptions,
      width: number,
      height: number,
      _pointer: readonly [number, number] | null,
      _resolvedColors: readonly string[],
      resolvedBackground: string
    ): void {
      if (destroyed) return;

      const isTransparent =
        !resolvedBackground || resolvedBackground === 'transparent';
      if (isTransparent) {
        ctx.clearColor(0, 0, 0, 0);
      } else {
        const [br, bg, bb, ba] = getCachedRgba(resolvedBackground);
        ctx.clearColor(br, bg, bb, ba);
      }
      ctx.clear(ctx.COLOR_BUFFER_BIT);

      const count = particles.length;
      if (count === 0) return;

      if (count > capacity) {
        while (capacity < count) {
          capacity *= 2;
        }
        instanceData = new Float32Array(capacity * FLOATS_PER_INSTANCE);
        ctx.bindBuffer(ctx.ARRAY_BUFFER, instanceBuffer);
        ctx.bufferData(ctx.ARRAY_BUFFER, instanceData.byteLength, ctx.DYNAMIC_DRAW);
      }

      const shapeId = SHAPE_IDS[options.shape] ?? 0;
      let offset = 0;

      for (let i = 0; i < count; i++) {
        const p = particles[i]!;
        const rgba = getCachedRgba(p.color);
        instanceData[offset] = p.x;
        instanceData[offset + 1] = p.y;
        instanceData[offset + 2] = p.radius;
        instanceData[offset + 3] = p.rotation;
        instanceData[offset + 4] = rgba[0];
        instanceData[offset + 5] = rgba[1];
        instanceData[offset + 6] = rgba[2];
        instanceData[offset + 7] = rgba[3] * p.alpha;
        instanceData[offset + 8] = shapeId;
        offset += FLOATS_PER_INSTANCE;
      }

      ctx.useProgram(program);
      if (uResolution) ctx.uniform2f(uResolution, width, height);
      if (uGlow) ctx.uniform1f(uGlow, options.glow);

      applyBlendMode(ctx, options.blendMode);

      ctx.bindVertexArray(vao);
      ctx.bindBuffer(ctx.ARRAY_BUFFER, instanceBuffer);
      ctx.bufferSubData(
        ctx.ARRAY_BUFFER,
        0,
        instanceData.subarray(0, count * FLOATS_PER_INSTANCE)
      );
      ctx.drawArraysInstanced(ctx.TRIANGLE_STRIP, 0, 4, count);
      ctx.bindVertexArray(null);
    },

    destroy(): void {
      if (destroyed) return;
      destroyed = true;
      colorCache.clear();
      ctx.clearColor(0, 0, 0, 0);
      ctx.clear(ctx.COLOR_BUFFER_BIT);
      ctx.deleteVertexArray(vao);
      ctx.deleteBuffer(quadBuffer);
      ctx.deleteBuffer(instanceBuffer);
      ctx.deleteProgram(program);
      ctx.deleteShader(vs);
      ctx.deleteShader(fs);
    },
  };
}
