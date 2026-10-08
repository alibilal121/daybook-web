import { useState } from 'react';
import { Share2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { useChat } from '../../contexts/ChatContext';
import ChatPickerSheet from './ChatPickerSheet';
import { useLocale } from '../../contexts/LocaleContext';

export default function ShareResultButton({ payload, label = 'Share', className = '' }) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const { sendMessage } = useChat();

  const handleSend = async (conv) => {
    const text = payload?.message || `Check out my ${payload?.kind || 'result'}!`;
    await sendMessage(conv.id, text, {
      attachmentType: 'result',
      metadata: {
        kind: payload?.kind || 'quiz',
        title: payload?.title || 'Result',
        score: payload?.score ?? null,
        total: payload?.total ?? null,
        unitId: payload?.unitId ?? null,
        lessonId: payload?.lessonId ?? null,
        url: payload?.url || null,
        icon: payload?.icon || null,
      },
    });
    toast.success(t('chat.shared'));
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${className}`}
      >
        <Share2 size={15} strokeWidth={2.4} />
        {label}
      </button>
      <ChatPickerSheet open={open} onClose={() => setOpen(false)} onSend={handleSend} />
    </>
  );
}
