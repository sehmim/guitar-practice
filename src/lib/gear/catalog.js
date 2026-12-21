// Pedals, amp knobs and tone recipes, written for young players.
// Every knob runs 0–10; 5 is the middle ("noon").

export const FAMILIES = {
  helper:  { name: 'Helpers',          tone: 'grey',   kid: 'Handy tools.' },
  squeeze: { name: 'Squeeze and boost', tone: 'mint',  kid: 'Make you even, or louder.' },
  filter:  { name: 'Filters',           tone: 'orange', kid: 'Change which part of the sound is loud.' },
  dirt:    { name: 'Dirt',              tone: 'coral',  kid: 'Make it crunchy, from a little to a lot.' },
  wobble:  { name: 'Wobble',            tone: 'lilac',  kid: 'Make the sound move and swirl.' },
  space:   { name: 'Space',             tone: 'sky',    kid: 'Add echoes and rooms.' },
};

export const PEDALS = {
  tuner: {
    name: 'Tuner', family: 'helper', rank: 0, riff: 'slow',
    kid: 'Checks if your strings are in tune.',
    what: ['It listens to one string at a time.', 'It shows if the note is too low or too high.', 'When it is on, it mutes you. So you can tune quietly!'],
    listen: 'Turn it on: the sound stops. That is on purpose.',
    knobs: [],
  },
  compressor: {
    name: 'Compressor', family: 'squeeze', rank: 1, riff: 'arp',
    kid: 'Makes loud notes softer and soft notes louder.',
    what: ['It squeezes your sound so it stays even.', 'Notes ring longer.', 'Country and funk players love it.'],
    listen: 'Notes sound more even, and they last longer.',
    knobs: [{ id: 'squeeze', label: 'Squeeze', kid: 'How much it evens you out', value: 6 }, { id: 'level', label: 'Level', kid: 'How loud', value: 5 }],
  },
  wah: {
    name: 'Wah', family: 'filter', rank: 2, riff: 'lead',
    kid: 'Makes your guitar say “wah-wah”.',
    what: ['A real wah has a rocking foot pedal.', 'Foot back = dark. Foot forward = bright.', 'Here it can rock by itself, or you move the Foot knob.'],
    listen: 'Hear it talk: “wow, wah, wow”.',
    knobs: [{ id: 'speed', label: 'Auto speed', kid: '0 = you move it yourself', value: 4 }, { id: 'foot', label: 'Foot', kid: 'Back (dark) to forward (bright)', value: 5 }],
  },
  overdrive: {
    name: 'Overdrive', family: 'dirt', rank: 3, riff: 'chug',
    kid: 'A warm, gritty sound. Like an amp turned way up.',
    what: ['It pushes your sound until it gets a little crunchy.', 'Soft playing = cleaner. Hard playing = dirtier.', 'Great for blues and rock.'],
    listen: 'The notes get fuzzy edges and sound bigger.',
    knobs: [{ id: 'drive', label: 'Drive', kid: 'How much crunch', value: 5 }, { id: 'tone', label: 'Tone', kid: 'Dark to bright', value: 5 }, { id: 'level', label: 'Level', kid: 'How loud', value: 6 }],
  },
  distortion: {
    name: 'Distortion', family: 'dirt', rank: 4, riff: 'chug',
    kid: 'Big and crunchy. The rock and metal sound.',
    what: ['More crunch than overdrive.', 'Notes last a long time.', 'Play simple chords. Big chords get messy.'],
    listen: 'A thick, heavy wall of sound.',
    knobs: [{ id: 'gain', label: 'Gain', kid: 'How much crunch', value: 6 }, { id: 'tone', label: 'Tone', kid: 'Dark to bright', value: 5 }, { id: 'level', label: 'Level', kid: 'How loud', value: 6 }],
  },
  fuzz: {
    name: 'Fuzz', family: 'dirt', rank: 5, riff: 'lead',
    kid: 'Buzzy and wild. Like a bee in a speaker.',
    what: ['The oldest kind of dirt pedal.', 'It squashes the sound into a buzzy blanket.', 'Sounds great with single notes.'],
    listen: 'A thick, buzzy, square sound.',
    knobs: [{ id: 'fuzz', label: 'Fuzz', kid: 'How buzzy', value: 6 }, { id: 'level', label: 'Level', kid: 'How loud', value: 6 }],
  },
  boost: {
    name: 'Boost', family: 'squeeze', rank: 6, riff: 'lead',
    kid: 'Makes you louder for your solo.',
    what: ['It turns up your sound.', 'Step on it when it is your turn to shine.', 'Before an overdrive, it also adds more crunch.'],
    listen: 'Same sound, just louder.',
    knobs: [{ id: 'level', label: 'Level', kid: 'How much louder', value: 5 }],
  },
  eq: {
    name: 'EQ', family: 'filter', rank: 7, riff: 'strum',
    kid: 'Turns the low, middle and high parts up or down.',
    what: ['Like the bass and treble knobs on a speaker.', 'Low = boom. Middle = body. High = sparkle.', 'Use it to fix a sound you almost like.'],
    listen: 'Turn Low up: boomy. Turn High up: sparkly.',
    knobs: [{ id: 'low', label: 'Low', kid: 'Boom', value: 5 }, { id: 'mid', label: 'Middle', kid: 'Body', value: 5 }, { id: 'high', label: 'High', kid: 'Sparkle', value: 5 }],
  },
  chorus: {
    name: 'Chorus', family: 'wobble', rank: 8, riff: 'arp',
    kid: 'Sounds like two guitars playing together. Shimmery!',
    what: ['It makes a copy of your sound.', 'The copy wobbles a tiny bit out of tune.', 'Together they sound wide and shiny.'],
    listen: 'A shimmery, watery sound.',
    knobs: [{ id: 'speed', label: 'Speed', kid: 'How fast it wobbles', value: 4 }, { id: 'depth', label: 'Depth', kid: 'How much it wobbles', value: 5 }, { id: 'mix', label: 'Mix', kid: 'How much copy', value: 5 }],
  },
  phaser: {
    name: 'Phaser', family: 'wobble', rank: 9, riff: 'strum',
    kid: 'A swirly, swooshy sound.',
    what: ['It moves a “swoosh” up and down your sound.', 'Slow = gentle swirl. Fast = bubbly.', 'Funk and rock players use it.'],
    listen: 'A slow “whoosh, whoosh” that goes round and round.',
    knobs: [{ id: 'speed', label: 'Speed', kid: 'How fast it swirls', value: 3 }, { id: 'depth', label: 'Depth', kid: 'How big the swirl', value: 6 }],
  },
  flanger: {
    name: 'Flanger', family: 'wobble', rank: 10, riff: 'chug',
    kid: 'A big whoosh, like a jet plane flying over.',
    what: ['Like chorus, but stronger and metal-sounding.', 'Turn up Whoosh for the jet plane.', 'A little goes a long way.'],
    listen: 'A jet plane sound sweeping up and down.',
    knobs: [{ id: 'speed', label: 'Speed', kid: 'How fast it sweeps', value: 3 }, { id: 'depth', label: 'Depth', kid: 'How wide', value: 6 }, { id: 'whoosh', label: 'Whoosh', kid: 'How metal-sounding', value: 6 }],
  },
  tremolo: {
    name: 'Tremolo', family: 'wobble', rank: 11, riff: 'slow',
    kid: 'Makes the sound go loud-soft-loud-soft.',
    what: ['It turns your volume up and down, very fast.', 'Old surf and country songs use it.', 'Set Speed to the beat of the song.'],
    listen: 'A pulsing, “wa-wa-wa” sound.',
    knobs: [{ id: 'speed', label: 'Speed', kid: 'How fast', value: 5 }, { id: 'depth', label: 'Depth', kid: 'How strong', value: 7 }],
  },
  volume: {
    name: 'Volume', family: 'helper', rank: 12, riff: 'slow',
    kid: 'A foot pedal for loud and soft.',
    what: ['Rock it with your foot to fade in and out.', 'Start at zero, play, then rock up: a “swell” like a violin.', 'After dirt, it does not change the crunch.'],
    listen: 'Same sound, softer or louder.',
    knobs: [{ id: 'level', label: 'Level', kid: 'Foot back to foot forward', value: 8 }],
  },
  delay: {
    name: 'Delay', family: 'space', rank: 13, riff: 'lead',
    kid: 'An echo. You play once, you hear it again… and again.',
    what: ['It plays back what you played, a moment later.', 'Time = how long until the echo.', 'Repeats = how many echoes.'],
    listen: 'Like shouting in a canyon: hello… hello… hello.',
    knobs: [{ id: 'time', label: 'Time', kid: 'Short to long wait', value: 4 }, { id: 'repeats', label: 'Repeats', kid: 'How many echoes', value: 4 }, { id: 'mix', label: 'Mix', kid: 'How loud the echoes', value: 4 }],
  },
  reverb: {
    name: 'Reverb', family: 'space', rank: 14, riff: 'arp',
    kid: 'Makes it sound like a big room, a church or a cave.',
    what: ['Sound bounces off walls. Reverb fakes that.', 'Small = a bedroom. Big = a cave.', 'A little makes any sound nicer.'],
    listen: 'The notes float and fade away slowly.',
    knobs: [{ id: 'size', label: 'Size', kid: 'Small room to big cave', value: 5 }, { id: 'mix', label: 'Mix', kid: 'How much room', value: 4 }],
  },
};

