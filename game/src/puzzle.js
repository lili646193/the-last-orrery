// Puzzle state machine — pure rules across two chambers.
// The clue chain is enforced here: the star chart answers seal A; breaking A
// frees the copper key and cipher plate, whose 7·2·9 answers seal B; breaking B
// lets the lens reveal the vault sky's 5·1·2 for seal C. Each answer lives in a
// room, never on its own lock.

import { PUZZLE, START_SECONDS } from './config.js';

export function createPuzzle() {
  return {
    phase: 'title',          // title | play | fail | win
    act: 1,                  // 1 = eclipse study, 2 = moon vault
    found: new Set(),        // inspected clue ids
    inventory: new Set(),    // lens | key | plate
    sealA: false,
    sealB: false,
    sealC: false,
    seconds: START_SECONDS,
    elapsed: 0,
    mistakes: 0,
    codeA: '',
    codeB: '',
    codeC: '',
    lastEvent: null,
  };
}

export function resetPuzzle(s) {
  s.phase = 'play';
  s.act = 1;
  s.found.clear();
  s.inventory.clear();
  s.sealA = false;
  s.sealB = false;
  s.sealC = false;
  s.seconds = START_SECONDS;
  s.elapsed = 0;
  s.mistakes = 0;
  s.codeA = '';
  s.codeB = '';
  s.codeC = '';
  s.lastEvent = null;
}

/** Inspect a hotspot in the current chamber. Returns a result descriptor or null. */
export function inspect(s, id) {
  if (s.act === 1) {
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
    if (id === 'door') {
      if (s.sealA) {
        s.act = 2;
        s.found.add('door');
        s.lastEvent = 'enterVault';
        return { kind: 'chamber2' };
      }
      return { kind: 'needKey' };
    }
    return null;
  }

  if (s.act === 2) {
    if (id === 'vaultSky') {
      s.found.add('vaultSky');
      return { kind: 'clue', key: s.inventory.has('lens') ? 'vaultSky' : 'vaultSkyPlain' };
    }
    if (id === 'moonDial') return { kind: 'lockB' };
    if (id === 'starBolt') return { kind: 'lockC' };
    return null;
  }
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
    if (!s.sealA) return { ok: false, event: 'needKey' };
    if (code === PUZZLE.sealB) {
      s.sealB = true;
      s.found.add('boltHint');
      s.lastEvent = 'sealB';
      return { ok: true, event: 'sealB' };
    }
    s.mistakes++;
    s.lastEvent = 'wrong';
    return { ok: false, event: 'wrong' };
  }
  if (which === 'C') {
    if (!s.sealB) return { ok: false, event: 'needBolt' };
    if (!s.inventory.has('lens')) return { ok: false, event: 'needLens' };
    if (code === PUZZLE.sealC) {
      s.sealC = true;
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

export function sealsBroken(s) { return (s.sealA ? 1 : 0) + (s.sealB ? 1 : 0) + (s.sealC ? 1 : 0); }
export function relicCount(s) { return s.inventory.size; }

export function tick(s, dt) {
  if (s.phase !== 'play') return false;
  s.elapsed += dt;
  s.seconds = Math.max(0, START_SECONDS - Math.floor(s.elapsed));
  if (s.seconds <= 0) { s.phase = 'fail'; s.lastEvent = 'fail'; return true; }
  return false;
}
