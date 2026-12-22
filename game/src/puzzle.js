// Puzzle state machine. Pure rules: what the player has found, which seals are
// broken, and whether a typed answer opens a lock. The clue chain is enforced here:
// seal A reads its answer from the star chart; breaking A yields the key and plate,
// and only the plate's clue lets you work out seal B.

import { PUZZLE, START_SECONDS } from './config.js';

export function createPuzzle() {
  const s = {
    phase: 'title',          // title | play | fail | win
    found: new Set(),        // inspected clue ids
    inventory: new Set(),    // lens | key | plate
    sealA: false,
    sealB: false,
    seconds: START_SECONDS,
    elapsed: 0,
    mistakes: 0,
    codeA: '',
    codeB: '',
    lastEvent: null,
  };
  return s;
}

export function resetPuzzle(s) {
  s.phase = 'play';
  s.found.clear();
  s.inventory.clear();
  s.sealA = false;
  s.sealB = false;
  s.seconds = START_SECONDS;
  s.elapsed = 0;
  s.mistakes = 0;
  s.codeA = '';
  s.codeB = '';
  s.lastEvent = null;
}

/** Inspect a hotspot. Returns {kind, text} describing what to show, or null. */
export function inspect(s, id) {
  if (id === 'chart') {
    s.found.add('chart');
    return { kind: 'clue', key: s.inventory.has('lens') ? 'chartLens' : 'chart' };
  }
  if (id === 'clock') {
    s.found.add('clock');
    return { kind: 'clue', key: 'clock' };
  }
  if (id === 'orrery') {
    if (!s.inventory.has('lens')) {
      s.inventory.add('lens');
      s.found.add('orrery');
      return { kind: 'pickup', item: 'lens' };
    }
    s.found.add('orrery');
    return { kind: 'clue', key: 'orrery' };
  }
  if (id === 'keypad') return { kind: 'lockA' };
  if (id === 'dial') return { kind: 'lockB' };
  return null;
}

/** Try a typed answer on a lock. Mutates state; returns a result descriptor. */
export function tryLock(s, which, code) {
  if (which === 'A') {
    if (code === PUZZLE.sealA) {
      s.sealA = true;
      s.inventory.add('key');
      s.inventory.add('plate');
      s.found.add('plate');
      s.lastEvent = 'sealA';
      return { ok: true, event: 'sealA' };
    }
    s.mistakes++;
    s.lastEvent = 'wrong';
    return { ok: false, event: 'wrong' };
  }
  if (which === 'B') {
    if (!s.inventory.has('key')) return { ok: false, event: 'needKey' };
    if (code === PUZZLE.sealB) {
      s.sealB = true;
      s.phase = 'win';
      s.lastEvent = 'win';
      return { ok: true, event: 'win' };
    }
    s.mistakes++;
    s.lastEvent = 'wrong';
    return { ok: false, event: 'wrong' };
  }
  return { ok: false, event: 'wrong' };
}

export function sealsBroken(s) { return (s.sealA ? 1 : 0) + (s.sealB ? 1 : 0); }
export function relicCount(s) { return s.inventory.size; }

export function tick(s, dt) {
  if (s.phase !== 'play') return false;
  s.elapsed += dt;
  s.seconds = Math.max(0, START_SECONDS - Math.floor(s.elapsed));
  if (s.seconds <= 0) { s.phase = 'fail'; s.lastEvent = 'fail'; return true; }
  return false;
}
