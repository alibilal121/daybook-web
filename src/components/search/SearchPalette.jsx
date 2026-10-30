import { uiText } from "../../lib/uiText.js";
// SearchPalette.jsx — Ctrl+K / Cmd+K overlay.
// Searches: static nav index + users (API) + messages (API) + recent users.
// Visual language matches Flutter's SearchPaletteScreen (DayTone palette,
// 22px cards, scope chips, guide sections, preview 4 + See all).

import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, X, CornerDownLeft, Users, MessageSquare, Trash2,
  LayoutGrid, ChevronRight, Sparkles,
} from 'lucide-react';
import api from '../../api/client';
import { SEARCH_INDEX } from './searchIndex';
import { useLocale } from '../../contexts/LocaleContext';
import { useAuth } from '../../contexts/AuthContext';

const TONE = {
  blue:'#3E88F7', sky:'#32ADE6', teal:'#30B0C7', green:'#34C759',
  amber:'#F5A300', orange:'#FF9500', red:'#FF3B30', pink:'#FF2D55',
  purple:'#AF52DE', indigo:'#5856D6', gray:'#8E8E93',
};
const hexRgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};

const RECENT_KEY_BASE = 'search_recent_users_v1';
const recentKeyFor = (userId) => `${RECENT_KEY_BASE}_${userId ?? 'anon'}`;
const MAX_RECENT = 10;
const PREVIEW = 4;
const QUICK_ROUTES = ['/learn', '/school', '/review', '/practice/quests', '/social/friends', '/settings'];

const SCOPES = [
  { key: 'all',      labelKey: 'notif.all',     fallback: 'All',      Icon: Search },
  { key: 'people',   labelKey: 'search.people', fallback: 'People',   Icon: Users },
  { key: 'pages',    labelKey: 'search.pages',  fallback: 'Pages',    Icon: LayoutGrid },
  { key: 'messages', labelKey: 'search.messages', fallback: 'Messages', Icon: MessageSquare },
];

// DayTone avatars — Telegram-style colour picked from the name.
const AVATAR_TONES = [
  '#E17076','#FAA774','#A695E7','#7BC862','#6EC9CB','#65AADD','#EE7AAE',
];
function avatarTone(name) {
  let h = 0;
  for (let i = 0; i < (name || '').length; i++) h = (h * 31 + name.charCodeAt(i)) | 0;
  return AVATAR_TONES[Math.abs(h) % AVATAR_TONES.length];
}

function loadRecent(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch { return []; }
}
function saveRecent(key, list) {
  try { localStorage.setItem(key, JSON.stringify(list.slice(0, MAX_RECENT))); } catch {}
}

function routeIcon(route) {
  const table = [
    ['/chat', MessageSquare], ['/school', Users], ['/learn', Sparkles],
    ['/practice/quests', Sparkles], ['/social', Users], ['/settings', Sparkles],
    ['/profile', Users], ['/notifications', Sparkles],
  ];
  const m = table.find(([k]) => route === k || route.startsWith(k + '/') || route.startsWith(k));
  return m ? m[1] : ChevronRight;
}

