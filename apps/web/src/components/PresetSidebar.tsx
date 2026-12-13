import React, { useMemo, useState } from 'react';
import type { PresetCategory, PresetDefinition } from 'particlepro';
import { allPresets, designLanguagesPresets, searchPresets } from 'particlepro/presets';

interface PresetSidebarProps {
  activePresetId: string | null;
  onSelectPreset: (preset: PresetDefinition) => void;
}

const CATEGORY_FILTERS: readonly { id: 'all' | PresetCategory; label: string }[] = [
  { id: 'all', label: `All (${allPresets.length})` },
  { id: 'design-languages', label: `Design Languages (${designLanguagesPresets.length})` },
  { id: 'shapes-3d', label: '3D & Shapes' },
  { id: 'typography-text', label: 'Typography & Text' },
  { id: 'donghua-xianxia', label: 'Donghua Xianxia' },
  { id: 'matrix-code', label: 'Matrix & Code' },
  { id: 'ambient', label: 'Ambient' },
  { id: 'cosmic-3d', label: 'Cosmic 3D' },
  { id: 'weather', label: 'Weather' },
  { id: 'ui-bursts', label: 'UI Bursts' },
  { id: 'geometric-cyber', label: 'Geometric & Cyber' },
  { id: 'organic-fluid', label: 'Organic & Fluid' },
  { id: 'festive', label: 'Festive' },
  { id: 'cursor-scroll', label: 'Cursor & Scroll' },
];

export const PresetSidebar: React.FC<PresetSidebarProps> = ({
  activePresetId,
  onSelectPreset,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | PresetCategory>('all');
  const [mobileSafeOnly, setMobileSafeOnly] = useState(false);

  const filtered = useMemo(() => {
    return searchPresets(query, {
      category: category === 'all' ? undefined : category,
      mobileSafe: mobileSafeOnly ? true : undefined,
    });
  }, [query, category, mobileSafeOnly]);

  return (
    <aside className="studio-sidebar" aria-label="Preset gallery">
      <div className="panel-header panel-header--gallery">
        <div className="panel-header-copy">
          <span className="panel-kicker mono">01 / ARCHIVE</span>
          <h2 className="panel-title">Preset Gallery</h2>
          <p className="panel-subtitle">
            <span className="mono">{filtered.length}</span> /{' '}
            <span className="mono">{allPresets.length}</span> curated presets
          </p>
        </div>
        <label className="toggle-pill" title="Filter presets tuned for 60fps on mobile devices">
          <input
            type="checkbox"
            checked={mobileSafeOnly}
            onChange={(e) => setMobileSafeOnly(e.target.checked)}
          />
          <span>Mobile-safe</span>
        </label>
      </div>

      <div className="search-box">
        <svg className="search-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.7" />
          <path
            d="M13.5 13.5L17.5 17.5"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search ${allPresets.length} presets, styles, patterns...`}
          aria-label="Search presets by name, ID, design language, description, or tag"
          className="search-input"
        />
        {query ? (
          <button
            type="button"
            className="search-clear"
            onClick={() => setQuery('')}
            aria-label="Clear search"
          >
            ×
          </button>
        ) : null}
      </div>

      <div className="category-pills" role="group" aria-label="Filter presets by category">
        {CATEGORY_FILTERS.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={active}
              className={`cat-pill${active ? ' is-active' : ''}${
                cat.id === 'design-languages' ||
                cat.id === 'shapes-3d' ||
                cat.id === 'typography-text'
                  ? ' cat-pill--featured'
                  : ''
              }`}
              onClick={() => setCategory(cat.id)}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      <div className="preset-list" role="listbox" aria-label="Curated presets">
        {filtered.length === 0 ? (
          <div className="preset-empty">
            <p>No presets match &ldquo;{query}&rdquo;.</p>
            <button
              type="button"
              className="btn-subtle"
              onClick={() => {
                setQuery('');
                setCategory('all');
                setMobileSafeOnly(false);
              }}
            >
              Reset filters
            </button>
          </div>
        ) : (
          filtered.map((preset) => {
            const isSelected = preset.id === activePresetId;
            const swatches = (preset.options.colors ?? ['#1a73e8', '#ff3b30']).slice(0, 4);
            const presetStyle = preset.options.style;
            const hasDesignStyle = Boolean(presetStyle && presetStyle !== 'default');
            return (
              <button
                key={preset.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`preset-card${isSelected ? ' is-selected' : ''}`}
                onClick={() => onSelectPreset(preset)}
              >
                <div className="preset-card-top">
                  <span className="preset-name">{preset.name}</span>
                  <span className="preset-swatches" aria-hidden="true">
                    {swatches.map((hex, i) => (
                      <span
                        key={`${preset.id}-${i}`}
                        className="swatch-dot"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </span>
                </div>
                <p className="preset-desc">{preset.description}</p>
                <div className="preset-meta">
                  {hasDesignStyle ? (
                    <span className="meta-chip meta-chip--style">{presetStyle}</span>
                  ) : null}
                  <span className="meta-chip">{preset.options.pattern ?? 'stars'}</span>
                  <span className="meta-chip meta-chip--layer">{preset.recommendedLayer}</span>
                  {preset.mobileSafe ? (
                    <span className="meta-chip meta-chip--mobile" title="Mobile-safe 60fps">
                      60fps
                    </span>
                  ) : null}
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
};
