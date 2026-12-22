// Boot, input, DOM overlays and the frame loop for The Last Orrery.
// ?shot=title|room|lock|win stages a deterministic real frame for the screenshots.
//
// Design notes — how the pieces are wired:
//   * This file is the only one that touches the DOM. The puzzle module owns the
//     rules, the config module owns the data and the renderer owns the canvas;
//     keeping those boundaries means a rule change cannot break the lighting and
//     a drawing change cannot silently alter what a code opens.
//   * syncHud() is the single writer of the objective, ACT label, seal and relic
//     counters, clock and satchel. Every state change calls it, so the HUD cannot
//     show a stale count after a lock, a pickup or a chamber change.
//   * openClue() and buildClue() turn a rule-layer descriptor into a visible card
//     and a status line; they also fire the short audio cues, so feedback lands in
//     the same frame as the thing the player did.
//   * openLock() picks the digit count and the hint from the seal being tried:
//     keypad A takes four digits, while the moon dial and star bolt take three.
//     A lock that is not yet reachable explains why instead of accepting a guess.
//   * The help panel reveals its advanced hint only after thirty seconds of stall
//     or three wrong attempts; advancedAt is re-armed on start, so a restart gives
//     a fresh room rather than immediately handing away the answer.
//   * Crossing into chamber 2 schedules the bolt hint a moment later, giving the
//     player time to notice the new room before a card covers it.
//   * The frame loop skips tick() whenever a ?shot staging is active, freezing the
//     clock while still drawing every frame; that is what makes the four cover
//     images reproducible byte for byte from a fixed URL.
//   * Mouse hit testing converts client coordinates into the 1280x720 canvas space
//     and walks the current chamber's hotspots in order, which lets the keypad sit
//     visually on top of the vault door without stealing the door's clicks.

import { CLUES, REQUIRED_KEY, REQUIRED_DOOR, REQUIRED_LENS, REQUIRED_BOLT, hotspotsFor } from './config.js';
import { createAudio } from './audio.js';
import { createPuzzle, resetPuzzle, inspect, tryLock, tick, sealsBroken, relicCount } from './puzzle.js';
import { createRenderer } from './render.js';

const $ = (id) => document.getElementById(id);
const canvas = $('room');
const renderer = createRenderer(canvas);
const audio = createAudio();
const s = createPuzzle();

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

// ---- DOM refs ----
const titleScreen = $('titleScreen'), hud = $('hud'), inventory = $('inventory');
const clueCard = $('clueCard'), lockPanel = $('lockPanel'), help = $('help');
const failScreen = $('fail'), winScreen = $('win');
let hoverId = null;
let lockWhich = null;      // 'A' | 'B' | 'C'
let lockDigits = [];
let lastFrame = performance.now();
let advancedAt = 0;
let chamberBannerAt = -10;

function show(el, on) { el.classList.toggle('hidden', !on); }
function announce(text) { $('status').textContent = text; $('statusline').textContent = text; }

function syncHud() {
  $('sealCount').textContent = `SEALS ${sealsBroken(s)}/3`;
  $('relicCount').textContent = `RELICS ${relicCount(s)}/3`;
  const m = Math.floor(s.seconds / 60), sec = String(s.seconds % 60).padStart(2, '0');
  $('clock').textContent = `${m}:${sec}`;
  $('invCount').textContent = `${relicCount(s)}/3`;
  $('actLabel').textContent = s.act === 2 ? 'ACT II · THE MOON VAULT' : 'ACT I · THE ECLIPSE STUDY';
  document.querySelectorAll('.slot').forEach((el) => {
    const has = s.inventory.has(el.dataset.slot);
    el.classList.toggle('filled', has);
  });
}

function buildClue(key) {
  const c = CLUES[key];
  $('clueHead').textContent = c.head;
  $('clueBody').innerHTML = c.body;
  show(clueCard, true);
  audio.click();
}

