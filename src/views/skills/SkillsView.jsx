import { useParams, Navigate } from 'react-router-dom';
import { Footprints, Waves, Activity, MoveUp } from 'lucide-react';
import { Page, Title, Mk, Lead } from '../../components/ui';
import SubNav from '../../components/SubNav';
import ScalesView from './ScalesView';
import LegatoView from './LegatoView';
import PickingView from './PickingView';
import BendsView from './BendsView';

const PARTS = [
  { id: 'scales', label: 'Scales', icon: Footprints, title: <>Play your <Mk>scales</Mk></>, lead: 'Scales are note ladders. Learn the shapes, then play them up and down.', el: ScalesView },
  { id: 'legato', label: 'Legato', icon: Waves, title: <>Smooth <Mk>legato</Mk></>, lead: 'Hammer-ons, pull-offs and slides. Many notes, few picks.', el: LegatoView },
  { id: 'picking', label: 'Picking', icon: Activity, title: <>Clean <Mk>picking</Mk></>, lead: 'Train your picking hand and your fingers to work as a team.', el: PickingView },
  { id: 'bends', label: 'Bends', icon: MoveUp, title: <>Bends and <Mk>vibrato</Mk></>, lead: 'Push the string to make a note sing.', el: BendsView },
];

export default function SkillsView() {
  const { tab } = useParams();
  const part = PARTS.find(p => p.id === tab);
  if (!part) return <Navigate to="/skills/scales" replace />;
  const El = part.el;
  return (
    <Page tone="coral">
      <Title size="hello">{part.title}</Title>
      <Lead>{part.lead}</Lead>
      <SubNav base="/skills" items={PARTS} current={part.id} />
      <El key={part.id} />
    </Page>
  );
}