export const PEDAL_ORDER = Object.keys(PEDALS).sort((a, b) => PEDALS[a].rank - PEDALS[b].rank);

export const defaultKnobs = id => Object.fromEntries(PEDALS[id].knobs.map(k => [k.id, k.value]));

/** The usual order, in kid words. */
export const ORDER_RULES = [
  { title: 'Tuner first', text: 'It hears your plain guitar best.' },
  { title: 'Squeeze and wah next', text: 'Compressor and wah like a clean sound to work on.' },
  { title: 'Then the dirt', text: 'Overdrive, distortion and fuzz. Boost can go before them (more crunch) or after (just louder).' },
  { title: 'Then the wobble', text: 'Chorus, phaser, flanger and tremolo wobble the crunchy sound.' },
  { title: 'Echoes go last', text: 'Delay, then reverb. Echoes should stay clean, not crunchy.' },
  { title: 'Break the rules!', text: 'These are tips, not laws. If it sounds good, it is good.' },
];

/** Ready-made boards. */
export const BOARDS = [
  { id: 'blues', name: 'Blues board', pedals: ['tuner', 'compressor', 'overdrive', 'delay', 'reverb'], on: ['overdrive', 'reverb'], riff: 'lead' },
  { id: 'rock', name: 'Rock board', pedals: ['tuner', 'wah', 'distortion', 'chorus', 'delay', 'reverb'], on: ['distortion', 'delay'], riff: 'chug' },
  { id: 'dreamy', name: 'Dreamy board', pedals: ['compressor', 'chorus', 'delay', 'reverb'], on: ['chorus', 'delay', 'reverb'], riff: 'arp' },
  { id: 'funk', name: 'Funk board', pedals: ['tuner', 'compressor', 'wah', 'phaser'], on: ['compressor', 'wah'], riff: 'strum' },
  { id: 'messy', name: 'Wrong-way board', pedals: ['reverb', 'delay', 'distortion'], on: ['reverb', 'delay', 'distortion'], riff: 'lead', wrong: true },
];

