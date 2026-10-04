import { uiText } from "../../lib/uiText.js";
import { useRecordedAudio } from '../../components/lesson/useRecordedAudio';
import { recordingUrl } from '../../lib/optionAudio';
import { tOr } from '../../lib/tOr';
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Play, Pause, SkipBack, SkipForward, Volume2, RotateCcw, Headphones } from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';

export default function RadioPlayer() {
  const { t, lang } = useLocale();
  const isAr = lang === 'ar';
  const { id } = useParams();
  const nav = useNavigate();

  const [episode, setEpisode] = useState(null);
  const [lines, setLines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentIdx, setCurrentIdx] = useState(0);
  const recordings = useRecordedAudio(id);
  const playing = recordings.playing;

  useSetPageTitle({
    title: episode?.title || t('auto.duoradio') || 'Radio',
    subtitle: episode?.duration_seconds ? `${episode.duration_seconds}s` : null,
  });

  useEffect(() => {
    Promise.all([
      api.get(`/learning/radio/episodes/${id}`).catch(() => ({ data: null })),
      api.get(`/learning/radio/episodes/${id}/lines`).catch(() => ({ data: [] })),
    ]).then(([eRes, lRes]) => {
      setEpisode(eRes.data);
      setLines(lRes.data || []);
    }).finally(() => setLoading(false));
  }, [id]);

  const playLine = (idx) => {
    const url = recordingUrl(lines[idx]?.audio_url);
    if (!url) return;
    recordings.play(url, 1, () => {
      if (idx < lines.length - 1) setCurrentIdx(idx + 1);
    });
  };
  const togglePlay = () => {
    if (playing) recordings.stop();
    else playLine(currentIdx);
  };
  const goTo = (idx) => {
    if (idx < 0 || idx >= lines.length) return;
    recordings.stop(); setCurrentIdx(idx); playLine(idx);
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-paper">
        <div className="w-6 h-6 border-2 border-line border-t-emerald-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!episode) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 bg-paper text-center">
        <Headphones size={48} className="text-mute mb-4" />
        <p className="text-sm text-slate mb-4">{t('auto.couldnt_load_episode') || "Couldn't load episode"}</p>
        <button onClick={() => nav('/practice/radio')} className="text-sm font-medium text-emerald-600 hover:underline">
          {t('auto.back_to_radio') || 'Back to radio'}
        </button>
      </div>
    );
  }

  const title = (isAr && episode.title_ar) ? episode.title_ar : episode.title;
  const description = (isAr && episode.description_ar) ? episode.description_ar : episode.description;
  const currentLine = lines[currentIdx];

  return (
    <div className="h-full flex flex-col bg-paper">
      <main className="flex-1 overflow-y-auto">
        <div className="w-full px-4 sm:px-6 lg:px-10 py-6 pb-32 max-w-4xl mx-auto">

          {/* ─── Episode hero ─── */}
          <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-6 text-white mb-6">
            <div className="flex items-center gap-4">
              <button
                onClick={togglePlay}
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/20 hover:bg-white/30 transition active:scale-95"
              >
                {playing ? (
                  <Pause size={28} className="text-white fill-white" strokeWidth={2.5} />
                ) : (
                  <Play size={28} className="text-white fill-white ml-0.5" strokeWidth={2.5} />
                )}
              </button>

              <div className="min-w-0 flex-1">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 mb-2">
                  <Headphones size={11} />
                  <span className="text-[10px] font-bold tracking-wider uppercase">
                    {t('auto.duoradio') || 'Radio'}
                  </span>
                </div>
                <h2 className="text-xl font-semibold tracking-tight mb-1 truncate">
                  {title}
                </h2>
                {description && (
                  <p className="text-sm opacity-90 line-clamp-2">
                    {description}
                  </p>
                )}
              </div>
            </div>
          </div>

          {lines.length > 0 && !recordingUrl(lines[currentIdx]?.audio_url) && <p role="status" className="mb-4 text-sm text-slate">{tOr(t, 'lesson.audioPending', isAr ? 'التسجيل غير متاح بعد. يمكنك قراءة النص.' : uiText("Recording is not available yet. You can read the text."))}</p>}
          {recordings.failed && <p role="status" className="mb-4 text-sm text-slate">{tOr(t, 'lesson.optionAudioFailed', isAr ? 'تعذّر تشغيل التسجيل. يمكنك متابعة القراءة.' : uiText("Recording could not play. You can continue reading."))}</p>}
          {/* ─── Progress ─── */}
          <div className="mb-6 px-1">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate tabular-nums">
                {currentIdx + 1} / {lines.length}
              </span>
              <span className="text-[11px] font-semibold text-mute">
                {playing ? t('auto.playing') || 'Playing…' : t('auto.paused') || 'Paused'}
              </span>
            </div>
            <div className="h-2 rounded-full bg-raised overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 transition-all"
                style={{ width: `${lines.length > 0 ? ((currentIdx + 1) / lines.length) * 100 : 0}%` }}
              />
            </div>
          </div>

          {/* ─── Lines list ─── */}
          {lines.length === 0 ? (
            <div className="rounded-2xl bg-surface border border-line px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50">
                <Headphones size={28} className="text-emerald-600" />
              </div>
              <div className="text-base font-bold text-ink mb-1">
                {t('auto.no_lines_in_this_episode') || 'No lines in this episode'}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {lines.map((line, i) => {
                const isActive = i === currentIdx;
                const isPast = i < currentIdx;
                const lineText = line.text || line.chinese || '';
                const lineTranslation = line.translation || line.english || '';
                return (
                  <button
                    key={i}
                    onClick={() => goTo(i)}
                    className={`group w-full text-start rounded-2xl border p-4 transition-all ${
                      isActive
                        ? 'border-emerald-300 bg-emerald-50 shadow-sm'
                        : isPast
                        ? 'border-line bg-paper/50 opacity-60 hover:opacity-100'
                        : 'border-line bg-surface hover:border-emerald-200 hover:bg-emerald-50/40'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                        isActive
                          ? 'bg-emerald-500 text-white'
                          : isPast
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-raised text-slate'
                      }`}>
                        {isActive && playing ? (
                          <span className="flex gap-0.5">
                            <span className="h-3 w-0.5 animate-pulse bg-surface" style={{ animationDelay: '0ms' }} />
                            <span className="h-3 w-0.5 animate-pulse bg-surface" style={{ animationDelay: '150ms' }} />
                            <span className="h-3 w-0.5 animate-pulse bg-surface" style={{ animationDelay: '300ms' }} />
                          </span>
                        ) : (i + 1)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className={`text-[15px] font-semibold tracking-tight ${isActive ? 'text-emerald-900' : 'text-ink'}`}>
                          {lineText}
                        </div>
                        {lineTranslation && (
                          <div className="mt-1 text-xs text-slate">
                            {lineTranslation}
                          </div>
                        )}
                        {line.pinyin && (
                          <div className="mt-1 text-[11px] font-medium text-emerald-600">
                            {line.pinyin}
                          </div>
                        )}
                      </div>
                      {isActive && playing && (
                        <Volume2 size={16} className="shrink-0 text-emerald-600 animate-pulse" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* ─── Bottom controls ─── */}
          {lines.length > 0 && (
            <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30">
              <div className="flex items-center gap-2 rounded-2xl bg-surface border border-line shadow-lg px-3 py-2">
                <button
                  onClick={() => goTo(currentIdx - 1)}
                  disabled={currentIdx === 0}
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-slate hover:bg-raised disabled:opacity-30 transition"
                >
                  <SkipBack size={18} />
                </button>
                <button
                  type="button"
                  disabled={!recordings.allowed || !recordingUrl(lines[currentIdx]?.audio_url)}
                  aria-label={t('auto.listen')}
                  onClick={togglePlay}
                  className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-md transition active:scale-95 disabled:opacity-40 disabled:cursor-default"
                >
                  {playing ? (
                    <Pause size={20} className="fill-white" strokeWidth={2.5} />
                  ) : (
                    <Play size={20} className="fill-white ml-0.5" strokeWidth={2.5} />
                  )}
                </button>
                <button
                  onClick={() => goTo(currentIdx + 1)}
                  disabled={currentIdx >= lines.length - 1}
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-slate hover:bg-raised disabled:opacity-30 transition"
                >
                  <SkipForward size={18} />
                </button>
                <div className="w-px h-6 bg-line mx-1" />
                <button
                  onClick={() => goTo(0)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-slate hover:bg-raised transition"
                  title={uiText("Restart")}
                >
                  <RotateCcw size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
