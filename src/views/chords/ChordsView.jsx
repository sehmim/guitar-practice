import { useParams, Navigate } from 'react-router-dom';
import { Hash, HelpCircle, Music, Shapes, Repeat, Layers, Disc3 } from 'lucide-react';
import { Page, Title, Mk, Lead } from '../../components/ui';
import SubNav from '../../components/SubNav';
import PlayDrill from './PlayDrill';
import QuizDrill from './QuizDrill';
import SongsView from './SongsView';
import ShapesView from './ShapesView';
import SwitchDrill from './SwitchDrill';
import CagedView from './CagedView';
import JamView from './JamView';

const PARTS = [
  { id: 'play', label: 'Play by number', icon: Hash, title: <>Play by <Mk>number</Mk></>, lead: 'See a number. Play its chord. The app listens.', el: PlayDrill },
  { id: 'quiz', label: 'Number quiz', icon: HelpCircle, title: <>Number <Mk>quiz</Mk></>, lead: 'No guitar needed. Which chord is number 5?', el: QuizDrill },
  { id: 'songs', label: 'Song chords', icon: Music, title: <>Song <Mk>chords</Mk></>, lead: 'Famous chord patterns, in any key.', el: SongsView },
  { id: 'shapes', label: 'Shapes', icon: Shapes, title: <>Chord <Mk>shapes</Mk></>, lead: 'Every way to play a chord.', el: ShapesView },
  { id: 'switch', label: 'Quick changes', icon: Repeat, title: <>Quick <Mk>changes</Mk></>, lead: 'Switch between two chords. How many in one minute?', el: SwitchDrill },
  { id: 'caged', label: 'CAGED', icon: Layers, title: <>One chord, <Mk>five</Mk> places</>, lead: 'The CAGED shapes let you play any chord all over the neck.', el: CagedView },
  { id: 'jam', label: 'Play along', icon: Disc3, title: <>Play with the <Mk>band</Mk></>, lead: 'Drums and bass play. You play the chords. Try them in new places on the neck!', el: JamView },
];

export default function ChordsView() {
  const { tab } = useParams();
  const part = PARTS.find(p => p.id === tab);
  if (!part) return <Navigate to="/chords/play" replace />;
  const El = part.el;
  return (
    <Page tone="lilac">
      <Title size="hello">{part.title}</Title>
      <Lead>{part.lead}</Lead>
      <SubNav base="/chords" items={PARTS} current={part.id} />
      <El key={part.id} />
    </Page>
  );
}
