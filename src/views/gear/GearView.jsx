import { useParams, Navigate } from 'react-router-dom';
import { Gauge, Zap, Cable, SlidersHorizontal } from 'lucide-react';
import { Page, Title, Mk, Lead } from '../../components/ui';
import SubNav from '../../components/SubNav';
import TunerView from './TunerView';
import PedalsView from './PedalsView';
import BoardView from './BoardView';
import ToneView from './ToneView';

const PARTS = [
  { id: 'tuner', label: 'Tuner', icon: Gauge, title: <>Get in <Mk>tune</Mk></>, lead: 'Play one string. The needle shows if it is too low or too high.', el: TunerView },
  { id: 'pedals', label: 'Pedals', icon: Zap, title: <>What <Mk>pedals</Mk> do</>, lead: 'Each pedal changes your sound. Tap one, press Play, and listen.', el: PedalsView },
  { id: 'board', label: 'Board', icon: Cable, title: <>Pedals in a <Mk>chain</Mk></>, lead: 'Sound goes from your guitar, through each pedal, into the amp. The order changes the sound!', el: BoardView },
  { id: 'tone', label: 'Tone', icon: SlidersHorizontal, title: <>Dial in your <Mk>tone</Mk></>, lead: 'Turn the amp knobs to make a sound you love.', el: ToneView },
];

export default function GearView() {
  const { tab } = useParams();
  const part = PARTS.find(p => p.id === tab);
  if (!part) return <Navigate to="/gear/tuner" replace />;
  const El = part.el;
  return (
    <Page tone="yellow">
      <Title size="hello">{part.title}</Title>
      <Lead>{part.lead}</Lead>
      <SubNav base="/gear" items={PARTS} current={part.id} />
      <El key={part.id} />
    </Page>
  );
}