// ---------- the amp ----------

export const AMP_KNOB_INFO = {
  gain:     { label: 'Gain',     kid: 'How dirty. Low = clean. High = crunchy.', tooMuch: 'Too much = fizzy and mushy.' },
  bass:     { label: 'Bass',     kid: 'The low, booming part.', tooMuch: 'Too much = muddy.' },
  mid:      { label: 'Middle',   kid: 'The body. Helps you be heard in a band.', tooMuch: 'Too much = honky, like a car horn.' },
  treble:   { label: 'Treble',   kid: 'The bright, sparkly part.', tooMuch: 'Too much = sharp and harsh.' },
  presence: { label: 'Presence', kid: 'Extra sparkle on top.', tooMuch: 'Too much = fizzy.' },
  reverb:   { label: 'Reverb',   kid: 'Room sound.', tooMuch: 'Too much = far away, like in a cave.' },
  volume:   { label: 'Volume',   kid: 'How loud. Start low!', tooMuch: 'Too much = sore ears.' },
};

export const RECIPES = [
  { id: 'clean', name: 'Clean and sparkly', kid: 'Bright and clear, like glass.', riff: 'strum', amp: { gain: 2, bass: 5, mid: 4.5, treble: 6.5, presence: 6, reverb: 4, volume: 5 }, pedals: {} },
  { id: 'crunch', name: 'Crunch', kid: 'Rock rhythm. A little gritty.', riff: 'chug', amp: { gain: 5.5, bass: 5, mid: 6, treble: 6, presence: 5, reverb: 2, volume: 5 }, pedals: {} },
  { id: 'blues', name: 'Blues', kid: 'Warm and singing.', riff: 'lead', amp: { gain: 4, bass: 5, mid: 7, treble: 5, presence: 4, reverb: 3, volume: 5 }, pedals: { overdrive: { drive: 4, tone: 4.5, level: 6 } } },
  { id: 'lead', name: 'Rock solo', kid: 'Loud, smooth, with an echo.', riff: 'lead', amp: { gain: 7, bass: 5, mid: 6.5, treble: 6, presence: 6, reverb: 2.5, volume: 5 }, pedals: { delay: { time: 4, repeats: 3, mix: 3 } } },
  { id: 'metal', name: 'Metal', kid: 'Heavy and tight. Low middle.', riff: 'chug', amp: { gain: 9, bass: 7, mid: 3, treble: 7, presence: 7, reverb: 1, volume: 4.5 }, pedals: {} },
  { id: 'funk', name: 'Funk', kid: 'Clean, bright and snappy.', riff: 'strum', amp: { gain: 1.5, bass: 4, mid: 6, treble: 7.5, presence: 7, reverb: 1, volume: 5 }, pedals: { compressor: { squeeze: 6, level: 5 }, wah: { speed: 5, foot: 5 } } },
  { id: 'jazz', name: 'Jazz', kid: 'Round, soft and warm.', riff: 'arp', amp: { gain: 1, bass: 6.5, mid: 5, treble: 3, presence: 2, reverb: 3, volume: 5 }, pedals: {} },
  { id: 'dreamy', name: 'Dreamy', kid: 'Floaty, with lots of space.', riff: 'arp', amp: { gain: 2, bass: 5, mid: 4, treble: 6, presence: 5, reverb: 7, volume: 5 }, pedals: { chorus: { speed: 3, depth: 6, mix: 5 }, delay: { time: 7, repeats: 6, mix: 5 } } },
];

