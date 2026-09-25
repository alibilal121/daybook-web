// StudyLevelSheet.jsx — full-screen picker for Study Level + Branch.
//
// One row in Settings opens this sheet. Step 1 = grades list, step 2 = branches
// (only shown for grades 11 & 12). Tap a final choice to save and close.

import { useEffect, useMemo, useState } from 'react';
import { X, ChevronRight, ChevronLeft, GraduationCap } from 'lucide-react';
import { useLocale } from '../../contexts/LocaleContext';

export default function StudyLevelSheet({
  open,
  onClose,
  lang,
  grades,
  currentGrade,
  currentBranch,
  branchesByGrade,
  saving,
  onPick,   // (gradeId, branchId|null) => Promise
}) {
  const { t } = useLocale();
  const [step, setStep] = useState('grade');
  const [pendingGrade, setPendingGrade] = useState(null);

  // reset when reopened
  useEffect(() => {
    if (!open) { setStep('grade'); setPendingGrade(null); }
  }, [open]);

  // Esc closes
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const isRtl = lang === 'ar';
  const L = {
    pickGrade:  isRtl ? 'اختر المرحلة الدراسية' : 'Choose your study level',
    pickBranch: isRtl ? 'اختر الفرع' : 'Choose your branch',
    current:    isRtl ? 'الحالية' : 'Current',
    branch:     isRtl ? 'فرع' : 'Branch',
    cancel:     isRtl ? 'إلغاء' : 'Cancel',
    back:       isRtl ? 'رجوع' : 'Back',
    empty:      isRtl ? 'لا توجد مراحل متاحة' : 'No levels available',
  };

  const pendingBranches = useMemo(
    () => (pendingGrade ? (branchesByGrade?.[pendingGrade] || []) : []),
    [pendingGrade, branchesByGrade]
  );

  if (!open) return null;

  const pickGrade = (g) => {
    const brs = branchesByGrade?.[g.id] || [];
    if (brs.length > 0) {
      setPendingGrade(g.id);
      setStep('branch');
    } else {
      onPick(g.id, null);
    }
  };

  const pickBranch = (b) => {
    if (pendingGrade) onPick(pendingGrade, b.id);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40"
      onClick={onClose}
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      <div
        className="w-full max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        style={{ animation: 'sheet-in .22s cubic-bezier(.2,.9,.3,1)' }}
      >
        {/* Header */}
        <div className="flex items-center gap-2 px-4 py-4 border-b border-zinc-100">
          {step === 'branch' ? (
            <button
              onClick={() => { setStep('grade'); setPendingGrade(null); }}
              className="p-1.5 -my-1.5 rounded-lg hover:bg-zinc-100 transition"
              aria-label={L.back}
            >
              <ChevronLeft size={20} className={`text-zinc-600 ${isRtl ? 'rotate-180' : ''}`} />
            </button>
          ) : (
            <GraduationCap size={20} className="text-emerald-600 mx-1.5" />
          )}
          <div className="flex-1 text-sm font-semibold text-zinc-800">
            {step === 'grade' ? L.pickGrade : L.pickBranch}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 -my-1.5 rounded-lg hover:bg-zinc-100 transition"
            aria-label={t('common.close')}
          >
            <X size={20} className="text-zinc-400" />
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[55vh] overflow-y-auto overscroll-contain">
          {step === 'grade' && (
            <ul className="py-1">
              {(!grades || grades.length === 0) && (
                <li className="px-4 py-6 text-center text-xs text-zinc-400">{L.empty}</li>
              )}
              {(grades || []).map((g) => {
                const isCurrent = currentGrade && currentGrade.id === g.id;
                const hasBranch = (branchesByGrade?.[g.id] || []).length > 0;
                return (
                  <li key={g.id}>
                    <button
                      disabled={saving}
                      onClick={() => pickGrade(g)}
                      className={`w-full flex items-center gap-3 px-4 py-3 transition hover:bg-zinc-50 disabled:opacity-50 ${
                        isCurrent ? 'bg-emerald-50/60' : ''
                      }`}
                    >
                      <div className="flex-1 min-w-0 text-start">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-sm ${isCurrent ? 'font-semibold text-emerald-800' : 'font-medium text-zinc-800'}`}>
                            {isRtl ? g.name_ar : g.name_en}
                          </span>
                          {hasBranch && (
                            <span className="text-[9px] uppercase tracking-wider font-semibold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                              {L.branch}
                            </span>
                          )}
                          {isCurrent && (
                            <span className="text-[9px] uppercase tracking-wider font-semibold text-emerald-600">
                              {L.current}
                            </span>
                          )}
                        </div>
                      </div>
                      <ChevronRight
                        size={16}
                        className={`text-zinc-300 shrink-0 ${isRtl ? 'rotate-180' : ''}`}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {step === 'branch' && (
            <ul className="py-1">
              {pendingBranches.map((b) => {
                const isCurrentB = currentBranch && currentBranch.id === b.id;
                return (
                  <li key={b.id}>
                    <button
                      disabled={saving}
                      onClick={() => pickBranch(b)}
                      className={`w-full flex items-center gap-3 px-4 py-3 transition hover:bg-zinc-50 disabled:opacity-50 ${
                        isCurrentB ? 'bg-emerald-50/60' : ''
                      }`}
                    >
                      <div className={`flex-1 text-start text-sm ${isCurrentB ? 'font-semibold text-emerald-800' : 'font-medium text-zinc-800'}`}>
                        {isRtl ? b.name_ar : b.name_en}
                      </div>
                      <ChevronRight
                        size={16}
                        className={`text-zinc-300 shrink-0 ${isRtl ? 'rotate-180' : ''}`}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-zinc-100">
          <button
            onClick={onClose}
            className="w-full text-xs font-medium text-zinc-500 hover:text-zinc-800 py-1 transition"
          >
            {L.cancel}
          </button>
        </div>
      </div>

      <style>{`
        @keyframes sheet-in {
          from { transform: translateY(12px); opacity: 0; }
          to   { transform: translateY(0);    opacity: 1; }
        }
      `}</style>
    </div>
  );
}
