import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MessageSquare, Plus, Search, Users, MoreVertical, Trash2, LogOut, Bell, BellOff, Star, Archive, Pin, MailOpen, Check, CheckCheck, ChevronDown, Ban, Eraser } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { useChat } from '../../contexts/ChatContext';
import ChatAvatar from '../../components/chat/ChatAvatar';
import { Shimmer } from '../../components/ui/Shimmer';

export default function ChatList() {
  const { t } = useLocale();
  const nav = useNavigate();
  const { conversations, refreshConversations, isUserOnline } = useChat();
  const [tab, setTab] = useState('all'); // 'all' | 'unread' | 'favorites' | 'archived'
  const [search, setSearch] = useState('');
  const [ready, setReady] = useState(false);

  useSetPageTitle({
    title: t('page.chat') || 'Messages',
    rightAction: (
      <Link
        to="/chat/starred"
        aria-label={t('chat.starredMessages') || 'Starred'}
        className="flex h-10 w-10 items-center justify-center rounded-xl text-slate transition-colors hover:bg-raised"
      >
        <Star size={20} strokeWidth={2} />
      </Link>
    ),
  });

  useEffect(() => {
    refreshConversations().finally(() => setReady(true));
  }, [refreshConversations]);

  const tabFiltered = useMemo(() => {
    const list = Array.isArray(conversations) ? conversations : [];
    if (tab === 'unread') return list.filter(c => isUnread(c) && !c.isArchived);
    if (tab === 'favorites') return list.filter(c => c.isFavorite && !c.isArchived);
    if (tab === 'groups') return list.filter(c => c.type === 'group' && !c.isArchived);
    if (tab === 'archived') return list.filter(c => c.isArchived);
    return list.filter(c => !c.isArchived);
  }, [conversations, tab]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return tabFiltered;
    return tabFiltered.filter((c) => {
      const name = c.title || c.participants?.find((p) => !p.isMe)?.username || '';
      return (
        name.toLowerCase().includes(q) ||
        (c.lastMessagePreview || '').toLowerCase().includes(q)
      );
    });
  }, [tabFiltered, search]);

  const tabCounts = useMemo(() => {
    const list = Array.isArray(conversations) ? conversations : [];
    return {
      all: list.filter(c => !c.isArchived).length,
      unread: list.filter(c => isUnread(c) && !c.isArchived).length,
      favorites: list.filter(c => c.isFavorite && !c.isArchived).length,
      groups: list.filter(c => c.type === 'group' && !c.isArchived).length,
      archived: list.filter(c => c.isArchived).length,
    };
  }, [conversations]);

  // ── Message-body search (debounced, hits /chat/search) ──
  const [msgResults, setMsgResults] = useState([]);
  const [msgSearching, setMsgSearching] = useState(false);
  useEffect(() => {
    const q = search.trim();
    if (q.length < 2) { setMsgResults([]); setMsgSearching(false); return; }
    setMsgSearching(true);
    const id = setTimeout(() => {
      api.get('/chat/search', { params: { q, limit: 30 } })
        .then((r) => setMsgResults(Array.isArray(r.data) ? r.data : []))
        .catch(() => setMsgResults([]))
        .finally(() => setMsgSearching(false));
    }, 300);
    return () => clearTimeout(id);
  }, [search]);

  return (
    <div className="min-h-screen bg-surface">

      {/* ── Search + tabs: one quiet control strip that stays in reach ── */}
      <div className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85">
        <div className="mx-auto w-full max-w-3xl">
          {conversations.length > 0 && (
            <div className="px-3 pt-3 sm:px-4">
              <div className="relative">
                <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('chat.searchChats') || 'Search chats…'}
                  className="h-10 w-full rounded-full border border-transparent bg-raised ps-10 pe-4 text-sm text-ink placeholder:text-mute transition-colors duration-150 focus:border-pine/40 focus:bg-surface focus-visible:ring-4 focus-visible:ring-pine/10 focus-visible:ring-offset-0"
                />
              </div>
            </div>
          )}

          <div className="flex items-center gap-1.5 overflow-x-auto px-3 py-2.5 [scrollbar-width:none] sm:px-4 [&::-webkit-scrollbar]:hidden">
            {[
              { key: 'all',       label: t('chat.tabs.all') || 'All',           count: tabCounts.all },
              { key: 'unread',    label: t('chat.tabs.unread') || 'Unread',     count: tabCounts.unread },
              { key: 'favorites', label: t('chat.tabs.favorites') || 'Favorites', count: tabCounts.favorites },
              { key: 'groups',    label: t('chat.tabs.groups') || 'Groups',     count: tabCounts.groups },
              { key: 'archived',  label: t('chat.tabs.archived') || 'Archived',  count: tabCounts.archived },
            ].map(({ key, label, count }) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  aria-pressed={active}
                  className={`flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-colors duration-150 ${
                    active
                      ? 'border-transparent bg-pine/10 text-pine'
                      : 'border-line text-slate hover:bg-raised hover:text-ink'
                  }`}
                >
                  <span>{label}</span>
                  {count > 0 && (
                    <span className={`inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10.5px] font-bold tabular-nums leading-none ${
                      active
                        ? 'bg-pine text-white dark:text-[#0C1311]'
                        : 'bg-raised text-slate'
                    }`}>
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
            <Link
              to="/chat/new"
              aria-label={t('chat.newChat') || 'New chat'}
              title={t('chat.newChat') || 'New chat'}
              className="ms-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#00a884] text-white shadow-sm shadow-emerald-700/20 transition duration-150 hover:bg-[#019476] active:scale-95 dark:hover:bg-[#06cf9c]"
            >
              <Plus size={18} strokeWidth={2.4} />
            </Link>
          </div>
        </div>
      </div>

      {/* ── List ── */}
      <div className="mx-auto w-full max-w-3xl pb-28 md:pb-8">

        {!ready && conversations.length === 0 && (
          <div className="pt-1">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center gap-3.5 px-4 py-3">
                <Shimmer className="h-12 w-12 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Shimmer className="h-3 w-1/3 rounded-full" />
                  <Shimmer className="h-3 w-2/3 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        )}

        {ready && filtered.length === 0 && tabFiltered.length === 0 && conversations.length > 0 && (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-raised text-mute">
              <MessageSquare className="h-5 w-5" strokeWidth={2} />
            </div>
            <p className="text-sm text-slate">
              {tab === 'favorites'
                ? (t('chat.tabs.emptyFavorites') || 'No favorite chats yet')
                : tab === 'archived'
                ? (t('chat.tabs.emptyArchived') || 'No archived chats')
                : tab === 'unread'
                ? (t('chat.tabs.emptyUnread') || 'No unread chats')
                : (t('chat.noMatches') || 'No chats')}
            </p>
          </div>
        )}

        {ready && conversations.length === 0 && (
          <div className="px-4 py-12 sm:py-16">
            <div className="mx-auto max-w-sm rounded-3xl border border-line bg-paper px-6 py-10 text-center">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-600/25 dark:shadow-emerald-900/40">
                <MessageSquare className="h-7 w-7" strokeWidth={2} />
              </div>
              <h2 className="text-lg font-semibold tracking-tight text-ink">
                {t('auto.no_conversations_yet') || 'No conversations yet'}
              </h2>
              <p className="mx-auto mt-1.5 max-w-[16rem] text-sm leading-relaxed text-slate">
                {t('auto.start_a_chat_with_a_friend') || 'Start a chat with a friend or a group.'}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                <Link
                  to="/chat/new"
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-[#00a884] px-5 text-sm font-semibold text-white shadow-sm shadow-emerald-700/20 transition-colors duration-150 hover:bg-[#019476] dark:hover:bg-[#06cf9c]"
                >
                  <Plus className="h-4 w-4" strokeWidth={2.4} />
                  {t('chat.newChat') || 'New chat'}
                </Link>
                <Link
                  to="/social/friends"
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface px-5 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-raised"
                >
                  <Users className="h-4 w-4" strokeWidth={2.2} />
                  {t('chat.friendsLink') || 'Friends'}
                </Link>
              </div>
            </div>
          </div>
        )}

        {ready && conversations.length > 0 && filtered.length === 0 && (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-slate">
              {(t('chat.noMatchesFor') || 'No matches for "{q}"').replace('{q}', search)}
            </p>
          </div>
        )}

        {ready && conversations.length > 0 && filtered.length > 0 && (
          <ul className="pt-1">
            {filtered.map((c) => (
              <ChatRow
                key={c.id}
                chat={c}
                online={isUserOnline(c.participants?.find((p) => !p.isMe)?.id)}
                onClick={() => nav(`/chat/${c.id}`)}
                onDeleted={() => refreshConversations()}
              />
            ))}
          </ul>
        )}

        {/* ── Message body matches (from /chat/search) ── */}
        {search.trim().length >= 2 && (
          <section className="mt-2 border-t border-line">
            <h3 className="px-4 pb-1 pt-4 text-sm font-semibold text-slate">
              {t('chat.messages') || 'Messages'}
            </h3>
            {msgSearching && (
              <div className="flex items-center justify-center gap-2 px-4 py-6 text-xs text-slate">
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-line border-t-[#00a884]" />
                {t('chat.searching') || 'Searching…'}
              </div>
            )}
            {!msgSearching && msgResults.length === 0 && (
              <div className="px-4 py-6 text-center text-xs text-slate">
                {t('chat.noMessagesFound') || 'No messages found'}
              </div>
            )}
            <ul>
              {msgResults.map((m) => (
                <li key={m.id}>
                  <button
                    onClick={() => nav(`/chat/${m.conversationId}?messageId=${m.id}`)}
                    className="flex w-full items-start gap-3.5 px-4 text-start transition-colors duration-150 hover:bg-emerald-50/40 dark:hover:bg-[#00a884]/5"
                  >
                    <span className="py-3">
                      <ChatAvatar name={m.conversationTitle || m.senderUsername || '?'} type={m.conversationType === 'group' ? 'group' : 'direct'} size="lg" />
                    </span>
                    <div className="min-w-0 flex-1 border-b border-line/70 py-3">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-[15px] font-semibold text-ink">
                          {m.conversationTitle || m.senderUsername || ''}
                        </span>
                        <span className="shrink-0 text-[11px] tabular-nums text-mute">
                          {new Date(m.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                      <div className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-slate">
                        <span className="font-semibold text-ink/80">
                          {m.senderUsername}
                        </span>
                        {': '}
                        {m.body}
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {/* ── FAB: New chat (phones only — the tab strip carries ➕ on larger screens) ── */}
      <Link
        to="/chat/new"
        aria-label={t('chat.newChat') || 'New chat'}
        className="fixed bottom-20 end-5 z-30 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-700/30 transition duration-150 hover:-translate-y-0.5 hover:shadow-xl active:scale-95 md:hidden dark:shadow-black/40"
      >
        <Plus className="h-6 w-6" strokeWidth={2.4} />
      </Link>
    </div>
  );
}

function isUnread(c) {
  return (c.unreadCount || 0) > 0 || !!c.markedUnread;
}

function ChatRow({ chat, online, onClick, onDeleted }) {
  const { t } = useLocale();
  const other = chat.participants?.find((p) => !p.isMe);
  const name = chat.title || other?.username || (t('chat.title') || 'Chat');
  const isGroup = chat.type === 'group';
  const unread = chat.unreadCount || 0;
  const hasUnread = isUnread(chat);
  const [menuOpen, setMenuOpen] = useState(false);
  const [muteOpen, setMuteOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const rowRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) { setMuteOpen(false); return; }
    const onDoc = (e) => { if (rowRef.current && !rowRef.current.contains(e.target)) setMenuOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [menuOpen]);

  let preview = chat.lastMessagePreview || (t('chat.noMessagesYet') || 'No messages yet');
  if (chat.lastMessagePreview?.startsWith('🏆')) preview = t('chat.sharedResult') || '🏆 Shared a result';

  // Draft indicator — read from localStorage (set by ChatThread on input)
  let hasDraft = false;
  try {
    const draft = localStorage.getItem(`chat_draft_${chat.id}`);
    if (draft && draft.trim()) { preview = draft.trim(); hasDraft = true; }
  } catch {}

  const isOwner = isGroup && (chat.role === 'owner');
  const canDelete = !isGroup || isOwner;

  // Runs a menu action: closes the menu, optional confirm, toast on success/failure, refreshes the list
  const run = async (fn, successMsg, confirmMsg = null) => {
    setMenuOpen(false);
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    setBusy(true);
    try {
      await fn();
      if (successMsg) toast.success(successMsg);
      onDeleted?.();
    } catch (e) {
      toast.error(e.response?.data?.error || t('chat.failed') || 'Failed');
    } finally {
      setBusy(false);
    }
  };

  const post = (action, body) => api.post(`/chat/conversations/${chat.id}/${action}`, body);

  const handleDelete = () => run(
    () => canDelete ? api.delete(`/chat/conversations/${chat.id}`) : post('leave'),
    isGroup ? (t('chat.groupUpdated') || 'Group updated') : (t('chat.chatDeleted') || 'Chat deleted'),
    isGroup ? (t('chat.deleteGroupConfirm') || 'Delete this group for everyone?') : (t('chat.deleteChatConfirm') || 'Delete this chat?'),
  );

  const handleLeave = () => run(
    () => post('leave'),
    t('chat.leftGroup'),
    t('chat.leaveGroupConfirm') || 'Leave this group?',
  );

  const setMute = (duration) => run(
    () => post('mute', { muted: !!duration, duration }),
    duration ? (t('chat.conversationMuted') || 'Conversation muted') : (t('chat.conversationUnmuted') || 'Conversation unmuted'),
  );

  return (
    <li
      ref={rowRef}
      className="group/row relative"
      onContextMenu={(e) => { e.preventDefault(); setMenuOpen(true); }}
    >
      {/* Unread marker: a bar on the leading edge */}
      {hasUnread && (
        <span className="pointer-events-none absolute inset-y-3 start-0 z-10 w-1 rounded-e-full bg-[#00a884]" />
      )}

      <button
        onClick={onClick}
        disabled={busy}
        className="flex w-full items-center gap-3.5 ps-4 text-start transition-colors duration-150 hover:bg-emerald-50/40 disabled:opacity-50 dark:hover:bg-[#00a884]/5"
      >
        {/* Avatar */}
        <ChatAvatar name={name} type={chat.type} online={online} size="lg" />

        {/* Content column — the divider starts here, after the avatar */}
        <div className="flex min-w-0 flex-1 items-center gap-3 border-b border-line/70 py-3.5 pe-12 group-last/row:border-transparent">

          {/* Name + preview */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className={`truncate text-[15px] text-ink ${hasUnread ? 'font-bold' : 'font-semibold'}`}>
                {name}
              </span>
              {isGroup && (
                <span className="shrink-0 rounded-full bg-raised px-1.5 text-[10.5px] font-semibold tabular-nums leading-[18px] text-slate">
                  {chat.participants?.length || 0}
                </span>
              )}
              {chat.isFavorite && (
                <Star size={12} strokeWidth={2.5} className="shrink-0 text-amber-500" fill="currentColor" />
              )}
            </div>
            <div className={`mt-0.5 flex items-center gap-1 text-[13.5px] ${hasUnread ? 'font-medium text-ink/85' : 'text-slate'}`}>
              {!hasDraft && chat.lastMessageIsMe && (
                <CheckCheck
                  size={15}
                  strokeWidth={2.4}
                  className={`shrink-0 ${chat.lastMessageRead ? 'text-[#53bdeb]' : 'text-mute'}`}
                />
              )}
              {hasDraft && (
                <span className="shrink-0 font-semibold text-red-600 dark:text-red-400">
                  {t('chat.draft') || 'Draft'}:
                </span>
              )}
              <span className="truncate">{preview}</span>
            </div>
          </div>

          {/* Time · status icons · unread badge */}
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <span className={`text-[11.5px] tabular-nums ${hasUnread ? 'font-semibold text-[#00a884] dark:text-[#2fd4ad]' : 'text-mute'}`}>
              {timeAgo(chat.lastMessageAt, t)}
            </span>
            <span className="flex h-5 items-center gap-1.5">
              {chat.muted && (
                <BellOff className="h-3.5 w-3.5 text-mute" strokeWidth={2} />
              )}
              {chat.isPinned && (
                <Pin size={13} strokeWidth={2.4} className="rotate-45 text-mute" fill="currentColor" />
              )}
              {hasUnread && (
                unread > 0 ? (
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#00a884] px-1.5 text-[11px] font-bold tabular-nums leading-none text-white">
                    {unread > 99 ? '99+' : unread}
                  </span>
                ) : (
                  <span className="h-2.5 w-2.5 rounded-full bg-[#00a884]" />
                )
              )}
            </span>
          </div>
        </div>
      </button>

      {/* Menu button — always visible on touch, revealed on hover with a mouse */}
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); setMenuOpen((v) => !v); }}
        aria-label={t('chat.chatOptions')}
        className={`absolute end-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-mute transition duration-150 hover:bg-raised hover:text-ink focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/row:opacity-100 ${menuOpen ? 'bg-raised text-ink [@media(hover:hover)]:opacity-100' : ''}`}
      >
        <MoreVertical className="h-4 w-4" />
      </button>

      {menuOpen && (
        <div className="chat-pop absolute end-2 top-[calc(100%-0.5rem)] z-30 w-56 origin-top-right overflow-hidden rounded-2xl border border-line bg-surface py-1.5 shadow-xl shadow-black/10 rtl:origin-top-left dark:shadow-black/50">
          <RowMenuItem
            icon={<Pin className="h-4 w-4" fill={chat.isPinned ? 'currentColor' : 'none'} />}
            label={chat.isPinned ? (t('chat.menu.unpinChat') || 'Unpin chat') : (t('chat.menu.pinChat') || 'Pin chat')}
            onClick={() => run(() => post('pin', { pinned: !chat.isPinned }),
              !chat.isPinned ? (t('chat.pinned') || 'Chat pinned') : (t('chat.unpinned') || 'Chat unpinned'))}
          />
          {hasUnread ? (
            <RowMenuItem
              icon={<Check className="h-4 w-4" />}
              label={t('chat.menu.markRead') || 'Mark as read'}
              onClick={() => run(() => chat.lastMessageId
                ? post('read', { messageId: chat.lastMessageId })
                : Promise.resolve(), null)}
            />
          ) : (
            <RowMenuItem
              icon={<MailOpen className="h-4 w-4" />}
              label={t('chat.menu.markUnread') || 'Mark as unread'}
              onClick={() => run(() => post('unread'), t('chat.markedUnread') || 'Marked as unread')}
            />
          )}
          <RowMenuItem
            icon={<Archive className="h-4 w-4" />}
            label={chat.isArchived ? (t('chat.menu.unarchive') || 'Unarchive chat') : (t('chat.menu.archive') || 'Archive chat')}
            onClick={() => run(() => post('archive', { archived: !chat.isArchived }),
              chat.isArchived ? (t('chat.unarchived') || 'Chat unarchived') : (t('chat.archived') || 'Chat archived'))}
          />
          <RowMenuItem
            icon={<Star className="h-4 w-4" fill={chat.isFavorite ? 'currentColor' : 'none'} />}
            label={chat.isFavorite ? (t('chat.menu.removeFavorite') || 'Remove from Favorites') : (t('chat.menu.addFavorite') || 'Add to Favorites')}
            onClick={() => run(() => post('favorite', { favorite: !chat.isFavorite }),
              !chat.isFavorite ? (t('chat.menu.addedFavorite') || 'Favorited') : (t('chat.menu.removedFavorite') || 'Unfavorited'))}
          />
          {chat.muted ? (
            <RowMenuItem
              icon={<Bell className="h-4 w-4" />}
              label={t('chat.menu.unmute') || 'Unmute'}
              onClick={() => setMute(null)}
            />
          ) : (
            <>
              <RowMenuItem
                icon={<BellOff className="h-4 w-4" />}
                label={t('chat.menu.muteNotifications') || 'Mute notifications'}
                trailing={<ChevronDown className={`h-4 w-4 text-mute transition-transform duration-150 ${muteOpen ? 'rotate-180' : ''}`} />}
                onClick={(e) => { e.stopPropagation(); setMuteOpen((v) => !v); }}
              />
              {muteOpen && (
                <div className="mx-2 mb-1 overflow-hidden rounded-xl bg-raised">
                  {[
                    ['8h', t('chat.menu.mute8h') || '8 hours'],
                    ['1w', t('chat.menu.mute1w') || '1 week'],
                    ['always', t('chat.menu.muteAlways') || 'Always'],
                  ].map(([d, label]) => (
                    <button
                      key={d}
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setMute(d); }}
                      className="flex w-full items-center py-2 pe-3 ps-10 text-start text-[13px] font-medium text-ink transition-colors duration-150 hover:bg-line/60"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
          <div className="mx-3 my-1.5 border-t border-line" />
          <RowMenuItem
            icon={<Eraser className="h-4 w-4" />}
            label={t('chat.menu.clearChat') || 'Clear chat'}
            onClick={() => run(() => post('clear'),
              t('chat.menu.clearedChat') || 'Chat cleared',
              t('chat.menu.clearedConfirm') || 'Delete all messages?')}
          />
          {!isGroup && other?.id && (
            <RowMenuItem
              danger
              icon={<Ban className="h-4 w-4" />}
              label={t('chat.menu.block') || 'Block'}
              onClick={() => run(() => api.post(`/chat/users/${other.id}/block`),
                t('chat.menu.blockedUser') || 'User blocked',
                t('chat.menu.blockConfirm') || 'Block this contact?')}
            />
          )}
          {isGroup && !isOwner && (
            <RowMenuItem
              danger
              icon={<LogOut className="h-4 w-4" />}
              label={t('chat.leaveGroup') || 'Leave group'}
              onClick={handleLeave}
            />
          )}
          <RowMenuItem
            danger
            icon={<Trash2 className="h-4 w-4" />}
            label={isGroup ? (t('chat.deleteGroup') || 'Delete group') : (t('chat.deleteChat') || 'Delete chat')}
            onClick={handleDelete}
          />
        </div>
      )}
    </li>
  );
}

function RowMenuItem({ icon, label, onClick, danger = false, trailing = null }) {
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onClick(e); }}
      className={`flex w-full items-center gap-3 px-3.5 py-2 text-start text-[13.5px] font-medium transition-colors duration-150 ${
        danger
          ? 'text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10'
          : 'text-ink hover:bg-raised'
      }`}
    >
      <span className={danger ? '' : 'text-slate'}>{icon}</span>
      <span className="flex-1">{label}</span>
      {trailing}
    </button>
  );
}

function timeAgo(iso, t) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now - d;
  const diffMin = Math.floor(diffMs / 60000);

  if (diffMin < 1) return t('chat.rowNow') || 'now';
  if (diffMin < 60) return (t('chat.rowMinutesShort') || '{n}m').replace('{n}', diffMin);

  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffDays < 7) return d.toLocaleDateString([], { weekday: 'short' });
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}
