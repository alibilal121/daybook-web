import './mobile-drawer.css';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Check, ChevronDown, ChevronRight, FolderOpen, Library, LifeBuoy, LogOut, Monitor, Moon, Settings, Store, Sun, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLocale } from '../../contexts/LocaleContext';
import { useTheme } from '../../contexts/ThemeContext';
import { NAV_SECTIONS, MOBILE_TABS, isActiveItem, loadOpenGroups, saveOpenGroups, pickTitle } from './navModel';
import { useSetupStatus, schoolHidden } from '../../lib/setupStatus';
import { pagesApi } from '../../api/pages';
import { openSupport, useSupportInfo } from '../support/SupportButton';
import ProNavCard from '../pro/ProNavCard';
import { MobileDrawerGlyph, MobileDrawerLogo } from './MobileDrawerArtwork';

// Flutter's drawer omits destinations already reachable from the bottom tabs
// and puts settings/appearance beside the profile. Keep desktop navigation intact.
export default function MobileDrawer({ open, onClose }) {
  const { user, logout } = useAuth();
  const { t, lang } = useLocale();
  const { mode, setMode } = useTheme();
  const hideSchool = schoolHidden(useSetupStatus());
  const supportOn = !!useSupportInfo()?.enabled;
  const loc = useLocation();
  const navigate = useNavigate();
  const dialogRef = useRef(null);
  const logoutDialogRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const appearanceRef = useRef(null);
  const logoutRef = useRef(null);
  const [openGroups, setOpenGroups] = useState(loadOpenGroups);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [legal, setLegal] = useState([]);
  const [failedAvatar, setFailedAvatar] = useState(null);
  const [logoReplay, setLogoReplay] = useState(0);
  const copy = (key, fallback) => { const value = t(key); return value && value !== key ? value : fallback; };

  useEffect(() => { saveOpenGroups(openGroups); }, [openGroups]);
  useEffect(() => {
    if (!open) return;
    let alive = true;
    pagesApi.list({ footer: 1 }).then(rows => { if (alive) setLegal(Array.isArray(rows) ? rows : []); }).catch(() => {});
    return () => { alive = false; };
  }, [open]);
  const openedAt = useRef(loc.pathname);
  useEffect(() => {
    if (!open) { openedAt.current = loc.pathname; return; }
    if (loc.pathname !== openedAt.current) closeRef.current();
  }, [open, loc.pathname]);

  useEffect(() => {
    if (!open) return;
    setAppearanceOpen(false);
    setConfirmLogout(false);
    const previousFocus = document.activeElement;
    const root = document.getElementById('root');
    const previousInert = root?.inert;
    const previousOverflow = document.body.style.overflow;
    if (root) root.inert = true;
    document.body.style.overflow = 'hidden';
    const frame = requestAnimationFrame(() => dialogRef.current?.querySelector('[data-profile-link]')?.focus());
    const trapFocus = event => {
      if (event.key !== 'Tab') return;
      const focusRoot = logoutDialogRef.current || dialogRef.current;
      const items = [...(focusRoot?.querySelectorAll('a[href],button:not([disabled]),[tabindex="0"]') || [])].filter(el => el.getClientRects().length && !el.closest('[hidden]'));
      const first = items[0], last = items[items.length - 1];
      if (!first) { event.preventDefault(); dialogRef.current?.focus(); return; }
      if (event.shiftKey && (document.activeElement === first || !focusRoot.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !focusRoot.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', trapFocus);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', trapFocus);
      if (root) root.inert = previousInert;
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!appearanceOpen) return;
    const outside = event => { if (!appearanceRef.current?.contains(event.target)) setAppearanceOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [appearanceOpen]);

  const [swipeStart, setSwipeStart] = useState(null);
  if (!open) return null;
  const bottomRoutes = new Set(MOBILE_TABS.map(tab => hideSchool && tab.id === 'school' ? '/library' : tab.to));
  const groups = NAV_SECTIONS.filter(s => s.kind === 'group' && !(hideSchool && s.id === 'school')).map(section => ({
    ...section,
    Icon: section.id === 'languages' ? Library : section.Icon,
    items: section.items.filter(item => !bottomRoutes.has(item.to)),
  })).filter(section => section.items.length);
  // Flutter's marketplace screens live on a separate web host. Use the actual
  // React Library route for owned books; never copy native-only route strings.
  groups.splice(hideSchool ? 1 : 2, 0, { id: 'library', labelKey: 'nav.coherent.library', label: 'Library', Icon: Library, items: [
    { to: 'https://marketplace.erydu.com', external: true, labelKey: 'nav.marketplace', label: 'Marketplace', Icon: Store },
    { to: '/library', labelKey: 'nav.mobile.myBooksFiles', label: 'My Books & Files', Icon: FolderOpen },
  ].filter(item => !bottomRoutes.has(item.to)) });
  const name = user?.username || copy('nav.coherent.account', 'Account');
  const rawAvatar = user?.avatar;
  const avatar = rawAvatar && (/^https?:\/\//i.test(rawAvatar) ? rawAvatar : `https://realtime.erydu.com/${rawAvatar.replace(/^\/+/, '')}`);
  const ModeIcon = mode === 'dark' ? Moon : mode === 'light' ? Sun : Monitor;
  const appearanceItems = [
    { id: 'dark', Icon: Moon, text: copy('nav.mobile.dark', 'Dark') },
    { id: 'light', Icon: Sun, text: copy('nav.mobile.light', 'Light') },
    { id: 'system', Icon: Monitor, text: copy('nav.mobile.system', 'System') },
  ];
  const toggleGroup = id => setOpenGroups(previous => { const next = new Set(previous); next.has(id) ? next.delete(id) : next.add(id); return next; });
  const close = () => closeRef.current();
  const onEscape = event => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    if (confirmLogout) { setConfirmLogout(false); logoutRef.current?.focus(); }
    else if (appearanceOpen) { setAppearanceOpen(false); appearanceRef.current?.querySelector('button')?.focus(); }
    else close();
  };
  const row = (item, tile = false) => {
    const active = !item.external && isActiveItem(item, loc);
    const Icon = active && item.ActiveIcon ? item.ActiveIcon : item.Icon;
    const content = <><Icon size={tile ? 22 : 19} strokeWidth={1.8} aria-hidden="true" /><span>{copy(item.labelKey, item.label)}</span>{active && <i aria-hidden="true" />}</>;
    const props = { className: `flutter-drawer-row${tile ? ' is-tile' : ''}${active ? ' is-active' : ''}`, onClick: close };
    return item.external
      ? <a key={item.to} href={item.to} {...props}>{content}</a>
      : <Link key={item.to} to={item.to} aria-current={active ? 'page' : undefined} {...props}>{content}</Link>;
  };

  return createPortal(<div className="flutter-drawer-overlay" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
    <button className="flutter-drawer-scrim" type="button" tabIndex={-1} aria-label={copy('common.close', 'Close menu')} onClick={close} />
    <div ref={dialogRef} className="flutter-mobile-drawer" role="dialog" aria-modal="true" aria-label={copy('nav.primary', 'Main')} tabIndex={-1} onKeyDown={onEscape}
      onTouchStart={event => { const touch = event.touches[0]; setSwipeStart({ x: touch.clientX, y: touch.clientY }); }}
      onTouchEnd={event => { if (!swipeStart) return; const touch = event.changedTouches[0]; const dx = touch.clientX - swipeStart.x; if (Math.abs(touch.clientY - swipeStart.y) < 60 && (lang === 'ar' ? dx > 80 : dx < -80)) close(); setSwipeStart(null); }}>
      <header className="flutter-drawer-header">
        <Link data-profile-link to="/profile" onClick={close} className="flutter-drawer-profile">
          <span className="flutter-drawer-avatar"><span>{avatar && failedAvatar !== avatar ? <img src={avatar} alt="" onError={() => setFailedAvatar(avatar)} /> : <b>{Array.from(name)[0]?.toUpperCase()}</b>}</span></span>
          <strong dir="auto">{name}</strong><ChevronRight className="flutter-profile-chevron" size={15} aria-hidden="true" />
        </Link>
        <Link to="/settings" onClick={close} className="flutter-drawer-icon" aria-label={copy('nav.coherent.settings', 'Settings')}><Settings size={20} aria-hidden="true" /></Link>
        <div className="flutter-drawer-appearance" ref={appearanceRef}>
          <button type="button" className="flutter-drawer-icon" aria-label={copy('settings.appearance', 'Appearance')} aria-expanded={appearanceOpen} aria-controls="mobile-appearance-options" onClick={() => setAppearanceOpen(value => !value)}><ModeIcon size={20} aria-hidden="true" /></button>
          {appearanceOpen && <div id="mobile-appearance-options" className="flutter-appearance-options" role="group" aria-label={copy('settings.appearance', 'Appearance')}>
            {appearanceItems.map(item => <button key={item.id} type="button" aria-pressed={mode === item.id} onClick={() => { setMode(item.id); setAppearanceOpen(false); appearanceRef.current?.querySelector('button')?.focus(); }}><item.Icon size={17} aria-hidden="true" /><span>{item.text}</span>{mode === item.id && <Check size={16} aria-hidden="true" />}</button>)}
          </div>}
        </div>
        <button type="button" className="flutter-drawer-close" onClick={close} aria-label={copy('common.close', 'Close menu')}><X size={18} /></button>
      </header>
      <nav className="flutter-drawer-scroll" aria-label={copy('nav.primary', 'Main')}>
        <h2 className="flutter-drawer-label">{copy('nav.explore', 'Explore')}</h2>
        {groups.map(section => {
          const expanded = openGroups.has(section.id);
          const active = section.items.some(item => !item.external && isActiveItem(item, loc));
          const Icon = section.Icon;
          if (section.items.length === 1) return <div key={section.id} className="flutter-drawer-card">{row(section.items[0], true)}</div>;
          return <section key={section.id} className={`flutter-drawer-card${expanded ? ' is-open' : ''}`}>
            <h3><button type="button" className="flutter-drawer-group" aria-expanded={expanded} aria-controls={`mobile-group-${section.id}`} onClick={() => toggleGroup(section.id)}>
              <span key={`${section.id}-${expanded}`} className={`flutter-drawer-glyph ${section.id}`}><MobileDrawerGlyph kind={section.id} Fallback={Icon} /></span>
              <span>{copy(section.labelKey, section.label)}</span>{!expanded && active && <i aria-hidden="true" />}<ChevronDown size={18} className="flutter-drawer-chevron" aria-hidden="true" />
            </button></h3>
            <div id={`mobile-group-${section.id}`} hidden={!expanded} className="flutter-drawer-children">{section.items.map(item => row(item))}</div>
          </section>;
        })}
        <div className="flutter-drawer-utilities">
          <div className="flutter-drawer-card flutter-drawer-pro"><ProNavCard onNavigate={close} /></div>
          {supportOn && <div className="flutter-drawer-card"><button type="button" className="flutter-drawer-row is-tile" onClick={() => { close(); openSupport(); }}><LifeBuoy size={22} aria-hidden="true" /><span>{copy('nav.support', 'Support')}</span></button></div>}
          <div className="flutter-drawer-card"><button ref={logoutRef} type="button" className="flutter-drawer-row is-tile" onClick={() => { setAppearanceOpen(false); setConfirmLogout(true); }}><LogOut size={22} aria-hidden="true" /><span>{copy('nav.logout', 'Log out')}</span></button></div>
        </div>
      </nav>
        {confirmLogout && <div className="flutter-drawer-confirm-layer"><section ref={logoutDialogRef} className="flutter-drawer-logout" role="alertdialog" aria-modal="true" aria-labelledby="mobile-logout-title" onKeyDown={onEscape}>
          <h2 id="mobile-logout-title">{copy('auto.sign_out', 'Sign out')}</h2><p>{copy('auto.you_will_need_to_log_in_again', 'You will need to log in again.')}</p>
          <div><button type="button" autoFocus onClick={() => { setConfirmLogout(false); logoutRef.current?.focus(); }}>{copy('common.cancel', 'Cancel')}</button><button type="button" className="is-danger" onClick={() => { logout(); close(); navigate('/login', { replace: true }); }}>{copy('nav.logout', 'Log out')}</button></div>
        </section></div>}
      <footer className="flutter-drawer-footer">
        <div className="flutter-drawer-legal">{legal.map(page => <Link key={page.slug} to={`/legal/${page.slug}`} onClick={close}>{pickTitle(page, lang) || page.slug}</Link>)}</div>
        <button type="button" className="flutter-drawer-brand" aria-label={copy('nav.mobile.replayLogo', 'Animate Erydu logo')} onClick={() => setLogoReplay(value => value + 1)}><MobileDrawerLogo replay={logoReplay} /><span>Erydu</span></button>
      </footer>
    </div>
  </div>, document.body);
}
