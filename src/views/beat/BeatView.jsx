import { useParams, Navigate } from 'react-router-dom';
import { Drum, Target, Disc } from 'lucide-react';
import { Page, Title, Mk, Lead } from '../../components/ui';
import SubNav from '../../components/SubNav';
import ClickView from './ClickView';
import TimingView from './TimingView';
import RecordView from './RecordView';

const PARTS = [
  { id: 'click', label: 'Click', icon: Drum, title: <>Keep the <Mk>beat</Mk></>, lead: 'A click that keeps time. It can speed up, or go quiet to test you.', el: ClickView },
  { id: 'timing', label: 'On time?', icon: Target, title: <>Are you <Mk>on time?</Mk></>, lead: 'Play with the click. See if you are early, late, or right on.', el: TimingView },
  { id: 'record', label: 'Record me', icon: Disc, title: <>Record <Mk>yourself</Mk></>, lead: 'Play, then listen back. Your ears notice more when you are not playing.', el: RecordView },
];

export default function BeatView() {
  const { tab } = useParams();
  const part = PARTS.find(p => p.id === tab);
  if (!part) return <Navigate to="/beat/click" replace />;
  const El = part.el;
  return (
    <Page tone="orange">
      <Title size="hello">{part.title}</Title>
      <Lead>{part.lead}</Lead>
      <SubNav base="/beat" items={PARTS} current={part.id} />
      <El />
    </Page>
  );
}
