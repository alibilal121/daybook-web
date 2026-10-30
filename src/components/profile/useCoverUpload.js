import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import api from '../../api/client';
import { useNavigate } from 'react-router-dom';
import { useLocale } from '../../contexts/LocaleContext';

export function useCoverUpload(initial, onUploaded, { canEdit = false } = {}) {
  const { t } = useLocale();
  const navigate = useNavigate();
  const [preview, setPreview] = useState(initial || '');
  const [uploading, setUploading] = useState(false);

  // Sync when parent user object changes (e.g. after login)
  useEffect(() => { setPreview(initial || ''); }, [initial]);

  const upload = async (file) => {
    if (!file) return;
    if (!canEdit) { navigate('/pro'); return; }
    if (!file.type.startsWith('image/')) { toast.error(t('profile.pickImage')); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error(t('profile.imageTooBig')); return; }
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const up = await api.post('/media/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = up.data.url;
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

  return { preview, uploading, upload, remove };
}
