// Room renderer — one 1280x720 frame holds the whole study: eclipse window,
// star chart, stopped clock, brass orrery, cipher box and moon dial. Draws the
// first non-black frame before any input, and highlights hovered hotspots.

import { W, H, COLORS, HOTSPOTS } from './config.js';

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r); c.closePath();
}

export function createRenderer(canvas) {
  const c = canvas.getContext('2d');

  function wall() {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, COLORS.wall); g.addColorStop(1, COLORS.wallDark);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // panelled wood
    c.strokeStyle = 'rgba(216,178,106,.06)'; c.lineWidth = 2;
    for (let y = 30; y < 470; y += 74) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    for (let x = 40; x < W; x += 118) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 470); c.stroke(); }
    // floor
    c.fillStyle = COLORS.floor; c.fillRect(0, 470, W, H - 470);
    c.strokeStyle = 'rgba(216,178,106,.08)';
    for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(0, 470 + i * 34); c.lineTo(W, 470 + i * 34); c.stroke(); }
  }

  function eclipse() {
    const cx = 640, cy = 205, r = 118;
    // window frame
    c.fillStyle = '#0a0f16'; c.beginPath(); c.arc(cx, cy, r + 22, 0, Math.PI * 2); c.fill();
    c.strokeStyle = COLORS.goldDim; c.lineWidth = 8; c.beginPath(); c.arc(cx, cy, r + 14, 0, Math.PI * 2); c.stroke();
    // sky
    const sky = c.createRadialGradient(cx, cy, 10, cx, cy, r);
    sky.addColorStop(0, '#3a4a5e'); sky.addColorStop(0.7, '#1a2735'); sky.addColorStop(1, '#0b1018');
    c.fillStyle = sky; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
    // corona
    const corona = c.createRadialGradient(cx, cy, 30, cx, cy, 74);
    corona.addColorStop(0, 'rgba(216,178,106,.9)'); corona.addColorStop(0.5, 'rgba(216,178,106,.25)'); corona.addColorStop(1, 'rgba(216,178,106,0)');
    c.fillStyle = corona; c.beginPath(); c.arc(cx, cy, 78, 0, Math.PI * 2); c.fill();
    // dark moon
    c.fillStyle = COLORS.void; c.beginPath(); c.arc(cx, cy, 52, 0, Math.PI * 2); c.fill();
    // mullions
    c.strokeStyle = 'rgba(10,14,20,.9)'; c.lineWidth = 7;
    c.beginPath(); c.moveTo(cx - r, cy); c.lineTo(cx + r, cy); c.stroke();
    c.beginPath(); c.moveTo(cx, cy - r); c.lineTo(cx, cy + r); c.stroke();
  }

  function starChart(s) {
    const x = 150, y = 118, w = 250, h = 190;
    c.fillStyle = '#0c1016'; rr(c, x, y, w, h, 4); c.fill();
    c.strokeStyle = COLORS.goldDim; c.lineWidth = 4; rr(c, x, y, w, h, 4); c.stroke();
    c.fillStyle = COLORS.paper; c.fillRect(x + 10, y + 10, w - 20, h - 20);
    // constellation
    c.strokeStyle = '#5a6a52'; c.lineWidth = 1.5;
    const pts = [[30,30],[70,55],[110,35],[95,90],[140,110],[180,70],[210,120]];
    c.beginPath(); pts.forEach((p, i) => { const px = x + 14 + p[0], py = y + 14 + p[1]; i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke();
    c.fillStyle = '#3a4a3a'; pts.forEach((p) => { c.beginPath(); c.arc(x + 14 + p[0], y + 14 + p[1], 2.5, 0, 7); c.fill(); });
    c.fillStyle = '#4a3a20'; c.font = 'bold 13px Georgia'; c.fillText('APHELION', x + 18, y + 168);
    c.font = 'bold 30px Georgia'; c.fillStyle = '#5a3d12'; c.fillText('04:17', x + 18, y + 145);
    if (s.inventory.has('lens')) {
      c.fillStyle = '#7a5a2a'; c.font = 'italic 10px Georgia'; c.fillText('7·2·9', x + 160, y + 168);
    }
  }

  function clock(s) {
    const x = 934, y = 120, w = 160, h = 200;
    c.fillStyle = '#0c1016'; rr(c, x, y, w, h, 6); c.fill();
    c.strokeStyle = COLORS.goldDim; c.lineWidth = 4; rr(c, x, y, w, h, 6); c.stroke();
    const cx = x + w / 2, cy = y + 82, r = 60;
    c.fillStyle = COLORS.paper; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill();
    c.strokeStyle = COLORS.goldDim; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke();
    c.fillStyle = '#3a2f1c'; c.font = 'bold 12px Georgia'; c.textAlign = 'center';
    for (let n = 1; n <= 12; n++) { const a = (n / 12) * 6.283 - 1.5708; c.fillText(String(n), cx + Math.cos(a) * 46, cy + Math.sin(a) * 46 + 4); }
    // hands fixed at 09:00
    c.strokeStyle = '#2a2013'; c.lineWidth = 4; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx - 34, cy); c.stroke();
    c.lineWidth = 3; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx, cy - 44); c.stroke();
    c.fillStyle = COLORS.gold; c.beginPath(); c.arc(cx, cy, 4, 0, 7); c.fill();
    c.textAlign = 'left';
    c.fillStyle = '#6a5330'; c.font = '10px Georgia'; c.fillText('STOPPED', x + 52, y + 172);
  }

  function orrery(s) {
    const cx = 640, cy = 385;
    c.fillStyle = '#0b0e13'; rr(c, 500, 250, 280, 250, 8); c.fill();
    c.strokeStyle = 'rgba(216,178,106,.22)'; c.lineWidth = 2; rr(c, 500, 250, 280, 250, 8); c.stroke();
    // base
    c.fillStyle = '#3a2c18'; c.fillRect(cx - 60, cy + 86, 120, 16);
    c.fillStyle = '#5a4224'; c.fillRect(cx - 10, cy + 20, 20, 68);
    // orbits
    [50, 78, 106].forEach((r, i) => {
      c.strokeStyle = i === 1 ? 'rgba(111,199,182,.5)' : 'rgba(216,178,106,.4)';
      c.lineWidth = 1.5; c.beginPath(); c.ellipse(cx, cy, r, r * 0.42, 0, 0, 7); c.stroke();
    });
    // sun
    const sun = c.createRadialGradient(cx, cy, 2, cx, cy, 22);
    sun.addColorStop(0, '#fff2c8'); sun.addColorStop(1, '#c8913a');
    c.fillStyle = sun; c.beginPath(); c.arc(cx, cy, 16, 0, 7); c.fill();
    // planets
    [[50, -0.6, '#9aa7b5'], [78, 2.2, '#b9603f'], [106, 4.1, '#6fc7b6']].forEach((p) => {
      const px = cx + Math.cos(p[1]) * p[0], py = cy + Math.sin(p[1]) * p[0] * 0.42;
      c.fillStyle = p[2]; c.beginPath(); c.arc(px, py, 6, 0, 7); c.fill();
    });
    if (!s.inventory.has('lens')) {
      // loose lens gleams in the empty inner orbit
      c.fillStyle = 'rgba(216,178,106,.85)'; c.beginPath(); c.arc(cx + 34, cy - 14, 8, 0, 7); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.arc(cx + 34, cy - 14, 8, 0, 7); c.stroke();
    }
  }

  function keypad(s) {
    const x = 492, y = 512, w = 112, h = 150;
    c.fillStyle = s.sealA ? '#12241e' : '#0c1016'; rr(c, x, y, w, h, 6); c.fill();
    c.strokeStyle = s.sealA ? COLORS.teal : COLORS.goldDim; c.lineWidth = 3; rr(c, x, y, w, h, 6); c.stroke();
    c.fillStyle = s.sealA ? COLORS.teal : COLORS.gold; c.font = 'bold 11px Georgia'; c.textAlign = 'center';
    c.fillText(s.sealA ? 'OPEN' : 'SEALED', x + w / 2, y + 22);
    c.font = 'bold 17px monospace';
    c.fillText(s.sealA ? '· · · ·' : '▢ ▢ ▢ ▢', x + w / 2, y + 58);
    c.textAlign = 'left';
    if (s.sealA) { c.fillStyle = 'rgba(111,199,182,.7)'; c.font = '9px Georgia'; c.fillText('A BROKEN', x + 30, y + 128); }
  }

  function dial(s) {
    const x = 92, y = 452, w = 150, h = 150;
    c.fillStyle = s.sealB ? '#12241e' : '#0c1016'; rr(c, x, y, w, h, 6); c.fill();
    c.strokeStyle = s.sealB ? COLORS.teal : COLORS.goldDim; c.lineWidth = 3; rr(c, x, y, w, h, 6); c.stroke();
    const cx = x + w / 2, cy = y + 66, r = 44;
    c.strokeStyle = COLORS.goldDim; c.lineWidth = 6; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke();
    c.fillStyle = '#0a0e13'; c.beginPath(); c.arc(cx, cy, r - 5, 0, 7); c.fill();
    c.fillStyle = COLORS.gold; c.font = 'bold 20px Georgia'; c.textAlign = 'center';
    c.fillText(s.sealB ? '✓' : '☾', cx, cy + 7);
    c.fillStyle = s.sealB ? COLORS.teal : COLORS.goldDim; c.font = '9px Georgia';
    c.fillText(s.sealB ? 'BROKEN' : 'MOON DIAL', cx, y + 136);
    c.textAlign = 'left';
  }

  function door(s) {
    const x = 470, y = 470, w = 340, h = 250;
    const g = c.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#2a2012'); g.addColorStop(0.5, '#3c2d17'); g.addColorStop(1, '#241a0e');
    c.fillStyle = g; c.fillRect(x, y, w, h);
    c.strokeStyle = COLORS.goldDim; c.lineWidth = 4; c.strokeRect(x, y, w, h);
    c.strokeStyle = 'rgba(216,178,106,.15)'; c.lineWidth = 2;
    for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x + i * w / 4, y); c.lineTo(x + i * w / 4, y + h); c.stroke(); }
    // seam of light when both seals broken
    if (s.sealA && s.sealB) {
      const lg = c.createLinearGradient(x, 0, x + w, 0);
      lg.addColorStop(0, 'rgba(255,240,200,0)'); lg.addColorStop(0.5, 'rgba(255,240,200,.9)'); lg.addColorStop(1, 'rgba(255,240,200,0)');
      c.fillStyle = lg; c.fillRect(x + w / 2 - 10, y, 20, h);
    }
  }

  function label(hs, hot) {
    c.font = 'bold 11px "Trebuchet MS"';
    const tw = c.measureText(hs.label).width + 16;
    const lx = hs.x + hs.w / 2 - tw / 2, ly = hs.y - 24;
    c.fillStyle = hot ? 'rgba(111,199,182,.92)' : 'rgba(10,14,20,.78)';
    rr(c, lx, ly, tw, 20, 3); c.fill();
    c.fillStyle = hot ? '#08110f' : COLORS.gold;
    c.textAlign = 'center'; c.fillText(hs.label, hs.x + hs.w / 2, ly + 14); c.textAlign = 'left';
  }

  function hotspotOutline(hs, hot) {
    c.strokeStyle = hot ? COLORS.teal : 'rgba(216,178,106,.28)';
    c.lineWidth = hot ? 2.5 : 1;
    c.setLineDash(hot ? [] : [5, 5]);
    rr(c, hs.x, hs.y, hs.w, hs.h, 5); c.stroke();
    c.setLineDash([]);
    // corner ticks
    if (hot) {
      c.fillStyle = COLORS.teal;
      [[hs.x, hs.y], [hs.x + hs.w, hs.y], [hs.x, hs.y + hs.h], [hs.x + hs.w, hs.y + hs.h]].forEach((p) => {
        c.beginPath(); c.arc(p[0], p[1], 3, 0, 7); c.fill();
      });
    }
  }

  return {
    draw(s, hoverId, t) {
      wall(); eclipse(); door(s);
      starChart(s); clock(s); orrery(s);
      keypad(s); dial(s);
      // soft vignette
      const v = c.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 760);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)');
      c.fillStyle = v; c.fillRect(0, 0, W, H);
      // hotspot affordances: hover label + dashed outline, all five visible
      for (const hs of HOTSPOTS) {
        const hot = hs.id === hoverId;
        hotspotOutline(hs, hot);
        label(hs, hot);
      }
    },
  };
}
