import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Zap, Clock, RotateCcw, Home } from 'lucide-react';
import api from '../../api/client';
import {usePracticeCourse} from '../../lib/usePracticeCourse';

import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
export default function MatchMadness() {
  const { t } = useLocale();
  const {courseId,courseLoading}=usePracticeCourse();
  const wrongTimer=useRef(null);
  const nav = useNavigate();
  const [pairs, setPairs] = useState([]);
  const [shuffledRight, setShuffledRight] = useState([]);
  const [selectedLeft, setSelectedLeft] = useState(null);
  const [selectedRight, setSelectedRight] = useState(null);
  const [matched, setMatched] = useState(new Set());
  const [wrongFlash, setWrongFlash] = useState(null);
  const [score, setScore] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(true);
  const startTime = useRef(Date.now());
  const matchStats = useMemo(() => !loading && !done && pairs.length > 0 ? (
    <div data-match-stats className="flex items-center gap-3 text-sm font-semibold sm:gap-5" role="group" aria-label={t('practice.matchMadness')}>
      <span data-match-score className="flex items-center gap-1.5 text-amber-600" aria-label={`${t('game.score')}: ${score}`}><Zap size={15} strokeWidth={2.2} className="fill-amber-500 text-amber-500" aria-hidden="true" /><bdi dir="ltr">{score}</bdi></span>
      <span data-match-time className="flex items-center gap-1.5 text-slate tabular-nums" role="timer" aria-label={t('game.time')}><Clock size={14} strokeWidth={2} aria-hidden="true" /><bdi dir="ltr">{elapsed}</bdi></span>
    </div>
  ) : null, [loading, done, pairs.length, score, elapsed, t]);
  useSetPageTitle({ rightAction: matchStats });


  useEffect(() => {
    let live=true;clearTimeout(wrongTimer.current);
    setLoading(true);setPairs([]);setShuffledRight([]);setMatched(new Set());
    setSelectedLeft(null);setSelectedRight(null);setWrongFlash(null);setScore(0);setElapsed(0);setDone(false);
    if(courseLoading)return()=>{live=false};
    if(!courseId){setLoading(false);return()=>{live=false};}
    api.get('/learning/match-madness/pairs',{headers:{'x-learning-course':courseId},params:{course_id:courseId}})
      .then(r => {if(!live)return;
        const list = r.data || [];
        setPairs(list);setShuffledRight([...list].sort(() => Math.random() - 0.5));
        startTime.current=Date.now();
      })
      .catch(() => {})
      .finally(() => {if(live)setLoading(false);});
    return()=>{live=false;clearTimeout(wrongTimer.current);};
  }, [courseId,courseLoading]);

  // Timer
  useEffect(() => {
    if (loading || done || !pairs.length) return;
    const t = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime.current) / 1000));
    }, 100);
    return () => clearInterval(t);
  }, [loading, done, pairs.length]);

  const check = (leftId, rightId) => {
    if (leftId === rightId) {
      const next = new Set(matched);
      next.add(leftId);
      setMatched(next);
      setSelectedLeft(null);
      setSelectedRight(null);
      setScore(s => s + 10);
      if (next.size === pairs.length) {
        setDone(true);
        api.post('/learning/match-madness/score', {
          score: score + 10,
          time_seconds: Math.floor((Date.now() - startTime.current) / 1000),
          pairs_matched: next.size,
        }).catch(() => {});
      }
    } else {
      setWrongFlash(leftId);
      wrongTimer.current=setTimeout(() => {
        setWrongFlash(null);
        setSelectedLeft(null);
        setSelectedRight(null);
      }, 500);
    }
  };

  const onLeft = (id) => {
    if (matched.has(id)) return;
    setSelectedLeft(id);
    if (selectedRight !== null) check(id, selectedRight);
  };

  const onRight = (id) => {
    if (matched.has(id)) return;
    setSelectedRight(id);
    if (selectedLeft !== null) check(selectedLeft, id);
  };

  const restart = () => {
    setMatched(new Set());
    setSelectedLeft(null);
    setSelectedRight(null);
    setWrongFlash(null);
    setScore(0);
    setDone(false);
    setElapsed(0);
    startTime.current = Date.now();
    setShuffledRight([...pairs].sort(() => Math.random() - 0.5));
  };

  if (loading) {
    return (
      <div className="h-full flex flex-col">
        <div className="flex-1 flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-line border-t-emerald-600 rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  if (pairs.length === 0) {
    return (
      <div className="h-full flex flex-col">

        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <Zap size={48} className="text-zinc-200 mx-auto mb-4" />
            <div className="text-base font-semibold text-ink mb-1">{t('practice.noPairs')}</div>
            <div className="text-sm text-slate mb-5">{t('practice.notEnoughVocab')}</div>
            <button onClick={() => nav('/practice')} className="px-4 h-10 rounded-lg bg-emerald-600 text-white text-sm font-medium">{t('practice.backToPractice')}</button>
          </div>
        </main>
      </div>
    );
  }

  // ── Victory screen ──
  if (done) {
    return (
      <div className="h-full flex flex-col bg-paper">
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full text-center">
            <div className="text-[80px] leading-none mb-4">⚡</div>
            <h1 className="text-3xl font-semibold tracking-tight text-ink mb-2">{t('auto.match_complete')}</h1>
            <p className="text-sm text-slate mb-8">{t('practice.niceReflexes')}</p>

            <div className="grid grid-cols-2 gap-3 mb-8">
              <ResultStat icon={<Zap size={18} className="text-amber-500" />} label={t('game.score')} value={score} />
              <ResultStat icon={<Clock size={18} className="text-sky-500" />} label={t('game.time')} value={`${elapsed}s`} />
            </div>

            <div className="space-y-2">
              <button onClick={restart} className="w-full h-12 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 flex items-center justify-center gap-2">
                <RotateCcw size={16} strokeWidth={2} />{t('auto.play_again')}</button>
              <button onClick={() => nav('/practice')} className="w-full h-12 rounded-lg border border-line bg-surface text-sm font-medium text-ink hover:bg-paper flex items-center justify-center gap-2">
                <Home size={16} strokeWidth={2} />{t('auto.back_to_practice')}</button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ── Game board ──
  return (
    <div className="h-full flex flex-col bg-paper">
      {/* Progress bar */}
      <div className="h-1 bg-raised">
        <div
          className="h-full bg-emerald-500 transition-all duration-300"
          style={{ width: `${(matched.size / pairs.length) * 100}%` }}
        />
      </div>

      {/* Board */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-4 lg:px-6 py-6">
          <div className="grid grid-cols-2 gap-3 lg:gap-4">

            {/* Left column */}
            <div className="space-y-3">
              {pairs.map(p => (
                <MatchTile
                  key={`L-${p.id}`}
                  text={p.left}
                  matched={matched.has(p.id)}
                  selected={selectedLeft === p.id}
                  wrong={wrongFlash === p.id}
                  onClick={() => onLeft(p.id)}
                />
              ))}
            </div>

            {/* Right column */}
            <div className="space-y-3">
              {shuffledRight.map(p => (
                <MatchTile
                  key={`R-${p.id}`}
                  text={p.right}
                  matched={matched.has(p.id)}
                  selected={selectedRight === p.id}
                  onClick={() => onRight(p.id)}
                />
              ))}
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}

function MatchTile({ text, matched, selected, wrong, onClick }) {
  return (
    <button
      onClick={onClick}
      disabled={matched}
      className={`w-full p-4 rounded-xl border-2 font-semibold text-[14px] transition-all text-left ${
        matched
          ? 'bg-emerald-50 border-emerald-200 text-emerald-700 opacity-60 line-through'
          : wrong
          ? 'bg-rose-50 border-rose-300 text-rose-700 animate-[shake_0.3s_ease-out]'
          : selected
          ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
          : 'bg-surface border-line text-ink hover:border-mute active:scale-[0.98]'
      }`}
      style={{ borderBottomWidth: '4px' }}
    >
      {text}
    </button>
  );
}

function ResultStat({ icon, label, value }) {
  return (
    <div className="bg-surface rounded-xl border border-line p-5 text-center">
      <div className="flex justify-center mb-2">{icon}</div>
      <div className="text-3xl font-semibold tracking-tight text-ink tabular-nums">
        {value}
      </div>
      <div className="text-[10px] font-medium tracking-wide uppercase text-mute mt-1">
        {label}
      </div>
    </div>
  );
}