function openClue(result) {
  if (!result) return;
  if (result.kind === 'clue') {
    buildClue(result.key);
    announce(result.key === 'chart' ? '04:17 — the sky, not the clock.'
      : result.key === 'vaultSky' ? '5 · 1 · 2 — read through the lens.'
      : result.key === 'vaultSkyPlain' ? 'The stars hide a number. A lens would help.'
      : 'A clue is revealed.');
  } else if (result.kind === 'pickup') {
    audio.pickup();
    syncHud();
    announce('Brass lens taken. The chart — and the vault sky — hold more now.');
    buildClue('orrery');
  } else if (result.kind === 'lockA') {
    openLock('A');
  } else if (result.kind === 'lockB') {
    openLock('B');
  } else if (result.kind === 'lockC') {
    openLock('C');
  } else if (result.kind === 'chamber2') {
    chamberBannerAt = s.elapsed;
    syncHud();
    announce('The door gives way. You enter the moon vault.');
    showClueLater('boltHint', 420);
  } else if (result.kind === 'needKey') {
    audio.wrong();
    announce(REQUIRED_DOOR);
  }
}

function showClueLater(key, ms) { setTimeout(() => buildClue(key), ms); }

function renderDials() {
  const wrap = $('dials');
  wrap.innerHTML = '';
  const n = lockWhich === 'A' ? 4 : 3;
  for (let i = 0; i < n; i++) {
    const d = document.createElement('div');
    d.className = 'dial' + (i === lockDigits.length ? ' active' : '');
    d.textContent = lockDigits[i] ?? '·';
    d.innerHTML += '<span class="caret">▲</span>';
    wrap.appendChild(d);
  }
  $('lockReadout').textContent = lockDigits.join(' ') || (lockWhich === 'A' ? '— — — —' : '— — —');
}

function openLock(which) {
  lockWhich = which;
  lockDigits = [];
  if (which === 'A') {
    $('lockHead').textContent = 'SEAL A — CIPHER BOX';
    $('lockHint').textContent = 'Four digits. The answer is written on the chart, never on this box.';
  } else if (which === 'B') {
    $('lockHead').textContent = 'SEAL B — MOON DIAL';
    $('lockHint').textContent = 'Three digits. The cipher plate, freed by seal A, gives the order.';
    if (!s.sealA) $('lockHint').textContent = REQUIRED_KEY;
  } else {
    $('lockHead').textContent = 'SEAL C — STAR BOLT';
    $('lockHint').textContent = 'Three digits. The painted vault sky, seen through the lens, gives them.';
    if (!s.sealB) $('lockHint').textContent = REQUIRED_BOLT;
    else if (!s.inventory.has('lens')) $('lockHint').textContent = REQUIRED_LENS;
  }
  renderDials();
  show(lockPanel, true);
  audio.click();
}

function enterDigit(d) {
  if (!lockWhich) return;
  const max = lockWhich === 'A' ? 4 : 3;
  if (lockDigits.length >= max) return;
  lockDigits.push(d);
  audio.click();
  renderDials();
}

function submitLock() {
  if (!lockWhich) return;
  const max = lockWhich === 'A' ? 4 : 3;
  if (lockDigits.length < max) { announce('Enter all digits.'); return; }
  const code = lockDigits.join('');
  const res = tryLock(s, lockWhich, code);
  if (res.event === 'needKey' || res.event === 'needBolt' || res.event === 'needLens') {
    announce(res.event === 'needLens' ? REQUIRED_LENS : res.event === 'needBolt' ? REQUIRED_BOLT : REQUIRED_KEY);
    audio.wrong();
    return;
  }
  if (!res.ok) {
    audio.wrong();
    lockDigits = [];
    renderDials();
    announce('Wrong. The mechanism grinds and resets.');
    return;
  }
  if (res.event === 'sealA') {
    audio.unlockSound();
    show(lockPanel, false);
    syncHud();
    announce('The cipher box opens — a copper key and a cipher plate. The vault door is yours.');
    showClueLater('plate', 350);
  } else if (res.event === 'sealB') {
    audio.unlockSound();
    show(lockPanel, false);
    syncHud();
    announce('The moon dial turns. Light finds the painted sky — look through the lens.');
    showClueLater('boltHint', 350);
  } else if (res.event === 'win') {
    show(lockPanel, false);
    win();
  }
}

