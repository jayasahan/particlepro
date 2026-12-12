const CSS_VAR_RE = /^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\s*\)$/;

/**
 * Resolves CSS custom properties like `var(--brand-primary)` or `var(--accent, #65ead0)`
 * against an element's computed styles, with safe SSR/Node fallbacks.
 */
export function resolveColor(
  value: string,
  element?: Element | null,
  depth = 0
): string {
  const trimmed = value.trim();
  if (!trimmed || depth > 4 || !trimmed.startsWith('var(')) {
    return trimmed;
  }

  const match = CSS_VAR_RE.exec(trimmed);
  if (!match) {
    return trimmed;
  }

  const varName = match[1];
  const fallback = match[2]?.trim();

  if (varName && typeof globalThis.getComputedStyle === 'function') {
    const target =
      element ??
      (typeof document !== 'undefined' ? document.documentElement : null);
    if (target) {
      try {
        const computed = globalThis.getComputedStyle(target);
        const resolved = computed?.getPropertyValue(varName)?.trim();
        if (resolved) {
          return resolved.startsWith('var(')
            ? resolveColor(resolved, element, depth + 1)
            : resolved;
        }
      } catch {
        // Ignore mock/detached element style read errors
      }
    }
  }

  if (fallback) {
    return fallback.startsWith('var(')
      ? resolveColor(fallback, element, depth + 1)
      : fallback;
  }

  return '#ffffff';
}

/**
 * Resolves an entire palette of CSS colors or CSS custom properties.
 */
export function resolvePalette(
  colors: readonly string[],
  element?: Element | null
): string[] {
  return colors.map((color) => resolveColor(color, element));
}