/** One-tap fixes. Each nudges knobs and says what it did. */
export const FIXES = [
  { id: 'muddy', label: 'Sounds muddy', change: { bass: -2, gain: -1 }, say: 'I turned Bass down 2 and Gain down 1. Mud usually lives in the low end.' },
  { id: 'harsh', label: 'Too sharp or fizzy', change: { treble: -1.5, presence: -2, gain: -1 }, say: 'I turned Treble and Presence down. Fizz lives up high.' },
  { id: 'lost', label: 'Can’t hear myself in a band', change: { mid: 2, volume: 0.5 }, say: 'I turned Middle up 2. The middle is where guitars get heard.' },
  { id: 'thin', label: 'Sounds thin', change: { bass: 1.5, mid: 1 }, say: 'I added Bass and a little Middle for more body.' },
  { id: 'far', label: 'Sounds far away', change: { reverb: -2 }, say: 'I turned Reverb down 2. Less room = closer sound.' },
  { id: 'dull', label: 'Sounds dull', change: { treble: 1.5, presence: 1 }, say: 'I turned Treble and Presence up for more sparkle.' },
];

export const DIAL_STEPS = [
  { knobs: ['gain', 'bass', 'mid', 'treble', 'presence', 'reverb', 'volume'], title: 'Start in the middle', text: 'Put every knob at 12 o’clock. That is your starting point.', action: 'noon' },
  { knobs: ['gain'], title: 'Pick your dirt', text: 'Turn Gain first. Clean? A little crunchy? Heavy? Pick one.', action: 'gain' },
  { knobs: ['bass'], title: 'Fix the low end', text: 'Muddy or boomy? Turn Bass down. Thin? Turn it up a little.' },
  { knobs: ['treble', 'presence'], title: 'Fix the bright end', text: 'Sharp or fizzy? Turn Treble down. Dull? Turn it up.' },
  { knobs: ['mid'], title: 'Make it heard', text: 'Middle helps you cut through. Take it away for a scooped metal sound.' },
  { knobs: ['reverb', 'volume'], title: 'Add a room, then volume', text: 'A little Reverb. Then set Volume so it feels good, not loud.' },
];

