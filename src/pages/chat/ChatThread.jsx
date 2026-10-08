import { uiText } from "../../lib/uiText.js";
import { Fragment, useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  MoreVertical,
  Paperclip,
  Send,
  Mic,
  X,
  Info,
  LogOut,
  Reply,
  ChevronDown,
  Pencil,
  Trash2,
  Bell,
  BellOff,
  Pin,
  PinOff,
  Star,
  Search,
  CheckSquare,
  Download,
  Archive,
  UserPlus,
  Flag,
  Ban,
  ChevronRight,
  Copy,
  Hand,
  Smile,
} from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { useAuth } from '../../contexts/AuthContext';
import { useChat } from '../../contexts/ChatContext';
import ChatAvatar from '../../components/chat/ChatAvatar';
import MessageBubble from '../../components/chat/MessageBubble';
import ChatPickerSheet from '../../components/chat/ChatPickerSheet';
import EditGroupModal from '../../components/chat/EditGroupModal';
import AddMembersSheet from '../../components/chat/AddMembersSheet';
import EmojiPicker from '../../components/chat/EmojiPicker';

const API_BASE = import.meta.env.VITE_API_URL || 'https://realtime.erydu.com/api';
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'https://realtime.erydu.com';

function fmtDuration(s) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

function groupMessagesByDay(messages) {
  const groups = [];
  let current = null;
  for (const m of messages) {
    const d = new Date(m.createdAt);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    if (!current || current.key !== key) {
      current = { key, date: d, messages: [] };
      groups.push(current);
    }
    current.messages.push(m);
  }
  return groups;
}

function formatDayLabel(date, t) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((today - d) / 86400000);
  if (diffDays === 0) return t('chat.today') || 'Today';
  if (diffDays === 1) return t('chat.yesterday') || 'Yesterday';
  if (diffDays < 7) return d.toLocaleDateString([], { weekday: 'long' });
  return d.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: today.getFullYear() === d.getFullYear() ? undefined : 'numeric',
  });
}

function formatLastSeen(iso, t) {
  if (!iso) return t('chat.offline') || 'offline';
  const d = new Date(iso);
  const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
  if (diffMin < 1) return t('chat.lastSeenJustNow') || 'last seen just now';
  if (diffMin < 60) return (t('chat.lastSeenMin') || 'last seen {n}m ago').replace('{n}', diffMin);
  if (diffMin < 1440) return (t('chat.lastSeenHour') || 'last seen {n}h ago').replace('{n}', Math.floor(diffMin / 60));
  return `${t('chat.lastSeenPrefix') || 'last seen '}${d.toLocaleDateString()}`;
}

