import './navigation.css';
import { uiText } from "../../lib/uiText.js";
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Search, ChevronRight, ChevronsLeft, Menu, Leaf, FileText, Sun, Moon, LifeBuoy,
} from 'lucide-react';

/* ── project wiring — keep your own paths if these differ ────────── */
import { useLocale } from '../../contexts/LocaleContext';
import { useSetupStatus, schoolHidden } from '../../lib/setupStatus';
import { useChat } from '../../contexts/ChatContext';
import { pagesApi } from '../../api/pages';
import { openSupport, useSupportInfo } from '../support/SupportButton';
import ProNavCard from '../pro/ProNavCard';
/* ───────────────────────────────────────────────────────────────── */

import {
  NAV_SECTIONS, isActiveItem, loadOpenGroups, saveOpenGroups, pickTitle,
} from './navModel';

const W_EXPANDED = 244;
const W_RAIL = 76;

/** Your `t()` returns the key itself when a string is missing, so fall
 *  back to the English label rather than printing `page.vocabulary`. */
function useLabel() {
  const { t } = useLocale();
  return (key, fallback) => {
    const v = key ? t(key) : null;
    return v && v !== key ? v : fallback;
  };
}

const IS_MAC = typeof navigator !== 'undefined'
  && /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent || '');

/* ─────────────────────────────────────────────────────────────────
   The bookmark — the one thing that says "you are here".
   A ribbon clipped to the start edge of the page you're on.
   ───────────────────────────────────────────────────────────────── */
