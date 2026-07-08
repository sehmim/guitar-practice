import { useState } from 'react';
import { Shuffle, RotateCcw, Eye, ThumbsUp, ThumbsDown } from 'lucide-react';
import { NOTES } from '../lib/musicTheory';
import { getVoicings } from '../lib/voicings';
import ChordVoicingDiagram from '../components/ChordVoicingDiagram';

const QUALITIES = ['Major', 'minor', 'dom7', 'maj7', 'min7'];
const SHAPES = ['E', 'A', 'D'];

const QUALITY_LABELS = {
  Major: 'Major', minor: 'Minor', dom7: 'Dom 7', maj7: 'Maj 7', min7: 'Min 7',
};

const QUALITY_COLOR = {
  Major: '#FFB900', minor: '#64BFFF', dom7: '#FF8C00', maj7: '#C084FC', min7: '#4CAF50',
};

const ROOT_STRING_LABEL = { 6: 'String 6 (low E)', 5: 'String 5 (A)', 4: 'String 4 (D)' };

function shuffled(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function generateCards(filterShape, filterQuality, count = 10) {
  const qualities = filterQuality === 'Any' ? QUALITIES : [filterQuality];
  const shapes = filterShape === 'Any' ? SHAPES : [filterShape];
  const pool = [];
  for (const root of NOTES) {
    for (const quality of qualities) {
      for (const shape of shapes) {
        const v = getVoicings(root, quality).find(v => v.shape === shape);
        if (v) pool.push({ root, quality, shape, voicing: v });
      }
    }
  }
  return shuffled(pool).slice(0, count);
}

function chordName(root, quality) {
  return root + (quality === 'Major' ? '' : quality === 'minor' ? 'm' : quality === 'dom7' ? '7' : quality === 'maj7' ? 'maj7' : 'm7');
}

function DiagramScaled({ voicing, scale = 1.4 }) {
  const W = Math.round(90 * scale);
  const H = Math.round(110 * scale);
  return (
    <div style={{ width: W, height: H, overflow: 'hidden', flexShrink: 0 }}>
      <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left', width: 90, height: 110 }}>
        <ChordVoicingDiagram voicing={voicing}/>
      </div>
    </div>
  );
}

function LearnTab() {
  const [root, setRoot] = useState('C');
  const [quality, setQuality] = useState('Major');
  const voicings = getVoicings(root, quality);
  const color = QUALITY_COLOR[quality];

  return (
    <div className="space-y-4">
      {/* Quality selector */}
      <div className="bg-[#2A2A2A] rounded-xl p-4 space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-[#666666] uppercase tracking-wider w-14 shrink-0">Quality</span>
          <div className="flex gap-2 flex-wrap">
            {QUALITIES.map(q => (
              <button key={q} onClick={() => setQuality(q)}
                className="px-3 py-1.5 rounded text-sm font-semibold transition-colors"
                style={quality === q
                  ? { backgroundColor: QUALITY_COLOR[q] + '30', color: QUALITY_COLOR[q], border: `1px solid ${QUALITY_COLOR[q]}60` }
                  : { backgroundColor: '#3C3C3C', color: '#A3A3A3', border: '1px solid transparent' }}>
                {QUALITY_LABELS[q]}
              </button>
            ))}
          </div>
        </div>

        {/* Root selector */}
        <div className="flex items-start gap-2">
          <span className="text-xs text-[#666666] uppercase tracking-wider w-14 pt-2 shrink-0">Root</span>
          <div className="flex flex-wrap gap-1">
            {NOTES.map(n => (
              <button key={n} onClick={() => setRoot(n)}
                className="w-9 h-8 rounded text-xs font-bold transition-colors"
                style={root === n
                  ? { backgroundColor: color, color: '#1E1E1E' }
                  : { backgroundColor: '#3C3C3C', color: '#A3A3A3' }}>
                {n}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Diagrams */}
      <div className="flex flex-col sm:flex-row gap-4">
        {voicings.map(v => {
          const minFret = Math.min(...v.frets.filter(f => f >= 0));
          const posLabel = minFret === 0 ? 'Open position' : `${minFret}fr`;
          return (
            <div key={v.shape} className="flex-1 bg-[#2A2A2A] rounded-xl p-4 flex flex-col items-center gap-3 border border-[#333333]">
              <div className="text-center">
                <div className="font-bold text-white text-sm">{v.shape} shape</div>
                <div className="text-[#666666] text-xs">{ROOT_STRING_LABEL[v.rootString]}</div>
              </div>
              <DiagramScaled voicing={v}/>
              <div className="text-xs font-medium px-2 py-0.5 rounded"
                style={{ backgroundColor: color + '20', color }}>
                {posLabel}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DrillTab() {
  const [filterShape, setFilterShape] = useState('Any');
  const [filterQuality, setFilterQuality] = useState('Any');
  const [drillPhase, setDrillPhase] = useState('idle');
  const [cards, setCards] = useState([]);
  const [cardIndex, setCardIndex] = useState(0);
  const [results, setResults] = useState([]);

  const DRILL_COUNT = 10;

  function startSession() {
    const c = generateCards(filterShape, filterQuality, DRILL_COUNT);
    setCards(c);
    setCardIndex(0);
    setResults([]);
    setDrillPhase('question');
  }

  function showAnswer() {
    setDrillPhase('answer');
  }

  function recordResult(got) {
    const newResults = [...results, got];
    setResults(newResults);
    if (cardIndex >= DRILL_COUNT - 1) {
      setDrillPhase('summary');
    } else {
      setCardIndex(i => i + 1);
      setDrillPhase('question');
    }
  }

  // Summary weak spots
  function computeWeakSpots() {
    const missMap = {};
    cards.forEach((card, i) => {
      if (!results[i]) {
        const key = `${card.quality}·${card.shape}`;
        if (!missMap[key]) missMap[key] = { quality: card.quality, shape: card.shape, count: 0 };
        missMap[key].count++;
      }
    });
    return Object.values(missMap).sort((a, b) => b.count - a.count).slice(0, 3);
  }

  const score = results.filter(Boolean).length;
  const card = cards[cardIndex];

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="bg-[#2A2A2A] rounded-xl p-4 space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-xs text-[#666666] uppercase tracking-wider w-14 shrink-0">Shape</span>
          <div className="flex gap-2">
            {['Any', ...SHAPES].map(s => (
              <button key={s} onClick={() => { setFilterShape(s); setDrillPhase('idle'); }}
                className={`px-3 py-1.5 rounded text-sm font-semibold transition-colors
                  ${filterShape === s ? 'bg-[#FF6B6B] text-white' : 'bg-[#3C3C3C] text-[#A3A3A3] hover:text-white'}`}>
                {s}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-xs text-[#666666] uppercase tracking-wider w-14 shrink-0">Quality</span>
          <div className="flex gap-2 flex-wrap">
            {['Any', ...QUALITIES].map(q => (
              <button key={q} onClick={() => { setFilterQuality(q); setDrillPhase('idle'); }}
                className="px-3 py-1.5 rounded text-sm font-semibold transition-colors"
                style={filterQuality === q
                  ? q === 'Any'
                    ? { backgroundColor: '#FF6B6B', color: '#fff' }
                    : { backgroundColor: QUALITY_COLOR[q] + '30', color: QUALITY_COLOR[q], border: `1px solid ${QUALITY_COLOR[q]}60` }
                  : { backgroundColor: '#3C3C3C', color: '#A3A3A3', border: '1px solid transparent' }}>
                {q === 'Any' ? 'Any' : QUALITY_LABELS[q]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Idle */}
      {drillPhase === 'idle' && (
        <div className="bg-[#2A2A2A] rounded-2xl p-10 text-center space-y-6 border-2 border-[#333333]">
          <div>
            <div className="text-2xl font-black text-white mb-1">Voicing Drill</div>
            <div className="text-[#666666] text-sm">
              {filterShape === 'Any' ? 'All shapes' : `${filterShape} shape`} · {filterQuality === 'Any' ? 'All qualities' : QUALITY_LABELS[filterQuality]}
            </div>
          </div>
          <button onClick={startSession}
            className="flex items-center gap-3 mx-auto px-8 py-4 rounded-2xl text-lg font-black bg-[#FF6B6B] text-white hover:bg-[#EF5555] transition-colors">
            <Shuffle size={20}/> Start Session
          </button>
          <div className="text-xs text-[#555555]">{DRILL_COUNT} cards per session · self-graded</div>
        </div>
      )}

      {/* Question */}
      {drillPhase === 'question' && card && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="font-bold text-white">Card {cardIndex + 1} / {DRILL_COUNT}</span>
            <span className="text-[#666666]">✓{score} ✗{results.length - score}</span>
          </div>
          <div className="h-1 bg-[#333333] rounded-full overflow-hidden">
            <div className="h-full bg-[#FF6B6B]" style={{ width: `${(cardIndex / DRILL_COUNT) * 100}%` }}/>
          </div>
          <div className="bg-[#2A2A2A] rounded-2xl p-10 text-center space-y-4 border-2 border-[#333333]">
            <div>
              <div className="text-xs text-[#666666] uppercase tracking-widest mb-3">Play this chord</div>
              <div className="text-5xl font-black text-white mb-2">{chordName(card.root, card.quality)}</div>
              <div className="text-[#A3A3A3] text-lg font-semibold">{card.shape} shape
                <span className="text-[#666666] font-normal text-sm"> · {ROOT_STRING_LABEL[card.voicing.rootString]}</span>
              </div>
            </div>
            <button onClick={showAnswer}
              className="flex items-center gap-2 mx-auto px-6 py-3 rounded-xl font-bold bg-[#3C3C3C] text-white hover:bg-[#505050] transition-colors">
              <Eye size={16}/> Show Answer
            </button>
          </div>
        </div>
      )}

      {/* Answer */}
      {drillPhase === 'answer' && card && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="font-bold text-white">Card {cardIndex + 1} / {DRILL_COUNT}</span>
            <span className="text-[#666666]">✓{score} ✗{results.length - score}</span>
          </div>
          <div className="h-1 bg-[#333333] rounded-full overflow-hidden">
            <div className="h-full bg-[#FF6B6B]" style={{ width: `${(cardIndex / DRILL_COUNT) * 100}%` }}/>
          </div>
          <div className="bg-[#2A2A2A] rounded-2xl p-8 text-center space-y-5 border-2 border-[#444444]">
            <div>
              <div className="text-3xl font-black text-white">{chordName(card.root, card.quality)}</div>
              <div className="text-[#A3A3A3] text-sm mt-1">{card.shape} shape · {ROOT_STRING_LABEL[card.voicing.rootString]}</div>
            </div>
            <div className="flex justify-center">
              <DiagramScaled voicing={card.voicing} scale={1.5}/>
            </div>
            <div className="flex gap-3 justify-center">
              <button onClick={() => recordResult(true)}
                className="flex items-center gap-2 px-6 py-3 rounded-xl font-bold bg-[#1A3A1A] text-[#4CAF50] border border-[#44CC44]/40 hover:bg-[#1E4A1E] transition-colors">
                <ThumbsUp size={16}/> Got It
              </button>
              <button onClick={() => recordResult(false)}
                className="flex items-center gap-2 px-6 py-3 rounded-xl font-bold bg-[#3A1A1A] text-[#FF6B6B] border border-[#CC4444]/40 hover:bg-[#4A1E1E] transition-colors">
                <ThumbsDown size={16}/> Missed It
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Summary */}
      {drillPhase === 'summary' && (
        <div className="bg-[#2A2A2A] rounded-2xl p-10 text-center space-y-5 border-2 border-[#333333]">
          <div>
            <div className="text-6xl font-black text-white">
              {score}<span className="text-[#555555] text-3xl">/{DRILL_COUNT}</span>
            </div>
            <div className={`text-xl font-bold mt-2 ${score === DRILL_COUNT ? 'text-[#4CAF50]' : score >= 8 ? 'text-[#FFB900]' : score >= 6 ? 'text-[#FF8C00]' : 'text-[#FF6B6B]'}`}>
              {score === DRILL_COUNT ? 'Perfect!' : score >= 8 ? 'Great job!' : score >= 6 ? 'Keep it up!' : 'Keep at it!'}
            </div>
          </div>

          {/* Weak spots */}
          {(() => {
            const weak = computeWeakSpots();
            if (weak.length === 0) {
              return <div className="text-[#4CAF50] text-sm font-medium">No weak spots — perfect round!</div>;
            }
            return (
              <div className="text-left space-y-2">
                <div className="text-xs text-[#666666] uppercase tracking-wider text-center">Weak spots</div>
                {weak.map(({ quality, shape, count }) => (
                  <div key={quality + shape} className="flex items-center justify-between px-4 py-2 rounded-lg bg-[#1E1E1E]">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold px-2 py-0.5 rounded"
                        style={{ backgroundColor: QUALITY_COLOR[quality] + '20', color: QUALITY_COLOR[quality] }}>
                        {QUALITY_LABELS[quality]}
                      </span>
                      <span className="text-[#A3A3A3] text-sm">{shape} shape</span>
                    </div>
                    <span className="text-[#FF6B6B] text-sm font-bold">missed {count}×</span>
                  </div>
                ))}
              </div>
            );
          })()}

          <button onClick={() => setDrillPhase('idle')}
            className="flex items-center gap-2 mx-auto px-6 py-3 rounded-xl text-sm font-bold bg-[#3C3C3C] text-white hover:bg-[#505050] transition-colors">
            <RotateCcw size={15}/> New Session
          </button>
        </div>
      )}
    </div>
  );
}

export default function VoicingsView() {
  const [activeTab, setActiveTab] = useState('learn');

  return (
    <div className="space-y-4">
      {/* Tab switcher */}
      <div className="flex border-b border-[#333333]">
        {[['learn', 'Learn'], ['drill', 'Drill']].map(([tab, label]) => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-6 py-3 text-sm font-semibold transition-colors border-b-2 -mb-px
              ${activeTab === tab
                ? 'border-[#FF6B6B] text-white'
                : 'border-transparent text-[#666666] hover:text-[#A3A3A3]'}`}>
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'learn' ? <LearnTab/> : <DrillTab/>}
    </div>
  );
}
