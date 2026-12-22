// WebAudio synthesis — no audio files, no network. Five feedback sounds:
// first touch, first wrong digit, unlock, pickup, victory. A low ambient drone.
//
// Design notes — sound as feedback, not decoration:
//   * The audio context is created lazily on the first real gesture, because a
//     browser will not start one before the player clicks or presses a key. That
//     first touch also resumes a suspended context, so sound works after a tab
//     has been backgrounded and brought back.
//   * Every cue is a short synthesised tone with an exponential envelope; there
//     are no audio files to ship and nothing is fetched at run time, which keeps
//     the entry fully offline and inside its size caps.
//   * Each event has its own voice: a bright triangle for a keypress, a low
//     buzzing sawtooth for a wrong code, a rising three-note chord for a broken
//     seal, a quick chime for a picked-up relic and a five-step scale for escape.
//     The player can tell what happened without looking at the text.
//   * The drone is a low sine modulated by a slow oscillator, giving the eclipse
//     study a quiet unease; it is stopped on the title, fail and win screens so
//     silence marks the edges of a run.
//   * Muting flips the master gain instead of tearing down the graph, so unmuting
//     resumes at exactly the same point with no restart pop.
//   * Each tone schedules its own start and stop times, so overlapping cues never
//     leave a node running: the graph stays small even during a long session.

const NOTES = { click: 520, wrong: 132, unlock: 660, pickup: 880, win: 784 };

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let drone = null;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.25;
    master.connect(ctx.destination);
    return ctx;
  }

  function tone(freq, dur, type, gain, when) {
    if (!ensure() || muted) return;
    const t = (when ?? ctx.currentTime);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain || 0.3, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function startDrone() {
    if (!ensure() || muted || drone) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 55;
    g.gain.value = 0.05;
    const lfo = ctx.createOscillator();
    const lg = ctx.createGain();
    lfo.frequency.value = 0.13;
    lg.gain.value = 0.025;
    lfo.connect(lg); lg.connect(g.gain);
    osc.connect(g); g.connect(master);
    osc.start(); lfo.start();
    drone = { osc, lfo, g };
  }

  function stopDrone() {
    if (!drone) return;
    try { drone.osc.stop(); drone.lfo.stop(); } catch (_) {}
    drone = null;
  }

  return {
    unlock() { ensure(); if (ctx?.state === 'suspended') ctx.resume(); },
    click() { tone(NOTES.click, 0.09, 'triangle', 0.22); },
    wrong() {
      tone(NOTES.wrong, 0.22, 'sawtooth', 0.18);
      tone(NOTES.wrong * 1.01, 0.22, 'square', 0.05);
    },
    unlockSound() {
      tone(NOTES.unlock, 0.16, 'triangle', 0.3);
      tone(NOTES.unlock * 1.5, 0.24, 'sine', 0.22, ctx ? ctx.currentTime + 0.09 : 0);
      tone(NOTES.unlock * 2, 0.3, 'sine', 0.14, ctx ? ctx.currentTime + 0.18 : 0);
    },
    pickup() {
      tone(NOTES.pickup, 0.1, 'sine', 0.26);
      tone(NOTES.pickup * 1.26, 0.16, 'sine', 0.2, ctx ? ctx.currentTime + 0.07 : 0);
    },
    win() {
      [0, 1, 2, 3, 4].forEach((i) => tone(NOTES.win * Math.pow(2, i / 5), 0.5, 'triangle', 0.16, ctx ? ctx.currentTime + i * 0.11 : 0));
    },
    startDrone, stopDrone,
    toggle() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.25;
      return muted;
    },
    isMuted() { return muted; },
  };
}
