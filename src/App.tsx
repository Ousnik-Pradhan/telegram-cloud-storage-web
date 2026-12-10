import React, { useCallback, useEffect, useState } from 'react';
import { LANDING_SECTIONS, type ThemeId } from './data/editorialData';
import { apiClient } from './services/apiClient';
import type { AuthUser } from './types/storage';
import { FolioTopBand, type AppView } from './components/FolioTopBand';
import { ThemeControlDrawer } from './components/ThemeControlDrawer';
import { LandingPage } from './components/landing/LandingPage';
import { AuthPages } from './components/auth/AuthPages';
import { DashboardWorkspace } from './components/dashboard/DashboardWorkspace';

const THEME_STORAGE_KEY = 'folio.theme.v1';

export function App() {
  const [view, setView] = useState<AppView>('landing');
  const [user, setUser] = useState<AuthUser | null>(null);

  const [activeTheme, setActiveTheme] = useState<ThemeId>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY) as ThemeId | null;
      return saved || 'lavender-press';
    } catch {
      return 'lavender-press';
    }
  });

  const [themeDrawerOpen, setThemeDrawerOpen] = useState(false);
  const [showGridOverlay, setShowGridOverlay] = useState(false);
  const [activeSectionIndex, setActiveSectionIndex] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', activeTheme);
    if (activeTheme === 'night-edition') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, activeTheme);
    } catch {
      return;
    }
  }, [activeTheme]);

  useEffect(() => {
    if (view !== 'landing') {
      setScrollProgress(1);
      return;
    }

    const onScroll = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const pct = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
      setScrollProgress(pct);

      const triggerY = window.scrollY + 180;
      let currentIdx = 0;
      for (let i = 0; i < LANDING_SECTIONS.length; i++) {
        const el = document.getElementById(LANDING_SECTIONS[i].id);
        if (el && el.offsetTop <= triggerY) {
          currentIdx = i;
        }
      }
      setActiveSectionIndex(currentIdx);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [view]);

  const scrollToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key.toLowerCase() === 'g') {
        e.preventDefault();
        setShowGridOverlay((v) => !v);
      } else if (view === 'landing' && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        const nextIdx = Math.min(LANDING_SECTIONS.length - 1, activeSectionIndex + 1);
        scrollToSection(LANDING_SECTIONS[nextIdx].id);
      } else if (view === 'landing' && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const prevIdx = Math.max(0, activeSectionIndex - 1);
        scrollToSection(LANDING_SECTIONS[prevIdx].id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [view, activeSectionIndex, scrollToSection]);

  const handleNavigateView = useCallback(
    (nextView: AppView) => {
      if (nextView === 'dashboard' && !user) {
        setView('login');
        window.scrollTo({ top: 0 });
        return;
      }
      setView(nextView);
      window.scrollTo({ top: 0 });
    },
    [user]
  );

  const handleLogout = async () => {
    await apiClient.logout();
    setUser(null);
    setView('landing');
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="min-h-screen" style={{ background: 'var(--paper)', color: 'var(--ink)' }}>
      <FolioTopBand
        currentView={view}
        activeSectionIndex={activeSectionIndex}
        scrollProgress={scrollProgress}
        isAuthenticated={Boolean(user)}
        userEmail={user?.email}
        onNavigateView={handleNavigateView}
        onScrollToSection={scrollToSection}
        onOpenThemePanel={() => setThemeDrawerOpen(true)}
      />

      {showGridOverlay && (
        <div className="grid-overlay" aria-hidden="true">
          <div className="grid-overlay-inner">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="grid-overlay-col" />
            ))}
          </div>
        </div>
      )}

      {view === 'landing' && (
        <LandingPage
          isAuthenticated={Boolean(user)}
          onNavigateView={handleNavigateView}
          onScrollToSection={scrollToSection}
        />
      )}

      {(view === 'login' || view === 'register') && (
        <AuthPages
          mode={view}
          onSwitchMode={(m) => setView(m)}
          onSuccessAuth={(authedUser) => {
            setUser(authedUser);
            setView('dashboard');
            window.scrollTo({ top: 0 });
          }}
          onBackToLanding={handleNavigateView}
        />
      )}

      {view === 'dashboard' && user && (
        <DashboardWorkspace
          user={user}
          onLogout={handleLogout}
          onOpenThemePanel={() => setThemeDrawerOpen(true)}
          onNavigateLanding={() => handleNavigateView('landing')}
        />
      )}

      <ThemeControlDrawer
        open={themeDrawerOpen}
        onClose={() => setThemeDrawerOpen(false)}
        activeTheme={activeTheme}
        onSelectTheme={setActiveTheme}
        showGridOverlay={showGridOverlay}
        onToggleGridOverlay={() => setShowGridOverlay((v) => !v)}
        isAuthenticated={Boolean(user)}
        onNavigateView={handleNavigateView}
      />
    </div>
  );
}

export default App;