export default function SearchPalette({ open, onClose }) {
  const { t: tr } = useLocale();
  const { user } = useAuth();
  const recentKey = recentKeyFor(user?.id);
  const nav = useNavigate();
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState('all');
  const [highlighted, setHighlighted] = useState(0);
  const [recent, setRecent] = useState([]);
  const [people, setPeople] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const debounceRef = useRef(null);
  const seqRef = useRef(0);

  useEffect(() => { setRecent(loadRecent(recentKey)); }, []);

  useEffect(() => {
    if (open) {
      setQuery(''); setHighlighted(0); setScope('all');
      setPeople([]); setMessages([]);
      setRecent(loadRecent(recentKey));
      const id = setTimeout(() => inputRef.current?.focus(), 30);
      return () => clearTimeout(id);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); onClose(); } };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const q = query.trim();
    if (q.length < 2) {
      setPeople([]); setMessages([]); setLoading(false);
      return;
    }
    setLoading(true);
    debounceRef.current = setTimeout(async () => {
      const seq = ++seqRef.current;
      try {
        const [p, m] = await Promise.allSettled([
          api.get(`/social/search?q=${encodeURIComponent(q)}`),
          api.get(`/chat/search?q=${encodeURIComponent(q)}&limit=50`),
        ]);
        if (seq !== seqRef.current) return;
        setPeople(p.status === 'fulfilled' ? (p.value.data || []) : []);
        setMessages(m.status === 'fulfilled' ? (m.value.data || []) : []);
      } finally {
        if (seq === seqRef.current) setLoading(false);
      }
    }, 350);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query]);

  const navResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SEARCH_INDEX;
    return SEARCH_INDEX.filter((item) => {
      const hay = `${tr(item.label)} ${tr(item.section)} ${item.keywords || ''} ${item.to}`.toLowerCase();
      return hay.includes(q);
    });
  }, [query, tr]);

  const trimmed = query.trim();
  const tooShort = trimmed.length < 2;
  const empty = trimmed.length === 0;

  const wantPeople   = scope === 'all' || scope === 'people';
  const wantPages    = scope === 'all' || scope === 'pages';
  const wantMessages = scope === 'all' || scope === 'messages';

  const hasPeople   = wantPeople   && people.length > 0;
  const hasPages    = wantPages    && navResults.length > 0;
  const hasMessages = wantMessages && messages.length > 0;

  const preview = scope === 'all';

  const showRecent = empty && recent.length > 0 && (scope === 'all' || scope === 'people');
  const showGuide  = empty && scope !== 'pages';
  const showQuick  = empty && scope === 'all' && QUICK_ROUTES.length > 0;

  const guideRows = [
    { key: 'people',   Icon: Users,        tone: 'green',  label: tr('search.people') || 'People',    sub: 'Find friends by their username' },
    { key: 'pages',    Icon: LayoutGrid,   tone: 'purple', get label() { return uiText("Pages & features"); },                  sub: 'Lessons, practice, school, settings…' },
    { key: 'messages', Icon: MessageSquare,tone: 'blue',   label: tr('search.messages') || 'Messages',sub: 'Words from any of your chats' },
  ];

  const quickLinks = useMemo(
    () => QUICK_ROUTES.map((r) => SEARCH_INDEX.find((e) => e.to === r)).filter(Boolean),
    []
  );

  // Flat list for keyboard nav — matches visual order.
  const flat = useMemo(() => {
    const out = [];
    if (showRecent) for (const r of recent) out.push({ kind: 'recent', data: r });
    if (showGuide)  for (const g of guideRows) out.push({ kind: 'guide', data: g });
    if (showQuick)  for (const q of quickLinks) out.push({ kind: 'nav', data: q });
    if (empty && scope === 'pages') for (const p of navResults) out.push({ kind: 'nav', data: p });
    if (hasPeople)   for (const u of (preview ? people.slice(0, PREVIEW) : people)) out.push({ kind: 'person', data: u });
    if (hasPages)    for (const n of (preview ? navResults.slice(0, PREVIEW) : navResults)) out.push({ kind: 'nav', data: n });
    if (hasMessages) for (const m of (preview ? messages.slice(0, PREVIEW) : messages)) out.push({ kind: 'message', data: m });
    return out;
  }, [showRecent, recent, showGuide, showQuick, quickLinks, empty, scope,
      navResults, hasPeople, people, hasPages, hasMessages, messages, preview]);

  const activeItem = flat[highlighted];

  const goToItem = (item) => {
    if (!item) return;
    if (item.kind === 'recent' || item.kind === 'person') {
      addRecent({ id: item.data.id, username: item.data.username });
      nav(`/u/${item.data.id}`);
    } else if (item.kind === 'message') {
      nav(`/chat/${item.data.conversationId}`);
    } else if (item.kind === 'guide') {
      setScope(item.data.key);
      setHighlighted(0);
      inputRef.current?.focus();
      return;
    } else {
      nav(item.data.to);
    }
    onClose();
  };

  const addRecent = (u) => {
    const next = [u, ...recent.filter((r) => r.id !== u.id)].slice(0, MAX_RECENT);
    setRecent(next); saveRecent(recentKey, next);
  };
  const removeRecent = (id) => {
    const next = recent.filter((r) => r.id !== id);
    setRecent(next); saveRecent(recentKey, next);
  };
  const clearRecent = () => {
    setRecent([]);
    try { localStorage.removeItem(recentKey); } catch {}
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlighted((h) => Math.min(h + 1, Math.max(flat.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlighted((h) => Math.max(h - 1, 0));
    } else if (e.key === 'Enter' && activeItem) {
      e.preventDefault();
      goToItem(activeItem);
    }
  };

  if (!open) return null;

  const idxOf = (pred) => flat.findIndex(pred);
  const isEmpty =
    !showRecent && !showGuide && !showQuick && !hasPeople && !hasPages && !hasMessages
    && !(empty && scope === 'pages' && navResults.length > 0);

  return (
    <div
      className="fixed inset-0 z-[9999] bg-zinc-900/50 backdrop-blur-sm flex items-start justify-center pt-16 md:pt-24 px-3 md:px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-surface rounded-[22px] shadow-2xl overflow-hidden border border-line"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Input */}
        <div className="flex items-center gap-3 px-4 h-14 border-b border-line">
          <Search size={18} className="text-mute shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setHighlighted(0); }}
            onKeyDown={onKeyDown}
            placeholder={tr('search.placeholder') || 'Search…'}
            autoComplete="off"
            spellCheck={false}
            className="flex-1 bg-transparent text-[15px] text-ink placeholder:text-mute outline-none"
          />
          {loading && (
            <div className="w-4 h-4 border-2 border-line border-t-pine rounded-full animate-spin" />
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('search.closeSearch') || 'Close search'}
            className="p-1.5 rounded-md text-mute hover:bg-raised transition"
          >
            <X size={16} />
          </button>
        </div>

        {/* Scope chips */}
        <div className="border-b border-line px-3 py-2 overflow-x-auto whitespace-nowrap
                        [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {SCOPES.map((s) => (
            <ScopeChip
              key={s.key}
              label={tr(s.labelKey) || s.fallback}
              Icon={s.Icon}
              selected={scope === s.key}
              onClick={() => { setScope(s.key); setHighlighted(0); inputRef.current?.focus(); }}
            />
          ))}
        </div>

        {/* Results */}
        <div className="max-h-[62vh] overflow-y-auto px-3 py-3 space-y-4">
          {isEmpty ? (
            <div className="px-4 py-12 text-center">
              <p className="text-sm text-slate">
                {trimmed.length > 0
                  ? `${tr('search.noResults') || 'No results for'} "${trimmed}"`
                  : (tr('search.typeToSearch') || 'Type to search')}
              </p>
            </div>
          ) : (
            <>
              {/* Recent people (idle) */}
              {showRecent && (
                <div className="space-y-2">
                  <Header title={tr('search.recent') || 'Recent'}
                          action={tr('search.clear') || 'Clear'}
                          onAction={clearRecent} />
                  <div className="flex gap-3 px-1.5 overflow-x-auto pb-1
                                  [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {recent.map((u) => (
                      <RecentAvatar
                        key={u.id}
                        username={u.username}
                        onTap={() => goToItem({ kind: 'recent', data: u })}
                        onRemove={() => removeRecent(u.id)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Guide (idle) */}
              {showGuide && (
                <div className="space-y-2">
                  <Header title={empty
                    ? (tr('search.whatYouCanSearch') || 'What you can search')
                    : (tr('search.tip') || 'Tip')} />
                  <Card>
                    {guideRows
                      .filter((g) => scope === 'all' || scope === g.key)
                      .map((g, i) => {
                        const idx = idxOf((x) => x.kind === 'guide' && x.data.key === g.key);
                        return (
                          <Row
                            key={g.key}
                            first={i === 0}
                            active={idx === highlighted}
                            onMouseEnter={() => idx >= 0 && setHighlighted(idx)}
                            onClick={() => goToItem({ kind: 'guide', data: g })}
                            leading={<IconTile tone={g.tone}><g.Icon size={16} /></IconTile>}
                            title={g.label}
                            subtitle={g.sub}
                            trailing={scope === 'all' ? <ChevronRight size={16} className="text-mute" /> : null}
                          />
                        );
                      })}
                  </Card>
                </div>
              )}

              {/* Quick links (idle, all scope) */}
              {showQuick && (
                <div className="space-y-2">
                  <Header title={tr('search.quickLinks') || 'Quick links'} />
                  <div className="flex flex-wrap gap-2 px-1">
                    {quickLinks.map((e) => (
                      <button
                        key={e.to}
                        onClick={() => { nav(e.to); onClose(); }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full
                                   bg-surface border border-line text-sm text-ink font-semibold
                                   hover:bg-raised transition"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-pine" />
                        {tr(e.label)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* People results */}
              {hasPeople && (
                <div className="space-y-2">
                  <Header
                    title={tr('search.people') || 'People'}
                    count={people.length}
                    action={preview && people.length > PREVIEW ? (tr('search.seeAll') || 'See all') : null}
                    onAction={() => { setScope('people'); setHighlighted(0); }}
                  />
                  <Card>
                    {(preview ? people.slice(0, PREVIEW) : people).map((u, i) => {
                      const idx = idxOf((x) => x.kind === 'person' && x.data.id === u.id);
                      return (
                        <Row
                          key={u.id}
                          first={i === 0}
                          active={idx === highlighted}
                          onMouseEnter={() => idx >= 0 && setHighlighted(idx)}
                          onClick={() => goToItem({ kind: 'person', data: u })}
                          leading={<AvatarBubble name={u.username} size={40} />}
                          title={<Highlight text={`@${u.username}`} query={query} />}
                          trailing={u.isFriend ? (
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                                  style={{ backgroundColor: hexRgba(TONE.green, 0.12), color: TONE.green }}>
                              {tr('auto.friends')}
                            </span>
                          ) : <ChevronRight size={16} className="text-mute" />}
                        />
                      );
                    })}
                  </Card>
                </div>
              )}

              {/* Pages results */}
              {hasPages && (
                <div className="space-y-2">
                  <Header
                    title={tr('search.pages') || 'Pages'}
                    count={navResults.length}
                    action={preview && navResults.length > PREVIEW ? (tr('search.seeAll') || 'See all') : null}
                    onAction={() => { setScope('pages'); setHighlighted(0); }}
                  />
                  <Card>
                    {(preview ? navResults.slice(0, PREVIEW) : navResults).map((item, i) => {
                      const idx = idxOf((x) => x.kind === 'nav' && x.data.to === item.to);
                      return (
                        <Row
                          key={`${item.to}-${i}`}
                          first={i === 0}
                          active={idx === highlighted}
                          onMouseEnter={() => idx >= 0 && setHighlighted(idx)}
                          onClick={() => goToItem({ kind: 'nav', data: item })}
                          leading={<IconTile tone="pine">{(() => {
                            const I = routeIcon(item.to); return <I size={16} />;
                          })()}</IconTile>}
                          title={<Highlight text={tr(item.label)} query={query} />}
                          subtitle={tr(item.section)}
                          trailing={<ChevronRight size={16} className="text-mute" />}
                        />
                      );
                    })}
                  </Card>
                </div>
              )}

              {/* Messages results */}
              {hasMessages && (
                <div className="space-y-2">
                  <Header
                    title={tr('search.messages') || 'Messages'}
                    count={messages.length}
                    action={preview && messages.length > PREVIEW ? (tr('search.seeAll') || 'See all') : null}
                    onAction={() => { setScope('messages'); setHighlighted(0); }}
                  />
                  <Card>
                    {(preview ? messages.slice(0, PREVIEW) : messages).map((m, i) => {
                      const idx = idxOf((x) => x.kind === 'message' && x.data.id === m.id);
                      const title = m.conversationTitle || m.senderUsername || 'Chat';
                      return (
                        <Row
                          key={m.id}
                          first={i === 0}
                          active={idx === highlighted}
                          onMouseEnter={() => idx >= 0 && setHighlighted(idx)}
                          onClick={() => goToItem({ kind: 'message', data: m })}
                          leading={<AvatarBubble name={title} size={40} />}
                          title={title}
                          subtitle={<Highlight text={m.body || m.attachmentType || 'Message'} query={query} maxLines={2} />}
                        />
                      );
                    })}
                  </Card>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 border-t border-line flex items-center justify-between text-[11px] text-mute">
          <span className="flex items-center gap-3">
            <span><kbd className="px-1 border border-line rounded text-[10px]">↑↓</kbd>{uiText(" navigate")}</span>
            <span><kbd className="px-1 border border-line rounded text-[10px] inline-flex items-center"><CornerDownLeft size={9} /></kbd>{uiText(" open")}</span>
            <span><kbd className="px-1 border border-line rounded text-[10px]">{uiText("esc")}</kbd>{uiText(" close")}</span>
          </span>
          <span>{flat.length}{uiText(" result")}{flat.length !== 1 ? uiText("s") : ''}</span>
        </div>
      </div>
    </div>
  );
}

// ── Pieces ────────────────────────────────────────────────────────────

function Header({ title, count = 0, action, onAction }) {
  return (
    <div className="flex items-center px-1.5 h-8">
      <span className="text-xs font-bold text-slate">{title}</span>
      {count > 0 && <span className="ml-1.5 text-[11px] text-mute font-bold">{count}</span>}
      <span className="flex-1" />
      {action && onAction && (
        <button onClick={onAction}
                className="text-xs font-bold text-pine hover:underline">
          {action}
        </button>
      )}
    </div>
  );
}

function Card({ children }) {
  return (
    <div className="bg-surface rounded-[18px] border border-line overflow-hidden">
      {children}
    </div>
  );
}

function Row({ first, active, onMouseEnter, onClick, leading, title, subtitle, trailing }) {
  return (
    <button
      type="button"
      onMouseEnter={onMouseEnter}
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-start transition-colors
                  ${!first ? 'border-t border-line' : ''}
                  ${active ? 'bg-pine/[0.08]' : 'hover:bg-raised'}`}
    >
      {leading && <span className="shrink-0">{leading}</span>}
      <span className="flex-1 min-w-0">
        <span className="block text-sm text-ink font-semibold truncate">{title}</span>
        {subtitle && <span className="block text-xs text-slate truncate mt-0.5">{subtitle}</span>}
      </span>
      {trailing && <span className="shrink-0">{trailing}</span>}
    </button>
  );
}

function IconTile({ tone = 'pine', size = 36, children }) {
  const color = tone === 'pine' ? 'var(--c-pine)' : (TONE[tone] || TONE.gray);
  const bg = tone === 'pine'
    ? 'rgb(var(--c-pine) / 0.12)'
    : hexRgba(color, 0.14);
  return (
    <div
      className="flex items-center justify-center shrink-0"
      style={{
        width: size, height: size, backgroundColor: bg, color,
        borderRadius: size * 0.3,
      }}
    >
      {children}
    </div>
  );
}

function AvatarBubble({ name, size = 40 }) {
  const tone = avatarTone(name);
  const initial = (name || '?')[0].toUpperCase();
  return (
    <div
      className="rounded-full flex items-center justify-center font-bold text-white shrink-0"
      style={{
        width: size, height: size,
        background: `linear-gradient(to bottom, ${hexRgba(tone, 0.78)}, ${tone})`,
        fontSize: size * 0.42,
      }}
    >
      {initial}
    </div>
  );
}

function RecentAvatar({ username, onTap, onRemove }) {
  return (
    <div className="relative shrink-0" style={{ width: 66 }}>
      <button onClick={onTap} className="block mx-auto">
        <AvatarBubble name={username} size={56} />
      </button>
      <button
        onClick={(e) => { e.stopPropagation(); onRemove(); }}
        className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-mute text-paper
                   border-2 border-paper flex items-center justify-center hover:bg-ink transition"
        aria-label={uiText("Remove")}
      >
        <X size={10} />
      </button>
      <div className="mt-1.5 text-xs font-semibold text-ink text-center truncate">
        {username}
      </div>
    </div>
  );
}

function ScopeChip({ label, Icon, selected, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 mr-2 h-8 px-3 rounded-full text-sm font-bold border transition
                  ${selected
                    ? 'bg-pine text-white border-pine'
                    : 'bg-surface text-ink border-line hover:bg-raised'}`}
    >
      <Icon size={14} className={selected ? 'text-white' : 'text-mute'} />
      <span>{label}</span>
    </button>
  );
}

function Highlight({ text, query, maxLines = 1 }) {
  const q = (query || '').trim();
  const s = String(text || '');
  const i = q ? s.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (i < 0) return <span className="truncate inline-block max-w-full">{s}</span>;
  return (
    <span className="truncate inline-block max-w-full">
      {s.slice(0, i)}
      <span className="text-pine font-extrabold">{s.slice(i, i + q.length)}</span>
      {s.slice(i + q.length)}
    </span>
  );
}
