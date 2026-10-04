import { uiText } from "../../lib/uiText.js";
import { useEffect, useState } from 'react';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
  ArrowLeft, Theater, Sparkles, MessageCircle, Clock,
  Trophy, RotateCcw, History, Star,
} from 'lucide-react';
import api from '../../api/client';

import { useLocale } from '../../contexts/LocaleContext';
export default function RoleplaySummary() {
  const { t } = useLocale();
  const { scenarioId, sessionId } = useParams();
  const nav = useNavigate();
  const [session, setSession] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useSetPageTitle({ title: t('auto.session_summary') });

  useEffect(() => {
    Promise.all([
      sessionId
        ? api.get(`/learning/roleplay/sessions/${sessionId}`).catch(() => ({ data: null }))
        : Promise.resolve({ data: null }),
      api.get(`/learning/roleplay/scenarios/${scenarioId}/sessions`).catch(() => ({ data: [] })),
    ]).then(([sRes, hRes]) => {
      setSession(sRes.data);
      setHistory(hRes.data || []);
    }).finally(() => setLoading(false));
  }, [scenarioId, sessionId]);

  const bestScore = history.length > 0
    ? Math.max(...history.map(h => h.score || 0))
    : 0;

  if (loading) {
    return (
      <div className="h-full flex flex-col">
        <div className="flex-1 flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-line border-t-purple-600 rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">

      <main className="flex-1 overflow-y-auto">
        <div className="px-6 lg:px-8 py-6 pb-24 max-w-3xl mx-auto space-y-6">

          {/* Hero — current session */}
          {session ? (
            <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl p-6 text-white">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
                  <Theater size={22} />
                </div>
                <div className="text-[11px] font-semibold tracking-[0.15em] uppercase opacity-80">{t('auto.session_complete')}</div>
              </div>
              <h2 className="text-2xl font-semibold tracking-tight">
                {session.scenario_title || t('practice.greatConversation')}
              </h2>
              <div className="grid grid-cols-3 gap-4 mt-6 pt-5 border-t border-white/20">
                <Stat icon={<MessageCircle size={16} />} label={t('game.messages')} value={session.messages_count || 0} />
                <Stat icon={<Clock size={16} />} label={t('school.duration')} value={`${Math.round((session.duration_seconds || 0) / 60)}m`} />
                <Stat icon={<Sparkles size={16} />} label={t('game.xpEarned')} value={`+${session.xp_earned || 0}`} />
              </div>
            </div>
          ) : (
            <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl p-6 text-white">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
                  <History size={22} />
                </div>
                <div className="text-[11px] font-semibold tracking-[0.15em] uppercase opacity-80">{t('auto.session_history')}</div>
              </div>
              <h2 className="text-xl font-semibold tracking-tight">
                {history.length} {history.length === 1 ? uiText("session") : uiText("sessions")}{uiText(" played")}</h2>
              {bestScore > 0 && (
                <div className="flex items-center gap-2 mt-2 text-sm opacity-90">
                  <Trophy size={14} />{uiText("Best score: ")}{bestScore}
                </div>
              )}
            </div>
          )}

          {/* Feedback / evaluation */}
          {session?.feedback && (
            <div className="bg-surface rounded-xl border border-line p-6">
              <div className="flex items-center gap-2 mb-3">
                <Star size={18} className="text-amber-500" />
                <h3 className="text-base font-semibold tracking-tight text-ink">{t('auto.feedback')}</h3>
              </div>
              <div className="text-sm text-ink leading-relaxed whitespace-pre-wrap">
                {session.feedback}
              </div>
            </div>
          )}

          {/* Recommendations */}
          {session?.recommendations && Array.isArray(session.recommendations) && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-6">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles size={18} className="text-amber-600" />
                <h3 className="text-base font-semibold tracking-tight text-amber-900">{t('auto.things_to_try_next')}</h3>
              </div>
              <ul className="space-y-2">
                {session.recommendations.map((rec, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-amber-900">
                    <span className="text-amber-600 mt-0.5">•</span>
                    <span>{typeof rec === 'string' ? rec : rec.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link
              to={`/practice/roleplay/${scenarioId}`}
              className="h-12 rounded-xl bg-purple-600 text-white text-sm font-medium hover:bg-purple-700 transition flex items-center justify-center gap-2"
            >
              <RotateCcw size={16} strokeWidth={2.2} />{t('auto.practice_again')}</Link>
            <Link
              to="/practice/roleplay"
              className="h-12 rounded-xl border border-line bg-surface text-ink text-sm font-medium hover:bg-paper transition flex items-center justify-center gap-2"
            >
              <Theater size={16} strokeWidth={2.2} />{t('auto.other_scenarios')}</Link>
          </div>

          {/* History */}
          {history.length > 0 && (
            <div className="bg-surface rounded-xl border border-line">
              <div className="px-5 py-4 border-b border-line">
                <h3 className="text-sm font-semibold tracking-tight text-ink">{t('auto.past_sessions')}</h3>
              </div>
              <ul className="divide-y divide-line">
                {history.slice(0, 10).map(h => (
                  <li key={h.id}>
                    <Link
                      to={`/practice/roleplay/${scenarioId}/summary/${h.id}`}
                      className="flex items-center gap-3 px-5 py-3.5 hover:bg-paper transition"
                    >
                      <div className="w-9 h-9 rounded-lg bg-purple-50 flex items-center justify-center text-purple-600 shrink-0">
                        <MessageCircle size={16} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-ink truncate">
                          {h.scenario_title || 'Session'}
                        </div>
                        <div className="text-xs text-slate mt-0.5">
                          {h.messages_count || 0}{uiText(" messages · ")}{timeAgo(h.created_at)}
                        </div>
                      </div>
                      {h.xp_earned > 0 && (
                        <span className="text-xs font-semibold text-amber-600 shrink-0">
                          +{h.xp_earned}{uiText(" XP")}</span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}

function Stat({ icon, label, value }) {
  return (
    <div className="text-center">
      <div className="flex justify-center mb-1.5 opacity-80">{icon}</div>
      <div className="text-xl font-semibold tracking-tight tabular-nums">{value}</div>
      <div className="text-[10px] font-medium tracking-wide uppercase opacity-70 mt-0.5">
        {label}
      </div>
    </div>
  );
}

function timeAgo(iso) {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString();
}
