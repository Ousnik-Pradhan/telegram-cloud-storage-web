import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { LANDING_SECTIONS } from '../data/editorialData';

export type AppView = 'landing' | 'login' | 'register' | 'dashboard';

interface FolioTopBandProps {
  currentView: AppView;
  activeSectionIndex: number;
  scrollProgress: number;
  isAuthenticated: boolean;
  userEmail?: string;
  onNavigateView: (view: AppView) => void;
  onScrollToSection: (sectionId: string) => void;
  onOpenThemePanel: () => void;
}

export const FolioTopBand: React.FC<FolioTopBandProps> = ({
  currentView,
  activeSectionIndex,
  scrollProgress,
  isAuthenticated,
  onNavigateView,
  onScrollToSection,
  onOpenThemePanel,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeMeta = LANDING_SECTIONS[activeSectionIndex] || LANDING_SECTIONS[0];
  const runningLabel =
    currentView === 'landing'
      ? activeMeta.title
      : currentView === 'dashboard'
        ? 'Personal Cloud Dashboard'
        : currentView === 'login'
          ? 'Sign In'
          : 'Create Account';

  const folioNumber =
    currentView === 'landing'
      ? activeMeta.folio
      : currentView === 'dashboard'
        ? '009'
        : '010';

  const handleLinkClick = (sectionId: string) => {
    setMobileMenuOpen(false);
    if (currentView !== 'landing') {
      onNavigateView('landing');
      setTimeout(() => onScrollToSection(sectionId), 80);
    } else {
      onScrollToSection(sectionId);
    }
  };

  return (
    <>
      <header className="folio-band" role="banner">
        <div className="folio-band-inner">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono-meta text-[11px] font-medium shrink-0 opacity-90">
              {folioNumber}
            </span>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigateView('landing');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-[13px] font-semibold tracking-tight whitespace-nowrap shrink-0 cursor-pointer bg-transparent border-0 p-0 text-inherit hover:underline underline-offset-4"
            >
              TGCloud
            </button>
            <span
              className="hidden sm:inline-block h-3 w-[1px] shrink-0"
              style={{ background: 'var(--band-hairline)' }}
              aria-hidden="true"
            />
            <span className="hidden sm:inline-block text-[11px] font-medium truncate opacity-90">
              {runningLabel}
            </span>
          </div>

          <nav
            className="hidden lg:flex items-center gap-5 text-[12px] font-medium"
            aria-label="Primary navigation"
          >
            <button
              type="button"
              onClick={() => handleLinkClick('overview')}
              className="whitespace-nowrap shrink-0 cursor-pointer bg-transparent border-0 p-0 text-inherit hover:underline underline-offset-4"
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('architecture')}
              className="whitespace-nowrap shrink-0 cursor-pointer bg-transparent border-0 p-0 text-inherit hover:underline underline-offset-4"
            >
              Architecture
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('uploads')}
              className="whitespace-nowrap shrink-0 cursor-pointer bg-transparent border-0 p-0 text-inherit hover:underline underline-offset-4"
            >
              How it works
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('security')}
              className="whitespace-nowrap shrink-0 cursor-pointer bg-transparent border-0 p-0 text-inherit hover:underline underline-offset-4"
            >
              Security
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('documentation')}
              className="whitespace-nowrap shrink-0 cursor-pointer bg-transparent border-0 p-0 text-inherit hover:underline underline-offset-4"
            >
              Docs
            </button>
            <a
              href="https://github.com/Ousnik-Pradhan/telegram-cloud-storage-web"
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap shrink-0 text-inherit no-underline hover:underline underline-offset-4"
            >
              GitHub
            </a>

            {currentView === 'landing' && (
              <div
                className="relative hidden xl:flex items-center h-6 ml-2 pl-3 border-l"
                style={{ borderColor: 'var(--band-hairline)' }}
                aria-label="Section index"
              >
                <span
                  className="pointer-events-none absolute top-[2px] h-[20px] w-[20px] rounded-full transition-transform duration-200"
                  style={{
                    background: 'var(--white)',
                    left: 12,
                    transform: `translateX(${activeSectionIndex * 24 + 2}px)`,
                  }}
                  aria-hidden="true"
                />
                <ol className="flex items-center list-none m-0 p-0">
                  {LANDING_SECTIONS.map((sec, idx) => {
                    const isCurrent = idx === activeSectionIndex;
                    return (
                      <li key={sec.id} className="w-[24px] h-[24px] flex items-center justify-center relative z-10">
                        <button
                          type="button"
                          onClick={() => handleLinkClick(sec.id)}
                          aria-label={`Section ${sec.num}: ${sec.title}`}
                          aria-current={isCurrent ? 'true' : undefined}
                          className="w-[24px] h-[24px] inline-flex items-center justify-center font-mono-meta text-[10px] font-medium cursor-pointer bg-transparent border-0 p-0 transition-colors"
                          style={{
                            color: isCurrent ? 'var(--band)' : 'var(--white)',
                          }}
                        >
                          {sec.num}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenThemePanel}
              className="inline-flex h-[26px] items-center gap-1.5 border px-2.5 text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:opacity-90"
              style={{
                borderColor: 'var(--band-hairline)',
                color: 'var(--white)',
              }}
              aria-label="Open theme and grid control panel"
            >
              <span
                className="h-2.5 w-2.5 rounded-full border border-current"
                style={{
                  background: 'linear-gradient(90deg, currentColor 50%, transparent 50%)',
                }}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Theme</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigateView(isAuthenticated ? 'dashboard' : 'login');
              }}
              className="inline-flex h-[26px] items-center px-3 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-90"
              style={{
                background: 'var(--white)',
                color: 'var(--band)',
              }}
            >
              {isAuthenticated ? 'Dashboard' : 'Login / Start'}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden inline-flex h-[26px] w-[26px] items-center justify-center border cursor-pointer"
              style={{
                borderColor: 'var(--band-hairline)',
                color: 'var(--white)',
              }}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-3.5 w-3.5" /> : <Menu className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        <div
          className="pointer-events-none absolute left-0 right-0 bottom-0 h-[2px] origin-left"
          style={{
            background: 'var(--band-progress)',
            transform: `scaleX(${currentView === 'landing' ? scrollProgress : 1})`,
          }}
          aria-hidden="true"
        />
      </header>

      {mobileMenuOpen && (
        <div
          className="fixed top-[40px] left-0 right-0 z-[199] border-t px-5 py-4 lg:hidden"
          style={{
            background: 'var(--band)',
            borderColor: 'var(--band-rule)',
            color: 'var(--white)',
          }}
        >
          <div className="grid grid-cols-2 gap-2 text-[13px] font-medium">
            {LANDING_SECTIONS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => handleLinkClick(sec.id)}
                className="flex items-center gap-2 py-2 text-left cursor-pointer bg-transparent border-0 text-inherit"
              >
                <span className="font-mono-meta text-[11px] opacity-80">{sec.num}</span>
                <span>{sec.title}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 pt-3 border-t flex flex-wrap gap-2" style={{ borderColor: 'var(--band-rule)' }}>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigateView('register');
              }}
              className="px-3 py-1.5 text-[12px] font-medium border cursor-pointer"
              style={{ borderColor: 'var(--band-hairline)', color: 'var(--white)' }}
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigateView(isAuthenticated ? 'dashboard' : 'login');
              }}
              className="px-3 py-1.5 text-[12px] font-semibold cursor-pointer"
              style={{ background: 'var(--white)', color: 'var(--band)' }}
            >
              {isAuthenticated ? 'Open Dashboard' : 'Sign In'}
            </button>
            <a
              href="https://github.com/Ousnik-Pradhan/telegram-cloud-storage-web"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-1.5 text-[12px] font-medium border no-underline"
              style={{ borderColor: 'var(--band-hairline)', color: 'var(--white)' }}
            >
              GitHub
            </a>
          </div>
        </div>
      )}
    </>
  );
};
