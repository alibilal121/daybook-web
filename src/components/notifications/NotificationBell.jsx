import { uiText } from '../../lib/uiText.js';
import { useState } from 'react';
import { Bell } from 'lucide-react';
import { useNotifications } from '../../hooks/useNotifications';
import NotificationDrawer from './NotificationDrawer';

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const {
    items,
    unreadCount,
    loading,
    markRead,
    markAllRead,
    remove,
    refresh,
  } = useNotifications();

  const handleOpen = () => {
    setOpen(true);
    refresh();
  };

  const badge = unreadCount > 9 ? '9+' : String(unreadCount);

  return (
    <>
      <button
        onClick={handleOpen}
        className="relative w-10 h-10 rounded-full flex items-center justify-center
                   text-slate hover:bg-raised transition"
        aria-label={uiText(`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`)}
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span
            className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1
                       rounded-full bg-rose-500 text-white text-[10px] font-extrabold
                       flex items-center justify-center"
          >
            {badge}
          </span>
        )}
      </button>

      <NotificationDrawer
        open={open}
        onClose={() => setOpen(false)}
        items={items}
        loading={loading}
        onMarkRead={markRead}
        onMarkAllRead={markAllRead}
        onRemove={remove}
      />
    </>
  );
}
