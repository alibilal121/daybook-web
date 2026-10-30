import { uiText } from "../../lib/uiText.js";
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Star, MessageSquare } from 'lucide-react';
import api from '../../api/client';
import { toast } from 'react-toastify';
import ChatAvatar from '../../components/chat/ChatAvatar';
import { useLocale } from '../../contexts/LocaleContext';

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

export default function StarredMessages() {
  const { t } = useLocale();
  const nav = useNavigate();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const r = await api.get('/chat/starred');
      setRows(Array.isArray(r.data) ? r.data : []);
    } catch {
      toast.error(t('chat.failedLoadStarred'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const unstar = async (msg, e) => {
    e.stopPropagation();
    try {
      await api.post(`/chat/messages/${msg.id}/star`, { starred: false });
      setRows((prev) => prev.filter((m) => m.id !== msg.id));
      toast.success(t('chat.removedFromStarred'));
    } catch {
      toast.error(t('chat.failed'));
    }
  };

  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-20 border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-3xl items-center gap-3 px-4 sm:px-6">
          <button
            onClick={() => nav(-1)}
            aria-label={t('chat.back')}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate transition-colors hover:bg-raised hover:text-ink"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={2} />
          </button>
          <div className="flex-1">
            <h1 className="text-sm font-semibold text-ink">{t('chat.starredMessages')}</h1>
            <p className="text-xs text-slate">{rows.length}{uiText(" saved")}</p>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 py-4 sm:px-6">
        {loading ? (
          <div className="space-y-2">
            {[1,2,3].map(i => (
              <div key={i} className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3.5">
                <div className="h-10 w-10 animate-pulse rounded-full bg-line/70" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-1/3 animate-pulse rounded bg-line/70" />
                  <div className="h-3 w-3/4 animate-pulse rounded bg-line/70" />
                </div>
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface px-6 py-16 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-raised">
              <Star className="h-6 w-6 text-mute" strokeWidth={1.75} />
            </div>
            <p className="text-sm font-medium text-ink">{t('chat.noStarredMessages')}</p>
            <p className="mt-1 max-w-xs text-xs text-slate">{uiText("Star messages in any chat to save them here.")}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {rows.map((m) => (
              <button
                key={m.id}
                onClick={() => nav(`/chat/${m.conversationId}?messageId=${m.id}`)}
                className="group flex w-full items-start gap-3 rounded-xl border border-line bg-surface p-3.5 text-left transition-all hover:border-line hover:shadow-sm"
              >
                <ChatAvatar
                  name={m.conversationTitle || m.senderUsername || 'Chat'}
                  type={m.conversationType === 'group' ? 'group' : 'direct'}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate text-sm font-semibold text-ink">
                        {m.conversationTitle || m.senderUsername || 'Chat'}
                      </span>
                      <span className="shrink-0 text-xs text-mute">· {m.senderUsername}</span>
                    </div>
                    <span className="shrink-0 text-[11px] tabular-nums text-mute">
                      {timeAgo(m.createdAt)}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 break-words text-xs text-slate [overflow-wrap:anywhere]">
                    {m.body || (m.attachmentType === 'image' ? uiText("📷 Photo")
                      : m.attachmentType === 'audio' ? uiText("🎤 Voice message")
                      : m.attachmentType === 'result' ? uiText("🏆 Shared result")
                      : uiText("📎 Attachment"))}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => unstar(m, e)}
                  aria-label={t('chat.unstar')}
                  className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-amber-500 opacity-0 transition-opacity hover:bg-amber-50 group-hover:opacity-100"
                >
                  <Star className="h-3.5 w-3.5" fill="currentColor" />
                </button>
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
