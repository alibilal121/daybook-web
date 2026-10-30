import { useRef, useState } from 'react';
import { Camera, Crown, Loader2, Trash2 } from 'lucide-react';
import api from '../../api/client';
import { toast } from 'react-toastify';
import { useLocale } from '../../contexts/LocaleContext';
import { useNavigate } from 'react-router-dom';
import { useProStatus } from '../../lib/pro';
import { mediaUrl } from '../../lib/mediaUrl';

/**
 * CoverUploader
 * variant="banner"     → standalone banner (default, legacy)
 * variant="background" → absolute-positioned background for a parent card
 *                        that has `position: relative; overflow: hidden`
 */
export default function CoverUploader({ current, onUploaded, variant = 'banner' }) {
  const { t } = useLocale();
  const navigate = useNavigate();
  const { data: membership, loading: checking } = useProStatus();
  const canEdit = membership?.is_pro === true;
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(current || '');
  const fileRef = useRef(null);

  const pick = () => canEdit ? fileRef.current?.click() : navigate('/pro');

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!canEdit) { navigate('/pro'); return; }
    if (!file.type.startsWith('image/')) {
      toast.error(t('profile.pickImage'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error(t('profile.imageTooBig'));
      return;
    }

    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const uploadRes = await api.post('/media/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = uploadRes.data.url;
      const r = await api.put('/users/me', { cover_url: url });
      setPreview(r.data.cover_url || url);
      toast.success(t('profile.coverUpdated'));
      onUploaded?.(r.data);
    } catch (err) {
      console.error('cover upload:', err);
      toast.error(err.response?.data?.error || t('profile.coverFailed'));
    } finally {
      setUploading(false);
    }
  };

  const remove = async () => {
    if (!confirm(t('profile.confirmRemoveCover'))) return;
    setUploading(true);
    try {
      const r = await api.put('/users/me', { cover_url: null });
      setPreview('');
      onUploaded?.(r.data);
      toast.success(t('profile.coverRemoved'));
    } catch {
      toast.error(t('profile.coverFailed'));
    } finally {
      setUploading(false);
    }
  };

  const src = mediaUrl(preview);
  const isBg = variant === 'background';

  const wrapperCls = isBg
    ? 'absolute inset-0 pointer-events-none'
    : 'relative h-32 sm:h-40 rounded-xl overflow-hidden group';

  return (
    <div className={wrapperCls}>
      {/* Image OR gradient */}
      {src ? (
        <img
          src={src}
          alt=""
          className={`absolute inset-0 w-full h-full object-cover ${isBg ? 'opacity-100' : ''}`}
        />
      ) : (
        <div
          className={`absolute inset-0 ${
            isBg
              ? 'bg-gradient-to-br from-emerald-500/15 via-teal-500/10 to-cyan-500/15'
              : 'bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500'
          }`}
        />
      )}

      {/* Readability overlay — only when used as background */}
      {isBg && src && (
        <div className="absolute inset-0 bg-white/80 backdrop-blur-[2px]" aria-hidden="true" />
      )}

      {/* Hover controls — appear when the parent .group is hovered */}
      <div className={`absolute top-3 end-3 flex items-center gap-1.5 pointer-events-auto transition-opacity ${
        isBg ? 'opacity-0 group-hover:opacity-100' : 'opacity-0 group-hover:opacity-100'
      }`}>
        <button
          type="button"
          onClick={pick}
          disabled={uploading || checking}
          className="flex items-center gap-1.5 bg-white/95 hover:bg-surface text-ink text-xs font-bold px-2.5 py-1.5 rounded-lg shadow-md transition"
          aria-label={canEdit ? (src ? t('profile.changeCover') : t('profile.uploadCover')) : t('profile.coverPro')}
          title={canEdit ? (src ? t('profile.changeCover') : t('profile.uploadCover')) : t('profile.coverPro')}
        >
          {uploading ? <Loader2 size={13} className="animate-spin" /> : canEdit ? <Camera size={13} /> : <Crown size={13} />}
          <span className="hidden sm:inline">{canEdit ? (src ? t('profile.changeCover') : t('profile.uploadCover')) : t('profile.coverPro')}</span>
        </button>
        {src && (
          <button
            type="button"
            onClick={remove}
            disabled={uploading}
            className="flex items-center gap-1.5 bg-white/95 hover:bg-surface text-rose-600 text-xs font-bold px-2.5 py-1.5 rounded-lg shadow-md transition"
            title={t('profile.removeCover')}
          >
            <Trash2 size={13} />
          </button>
        )}
      </div>

      {/* Hidden file input */}
      <input
        ref={fileRef}
        disabled={!canEdit}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onFile}
      />
    </div>
  );
}
