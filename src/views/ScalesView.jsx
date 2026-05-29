import { useState, useEffect, useRef, useCallback } from 'react';
import { NOTES, getChordAtDegree } from '../lib/musicTheory';
import { Shuffle, RotateCcw } from 'lucide-react';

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
  return shuffled([1, 2, 3, 4, 5, 6, 7].map(d => ({ optDegree: d, ...getChordAtDegree(k, s, d) })));
}

const DEGREES = [1, 2, 3, 4, 5, 6, 7];

export default function ScalesView() {
  const [key, setKey] = useState('C');
  const [scale, setScale] = useState('Major');
  const [tab, setTab] = useState('ref');

  // Drill
  const [randomKeys, setRandomKeys] = useState(false);
  const [drillKey, setDrillKey] = useState('C');
  const [drillScale, setDrillScale] = useState('Major');
  const [order, setOrder] = useState([]);       // shuffled degree sequence to quiz
  const [options, setOptions] = useState([]);   // shuffled answer choices (all 7 chords)
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState(null); // option index clicked | -1 = timer expired
  const [isCorrect, setIsCorrect] = useState(null);
  const [timeLeft, setTimeLeft] = useState(TIMER_MS);
  const [got, setGot] = useState(0);
  const [miss, setMiss] = useState(0);
  const [drillActive, setDrillActive] = useState(false);

  const timerRef = useRef(null);
  const advanceRef = useRef(null);
  const drillKeyRef = useRef(drillKey);
  const drillScaleRef = useRef(drillScale);
  drillKeyRef.current = drillKey;
  drillScaleRef.current = drillScale;

  const refDegrees = DEGREES.map(d => ({ d, ...getChordAtDegree(key, scale, d) }));

  // Reshuffle answer options on each new card
  useEffect(() => {
    if (!drillActive || idx >= 7) return;
    setOptions(buildOptions(drillKeyRef.current, drillScaleRef.current));
  }, [idx, drillActive]);

  // Timer per card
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

  // Auto-advance 1.1s after answer is shown
  useEffect(() => {
    if (selected === null) return;
    clearTimeout(advanceRef.current);
    advanceRef.current = setTimeout(() => {
      const correct = isCorrect;
      if (correct) setGot(g => g + 1); else setMiss(m => m + 1);
      setIdx(i => {
        const next = i + 1;
        if (next < 7) {
          setSelected(null);
          setIsCorrect(null);
        }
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
    setDrillKey(k);
    setDrillScale(s);
    drillKeyRef.current = k;
    drillScaleRef.current = s;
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
    setTab('drill');
  }

  function pickOption(i) {
    if (selected !== null) return;
    clearInterval(timerRef.current);
    const correct = options[i].optDegree === currentDegree;
    setSelected(i);
    setIsCorrect(correct);
  }

  const currentDegree = idx < 7 ? order[idx] : null;
  const correctOptIdx = currentDegree ? options.findIndex(o => o.optDegree === currentDegree) : -1;
  const done = idx >= 7;

  const timerPct = (timeLeft / TIMER_MS) * 100;
  const timerSecs = Math.ceil(timeLeft / 1000);
  const timerColor = timeLeft > 3000 ? '#4CAF50' : timeLeft > 1500 ? '#FFB900' : '#FF6B6B';

  function optionCls(i) {
    const base = 'py-4 rounded-xl text-center font-bold transition-colors ';
    if (selected === null) return base + 'bg-[#3C3C3C] text-white hover:bg-[#505050] border border-[#555555] cursor-pointer';
    if (i === correctOptIdx) return base + 'bg-[#1A3A1A] border border-[#44CC44] text-[#4CAF50]';
    if (i === selected) return base + 'bg-[#3A1A1A] border border-[#CC4444] text-[#FF6B6B]';
    return base + 'bg-[#2A2A2A] border border-[#3C3C3C] text-[#444444]';
  }

  return (
    <div className="space-y-4">
      {/* Tabs */}
      <div className="flex gap-2">
        {[['ref', 'Reference'], ['drill', 'Drill']].map(([t, label]) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded text-sm font-medium transition-colors
              ${tab === t ? 'bg-[#FFB900] text-gray-950' : 'bg-[#3C3C3C] text-[#A3A3A3] hover:text-white'}`}>
            {label}
          </button>
        ))}
      </div>

      {/* Config */}
      <div className="bg-[#2A2A2A] rounded-xl p-4 space-y-3">
        <div className="flex items-start gap-3">
          <span className="text-sm text-[#A3A3A3] w-12 pt-1">Key</span>
          <div className="flex flex-wrap gap-1">
            {NOTES.map(k => (
              <button key={k} onClick={() => setKey(k)}
                className={`w-9 h-8 rounded text-xs font-bold transition-colors
                  ${key === k ? 'bg-[#FFB900] text-gray-950' : 'bg-[#3C3C3C] text-[#A3A3A3] hover:text-white'}`}>
                {k}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-[#A3A3A3] w-12">Scale</span>
          <div className="flex gap-2">
            {['Major', 'Minor'].map(s => (
              <button key={s} onClick={() => setScale(s)}
                className={`px-4 py-1.5 rounded text-sm font-medium transition-colors
                  ${scale === s ? 'bg-[#FFB900] text-gray-950' : 'bg-[#3C3C3C] text-[#A3A3A3] hover:text-white'}`}>
                {s}
              </button>
            ))}
          </div>
        </div>
        {tab === 'drill' && (
          <div className="flex items-center gap-3 pt-1 border-t border-[#3C3C3C]">
            <button onClick={() => setRandomKeys(r => !r)}
              className={`px-3 py-1.5 rounded text-sm font-medium transition-colors
                ${randomKeys ? 'bg-[#64BFFF]/20 text-[#64BFFF] border border-[#64BFFF]/40' : 'bg-[#3C3C3C] text-[#A3A3A3] hover:text-white'}`}>
              Random key
            </button>
            <button onClick={startDrill}
              className="flex items-center gap-2 px-4 py-1.5 rounded text-sm font-semibold bg-[#2D7A2D] hover:bg-[#3A9E3A] text-white transition-colors ml-auto">
              <Shuffle size={14} /> Start
            </button>
          </div>
        )}
      </div>

      {/* Reference table */}
      {tab === 'ref' && (
        <div className="bg-[#2A2A2A] rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[#3C3C3C] flex items-center justify-between">
            <span className="font-semibold text-white text-lg">{key} {scale}</span>
            <span className="text-xs text-[#555555] font-mono">
              {scale === 'Major' ? 'M · m · m · M · 7 · m · °' : 'm · ° · M · m · m · M · 7'}
            </span>
          </div>
          <div className="divide-y divide-[#3C3C3C]/40">
            {refDegrees.map(({ d, quality, name }) => (
              <div key={d} className="flex items-center px-4 py-3 hover:bg-[#333333] transition-colors gap-4">
                <div className="text-3xl font-black text-white w-7 shrink-0">{d}</div>
                <div className={`text-lg font-mono font-bold w-14 shrink-0 ${QUALITY_COLOR[quality]}`}>
                  {getRoman(d, quality)}
                </div>
                <div className="text-2xl font-black text-white flex-1">{name}</div>
                <div className={`text-xs px-2 py-0.5 rounded font-medium shrink-0 ${QUALITY_BG[quality]}`}>
                  {qualityLabel(quality)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Drill */}
      {tab === 'drill' && (
        <div className="space-y-3">
          {!drillActive ? (
            <div className="bg-[#2A2A2A] rounded-xl p-10 text-center space-y-4">
              <p className="text-[#A3A3A3]">Pick key + scale above, then start.</p>
              <button onClick={startDrill}
                className="flex items-center gap-2 mx-auto px-6 py-3 rounded-lg text-base font-semibold bg-[#FFB900] text-gray-950 hover:bg-[#FFC933] transition-colors">
                <Shuffle size={16} /> Start Drill
              </button>
            </div>
          ) : done ? (
            <div className="bg-[#2A2A2A] rounded-xl p-10 text-center space-y-4">
              <div className="text-5xl font-black text-white">{got} / 7</div>
              <div className="text-[#A3A3A3] text-sm">Got {got} · Missed {miss}</div>
              <div className={`text-lg font-semibold ${got === 7 ? 'text-[#4CAF50]' : got >= 5 ? 'text-[#FFB900]' : 'text-[#FF6B6B]'}`}>
                {got === 7 ? 'Perfect!' : got >= 5 ? 'Good job!' : 'Keep at it!'}
              </div>
              <button onClick={startDrill}
                className="flex items-center gap-2 mx-auto px-5 py-2 rounded-lg text-sm font-medium bg-[#3C3C3C] text-white hover:bg-[#505050] transition-colors">
                <RotateCcw size={14} /> Again
              </button>
            </div>
          ) : (
            <>
              {/* Progress + score */}
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-white">{drillKey} {drillScale}</span>
                <span className="text-[#A3A3A3]">{idx + 1} / 7 &nbsp;·&nbsp; ✓ {got} &nbsp;·&nbsp; ✗ {miss}</span>
              </div>
              <div className="h-1 bg-[#3C3C3C] rounded-full overflow-hidden">
                <div className="h-full bg-[#FFB900]" style={{ width: `${(idx / 7) * 100}%` }} />
              </div>

              {/* Countdown bar */}
              <div className="flex items-center gap-2">
                <div className="flex-1 h-2 bg-[#3C3C3C] rounded-full overflow-hidden">
                  <div className="h-full rounded-full"
                    style={{
                      width: `${timerPct}%`,
                      backgroundColor: timerColor,
                      transition: selected !== null ? 'none' : `width ${TICK_MS}ms linear`,
                    }} />
                </div>
                <span className="text-sm font-mono font-bold w-5 text-right shrink-0"
                  style={{ color: selected !== null ? 'transparent' : timerColor }}>
                  {timerSecs}
                </span>
              </div>

              {/* Degree prompt */}
              <div className="bg-[#2A2A2A] rounded-xl py-6 text-center">
                <div className="text-[#A3A3A3] text-sm mb-1">Degree in {drillKey} {drillScale}</div>
                <div className="text-8xl font-black text-white leading-none">{currentDegree}</div>
                {selected === -1 && (
                  <div className="text-xs text-[#FF6B6B] mt-2 font-medium">Time's up</div>
                )}
              </div>

              {/* 7 answer options */}
              <div className="grid grid-cols-2 gap-2">
                {options.map((opt, i) => (
                  <button key={opt.optDegree} onClick={() => pickOption(i)} className={optionCls(i)}>
                    <div className="text-xl">{opt.name}</div>
                    <div className={`text-xs mt-0.5 font-normal ${
                      selected !== null && i === correctOptIdx ? 'text-[#4CAF50]' :
                      selected !== null && i === selected && !isCorrect ? 'text-[#FF6B6B]' :
                      'text-[#777777]'
                    }`}>
                      {qualityLabel(opt.quality)}
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
