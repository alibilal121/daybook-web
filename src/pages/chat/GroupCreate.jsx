import { uiText } from "../../lib/uiText.js";
import { useEffect, useMemo, useState } from 'react';
import { useLocale } from '../../contexts/LocaleContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ArrowLeft, Users, Check, Search, X } from 'lucide-react';
import api from '../../api/client';
import { useChat } from '../../contexts/ChatContext';
import { ChatAvatar } from '../../components/chat/ChatAvatar';
import { Shimmer } from '../../components/ui/Shimmer';

export default function GroupCreate() {
  const { t } = useLocale();
  const nav = useNavigate();
  const { createConversation } = useChat();
  const [friends, setFriends] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [title, setTitle] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    api.get('/social/friends')
      .then(r => setFriends(r.data || []))
      .catch(() => toast.error(t('chat.loadGroupFailed')))
      .finally(() => setLoading(false));
  }, [t]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return friends;
    return friends.filter(f => f.username?.toLowerCase().includes(q));
  }, [friends, search]);

  const toggle = (id) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectedFriends = useMemo(
    () => friends.filter(f => selected.has(f.id)),
    [friends, selected]
  );

  const canCreate = title.trim().length > 0 && selected.size >= 1 && !creating;

  const create = async () => {
    if (!title.trim()) return toast.error(t('chat.groupNeedsName'));
    if (selected.size < 1) return toast.error(t('chat.pickAtLeastOne'));
    setCreating(true);
    try {
      const conv = await createConversation({
        type: 'group',
        title: title.trim(),
        participantIds: [...selected],
      });
      toast.success(t('chat.groupCreated'));
      nav(`/chat/${conv.id}`, { replace: true });
    } catch (e) {
      toast.error(e.response?.data?.error || t('chat.failed'));
    } finally {
      setCreating(false);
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
              {t('auto.new_group') || 'New group'}
            </h1>
            <p className="text-xs text-slate font-semibold">
              {selected.size}{uiText(" selected")}</p>
          </div>
          <button
            onClick={create}
            disabled={!canCreate}
            className="px-5 h-11 rounded-xl bg-emerald-600 text-white text-sm font-extrabold
                       shadow-[0_3px_0_0_#047857] hover:bg-emerald-700
                       active:translate-y-[3px] active:shadow-none transition
                       disabled:opacity-40 disabled:pointer-events-none"
          >
            {creating ? (t('chat.creating') || 'Creating…') : (t('chat.create') || 'Create')}
          </button>
        </div>

        {/* Group name */}
        <div className="bg-surface rounded-2xl border-2 border-line p-5 mb-4">
          <label className="block text-[11px] font-extrabold tracking-widest uppercase text-slate mb-2">
            {t('auto.group_name') || 'Group name'}
          </label>
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder={uiText("e.g. Study Squad")}
            maxLength={60}
            autoFocus
            className="w-full h-12 px-4 rounded-xl border-2 border-line bg-paper
                       text-sm font-semibold text-ink placeholder:text-slate
                       focus:border-emerald-500 focus:bg-surface focus:outline-none transition"
          />
          <div className="text-[10px] text-slate font-semibold mt-2 text-right tabular-nums">
            {title.length} / 60
          </div>
        </div>

        {/* Selected chips */}
        {selectedFriends.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {selectedFriends.map(f => (
              <div
                key={f.id}
                className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full
                           bg-emerald-50 border-2 border-emerald-200 text-xs font-extrabold text-emerald-800"
              >
                {f.username}
                <button
                  onClick={() => toggle(f.id)}
                  className="w-5 h-5 rounded-full hover:bg-emerald-100 flex items-center justify-center"
                  aria-label={t('common.remove')}
                >
                  <X size={11} strokeWidth={3} />
                </button>
              </div>
            ))}
          </div>
        )}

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
              <Users size={28} className="text-emerald-500" />
            </div>
            <p className="text-sm font-semibold text-slate">
              {search
                ? (t('chat.noMatches') || 'No matches')
                : (t('chat.addFriendsFirst') || 'Add friends first to create a group')}
            </p>
          </div>
        )}

        {/* Friends list */}
        {filtered.length > 0 && (
          <div className="space-y-2">
            {filtered.map(f => {
              const on = selected.has(f.id);
              return (
                <button
                  key={f.id}
                  onClick={() => toggle(f.id)}
                  className={`w-full rounded-2xl border-2 p-4 flex items-center gap-3
                             active:scale-[0.99] transition text-left ${
                    on
                      ? 'bg-emerald-50/40 border-emerald-300'
                      : 'bg-surface border-line hover:border-emerald-300 hover:bg-emerald-50/30'
                  }`}
                >
                  <ChatAvatar name={f.username} type="direct" size={44} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[15px] font-extrabold text-ink truncate">
                      {f.username}
                    </div>
                    <div className="text-xs text-slate font-semibold mt-0.5 flex items-center gap-3">
                      <span>🔥 {f.streak || 0}</span>
                      <span>⭐ {f.totalXp || 0}</span>
                    </div>
                  </div>
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition shrink-0 ${
                    on
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-line bg-surface'
                  }`}>
                    {on && <Check size={13} strokeWidth={3.2} />}
                  </div>
                </button>
              );
            })}
          </div>
        )}

      </div>
    </div>
  );
}
