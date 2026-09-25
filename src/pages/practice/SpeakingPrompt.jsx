import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  ArrowLeft, Mic, Square, RotateCcw, Send, Volume2, CheckCircle2,
} from 'lucide-react';
import api from '../../api/client';

import { useLocale } from '../../contexts/LocaleContext';
export default function SpeakingPrompt() {
  const { t } = useLocale();
  const nav = useNavigate();
  const { promptId } = useParams();
  const [prompt, setPrompt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recording, setRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [duration, setDuration] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const mediaRecorder = useRef(null);
  const audioChunks = useRef([]);
  const timerRef = useRef(null);

  useEffect(() => {
    api.get(`/learning/speaking/prompts/${promptId}`)
      .then(r => setPrompt(r.data))
      .catch(() => toast.error(t('practice.promptNotFound')))
      .finally(() => setLoading(false));
  }, [promptId]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorder.current = new MediaRecorder(stream);
      audioChunks.current = [];

      mediaRecorder.current.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunks.current.push(e.data);
      };

      mediaRecorder.current.onstop = () => {
        const blob = new Blob(audioChunks.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach(t => t.stop());
      };

      mediaRecorder.current.start();
      setRecording(true);
      setDuration(0);
      timerRef.current = setInterval(() => setDuration(d => d + 1), 1000);
    } catch (err) {
      toast.error(t('practice.micDenied'));
    }
  };

  const stopRecording = () => {
    if (mediaRecorder.current && recording) {
      mediaRecorder.current.stop();
      setRecording(false);
      clearInterval(timerRef.current);
    }
  };

  const reset = () => {
    setAudioBlob(null);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setDuration(0);
  };

  const submit = async () => {
    if (!audioBlob) return toast.error(t('practice.recordFirst'));
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.webm');
      formData.append('prompt_id', promptId);
      formData.append('duration_seconds', String(duration));

      await api.post('/learning/speaking/submissions', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setSubmitted(true);
      toast.success(t('practice.submitted'));
    } catch (err) {
      toast.error(err.response?.data?.error || t('practice.submissionFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  const playExample = () => {
    if (prompt?.audio_url) {
      new Audio(prompt.audio_url).play().catch(() => {});
    } else {
      toast.info(t('practice.noExampleAudio'));
    }
  };

  if (loading) {
    return (
      <div className="h-full flex flex-col">
        <header className="h-16 border-b border-zinc-200 bg-white shrink-0" />
        <div className="flex-1 flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-zinc-200 border-t-violet-600 rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="h-full flex flex-col">
        <header className="h-16 border-b border-zinc-200 bg-white shrink-0 px-4 flex items-center">
          <button onClick={() => nav('/practice/speaking')} className="w-9 h-9 rounded-lg text-zinc-500 hover:bg-zinc-100 transition flex items-center justify-center">
            <ArrowLeft size={18} strokeWidth={2} />
          </button>
        </header>
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full text-center">
            <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-5">
              <CheckCircle2 size={40} className="text-emerald-600" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 mb-2">{t('auto.submitted')}</h1>
            <p className="text-sm text-zinc-500 mb-8">{t('auto.your_recording_is_waiting_for_review_youll_ge')}</p>
            <div className="space-y-2">
              <Link to="/practice/speaking" className="block w-full h-12 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 leading-[3rem]">{t('auto.back_to_speaking')}</Link>
              <Link to="/practice" className="block w-full h-12 rounded-lg border border-zinc-200 bg-white text-sm font-medium text-zinc-700 hover:bg-zinc-50 leading-[3rem]">{t('auto.back_to_practice')}</Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!prompt) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <p className="text-sm text-zinc-500 mb-4">{t('practice.promptNotFound')}</p>
          <button onClick={() => nav('/practice/speaking')} className="px-4 h-10 rounded-lg bg-emerald-600 text-white text-sm font-medium">{t('auto.back')}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-zinc-50">
      <header className="h-16 border-b border-zinc-200 bg-white shrink-0">
        <div className="h-full px-4 lg:px-6 flex items-center gap-3">
          <button
            onClick={() => nav('/practice/speaking')}
            className="w-9 h-9 rounded-lg text-zinc-500 hover:bg-zinc-100 transition flex items-center justify-center shrink-0"
          >
            <ArrowLeft size={18} strokeWidth={2} />
          </button>
          <h1 className="text-[17px] font-semibold tracking-tight text-zinc-900">{t('auto.speaking_practice')}</h1>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto">
        <div className="px-6 lg:px-8 py-8 pb-32 max-w-xl mx-auto space-y-6">

          {/* Phrase card */}
          <div className="bg-white rounded-2xl border border-zinc-200 p-8 text-center">
            <div className="text-[11px] font-semibold tracking-[0.15em] uppercase text-zinc-400 mb-4">{t('auto.say_this')}</div>
            <div className="text-3xl lg:text-4xl font-semibold tracking-tight text-zinc-900 leading-tight">
              {prompt.text}
            </div>
            {prompt.translation && (
              <div className="text-sm text-zinc-500 mt-4 italic">
                {prompt.translation}
              </div>
            )}

            <button
              onClick={playExample}
              className="mt-6 inline-flex items-center gap-2 px-4 h-10 rounded-lg border border-zinc-200 text-zinc-700 text-sm font-medium hover:bg-zinc-50 transition"
            >
              <Volume2 size={15} strokeWidth={2} />{t('auto.hear_example')}</button>
          </div>

          {/* Recorder */}
          <div className="bg-white rounded-2xl border border-zinc-200 p-8 text-center">

            {!audioBlob && !recording && (
              <>
                <button
                  onClick={startRecording}
                  className="w-24 h-24 rounded-full bg-violet-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-violet-600/30 hover:bg-violet-700 active:scale-95 transition"
                >
                  <Mic size={36} strokeWidth={2} />
                </button>
                <p className="text-sm text-zinc-500 mt-5">{t('practice.tapToRecord')}</p>
              </>
            )}

            {recording && (
              <>
                <button
                  onClick={stopRecording}
                  className="w-24 h-24 rounded-full bg-rose-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-rose-500/30 hover:bg-rose-600 active:scale-95 transition animate-pulse"
                >
                  <Square size={32} strokeWidth={2} className="fill-white" />
                </button>
                <p className="text-sm text-rose-600 font-medium mt-5 tabular-nums">
                  Recording… {duration}s
                </p>
                <p className="text-xs text-zinc-400 mt-1">{t('practice.tapToStop')}</p>
              </>
            )}

            {audioBlob && !recording && (
              <>
                <div className="flex items-center justify-center gap-3">
                  <audio src={audioUrl} controls className="max-w-[260px]" />
                </div>
                <div className="text-xs text-zinc-500 mt-3 tabular-nums">
                  Duration: {duration}s
                </div>
                <button
                  onClick={reset}
                  className="mt-5 inline-flex items-center gap-2 px-4 h-10 rounded-lg border border-zinc-200 text-zinc-700 text-sm font-medium hover:bg-zinc-50 transition"
                >
                  <RotateCcw size={14} strokeWidth={2} />{t('auto.record_again')}</button>
              </>
            )}
          </div>

          {/* Submit */}
          <button
            onClick={submit}
            disabled={!audioBlob || submitting}
            className="w-full h-14 rounded-2xl bg-emerald-600 text-white text-base font-semibold tracking-tight hover:bg-emerald-700 active:scale-[0.99] transition disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center gap-2"
          >
            <Send size={18} strokeWidth={2.2} />
            {submitting ? t('practice.submitting') : t('practice.submitRecording')}
          </button>

          <p className="text-xs text-zinc-400 text-center">{t('auto.your_recording_will_be_reviewed_by_a_teacher')}</p>

        </div>
      </main>
    </div>
  );
}
