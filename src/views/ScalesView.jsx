import { useState, useEffect, useRef } from 'react';
import { NOTES, getChordAtDegree } from '../lib/musicTheory';
import { Shuffle, RotateCcw, ChevronDown, ChevronUp } from 'lucide-react';

const TIMER_MS = 5000;
const TICK_MS = 100;

const QUALITY_COLOR = {
  Major: 'text-[#FFB900]',
  minor: 'text-[#64BFFF]',
  dom7: 'text-[#FF8C00]',
  dim: 'text-[#FF6B6B]',
};

const QUALITY_BG = {
  Major: 'bg-[#FFB900]/20 text-[#FFB900]',
  minor: 'bg-[#64BFFF]/20 text-[#64BFFF]',
  dom7: 'bg-[#FF8C00]/20 text-[#FF8C00]',
  dim: 'bg-[#FF6B6B]/20 text-[#FF6B6B]',
};

function getRoman(degree, quality) {
  const base = ['I','II','III','IV','V','VI','VII'][degree - 1];
  if (quality === 'Major') return base;
  if (quality === 'dom7') return base + '⁷';
  if (quality === 'dim') return base.toLowerCase() + '°';
  return base.toLowerCase();
}

function qualityLabel(q) {
  return q === 'dom7' ? 'dominant 7' : q;
}

