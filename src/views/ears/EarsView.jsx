import { useParams, Navigate } from 'react-router-dom';
import { Home, MoveVertical, Palette, Route, Repeat } from 'lucide-react';
import { Page, Title, Mk, Lead } from '../../components/ui';
import SubNav from '../../components/SubNav';
import HomeNote from './HomeNote';
import Jumps from './Jumps';
import Colors from './Colors';
import ChordPath from './ChordPath';
import CopyMe from './CopyMe';

const PARTS = [
  { id: 'home', label: 'Hear the numbers', icon: Home, title: <>Hear the <Mk>numbers</Mk></>, lead: 'First you hear “home”. Then one note. Which number is it?', el: HomeNote },
  { id: 'jumps', label: 'Note jumps', icon: MoveVertical, title: <>Note <Mk>jumps</Mk></>, lead: 'Two notes. How far apart are they?', el: Jumps },
  { id: 'colors', label: 'Chord colors', icon: Palette, title: <>Chord <Mk>colors</Mk></>, lead: 'Happy, sad, bluesy or spooky? Name the chord by its feeling.', el: Colors },
  { id: 'path', label: 'Chord path', icon: Route, title: <>Chord <Mk>path</Mk></>, lead: 'Hear a few chords. Write down their numbers.', el: ChordPath },
  { id: 'copy', label: 'Copy me', icon: Repeat, title: <>Copy <Mk>me</Mk></>, lead: 'The app plays a little tune. You play it back.', el: CopyMe },
];

export default function EarsView() {
  const { tab } = useParams();
  const part = PARTS.find(p => p.id === tab);
  if (!part) return <Navigate to="/ears/home" replace />;
  const El = part.el;
  return (
    <Page tone="pink">
      <Title size="hello">{part.title}</Title>
      <Lead>{part.lead}</Lead>
      <SubNav base="/ears" items={PARTS} current={part.id} />
      <El />
    </Page>
  );
}
