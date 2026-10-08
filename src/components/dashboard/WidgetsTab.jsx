import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLocale } from '../../contexts/LocaleContext';
import { toast } from 'react-toastify';
import { Package, Store, Trash2, ChevronRight } from 'lucide-react';
import api from '../../api/client';

export default function WidgetsTab() {
  const { t, lang } = useLocale();
  const [widgets, setWidgets] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const r = await api.get('/widgets/user/installed').catch(() => ({ data: [] }));
      setWidgets(r.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const remove = async (widgetId, name) => {
    if (!confirm(lang === 'ar' ? `إزالة «${name}»؟` : `Remove "${name}"?`)) return;
    try {
      await api.delete(`/widgets/${widgetId}/uninstall`);
      toast.success(t('widgets.removed'));
      load();
    } catch {
      toast.error(t('widgets.removeFailed'));
    }
  };

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="calm-widget-header flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-ink">{t('widgets.myWidgets')}</h2>
          <p className="text-xs text-slate font-medium mt-0.5">
            {t('widgets.installedCount', { n: widgets.length })}
          </p>
        </div>
        <Link
          to="/social"
          className="flex items-center gap-1.5 px-4 h-10 rounded-lg border border-line text-ink text-sm font-medium hover:bg-paper transition"
        >
          <Store size={15} strokeWidth={2} />{t('widgets.browse')}</Link>
      </div>

      {loading ? (
        <div className="calm-widget-grid grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1,2,3].map(i => (
            <div key={i} className="h-40 bg-surface rounded-xl border border-line animate-pulse" />
          ))}
        </div>
      ) : widgets.length === 0 ? (
        <div className="bg-surface rounded-xl border border-line px-6 py-16 text-center max-w-lg mx-auto">
          <Package size={48} className="text-zinc-200 mx-auto mb-4" />
          <div className="text-base font-semibold text-ink mb-1">{t('widgets.noWidgets')}</div>
          <div className="text-sm text-slate mb-5">{t('widgets.installHint')}</div>
          <Link
            to="/social"
            className="inline-flex items-center gap-2 px-4 h-10 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition"
          >
            <Store size={15} strokeWidth={2} />{t('widgets.browseMarketplace')}</Link>
        </div>
      ) : (
        <div className="calm-widget-grid grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {widgets.map(w => (
            <div
              key={w.id}
              className="group bg-surface rounded-xl border border-line p-5 hover:border-line hover:shadow-sm transition-all flex flex-col"
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="w-12 h-12 rounded-xl bg-paper flex items-center justify-center text-2xl shrink-0">
                  {w.icon || '📦'}
                </div>
                <button
                  onClick={() => remove(w.widget_id, w.name)}
                  className="opacity-70 hover:opacity-100 focus-visible:opacity-100 text-mute hover:text-rose-600 transition shrink-0"
                  title={t('widgets.remove')}
                  aria-label={`${t('widgets.remove')}: ${w.name}`}
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <div className="text-base font-semibold tracking-tight text-ink truncate">
                {w.name}
              </div>
              {w.description && (
                <p className="text-sm text-slate line-clamp-2 mt-1 flex-1">
                  {w.description}
                </p>
              )}
              <Link
                to={`/social`}
                className="mt-4 flex items-center justify-between pt-3 border-t border-line text-xs font-medium text-emerald-700"
              >{t('widgets.open')}<ChevronRight size={14} />
              </Link>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}
