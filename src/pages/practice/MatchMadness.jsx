import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Zap, Trophy, Clock, RotateCcw, Home } from 'lucide-react';
import api from '../../api/client';

import { useLocale } from '../../contexts/LocaleContext';
export default function MatchMadness() {
  const { t } = useLocale();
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

  useEffect(() => {
    api.get('/learning/match-madness/pairs')
      .then(r => {
        const list = r.data || [];
        setPairs(list);
        setShuffledRight([...list].sort(() => Math.random() - 0.5));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Timer
  useEffect(() => {
    if (loading || done) return;
    const t = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime.current) / 1000));
    }, 100);
    return () => clearInterval(t);
  }, [loading, done]);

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
      setTimeout(() => {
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
        <header className="h-16 border-b border-zinc-200 bg-white shrink-0" />
        <div className="flex-1 flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-zinc-200 border-t-emerald-600 rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  if (pairs.length === 0) {
    return (
      <div className="h-full flex flex-col">
        <header className="h-16 border-b border-zinc-200 bg-white shrink-0 px-4 flex items-center">
          <button onClick={() => nav('/practice')} className="w-9 h-9 rounded-lg text-zinc-500 hover:bg-zinc-100 transition flex items-center justify-center">
            <ArrowLeft size={18} strokeWidth={2} />
          </button>
        </header>
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <Zap size={48} className="text-zinc-200 mx-auto mb-4" />
            <div className="text-base font-semibold text-zinc-900 mb-1">{t('practice.noPairs')}</div>
            <div className="text-sm text-zinc-500 mb-5">{t('practice.notEnoughVocab')}</div>
            <button onClick={() => nav('/practice')} className="px-4 h-10 rounded-lg bg-emerald-600 text-white text-sm font-medium">{t('practice.backToPractice')}</button>
          </div>
        </main>
      </div>
    );
  }

  // ── Victory screen ──
  if (done) {
    return (
      <div className="h-full flex flex-col bg-zinc-50">
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full text-center">
            <div className="text-[80px] leading-none mb-4">⚡</div>
            <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 mb-2">{t('auto.match_complete')}</h1>
            <p className="text-sm text-zinc-500 mb-8">{t('practice.niceReflexes')}</p>

            <div className="grid grid-cols-2 gap-3 mb-8">
              <ResultStat icon={<Zap size={18} className="text-amber-500" />} label={t('game.score')} value={score} />
              <ResultStat icon={<Clock size={18} className="text-sky-500" />} label={t('game.time')} value={`${elapsed}s`} />
            </div>

            <div className="space-y-2">
              <button onClick={restart} className="w-full h-12 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 flex items-center justify-center gap-2">
                <RotateCcw size={16} strokeWidth={2} />{t('auto.play_again')}</button>
              <button onClick={() => nav('/practice')} className="w-full h-12 rounded-lg border border-zinc-200 bg-white text-sm font-medium text-zinc-700 hover:bg-zinc-50 flex items-center justify-center gap-2">
                <Home size={16} strokeWidth={2} />{t('auto.back_to_practice')}</button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ── Game board ──
  return (
    <div className="h-full flex flex-col bg-zinc-50">
      {/* Top bar */}
      <header className="h-16 border-b border-zinc-200 bg-white shrink-0">
        <div className="h-full px-4 lg:px-6 flex items-center justify-between">
          <button onClick={() => nav('/practice')} className="w-9 h-9 rounded-lg text-zinc-500 hover:bg-zinc-100 transition flex items-center justify-center">
            <ArrowLeft size={18} strokeWidth={2} />
          </button>
          <div className="flex items-center gap-5 text-sm font-semibold">
            <div className="flex items-center gap-1.5 text-amber-600">
              <Zap size={15} strokeWidth={2.2} className="fill-amber-500 text-amber-500" />
              {score}
            </div>
            <div className="flex items-center gap-1.5 text-zinc-600 tabular-nums">
              <Clock size={14} strokeWidth={2} />
              {elapsed}s
            </div>
          </div>
        </div>
      </header>

      {/* Progress bar */}
      <div className="h-1 bg-zinc-100">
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
          : 'bg-white border-zinc-200 text-zinc-800 hover:border-zinc-400 active:scale-[0.98]'
      }`}
      style={{ borderBottomWidth: '4px' }}
    >
      {text}
    </button>
  );
}

function ResultStat({ icon, label, value }) {
  return (
    <div className="bg-white rounded-xl border border-zinc-200 p-5 text-center">
      <div className="flex justify-center mb-2">{icon}</div>
      <div className="text-3xl font-semibold tracking-tight text-zinc-900 tabular-nums">
        {value}
      </div>
      <div className="text-[10px] font-medium tracking-wide uppercase text-zinc-400 mt-1">
        {label}
      </div>
    </div>
  );
}
