import { uiText } from "../../lib/uiText.js";
import { useEffect, useState } from 'react';
import { X, Search, Users, User as UserIcon } from 'lucide-react';
import api from '../../api/client';
import { toast } from 'react-toastify';
import ChatAvatar from './ChatAvatar';
import { useLocale } from '../../contexts/LocaleContext';

export default function ChatPickerSheet({ open, onClose, onSend }) {
  const { t } = useLocale();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    api.get('/chat/conversations')
      .then((r) => setConversations(Array.isArray(r.data) ? r.data : []))
      .catch(() => toast.error(t('chat.failedLoadChats')))
      .finally(() => setLoading(false));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape' && !busy) onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, busy, onClose]);

  if (!open) return null;

  const filtered = conversations.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const title = c.title || c.participants?.find((p) => !p.isMe)?.username || '';
    return title.toLowerCase().includes(q);
  });

  const pick = async (conv) => {
    setBusy(true);
    try {
      await onSend(conv);
      onClose();
    } catch (e) {
      toast.error(e.message || 'Failed to send');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-[70] bg-zinc-900/50"
        onClick={() => !busy && onClose()}
      />
      <div className="fixed inset-x-0 bottom-0 z-[75] flex max-h-[80vh] flex-col rounded-t-2xl border border-line bg-surface shadow-xl">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-ink">{t('chat.shareToChat')}</h2>
            <p className="mt-0.5 text-xs text-slate">{t('chat.pickConversation')}</p>
          </div>
          <button
            onClick={onClose}
            disabled={busy}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-mute transition-colors hover:bg-raised hover:text-ink disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </div>

        <div className="border-b border-line px-5 py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('chat.searchChats')}
              className="h-9 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-mute transition-colors focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto py-1">
          {loading ? (
            <div className="p-8 text-center text-sm text-mute">{uiText("Loading…")}</div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-sm text-mute">
              {conversations.length === 0 ? uiText("No chats yet — start one first") : uiText("No matches")}
            </div>
          ) : (
            filtered.map((c) => {
              const isGroup = c.type === 'group';
              const other = !isGroup ? c.participants?.find((p) => !p.isMe) : null;
              const title = c.title || other?.username || 'Chat';
              return (
                <button
                  key={c.id}
                  onClick={() => pick(c)}
                  disabled={busy}
                  className="flex w-full cursor-pointer items-center gap-3 px-5 py-2.5 text-left transition-colors hover:bg-paper disabled:opacity-50"
                >
                  <ChatAvatar name={title} type={isGroup ? 'group' : 'direct'} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-ink">{title}</div>
                    <div className="text-xs text-slate">
                      {isGroup ? `${c.participants?.length || 0} members` : uiText("Direct message")}
                    </div>
                  </div>
                  {isGroup ? (
                    <Users size={15} className="shrink-0 text-mute" />
                  ) : (
                    <UserIcon size={15} className="shrink-0 text-mute" />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </>
  );
}
