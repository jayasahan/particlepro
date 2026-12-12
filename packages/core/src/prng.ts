export type Rng = () => number;

/**
 * Creates a pseudo-random number generator returning floats in [0, 1).
 * Uses Mulberry32 when an integer seed is provided for 100% deterministic output,
 * or falls back to Math.random when seed is null/undefined.
 */
export function createRng(seed?: number | null): Rng {
  if (seed === null || seed === undefined) {
    return () => Math.random();
  }
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
