const CSS_VAR_RE = /^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\s*\)$/;
/**
 * Resolves CSS custom properties like `var(--brand-primary)` or `var(--accent, #65ead0)`
 * against an element's computed styles, with safe SSR/Node fallbacks.
 */
export function resolveColor(value, element, depth = 0) {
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
        const target = element ??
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
            }
            catch {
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
export function resolvePalette(colors, element) {
    return colors.map((color) => resolveColor(color, element));
}
const RGB_RE = /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*[\d.%]+)?\s*\)$/i;
/**
 * Parses a hex (`#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`) or `rgb(...)` / `rgba(...)`
 * color string into an `[r, g, b]` tuple in `0..255`, or `null` if unparseable.
 */
export function parseColorRgb(color) {
    const s = color.trim();
    if (!s || s === 'transparent') {
        return null;
    }
    if (s[0] === '#') {
        const hex = s.slice(1);
        if (hex.length === 3 || hex.length === 4) {
            const r = parseInt(hex[0] + hex[0], 16);
            const g = parseInt(hex[1] + hex[1], 16);
            const b = parseInt(hex[2] + hex[2], 16);
            return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)
                ? null
                : [r, g, b];
        }
        if (hex.length === 6 || hex.length === 8) {
            const r = parseInt(hex.slice(0, 2), 16);
            const g = parseInt(hex.slice(2, 4), 16);
            const b = parseInt(hex.slice(4, 6), 16);
            return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)
                ? null
                : [r, g, b];
        }
        return null;
    }
    const m = RGB_RE.exec(s);
    if (m) {
        const r = Math.min(255, Math.max(0, Math.round(Number(m[1]))));
        const g = Math.min(255, Math.max(0, Math.round(Number(m[2]))));
        const b = Math.min(255, Math.max(0, Math.round(Number(m[3]))));
        return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)
            ? null
            : [r, g, b];
    }
    const lower = s.toLowerCase();
    if (lower === 'white')
        return [255, 255, 255];
    if (lower === 'black')
        return [0, 0, 0];
    return null;
}
