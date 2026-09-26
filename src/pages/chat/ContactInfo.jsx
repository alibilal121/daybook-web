import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  ArrowLeft, BellOff, Bell, Ban, Flag, Trash2, Image as ImageIcon,
  FileText, Users, Star, Download, X, ChevronRight, MoreVertical,
} from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import ChatAvatar from '../../components/chat/ChatAvatar';
import { mediaUrl } from '../../lib/mediaUrl';

export default function ContactInfo() {
  const { id } = useParams();
  const nav = useNavigate();
  const { t } = useLocale();

  const [info, setInfo] = useState(null);
  const [media, setMedia] = useState([]);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('media'); // 'media' | 'files'
  const [mediaViewer, setMediaViewer] = useState(null);
  const [blockBusy, setBlockBusy] = useState(false);
  const [blockState, setBlockState] = useState({ blocked: false, blockedByThem: false });
  const [openMemberMenu, setOpenMemberMenu] = useState(null);
  const [memberBusy, setMemberBusy] = useState(false);

  useSetPageTitle({
    title: t('chat.menu.contactInfo') || 'Contact info',
    backTo: `/chat/${id}`,
  });

  useEffect(() => {
    Promise.all([
      api.get(`/chat/conversations/${id}/info`).catch(() => ({ data: null })),
      api.get(`/chat/conversations/${id}/media`, { params: { type: 'image' } }).catch(() => ({ data: [] })),
      api.get(`/chat/conversations/${id}/media`, { params: { type: 'file' } }).catch(() => ({ data: [] })),
    ]).then(([infoRes, mediaRes, filesRes]) => {
      const i = infoRes.data;
      setInfo(i);
      setMedia(mediaRes.data || []);
      setFiles(filesRes.data || []);

      // Fetch block status if direct conversation
      if (i?.conversation?.type === 'direct') {
        const other = i.participants?.find(p => !p.isMe);
        if (other?.id) {
          api.get(`/chat/users/${other.id}/block-status`)
            .then(r => setBlockState(r.data || { blocked: false, blockedByThem: false }))
            .catch(() => {});
        }
      }
    }).finally(() => setLoading(false));
  }, [id]);

  const handleMuteToggle = async () => {
    if (!info?.conversation) return;
    const next = !info.conversation.muted;
    try {
      await api.post(`/chat/conversations/${id}/mute`, { muted: next });
      setInfo(i => ({ ...i, conversation: { ...i.conversation, muted: next } }));
      toast.success(next
        ? (t('chat.conversationMuted') || 'Muted')
        : (t('chat.conversationUnmuted') || 'Unmuted'));
    } catch (e) {
      toast.error(e.response?.data?.error || t('chat.failed') || 'Failed');
    }
  };

  const handleBlock = async () => {
    const other = info?.participants?.find(p => !p.isMe);
    if (!other?.id) return;

    if (blockState.blocked) {
      // Unblock
      try {
        setBlockBusy(true);
        await api.delete(`/chat/users/${other.id}/block`);
        setBlockState(s => ({ ...s, blocked: false }));
        toast.success(t('chat.menu.unblockedUser') || 'User unblocked');
      } catch (e) {
        toast.error(e.response?.data?.error || t('chat.failed') || 'Failed');
      } finally {
        setBlockBusy(false);
      }
    } else {
      const msg = (t('chat.menu.blockConfirm') || 'Block this contact?').replace('{name}', other.username || '');
      if (!window.confirm(msg)) return;
      try {
        setBlockBusy(true);
        await api.post(`/chat/users/${other.id}/block`);
        setBlockState(s => ({ ...s, blocked: true }));
        toast.success(t('chat.menu.blockedUser') || 'User blocked');
      } catch (e) {
        toast.error(e.response?.data?.error || t('chat.failed') || 'Failed');
      } finally {
        setBlockBusy(false);
      }
    }
  };

  const handleReport = async () => {
    const msg = t('chat.menu.reportConfirm') || 'Report this conversation?';
    if (!window.confirm(msg)) return;
    try {
      await api.post(`/chat/conversations/${id}/report`);
      toast.success(t('chat.menu.reported') || 'Report submitted');
    } catch (e) {
      toast.error(e.response?.data?.error || t('chat.failed') || 'Failed');
    }
  };

  // Role changes are owner-only on the backend and restricted to
  // admin/member -- it never allows promoting to owner through this
  // endpoint, matching the Flutter app's ManageMembersScreen.
  const handleSetRole = async (userId, role) => {
    setOpenMemberMenu(null);
    if (memberBusy) return;
    setMemberBusy(true);
    try {
      await api.put(`/chat/conversations/${id}/participants/${userId}/role`, { role });
      setInfo(i => ({
        ...i,
        participants: i.participants.map(p => p.id === userId ? { ...p, role } : p),
      }));
    } catch (e) {
      toast.error(e.response?.data?.error || t('chat.failed') || 'Failed');
    } finally {
      setMemberBusy(false);
    }
  };

  const handleRemoveMember = async (userId, username) => {
    setOpenMemberMenu(null);
    const msg = (t('auto.remove_member') || 'Remove member') + `: ${username}?`;
    if (!window.confirm(msg)) return;
    if (memberBusy) return;
    setMemberBusy(true);
    try {
      await api.delete(`/chat/conversations/${id}/participants/${userId}`);
      setInfo(i => ({
        ...i,
        participants: i.participants.filter(p => p.id !== userId),
        counts: { ...i.counts, members: i.counts.members - 1 },
      }));
    } catch (e) {
      toast.error(e.response?.data?.error || t('chat.failed') || 'Failed');
    } finally {
      setMemberBusy(false);
    }
  };

  const handleDelete = async () => {
    const msg = info?.conversation?.type === 'group'
      ? (t('chat.deleteGroupConfirm') || 'Delete this group?')
      : (t('chat.deleteChatConfirm') || 'Delete this chat?');
    if (!window.confirm(msg)) return;
    try {
      await api.delete(`/chat/conversations/${id}`);
      toast.success(t('chat.chatDeleted') || 'Chat deleted');
      nav('/chat');
    } catch (e) {
      toast.error(e.response?.data?.error || t('chat.failed') || 'Failed');
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center bg-zinc-50 dark:bg-[#0b141a]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-200 border-t-[#00a884] dark:border-[#2a3942]" />
      </div>
    );
  }

  if (!info) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 bg-zinc-50 dark:bg-[#0b141a] p-6 text-center">
        <Users size={48} className="text-zinc-300 dark:text-[#8696a0]" />
        <p className="text-sm text-zinc-600 dark:text-[#8696a0]">
          {t('chat.notFound') || 'Not found'}
        </p>
        <button onClick={() => nav('/chat')} className="text-sm font-medium text-[#00a884] hover:underline">
          {t('chat.backToChats') || 'Back to chats'}
        </button>
      </div>
    );
  }

  const { conversation, participants, counts } = info;
  const isGroup = conversation.type === 'group';
  const myRole = participants.find(p => p.isMe)?.role || 'member';
  const canManageMembers = myRole === 'owner' || myRole === 'admin';
  const directOther = !isGroup ? participants.find(p => !p.isMe) : null;
  const title = conversation.title || directOther?.username || 'Chat';

  return (
    <div className="flex h-full flex-col bg-zinc-50 dark:bg-[#0b141a]">
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-2xl">

          {/* ── Hero: avatar + name ── */}
          <div className="flex flex-col items-center gap-3 bg-white px-6 py-8 dark:bg-[#111b21]">
            <ChatAvatar
              name={title}
              type={isGroup ? 'group' : 'direct'}
              size="lg"
              src={conversation.avatarUrl}
            />
            <h1 className="text-xl font-semibold text-zinc-900 dark:text-[#e9edef]">
              {title}
            </h1>
            {!isGroup && directOther?.username && (
              <p className="text-sm text-zinc-500 dark:text-[#8696a0]">
                @{directOther.username}
              </p>
            )}
            {isGroup && (
              <p className="text-sm text-zinc-500 dark:text-[#8696a0]">
                {(t('chat.members') || '{n} members').replace('{n}', counts.members)}
              </p>
            )}
          </div>

          {/* ── Shared media + counts strip ── */}
          <div className="mt-2 grid grid-cols-3 divide-x divide-zinc-100 border-y border-zinc-100 bg-white dark:divide-[#222d34] dark:border-[#222d34] dark:bg-[#111b21]">
            <CountCell
              icon={<ImageIcon size={20} className="text-[#00a884]" />}
              value={counts.images}
              label={t('chat.photo') || 'Photos'}
              onClick={() => setTab('media')}
            />
            <CountCell
              icon={<FileText size={20} className="text-[#00a884]" />}
              value={counts.files}
              label={t('chat.file') || 'Files'}
              onClick={() => setTab('files')}
            />
            <CountCell
              icon={<Users size={20} className="text-[#00a884]" />}
              value={counts.total}
              label={t('chat.messages') || 'Messages'}
            />
          </div>

          {/* ── Actions ── */}
          <div className="mt-2 overflow-hidden bg-white dark:bg-[#111b21]">
            <ActionRow
              icon={conversation.muted
                ? <BellOff size={20} className="text-zinc-500 dark:text-[#aebac1]" />
                : <Bell size={20} className="text-zinc-500 dark:text-[#aebac1]" />}
              label={conversation.muted
                ? (t('chat.menu.unmute') || 'Unmute notifications')
                : (t('chat.menu.muteNotifications') || 'Mute notifications')}
              onClick={handleMuteToggle}
            />
            <ActionRow
              icon={<Flag size={20} className="text-zinc-500 dark:text-[#aebac1]" />}
              label={t('chat.menu.report') || 'Report'}
              onClick={handleReport}
            />
            {!isGroup && (
              <ActionRow
                icon={blockState.blocked
                  ? <Ban size={20} className="text-emerald-600 dark:text-[#00a884]" />
                  : <Ban size={20} className="text-red-600 dark:text-[#f15c6d]" />}
                label={blockBusy
                  ? '…'
                  : blockState.blocked
                  ? (t('chat.menu.unblock') || 'Unblock')
                  : (t('chat.menu.block') || 'Block')}
                onClick={handleBlock}
                danger={!blockState.blocked}
              />
            )}
            <ActionRow
              icon={<Trash2 size={20} className="text-red-600 dark:text-[#f15c6d]" />}
              label={isGroup
                ? (t('chat.menu.deleteChat') || 'Delete group')
                : (t('chat.menu.deleteChat') || 'Delete chat')}
              onClick={handleDelete}
              danger
            />
          </div>

          {/* ── Group participants list ── */}
          {isGroup && participants.length > 0 && (
            <div className="mt-2 bg-white dark:bg-[#111b21]">
              <div className="px-4 pt-4 pb-2 text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-[#8696a0]">
                {counts.members} {(t('chat.members') || 'members').replace('{n}','').trim()}
              </div>
              {participants.map(p => {
                const showMenu = canManageMembers && !p.isMe && p.role !== 'owner';
                return (
                <div key={p.id} className="relative flex w-full items-center gap-3 px-4 py-2.5 hover:bg-zinc-50 dark:hover:bg-[#202c33]">
                  <button
                    onClick={() => nav(`/u/${p.id}`)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-start"
                  >
                    <ChatAvatar name={p.username || '?'} type="direct" size="md" src={p.avatarUrl} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-zinc-900 dark:text-[#e9edef]">
                        {p.username} {p.isMe && <span className="text-zinc-500 dark:text-[#8696a0]">({t('chat.you') || 'you'})</span>}
                      </div>
                      {p.role && p.role !== 'member' && (
                        <div className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#00a884]">
                          {p.role}
                        </div>
                      )}
                    </div>
                  </button>
                  {showMenu ? (
                    <button
                      onClick={() => setOpenMemberMenu(openMemberMenu === p.id ? null : p.id)}
                      disabled={memberBusy}
                      className="shrink-0 rounded-full p-1.5 text-zinc-400 transition-colors hover:bg-zinc-200 dark:text-[#8696a0] dark:hover:bg-[#2a3942]"
                    >
                      <MoreVertical size={18} />
                    </button>
                  ) : (
                    <ChevronRight size={16} className="shrink-0 text-zinc-300 dark:text-[#8696a0]" />
                  )}
                  {openMemberMenu === p.id && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setOpenMemberMenu(null)} />
                      <div className="absolute end-4 top-11 z-20 w-48 overflow-hidden rounded-xl border border-zinc-200 bg-white py-1 shadow-lg dark:border-[#2a3942] dark:bg-[#233138]">
                        {myRole === 'owner' && p.role !== 'admin' && (
                          <button
                            onClick={() => handleSetRole(p.id, 'admin')}
                            className="block w-full px-3.5 py-2 text-start text-sm text-zinc-700 hover:bg-zinc-50 dark:text-[#e9edef] dark:hover:bg-[#2a3942]"
                          >
                            Make admin
                          </button>
                        )}
                        {myRole === 'owner' && p.role === 'admin' && (
                          <button
                            onClick={() => handleSetRole(p.id, 'member')}
                            className="block w-full px-3.5 py-2 text-start text-sm text-zinc-700 hover:bg-zinc-50 dark:text-[#e9edef] dark:hover:bg-[#2a3942]"
                          >
                            Remove as admin
                          </button>
                        )}
                        <button
                          onClick={() => handleRemoveMember(p.id, p.username)}
                          className="block w-full px-3.5 py-2 text-start text-sm text-red-600 hover:bg-zinc-50 dark:text-[#f15c6d] dark:hover:bg-[#2a3942]"
                        >
                          {t('common.remove') || 'Remove'}
                        </button>
                      </div>
                    </>
                  )}
                </div>
                );
              })}
            </div>
          )}

          {/* ── Media tabs ── */}
          <div className="mt-2 bg-white dark:bg-[#111b21]">
            <div className="flex border-b border-zinc-100 dark:border-[#222d34]">
              <TabBtn active={tab === 'media'} onClick={() => setTab('media')}>
                {t('chat.photo') || 'Media'} ({counts.images})
              </TabBtn>
              <TabBtn active={tab === 'files'} onClick={() => setTab('files')}>
                {t('chat.file') || 'Files'} ({counts.files})
              </TabBtn>
            </div>

            {/* Media grid */}
            {tab === 'media' && (
              media.length === 0 ? (
                <EmptyRow icon={<ImageIcon size={32} className="text-zinc-300 dark:text-[#8696a0]" />} label={t('chat.noMessagesFound') || 'No media yet'} />
              ) : (
                <div className="grid grid-cols-3 gap-0.5 p-0.5">
                  {media.map(m => (
                    <button
                      key={m.id}
                      onClick={() => setMediaViewer(m)}
                      className="aspect-square overflow-hidden bg-zinc-100 dark:bg-[#202c33]"
                    >
                      <img
                        src={mediaUrl(m.attachmentUrl)}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover transition-opacity hover:opacity-90"
                      />
                    </button>
                  ))}
                </div>
              )
            )}

            {/* Files list */}
            {tab === 'files' && (
              files.length === 0 ? (
                <EmptyRow icon={<FileText size={32} className="text-zinc-300 dark:text-[#8696a0]" />} label={t('chat.noMessagesFound') || 'No files yet'} />
              ) : (
                <div className="divide-y divide-zinc-100 dark:divide-[#222d34]">
                  {files.map(f => (
                    <a
                      key={f.id}
                      href={mediaUrl(f.attachmentUrl)}
                      target="_blank"
                      rel="noreferrer"
                      download
                      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-zinc-50 dark:hover:bg-[#202c33]"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#00a884]/10 text-[#00a884]">
                        <FileText size={18} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-zinc-900 dark:text-[#e9edef]">
                          {(f.attachmentUrl || '').split('/').pop()}
                        </div>
                        <div className="text-[11px] text-zinc-500 dark:text-[#8696a0]">
                          {f.senderUsername} · {new Date(f.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <Download size={16} className="shrink-0 text-zinc-400 dark:text-[#8696a0]" />
                    </a>
                  ))}
                </div>
              )
            )}
          </div>

          <div className="h-6" />
        </div>
      </main>

      {/* ── Media lightbox ── */}
      {mediaViewer && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-4"
          onClick={() => setMediaViewer(null)}
        >
          <button
            className="absolute end-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
            onClick={(e) => { e.stopPropagation(); setMediaViewer(null); }}
          >
            <X size={20} />
          </button>
          <img
            src={mediaUrl(mediaViewer.attachmentUrl)}
            alt=""
            className="max-h-full max-w-full rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
          <div className="absolute bottom-4 start-0 end-0 text-center text-xs text-white/80">
            {mediaViewer.senderUsername} · {new Date(mediaViewer.createdAt).toLocaleString()}
          </div>
        </div>
      )}
    </div>
  );
}

function CountCell({ icon, value, label, onClick }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag onClick={onClick} className="flex flex-col items-center gap-1 py-4 text-center transition-colors hover:bg-zinc-50 dark:hover:bg-[#202c33]">
      {icon}
      <div className="text-lg font-semibold tabular-nums text-zinc-900 dark:text-[#e9edef]">{value}</div>
      <div className="text-[11px] uppercase tracking-wide text-zinc-500 dark:text-[#8696a0]">{label}</div>
    </Tag>
  );
}

function ActionRow({ icon, label, onClick, danger = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 px-4 py-3.5 text-start text-sm font-medium transition-colors ${
        danger
          ? 'text-red-600 hover:bg-red-50 dark:text-[#f15c6d] dark:hover:bg-[#2a3942]'
          : 'text-zinc-800 hover:bg-zinc-50 dark:text-[#e9edef] dark:hover:bg-[#202c33]'
      }`}
    >
      {icon}
      <span className="flex-1">{label}</span>
      <ChevronRight size={16} className="shrink-0 text-zinc-300 dark:text-[#8696a0]" />
    </button>
  );
}

function TabBtn({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 border-b-2 px-4 py-3 text-xs font-bold uppercase tracking-wider transition-colors ${
        active
          ? 'border-[#00a884] text-[#00a884]'
          : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-[#8696a0] dark:hover:text-[#e9edef]'
      }`}
    >
      {children}
    </button>
  );
}

function EmptyRow({ icon, label }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      {icon}
      <p className="text-xs text-zinc-500 dark:text-[#8696a0]">{label}</p>
    </div>
  );
}
