import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, X } from 'lucide-react';
import api from '../../api/client';
import { toast } from 'react-toastify';
import ChatAvatar from '../../components/chat/ChatAvatar';
import { useLocale } from '../../contexts/LocaleContext';

const MIN_QUERY = 2;

function highlight(text, query) {
  if (!text || !query) return text;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return text;
  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + query.length);
  const after = text.slice(idx + query.length);
  return (
    <>
      {before}
      <mark className="rounded bg-amber-100 px-0.5 text-amber-900">{match}</mark>
      {after}
    </>
  );
}

function timeAgo(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m`;
  if (diffMin < 1440) return `${Math.floor(diffMin / 60)}h`;
  if (diffMin < 10080) return `${Math.floor(diffMin / 1440)}d`;
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export default function ChatSearch() {
  const { t } = useLocale();
  const nav = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const debounceRef = useRef(null);

  useEffect(() => {
    const q = query.trim();
    if (q.length < MIN_QUERY) {
      setResults([]);
      setSearched(false);
      return undefined;
    }
    setLoading(true);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const r = await api.get('/chat/search', { params: { q, limit: 60 } });
        setResults(Array.isArray(r.data) ? r.data : []);
        setSearched(true);
      } catch {
        toast.error(t('chat.searchFailed'));
      } finally {
        setLoading(false);
      }
    }, 350);
    return () => clearTimeout(debounceRef.current);
  }, [query]);

  const openResult = (msg) => {
    nav(`/chat/${msg.conversationId}?messageId=${msg.id}`);
  };

  return (
    <div className="min-h-screen bg-zinc-50">
      <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white">
        <div className="mx-auto flex h-16 max-w-3xl items-center gap-3 px-4 sm:px-6">
          <button
            onClick={() => nav(-1)}
            aria-label={t('chat.back')}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={2} />
          </button>

          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('chat.searchPlaceholder')}
              autoFocus
              className="h-10 w-full rounded-lg border border-zinc-200 bg-white pl-9 pr-9 text-sm text-zinc-900 placeholder:text-zinc-400 transition-colors focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={t('chat.clear')}
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 py-4 sm:px-6">
        {query.trim().length < MIN_QUERY && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100">
              <Search className="h-6 w-6 text-zinc-400" strokeWidth={1.75} />
            </div>
            <p className="text-sm font-medium text-zinc-800">{t('chat.searchYourMessages')}</p>
            <p className="mt-1 max-w-xs text-xs text-zinc-500">
              Type at least {MIN_QUERY} characters to find messages across all your conversations.
            </p>
          </div>
        )}

        {loading && query.trim().length >= MIN_QUERY && (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-3.5">
                <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-zinc-200/70" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-1/3 animate-pulse rounded bg-zinc-200/70" />
                  <div className="h-3 w-3/4 animate-pulse rounded bg-zinc-200/70" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && searched && results.length === 0 && (
          <div className="rounded-xl border border-zinc-200 bg-white px-6 py-12 text-center">
            <p className="text-sm font-medium text-zinc-800">{t('chat.noMessagesFound')}</p>
            <p className="mt-1 text-xs text-zinc-500">
              Nothing matches <span className="font-medium text-zinc-700">"{query}"</span>
            </p>
          </div>
        )}

        {!loading && results.length > 0 && (
          <>
            <div className="mb-3 px-1 text-xs font-medium text-zinc-500">
              {results.length} result{results.length === 1 ? '' : 's'}
            </div>
            <div className="space-y-2">
              {results.map((m) => (
                <button
                  key={m.id}
                  onClick={() => openResult(m)}
                  className="flex w-full items-start gap-3 rounded-xl border border-zinc-200 bg-white p-3.5 text-left transition-all hover:border-zinc-300 hover:shadow-sm"
                >
                  <ChatAvatar
                    name={m.conversationTitle || m.senderUsername || 'Chat'}
                    type={m.conversationType === 'group' ? 'group' : 'direct'}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-zinc-900">
                          {m.conversationTitle || m.senderUsername || 'Chat'}
                        </span>
                        <span className="shrink-0 text-xs text-zinc-400">
                          · {m.senderUsername}
                        </span>
                      </div>
                      <span className="shrink-0 text-[11px] tabular-nums text-zinc-400">
                        {timeAgo(m.createdAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 break-words text-xs text-zinc-600 [overflow-wrap:anywhere]">
                      {m.body ? highlight(m.body, query.trim()) : (
                        m.attachmentType === 'image' ? '📷 Photo'
                        : m.attachmentType === 'audio' ? '🎤 Voice message'
                        : m.attachmentType === 'result' ? '🏆 Shared result'
                        : '📎 Attachment'
                      )}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
