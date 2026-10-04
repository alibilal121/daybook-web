import { uiText } from "../../lib/uiText.js";
import { useEffect, useRef, useState } from 'react';
import { X, Upload, Loader2 } from 'lucide-react';
import api from '../../api/client';
import { toast } from 'react-toastify';
import { useLocale } from '../../contexts/LocaleContext';

const API_BASE = import.meta.env.VITE_API_URL || 'https://realtime.erydu.com/api';

export default function EditGroupModal({ open, conv, onClose, onSaved }) {
  const { t } = useLocale();
  const [title, setTitle] = useState('');
  const [avatar, setAvatar] = useState('');
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    if (open && conv) {
      setTitle(conv.title || '');
      setAvatar(conv.avatar || '');
      setBusy(false);
      setUploading(false);
    }
  }, [open, conv]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape' && !busy && !uploading) onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, busy, uploading, onClose]);

  if (!open || !conv) return null;

  const pickFile = () => fileRef.current?.click();

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error(uiText("Please pick an image"));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error(uiText("Image too big (max 5 MB)"));
      return;
    }

    setUploading(true);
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
      setAvatar(data.url);
      toast.success(uiText("Image uploaded"));
    } catch (err) {
      console.error('avatar upload:', err);
      toast.error(uiText("Upload failed"));
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    if (!title.trim()) return toast.error(uiText("Group needs a title"));
    setBusy(true);
    try {
      await api.put(`/chat/conversations/${conv.id}`, {
        title: title.trim(),
        avatar: avatar || null,
      });
      toast.success(uiText("Group updated"));
      onSaved?.();
      onClose();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed to update group');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-zinc-900/50 p-4" onClick={() => !busy && !uploading && onClose()}>
      <div className="w-full max-w-md rounded-xl border border-line bg-surface shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-ink">{t('chat.editGroup')}</h2>
            <p className="mt-0.5 text-xs text-slate">{t('chat.changeNameOrAvatar')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy || uploading}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-mute transition-colors hover:bg-raised hover:text-ink disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-5 px-5 py-5">
          {/* Avatar picker */}
          <div className="flex flex-col items-center">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/gif,image/webp,image/svg+xml"
              className="hidden"
              onChange={onFile}
            />
            <button
              type="button"
              onClick={pickFile}
              disabled={uploading || busy}
              className="group relative flex h-24 w-24 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-line bg-paper transition-colors hover:border-emerald-500 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {avatar ? (
                <>
                  <img src={avatar} alt="" className="h-full w-full object-cover" />
                  <span className="absolute inset-0 flex items-center justify-center bg-zinc-900/40 opacity-0 transition-opacity group-hover:opacity-100">
                    <Upload className="h-5 w-5 text-white" />
                  </span>
                </>
              ) : uploading ? (
                <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
              ) : (
                <div className="flex flex-col items-center gap-1 text-slate">
                  <Upload className="h-5 w-5" strokeWidth={1.75} />
                  <span className="text-[10px] font-medium">{t('chat.upload')}</span>
                </div>
              )}
            </button>
            <p className="mt-2 text-xs text-slate">
              {avatar ? uiText("Click to change") : uiText("Click to pick from device")}
            </p>
            {avatar && (
              <button
                type="button"
                onClick={() => setAvatar('')}
                disabled={busy || uploading}
                className="mt-1 cursor-pointer text-xs font-medium text-rose-600 hover:text-rose-700 disabled:opacity-50"
              >{uiText("Remove avatar")}</button>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink">{t('chat.groupName')}</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={80}
              className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink placeholder:text-mute transition-colors focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-line px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            disabled={busy || uploading}
            className="cursor-pointer rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:bg-paper disabled:opacity-50"
          >{uiText("Cancel")}</button>
          <button
            type="button"
            onClick={submit}
            disabled={busy || uploading || !title.trim()}
            className="cursor-pointer rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
          >
            {busy ? uiText("Saving…") : uploading ? uiText("Uploading…") : uiText("Save changes")}
          </button>
        </div>
      </div>
    </div>
  );
}