export default function ChatThread() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const targetMessageId = Number(searchParams.get('messageId') || 0) || null;
  const wantsSearch = searchParams.get('search') === '1';
  const nav = useNavigate();

  // Safety net: if someone lands on /chat/search or /chat/new via an old bundle,
  // bounce them to the right page instead of trying to load a bogus conversation.
  useEffect(() => {
    if (['search', 'new', 'group'].includes(String(id))) {
      nav(`/chat/${id}`, { replace: true });
    }
  }, [id, nav]);
  const { t } = useLocale();
  const { user } = useAuth();
  const {
    sendMessage, emitTyping, markRead, subscribe, isUserOnline, connected, sendReaction,
    getLastSeen,
  } = useChat();

  const [conversation, setConversation] = useState(null);

  useEffect(() => { if (wantsSearch) setInChatSearchOpen(true); }, [wantsSearch]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [typingUsers, setTypingUsers] = useState(new Set());
  const [menuOpen, setMenuOpen] = useState(false);
  const [inChatSearchOpen, setInChatSearchOpen] = useState(false);
  const [inChatSearchQuery, setInChatSearchQuery] = useState('');
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [muteSubmenuOpen, setMuteSubmenuOpen] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null);
  const [forwardingMsg, setForwardingMsg] = useState(null);
  const [editGroupOpen, setEditGroupOpen] = useState(false);
  const [addMembersOpen, setAddMembersOpen] = useState(false);
  const [composerEmojiOpen, setComposerEmojiOpen] = useState(false);
  const [muteBusy, setMuteBusy] = useState(false);
  const [pinnedMessages, setPinnedMessages] = useState([]);
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const [starredIds, setStarredIds] = useState(new Set());
  const [showScrollFab, setShowScrollFab] = useState(false);

  // Attachment state
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef(null);

  // Voice recording state
  const [recording, setRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const recordTimerRef = useRef(null);
  const recordStartRef = useRef(0);

  const scrollRef = useRef(null);
  const bottomRef = useRef(null);
  const typingTimeout = useRef(null);

  // Unread divider: the unread range is frozen when the chat opens (opening marks it read),
  // so the divider stays put while new messages arrive and disappears once I reply.
  const [unreadRange, setUnreadRange] = useState(null); // { after, upto } message ids
  const unreadDividerRef = useRef(null);
  const initialScrollDone = useRef(false);

  // ── Load conversation + messages ──
  useEffect(() => {
    let cancelled = false;
    initialScrollDone.current = false;
    Promise.all([
      api.get(`/chat/conversations/${id}`).catch(() => ({ data: null })),
      api.get(`/chat/conversations/${id}/messages?limit=100`).catch(() => ({ data: [] })),
    ])
      .then(([cRes, mRes]) => {
        if (cancelled) return;
        setConversation(cRes.data);
        setIsFavorite(!!cRes.data?.isFavorite);
        setMessages(mRes.data || []);
        setStarredIds(new Set((mRes.data || []).filter((m) => m.isStarred).map((m) => m.id)));
        const lastRead = cRes.data?.lastReadMessageId || 0;
        const loaded = mRes.data || [];
        const hasUnread = loaded.some((m) => !m.isMe && m.senderId !== 0 && !m.deleted && m.id > lastRead);
        setUnreadRange(hasUnread ? { after: lastRead, upto: loaded[loaded.length - 1].id } : null);
        const last = mRes.data?.[mRes.data.length - 1];
        if (last) markRead(id, last.id);
      })
      .then(() => api.get(`/chat/conversations/${id}/pinned`).catch(() => ({ data: [] })))
      .then((pRes) => { if (!cancelled) setPinnedMessages(Array.isArray(pRes.data) ? pRes.data : []); })
      .catch(() => toast.error(t('chat.loadFailed')))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [id, markRead, t]);

  // ── Scroll to message from deep link ──
  useEffect(() => {
    if (loading || !targetMessageId || !messages.length) return;
    const el = document.getElementById(`msg-${targetMessageId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.add('ring-2', 'ring-[#00a884]', 'rounded-lg');
    const t = setTimeout(() => el.classList.remove('ring-2', 'ring-[#00a884]', 'rounded-lg'), 2500);
    return () => clearTimeout(t);
  }, [targetMessageId, messages.length, loading]);

  // ── Socket subscriptions ──
  useEffect(() => {
    const unsubMsg = subscribe(`msg:${id}`, (msg) => {
      setMessages((prev) => prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]);
      if (!msg.isMe) markRead(id, msg.id);
    });
    const unsubTyping = subscribe(`typing:${id}`, ({ userId, isTyping }) => {
      setTypingUsers((prev) => {
        const next = new Set(prev);
        if (isTyping) next.add(userId); else next.delete(userId);
        return next;
      });
    });
    const unsubReaction = subscribe('reaction:any', ({ messageId, userId, emoji, added, removed, reactions: serverReactions }) => {
      setMessages((prev) => prev.map((m) => {
        if (m.id !== messageId) return m;
        // Prefer the server's full map: it already reflects replace/toggle
        if (serverReactions) return { ...m, reactions: serverReactions };
        // Fallback for payloads without the map: one reaction per user, so drop theirs everywhere first
        const reactions = {};
        for (const [e, ids] of Object.entries(m.reactions || {})) {
          const rest = ids.filter((u) => u !== userId);
          if (rest.length) reactions[e] = rest;
        }
        const users = new Set(reactions[emoji] || []);
        if (added) users.add(userId);
        if (removed) users.delete(userId);
        const arr = Array.from(users);
        if (arr.length === 0) delete reactions[emoji];
        else reactions[emoji] = arr;
        return { ...m, reactions };
      }));
    });
    const unsubRead = subscribe(`read:${id}`, ({ userId, messageId }) => {
      // The server marks every message up to messageId as read for this
      // user in one shot (id <= ? AND sender_id != ?), not just the one
      // message -- match that here so the blue double-check catches up
      // on all of them, not just the newest one.
      setMessages((prev) => prev.map((m) => {
        if (m.id <= messageId && m.senderId !== userId && !m.readByUserIds?.includes(userId)) {
          return { ...m, readByUserIds: [...(m.readByUserIds || []), userId] };
        }
        return m;
      }));
    });
    const unsubConvDeleted = subscribe(`conv-deleted:${id}`, () => {
      // Reuses the existing "conversation not found" screen below --
      // setting conversation to null is the same state a 404 on initial
      // load already produces.
      setConversation(null);
      toast.info(t('chat.conversationDeleted') || 'This conversation was deleted');
    });
    const unsubPin = subscribe('chat:pin', ({ messageId, pinned }) => {
      if (!pinned) {
        setPinnedMessages((prev) => prev.filter((m) => m.id !== messageId));
        return;
      }
      // A newly pinned message needs its full body/sender to render in the
      // pinned strip, which the chat:pin payload doesn't carry (just
      // messageId/conversationId/pinned) -- refetch the authoritative list
      // instead of trying to splice partial data together.
      api.get(`/chat/conversations/${id}/pinned`)
        .then((r) => setPinnedMessages(Array.isArray(r.data) ? r.data : []))
        .catch(() => {});
    });
    return () => { unsubMsg(); unsubTyping(); unsubRead(); unsubReaction(); unsubPin(); unsubConvDeleted(); };
  }, [id, subscribe, markRead]);

  // ── Auto-scroll ──
  // First paint after loading: jump to the unread divider if there is one, else to the bottom.
  // Afterwards: follow new messages smoothly.
  useEffect(() => {
    if (loading) return;
    if (!initialScrollDone.current) {
      initialScrollDone.current = true;
      if (targetMessageId) return; // deep link handles its own scroll
      if (unreadDividerRef.current) {
        unreadDividerRef.current.scrollIntoView({ block: 'start' });
      } else {
        bottomRef.current?.scrollIntoView({ block: 'end' });
      }
      return;
    }
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    // eslint-disable-next-line
  }, [messages.length, typingUsers.size, recording, loading]);

  // ── Scroll to first match when query changes ──
  useEffect(() => {
    if (!inChatSearchOpen) return;
    const q = inChatSearchQuery.trim();
    if (!q) return;
    const firstId = Array.from(inChatMatchIds)[0];
    if (firstId === undefined) return;
    setActiveMatchIdx(0);
    const el = document.getElementById(`msg-${firstId}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    // eslint-disable-next-line
  }, [inChatSearchQuery, inChatSearchOpen]);

  // ── Scroll to first match when query changes ──
  useEffect(() => {
    if (!inChatSearchOpen) return;
    const q = inChatSearchQuery.trim();
    if (!q) return;
    const firstId = Array.from(inChatMatchIds)[0];
    if (firstId === undefined) return;
    setActiveMatchIdx(0);
    const el = document.getElementById(`msg-${firstId}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    // eslint-disable-next-line
  }, [inChatSearchQuery, inChatSearchOpen]);

  // ── Scroll FAB ──
  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollFab(distanceFromBottom > 300);
  }, []);

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, []);

  // ── Typing emitter ──
  const onInput = useCallback((val) => {
    setInput(val);
    if (!typingTimeout.current) emitTyping(id, true);
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      emitTyping(id, false);
      typingTimeout.current = null;
    }, 1500);
  }, [id, emitTyping]);

  useEffect(() => () => {
    clearTimeout(typingTimeout.current);
    typingTimeout.current = null;
    emitTyping(id, false);
  }, [id, emitTyping]);

  // ── Send text ──
  const send = async (e) => {
    e?.preventDefault?.();
    const body = input.trim();
    if (!body || sending) return;
    const replyId = replyingTo?.id || null;
    setInput('');
    setReplyingTo(null);
    emitTyping(id, false);
    setSending(true);
    try {
      const msg = await sendMessage(id, body, { replyToId: replyId });
      setMessages((prev) => prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]);
      setUnreadRange(null);
      try { localStorage.removeItem(`chat_draft_${id}`); } catch {}
    } catch (err) {
      toast.error(err?.message || t('chat.sendFailed'));
      setInput(body);
    } finally {
      setSending(false);
    }
  };

  // ── Delete message ──
  const deleteMessage = async (msg) => {
    if (!window.confirm(t('chat.deleteMessage') || 'Delete this message?')) return;
    try {
      await api.delete(`/chat/messages/${msg.id}`);
      setMessages((prev) => prev.map((m) =>
        m.id === msg.id ? { ...m, deleted: true, body: null } : m
      ));
    } catch {
      toast.error(t('chat.failed'));
    }
  };

  // ── Mute / Unmute ──
  const toggleMute = async (duration = null) => {
    if (muteBusy) return;
    setMenuOpen(false);
    setMuteBusy(true);
    const next = !conversation?.muted;
    try {
      const r = await api.post(`/chat/conversations/${id}/mute`, { muted: next, duration: next ? duration : null });
      setConversation((c) => ({ ...c, muted: next, mutedUntil: r.data?.mutedUntil || null }));
      toast.success(next ? (t('chat.conversationMuted') || 'Conversation muted') : (t('chat.conversationUnmuted') || 'Conversation unmuted'));
    } catch (e) {
      toast.error(e.response?.data?.error || t('chat.failed') || 'Failed');
    } finally {
      setMuteBusy(false);
    }
  };

  // ── Favorite ──
  const toggleFavorite = async () => {
    setMenuOpen(false);
    const next = !isFavorite;
    try {
      await api.post(`/chat/conversations/${id}/favorite`, { favorite: next });
      setIsFavorite(next);
      toast.success(next ? (t('chat.menu.addedFavorite') || 'Added') : (t('chat.menu.removedFavorite') || 'Removed'));
    } catch (e) {
      toast.error(e.response?.data?.error || t('chat.failed') || 'Failed');
    }
  };

  // ── Report ──
  const handleReport = async () => {
    setMenuOpen(false);
    if (!window.confirm(t('chat.menu.reportConfirm') || 'Report this conversation?')) return;
    try {
      await api.post(`/chat/conversations/${id}/report`);
      toast.success(t('chat.menu.reported') || 'Report submitted');
    } catch (e) {
      toast.error(e.response?.data?.error || t('chat.failed') || 'Failed');
    }
  };

  // ── Clear chat (hidden for me only; server keeps them for others) ──
  const handleClearChat = async () => {
    setMenuOpen(false);
    if (!window.confirm(t('chat.menu.clearedConfirm') || 'Delete all messages?')) return;
    try {
      await api.post(`/chat/conversations/${id}/clear`);
      setMessages([]);
      setPinnedMessages([]);
      toast.success(t('chat.menu.clearedChat') || 'Chat cleared');
    } catch (e) {
      toast.error(e.response?.data?.error || t('chat.failed') || 'Failed');
    }
  };

  // ── Leave group ──
  const handleLeave = async () => {
    setMenuOpen(false);
    if (!window.confirm(t('chat.leaveGroupConfirm') || 'Leave this group?')) return;
    try {
      await api.post(`/chat/conversations/${id}/leave`);
      toast.success(t('chat.leftGroup') || 'Left group');
      nav('/chat');
    } catch (e) {
      toast.error(e.response?.data?.error || t('chat.failed') || 'Failed');
    }
  };

  // ── Pin / Unpin ──
  const handlePin = async (msg) => {
    const isPinned = pinnedMessages.some((p) => p.id === msg.id);
    try {
      await api.post(`/chat/messages/${msg.id}/pin`, {
        pinned: !isPinned, conversationId: Number(id),
      });
      if (!isPinned) {
        setPinnedMessages((prev) => [
          { id: msg.id, body: msg.body, senderUsername: msg.senderUsername, attachmentType: msg.attachmentType, pinnedAt: new Date() },
          ...prev.filter((p) => p.id !== msg.id),
        ]);
        toast.success(t('chat.messagePinned'));
      } else {
        setPinnedMessages((prev) => prev.filter((p) => p.id !== msg.id));
        toast.success(t('chat.messageUnpinned'));
      }
    } catch (e) { toast.error(e.response?.data?.error || t('chat.failed') || 'Failed'); }
  };

  // ── Star / Unstar ──
  const handleStar = async (msg) => {
    const isStarred = starredIds.has(msg.id);
    try {
      await api.post(`/chat/messages/${msg.id}/star`, { starred: !isStarred });
      setStarredIds((prev) => {
        const next = new Set(prev);
        if (isStarred) next.delete(msg.id); else next.add(msg.id);
        return next;
      });
      toast.success(isStarred ? (t('chat.removedFromStarred') || 'Removed from starred') : (t('chat.addedToStarred') || 'Added to starred'));
    } catch (e) { toast.error(e.response?.data?.error || t('chat.failed') || 'Failed'); }
  };

  // ── Forward ──
  const handleForward = async (targetConv) => {
    if (!forwardingMsg) return;
    try {
      await sendMessage(targetConv.id, forwardingMsg.body || '', {
        attachmentUrl: forwardingMsg.attachmentUrl || null,
        attachmentType: forwardingMsg.attachmentType || null,
        metadata: forwardingMsg.metadata || null,
      });
      toast.success(t('chat.forwarded'));
    } catch (err) {
      toast.error(err?.message || t('chat.forwardFailed') || 'Forward failed');
    } finally {
      setForwardingMsg(null);
    }
  };

  // ── Upload + send ──
  const uploadAndSend = async (file, kind = null) => {
    if (!file) return;
    const isImage = file.type.startsWith('image/');
    const isAudio = file.type.startsWith('audio/');
    const type = kind || (isImage ? 'image' : isAudio ? 'audio' : 'file');
    const maxBytes = type === 'image' ? 5 * 1024 * 1024 : type === 'audio' ? 10 * 1024 * 1024 : 20 * 1024 * 1024;
    if (file.size > maxBytes) {
      toast.error((t('chat.fileTooBig') || 'File too big. Max {n} MB').replace('{n}', maxBytes / 1024 / 1024));
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    try {
      const form = new FormData();
      form.append('file', file);
      const token = localStorage.getItem('token') || localStorage.getItem('admin_token');
      const res = await fetch(`${API_BASE}/media/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      if (!res.ok) throw new Error('Upload failed');
      const data = await res.json();
      setUploadProgress(100);
      const msg = await sendMessage(id, '', {
        attachmentUrl: data.url,
        attachmentType: type,
      });
      setMessages((prev) => prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]);
    } catch (err) {
      console.error('upload:', err);
      toast.error(t('chat.failedSendAttachment'));
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const onPickFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) uploadAndSend(file);
  };

  // ── Voice ──
  const startRecording = async () => {
    if (recording) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';
      const mr = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        clearInterval(recordTimerRef.current);
        setRecording(false);
        // recordSec in this closure is stale (captured when recording started)
        const duration = (Date.now() - recordStartRef.current) / 1000;
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
        if (duration < 1 || blob.size < 1000) {
          toast.info(t('chat.recordingTooShort'));
          return;
        }
        const ext = mr.mimeType.includes('mp4') ? 'm4a' : 'webm';
        const file = new File([blob], `voice-${Date.now()}.${ext}`, { type: mr.mimeType });
        await uploadAndSend(file, 'audio');
      };
      mediaRecorderRef.current = mr;
      mr.start(200);
      recordStartRef.current = Date.now();
      setRecording(true);
      setRecordSec(0);
      recordTimerRef.current = setInterval(() => setRecordSec((s) => s + 1), 1000);
    } catch (err) {
      console.error('mic:', err);
      toast.error(t('chat.micDenied'));
    }
  };

  const stopRecording = () => {
    if (!recording) return;
    try { mediaRecorderRef.current?.stop(); } catch {}
  };

  const cancelRecording = () => {
    if (!recording) return;
    try {
      mediaRecorderRef.current._cancelled = true;
      mediaRecorderRef.current.onstop = () => {
        mediaRecorderRef.current?.stream?.getTracks?.().forEach((t) => t.stop());
        clearInterval(recordTimerRef.current);
        setRecording(false);
      };
      mediaRecorderRef.current?.stop();
    } catch {}
  };

  useEffect(() => () => {
    clearInterval(recordTimerRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try { mediaRecorderRef.current.stop(); } catch {}
    }
  }, []);

  // ── React ──
  const handleReact = async (messageId, emoji) => {
    try {
      await sendReaction(messageId, emoji);
    } catch {
      toast.error(t('chat.reactionFailed'));
    }
  };

  // ── Export chat as .txt ──
  const handleExportChat = async () => {
    setMenuOpen(false);
    const loadingId = toast.info(t('chat.menu.exporting') || 'Preparing export…', { autoClose: false });
    try {
      const r = await api.get(`/chat/conversations/${id}/export`, { responseType: 'blob' });
      const blob = new Blob([r.data], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);

      const rawName = (conversation?.title || title || 'chat').toString();
      const safeName = rawName.replace(/[\\/:*?"<>|]/g, '').slice(0, 60).trim() || 'chat';
      const fname = `${safeName} - ${new Date().toISOString().slice(0, 10)}.txt`;

      const a = document.createElement('a');
      a.href = url;
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.dismiss(loadingId);
      toast.success(t('chat.menu.exportDone') || 'Export ready');
    } catch (e) {
      toast.dismiss(loadingId);
      toast.error(t('chat.failed') || 'Export failed');
      console.error('export:', e);
    }
  };

  // ── Select-mode helpers ──
  const enterSelectMode = (initialId = null) => {
    setSelectMode(true);
    setSelectedIds(initialId ? new Set([initialId]) : new Set());
  };
  const exitSelectMode = () => {
    setSelectMode(false);
    setSelectedIds(new Set());
  };
  const toggleSelect = (id) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };
  const selectAll = () => {
    const ids = new Set(messages.filter(m => !m.deleted).map(m => m.id));
    setSelectedIds(ids);
  };

  const bulkDelete = async () => {
    if (selectedIds.size === 0) return;
    const msg = t('chat.select.confirmDelete') || `Delete ${selectedIds.size} messages?`;
    if (!window.confirm(msg)) return;
    const ids = Array.from(selectedIds);
    try {
      const r = await api.post('/chat/messages/bulk-delete', { messageIds: ids });
      // The server only deletes messages I sent — mirror that locally
      setMessages(prev => prev.map(m =>
        selectedIds.has(m.id) && m.isMe ? { ...m, deleted: true, body: null, attachmentUrl: null } : m
      ));
      toast.success((t('chat.select.deleted') || 'Messages deleted').replace('{n}', r.data?.deleted ?? ids.length));
      exitSelectMode();
    } catch (e) {
      toast.error(e.response?.data?.error || t('chat.failed') || 'Failed');
    }
  };

  const bulkCopy = async () => {
    if (selectedIds.size === 0) return;
    const texts = messages
      .filter(m => selectedIds.has(m.id) && m.body && !m.deleted)
      .map(m => `${m.senderUsername}: ${m.body}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(texts);
      toast.success(t('chat.select.copied') || 'Copied');
      exitSelectMode();
    } catch {
      toast.error(t('chat.failed') || 'Failed');
    }
  };

  const bulkStar = async () => {
    if (selectedIds.size === 0) return;
    try {
      await Promise.all(Array.from(selectedIds).map(id =>
        api.post(`/chat/messages/${id}/star`, { starred: true }).catch(() => {})
      ));
      setStarredIds(prev => {
        const next = new Set(prev);
        for (const id of selectedIds) next.add(id);
        return next;
      });
      toast.success(t('chat.menu.addedToStarred') || 'Added to starred');
      exitSelectMode();
    } catch {
      toast.error(t('chat.failed') || 'Failed');
    }
  };

  // ── Load block status when a direct conversation loads ──
  useEffect(() => {
    if (!conversation || conversation.type !== 'direct') return;
    const other = conversation.participants?.find(p => !p.isMe);
    if (!other?.id) return;
    api.get(`/chat/users/${other.id}/block-status`)
      .then(r => setIsBlocked(!!r.data?.blocked))
      .catch(() => {});
  }, [conversation]);

  // ── Persist draft to localStorage ──
  useEffect(() => {
    try {
      if (input && input.trim()) localStorage.setItem(`chat_draft_${id}`, input);
      else localStorage.removeItem(`chat_draft_${id}`);
    } catch {}
  }, [input, id]);

  // ── Restore draft on mount / conversation change ──
  useEffect(() => {
    try {
      const saved = localStorage.getItem(`chat_draft_${id}`);
      if (saved) setInput(saved);
    } catch {}
    // eslint-disable-next-line
  }, [id]);

  // ── Derived ──
  const isGroup = conversation?.type === 'group';
  // How many other people need to have read a message before it's truly
  // "seen" -- 1 for a direct chat, everyone-but-me for a group. Matches
  // Flutter's MessageBubble, which already requires every other
  // participant (see otherParticipantIds there).
  const otherParticipantCount = (conversation?.participants || []).filter((p) => !p.isMe).length;
  const other = !isGroup ? conversation?.participants?.find((p) => !p.isMe) : null;
  const title = conversation?.title || other?.username || 'Chat';
  const online = other && isUserOnline(other.id);

  // ── In-chat search matches ──
  const inChatMatchIds = (() => {
    const q = inChatSearchQuery.trim().toLowerCase();
    if (!q) return new Set();
    const ids = new Set();
    for (const m of messages) {
      if (m.deleted || !m.body) continue;
      if (m.body.toLowerCase().includes(q)) ids.add(m.id);
    }
    return ids;
  })();

  if (loading) {
    return (
      <div className="chat-wallpaper flex h-screen items-center justify-center supports-[height:100dvh]:h-[100dvh]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-[#00a884]" />
      </div>
    );
  }

  if (!conversation) {
    return (
      <div className="chat-wallpaper flex h-screen items-center justify-center px-6 supports-[height:100dvh]:h-[100dvh]">
        <div className="w-full max-w-sm rounded-3xl border border-line bg-surface px-6 py-10 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-pine/10 text-pine">
            <Info className="h-6 w-6" strokeWidth={2} />
          </div>
          <p className="text-[15px] font-semibold text-ink">{t('chat.notFound') || 'Conversation not found'}</p>
          <button
            onClick={() => nav('/chat')}
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-[#00a884] px-5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#019476] dark:hover:bg-[#06cf9c]"
          >
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
            {t('chat.backToChats') || 'Back to chats'}
          </button>
        </div>
      </div>
    );
  }

  // The typing indicator already shows as a bubble in the message list
  // (see the trailing item in the thread body) -- this header line stays
  // on online/last-seen/member-count only, never "typing…".
  const statusLine = online
    ? (t('chat.online') || 'online')
    : isGroup
    ? (t('chat.members') || '{n} members').replace('{n}', conversation.participants?.length || 0)
    : (getLastSeen(other?.id, other?.lastSeen))
    ? formatLastSeen(getLastSeen(other?.id, other?.lastSeen), t)
    : (t('chat.offline') || 'offline');
  const statusLive = online;

  const unreadMsgs = unreadRange
    ? messages.filter((m) => !m.isMe && m.senderId !== 0 && !m.deleted && m.id > unreadRange.after && m.id <= unreadRange.upto)
    : [];
  const unreadStartId = unreadMsgs[0]?.id ?? null;

  return (
    <div className="relative flex h-screen flex-col bg-paper supports-[height:100dvh]:h-[100dvh]">

      {/* ── Header ── */}
      <header className="relative z-20 flex h-16 shrink-0 items-center gap-1 border-b border-line bg-surface px-2 sm:gap-2 sm:px-4 lg:px-6">
        <IconButton onClick={() => nav('/chat')} label={t('chat.back')}>
          <ArrowLeft className="h-5 w-5 rtl:rotate-180" strokeWidth={2} />
        </IconButton>

        <button
          type="button"
          onClick={() => nav(`/chat/${id}/info`)}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-1.5 py-1 text-start transition-colors duration-150 hover:bg-raised"
        >
          <ChatAvatar name={title} type={isGroup ? 'group' : 'direct'} online={online} size="md" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-semibold leading-tight text-ink">{title}</span>
            <span className={`mt-0.5 flex items-center gap-1.5 truncate text-xs leading-tight ${statusLive ? 'font-medium text-pine' : 'text-slate'}`}>
              {online && (
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#00a884]" />
              )}
              <span className="truncate">{statusLine}</span>
            </span>
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-0.5">
          <span className="hidden sm:inline-flex">
            <IconButton onClick={() => setInChatSearchOpen(true)} label={t('chat.menu.search') || 'Search'}>
              <Search className="h-[18px] w-[18px]" strokeWidth={2} />
            </IconButton>
          </span>
          <div className="relative">
            <IconButton onClick={() => setMenuOpen((v) => !v)} label={t('chat.conversationMenu')} active={menuOpen}>
              <MoreVertical className="h-[18px] w-[18px]" strokeWidth={2} />
            </IconButton>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => { setMenuOpen(false); setMuteSubmenuOpen(false); }} />
                <div className="chat-pop absolute end-0 top-full z-50 mt-2 w-64 origin-top-right overflow-hidden rounded-2xl border border-line bg-surface py-1.5 shadow-xl shadow-black/10 rtl:origin-top-left dark:shadow-black/50">
                  <MenuRow icon={<Info className="h-[18px] w-[18px]" strokeWidth={2} />} label={t('chat.menu.contactInfo') || 'Contact info'} onClick={() => { setMenuOpen(false); nav(`/chat/${id}/info`); }} />
                  <MenuRow icon={<Search className="h-[18px] w-[18px]" strokeWidth={2} />} label={t('chat.menu.search') || 'Search'} onClick={() => { setMenuOpen(false); setInChatSearchOpen(true); }} />
                  <MenuRow icon={<CheckSquare className="h-[18px] w-[18px]" strokeWidth={2} />} label={t('chat.menu.selectMessages') || 'Select messages'} onClick={() => { setMenuOpen(false); enterSelectMode(); }} />
                  <div className="relative">
                    <MenuRow
                      icon={conversation?.muted ? <BellOff className="h-[18px] w-[18px]" strokeWidth={2} /> : <Bell className="h-[18px] w-[18px]" strokeWidth={2} />}
                      label={conversation?.muted ? (t('chat.menu.unmute') || 'Unmute') : (t('chat.menu.muteNotifications') || 'Mute notifications')}
                      onClick={() => { if (conversation?.muted) { toggleMute(); setMenuOpen(false); } else setMuteSubmenuOpen(v => !v); }}
                      trailing={!conversation?.muted && <ChevronRight className={`h-4 w-4 text-mute transition-transform duration-150 rtl:rotate-180 ${muteSubmenuOpen ? 'rotate-90 rtl:rotate-90' : ''}`} />}
                    />
                    {muteSubmenuOpen && !conversation?.muted && (
                      <div className="mx-2 mb-1 overflow-hidden rounded-xl bg-raised">
                        <SubMenuRow label={t('chat.menu.mute8h') || '8 hours'} onClick={() => { setMuteSubmenuOpen(false); toggleMute('8h'); }} />
                        <SubMenuRow label={t('chat.menu.mute1w') || '1 week'} onClick={() => { setMuteSubmenuOpen(false); toggleMute('1w'); }} />
                        <SubMenuRow label={t('chat.menu.muteAlways') || 'Always'} onClick={() => { setMuteSubmenuOpen(false); toggleMute('always'); }} />
                      </div>
                    )}
                  </div>
                  <MenuRow
                    icon={<Star className="h-[18px] w-[18px]" strokeWidth={2} fill={isFavorite ? 'currentColor' : 'none'} />}
                    label={isFavorite ? (t('chat.menu.removeFavorite') || 'Remove from Favorites') : (t('chat.menu.addFavorite') || 'Add to Favorites')}
                    onClick={toggleFavorite}
                  />
                  <MenuRow icon={<Download className="h-[18px] w-[18px]" strokeWidth={2} />} label={t('chat.menu.exportChat') || 'Export chat'} onClick={handleExportChat} />
                  <MenuRow icon={<Archive className="h-[18px] w-[18px]" strokeWidth={2} />} label={t('chat.menu.closeChat') || 'Close chat'} onClick={() => { setMenuOpen(false); toast.success(t('chat.menu.chatClosed') || 'Chat closed'); nav('/chat'); }} />
                  {isGroup && (conversation?.myRole === 'owner' || conversation?.myRole === 'admin') && (
                    <MenuRow icon={<UserPlus className="h-[18px] w-[18px]" strokeWidth={2} />} label={t('chat.menu.addParticipants') || 'Add participants'} onClick={() => { setMenuOpen(false); setAddMembersOpen(true); }} />
                  )}
                  {isGroup && (conversation?.myRole === 'owner' || conversation?.myRole === 'admin') && (
                    <MenuRow icon={<Pencil className="h-[18px] w-[18px]" strokeWidth={2} />} label={t('chat.editGroup') || 'Edit group'} onClick={() => { setMenuOpen(false); setEditGroupOpen(true); }} />
                  )}
                  <div className="mx-4 my-1.5 border-t border-line" />
                  {!isGroup && (
                    <MenuRow
                      icon={<Ban className="h-[18px] w-[18px]" strokeWidth={2} />}
                      label={isBlocked ? (t('chat.menu.unblock') || 'Unblock') : (t('chat.menu.block') || 'Block')}
                      onClick={async () => {
                        setMenuOpen(false);
                        const other = conversation?.participants?.find(p => !p.isMe);
                        if (!other?.id) return;
                        if (!isBlocked) {
                          const msg = t('chat.menu.blockConfirm') || 'Block this contact?';
                          if (!window.confirm(msg)) return;
                          try {
                            await api.post(`/chat/users/${other.id}/block`);
                            setIsBlocked(true);
                            toast.success(t('chat.menu.blockedUser') || 'User blocked');
                          } catch (e) { toast.error(e.response?.data?.error || t('chat.failed')); }
                        } else {
                          try {
                            await api.delete(`/chat/users/${other.id}/block`);
                            setIsBlocked(false);
                            toast.success(t('chat.menu.unblockedUser') || 'User unblocked');
                          } catch (e) { toast.error(e.response?.data?.error || t('chat.failed')); }
                        }
                      }}
                    />
                  )}
                  <MenuRow icon={<Flag className="h-[18px] w-[18px]" strokeWidth={2} />} label={t('chat.menu.report') || 'Report'} onClick={handleReport} />
                  <MenuRow icon={<Trash2 className="h-[18px] w-[18px]" strokeWidth={2} />} label={t('chat.menu.clearChat') || 'Clear chat'} onClick={handleClearChat} />
                  {isGroup && conversation?.myRole !== 'owner' && (
                    <MenuRow icon={<LogOut className="h-[18px] w-[18px]" strokeWidth={2} />} label={t('chat.leaveGroup') || 'Leave group'} danger onClick={handleLeave} />
                  )}
                  <MenuRow
                    icon={<Trash2 className="h-[18px] w-[18px]" strokeWidth={2} />}
                    label={isGroup ? (t('chat.menu.deleteChat') || 'Delete group') : (t('chat.menu.deleteChat') || 'Delete chat')}
                    danger
                    onClick={async () => {
                      setMenuOpen(false);
                      const msg = isGroup ? (t('chat.deleteGroupConfirm') || 'Delete this group for everyone?') : (t('chat.deleteChatConfirm') || 'Delete this chat?');
                      if (!window.confirm(msg)) return;
                      try { await api.delete(`/chat/conversations/${id}`); toast.success(t('chat.chatDeleted') || 'Chat deleted'); nav('/chat'); }
                      catch (e) { toast.error(e.response?.data?.error || t('chat.failed') || 'Failed'); }
                    }}
                  />
                </div>
              </>
            )}
          </div>
        </div>

        {/* ── Select-mode action bar: takes over the header, same height and surface ── */}
        {selectMode && (
          <div className="absolute inset-0 z-30 flex items-center gap-1 bg-surface px-2 sm:gap-2 sm:px-4 lg:px-6">
            <IconButton onClick={exitSelectMode} label="Close">
              <X className="h-5 w-5" strokeWidth={2.2} />
            </IconButton>
            <div className="min-w-0 flex-1 px-1">
              <div className="truncate text-[15px] font-semibold text-ink">
                {selectedIds.size === 0
                  ? (t('chat.select.none') || 'Select messages')
                  : selectedIds.size === 1
                    ? (t('chat.select.one') || '1 selected')
                    : (t('chat.select.many') || '{n} selected').replace('{n}', selectedIds.size)}
              </div>
            </div>
            <div className="flex items-center gap-0.5 rounded-full bg-raised p-1">
              <IconButton onClick={selectAll} label={t('chat.select.all') || 'Select all'} size="sm">
                <CheckSquare size={18} strokeWidth={2.2} />
              </IconButton>
              <IconButton onClick={bulkCopy} disabled={selectedIds.size === 0} label={t('chat.select.copy') || 'Copy'} size="sm">
                <Copy size={18} strokeWidth={2.2} />
              </IconButton>
              <IconButton onClick={bulkStar} disabled={selectedIds.size === 0} label={t('chat.select.star') || 'Star'} size="sm">
                <Star size={18} strokeWidth={2.2} />
              </IconButton>
              <IconButton onClick={bulkDelete} disabled={selectedIds.size === 0} label={t('chat.select.delete') || 'Delete'} size="sm" danger>
                <Trash2 size={18} strokeWidth={2.2} />
              </IconButton>
            </div>
          </div>
        )}
      </header>

      {/* ── In-chat search bar ── */}
      {inChatSearchOpen && (
        <div className="z-10 flex h-14 shrink-0 items-center gap-2 border-b border-line bg-surface px-3 sm:px-4 lg:px-6">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
            <input
              autoFocus
              type="text"
              value={inChatSearchQuery}
              onChange={(e) => setInChatSearchQuery(e.target.value)}
              placeholder={t('chat.inChatSearchPlaceholder') || 'Search in this chat…'}
              className="h-10 w-full rounded-full border border-transparent bg-raised ps-10 pe-4 text-sm text-ink placeholder:text-mute transition-colors duration-150 focus:border-pine/40 focus:bg-surface focus-visible:ring-4 focus-visible:ring-pine/10 focus-visible:ring-offset-0"
            />
          </div>
          {inChatSearchQuery.trim() && (
            <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${
              inChatMatchIds.size === 0 ? 'bg-raised text-slate' : 'bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200'
            }`}>
              {inChatMatchIds.size === 0
                ? (t('chat.noMatches') || 'No matches')
                : inChatMatchIds.size === 1
                  ? (t('chat.matchCountOne') || '1 match')
                  : (t('chat.matchesCount') || '{n} matches').replace('{n}', inChatMatchIds.size)}
            </span>
          )}
          <IconButton onClick={() => { setInChatSearchOpen(false); setInChatSearchQuery(''); }} label={t('chat.closeSearch') || 'Close search'}>
            <X className="h-5 w-5" strokeWidth={2} />
          </IconButton>
        </div>
      )}

      {/* ── Pinned strip ── */}
      {pinnedMessages.length > 0 && (
        <div className="z-10 shrink-0 border-b border-line bg-surface">
          <button
            type="button"
            onClick={() => setPinnedOpen((v) => !v)}
            className="flex w-full items-center gap-3 px-3 py-2 text-start transition-colors duration-150 hover:bg-raised sm:px-4 lg:px-6"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-pine/10 text-pine">
              <Pin className="h-3.5 w-3.5" strokeWidth={2.2} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold text-pine">{(t('chat.pinnedCount') || '{n} pinned').replace('{n}', pinnedMessages.length)}</span>
              <span className="block truncate text-[13px] text-ink">
                {pinnedMessages[0]?.body || t('chat.attachment') || 'Attachment'}
              </span>
            </span>
            <ChevronDown className={`h-4 w-4 shrink-0 text-mute transition-transform duration-150 ${pinnedOpen ? 'rotate-180' : ''}`} />
          </button>
          {pinnedOpen && (
            <ul className="max-h-44 overflow-y-auto border-t border-line py-1">
              {pinnedMessages.map((p) => (
                <li key={p.id} className="group flex items-center gap-2 px-3 transition-colors duration-150 hover:bg-raised sm:px-4 lg:px-6">
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById(`msg-${p.id}`);
                      if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        el.classList.add('ring-2', 'ring-[#00a884]', 'rounded-lg');
                        setTimeout(() => el.classList.remove('ring-2', 'ring-[#00a884]', 'rounded-lg'), 2000);
                      }
                    }}
                    className="min-w-0 flex-1 border-s-2 border-pine/40 py-2 ps-3 text-start"
                  >
                    <div className="text-xs font-semibold text-ink">{p.senderUsername}</div>
                    <div className="truncate text-[13px] text-slate">
                      {p.body || (p.attachmentType === 'image' ? '📷 ' + (t('chat.photo') || 'Photo') : p.attachmentType === 'audio' ? '🎤 ' + (t('chat.voiceMessage') || 'Voice') : p.attachmentType === 'result' ? uiText("🏆 Result") : uiText("📎 File"))}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePin(p)}
                    aria-label={t('chat.unpin')}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate transition duration-150 hover:bg-surface hover:text-pine [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
                  >
                    <PinOff className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* ── Messages ── */}
      <div ref={scrollRef} onScroll={handleScroll} className="chat-wallpaper relative flex-1 overflow-y-auto">
        <div className="relative z-10 mx-auto flex min-h-full w-full max-w-[920px] flex-col px-3 pb-4 pt-2 sm:px-6 lg:px-10">
          {messages.length === 0 ? (
            <div className="flex flex-1 items-center justify-center py-12">
              <div className="w-full max-w-xs rounded-3xl border border-line bg-surface/85 px-6 py-9 text-center shadow-sm backdrop-blur-sm">
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-600/25 dark:shadow-emerald-900/40">
                  <Hand className="h-7 w-7" strokeWidth={2} />
                </div>
                <p className="text-lg font-semibold tracking-tight text-ink">
                  {t('chat.sayHello') || 'Say hello'}
                </p>
                <p className="mx-auto mt-1.5 max-w-[15rem] text-sm leading-relaxed text-slate">
                  {t('auto.send_the_first_message_to_start_the_conversat') || 'Send the first message to start the conversation.'}
                </p>
              </div>
            </div>
          ) : (
            groupMessagesByDay(messages).map((group) => (
              <div key={group.key}>
                <div className="my-5 flex items-center gap-3">
                  <span className="h-px flex-1 bg-gradient-to-r from-transparent to-line rtl:bg-gradient-to-l" />
                  <span className="rounded-full border border-line bg-surface/90 px-3 py-1 text-[11px] font-semibold tabular-nums text-slate shadow-sm backdrop-blur-sm">
                    {formatDayLabel(group.date, t)}
                  </span>
                  <span className="h-px flex-1 bg-gradient-to-l from-transparent to-line rtl:bg-gradient-to-r" />
                </div>
                {group.messages.map((m, idx) => {
                  const prev = group.messages[idx - 1];
                  const next = group.messages[idx + 1];
                  const startsUnread = m.id === unreadStartId;
                  const sameSender = prev && prev.senderId === m.senderId && !startsUnread;
                  // Last message in a consecutive run from this sender --
                  // that's the one that gets the avatar, matching Telegram.
                  const isLastInRun = !next || next.senderId !== m.senderId;
                  const msgSender = conversation?.participants?.find((p) => p.id === m.senderId);
                  return (
                    <Fragment key={m.id}>
                    {startsUnread && (
                      <div ref={unreadDividerRef} role="separator" className="my-5 flex scroll-mt-6 items-center gap-3">
                        <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#00a884]/40 rtl:bg-gradient-to-l" />
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#00a884]/25 bg-surface px-3.5 py-1 text-xs font-semibold tabular-nums text-[#00795f] shadow-sm dark:border-[#00a884]/30 dark:bg-[#0f2a24] dark:text-[#5fe0c0]">
                          <ChevronDown className="h-3.5 w-3.5" strokeWidth={2.4} />
                          {unreadMsgs.length === 1
                            ? (t('chat.unreadDivider.one') || '1 unread message')
                            : (t('chat.unreadDivider.many') || '{n} unread messages').replace('{n}', unreadMsgs.length)}
                        </span>
                        <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#00a884]/40 rtl:bg-gradient-to-r" />
                      </div>
                    )}
                    <MessageBubble
                      msg={m}
                      isGroup={isGroup}
                      otherParticipantCount={otherParticipantCount}
                      sameSender={sameSender}
                      showAvatar={isLastInRun}
                      senderAvatar={msgSender?.avatar}
                      senderName={msgSender?.username || m.senderUsername || ''}
                      myId={user?.id}
                      searchHighlight={inChatMatchIds.has(m.id)}
                      selectMode={selectMode}
                      selected={selectedIds.has(m.id)}
                      onToggleSelect={toggleSelect}
                      onDelete={() => deleteMessage(m)}
                      onReply={(msg) => setReplyingTo(msg)}
                      onReact={handleReact}
                      onForward={(msg) => setForwardingMsg(msg)}
                      onPin={handlePin}
                      isPinned={pinnedMessages.some((p) => p.id === m.id)}
                      onStar={handleStar}
                      isStarred={starredIds.has(m.id)}
                    />
                    </Fragment>
                  );
                })}
              </div>
            ))
          )}

          {typingUsers.size > 0 && (
            <div dir="ltr" className="mt-4 flex justify-start">
              <div className="chat-bubble-received inline-flex items-center gap-1.5 rounded-2xl rounded-tl-md px-4 py-3.5" aria-label={t('chat.typing') || 'typing…'}>
                <span className="chat-typing-dot h-2 w-2 rounded-full bg-pine" />
                <span className="chat-typing-dot h-2 w-2 rounded-full bg-pine" />
                <span className="chat-typing-dot h-2 w-2 rounded-full bg-pine" />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* ── Composer ── */}
      <form onSubmit={send} className="shrink-0 border-t border-line bg-surface px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 lg:px-10">
        <div className="mx-auto max-w-[920px]">

          {/* Reply preview — attached to the composer it belongs to */}
          {!selectMode && replyingTo && (
            <div className="mb-2 flex items-center gap-3 rounded-2xl border-s-4 border-[#00a884] bg-raised py-2 pe-1.5 ps-3">
              <Reply className="h-4 w-4 shrink-0 text-pine rtl:-scale-x-100" strokeWidth={2} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold text-pine">
                  {t('chat.replyingTo') || 'Replying to'} {replyingTo.senderUsername}
                </div>
                <div className="truncate text-[13px] text-slate">
                  {replyingTo.body || (replyingTo.attachmentType === 'image' ? uiText("Photo") : replyingTo.attachmentType === 'audio' ? uiText("Voice message") : uiText("Attachment"))}
                </div>
              </div>
              <IconButton onClick={() => setReplyingTo(null)} label={t('chat.cancelReply')} size="sm">
                <X className="h-4 w-4" strokeWidth={2} />
              </IconButton>
            </div>
          )}

          {/* Upload in progress */}
          {uploading && (
            <div className="mb-2 flex items-center gap-2.5 rounded-2xl bg-raised px-3.5 py-2.5 text-xs font-medium text-slate">
              <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-line border-t-[#00a884]" />
              {(t('chat.uploading') || 'Uploading… {n}%').replace('{n}', uploadProgress)}
            </div>
          )}

          {recording ? (
            <div className="flex items-center gap-2">
              <div className="flex h-12 flex-1 items-center gap-3 rounded-full border border-red-200 bg-red-50 pe-4 ps-1.5 dark:border-red-400/20 dark:bg-red-500/10">
                <button
                  type="button"
                  onClick={cancelRecording}
                  aria-label={t('chat.cancelRecording')}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-red-600 transition-colors duration-150 hover:bg-red-100 dark:text-red-300 dark:hover:bg-red-500/15"
                >
                  <X className="h-5 w-5" strokeWidth={2} />
                </button>
                <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-red-500" />
                <span className="shrink-0 text-sm font-semibold tabular-nums text-ink">
                  {fmtDuration(recordSec)}
                </span>
                <span className="truncate text-xs text-slate">
                  {t('chat.recordingHint') || 'Recording… tap send when done'}
                </span>
              </div>
              <button
                type="button"
                onClick={stopRecording}
                aria-label={t('chat.sendVoice')}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#00a884] text-white shadow-md shadow-emerald-700/20 transition duration-150 hover:bg-[#019476] active:scale-95 dark:shadow-black/30 dark:hover:bg-[#06cf9c]"
              >
                <Send className="h-5 w-5 rtl:-scale-x-100" strokeWidth={2.2} />
              </button>
            </div>
          ) : (
            <div className="flex items-end gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,audio/*,application/pdf,.doc,.docx,.txt"
                onChange={onPickFile}
                className="hidden"
              />

              {/* The pill: emoji · text · attach */}
              <div className="flex min-h-[48px] flex-1 items-end gap-0.5 rounded-3xl border border-line bg-raised px-1 py-1 transition-[border-color,box-shadow,background-color] duration-150 focus-within:border-pine/40 focus-within:bg-surface focus-within:ring-4 focus-within:ring-pine/10">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setComposerEmojiOpen((v) => !v)}
                    aria-label={uiText("Emoji")}
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors duration-150 hover:bg-line/60 hover:text-pine ${composerEmojiOpen ? 'text-pine' : 'text-mute'}`}
                  >
                    <Smile className="h-[22px] w-[22px]" strokeWidth={1.9} />
                  </button>
                  <div className="absolute bottom-full start-0 w-80 max-w-[calc(100vw-1.5rem)]">
                    <EmojiPicker
                      open={composerEmojiOpen}
                      onPick={(emoji) => { onInput(input + emoji); setComposerEmojiOpen(false); }}
                      onClose={() => setComposerEmojiOpen(false)}
                    />
                  </div>
                </div>

                <textarea
                  value={input}
                  onChange={(e) => onInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(e); }
                  }}
                  placeholder={connected ? (t('auto.message') || 'Message…') : (t('chat.connecting') || 'Connecting…')}
                  rows={1}
                  className="max-h-32 min-h-[40px] flex-1 resize-none border-0 bg-transparent px-1.5 py-2 text-[15px] leading-6 text-ink placeholder:text-mute focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
                  onInput={(e) => {
                    e.target.style.height = 'auto';
                    e.target.style.height = Math.min(e.target.scrollHeight, 128) + 'px';
                  }}
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={sending || uploading}
                  aria-label={t('chat.attachFile')}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-mute transition-colors duration-150 hover:bg-line/60 hover:text-pine disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Paperclip className="h-5 w-5" strokeWidth={2} />
                </button>
              </div>

              {input.trim() ? (
                <button
                  key="send"
                  type="submit"
                  disabled={sending || !connected}
                  aria-label={t('chat.sendMessage')}
                  className="chat-pop flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#00a884] text-white shadow-md shadow-emerald-700/20 transition duration-150 hover:bg-[#019476] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 dark:shadow-black/30 dark:hover:bg-[#06cf9c]"
                >
                  <Send className="h-5 w-5 rtl:-scale-x-100" strokeWidth={2.2} />
                </button>
              ) : (
                <button
                  key="mic"
                  type="button"
                  onClick={startRecording}
                  disabled={!connected || uploading}
                  aria-label={t('chat.recordVoice')}
                  className="chat-pop flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#00a884] text-white shadow-md shadow-emerald-700/20 transition duration-150 hover:bg-[#019476] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 dark:shadow-black/30 dark:hover:bg-[#06cf9c]"
                >
                  <Mic className="h-5 w-5" strokeWidth={2.2} />
                </button>
              )}
            </div>
          )}
        </div>
      </form>

      {/* ── Scroll FAB ── */}
      {showScrollFab && (
        <button
          type="button"
          onClick={scrollToBottom}
          aria-label={t('chat.scrollToBottom')}
          className="chat-pop absolute bottom-24 end-4 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-slate shadow-lg shadow-black/10 transition duration-150 hover:-translate-y-0.5 hover:text-pine hover:shadow-xl sm:end-6 lg:end-10 dark:shadow-black/40"
        >
          <ChevronDown className="h-5 w-5" strokeWidth={2.2} />
        </button>
      )}

      <ChatPickerSheet
        open={!!forwardingMsg}
        onClose={() => setForwardingMsg(null)}
        onSend={handleForward}
      />

      <AddMembersSheet
        open={addMembersOpen}
        conversationId={id}
        existingIds={(conversation?.participants || []).map((p) => p.id)}
        onClose={() => setAddMembersOpen(false)}
        onAdded={() => {
          api.get(`/chat/conversations/${id}`).then((r) => setConversation(r.data)).catch(() => {});
        }}
      />

      <EditGroupModal
        open={editGroupOpen}
        conv={conversation}
        onClose={() => setEditGroupOpen(false)}
        onSaved={() => {
          api.get(`/chat/conversations/${id}`).then((r) => setConversation(r.data)).catch(() => {});
        }}
      />
    </div>
  );
}


function IconButton({ onClick, label, children, disabled = false, active = false, danger = false, size = 'md' }) {
  const dim = size === 'sm' ? 'h-9 w-9' : 'h-10 w-10';
  const tone = danger
    ? 'text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10'
    : active
      ? 'bg-raised text-ink'
      : 'text-slate hover:bg-raised hover:text-ink';
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`flex ${dim} shrink-0 items-center justify-center rounded-full transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 ${tone}`}
    >
      {children}
    </button>
  );
}

function MenuRow({ icon, label, onClick, danger = false, trailing = null }) {
  return (
    <button type="button" onClick={onClick}
      className={`flex w-full items-center gap-3 px-4 py-2.5 text-start text-sm font-medium transition-colors duration-150 ${
        danger
          ? 'text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10'
          : 'text-ink hover:bg-raised'
      }`}>
      <span className={danger ? 'text-red-600 dark:text-red-400' : 'text-slate'}>{icon}</span>
      <span className="flex-1">{label}</span>
      {trailing}
    </button>
  );
}

function SubMenuRow({ label, onClick }) {
  return (
    <button type="button" onClick={onClick}
      className="flex w-full items-center ps-11 pe-4 py-2 text-start text-[13px] font-medium text-ink transition-colors duration-150 hover:bg-line/60">
      {label}
    </button>
  );
}