function closeLock() { show(lockPanel, false); lockWhich = null; }

function startGame() {
  resetPuzzle(s);
  audio.unlock();
  audio.startDrone();
  show(titleScreen, false); show(failScreen, false); show(winScreen, false);
  show(hud, true); show(inventory, true);
  show(clueCard, false); show(lockPanel, false); show(help, false);
  lockWhich = null; advancedAt = s.elapsed; chamberBannerAt = -10;
  syncHud();
  announce('The room is still. Find what the light reveals.');
}

function toTitle() {
  s.phase = 'title';
  audio.stopDrone();
  show(titleScreen, true); show(hud, false); show(inventory, false);
  show(clueCard, false); show(lockPanel, false); show(help, false);
  show(failScreen, false); show(winScreen, false);
}

function fail() {
  audio.stopDrone();
  show(hud, false); show(inventory, false); show(clueCard, false); show(lockPanel, false);
  show(failScreen, true);
}

function win() {
  audio.win();
  audio.stopDrone();
  show(hud, false); show(inventory, false); show(clueCard, false);
  $('winStats').textContent = `3 seals · ${relicCount(s)} relics · ${Math.round(s.elapsed)}s · ${s.mistakes} false tries`;
  show(winScreen, true);
}

function toggleHelp() {
  if (!help.classList.contains('hidden')) { show(help, false); return; }
  show(help, true);
  const clues = [];
  if (s.found.has('chart')) clues.push('chart: 04:17');
  if (s.found.has('clock')) clues.push('clock: 09:00 (decoy)');
  if (s.inventory.has('lens')) clues.push('brass lens');
  if (s.inventory.has('plate')) clues.push('plate: 7·2·9');
  if (s.found.has('vaultSky')) clues.push('sky: 5·1·2');
  $('helpClues').textContent = clues.length ? clues.join(' · ') : 'None yet. Look at the chart, the clock and the orrery.';
  show($('advancedHint'), s.elapsed - advancedAt > 30 || s.mistakes >= 3);
  audio.click();
}

// ---- pointer ----
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * 1280, y: (e.clientY - r.top) / r.height * 720 };
}
function hitTest(p) {
  for (const hs of hotspotsFor(s)) if (p.x >= hs.x && p.x <= hs.x + hs.w && p.y >= hs.y && p.y <= hs.y + hs.h) return hs.id;
  return null;
}
canvas.addEventListener('mousemove', (e) => {
  if (s.phase !== 'play') return;
  hoverId = hitTest(canvasPos(e));
  canvas.style.cursor = hoverId ? 'pointer' : 'default';
});
canvas.addEventListener('mouseleave', () => { hoverId = null; });
canvas.addEventListener('click', (e) => {
  if (s.phase !== 'play') return;
  const id = hitTest(canvasPos(e));
  if (!id) return;
  audio.unlock(); audio.click();
  openClue(inspect(s, id));
});

// ---- keyboard ----
window.addEventListener('keydown', (e) => {
  const k = e.key;
  if (/^[0-9]$/.test(k)) { if (lockWhich) { e.preventDefault(); enterDigit(k); } return; }
  if (k === 'Enter') {
    if (s.phase === 'title') { e.preventDefault(); startGame(); }
    else if (lockWhich) { e.preventDefault(); submitLock(); }
    return;
  }
  if (k === 'Backspace') { if (lockWhich) { e.preventDefault(); lockDigits.pop(); renderDials(); } return; }
  if (k === 'Escape') {
    e.preventDefault();
    if (lockWhich) closeLock();
    else if (!help.classList.contains('hidden')) show(help, false);
    else if (s.phase === 'play' || s.phase === 'fail' || s.phase === 'win') toTitle();
    return;
  }
  if (k === 'r' || k === 'R') { e.preventDefault(); startGame(); return; }
  if (k === 'm' || k === 'M') {
    e.preventDefault(); const muted = audio.toggle();
    $('muteTitle').textContent = (muted ? 'SOUND OFF' : 'SOUND ON') + '  M';
    announce(muted ? 'Sound off.' : 'Sound on.');
    return;
  }
  if (k === 'h' || k === 'H') { e.preventDefault(); toggleHelp(); return; }
});

