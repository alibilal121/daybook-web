import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLocale } from '../../contexts/LocaleContext';
import {
  Flame, Star, Gem, Heart, ChevronRight, MessageCircle, Users, Sparkles,
} from 'lucide-react';
import api from '../../api/client';

import StreakWagerCard from '../gamification/StreakWagerCard';
import StreakRepairBanner from '../gamification/StreakRepairBanner';
export default function TodayTab() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [schoolContinue, setSchoolContinue] = useState(null);
  const nav = useNavigate();
  const { t, locale } = useLocale();

  useEffect(() => {
    api.get('/home-summary')
      .then(r => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    api.get('/school/continue-lesson', { params: { lang: locale || 'en' } })
      .then(r => setSchoolContinue(r.data))
      .catch(() => {});
  }, [locale]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-32 bg-white rounded-xl border border-zinc-200 animate-pulse" />
        <div className="h-40 bg-white rounded-xl border border-zinc-200 animate-pulse" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="bg-white rounded-xl border border-zinc-200 p-8 text-center">
        <p className="text-zinc-500">{t('auto.could_not_load_your_day')}</p>
      </div>
    );
  }

  const { progress, goal, continueLesson, chats, feed, pendingRequests, unreadTotal } = data;

  const goalPct = goal.targetLessons > 0
    ? Math.min(100, Math.round((goal.lessonsToday / goal.targetLessons) * 100))
    : 0;

  return (
    <div className="space-y-6">

      <StreakRepairBanner />
      <StreakWagerCard />

      {/* ═══════════ Stats strip ═══════════ */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard
          icon={<Flame size={16} className="text-orange-500" />}
          label={t('profile.streak')}
          value={t(progress.streak === 1 ? 'common.dayCount' : 'common.daysCount', { n: progress.streak || 0 })}
        />
        <StatCard
          icon={<Star size={16} className="text-amber-500" />}
          label={t('profile.totalXp')}
          value={progress.totalXp.toLocaleString()}
        />
        <StatCard
          icon={<Gem size={16} className="text-sky-500" />}
          label={t('profile.gems')}
          value={progress.gems.toLocaleString()}
        />
        <StatCard
          icon={<Heart size={16} className="text-rose-500" />}
          label={t('profile.hearts')}
          value={`${progress.hearts} / ${progress.hearts_max ?? 5}`}
        />
      </div>

      {/* ═══════════ Daily goal ═══════════ */}
      <div className="bg-white rounded-xl border border-zinc-200 p-6">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="text-xs font-medium tracking-[0.15em] uppercase text-zinc-400">{t('auto.todays_goal')}</div>
            <div className="text-lg font-semibold tracking-tight text-zinc-900 mt-1">
              {goal.lessonsToday} / {goal.targetLessons} {t('dashboard.lessons')}
            </div>
          </div>
          {goal.completed ? (
            <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
              ✅ {t('dashboard.complete')}
            </span>
          ) : (
            <span className="text-xs font-medium text-zinc-500">
              {Math.max(0, goal.targetLessons - goal.lessonsToday)} {t('dashboard.toGo')}
            </span>
          )}
        </div>
        <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-emerald-600 transition-all duration-500"
            style={{ width: `${goalPct}%` }}
          />
        </div>
      </div>

      {/* ═══════════ Continue lesson ═══════════ */}
      {continueLesson ? (
        <button
          onClick={() => nav(`/lesson/${continueLesson.lesson_id}`)}
          className="w-full flex items-center gap-4 bg-emerald-600 hover:bg-emerald-700 rounded-xl p-5 text-white text-left transition group"
        >
          <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center text-2xl shrink-0">
            🎓
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium tracking-[0.15em] uppercase opacity-80">{t('auto.continue_where_you_left_off')}</div>
            <div className="text-base font-semibold tracking-tight mt-1 truncate">
              {continueLesson.lesson_title}
            </div>
            <div className="text-xs opacity-80 mt-0.5 truncate">
              {continueLesson.course_name} · {continueLesson.unit_title}
            </div>
          </div>
          <ChevronRight size={20} className="shrink-0 opacity-70 group-hover:translate-x-0.5 transition-transform" />
        </button>
      ) : (
        <Link
          to="/learn"
          className="w-full flex items-center gap-4 bg-emerald-600 hover:bg-emerald-700 rounded-xl p-5 text-white text-left transition group"
        >
          <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center text-2xl shrink-0">
            🎓
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium tracking-[0.15em] uppercase opacity-80">{t('auto.get_started')}</div>
            <div className="text-base font-semibold tracking-tight mt-1">{t('auto.start_your_first_lesson')}</div>
            <div className="text-xs opacity-80 mt-0.5">{t('auto.pick_a_course_and_begin')}</div>
          </div>
          <ChevronRight size={20} className="shrink-0 opacity-70 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      )}

      {/* ═══════════ School continue ═══════════ */}
      {schoolContinue?.lesson_id && (
        <button
          onClick={() => nav(`/school/lessons/${schoolContinue.lesson_id}`)}
          className="w-full flex items-center gap-4 rounded-xl p-5 text-white text-left transition group"
          style={{ background: schoolContinue.subject_color || '#10B981' }}
        >
          <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center text-2xl shrink-0">
            🏫
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium tracking-[0.15em] uppercase opacity-80">
              {t(schoolContinue.kind === 'in_progress' ? 'common.continueSchool' : 'common.startSchool')}
            </div>
            <div className="text-base font-semibold tracking-tight mt-1 truncate">
              {schoolContinue.lesson_title}
            </div>
            <div className="text-xs opacity-80 mt-0.5 truncate">
              {schoolContinue.subject_name} · {schoolContinue.unit_title}
            </div>
          </div>
          <ChevronRight size={20} className="shrink-0 opacity-70 group-hover:translate-x-0.5 transition-transform" />
        </button>
      )}
      {schoolContinue?.kind === 'all_complete' && (
        <div className="w-full flex items-center gap-4 rounded-xl border-2 border-emerald-200 bg-emerald-50 p-5 text-left">
          <div className="w-12 h-12 rounded-xl bg-emerald-600 flex items-center justify-center text-2xl shrink-0">
            🎉
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium tracking-[0.15em] uppercase text-emerald-700">
              {t('dashboard.schoolComplete')}
            </div>
            <div className="text-base font-semibold tracking-tight mt-1 text-emerald-900">
              {t('dashboard.allLessonsDone')}
            </div>
            <div className="text-xs text-emerald-700 mt-0.5">
              {t('dashboard.greatWork')}
            </div>
          </div>
        </div>
      )}
      {schoolContinue?.kind === 'not_enrolled' && (
        <Link
          to="/school"
          className="w-full flex items-center gap-4 bg-indigo-600 hover:bg-indigo-700 rounded-xl p-5 text-white text-left transition group"
        >
          <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center text-2xl shrink-0">
            🏫
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-medium tracking-[0.15em] uppercase opacity-80">{t('dashboard.school')}</div>
            <div className="text-base font-semibold tracking-tight mt-1">{t('dashboard.pickGrade')}</div>
            <div className="text-xs opacity-80 mt-0.5">{t('dashboard.startExamPrep')}</div>
          </div>
          <ChevronRight size={20} className="shrink-0 opacity-70 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      )}

      {/* ═══════════ Two-column: Feed + Recent chats ═══════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* ── Activity feed ── */}
        <div className="bg-white rounded-xl border border-zinc-200">
          <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-zinc-400" />
              <h2 className="text-sm font-semibold tracking-tight text-zinc-900">{t('auto.recent_activity')}</h2>
            </div>
            <Link to="/social/feed" className="text-xs font-medium text-emerald-700 hover:text-emerald-800">{t('auto.view_all')}</Link>
          </div>

          {feed.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <div className="text-3xl mb-2">📭</div>
              <p className="text-sm text-zinc-500">{t('auto.no_activity_yet')}</p>
              <p className="text-xs text-zinc-400 mt-1">{t('auto.complete_a_lesson_to_appear_in_the_feed')}</p>
            </div>
          ) : (
            <ul className="divide-y divide-zinc-100">
              {feed.slice(0, 5).map(a => (
                <li key={a.id} className="px-5 py-3 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-zinc-50 flex items-center justify-center text-base shrink-0">
                    {a.icon || '✨'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-zinc-800">
                      <span className="font-medium">{a.username}</span>{' '}
                      <span className="text-zinc-600">{a.title}</span>
                    </div>
                    {a.subtitle && (
                      <div className="text-xs text-zinc-500 mt-0.5 truncate">
                        {a.subtitle}
                      </div>
                    )}
                    <div className="text-[10px] text-zinc-400 mt-0.5">
                      {timeAgo(a.createdAt)}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* ── Recent chats ── */}
        <div className="bg-white rounded-xl border border-zinc-200">
          <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100">
            <div className="flex items-center gap-2">
              <MessageCircle size={16} className="text-zinc-400" />
              <h2 className="text-sm font-semibold tracking-tight text-zinc-900">{t('auto.recent_chats')}</h2>
              {unreadTotal > 0 && (
                <span className="text-[10px] font-bold text-white bg-emerald-600 rounded-full px-1.5 py-0.5">
                  {unreadTotal}
                </span>
              )}
            </div>
            <Link to="/chat" className="text-xs font-medium text-emerald-700 hover:text-emerald-800">{t('auto.view_all')}</Link>
          </div>

          {chats.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <div className="text-3xl mb-2">💬</div>
              <p className="text-sm text-zinc-500">{t('auto.no_conversations_yet')}</p>
              <Link
                to="/social"
                className="inline-block mt-2 text-xs font-medium text-emerald-700 hover:text-emerald-800"
              >{t('auto.find_friends_to_chat_with')}</Link>
            </div>
          ) : (
            <ul className="divide-y divide-zinc-100">
              {chats.map(c => (
                <li key={c.id}>
                  <Link
                    to={`/chat/${c.id}`}
                    className="flex items-center gap-3 px-5 py-3 hover:bg-zinc-50 transition"
                  >
                    <div className="w-9 h-9 rounded-full bg-zinc-100 flex items-center justify-center font-semibold text-sm text-zinc-600 shrink-0">
                      {(c.title?.[0] || '?').toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-zinc-900 truncate">
                          {c.title}
                        </span>
                        <span className="text-[10px] text-zinc-400 shrink-0">
                          {timeAgo(c.lastMessageAt)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <span className="text-xs text-zinc-500 truncate">
                          {c.lastMessagePreview || t('today.noMessages')}
                        </span>
                        {c.unreadCount > 0 && (
                          <span className="bg-emerald-600 text-white text-[10px] font-bold rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center shrink-0">
                            {c.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* ═══════════ Quick links ═══════════ */}
      <div>
        <div className="text-xs font-medium tracking-[0.15em] uppercase text-zinc-400 mb-3">{t('auto.jump_to')}</div>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
          <QuickLink to="/school" icon="🎓" label={t('dashboard.schoolCurriculum')} sub={t('dashboard.ministerialExamPrep')} />
          <QuickLink to="/learn" icon="🎓" label={t('today.learn')} sub={t('today.learnDesc')} />
          <QuickLink to="/practice" icon="🎯" label={t('today.practice')} sub={t('today.practiceDesc')} />
          <QuickLink
            to="/practice/roleplay"
            icon="🎭"
            label={t('today.roleplay')}
            sub={t('today.roleplayDesc')}
          />
          <QuickLink
            to="/gamification/leaderboard"
            icon="🏆"
            label={t('today.leaderboard')}
            sub={t('today.leaderboardDesc')}
          />
          <QuickLink
            to="/gamification/quests"
            icon="⚡"
            label={t('today.quests')}
            sub={t('today.questsDesc')}
          />
          <QuickLink
            to="/gamification/shop"
            icon="🛍️"
            label={t('dashboard.shop')}
            sub={t('dashboard.spendGems')}
          />
          <QuickLink
            to="/learn/vocabulary"
            icon="📖"
            label={t('dashboard.vocabulary')}
            sub={t('dashboard.savedWords')}
          />
          <QuickLink
            to="/learn/stories"
            icon="📚"
            label={t('dashboard.stories')}
            sub={t('dashboard.readAndListen')}
          />
          <QuickLink
            to="/learn/achievements"
            icon="🎖️"
            label={t('dashboard.achievements')}
            sub={t('dashboard.yourBadges')}
          />
          <QuickLink
            to="/social"
            icon={<Users size={18} className="text-zinc-500" />}
            label={t('dashboard.friends')}
            sub={
              pendingRequests > 0 ? `${pendingRequests} ${t('social.pending')}` : t('dashboard.compareProgress')
            }
            badge={pendingRequests}
          />
          <QuickLink
            to="/social/feed"
            icon="📰"
            label={t('dashboard.activity')}
            sub={t('dashboard.friendUpdates')}
          />
          <QuickLink to="/profile" icon="👤" label={t('dashboard.profile')} sub={t('dashboard.statsAndSettings')} />
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════
//  Sub-components
// ═══════════════════════════════════════════════════════
function StatCard({ icon, label, value }) {
  return (
    <div className="bg-white rounded-xl border border-zinc-200 p-4">
      <div className="flex items-center gap-1.5">
        {icon}
        <span className="text-[11px] font-medium tracking-wide uppercase text-zinc-400">
          {label}
        </span>
      </div>
      <div className="text-xl font-semibold tracking-tight text-zinc-900 mt-2 tabular-nums">
        {value}
      </div>
    </div>
  );
}

function QuickLink({ to, icon, label, sub, badge }) {
  return (
    <Link
      to={to}
      className="group bg-white rounded-xl border border-zinc-200 p-4 hover:border-zinc-300 hover:bg-zinc-50 transition flex items-start gap-3"
    >
      <div className="w-9 h-9 rounded-lg bg-zinc-50 group-hover:bg-white flex items-center justify-center text-lg shrink-0 transition">
        {typeof icon === 'string' ? icon : icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold tracking-tight text-zinc-900">
            {label}
          </span>
          {badge > 0 && (
            <span className="text-[10px] font-bold text-white bg-emerald-600 rounded-full px-1.5 py-0.5">
              {badge}
            </span>
          )}
        </div>
        <div className="text-xs text-zinc-500 truncate mt-0.5">{sub}</div>
      </div>
    </Link>
  );
}

function timeAgo(iso) {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'now';
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  return new Date(iso).toLocaleDateString();
}
