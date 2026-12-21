// The Last Orrery — puzzle data, hotspot geometry and palette.
// One job: name every number, clue and clickable thing in one place.

export const W = 1280;
export const H = 720;

export const COLORS = {
  wall: '#1b2028', wallDark: '#0e1117', floor: '#161a21',
  gold: '#d8b26a', goldDim: '#7a6238', teal: '#6fc7b6',
  rust: '#b9603f', ink: '#efe6d2', paper: '#d9c9a2',
  glass: '#2a3b4a', void: '#05070a',
};

// The answer to seal A is written on the star chart, never on the seal.
// Seal A's reward is the cipher plate, which carries seal B's answer.
export const PUZZLE = {
  sealA: '0417',        // keypad — from the star chart
  sealB: '729',         // dial — from the cipher plate, unlocked by seal A
  decoy: '0900',        // the stopped clock, a deliberate false hour
};

// Five clickable hotspots, all visible in the first room frame.
// x/y/w/h are in the 1280x720 canvas coordinate space.
export const HOTSPOTS = [
  { id: 'chart',  label: 'STAR CHART',    x: 150, y: 118, w: 250, h: 190, kind: 'clue' },
  { id: 'clock',  label: 'STOPPED CLOCK', x: 934, y: 120, w: 160, h: 200, kind: 'clue' },
  { id: 'orrery', label: 'ORRERY',        x: 500, y: 250, w: 280, h: 250, kind: 'prop' },
  { id: 'keypad', label: 'CIPHER BOX',    x: 492, y: 512, w: 112, h: 150, kind: 'lockA' },
  { id: 'dial',   label: 'MOON DIAL',     x: 92,  y: 452, w: 150, h: 150, kind: 'lockB' },
];

export const CLUES = {
  chart: {
    head: 'STAR CHART',
    body: 'At aphelion the sun hangs at <span class="big">04:17</span>'
      + '<span class="note">…the clock lies. Trust the sky.</span>',
  },
  chartLens: {
    head: 'STAR CHART · THROUGH THE LENS',
    body: 'Fine script beneath the ink: <span class="big">7 · 2 · 9</span>'
      + '<span class="note">the moon counts three dark nights</span>',
  },
  clock: {
    head: 'STOPPED CLOCK',
    body: 'Frozen forever at <span class="big">09:00</span>'
      + '<span class="note">it stopped the moment the eclipse began — a decoy hour.</span>',
  },
  orrery: {
    head: 'THE ORRERY',
    body: 'A brass lens sits in the empty orbit. <span class="note">You take it.</span>',
  },
  plate: {
    head: 'CIPHER PLATE',
    body: 'The plate freed by the first seal reads: <span class="big">7 · 2 · 9</span>'
      + '<span class="note">turn the moon dial to these three.</span>',
  },
};

export const REQUIRED_KEY = 'A copper key is needed to turn the dial. Break the first seal.';
export const START_SECONDS = 180;
export const BEST_KEY = 'last-orrery.best';