// ---- buttons ----
$('beginBtn').onclick = startGame;
$('howBtn').onclick = toggleHelp;
$('muteTitle').onclick = () => { const m = audio.toggle(); $('muteTitle').textContent = (m ? 'SOUND OFF' : 'SOUND ON') + '  M'; };
$('clueClose').onclick = () => show(clueCard, false);
$('lockEnter').onclick = submitLock;
$('lockCancel').onclick = closeLock;
$('helpClose').onclick = () => show(help, false);
$('retryBtn').onclick = startGame;
$('playAgain').onclick = startGame;
$('failTitle').onclick = toTitle;
$('winTitle').onclick = toTitle;
document.querySelectorAll('.slot').forEach((el) => {
  el.addEventListener('click', () => {
    if (!s.inventory.has(el.dataset.slot)) return;
    if (el.dataset.slot === 'plate') buildClue('plate');
    else if (el.dataset.slot === 'lens') buildClue(s.act === 2 ? 'vaultSky' : 'chartLens');
    else announce('A copper key. It opened the vault door.');
  });
});

// ---- frame loop ----
function frame(now) {
  const dt = Math.min(0.08, (now - lastFrame) / 1000);
  lastFrame = now;
  if (!shot && s.phase === 'play') {
    if (tick(s, dt)) fail();
    syncHud();
  }
  renderer.draw(s, hoverId, now / 1000);
  requestAnimationFrame(frame);
}

// ---- ?shot staging: set real state, then render one deterministic frame ----
function stageShot() {
  show(titleScreen, false); show(failScreen, false); show(winScreen, false);
  show(hud, true); show(inventory, true);
  if (shot === 'title') {
    show(hud, false); show(inventory, false);
    show(titleScreen, true);
    hoverId = null;
    return;
  }
  if (shot === 'room') {
    resetPuzzle(s);
    s.inventory.add('lens'); s.found.add('chart');
    hoverId = 'orrery';
    syncHud();
    announce('The brass lens reveals fine script on the star chart.');
    return;
  }
  if (shot === 'lock') {
    resetPuzzle(s);
    s.act = 2; s.sealA = true; s.sealB = true;
    s.inventory.add('lens'); s.inventory.add('key'); s.inventory.add('plate');
    s.found.add('vaultSky');
    hoverId = 'starBolt';
    syncHud();
    show(clueCard, true);
    clueCard.style.top = '23%';
    $('clueHead').textContent = CLUES.vaultSky.head;
    $('clueBody').innerHTML = CLUES.vaultSky.body;
    openLock('C');
    lockPanel.style.top = '74%';
    lockDigits = ['5', '1']; renderDials();
    announce('The star bolt wants three digits. The vault sky, through the lens, holds them.');
    return;
  }
  if (shot === 'win') {
    resetPuzzle(s);
    s.act = 2;
    s.inventory.add('lens'); s.inventory.add('key'); s.inventory.add('plate');
    s.sealA = true; s.sealB = true; s.sealC = true; s.phase = 'win'; s.elapsed = 128; s.mistakes = 1;
    show(hud, false); show(inventory, false);
    $('winStats').textContent = `3 seals · 3 relics · 128s · 1 false try`;
    show(winScreen, true);
    hoverId = null;
    return;
  }
}

if (shot) stageShot();
requestAnimationFrame(frame);