function shuffled(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildOptions(k, s) {
  return shuffled([1,2,3,4,5,6,7].map(d => ({ optDegree: d, ...getChordAtDegree(k, s, d) })));
}

const DEGREES = [1,2,3,4,5,6,7];

export default function ScalesView() {
  const [key, setKey] = useState('C');
  const [scale, setScale] = useState('Major');
  const [randomKeys, setRandomKeys] = useState(false);
  const [refOpen, setRefOpen] = useState(false);

  // Drill
  const [drillKey, setDrillKey] = useState('C');
  const [drillScale, setDrillScale] = useState('Major');
  const [order, setOrder] = useState([]);
  const [options, setOptions] = useState([]);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState(null);
  const [isCorrect, setIsCorrect] = useState(null);
  const [timeLeft, setTimeLeft] = useState(TIMER_MS);
  const [got, setGot] = useState(0);
  const [miss, setMiss] = useState(0);
  const [drillActive, setDrillActive] = useState(false);

  const timerRef = useRef(null);
  const advanceRef = useRef(null);
  const drillKeyRef = useRef(key);
  const drillScaleRef = useRef(scale);

  const refDegrees = DEGREES.map(d => ({ d, ...getChordAtDegree(key, scale, d) }));

  useEffect(() => {
    if (!drillActive || idx >= 7) return;
    setOptions(buildOptions(drillKeyRef.current, drillScaleRef.current));
  }, [idx, drillActive]);

  useEffect(() => {
    clearInterval(timerRef.current);
    if (!drillActive || idx >= 7 || selected !== null) return;
    setTimeLeft(TIMER_MS);
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        const next = t - TICK_MS;
        if (next <= 0) {
          clearInterval(timerRef.current);
          setSelected(-1);
          setIsCorrect(false);
          return 0;
        }
        return next;
      });
    }, TICK_MS);
    return () => clearInterval(timerRef.current);
  }, [idx, drillActive, selected]);

  useEffect(() => {
    if (selected === null) return;
    clearTimeout(advanceRef.current);
    advanceRef.current = setTimeout(() => {
      const correct = isCorrect;
      if (correct) setGot(g => g + 1); else setMiss(m => m + 1);
      setIdx(i => {
        const next = i + 1;
        if (next < 7) { setSelected(null); setIsCorrect(null); }
        return next;
      });
    }, 1100);
    return () => clearTimeout(advanceRef.current);
  }, [selected, isCorrect]);

  function startDrill() {
    clearInterval(timerRef.current);
    clearTimeout(advanceRef.current);
    const k = randomKeys ? NOTES[Math.floor(Math.random() * 12)] : key;
    const s = scale;
    drillKeyRef.current = k;
    drillScaleRef.current = s;
    setDrillKey(k);
    setDrillScale(s);
    const newOrder = shuffled(DEGREES);
    setOrder(newOrder);
    setOptions(buildOptions(k, s));
    setIdx(0);
    setSelected(null);
    setIsCorrect(null);
    setTimeLeft(TIMER_MS);
    setGot(0);
    setMiss(0);
    setDrillActive(true);
  }

  function pickOption(i) {
    if (selected !== null) return;
    clearInterval(timerRef.current);
    setSelected(i);
    setIsCorrect(options[i].optDegree === currentDegree);
  }

  const currentDegree = idx < 7 ? order[idx] : null;
  const correctOptIdx = currentDegree ? options.findIndex(o => o.optDegree === currentDegree) : -1;
  const done = idx >= 7;

  const timerPct = (timeLeft / TIMER_MS) * 100;
  const timerSecs = Math.ceil(timeLeft / 1000);
  const timerColor = timeLeft > 3000 ? '#4CAF50' : timeLeft > 1500 ? '#FFB900' : '#FF6B6B';

  function optionCls(i) {
    const base = 'py-5 rounded-2xl text-center font-bold transition-colors ';
    if (selected === null) return base + 'bg-[#2A2A2A] border-2 border-[#444444] text-white hover:border-[#C084FC] hover:bg-[#2F2F2F] cursor-pointer active:scale-95';
    if (i === correctOptIdx) return base + 'bg-[#1A3A1A] border-2 border-[#44CC44] text-[#4CAF50]';
    if (i === selected) return base + 'bg-[#3A1A1A] border-2 border-[#CC4444] text-[#FF6B6B]';
    return base + 'bg-[#222222] border-2 border-[#333333] text-[#444444]';
  }

  return (
    <div className="space-y-4">
      {/* Config — compact, always visible */}
      <div className="bg-[#2A2A2A] rounded-xl p-4 space-y-3">
        <div className="flex items-start gap-3">
          <span className="text-xs text-[#666666] uppercase tracking-wider w-10 pt-2 shrink-0">Key</span>
          <div className="flex flex-wrap gap-1">
            {NOTES.map(k => (
              <button key={k} onClick={() => setKey(k)}
                className={`w-9 h-8 rounded text-xs font-bold transition-colors
                  ${key === k ? 'bg-[#C084FC] text-white' : 'bg-[#3C3C3C] text-[#A3A3A3] hover:text-white'}`}>
                {k}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-[#666666] uppercase tracking-wider w-10 shrink-0">Scale</span>
          <div className="flex gap-2 flex-1">
            {['Major','Minor'].map(s => (
              <button key={s} onClick={() => setScale(s)}
                className={`px-4 py-1.5 rounded text-sm font-semibold transition-colors
                  ${scale === s ? 'bg-[#C084FC] text-white' : 'bg-[#3C3C3C] text-[#A3A3A3] hover:text-white'}`}>
                {s}
              </button>
            ))}
          </div>
          <button onClick={() => setRandomKeys(r => !r)}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors shrink-0
              ${randomKeys ? 'bg-[#C084FC]/20 text-[#C084FC] border border-[#C084FC]/40' : 'bg-[#3C3C3C] text-[#666666] hover:text-white'}`}>
            Random
          </button>
        </div>
      </div>

      {/* ── DRILL HERO ── */}
      {!drillActive ? (
        /* Start screen */
        <div className="bg-[#2A2A2A] rounded-2xl p-10 text-center space-y-6 border-2 border-[#333333]">
          <div>
            <div className="text-5xl font-black text-white mb-1">{key} {scale}</div>
            <div className="text-[#666666] text-sm">Pick degree → chord as fast as you can</div>
          </div>
          <button onClick={startDrill}
            className="flex items-center gap-3 mx-auto px-8 py-4 rounded-2xl text-lg font-black bg-[#C084FC] text-white hover:bg-[#A855F7] transition-colors">
            <Shuffle size={20}/> Start Drill
          </button>
          <div className="text-xs text-[#555555]">5 seconds per card · 7 rounds</div>
        </div>
      ) : done ? (
        /* Summary */
        <div className="bg-[#2A2A2A] rounded-2xl p-10 text-center space-y-4 border-2 border-[#333333]">
          <div className="text-6xl font-black text-white">{got}<span className="text-[#555555] text-3xl">/7</span></div>
          <div className="text-[#A3A3A3]">Got {got} · Missed {miss}</div>
          <div className={`text-xl font-bold ${got === 7 ? 'text-[#4CAF50]' : got >= 5 ? 'text-[#FFB900]' : 'text-[#FF6B6B]'}`}>
            {got === 7 ? 'Perfect!' : got >= 5 ? 'Good job!' : 'Keep at it!'}
          </div>
          <button onClick={startDrill}
            className="flex items-center gap-2 mx-auto px-6 py-3 rounded-xl text-sm font-bold bg-[#3C3C3C] text-white hover:bg-[#505050] transition-colors">
            <RotateCcw size={15}/> Again
          </button>
        </div>
      ) : (
        /* Active drill */
        <div className="space-y-3">
          {/* Header row */}
          <div className="flex items-center justify-between text-sm">
            <span className="font-bold text-white">{drillKey} {drillScale}</span>
            <span className="text-[#666666]">{idx + 1}/7 &nbsp;·&nbsp; ✓{got} ✗{miss}</span>
          </div>

          {/* Progress */}
          <div className="h-1 bg-[#333333] rounded-full overflow-hidden">
            <div className="h-full bg-[#C084FC]" style={{ width: `${(idx / 7) * 100}%` }} />
          </div>

          {/* Timer */}
          <div className="flex items-center gap-2">
            <div className="flex-1 h-2.5 bg-[#333333] rounded-full overflow-hidden">
              <div className="h-full rounded-full"
                style={{
                  width: `${timerPct}%`,
                  backgroundColor: timerColor,
                  transition: selected !== null ? 'none' : `width ${TICK_MS}ms linear`,
                }} />
            </div>
            <span className="text-base font-black w-6 text-right shrink-0 tabular-nums"
              style={{ color: selected !== null ? 'transparent' : timerColor }}>
              {timerSecs}
            </span>
          </div>

          {/* Degree card */}
          <div className={`rounded-2xl py-8 text-center border-2 transition-colors ${
            selected === null ? 'bg-[#2A2A2A] border-[#333333]' :
            isCorrect ? 'bg-[#1A3A1A] border-[#44CC44]/40' : 'bg-[#2A1A1A] border-[#CC4444]/40'
          }`}>
            <div className="text-[#777777] text-xs uppercase tracking-widest mb-2">Degree in {drillKey} {drillScale}</div>
            <div className="text-[9rem] font-black text-white leading-none">{currentDegree}</div>
            {selected === -1 && <div className="text-sm text-[#FF6B6B] mt-2 font-semibold">Time's up</div>}
          </div>

          {/* 7 answer options — 2 col */}
          <div className="grid grid-cols-2 gap-2.5">
            {options.map((opt, i) => (
              <button key={opt.optDegree} onClick={() => pickOption(i)} className={optionCls(i)}>
                <div className="text-2xl font-black">{opt.name}</div>
                <div className={`text-xs mt-1 font-normal ${
                  selected !== null && i === correctOptIdx ? 'text-[#4CAF50]' :
                  selected !== null && i === selected && !isCorrect ? 'text-[#FF6B6B]' :
                  'text-[#666666]'
                }`}>{qualityLabel(opt.quality)}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── REFERENCE (collapsed by default) ── */}
      <div className="rounded-xl overflow-hidden border border-[#333333]">
        <button
          onClick={() => setRefOpen(o => !o)}
          className="w-full flex items-center justify-between px-4 py-3 bg-[#242424] hover:bg-[#2A2A2A] transition-colors text-sm">
          <span className="font-semibold text-[#A3A3A3]">Scale Reference — {key} {scale}</span>
          {refOpen ? <ChevronUp size={16} className="text-[#666666]"/> : <ChevronDown size={16} className="text-[#666666]"/>}
        </button>
        {refOpen && (
          <div className="divide-y divide-[#2A2A2A]">
            {refDegrees.map(({ d, quality, name }) => (
              <div key={d} className="flex items-center px-4 py-3 bg-[#1E1E1E] gap-4">
                <div className="text-2xl font-black text-white w-6 shrink-0">{d}</div>
                <div className={`text-base font-mono font-bold w-12 shrink-0 ${QUALITY_COLOR[quality]}`}>
                  {getRoman(d, quality)}
                </div>
                <div className="text-xl font-black text-white flex-1">{name}</div>
                <div className={`text-xs px-2 py-0.5 rounded font-medium shrink-0 ${QUALITY_BG[quality]}`}>
                  {qualityLabel(quality)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
