import { useParams, Navigate } from 'react-router-dom';
import { Eye, Mic, Hand, Hash, Triangle } from 'lucide-react';
import { Page, Title, Mk, Lead } from '../../components/ui';
import SubNav from '../../components/SubNav';
import Explorer from './Explorer';
import NoteFinder from './NoteFinder';
import FretQuiz from './FretQuiz';
import DegreeFinder from './DegreeFinder';
import Triads from './Triads';

const PARTS = [
  { id: 'look', label: 'Look around', icon: Eye, title: <>See the <Mk>neck</Mk></>, lead: 'Show any scale or chord on the guitar neck.', el: Explorer },
  { id: 'find', label: 'Find notes', icon: Mic, title: <>Find the <Mk>notes</Mk></>, lead: 'The app names a note. You play it. It listens.', el: NoteFinder },
  { id: 'tap', label: 'Tap quiz', icon: Hand, title: <>Tap <Mk>quiz</Mk></>, lead: 'Learn the notes with no guitar. Just tap.', el: FretQuiz },
  { id: 'numbers', label: 'Find numbers', icon: Hash, title: <>Find the <Mk>numbers</Mk></>, lead: 'In a key, every note has a number. Find the 3, the 5…', el: DegreeFinder },
  { id: 'triads', label: 'Little chords', icon: Triangle, title: <>Little <Mk>chords</Mk></>, lead: 'Three-note chords, all over the neck.', el: Triads },
];

export default function NeckView() {
  const { tab } = useParams();
  const part = PARTS.find(p => p.id === tab);
  if (!part) return <Navigate to="/neck/look" replace />;
  const El = part.el;
  return (
    <Page tone="sky">
      <Title size="hello">{part.title}</Title>
      <Lead>{part.lead}</Lead>
      <SubNav base="/neck" items={PARTS} current={part.id} />
      <El />
    </Page>
  );
}
