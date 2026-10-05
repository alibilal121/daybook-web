import { uiText } from "../../lib/uiText.js";
// SearchPalette.jsx — Ctrl+K / Cmd+K overlay.
// Searches: static nav index + users (API) + messages (API) + recent users.

import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, CornerDownLeft, Users, MessageSquare, Trash2 } from 'lucide-react';
import api from '../../api/client';
import { SEARCH_INDEX } from './searchIndex';
import { useLocale } from '../../contexts/LocaleContext';
import { useAuth } from '../../contexts/AuthContext';

const RECENT_KEY_BASE = 'search_recent_users_v1';
const recentKeyFor = (userId) => `${RECENT_KEY_BASE}_${userId ?? 'anon'}`;
const MAX_RECENT = 10;

function loadRecent(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function saveRecent(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list.slice(0, MAX_RECENT)));
  } catch {}
}

export default function SearchPalette({ open, onClose }) {
  const { t: tr } = useLocale();
  const { user } = useAuth();
  const recentKey = recentKeyFor(user?.id);
  const nav = useNavigate();
  const [query, setQuery] = useState('');
  const [highlighted, setHighlighted] = useState(0);
  const [recent, setRecent] = useState([]);
  const [people, setPeople] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const debounceRef = useRef(null);
  const seqRef = useRef(0);

  // Load recent on mount
  useEffect(() => {
    setRecent(loadRecent(recentKey));
  }, []);

  // Reset on open + focus input
  useEffect(() => {
    if (open) {
      setQuery('');
      setHighlighted(0);
      setPeople([]);
      setMessages([]);
      setRecent(loadRecent(recentKey));
      const t = setTimeout(() => inputRef.current?.focus(), 30);
      return () => clearTimeout(t);
    }
  }, [open]);

  // Escape closes
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); onClose(); } };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Debounced API search
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const q = query.trim();
    if (q.length < 2) {
      setPeople([]);
      setMessages([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    debounceRef.current = setTimeout(async () => {
      const seq = ++seqRef.current;
      try {
        const [peopleRes, chatRes] = await Promise.allSettled([
          api.get(`/social/search?q=${encodeURIComponent(q)}`),
          api.get(`/chat/search?q=${encodeURIComponent(q)}&limit=50`),
        ]);
        if (seq !== seqRef.current) return;
        setPeople(peopleRes.status === 'fulfilled' ? (peopleRes.value.data || []) : []);
        setMessages(chatRes.status === 'fulfilled' ? (chatRes.value.data || []) : []);
      } finally {
        if (seq === seqRef.current) setLoading(false);
      }
    }, 350);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query]);

  // Navigation results (static index, filtered)
  const navResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SEARCH_INDEX;
    return SEARCH_INDEX.filter((item) => {
      const hay = `${tr(item.label)} ${tr(item.section)} ${item.keywords || ''} ${item.to}`.toLowerCase();
      return hay.includes(q);
    });
  }, [query, tr]);

  const showRecent = query.trim().length === 0 && recent.length > 0;
  const showPeople = query.trim().length >= 2 && people.length > 0;
  const showMessages = query.trim().length >= 2 && messages.length > 0;
  const showNav = navResults.length > 0;

  // Flat list for keyboard navigation — order matches visual order
  const flat = useMemo(() => {
    const out = [];
    if (showRecent) for (const r of recent) out.push({ kind: 'recent', data: r });
    if (showPeople) for (const u of people) out.push({ kind: 'person', data: u });
    if (showMessages) for (const m of messages) out.push({ kind: 'message', data: m });
    if (showNav) for (const n of navResults) out.push({ kind: 'nav', data: n });
    return out;
  }, [showRecent, recent, showPeople, people, showMessages, messages, showNav, navResults]);

  const activeItem = flat[highlighted];

  const goToItem = (item) => {
    if (!item) return;
    if (item.kind === 'recent' || item.kind === 'person') {
      const u = item.data;
      addRecent({ id: u.id, username: u.username });
      nav(`/u/${u.id}`);
    } else if (item.kind === 'message') {
      nav(`/chat/${item.data.conversationId}`);
    } else {
      nav(item.data.to);
    }
    onClose();
  };

  const addRecent = (user) => {
    const next = [{ ...user }, ...recent.filter((r) => r.id !== user.id)].slice(0, MAX_RECENT);
    setRecent(next);
    saveRecent(recentKey, next);
  };

  const removeRecent = (userId) => {
    const next = recent.filter((r) => r.id !== userId);
    setRecent(next);
    saveRecent(recentKey, next);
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

  // Helper: compute flat index for a rendered item
  const idxOf = (predicate) => flat.findIndex(predicate);

  const isEmpty =
    !showRecent && !showPeople && !showMessages && !showNav;

  return (
    <div
      className="fixed inset-0 z-[9999] bg-zinc-900/50 backdrop-blur-sm flex items-start justify-center pt-20 md:pt-24 px-3 md:px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Input */}
        <div className="flex items-center gap-3 px-4 h-14 border-b border-zinc-200 dark:border-zinc-800">
          <Search size={18} className="text-zinc-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setHighlighted(0); }}
            onKeyDown={onKeyDown}
            placeholder={tr('search.placeholder')}
            autoComplete="off"
            spellCheck={false}
            className="flex-1 bg-transparent text-[15px] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 outline-none"
          />
          {loading && (
            <div className="w-4 h-4 border-2 border-zinc-200 border-t-emerald-600 rounded-full animate-spin" />
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('search.closeSearch')}
            className="p-1.5 rounded-md text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
          >
            <X size={16} />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[60vh] overflow-y-auto py-2">
          {isEmpty ? (
            <div className="px-4 py-12 text-center">
              <p className="text-sm text-zinc-500">
                {query.trim().length > 0
                  ? `${tr('search.noResults') || 'No results for'} "${query.trim()}"`
                  : (tr('search.typeToSearch') || 'Type to search')}
              </p>
            </div>
          ) : (
            <>
              {/* RECENT */}
              {showRecent && (
                <Section
                  label={tr('search.recent') || 'Recent'}
                  right={
                    <button
                      onClick={clearRecent}
                      className="text-[10px] text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition flex items-center gap-1"
                    >
                      <Trash2 size={10} /> {tr('search.clearRecent') || 'Clear'}
                    </button>
                  }
                >
                  {recent.map((u) => {
                    const idx = idxOf((x) => x.kind === 'recent' && x.data.id === u.id);
                    return (
                      <ResultRow
                        key={`recent-${u.id}`}
                        icon={<Users size={14} className="text-zinc-400" />}
                        label={`@${u.username}`}
                        active={idx === highlighted}
                        onMouseEnter={() => idx >= 0 && setHighlighted(idx)}
                        onClick={() => goToItem({ kind: 'recent', data: u })}
                        onRemove={() => removeRecent(u.id)}
                      />
                    );
                  })}
                </Section>
              )}

              {/* PEOPLE */}
              {showPeople && (
                <Section label={tr('search.people') || 'People'}>
                  {people.map((u) => {
                    const idx = idxOf((x) => x.kind === 'person' && x.data.id === u.id);
                    return (
                      <ResultRow
                        key={`person-${u.id}`}
                        icon={<Users size={14} className="text-emerald-600" />}
                        label={`@${u.username}`}
                        right={u.isFriend ? tr('auto.friends') : u.alreadyRequested ? tr('auto.request_sent') : null}
                        active={idx === highlighted}
                        onMouseEnter={() => idx >= 0 && setHighlighted(idx)}
                        onClick={() => goToItem({ kind: 'person', data: u })}
                      />
                    );
                  })}
                </Section>
              )}

              {/* MESSAGES */}
              {showMessages && (
                <Section label={tr('search.messages') || 'Messages'}>
                  {messages.map((m) => {
                    const idx = idxOf((x) => x.kind === 'message' && x.data.id === m.id);
                    const title = m.conversationTitle || m.senderUsername || 'Chat';
                    return (
                      <ResultRow
                        key={`msg-${m.id}`}
                        icon={<MessageSquare size={14} className="text-sky-600" />}
                        label={m.body ? m.body.slice(0, 60) : (m.attachmentType || 'Message')}
                        sub={title}
                        active={idx === highlighted}
                        onMouseEnter={() => idx >= 0 && setHighlighted(idx)}
                        onClick={() => goToItem({ kind: 'message', data: m })}
                      />
                    );
                  })}
                </Section>
              )}

              {/* NAVIGATION */}
              {showNav && (
                <Section
                  label={
                    showRecent || showPeople || showMessages
                      ? (tr('search.navigation') || 'Navigation')
                      : null
                  }
                >
                  {navResults.map((item, i) => {
                    const idx = idxOf((x) => x.kind === 'nav' && x.data.to === item.to);
                    return (
                      <ResultRow
                        key={`nav-${item.to}-${i}`}
                        label={tr(item.label)}
                        right={tr(item.section)}
                        active={idx === highlighted}
                        onMouseEnter={() => idx >= 0 && setHighlighted(idx)}
                        onClick={() => goToItem({ kind: 'nav', data: item })}
                      />
                    );
                  })}
                </Section>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-[11px] text-zinc-400 dark:text-zinc-500">
          <span className="flex items-center gap-3">
            <span><kbd className="px-1 border border-zinc-300 dark:border-zinc-700 rounded text-[10px]">↑↓</kbd>{uiText(" navigate")}</span>
            <span><kbd className="px-1 border border-zinc-300 dark:border-zinc-700 rounded text-[10px] inline-flex items-center"><CornerDownLeft size={9} /></kbd>{uiText(" open")}</span>
            <span><kbd className="px-1 border border-zinc-300 dark:border-zinc-700 rounded text-[10px]">{uiText("esc")}</kbd>{uiText(" close")}</span>
          </span>
          <span>{flat.length}{uiText(" result")}{flat.length !== 1 ? uiText("s") : ''}</span>
        </div>
      </div>
    </div>
  );
}

function Section({ label, right, children }) {
  return (
    <div className="mb-2">
      {label && (
        <div className="px-4 pt-2 pb-1 flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
            {label}
          </span>
          {right}
        </div>
      )}
      <ul>{children}</ul>
    </div>
  );
}

function ResultRow({ icon, label, sub, right, active, onMouseEnter, onClick, onRemove }) {
  return (
    <li className="relative">
      <button
        type="button"
        onMouseEnter={onMouseEnter}
        onClick={onClick}
        className={`w-full flex items-center gap-3 px-4 py-2.5 pe-10 text-start text-[14px] transition ${
          active
            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100'
            : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
        }`}
      >
        {icon && <span className="shrink-0">{icon}</span>}
        <span className="flex-1 truncate">
          {label}
          {sub && <span className="text-[11px] text-zinc-400 ml-2">· {sub}</span>}
        </span>
        {right && (
          <span className="text-[10px] text-zinc-400 dark:text-zinc-500 font-medium shrink-0">
            {right}
          </span>
        )}
      </button>
      {onRemove && (
        <button
          type="button"
          onMouseEnter={onMouseEnter}
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          className="absolute end-2 top-1/2 -translate-y-1/2 p-1.5 rounded text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-200 transition"
          title={uiText("Remove")}
        >
          <X size={14} />
        </button>
      )}
    </li>
  );
}
