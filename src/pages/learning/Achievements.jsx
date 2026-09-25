import { useEffect, useState } from 'react';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { Trophy, Lock, Check } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import ShareResultButton from '../../components/chat/ShareResultButton';

export default function Achievements() {
  const { t, locale } = useLocale();
  const isAr = (locale || '').startsWith('ar');
  const [all, setAll] = useState([]);
  const [unlocked, setUnlocked] = useState(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/learning/achievements').catch(() => ({ data: [] })),
      api.get('/learning/achievements/user').catch(() => ({ data: [] })),
    ]).then(([aRes, uRes]) => {
      setAll(aRes.data || []);
      const ids = (uRes.data || []).map(u => u.achievement_id || u.id);
      setUnlocked(new Set(ids));
    }).finally(() => setLoading(false));
  }, []);

  const total = all.length;
  const unlockedCount = all.filter(a => unlocked.has(a.id)).length;
  const pct = total > 0 ? Math.round((unlockedCount / total) * 100) : 0;

  useSetPageTitle({
    title: t('auto.achievements') || 'Achievements',
    subtitle: `${unlockedCount} / ${total}`,
  });

  return (
    <div className="h-full flex flex-col bg-zinc-50">
      <main className="flex-1 overflow-y-auto">
        <div className="w-full px-4 sm:px-6 lg:px-10 py-6 pb-24 max-w-[1600px] mx-auto">

          {/* ─── Hero ─── */}
          <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-6 text-white mb-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
                <Trophy size={22} />
              </div>
              <div className="text-[11px] font-semibold tracking-[0.15em] uppercase opacity-80">
                {t('auto.achievements') || 'Achievements'}
              </div>
            </div>
            <h2 className="text-xl font-semibold tracking-tight mt-2">
              {unlockedCount} {t('auto.of') || 'of'} {total} {t('auto.unlocked') || 'unlocked'}
            </h2>
            <p className="text-sm opacity-90 mt-1 max-w-md">
              {t('auto.achievements_banner_desc') || 'Track your progress and unlock every badge.'}
            </p>
            <div className="h-1.5 bg-white/20 rounded-full mt-4 overflow-hidden max-w-xs">
              <div
                className="h-full bg-white transition-all duration-500 rounded-full"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="mt-2 text-[11px] font-semibold opacity-80 tabular-nums">{pct}%</div>
          </div>

          {/* ─── Section header ─── */}
          {!loading && all.length > 0 && (
            <div className="flex items-center justify-between mb-3 px-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                {t('auto.all_badges') || 'All badges'}
              </h3>
              <span className="text-xs font-semibold text-zinc-400 tabular-nums">
                {all.length}
              </span>
            </div>
          )}

          {/* ─── Badges grid ─── */}
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3">
              {[1,2,3,4,5,6,7,8].map(i => (
                <div key={i} className="h-36 bg-white rounded-2xl border border-zinc-200 animate-pulse" />
              ))}
            </div>
          ) : all.length === 0 ? (
            <div className="rounded-2xl bg-white border border-zinc-200 px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50">
                <Trophy size={28} className="text-emerald-600" />
              </div>
              <div className="text-base font-bold text-zinc-900 mb-1">
                {t('auto.no_achievements_yet') || 'No achievements yet'}
              </div>
              <div className="text-sm text-zinc-500">
                {t('auto.check_back_soon') || 'Check back soon'}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3">
              {all.map(a => (
                <BadgeCard key={a.id} badge={a} unlocked={unlocked.has(a.id)} isAr={isAr} />
              ))}
            </div>
          )}

        </div>
      </main>
    </div>
  );
}

function BadgeCard({ badge, unlocked, isAr }) {
  const { t } = useLocale();
  const title = (isAr && badge.name_ar) ? badge.name_ar : (badge.name || badge.title);
  const description = (isAr && badge.description_ar) ? badge.description_ar : badge.description;

  return (
    <div className={`relative rounded-2xl border p-4 lg:p-5 text-center flex flex-col transition ${
      unlocked
        ? 'border-emerald-200 bg-gradient-to-b from-emerald-50 to-white'
        : 'border-zinc-200 bg-white'
    }`}>
      {/* Status marker */}
      <div className={`absolute top-3 end-3 w-6 h-6 rounded-full flex items-center justify-center ${
        unlocked ? 'bg-emerald-500 text-white' : 'bg-zinc-100 text-zinc-300'
      }`}>
        {unlocked ? <Check size={12} strokeWidth={3} /> : <Lock size={11} strokeWidth={2.2} />}
      </div>

      <div className={`text-5xl mb-3 transition ${unlocked ? '' : 'grayscale opacity-40'}`}>
        {badge.icon || '🏆'}
      </div>

      <div className={`text-sm font-bold tracking-tight ${
        unlocked ? 'text-zinc-900' : 'text-zinc-500'
      }`}>
        {title}
      </div>

      {description && (
        <div className={`text-[11px] mt-1 leading-snug line-clamp-2 ${
          unlocked ? 'text-zinc-600' : 'text-zinc-400'
        }`}>
          {description}
        </div>
      )}

      {unlocked && (
        <div className="mt-3">
          <ShareResultButton
            label={t('common.share')}
            className="!h-8 !px-3 !text-xs w-full justify-center"
            payload={{
              kind: 'achievement',
              title,
              icon: badge.icon || '🏆',
              url: '/profile/achievements',
              message: `I unlocked "${title}" on Daybook! 🏆`,
            }}
          />
        </div>
      )}
    </div>
  );
}
