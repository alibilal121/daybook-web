import { useEffect, useState } from 'react';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { useLocale } from '../../contexts/LocaleContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  Search, UserPlus, Check, X, MessageCircle, MoreHorizontal,
  Users, ChevronRight, Flame, Star, Gem, BarChart,
} from 'lucide-react';
import api from '../../api/client';
import { useChat } from '../../contexts/ChatContext';

export default function Friends() {
  const { t } = useLocale();
  const nav = useNavigate();
  const { createConversation } = useChat();
  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState({ incoming: [], outgoing: [] });
  const [search, setSearch] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('friends');

  useSetPageTitle({ title: t('auto.friends'), subtitle: `${friends.length} ${friends.length === 1 ? 'friend' : 'friends'}` });

  const load = async () => {
    setLoading(true);
    try {
      const [f, r] = await Promise.all([
        api.get('/social/friends'),
        api.get('/social/requests'),
      ]);
      setFriends(f.data || []);
      setRequests(r.data || { incoming: [], outgoing: [] });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  // Debounced search
  useEffect(() => {
    const t = setTimeout(async () => {
      if (search.trim().length < 2) {
        setResults([]);
        return;
      }
      setSearching(true);
      try {
        const r = await api.get(`/social/search?q=${encodeURIComponent(search)}`);
        setResults(r.data || []);
      } catch {}
      setSearching(false);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const sendRequest = async (userId) => {
    try {
      await api.post('/social/requests', { toUserId: userId });
      toast.success(t('social.requestSent'));
      setSearch('');
      setResults([]);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || t('social.failed'));
    }
  };

  const accept = async (id) => {
    try {
      await api.post(`/social/requests/${id}/accept`);
      toast.success(t('social.friendAdded'));
      load();
    } catch {
      toast.error(t('social.failed'));
    }
  };

  const reject = async (id) => {
    try {
      await api.post(`/social/requests/${id}/reject`);
      load();
    } catch {
      toast.error(t('social.failed'));
    }
  };

  const cancelRequest = async (id) => {
    try {
      await api.delete(`/social/requests/${id}`);
      load();
    } catch {
      toast.error(t('social.failed'));
    }
  };

  const openChat = async (friend) => {
    try {
      const conv = await createConversation({
        type: 'direct',
        participantIds: [friend.id],
      });
      nav(`/chat/${conv.id}`);
    } catch (err) {
      toast.error(err.response?.data?.error || t('social.failed'));
    }
  };

  const pendingCount = requests.incoming.length;

  return (
    <div className="h-full flex flex-col">
      {/* Header */}

      <main className="flex-1 overflow-y-auto">
        <div className="px-6 lg:px-8 py-6 pb-24 space-y-6">

          {/* ─── Hero ─── */}
          <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-6 text-white">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
                <Users size={22} />
              </div>
              <div className="text-[11px] font-semibold tracking-[0.15em] uppercase opacity-80">
                {t('auto.friends') || 'Friends'}
              </div>
            </div>
            <h2 className="text-xl font-semibold tracking-tight mt-2">
              {t('auto.friends_hub') || 'Your friends hub'}
            </h2>
            <p className="text-sm opacity-90 mt-1 max-w-md">
              {t('auto.friends_banner_desc') || 'Connect, chat and compare progress with your friends.'}
            </p>
            {friends.length > 0 && (
              <div className="mt-4 flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-2 rounded-xl bg-white/15 px-3 py-1.5">
                  <Users size={13} />
                  <span className="text-sm font-semibold">{friends.length}</span>
                  <span className="text-[10px] uppercase tracking-wider opacity-80">
                    {t('auto.friends') || 'Friends'}
                  </span>
                </div>
                {pendingCount > 0 && (
                  <div className="flex items-center gap-2 rounded-xl bg-white/15 px-3 py-1.5">
                    <UserPlus size={13} />
                    <span className="text-sm font-semibold">{pendingCount}</span>
                    <span className="text-[10px] uppercase tracking-wider opacity-80">
                      {t('auto.pending') || 'Pending'}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Tabs */}
          <div className="flex gap-1 bg-zinc-100 p-1 rounded-xl w-fit">
            <TabBtn active={activeTab === 'friends'} onClick={() => setActiveTab('friends')}>
              <Users size={15} strokeWidth={1.75} />{t('auto.friends')}</TabBtn>
            <TabBtn active={activeTab === 'requests'} onClick={() => setActiveTab('requests')}>
              <UserPlus size={15} strokeWidth={1.75} />
              Requests
              {pendingCount > 0 && (
                <span className="ml-1 bg-emerald-600 text-white text-[10px] font-bold rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center">
                  {pendingCount}
                </span>
              )}
            </TabBtn>
            <TabBtn active={activeTab === 'search'} onClick={() => setActiveTab('search')}>
              <Search size={15} strokeWidth={1.75} />{t('auto.add_friend')}</TabBtn>
          </div>

          {/* ═══ FRIENDS TAB ═══ */}
          {activeTab === 'friends' && (
            <div>
              {loading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="h-20 bg-white rounded-xl border border-zinc-200 animate-pulse" />
                  ))}
                </div>
              ) : friends.length === 0 ? (
                <EmptyState
                  icon={<Users size={48} className="text-zinc-300" />}
                  title={t('auto.no_friends_yet')}
                  subtitle={t('auto.add_friends_to_compare_progress_and_chat')}
                  action={
                    <button
                      onClick={() => setActiveTab('search')}
                      className="inline-flex items-center gap-2 px-4 h-10 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700"
                    >
                      <UserPlus size={16} strokeWidth={2} />{t('auto.find_friends')}</button>
                  }
                />
              ) : (
                <div className="bg-white rounded-xl border border-zinc-200 divide-y divide-zinc-100">
                  {friends.map(f => (
                    <FriendRow key={f.id} friend={f} onChat={() => openChat(f)} onCompare={() => nav(`/social/compare/${f.id}`)} onProfile={() => nav(`/u/${f.id}`)} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ═══ REQUESTS TAB ═══ */}
          {activeTab === 'requests' && (
            <div className="space-y-6">
              {/* Incoming */}
              <div>
                <h3 className="text-xs font-medium tracking-[0.15em] uppercase text-zinc-400 mb-3">
                  Incoming ({requests.incoming.length})
                </h3>
                {requests.incoming.length === 0 ? (
                  <div className="bg-white rounded-xl border border-zinc-200 px-5 py-10 text-center">
                    <p className="text-sm text-zinc-500">{t('social.noIncoming')}</p>
                  </div>
                ) : (
                  <div className="bg-white rounded-xl border border-zinc-200 divide-y divide-zinc-100">
                    {requests.incoming.map(r => (
                      <div key={r.id} className="p-4 flex items-center gap-3">
                        <Avatar name={r.username} />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold text-zinc-900 truncate">
                            {r.username}
                          </div>
                          <div className="text-xs text-zinc-500 mt-0.5 flex items-center gap-2">
                            <span className="inline-flex items-center gap-1">
                              <Flame size={11} className="text-orange-500" /> {r.streak || 0}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Star size={11} className="text-amber-500" /> {r.totalXp || 0}
                            </span>
                          </div>
                        </div>
                        <button
                          onClick={() => reject(r.id)}
                          className="w-9 h-9 rounded-lg border border-zinc-200 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-700 transition flex items-center justify-center"
                          title={t('auto.decline')}
                        >
                          <X size={16} strokeWidth={2.2} />
                        </button>
                        <button
                          onClick={() => accept(r.id)}
                          className="w-9 h-9 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition flex items-center justify-center"
                          title={t('auto.accept')}
                        >
                          <Check size={16} strokeWidth={2.5} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Outgoing */}
              <div>
                <h3 className="text-xs font-medium tracking-[0.15em] uppercase text-zinc-400 mb-3">
                  Sent ({requests.outgoing.length})
                </h3>
                {requests.outgoing.length === 0 ? (
                  <div className="bg-white rounded-xl border border-zinc-200 px-5 py-10 text-center">
                    <p className="text-sm text-zinc-500">{t('social.noPending')}</p>
                  </div>
                ) : (
                  <div className="bg-white rounded-xl border border-zinc-200 divide-y divide-zinc-100">
                    {requests.outgoing.map(r => (
                      <div key={r.id} className="p-4 flex items-center gap-3">
                        <Avatar name={r.username} />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold text-zinc-900 truncate">
                            {r.username}
                          </div>
                          <div className="text-xs text-zinc-500 mt-0.5">{t('social.pending')}</div>
                        </div>
                        <button
                          onClick={() => cancelRequest(r.id)}
                          className="px-3 h-8 rounded-lg border border-zinc-200 text-xs font-medium text-zinc-600 hover:bg-zinc-100 transition"
                        >{t('auto.cancel')}</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ═══ SEARCH TAB ═══ */}
          {activeTab === 'search' && (
            <div>
              <div className="relative mb-4">
                <Search
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
                />
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder={t('auto.search_by_username')}
                  autoFocus
                  className="w-full h-11 pl-10 pr-4 rounded-lg border border-zinc-200 bg-white text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>

              {searching && (
                <div className="text-center py-8 text-sm text-zinc-400">{t('social.searching')}</div>
              )}

              {!searching && results.length > 0 && (
                <div className="bg-white rounded-xl border border-zinc-200 divide-y divide-zinc-100">
                  {results.map(r => (
                    <div key={r.id} className="p-4 flex items-center gap-3">
                      <Avatar name={r.username} />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-zinc-900 truncate">
                          {r.username}
                        </div>
                        <div className="text-xs text-zinc-500 mt-0.5 flex items-center gap-2">
                          <span className="inline-flex items-center gap-1">
                            <Flame size={11} className="text-orange-500" /> {r.streak || 0}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Star size={11} className="text-amber-500" /> {r.totalXp || 0}
                          </span>
                        </div>
                      </div>
                      {r.isFriend ? (
                        <span className="text-xs font-medium text-emerald-700 px-2.5 py-1 bg-emerald-50 rounded-full">{t('auto.friends')}</span>
                      ) : r.alreadyRequested ? (
                        <span className="text-xs font-medium text-zinc-500 px-2.5 py-1 bg-zinc-100 rounded-full">{t('auto.pending')}</span>
                      ) : (
                        <button
                          onClick={() => sendRequest(r.id)}
                          className="flex items-center gap-1.5 px-3 h-9 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 transition"
                        >
                          <UserPlus size={13} strokeWidth={2.2} />{t('auto.add')}</button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {!searching && search.length >= 2 && results.length === 0 && (
                <div className="text-center py-12">
                  <div className="text-3xl mb-2">🔍</div>
                  <p className="text-sm text-zinc-500">No users match "{search}"</p>
                </div>
              )}

              {search.length < 2 && (
                <div className="text-center py-12">
                  <UserPlus size={48} className="text-zinc-200 mx-auto mb-3" />
                  <p className="text-sm text-zinc-500">{t('auto.type_a_username_to_search')}</p>
                </div>
              )}
            </div>
          )}

        </div>
      </main>
    </div>
  );
}

// ═══════════════════════════════════════════════════════
//  Sub-components
// ═══════════════════════════════════════════════════════

function TabBtn({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 px-3.5 h-9 rounded-lg text-xs font-medium transition ${
        active
          ? 'bg-white text-zinc-900 shadow-sm'
          : 'text-zinc-500 hover:text-zinc-700'
      }`}
    >
      {children}
    </button>
  );
}

function FriendRow({ friend, onChat, onCompare, onProfile }) {
  const { t } = useLocale();
  return (
    <div
      onClick={() => onProfile?.()}
      className="p-4 flex items-center gap-3 hover:bg-zinc-50 transition cursor-pointer"
    >
      <Avatar name={friend.username} />
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-zinc-900 truncate">
          {friend.username}
        </div>
        <div className="text-xs text-zinc-500 mt-0.5 flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <Flame size={11} className="text-orange-500" /> {friend.streak || 0}
          </span>
          <span className="inline-flex items-center gap-1">
            <Star size={11} className="text-amber-500" /> {friend.totalXp || 0}
          </span>
          {friend.achievementsCount > 0 && (
            <span className="inline-flex items-center gap-1">
              <Gem size={11} className="text-sky-500" /> {friend.achievementsCount}
            </span>
          )}
        </div>
      </div>
      <button
        onClick={(e) => { e.stopPropagation(); onCompare?.(); }}
        className="w-9 h-9 rounded-lg border border-zinc-200 text-zinc-500 hover:bg-zinc-100 hover:border-zinc-300 hover:text-emerald-600 transition flex items-center justify-center"
        title={t('auto.compare_progress')}
      >
        <BarChart size={15} strokeWidth={2} />
      </button>
      <button
        onClick={(e) => { e.stopPropagation(); onChat?.(); }}
        className="flex items-center gap-1.5 px-3 h-9 rounded-lg border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-100 hover:border-zinc-300 transition"
      >
        <MessageCircle size={13} strokeWidth={2} />{t('auto.chat')}</button>
    </div>
  );
}

function Avatar({ name }) {
  const initial = (name?.[0] || '?').toUpperCase();
  // Stable color from name
  const colors = [
    'bg-emerald-100 text-emerald-700',
    'bg-sky-100 text-sky-700',
    'bg-violet-100 text-violet-700',
    'bg-amber-100 text-amber-700',
    'bg-rose-100 text-rose-700',
    'bg-teal-100 text-teal-700',
  ];
  const idx = (name?.charCodeAt(0) || 0) % colors.length;
  return (
    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm shrink-0 ${colors[idx]}`}>
      {initial}
    </div>
  );
}

function EmptyState({ icon, title, subtitle, action }) {
  return (
    <div className="bg-white rounded-xl border border-zinc-200 px-6 py-16 text-center">
      <div className="flex justify-center mb-4">{icon}</div>
      <div className="text-base font-semibold text-zinc-900 mb-1">{title}</div>
      <div className="text-sm text-zinc-500 mb-5 max-w-xs mx-auto">{subtitle}</div>
      {action}
    </div>
  );
}
