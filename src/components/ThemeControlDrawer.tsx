import React, { useEffect } from 'react';
import { X, Grid, ArrowRight } from 'lucide-react';
import { FOLIO_THEMES, type ThemeId } from '../data/editorialData';

interface ThemeControlDrawerProps {
  open: boolean;
  onClose: () => void;
  activeTheme: ThemeId;
  onSelectTheme: (id: ThemeId) => void;
  showGridOverlay: boolean;
  onToggleGridOverlay: () => void;
  isAuthenticated: boolean;
  onNavigateView: (view: 'landing' | 'dashboard' | 'login' | 'register') => void;
}

export const ThemeControlDrawer: React.FC<ThemeControlDrawerProps> = ({
  open,
  onClose,
  activeTheme,
  onSelectTheme,
  showGridOverlay,
  onToggleGridOverlay,
  isAuthenticated,
  onNavigateView,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[300] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Editorial theme and layout control panel"
    >
      <div
        className="fixed inset-0 transition-opacity"
        style={{ background: 'var(--scrim)' }}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className="relative z-10 flex h-full w-full max-w-[400px] flex-col border-l"
        style={{
          background: 'var(--paper-raised)',
          borderColor: 'var(--ink)',
          color: 'var(--ink)',
        }}
      >
        <div
          className="flex h-[40px] shrink-0 items-center justify-between px-6"
          style={{ background: 'var(--band)', color: 'var(--white)' }}
        >
          <span className="font-mono-meta text-[11px] font-medium tracking-wider uppercase">
            Control Panel · 7 WCAG AA Themes
          </span>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-7 w-7 items-center justify-center border cursor-pointer transition-colors"
            style={{
              borderColor: 'var(--band-hairline)',
              color: 'var(--white)',
            }}
            aria-label="Close control panel"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <p className="text-[13px] leading-relaxed mb-4" style={{ color: 'var(--ink-2)' }}>
            Switch between seven curated editorial palettes. All themes maintain WCAG 2.2 AA contrast
            across data charts, tables, and the cloud storage dashboard.
          </p>

          <div className="mb-5 flex items-center justify-between border-y py-3" style={{ borderColor: 'var(--rule)' }}>
            <div>
              <div className="text-[13px] font-medium" style={{ color: 'var(--ink)' }}>
                12-Column Grid Overlay
              </div>
              <div className="font-mono-meta text-[11px]" style={{ color: 'var(--ink-3)' }}>
                Shortcut: Press G
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleGridOverlay}
              aria-pressed={showGridOverlay}
              className="seg-btn"
            >
              <Grid className="h-3.5 w-3.5" />
              {showGridOverlay ? 'Grid On' : 'Grid Off'}
            </button>
          </div>

          <div className="border-t" style={{ borderColor: 'var(--rule)' }}>
            {FOLIO_THEMES.map((theme) => {
              const selected = theme.id === activeTheme;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onSelectTheme(theme.id)}
                  className="grid w-full grid-cols-[88px_1fr_14px] items-center gap-4 border-b py-3 text-left cursor-pointer transition-colors"
                  style={{ borderColor: 'var(--rule)' }}
                  aria-pressed={selected}
                >
                  <span
                    className="theme-swatch"
                    data-swatch={theme.id}
                    style={
                      selected
                        ? { outline: '2px solid var(--ink)', outlineOffset: '2px' }
                        : undefined
                    }
                    aria-hidden="true"
                  >
                    <span className="sw-band" />
                    <span className="sw-mid">
                      <span className="sw-line" />
                      <span className="sw-bars">
                        <i />
                        <i />
                        <i />
                      </span>
                    </span>
                    <span className="sw-ramp">
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                    </span>
                  </span>

                  <span className="min-w-0">
                    <span
                      className="block text-[14px]"
                      style={{
                        color: 'var(--ink)',
                        fontWeight: selected ? 600 : 500,
                      }}
                    >
                      {theme.name}
                    </span>
                    <span
                      className="mt-0.5 block text-[12px] leading-snug"
                      style={{ color: 'var(--ink-2)' }}
                    >
                      {theme.description}
                    </span>
                  </span>

                  <span
                    className="h-2.5 w-2.5 border"
                    style={{
                      borderColor: selected ? 'var(--ink)' : 'var(--ink-3)',
                      background: selected ? 'var(--ink)' : 'transparent',
                    }}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div
          className="flex shrink-0 items-center justify-between gap-3 border-t px-6 py-4"
          style={{ borderColor: 'var(--ink)', background: 'var(--paper-raised)' }}
        >
          <button
            type="button"
            onClick={() => {
              onNavigateView(isAuthenticated ? 'dashboard' : 'login');
              onClose();
            }}
            className="folio-btn folio-btn--ink w-full justify-between"
          >
            <span>{isAuthenticated ? 'Open Cloud Dashboard' : 'Access Cloud Storage'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </aside>
    </div>
  );
};