export const GOLDEN_RULES = [
  'Move one knob at a time.',
  'Listen first, then move.',
  'Less gain often sounds bigger in a band.',
  'Your ears get tired. Rest them, then listen again.',
];

// ---------- order check ----------

const loose = (a, b) =>
  a.id === 'volume' || b.id === 'volume' || a.id === 'eq' || b.id === 'eq' ||
  (a.family === b.family && a.family !== 'space') ||
  ((a.id === 'boost' && b.family === 'dirt') || (b.id === 'boost' && a.family === 'dirt'));

function tipFor(a, b) {
  if (b.id === 'tuner') return `The tuner works best first, right after your guitar. Move it up to the top.`;
  if (a.id === 'reverb' && b.id === 'delay') return 'Reverb usually goes last, after Delay. Then the echoes sit in the room.';
  if (a.family === 'space' && b.family === 'dirt') return `${a.name} is before ${b.name}. The echoes get crunchy and messy. Put ${b.name} first.`;
  if (a.family === 'space') return `Echoes sound best at the very end. Try ${a.name} after ${b.name}.`;
  if (a.family === 'wobble' && b.family === 'dirt') return `${a.name} is before ${b.name}. The crunch squashes the wobble. Most players put ${b.name} first.`;
  if (a.family === 'dirt' && (b.id === 'compressor' || b.id === 'wah')) return `${b.name} likes a clean sound. Put it before ${a.name}.`;
  return `Most players put ${b.name} before ${a.name}. But try it! These are tips, not laws.`;
}

/** Is this board in the usual order? If not, a kid-sized tip about the first odd pair. */
export function orderTip(order) {
  let worst = null;
  for (let i = 0; i < order.length; i++) {
    for (let j = i + 1; j < order.length; j++) {
      const a = { id: order[i], ...PEDALS[order[i]] };
      const b = { id: order[j], ...PEDALS[order[j]] };
      // The pair furthest out of place matters most (echo before dirt beats reverb before delay).
      if (a.rank > b.rank && !loose(a, b) && (!worst || a.rank - b.rank > worst.gap)) worst = { a, b, gap: a.rank - b.rank };
    }
  }
  if (!worst) return { ok: true, text: 'Good order! This is how most players set it up.' };
  return { ok: false, a: worst.a.id, b: worst.b.id, text: tipFor(worst.a, worst.b) };
}

/** The usual order (a stable sort by rank). */
export const sortBoard = order => [...order].sort((x, y) => PEDALS[x].rank - PEDALS[y].rank);
