import { uiText } from "../../lib/uiText.js";
import { useEffect, useMemo, useState } from 'react';
import { useLocale } from '../../contexts/LocaleContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ArrowLeft, Search, Users, UserPlus, MessageCircle } from 'lucide-react';
import api from '../../api/client';
import { useChat } from '../../contexts/ChatContext';
import { ChatAvatar } from '../../components/chat/ChatAvatar';
import { Shimmer } from '../../components/ui/Shimmer';

export default function NewChat() {
  const { t } = useLocale();
  const nav = useNavigate();
  const { createConversation } = useChat();
  const [friends, setFriends] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    api.get('/social/friends')
      .then(r => setFriends(r.data || []))
      .catch(() => toast.error(t('chat.loadFriendsFailed')))
      .finally(() => setLoading(false));
  }, [t]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return friends;
    return friends.filter(f => f.username?.toLowerCase().includes(q));
  }, [friends, search]);

  const start = async (friend) => {
    if (starting) return;
    setStarting(true);
    try {
      const conv = await createConversation({
        type: 'direct',
        participantIds: [friend.id],
      });
      nav(`/chat/${conv.id}`, { replace: true });
    } catch (e) {
      toast.error(e.response?.data?.error || e.message || t('chat.failed'));
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper">
      <div className="mx-auto w-full max-w-2xl px-4 lg:px-6 py-6">

        {/* Header */}
        <div className="flex items-center gap-3 mb-5">
          <button
            onClick={() => nav(-1)}
            className="w-10 h-10 rounded-full flex items-center justify-center
                       text-ink hover:bg-surface active:scale-95 transition"
            aria-label={t('chat.back')}
          >
            <ArrowLeft size={20} strokeWidth={2.2} />
          </button>
          <div className="flex-1">
            <h1 className="text-xl font-extrabold text-ink tracking-tight">
              {t('auto.new_chat') || 'New chat'}
            </h1>
            <p className="text-xs text-slate font-semibold">
              {friends.length} {friends.length === 1 ? uiText("friend") : uiText("friends")}
            </p>
          </div>
          <button
            onClick={() => nav('/chat/group')}
            className="flex items-center gap-1.5 px-3 h-10 rounded-xl border-2 border-line
                       text-ink text-xs font-extrabold hover:bg-surface transition"
          >
            <Users size={14} strokeWidth={2.2} />
            {t('auto.new_group') || 'New group'}
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search
            size={16}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate pointer-events-none"
          />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={t('auto.search_friends') || 'Search friends…'}
            autoFocus
            className="w-full h-12 pl-11 pr-4 rounded-2xl border-2 border-line bg-surface
                       text-sm font-semibold text-ink placeholder:text-slate
                       focus:border-emerald-500 focus:outline-none transition"
          />
        </div>

        {/* Loading */}
        {loading && (
          <div className="space-y-2">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-surface rounded-2xl border-2 border-line p-4 flex items-center gap-3">
                <Shimmer className="w-12 h-12 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Shimmer className="h-3 w-1/3 rounded" />
                  <Shimmer className="h-3 w-1/2 rounded" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty */}
        {!loading && filtered.length === 0 && (
          <div className="bg-surface rounded-2xl border-2 border-line px-6 py-16 text-center">
            <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-4">
              <UserPlus size={28} className="text-emerald-500" />
            </div>
            <h2 className="text-base font-extrabold text-ink mb-1">
              {search
                ? (t('chat.noFriendsMatch') || 'No friends match')
                : (t('chat.noFriends') || 'No friends yet')}
            </h2>
            <p className="text-sm text-slate font-medium mb-6">
              {search
                ? uiText("Try a different search")
                : (t('chat.addFriendsToStart') || 'Add friends to start chatting')}
            </p>
            {!search && (
              <button
                onClick={() => nav('/social/friends')}
                className="inline-flex items-center gap-2 px-5 h-11 rounded-xl bg-emerald-600
                           text-white text-sm font-extrabold shadow-[0_3px_0_0_#047857]
                           hover:bg-emerald-700 active:translate-y-[3px] active:shadow-none transition"
              >
                <UserPlus size={16} strokeWidth={2.4} />
                {t('auto.find_friends') || 'Find friends'}
              </button>
            )}
          </div>
        )}

        {/* List */}
        {filtered.length > 0 && (
          <div className="space-y-2">
            {filtered.map(f => (
              <button
                key={f.id}
                onClick={() => start(f)}
                disabled={starting}
                className="w-full bg-surface rounded-2xl border-2 border-line p-4 flex items-center gap-3
                           hover:border-emerald-300 hover:bg-emerald-50/30 active:scale-[0.99] transition
                           text-left disabled:opacity-50"
              >
                <ChatAvatar name={f.username} type="direct" size={48} />
                <div className="flex-1 min-w-0">
                  <div className="text-[15px] font-extrabold text-ink truncate">
                    {f.username}
                  </div>
                  <div className="text-xs text-slate font-semibold mt-0.5 flex items-center gap-3">
                    <span>🔥 {f.streak || 0}</span>
                    <span>⭐ {f.totalXp || 0}</span>
                  </div>
                </div>
                <MessageCircle
                  size={18}
                  className="text-slate group-hover:text-emerald-600 transition shrink-0"
                />
              </button>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