function Ribbon({ inset = '-start-2' }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-y-[7px] ${inset} w-[3px] rounded-full bg-pine opacity-0 transition-opacity duration-150 group-hover:opacity-100`}
    />
  );
}

function Badge({ count }) {
  if (!count) return null;
  return (
    <span className="ms-auto shrink-0 rounded-full bg-pine px-1.5 py-0.5 text-2xs font-bold leading-none text-surface tabular-nums">
      {count > 99 ? '99+' : count}
    </span>
  );
}

/* ── A leaf row in the expanded sidebar ─────────────────────────── */
function NavRow({ item, active, unread, nested = false }) {
  const label = useLabel();
  const Icon = active && item.ActiveIcon ? item.ActiveIcon : item.Icon;
  const text = label(item.labelKey, item.label);

  return (
    <li className="relative">
      <Link
        to={item.to}
        aria-current={active ? 'page' : undefined}
        className={[
          'sidebar-row group relative flex items-center gap-2.5 rounded-xl transition-colors duration-150',
          nested ? 'ps-3 pe-2.5' : 'px-2.5',
          active
            ? 'bg-pine/[0.09] text-ink font-medium'
            : 'text-slate font-medium hover:bg-raised hover:text-ink',
        ].join(' ')}
      >
        {active && <Ribbon inset={nested ? '-start-[2px]' : '-start-2'} />}
        {Icon && (
          <Icon
            size={16}
            strokeWidth={active ? 2.2 : 1.8}
            className={`shrink-0 ${active ? 'text-pine' : 'text-mute'}`}
          />
        )}
        <span className="sidebar-label min-w-0 flex-1 text-start">{text}</span>
        {item.badge === 'chat' && <Badge count={unread} />}
      </Link>
    </li>
  );
}

/* ── A collapsible group in the expanded sidebar ─────────────────── */
function Group({ section, open, onToggle, loc, unread }) {
  const label = useLabel();
  const holdsActive = section.items.some((it) => isActiveItem(it, loc));
  const Icon = section.Icon;

  return (
    <li>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={[
          'sidebar-row flex w-full items-center gap-2.5 rounded-xl px-2.5 text-start transition-colors duration-150',
          holdsActive && !open ? 'text-ink' : 'text-slate hover:text-ink',
          'hover:bg-raised',
        ].join(' ')}
      >
        <Icon
          size={16}
          strokeWidth={1.8}
          className={`shrink-0 ${holdsActive ? 'text-pine' : 'text-mute'}`}
        />
        <span className="sidebar-label min-w-0 flex-1 text-start">
          {label(section.labelKey, section.label)}
        </span>
        {/* Closed group holding the current page keeps a trace of it */}
        {holdsActive && !open && (
          <span aria-hidden="true" className="h-[5px] w-[5px] shrink-0 rounded-full bg-pine" />
        )}
        <ChevronRight
          size={14}
          strokeWidth={2.4}
          aria-hidden="true"
          className={[
            'shrink-0 text-mute transition-transform duration-200',
            open ? 'rotate-90' : 'rtl:-scale-x-100',
          ].join(' ')}
        />
      </button>

      {/* grid-rows 0fr→1fr animates to the content's real height.
          `invisible` keeps collapsed links out of the tab order. */}
      <div
        className={[
          'grid transition-[grid-template-rows,visibility] duration-200 ease-out',
          open ? 'visible grid-rows-[1fr]' : 'invisible grid-rows-[0fr]',
        ].join(' ')}
      >
        <div className="min-h-0 overflow-hidden">
          <ul className="my-0.5 ms-[18px] flex flex-col gap-px border-s border-line">
            {section.items.map((item) => (
              <NavRow
                key={item.to}
                item={item}
                active={isActiveItem(item, loc)}
                unread={unread}
                nested
              />
            ))}
          </ul>
        </div>
      </div>
    </li>
  );
}

/* ── Rail mode: one tile per destination, groups included ────────── */
function RailTile({ Icon, text, active, to, onClick, unread }) {
  const Wrapper = to ? Link : 'button';
  const props = to ? { to } : { type: 'button', onClick };

  return (
    <li className="relative">
      <Wrapper
        {...props}
        title={text}
        aria-label={text}
        aria-current={active && to ? 'page' : undefined}
        className={[
          'group relative mx-auto flex h-11 w-11 items-center justify-center rounded-[14px] transition-colors duration-150',
          active ? 'bg-pine/[0.12] text-pine' : 'text-mute hover:bg-raised hover:text-ink',
        ].join(' ')}
      >
        {active && <Ribbon inset="-start-[14px]" />}
        <Icon size={20} strokeWidth={active ? 2.2 : 1.8} />
        {unread > 0 && (
          <span className="absolute -top-0.5 end-0.5 min-w-[16px] rounded-full bg-pine px-1 text-center text-[9px] font-bold leading-4 text-surface">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </Wrapper>
    </li>
  );
}

function ThemeToggle({ expanded }) {
  const label = useLabel();
  const [dark, setDark] = useState(
    () => typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  const apply = (next) => {
    document.documentElement.classList.toggle('dark', next);
    try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch { /* ignore */ }
    setDark(next);
  };

  if (!expanded) {
    return (
      <button
        type="button"
        onClick={() => apply(!dark)}
        title={dark ? label('nav.coherent.lightMode', 'Light mode') : label('nav.coherent.darkMode', 'Dark mode')}
        aria-label={dark ? label('nav.coherent.lightMode', 'Light mode') : label('nav.coherent.darkMode', 'Dark mode')}
        className="mx-auto flex h-11 w-11 items-center justify-center rounded-[14px] text-mute transition-colors hover:bg-raised hover:text-ink"
      >
        {dark ? <Sun size={16} strokeWidth={1.9} /> : <Moon size={16} strokeWidth={1.9} />}
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label={label('nav.coherent.appearance', 'Appearance')}
      className="flex items-center gap-1 rounded-xl bg-raised p-1"
    >
      {[
        { on: false, Icon: Sun, text: label('nav.coherent.light', 'Light') },
        { on: true, Icon: Moon, text: label('nav.coherent.dark', 'Dark') },
      ].map(({ on, Icon, text }) => (
        <button
          key={text}
          type="button"
          onClick={() => apply(on)}
          aria-pressed={dark === on}
          className={[
            'sidebar-label flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 transition-colors',
            dark === on ? 'bg-surface text-ink shadow-soft' : 'text-slate hover:text-ink',
          ].join(' ')}
        >
          <Icon size={14} strokeWidth={2} />
          {text}
        </button>
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────
   Sidebar
   ───────────────────────────────────────────────────────────────── */
export default function Sidebar({ expanded, onToggle, onOpenSearch }) {
  const [scrolling, setScrolling] = useState(false);
  const scrollTimer = useRef(null);
  useEffect(() => () => window.clearTimeout(scrollTimer.current), []);
  const revealScroll = () => {
    setScrolling(true);
    window.clearTimeout(scrollTimer.current);
    scrollTimer.current = window.setTimeout(() => setScrolling(false), 1000);
  };

  const loc = useLocation();
  const label = useLabel();
  const { lang } = useLocale();
  const { unreadCount } = useChat();

  const [legalPages, setLegalPages] = useState([]);
  const [openGroups, setOpenGroups] = useState(loadOpenGroups);

  useEffect(() => {
    let alive = true;
    pagesApi.list()
      .then((rows) => { if (alive) setLegalPages(Array.isArray(rows) ? rows : []); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  useEffect(() => { saveOpenGroups(openGroups); }, [openGroups]);

  // Open whichever group holds the page you just landed on.
  useEffect(() => {
    const holder = NAV_SECTIONS.find(
      (s) => s.kind === 'group' && s.items.some((it) => isActiveItem(it, loc))
    );
    if (holder) setOpenGroups((prev) => (prev.has(holder.id) ? prev : new Set(prev).add(holder.id)));
  }, [loc.pathname]);

  // "/" anywhere opens the palette.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target;
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable) return;
      e.preventDefault();
      onOpenSearch?.();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onOpenSearch]);

  const toggleGroup = (id) =>
    setOpenGroups((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  // From the rail, a group tile opens the sidebar on that group.
  const openFromRail = (id) => {
    setOpenGroups((prev) => new Set(prev).add(id));
    onToggle?.();
  };

  const topLink = NAV_SECTIONS.find((s) => s.kind === 'link' && s.id === 'today');
  const supportOn = !!useSupportInfo()?.enabled;
  const setup = useSetupStatus();
  const hideSchool = schoolHidden(setup);
  const groups = useMemo(() => NAV_SECTIONS.filter((s) => s.kind === 'group' && !(hideSchool && s.id === 'school')), [hideSchool]);
  const utilityLinks = useMemo(
    () => NAV_SECTIONS.filter((s) => s.kind === 'link' && s.id !== 'today' && s.id !== 'pro'),
    []
  );

  return (
    <aside
      style={{ width: expanded ? W_EXPANDED : W_RAIL }}
      className="original-sidebar flex shrink-0 flex-col border-e border-line bg-surface transition-[width] duration-200 ease-out"
    >
      {/* ── Brand ── */}
      <div className={`flex h-16 shrink-0 items-center gap-2 border-b border-line ${expanded ? 'px-3' : 'px-2'}`}>
        {expanded ? (
          <>
            <Link to="/" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-1 py-1 hover:bg-raised">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[11px] bg-[#254e41] text-[#dde8b6]">
                <Leaf size={19} strokeWidth={1.6} aria-hidden="true" />
              </span>
              <span className="truncate text-[15px] font-extrabold tracking-tight text-ink">
                {label('auto.daybook', 'Daybook')}
              </span>
            </Link>
            <button
              type="button"
              onClick={onToggle}
              aria-label={label('auto.collapse_sidebar', 'Collapse sidebar')}
              className="shrink-0 rounded-lg p-1.5 text-mute transition-colors hover:bg-raised hover:text-ink"
            >
              <ChevronsLeft size={16} strokeWidth={2} className="rtl:-scale-x-100" />
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={onToggle}
            aria-label={label('auto.expand_sidebar', 'Expand sidebar')}
            className="mx-auto flex h-11 w-11 items-center justify-center rounded-[14px] text-mute transition-colors hover:bg-raised hover:text-ink"
          >
            <Menu size={20} strokeWidth={2} />
          </button>
        )}
      </div>

      {/* ── Search ── */}
      <div className={`shrink-0 pt-3 ${expanded ? 'px-3' : 'px-2'}`}>
        {expanded ? (
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex w-full items-center gap-2 rounded-xl border border-line bg-raised px-2.5 py-2 text-slate transition-colors hover:border-pine/40 hover:text-ink"
          >
            <Search size={15} strokeWidth={2} className="shrink-0 text-mute" />
            <span className="sidebar-label flex-1 text-start">
              {label('nav.coherent.search', 'Search')}
            </span>
            <kbd className="shrink-0 rounded-md border border-line bg-surface px-1.5 py-0.5 text-2xs font-bold text-mute">
              {IS_MAC ? '⌘K' : uiText("Ctrl K")}
            </kbd>
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenSearch}
            title={label('nav.coherent.search', 'Search')}
            aria-label={label('nav.coherent.search', 'Search')}
            className="mx-auto flex h-11 w-11 items-center justify-center rounded-[14px] text-mute transition-colors hover:bg-raised hover:text-ink"
          >
            <Search size={19} strokeWidth={2} />
          </button>
        )}
      </div>

      {/* ── Navigation ── */}
      <nav
        aria-label={label('nav.primary', 'Main')}
        onScroll={revealScroll}
        data-scrolling={scrolling || undefined}
        className="sidebar-scroll flex-1 overflow-y-auto overflow-x-hidden px-2 py-3"
      >
        {expanded ? (
          <ul className="flex flex-col gap-px">
            {topLink && <NavRow item={topLink} active={isActiveItem(topLink, loc)} />}
            <li className="px-0.5 py-1.5"><ProNavCard /></li>

            <li aria-hidden="true" className="my-2 border-t border-line" />

            {groups.map((section) => (
              <Group
                key={section.id}
                section={section}
                open={openGroups.has(section.id)}
                onToggle={() => toggleGroup(section.id)}
                loc={loc}
                unread={unreadCount}
              />
            ))}

            <li aria-hidden="true" className="my-2 border-t border-line" />

            {utilityLinks.map((item) => (
              <NavRow
                key={item.id}
                item={item}
                active={isActiveItem(item, loc)}
                unread={unreadCount}
              />
            ))}

            {supportOn && (
              <li className="relative">
                <button
                  type="button"
                  onClick={openSupport}
                  className="sidebar-row group relative flex w-full items-center gap-2.5 rounded-xl px-2.5 text-start font-medium text-slate transition-colors duration-150 hover:bg-raised hover:text-ink"
                >
                  <LifeBuoy size={16} strokeWidth={1.8} className="shrink-0 text-mute" />
                  <span className="sidebar-label min-w-0 flex-1 text-start">{label('nav.support', 'Support')}</span>
                </button>
              </li>
            )}

            {legalPages.length > 0 && (
              <li className="mt-3 border-t border-line pt-3">
                <ul className="flex flex-col gap-px">
                  {legalPages.map((p) => {
                    const active = loc.pathname === '/legal/' + p.slug;
                    return (
                      <li key={p.slug} className="relative">
                        <Link
                          to={'/legal/' + p.slug}
                          aria-current={active ? 'page' : undefined}
                          className={[
                            'sidebar-row group relative flex items-center gap-2.5 rounded-xl px-2.5 transition-colors',
                            active ? 'text-ink' : 'text-mute hover:bg-raised hover:text-slate',
                          ].join(' ')}
                        >
                          {active && <Ribbon inset="-start-2" />}
                          <FileText size={16} strokeWidth={1.9} className="shrink-0" />
                          <span className="sidebar-label">{pickTitle(p, lang) || p.slug}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </li>
            )}
          </ul>
        ) : (
          <ul className="flex flex-col gap-1">
            {topLink && (
              <RailTile
                Icon={isActiveItem(topLink, loc) && topLink.ActiveIcon ? topLink.ActiveIcon : topLink.Icon}
                text={label(topLink.labelKey, topLink.label)}
                active={isActiveItem(topLink, loc)}
                to={topLink.to}
              />
            )}

            <li className="py-1"><ProNavCard compact /></li>

            <li aria-hidden="true" className="mx-3 my-1.5 border-t border-line" />

            {groups.map((section) => (
              <RailTile
                key={section.id}
                Icon={section.Icon}
                text={label(section.labelKey, section.label)}
                active={section.items.some((it) => isActiveItem(it, loc))}
                onClick={() => openFromRail(section.id)}
              />
            ))}

            <li aria-hidden="true" className="mx-3 my-1.5 border-t border-line" />

            {utilityLinks.map((item) => (
              <RailTile
                key={item.id}
                Icon={item.Icon}
                text={label(item.labelKey, item.label)}
                active={isActiveItem(item, loc)}
                to={item.to}
                unread={item.badge === 'chat' ? unreadCount : 0}
              />
            ))}
            {supportOn && <RailTile Icon={LifeBuoy} text={label('nav.support', 'Support')} onClick={openSupport} />}
          </ul>
        )}
      </nav>

      {/* ── Appearance ── */}
      <div className={`shrink-0 border-t border-line py-3 ${expanded ? 'px-3' : 'px-2'}`}>
        <ThemeToggle expanded={expanded} />
      </div>
    </aside>
  );
}