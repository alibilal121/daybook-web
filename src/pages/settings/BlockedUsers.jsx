import { uiText } from "../../lib/uiText.js";
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ShieldOff, UserX, ChevronRight, Shield } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import ChatAvatar from '../../components/chat/ChatAvatar';

export default function BlockedUsers() {
  const { t } = useLocale();
  const nav = useNavigate();

  const [blocks, setBlocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState({});

  useSetPageTitle({
    title: t('settings.blocked.title') || 'Blocked users',
    backTo: '/settings',
  });

  const load = () => {
    setLoading(true);
    api.get('/chat/blocks')
      .then(r => setBlocks(Array.isArray(r.data) ? r.data : []))
      .catch(() => setBlocks([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const unblock = async (user) => {
    const msg = t('settings.blocked.unblockConfirm') || 'Unblock this user?';
    if (!window.confirm(msg)) return;
    setBusy(b => ({ ...b, [user.id]: true }));
    try {
      await api.delete(`/chat/users/${user.id}/block`);
      setBlocks(list => list.filter(b => b.id !== user.id));
      toast.success(t('settings.blocked.unblocked') || 'User unblocked');
    } catch (e) {
      toast.error(e.response?.data?.error || t('chat.failed') || 'Failed');
    } finally {
      setBusy(b => ({ ...b, [user.id]: false }));
    }
  };

  return (
    <div className="flex h-full flex-col bg-paper dark:bg-[#0b141a]">
      <main className="flex-1 overflow-y-auto">
        <div className="w-full px-4 sm:px-6 lg:px-10 py-6 pb-24 max-w-[1200px] mx-auto">

          {/* ─── Hero ─── */}
          <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-6 text-white mb-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
                <ShieldOff size={22} />
              </div>
              <div className="text-[11px] font-semibold tracking-[0.15em] uppercase opacity-80">
                {t('settings.blocked.title') || 'Blocked users'}
              </div>
            </div>
            <h2 className="text-xl font-semibold tracking-tight mt-2">
              {t('settings.blocked.subtitle') || 'People you have blocked.'}
            </h2>
            {blocks.length > 0 && (
              <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white/15 px-3 py-1.5">
                <UserX size={13} />
                <span className="text-sm font-semibold tabular-nums">{blocks.length}</span>
                <span className="text-[10px] uppercase tracking-wider opacity-80">
                  {blocks.length === 1 ? uiText("user") : uiText("users")}
                </span>
              </div>
            )}
          </div>

          {/* ─── List ─── */}
          {loading ? (
            <div className="grid gap-2 sm:grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-20 bg-surface rounded-2xl border border-line dark:border-[#222d34] dark:bg-[#111b21] animate-pulse" />
              ))}
            </div>
          ) : blocks.length === 0 ? (
            <div className="rounded-2xl bg-surface border border-line dark:border-[#222d34] dark:bg-[#111b21] px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-[#202c33]">
                <Shield size={28} className="text-emerald-600 dark:text-[#00a884]" />
              </div>
              <div className="text-base font-bold text-ink dark:text-[#e9edef] mb-1">
                {t('settings.blocked.empty') || 'No blocked users'}
              </div>
              <div className="text-sm text-slate dark:text-[#8696a0]">
                {t('settings.blocked.emptyHint') || "You haven't blocked anyone yet."}
              </div>
            </div>
          ) : (
            <div className="grid gap-2 sm:grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3">
              {blocks.map(user => (
                <div
                  key={user.id}
                  className="flex items-center gap-3 rounded-2xl bg-surface border border-line p-4 transition hover:border-line hover:shadow-sm dark:border-[#222d34] dark:bg-[#111b21] dark:hover:border-[#2a3942]"
                >
                  <ChatAvatar name={user.username || '?'} type="direct" size="lg" src={user.avatar} />
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => nav(`/u/${user.id}`)}
                      className="flex w-full items-center gap-1 text-start"
                    >
                      <span className="truncate text-[15px] font-medium text-ink dark:text-[#e9edef]">
                        {user.username}
                      </span>
                      <ChevronRight size={14} className="shrink-0 text-mute dark:text-[#8696a0]" />
                    </button>
                    {user.blockedAt && (
                      <div className="mt-0.5 text-[11px] text-slate dark:text-[#8696a0]">
                        {(t('settings.blocked.blockedAt') || 'Blocked on {date}').replace('{date}', new Date(user.blockedAt).toLocaleDateString())}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={busy[user.id]}
                    onClick={() => unblock(user)}
                    className="shrink-0 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-paper disabled:opacity-50 dark:border-[#2a3942] dark:bg-[#202c33] dark:text-[#e9edef] dark:hover:bg-[#2a3942]"
                  >
                    {busy[user.id] ? '…' : (t('settings.blocked.unblock') || 'Unblock')}
                  </button>
                </div>
              ))}
            </div>
          )}

        </div>
      </main>
    </div>
  );
}
