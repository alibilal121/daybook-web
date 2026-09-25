import { useEffect, useState } from 'react';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Mic, Clock, CheckCircle2, XCircle, Loader2,
  MessageSquare, Star, Volume2,
} from 'lucide-react';
import api from '../../api/client';

import { useLocale } from '../../contexts/LocaleContext';
export default function SpeakingReview() {
  const { t } = useLocale();
  const nav = useNavigate();
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useSetPageTitle({
    title: t('auto.my_recordings'),
    subtitle: `${submissions.length} total`,
    backTo: '/practice/speaking',
  });

  useEffect(() => {
    api.get('/learning/speaking/submissions')
      .then(r => setSubmissions(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = filter === 'all'
    ? submissions
    : submissions.filter(s => s.status === filter);

  const counts = {
    all: submissions.length,
    pending: submissions.filter(s => s.status === 'pending').length,
    graded: submissions.filter(s => s.status === 'graded').length,
  };

  return (
    <div className="h-full flex flex-col">

      <main className="flex-1 overflow-y-auto">
        <div className="px-6 lg:px-8 py-6 pb-24 max-w-3xl mx-auto space-y-5">

          {/* Tabs */}
          <div className="flex gap-1 bg-zinc-100 p-1 rounded-xl w-fit">
            {[
              { id: 'all', label: t('practice.all'), count: counts.all },
              { id: 'pending', label: t('practice.pending'), count: counts.pending },
              { id: 'graded', label: t('practice.graded'), count: counts.graded },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`flex items-center gap-1.5 px-3.5 h-9 rounded-lg text-xs font-medium transition ${
                  filter === tab.id
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-700'
                }`}
              >
                {tab.label}
                <span className={`text-[10px] px-1.5 rounded-full ${
                  filter === tab.id ? 'bg-zinc-100 text-zinc-600' : 'bg-zinc-200/60 text-zinc-500'
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Submissions */}
          {loading ? (
            <div className="space-y-3">
              {[1,2,3].map(i => (
                <div key={i} className="h-32 bg-white rounded-xl border border-zinc-200 animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white rounded-xl border border-zinc-200 px-6 py-16 text-center">
              <Mic size={48} className="text-zinc-200 mx-auto mb-4" />
              <div className="text-base font-semibold text-zinc-900 mb-1">
                {filter === 'all' ? t('practice.noRecordings') : `No ${filter} recordings`}
              </div>
              <div className="text-sm text-zinc-500 mb-5">{t('auto.record_yourself_saying_a_phrase')}</div>
              <Link
                to="/practice/speaking"
                className="inline-flex items-center gap-2 px-4 h-10 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700"
              >
                <Mic size={15} strokeWidth={2} />{t('auto.record_now')}</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map(s => (
                <SubmissionCard key={s.id} submission={s} />
              ))}
            </div>
          )}

        </div>
      </main>
    </div>
  );
}

function SubmissionCard({ submission }) {
  const { t } = useLocale();
  const status = submission.status || 'pending';
  const statusMap = {
    pending: {
      icon: <Loader2 size={14} className="animate-spin" />,
      label: t('practice.pendingReview'),
      bg: 'bg-amber-50 border-amber-200',
      text: 'text-amber-700',
    },
    graded: {
      icon: <CheckCircle2 size={14} />,
      label: t('practice.graded'),
      bg: 'bg-emerald-50 border-emerald-200',
      text: 'text-emerald-700',
    },
    rejected: {
      icon: <XCircle size={14} />,
      label: t('practice.needsRetry'),
      bg: 'bg-rose-50 border-rose-200',
      text: 'text-rose-700',
    },
  };
  const st = statusMap[status] || statusMap.pending;

  const playAudio = () => {
    if (submission.audio_url) {
      new Audio(submission.audio_url).play().catch(() => {});
    }
  };

  return (
    <div className="bg-white rounded-xl border border-zinc-200 p-5 hover:border-zinc-300 transition">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide uppercase px-2.5 py-1 rounded-full border ${st.bg} ${st.text}`}>
          {st.icon}
          {st.label}
        </span>
        <span className="text-xs text-zinc-400 font-medium tabular-nums">
          {timeAgo(submission.created_at)}
        </span>
      </div>

      {/* Prompt */}
      {submission.prompt_text && (
        <div className="text-base font-semibold tracking-tight text-zinc-900 mb-3">
          {submission.prompt_text}
        </div>
      )}

      {/* Audio playback */}
      {submission.audio_url && (
        <button
          onClick={playAudio}
          className="inline-flex items-center gap-2 px-3 h-9 rounded-lg bg-violet-50 text-violet-700 text-xs font-medium hover:bg-violet-100 transition mb-3"
        >
          <Volume2 size={13} strokeWidth={2} />{t('auto.play_my_recording')}</button>
      )}

      {/* Grade + feedback */}
      {status === 'graded' && (
        <div className="mt-3 pt-3 border-t border-zinc-100 space-y-3">
          {submission.score != null && (
            <div className="flex items-center gap-2">
              <Star size={16} className="text-amber-500 fill-amber-500" />
              <span className="text-sm font-semibold text-zinc-900">
                {submission.score} / 100
              </span>
            </div>
          )}
          {submission.feedback && (
            <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-3">
              <div className="flex items-start gap-2">
                <MessageSquare size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-sm text-emerald-900 leading-relaxed">
                  {submission.feedback}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {status === 'pending' && (
        <div className="mt-3 pt-3 border-t border-zinc-100 text-xs text-zinc-500 flex items-center gap-2">
          <Clock size={12} />{t('auto.waiting_for_a_teacher_to_review')}</div>
      )}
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
