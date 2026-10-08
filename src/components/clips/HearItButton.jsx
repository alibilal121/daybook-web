import { lazy, Suspense, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Ear, X } from 'lucide-react';
import { useLocale } from '../../contexts/LocaleContext';
import { cn } from '../../lib/utils';
import { toLangCode } from '../../lib/clips';

const HearItPanel = lazy(() => import('./HearItPanel'));

/**
 * "Hear it" chip for a word. Opens a sheet with real clips of people
 * saying it. The player code only loads when opened.
 */
export default function HearItButton({ word, lang, label, className = '', variant = 'chip' }) {
  const { t } = useLocale();
  const tr = (k, f) => { const v = t(k); return v && v !== k ? v : f; };
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open]);

  if (!word) return null;
  return (
    <>
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); setOpen(true); }}
        title={`${tr('hearIt.title', 'Hear it')}: ${word}`}
        className={cn(
          variant === 'icon'
            ? 'inline-flex h-9 w-9 items-center justify-center rounded-full text-sky-600 hover:bg-sky-50'
            : 'inline-flex items-center gap-1.5 rounded-full border-2 border-sky-200 bg-sky-50 px-3 py-1 text-xs font-extrabold text-sky-700 hover:bg-sky-100',
          className,
        )}
      >
        <Ear size={variant === 'icon' ? 18 : 14} />
        {variant !== 'icon' && (label || `${tr('hearIt.title', 'Hear it')} · ${word}`)}
      </button>
      {open && createPortal(
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${tr('hearIt.title', 'Hear it')}: ${word}`}
          onClick={() => setOpen(false)}
        >
          <div
            className="max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-paper p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:max-w-[720px] sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-ink">
                <Ear size={20} className="text-sky-600" /> {word}
              </h2>
              <button type="button" onClick={() => setOpen(false)} className="rounded-full p-2 text-slate hover:bg-surface" aria-label={tr('common.close', 'Close')}>
                <X size={20} />
              </button>
            </div>
            <Suspense fallback={null}>
              <HearItPanel query={word} lang={toLangCode(lang)} compact />
            </Suspense>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
