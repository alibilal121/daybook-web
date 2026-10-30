import {cookieMode,socketAuth} from '../browserSession';
import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import api from '../api/client';
import { useAuth } from './AuthContext';

const Ctx = createContext(null);

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'https://realtime.erydu.com';

export function ChatProvider({ children }) {
  const { token, isAuthenticated, user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  // The conversation fetch snapshots each participant's last_seen once, on
  // load -- it never updates again on its own. When someone goes offline
  // mid-session, the header should say "just now", not whatever stale
  // timestamp came back at page load (which read as e.g. "15 minutes ago"
  // right as they left, or flickered from "online" straight to an old
  // time). This tracks the actual moment presence flips offline instead.
  const [lastSeenOverrides, setLastSeenOverrides] = useState({});
  const listenersRef = useRef(new Map());

  // ── Connect socket when authenticated ──
  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (socket) { socket.disconnect(); setSocket(null); }
      return;
    }

    const s = io(SOCKET_URL, {
      path: '/api/chat/socket',
      auth: cb => {socketAuth(token).then(cb).catch(()=>cb({}));},
      withCredentials:cookieMode,
      transports: ['polling', 'websocket'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    s.on('connect', () => { setConnected(true); });
    s.on('disconnect', () => { setConnected(false); });
    s.on('connect_error', (e) => {
      console.warn('[chat] connect_error', e.message);
      setConnected(false);
    });

    s.on('chat:message', (rawMsg) => {
      // The server computes isMe once, relative to whoever sent the
      // message, but this same payload is broadcast to every participant
      // in the room -- trusting it here would show the sender's message
      // as mine on every other participant's screen too. Recompute it
      // for this viewer instead.
      const msg = { ...rawMsg, isMe: rawMsg.senderId === user?.id };
      // Notify subscribers for this conversation
      const key = `msg:${msg.conversationId}`;
      listenersRef.current.get(key)?.forEach(fn => fn(msg));
      // Refresh conversation list preview
      refreshConversations();
    });

    s.on('chat:notification', ({ conversationId, message }) => {
      refreshConversations();
      const key = `notif:${conversationId}`;
      listenersRef.current.get(key)?.forEach(fn => fn(message));
      // Notify the app for possible in-app navigation
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('chat:notif', {
          detail: { conversationId, messageId: message?.id },
        }));
      }
    });

    s.on('chat:typing', (data) => {
      const key = `typing:${data.conversationId}`;
      listenersRef.current.get(key)?.forEach(fn => fn(data));
    });

    s.on('chat:read', (data) => {
      const key = `read:${data.conversationId}`;
      listenersRef.current.get(key)?.forEach(fn => fn(data));
    });

    // ── Pin / unpin a message ──
    s.on('chat:pin', (data) => {
      listenersRef.current.get('chat:pin')?.forEach(fn => fn(data));
    });

    // ── Conversation list lifecycle: added to a group, renamed/avatar/role
    // changed, or deleted/left. None of these carry enough to hand-splice
    // into local state safely, so just resync from REST. ──
    s.on('chat:conversation-added', () => {
      refreshConversations();
    });

    s.on('chat:conversation-updated', () => {
      refreshConversations();
    });

    s.on('chat:conversation-deleted', (data) => {
      refreshConversations();
      const key = `conv-deleted:${data.conversationId}`;
      listenersRef.current.get(key)?.forEach(fn => fn(data));
    });

    s.on('chat:reaction', ({ messageId, userId, emoji, added, removed, reactions }) => {
      // `reactions` is the server's full { emoji: [userIds] } map for the message — authoritative
      const payload = { messageId, userId, emoji, added, removed, reactions };
      const key = `reaction:${messageId}`;
      listenersRef.current.get(key)?.forEach(fn => fn(payload));
      // Also broadcast a room-wide refresh signal
      listenersRef.current.get('reaction:any')?.forEach(fn => fn(payload));
    });

    s.on('chat:presence', ({ userId, online }) => {
      setOnlineUsers(prev => {
        const next = new Set(prev);
        if (online) next.add(userId); else next.delete(userId);
        return next;
      });
      if (!online) {
        setLastSeenOverrides(prev => ({ ...prev, [userId]: new Date().toISOString() }));
      }
    });

    // Sent once, right after this socket connects: who's already online.
    // 'chat:presence' broadcasts only reach sockets that were already
    // connected at the moment they fired, so without this a freshly
    // connected/reconnected socket (e.g. after a page refresh) starts
    // with an empty onlineUsers set and wrongly shows everyone offline
    // until their connection state happens to change again.
    s.on('chat:presence:sync', ({ onlineUserIds }) => {
      setOnlineUsers(new Set(onlineUserIds));
    });

    setSocket(s);
    return () => { s.disconnect(); };
    // user?.id is included so every handler registered above (isMe
    // computation in particular) closes over the CURRENT user identity,
    // not whatever user happened to be (possibly still null) the instant
    // this effect first ran relative to token/isAuthenticated becoming
    // true.
    // eslint-disable-next-line
  }, [isAuthenticated, token, user?.id]);

  // "Online" means the tab is actually in the foreground (how
  // WhatsApp/Telegram/Messenger all do it), not just "the socket happens
  // to still be connected" -- a backgrounded tab's socket can stay alive
  // for a while and would otherwise show as online long after someone
  // actually switched away. The socket itself is left connected either
  // way, so messages/notifications still arrive in the background.
  useEffect(() => {
    if (!socket) return;
    const reportVisibility = () => {
      socket.emit('chat:active', { active: !document.hidden });
    };
    document.addEventListener('visibilitychange', reportVisibility);
    reportVisibility();
    return () => document.removeEventListener('visibilitychange', reportVisibility);
  }, [socket]);

  // ── Load conversations + unread ──
  const refreshConversations = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const [cRes, uRes] = await Promise.all([
        api.get('/chat/conversations'),
        api.get('/chat/unread-count'),
      ]);
      setConversations(cRes.data || []);
      setUnreadCount(uRes.data?.total || 0);
    } catch {}
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) refreshConversations();
  }, [isAuthenticated, refreshConversations]);

  // Poll as a safety net every 30s
  useEffect(() => {
    if (!isAuthenticated) return;
    const id = setInterval(refreshConversations, 30000);
    return () => clearInterval(id);
  }, [isAuthenticated, refreshConversations]);

  // ── Subscribe helpers ──
  const subscribe = useCallback((channel, fn) => {
    if (!listenersRef.current.has(channel)) {
      listenersRef.current.set(channel, new Set());
    }
    listenersRef.current.get(channel).add(fn);
    return () => {
      listenersRef.current.get(channel)?.delete(fn);
    };
  }, []);

  // ── Actions ──
  const sendMessage = useCallback((conversationId, body, opts = {}) => {
    // Backward-compatible: opts can be a string (replyToId) or an object
    const {
      replyToId = null,
      attachmentUrl = null,
      attachmentType = null,
      metadata = null,
    } = typeof opts === 'string' ? { replyToId: opts } : opts;

    return new Promise((resolve, reject) => {
      if (!socket?.connected) return reject(new Error('Not connected'));
      socket.emit(
        'chat:message',
        { conversationId, body, replyToId, attachmentUrl, attachmentType, metadata },
        (resp) => {
          if (resp?.error) return reject(new Error(resp.error));
          resolve(resp.message);
        }
      );
    });
  }, [socket]);

  const emitTyping = useCallback((conversationId, isTyping) => {
    if (!socket?.connected) return;
    socket.emit('chat:typing', { conversationId, isTyping });
  }, [socket]);

  const sendReaction = useCallback((messageId, emoji) => {
    return new Promise((resolve, reject) => {
      if (!socket?.connected) return reject(new Error('Not connected'));
      socket.emit('chat:reaction', { messageId, emoji }, (resp) => {
        if (resp?.error) return reject(new Error(resp.error));
        resolve(resp);
      });
    });
  }, [socket]);

  const markRead = useCallback((conversationId, messageId) => {
    // The socket emit is the fast path, but it's not the only path — this
    // REST call must fire whether or not the socket happens to be connected
    // right now, or a momentary disconnect (far more common on a resized/
    // device-emulated viewport than a stable desktop tab) silently drops
    // the read receipt with no fallback at all.
    if (socket?.connected) {
      socket.emit('chat:read', { conversationId, messageId });
    }
    api.post(`/chat/conversations/${conversationId}/read`, { messageId }).catch(() => {});
    refreshConversations();
  }, [socket, refreshConversations]);

  const createConversation = useCallback(async ({ type, participantIds, title }) => {
    const r = await api.post('/chat/conversations', { type, participantIds, title });
    await refreshConversations();
    return r.data;
  }, [refreshConversations]);

  const isUserOnline = useCallback((userId) => onlineUsers.has(userId), [onlineUsers]);
  // Prefer the live-tracked offline timestamp over the stale REST snapshot,
  // falling back to whatever the conversation fetch returned (e.g. right
  // after a fresh page load, before any presence event has fired yet).
  const getLastSeen = useCallback(
    (userId, fallback) => lastSeenOverrides[userId] || fallback,
    [lastSeenOverrides]
  );

  return (
    <Ctx.Provider value={{
      socket, connected, conversations, unreadCount,
      sendMessage, emitTyping, markRead, createConversation, sendReaction,
      subscribe, refreshConversations, isUserOnline, getLastSeen,
    }}>
      {children}
    </Ctx.Provider>
  );
}

export const useChat = () => useContext(Ctx);
