import { useEffect, useState } from 'react';
import { X, Search, Check } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../../api/client';
import ChatAvatar from './ChatAvatar';
import { useLocale } from '../../contexts/LocaleContext';

// Bottom sheet for adding friends to an existing group (owner/admin only — enforced by the API).
export default function AddMembersSheet({ open, conversationId, existingIds = [], onClose, onAdded }) {
  const { t } = useLocale();
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(new Set());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSelected(new Set());
    setSearch('');
    setLoading(true);
    api.get('/social/friends')
      .then((r) => setFriends(Array.isArray(r.data) ? r.data : []))
      .catch(() => toast.error(t('chat.failed') || 'Failed'))
      .finally(() => setLoading(false));
  }, [open, t]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape' && !busy) onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, busy, onClose]);

  if (!open) return null;

  const existing = new Set(existingIds.map(Number));
  const q = search.trim().toLowerCase();
  const candidates = friends
    .filter((f) => !existing.has(Number(f.id)))
    .filter((f) => !q || f.username?.toLowerCase().includes(q));

  const toggle = (fid) => setSelected((prev) => {
    const next = new Set(prev);
    if (next.has(fid)) next.delete(fid); else next.add(fid);
    return next;
  });

  const submit = async () => {
    if (selected.size === 0) return;
    setBusy(true);
    try {
      const r = await api.post(`/chat/conversations/${conversationId}/add`, { userIds: Array.from(selected) });
      const results = r.data?.results || [];
      const added = results.filter((x) => x.ok).length;
      const failed = results.find((x) => !x.ok);
      if (added > 0) toast.success((t('chat.membersAdded') || '{n} added').replace('{n}', added));
      if (failed) toast.error(failed.error || t('chat.failed') || 'Failed');
      onAdded?.();
      onClose();
    } catch (e) {
      toast.error(e.response?.data?.error || t('chat.failed') || 'Failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-[70] bg-zinc-900/50" onClick={() => !busy && onClose()} />
      <div className="fixed inset-x-0 bottom-0 z-[75] mx-auto flex max-h-[80vh] max-w-lg flex-col rounded-t-2xl border border-zinc-200 bg-white shadow-xl dark:border-[#222d34] dark:bg-[#111b21]">
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4 dark:border-[#222d34]">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-[#e9edef]">
            {t('chat.menu.addParticipants') || 'Add participants'}
          </h2>
          <button
            onClick={onClose}
            disabled={busy}
            aria-label={t('common.close') || 'Close'}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-50 dark:hover:bg-[#202c33] dark:hover:text-[#e9edef]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="border-b border-zinc-200 px-5 py-3 dark:border-[#222d34]">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('auto.search_friends') || 'Search friends…'}
              className="h-9 w-full rounded-lg bg-zinc-100 ps-9 pe-3 text-sm text-zinc-900 placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-[#00a884] dark:bg-[#202c33] dark:text-[#e9edef] dark:placeholder:text-[#8696a0]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto py-1">
          {loading ? (
            <div className="p-8 text-center text-sm text-zinc-400">…</div>
          ) : candidates.length === 0 ? (
            <div className="p-12 text-center text-sm text-zinc-400 dark:text-[#8696a0]">
              {t('chat.noFriendsToAdd') || 'No friends left to add'}
            </div>
          ) : (
            candidates.map((f) => {
              const on = selected.has(f.id);
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => toggle(f.id)}
                  disabled={busy}
                  className="flex w-full items-center gap-3 px-5 py-2.5 text-start transition-colors hover:bg-zinc-50 disabled:opacity-50 dark:hover:bg-[#202c33]"
                >
                  <ChatAvatar name={f.username || '?'} type="direct" size="md" />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-zinc-900 dark:text-[#e9edef]">
                    {f.username}
                  </span>
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                    on ? 'border-[#00a884] bg-[#00a884]' : 'border-zinc-300 dark:border-[#8696a0]'
                  }`}>
                    {on && <Check size={12} strokeWidth={3} className="text-white" />}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="border-t border-zinc-200 px-5 py-3 dark:border-[#222d34]">
          <button
            type="button"
            onClick={submit}
            disabled={busy || selected.size === 0}
            className="h-10 w-full rounded-lg bg-[#00a884] text-sm font-semibold text-white transition-colors hover:bg-[#06cf9c] disabled:opacity-40"
          >
            {busy ? '…' : (t('chat.addSelected') || 'Add ({n})').replace('{n}', selected.size)}
          </button>
        </div>
      </div>
    </>
  );
}
