// The Last Orrery — puzzle data for two chambers, hotspot geometry and palette.
// One job: name every number, clue, chamber and clickable thing in one place.
// The answer to every seal is written somewhere in a room, never on the seal itself.
//
// Design notes — why the data is shaped this way:
//   * Each chamber is one full 1280x720 frame. The renderer is handed the active
//     chamber id and draws exactly one room, so a screenshot always shows a whole
//     room rather than a crop or a split screen of two places at once.
//   * The three seals form a directed chain. A lock never displays its own code;
//     the code lives on a clue object in a room, so solving is an act of reading
//     the room instead of trying every combination at the lock.
//   * Seal A (cipher box) reads 04:17 from the star chart. Breaking it frees the
//     copper key and cipher plate. The plate carries 7-2-9 for seal B (moon dial).
//     Breaking B lights the painted vault sky, which the brass lens decodes as
//     5-1-2 for seal C (star bolt). Every step hands the player the next step's key.
//   * The stopped clock at 09:00 is a deliberate decoy: it is the false answer a
//     player reaches by guessing, and the help text names it as a decoy on purpose.
//   * Hotspot rectangles are declared here rather than inside the renderer, so the
//     click test and the painted affordance outlines cannot drift apart.
//   * CHAMBER1_HOTSPOTS intentionally lists the door after the keypad: hit testing
//     walks the list in order, so a click on the keypad opens the lock while a click
//     elsewhere on the same door advances to the second chamber.
//   * Relics are a set of three ids — lens, key and plate — shown in the satchel;
//     the count in the HUD is the size of that set, never a separate counter that
//     could disagree with what the player is actually carrying.

export const W = 1280;
export const H = 720;

export const COLORS = {
  wall: '#1b2028', wallDark: '#0e1117', floor: '#161a21',
  gold: '#d8b26a', goldDim: '#7a6238', teal: '#6fc7b6',
  rust: '#b9603f', ink: '#efe6d2', paper: '#d9c9a2',
  glass: '#2a3b4a', void: '#05070a',
  vault: '#111a24', vaultDark: '#080d14', steel: '#28323d',
};

// The clue chain, in the order a player can work it out:
//   star chart -> SEAL A (0417) -> copper key + cipher plate (729)
//   -> moon dial SEAL B (729) -> read the vault sky through the lens -> SEAL C (512)
export const PUZZLE = {
  sealA: '0417',        // keypad in chamber 1, answer on the star chart
  sealB: '729',         // dial in chamber 2, answer on the cipher plate
  sealC: '512',         // star bolt in chamber 2, answer in the vault sky through the lens
  decoy: '0900',        // the stopped clock, a deliberate false hour
};

// Chamber 1 — the eclipse study. Everything visible in one 1280x720 frame.
// 'door' sits behind the keypad in draw order, so the keypad wins a click there.
export const CHAMBER1_HOTSPOTS = [
  { id: 'chart',  label: 'STAR CHART',    x: 150, y: 118, w: 250, h: 190, kind: 'clue' },
  { id: 'clock',  label: 'STOPPED CLOCK', x: 934, y: 120, w: 160, h: 200, kind: 'clue' },
  { id: 'orrery', label: 'ORRERY',        x: 500, y: 250, w: 280, h: 250, kind: 'prop' },
  { id: 'keypad', label: 'CIPHER BOX',    x: 492, y: 512, w: 112, h: 150, kind: 'lockA' },
  { id: 'door',   label: 'VAULT DOOR',    x: 452, y: 470, w: 356, h: 250, kind: 'door' },
];

// Chamber 2 — the moon vault. Three hotspots, all visible in one frame.
export const CHAMBER2_HOTSPOTS = [
  { id: 'vaultSky', label: 'VAULT SKY', x: 486, y: 96,  w: 308, h: 168, kind: 'clue' },
  { id: 'moonDial', label: 'MOON DIAL', x: 196, y: 372, w: 188, h: 188, kind: 'lockB' },
  { id: 'starBolt', label: 'STAR BOLT', x: 896, y: 372, w: 188, h: 188, kind: 'lockC' },
];

export function hotspotsFor(s) { return s.act === 2 ? CHAMBER2_HOTSPOTS : CHAMBER1_HOTSPOTS; }

export const CLUES = {
  chart: {
    head: 'STAR CHART',
    body: 'At aphelion the sun hangs at <span class="big">04:17</span>'
      + '<span class="note">…the clock lies. Trust the sky.</span>',
  },
  chartLens: {
    head: 'STAR CHART · THROUGH THE LENS',
    body: 'Fine script beneath the ink: <span class="big">7 · 2 · 9</span>'
      + '<span class="note">three moons the cipher plate remembers.</span>',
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
  vaultSky: {
    head: 'THE VAULT SKY',
    body: 'A painted constellation, almost invisible — until the brass lens finds it: '
      + '<span class="big">5 · 1 · 2</span>'
      + '<span class="note">the star bolt takes these, in this order.</span>',
  },
  vaultSkyPlain: {
    head: 'THE VAULT SKY',
    body: 'A faded patch of stars. <span class="note">Some numbers hide from the naked eye — a lens would help.</span>',
  },
  boltHint: {
    head: 'THE MOON DIAL OPENS',
    body: 'A narrow beam strikes the painted sky. <span class="note">Look through the brass lens, then set the star bolt.</span>',
  },
};

export const REQUIRED_KEY = 'A copper key is needed before the vault door will yield. Break the first seal.';
export const REQUIRED_DOOR = 'The vault door is sealed. Break the cipher box to free the copper key.';
export const REQUIRED_LENS = 'The star numbers are invisible without the brass lens. The orrery in the first chamber holds it.';
export const REQUIRED_BOLT = 'The star bolt is locked fast. Break the moon dial first.';
export const START_SECONDS = 240;
export const BEST_KEY = 'last-orrery.best';
