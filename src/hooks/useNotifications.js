import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../api/client';
import { useChat } from '../contexts/ChatContext';

const POLL_INTERVAL_MS = 60_000;

/**
 * Notification inbox hook.
 * Loads the list + unread count, polls the count every 60s.
 * Safe to call when the user is not signed in — it will no-op.
 */
export function useNotifications() {
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const mountedRef = useRef(true);

  const hasToken = () => {
    try {
      return Boolean(localStorage.getItem('token'));
    } catch {
      return false;
    }
  };

  const fetchList = useCallback(async () => {
    if (!hasToken()) return;
    try {
      const r = await api.get('/notifications?limit=30');
      if (mountedRef.current) setItems(r.data || []);
    } catch (e) {
      // 401 on signed-out tabs is normal — swallow
    }
  }, []);

  const fetchCount = useCallback(async () => {
    if (!hasToken()) return;
    try {
      const r = await api.get('/notifications/unread-count');
      if (mountedRef.current) setUnreadCount(r.data?.count || 0);
    } catch (e) {
      // swallow
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!hasToken()) return;
    setLoading(true);
    await Promise.all([fetchList(), fetchCount()]);
    if (mountedRef.current) setLoading(false);
  }, [fetchList, fetchCount]);

  const markRead = useCallback(
    async (id) => {
      if (!id) return;
      try {
        await api.post(`/notifications/${id}/read`, {});
        await Promise.all([fetchList(), fetchCount()]);
      } catch {}
    },
    [fetchList, fetchCount]
  );

  const markAllRead = useCallback(async () => {
    try {
      await api.post('/notifications/mark-all-read', {});
      await Promise.all([fetchList(), fetchCount()]);
    } catch {}
  }, [fetchList, fetchCount]);

  const remove = useCallback(
    async (id) => {
      if (!id) return;
      try {
        await api.delete(`/notifications/${id}`);
        await Promise.all([fetchList(), fetchCount()]);
      } catch {}
    },
    [fetchList, fetchCount]
  );

  // Live socket updates (badge bumps in real time)
  const { socket } = useChat() || {};

  useEffect(() => {
    if (!socket) return undefined;
    const onNew = (payload) => {
      if (!payload) return;
      // Prepend to list (dedupe by id) and bump unread count
      setItems((prev) => {
        if (prev.some((n) => n.id === payload.id)) return prev;
        return [payload, ...prev].slice(0, 100);
      });
      setUnreadCount((c) => c + 1);
    };
    const onChanged = () => {
      // Any mutation — resync
      fetchList();
      fetchCount();
    };
    socket.on('notifications:new', onNew);
    socket.on('notifications:changed', onChanged);
    return () => {
      socket.off('notifications:new', onNew);
      socket.off('notifications:changed', onChanged);
    };
  }, [socket, fetchList, fetchCount]);

  // Initial load
  useEffect(() => {
    mountedRef.current = true;
    refresh();
    return () => {
      mountedRef.current = false;
    };
  }, [refresh]);

  // Safety-net poll: 30s, paused while tab is hidden
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === 'visible') fetchCount();
    };
    const t = setInterval(tick, 30_000);
    return () => clearInterval(t);
  }, [fetchCount]);

  return {
    items,
    unreadCount,
    loading,
    markRead,
    markAllRead,
    remove,
    refresh,
  };
}

export default useNotifications;
