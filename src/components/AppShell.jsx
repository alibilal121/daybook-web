import { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';

import { useBreakpoint } from '../hooks/useBreakpoint';
import Sidebar from './dashboard/Sidebar';
import MobileNav from './dashboard/MobileNav';
import MobileDrawer from './dashboard/MobileDrawer';
import AppBar from './AppBar';
import PushPrompt from './notifications/PushPrompt';
import DeleteAccountBanner from './account/DeleteAccountBanner';
import SearchPalette from './search/SearchPalette';
import SupportButton from './support/SupportButton';
import NewUserNotices from './NewUserNotices';

// Fullscreen ALWAYS (desktop + mobile) — the page brings its own chrome.
const FULLSCREEN_ALWAYS = [
  '/lesson/',            // language lesson runner (brings its own header + footer)
  '/school/lessons/',    // lesson viewer
  '/school/mock-exams/', // exam runner + result
  '/adventure',          // adventure map
];

// Fullscreen on MOBILE ONLY — desktop keeps the sidebar so people can leave.
const FULLSCREEN_MOBILE_ONLY = []; // Matching uses the shared app bar on every screen size.

const isFullscreenAlways = (p) => FULLSCREEN_ALWAYS.some((r) => p.startsWith(r));
const isFullscreenMobileOnly = (p) =>
  FULLSCREEN_MOBILE_ONLY.some((r) => p === r || p.startsWith(r + '/'));

export default function AppShell() {
  const bp = useBreakpoint();
  const loc = useLocation();
  const [expanded, setExpanded] = useState(bp === 'wide');
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // 900–1180px gets the rail; above that, the full sidebar. Toggling by
  // hand still wins until the window changes size again.
  useEffect(() => { setExpanded(bp === 'wide'); }, [bp]);

  // The shell scrolls inside <main>. Keep the browser window itself from
  // scrolling, otherwise the whole shell slides up and leaves a blank area.
  useEffect(() => {
    const html = document.documentElement;
    const prev = [html.style.overflow, document.body.style.overflow];
    html.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    window.scrollTo(0, 0);
    return () => { html.style.overflow = prev[0]; document.body.style.overflow = prev[1]; };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const isMobile = bp === 'compact';

  // ── Fullscreen: no chrome ──
  if (isFullscreenAlways(loc.pathname) || (isMobile && isFullscreenMobileOnly(loc.pathname))) {
    return (
      <div data-calm-section={loc.pathname.split('/')[1] || 'home'} className="calm-app h-[100dvh] w-screen overflow-y-auto overflow-x-hidden bg-paper">
        <Outlet />
      </div>
    );
  }

  // ── Phone: bar on top, tabs at the bottom, everything else in the drawer ──
  if (isMobile) {
    return (
      <div data-calm-section={loc.pathname.split('/')[1] || 'home'} className="calm-app flex h-[100dvh] flex-col bg-paper">
        <AppBar
          compact
          onOpenMenu={() => setMenuOpen(true)}
          onOpenSearch={() => setSearchOpen(true)}
        />

        <DeleteAccountBanner />
        <main className="calm-content flex-1 overflow-y-auto overscroll-contain">
          <div key={loc.pathname} className="calm-screen page-enter h-full">
            <Outlet />
          </div>
        </main>
        <PushPrompt />
        <SupportButton />
      <NewUserNotices />
        <MobileNav />
        <MobileDrawer
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          onOpenSearch={() => setSearchOpen(true)}
        />
        <SearchPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
      </div>
    );
  }

  // ── Desktop: sidebar + bar ──
  return (
    <div data-calm-section={loc.pathname.split('/')[1] || 'home'} className="calm-app flex h-[100dvh] overflow-hidden bg-paper">
      <Sidebar
        expanded={expanded}
        onToggle={() => setExpanded((v) => !v)}
        onOpenSearch={() => setSearchOpen(true)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppBar onOpenSearch={() => setSearchOpen(true)} />

        <DeleteAccountBanner />
        <main className="calm-content flex-1 overflow-y-auto">
          <div key={loc.pathname} className="calm-screen page-enter h-full">
            <Outlet />
          </div>
        </main>
        <PushPrompt />
      </div>
      <SupportButton />
      <NewUserNotices />
      <SearchPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}