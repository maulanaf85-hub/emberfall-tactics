// Canvas renderer: textured terrain with height, distinct class silhouettes, range/move
// overlays that never hide the board, initiative bar, forecast panel, particles, screens.
import { CLASSES, FACTIONS, STATUS, TERRAIN } from './config.js';
import { GRID_W, GRID_H, MISSIONS } from './maps.js';
export const VIEW_W = 1280, VIEW_H = 800;
export const BOARD = { x: 18, y: 96, tile: 52 };
export const tileCenter = (x, y) => ({ px: BOARD.x + x * BOARD.tile + BOARD.tile / 2, py: BOARD.y + y * BOARD.tile + BOARD.tile / 2 });
function hash(x, y, s = 0) { let n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function text(c, s, x, y, size = 14, color = '#f5ead6', align = 'left', weight = 600) {
  c.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y);
}
function wrap(c, s, x, y, maxW, size = 13, color = '#d9cdb4', lh = 17, align = 'left') {
  c.font = `500 ${size}px Georgia, serif`; const words = s.split(' '); let line = '', yy = y;
  for (const w of words) { if (c.measureText(line + w).width > maxW && line) { text(c, line, x, yy, size, color, align, 500); yy += lh; line = ''; } line += w + ' '; }
  if (line) text(c, line.trim(), x, yy, size, color, align, 500);
  return yy + lh;
}
export function drawBackdrop(c, t) {
  const g = c.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#171126'); g.addColorStop(0.55, '#241832'); g.addColorStop(1, '#120d1c');
  c.fillStyle = g; c.fillRect(0, 0, VIEW_W, VIEW_H);
  for (let i = 0; i < 90; i++) { const x = hash(i, 3) * VIEW_W, y = hash(i, 7) * VIEW_H; c.fillStyle = `rgba(255,214,150,${0.12 + 0.25 * Math.abs(Math.sin(t / 900 + i))})`; c.fillRect(x, y, 2, 2); }
  const glow = c.createRadialGradient(430, 380, 60, 430, 380, 620);
  glow.addColorStop(0, 'rgba(255,140,50,0.16)'); glow.addColorStop(1, 'rgba(255,140,50,0)');
  c.fillStyle = glow; c.fillRect(0, 0, VIEW_W, VIEW_H);
}
function drawTile(c, ch, x, y, t) {
  const def = TERRAIN[ch], T = BOARD.tile;
  const px = BOARD.x + x * T, py = BOARD.y + y * T, lift = def.height * 5;
  if (def.height) { c.fillStyle = def.base; c.fillRect(px + 1, py + T - lift, T - 2, lift); }
  const g = c.createLinearGradient(px, py - lift, px, py + T);
  g.addColorStop(0, def.top); g.addColorStop(1, def.base);
  c.fillStyle = g; rr(c, px + 1, py + 1 - lift, T - 2, T - 2, 5); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1; c.stroke();
  const top = py - lift;
  for (let i = 0; i < 5; i++) { c.fillStyle = `rgba(0,0,0,${0.10 + hash(x, y, i) * 0.12})`; c.beginPath(); c.arc(px + 6 + hash(x, y, i + 9) * 40, top + 6 + hash(x, y, i + 20) * 40, 1.6, 0, 7); c.fill(); }
  const cx = px + T / 2, cy = top + T / 2;
  if (ch === 'g') { c.strokeStyle = '#79a854'; c.lineWidth = 2; for (let i = 0; i < 6; i++) { const gx = px + 8 + hash(x, y, i + 30) * 36; c.beginPath(); c.moveTo(gx, top + 42); c.quadraticCurveTo(gx + 3, top + 30, gx + (hash(x, y, i) * 8 - 4), top + 22); c.stroke(); } }
  if (ch === 'f') for (const [ox, oy, s] of [[-13, 8, 1], [12, 10, 0.85], [0, -6, 1.15]]) {
    c.fillStyle = '#4a3220'; c.fillRect(cx + ox - 2, cy + oy + 8 * s, 4, 10 * s);
    c.fillStyle = '#1e4d2a'; c.beginPath(); c.moveTo(cx + ox, cy + oy - 22 * s); c.lineTo(cx + ox - 13 * s, cy + oy + 12 * s); c.lineTo(cx + ox + 13 * s, cy + oy + 12 * s); c.closePath(); c.fill();
    c.fillStyle = '#2f7a42'; c.beginPath(); c.moveTo(cx + ox, cy + oy - 22 * s); c.lineTo(cx + ox - 8 * s, cy + oy + 2 * s); c.lineTo(cx + ox + 8 * s, cy + oy + 2 * s); c.closePath(); c.fill();
  }
  if (ch === 'h' || ch === 'H') { c.strokeStyle = 'rgba(255,240,200,0.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(px + 8, top + 38); c.lineTo(cx - 6, top + 14); c.lineTo(cx + 4, top + 26); c.lineTo(px + 44, top + 12); c.stroke();
    if (ch === 'H') { c.fillStyle = '#fff8e7'; c.beginPath(); c.moveTo(cx - 6, top + 14); c.lineTo(cx + 4, top + 26); c.lineTo(cx - 1, top + 28); c.closePath(); c.fill(); } }
  if (ch === 'r') { c.fillStyle = '#8b8798'; c.fillRect(px + 9, top + 14, 9, 30); c.fillRect(px + 34, top + 22, 9, 22); c.fillStyle = '#a49fb2'; c.fillRect(px + 7, top + 10, 13, 6); c.fillRect(px + 32, top + 18, 13, 6);
    c.strokeStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.moveTo(px + 13, top + 16); c.lineTo(px + 11, top + 34); c.stroke(); }
  if (ch === 'w' || ch === '~') { c.strokeStyle = ch === 'w' ? 'rgba(140,210,255,0.55)' : 'rgba(200,240,255,0.7)'; c.lineWidth = 2;
    for (let i = 0; i < 3; i++) { const wy = top + 14 + i * 13, off = Math.sin(t / 600 + x + i * 2) * 3; c.beginPath(); c.arc(px + 16 + off, wy, 7, Math.PI * 0.15, Math.PI * 0.85); c.arc(px + 34 + off, wy, 7, Math.PI * 0.15, Math.PI * 0.85); c.stroke(); } }
  if (ch === '#') { c.fillStyle = '#554c66'; c.fillRect(px + 3, top + 8, T - 6, T - 12); c.fillStyle = '#6a5f7e';
    for (let i = 0; i < 4; i++) c.fillRect(px + 5 + i * 12, top + 2, 8, 10);
    c.strokeStyle = 'rgba(0,0,0,0.45)'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(px + 4, top + 20 + i * 11); c.lineTo(px + T - 4, top + 20 + i * 11); c.stroke(); } }
  if (ch === 'L') { const pulse = 0.65 + 0.35 * Math.sin(t / 280 + x * 1.7 + y);
    c.fillStyle = `rgba(255,${Math.round(120 + 70 * pulse)},20,${0.55 + 0.3 * pulse})`;
    c.beginPath(); c.ellipse(cx, cy, 20, 13, hash(x, y) * 3, 0, 7); c.fill();
    c.strokeStyle = '#ffd60a'; c.lineWidth = 2; c.beginPath(); c.moveTo(px + 6, cy + 8); c.lineTo(cx - 4, cy - 4); c.lineTo(cx + 10, cy + 6); c.lineTo(px + 46, cy - 6); c.stroke(); }
  if (ch === 'B') { c.strokeStyle = 'rgba(40,30,18,0.65)'; c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(px + 4, top + 10 + i * 12); c.lineTo(px + T - 4, top + 10 + i * 12); c.stroke(); }
    c.fillStyle = '#9a8c72'; c.fillRect(px + 2, top + 2, 5, T - 4); c.fillRect(px + T - 7, top + 2, 5, T - 4); }
  if (ch === 'S') { const pulse = 1 + 0.12 * Math.sin(t / 350);
    c.strokeStyle = '#ffd60a'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, 15 * pulse, 0, 7); c.stroke();
    c.fillStyle = '#ffe66d'; c.beginPath(); c.arc(cx, cy, 7, 0, 7); c.fill();
    c.strokeStyle = '#ffb703'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + t / 2400; c.beginPath(); c.moveTo(cx + Math.cos(a) * 17, cy + Math.sin(a) * 17); c.lineTo(cx + Math.cos(a) * 23, cy + Math.sin(a) * 23); c.stroke(); } }
}
export function drawUnitFigure(c, px, py, s, unit, t, opts = {}) {
  const cls = CLASSES[unit.cls], fac = FACTIONS[cls.faction];
  const bob = Math.sin(t / 420 + (unit.seed || 0)) * 1.6 * s;
  const hurt = unit.flashUntil && t < unit.flashUntil;
  c.save(); c.translate(px, py + bob); c.scale(s * (unit.team === 'enemy' ? -1 : 1), s);
  c.fillStyle = 'rgba(0,0,0,0.38)'; c.beginPath(); c.ellipse(0, 20, 17, 5.5, 0, 0, 7); c.fill();
  // banner pole + faction flag: team readable at a glance
  c.strokeStyle = '#2b2118'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-13, 16); c.lineTo(-13, -30); c.stroke();
  c.fillStyle = unit.team === 'player' ? '#ffb703' : fac.color;
  c.beginPath(); c.moveTo(-13, -30); c.lineTo(2, -25 + Math.sin(t / 300 + (unit.seed || 0)) * 1.6); c.lineTo(-13, -19); c.closePath(); c.fill();
  // cloak / body: silhouette differs per class family
  const wide = ['knight', 'brute', 'revenant'].includes(cls.shape) ? 15 : ['rogue', 'stalker'].includes(cls.shape) ? 10 : 12;
  const body = hurt ? '#ffffff' : cls.color;
  c.fillStyle = fac.dark; c.beginPath(); c.moveTo(-wide, 19); c.quadraticCurveTo(-wide - 2, -6, -7, -13); c.lineTo(8, -13); c.quadraticCurveTo(wide + 2, -4, wide, 19); c.closePath(); c.fill();
  c.fillStyle = body; c.beginPath(); c.moveTo(-wide + 3, 18); c.quadraticCurveTo(-wide + 1, -5, -6, -12); c.lineTo(7, -12); c.quadraticCurveTo(wide - 1, -4, wide - 3, 18); c.closePath(); c.fill();
  c.fillStyle = cls.accent; c.fillRect(-2.5, -11, 5, 24); // chest stripe
  // head + headgear
  c.fillStyle = hurt ? '#fff' : '#f2c79b'; c.beginPath(); c.arc(1, -19, 7.5, 0, 7); c.fill();
  c.fillStyle = '#241a12'; c.fillRect(4, -21, 2.2, 2.2);
  const sh = cls.shape;
  c.fillStyle = body; c.strokeStyle = body;
  if (sh === 'knight' || sh === 'revenant') { c.beginPath(); c.arc(1, -20, 8.6, Math.PI, 0); c.fill(); c.fillRect(-7.6, -20, 17, 4); c.fillStyle = cls.accent; c.fillRect(-1, -32, 3.4, 9); }
  if (sh === 'sage' || sh === 'hexer' || sh === 'acolyte') { c.beginPath(); c.moveTo(-9, -23); c.lineTo(3, -42); c.lineTo(11, -23); c.closePath(); c.fill(); c.fillRect(-11, -25, 24, 4); }
  if (sh === 'rogue' || sh === 'stalker' || sh === 'ranger' || sh === 'asharcher') { c.beginPath(); c.arc(0, -19, 9.4, Math.PI * 0.85, Math.PI * 2.05); c.lineTo(8, -13); c.lineTo(-8, -13); c.closePath(); c.fill(); }
  if (sh === 'brute') { c.strokeStyle = '#e9d8a6'; c.lineWidth = 3.4; c.beginPath(); c.arc(-7, -24, 6, Math.PI * 0.4, Math.PI * 1.25); c.stroke(); c.beginPath(); c.arc(9, -24, 6, Math.PI * 1.75, Math.PI * 0.6, true); c.stroke(); }
  if (sh === 'cleric') { c.strokeStyle = '#caf0f8'; c.lineWidth = 2.6; c.beginPath(); c.arc(1, -29, 6, 0, 7); c.stroke(); }
  if (sh === 'lancer') { c.beginPath(); c.arc(1, -20, 8.6, Math.PI, 0); c.fill(); c.strokeStyle = '#ffe66d'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(1, -28); c.quadraticCurveTo(12, -34, 16, -27); c.stroke(); }
  // weapons: sword / bow / staff / dagger / spear / maul / claws
  c.lineCap = 'round';
  if (['knight', 'revenant', 'rogue', 'stalker'].includes(sh)) {
    c.strokeStyle = '#e8edf2'; c.lineWidth = sh === 'rogue' ? 3 : 4;
    c.beginPath(); c.moveTo(11, 2); c.lineTo(24, -14); c.stroke();
    c.strokeStyle = '#8a5a2b'; c.lineWidth = 3; c.beginPath(); c.moveTo(8, 5); c.lineTo(12, 1); c.stroke();
    if (sh === 'knight' || sh === 'revenant') { c.fillStyle = cls.accent; c.beginPath(); c.moveTo(9, -6); c.lineTo(20, -3); c.lineTo(18, 12); c.lineTo(12, 16); c.lineTo(8, 10); c.closePath(); c.fill(); c.strokeStyle = fac.dark; c.lineWidth = 1.6; c.stroke(); }
  }
  if (sh === 'ranger' || sh === 'asharcher') { c.strokeStyle = '#7f4f24'; c.lineWidth = 3.2; c.beginPath(); c.arc(15, -6, 17, -1.25, 1.25); c.stroke();
    c.strokeStyle = '#f5ead6'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(20.5, -21.5); c.lineTo(20.5, 9.5); c.stroke();
    c.strokeStyle = '#e8edf2'; c.beginPath(); c.moveTo(4, -6); c.lineTo(24, -6); c.stroke(); }
  if (['sage', 'hexer', 'cleric', 'acolyte'].includes(sh)) { c.strokeStyle = '#5c3d21'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(14, 17); c.lineTo(17, -26); c.stroke();
    const orb = c.createRadialGradient(17, -30, 1, 17, -30, 9); orb.addColorStop(0, '#ffffff'); orb.addColorStop(0.4, cls.accent); orb.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = orb; c.beginPath(); c.arc(17, -30, 9, 0, 7); c.fill(); c.fillStyle = cls.color; c.beginPath(); c.arc(17, -30, 4.6, 0, 7); c.fill(); }
  if (sh === 'lancer') { c.strokeStyle = '#8a5a2b'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(6, 16); c.lineTo(22, -30); c.stroke();
    c.fillStyle = '#ffe66d'; c.beginPath(); c.moveTo(22, -38); c.lineTo(26, -27); c.lineTo(19, -28); c.closePath(); c.fill(); }
  if (sh === 'brute') { c.strokeStyle = '#5c3d21'; c.lineWidth = 4; c.beginPath(); c.moveTo(10, 8); c.lineTo(20, -12); c.stroke();
    c.fillStyle = '#6c757d'; rr(c, 14, -24, 15, 15, 3); c.fill(); c.fillStyle = '#ff7b00'; c.fillRect(18, -20, 7, 3); }
  c.restore();
  if (opts.ring) { c.strokeStyle = opts.ring; c.lineWidth = 3; c.beginPath(); c.ellipse(px, py + 20 * s, 20 * s, 7 * s, 0, 0, 7); c.stroke(); }
}
function drawUnitOnBoard(c, state, unit, t) {
  const { px, py } = tileCenter(unit.x, unit.y);
  const lift = TERRAIN[state.mission.rows[unit.y][unit.x]].height * 5;
  const dx = (unit.animX || 0), dy = (unit.animY || 0);
  const active = state.activeId === unit.id;
  if (active) { const p = 1 + 0.08 * Math.sin(t / 200); c.strokeStyle = '#ffd60a'; c.lineWidth = 3.4;
    c.beginPath(); c.ellipse(px, py + 19 - lift, 23 * p, 8.5 * p, 0, 0, 7); c.stroke();
    c.fillStyle = '#ffd60a'; c.beginPath(); c.moveTo(px - 8, py - 58 - lift + Math.sin(t / 200) * 3); c.lineTo(px + 8, py - 58 - lift + Math.sin(t / 200) * 3); c.lineTo(px, py - 47 - lift + Math.sin(t / 200) * 3); c.closePath(); c.fill(); }
  drawUnitFigure(c, px + dx, py - 4 - lift + dy, 0.92, unit, t);
  // HP bar + shield + status pips
  const w = 42, bx = px - w / 2, by = py + 22 - lift;
  c.fillStyle = 'rgba(10,8,16,0.82)'; rr(c, bx - 1.5, by - 1.5, w + 3, 9, 3); c.fill();
  c.fillStyle = unit.team === 'player' ? '#57cc5e' : '#ef476f'; c.fillRect(bx, by, w * Math.max(0, unit.hp / unit.maxHp), 6);
  if (unit.shield > 0) { c.fillStyle = '#4cc9f0'; c.fillRect(bx, by - 4, w * Math.min(1, unit.shield / unit.maxHp), 3); }
  text(c, `${unit.hp}`, px, by + 3.2, 9.5, '#ffffff', 'center', 800);
  unit.status.slice(0, 4).forEach((s, i) => { c.fillStyle = STATUS[s.id].color; c.beginPath(); c.arc(bx + 6 + i * 12, by - 11, 5.6, 0, 7); c.fill();
    text(c, STATUS[s.id].icon, bx + 6 + i * 12, by - 10.6, 8, '#171126', 'center', 800); });
  if (unit.boss) text(c, '★ WARLORD', px, py - 66 - lift, 11, '#ffd60a', 'center', 800);
}
function drawOverlays(c, state, t) {
  const T = BOARD.tile;
  const cell = (x, y, fill, stroke) => { const px = BOARD.x + x * T, py = BOARD.y + y * T;
    if (fill) { c.fillStyle = fill; rr(c, px + 2, py + 2, T - 4, T - 4, 6); c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; rr(c, px + 2, py + 2, T - 4, T - 4, 6); c.stroke(); } };
  if (state.rangeTiles) for (const r of state.rangeTiles) cell(r.x, r.y, 'rgba(239,71,111,0.20)', 'rgba(239,71,111,0.55)');
  if (state.reachable) for (const k of state.reachable.dist.keys()) { const [x, y] = k.split(',').map(Number); cell(x, y, 'rgba(76,201,240,0.30)', 'rgba(140,230,255,0.85)'); }
  if (state.pathPreview?.length) { c.strokeStyle = '#ffffff'; c.lineWidth = 3.4; c.setLineDash([2, 7]); c.lineCap = 'round'; c.beginPath();
    const a = state.units.find(u => u.id === state.activeId); const s = tileCenter(a.x, a.y); c.moveTo(s.px, s.py);
    for (const p of state.pathPreview) { const q = tileCenter(p.x, p.y); c.lineTo(q.px, q.py); } c.stroke(); c.setLineDash([]); }
  if (state.aoePreview) for (const p of state.aoePreview) cell(p.x, p.y, 'rgba(255,123,0,0.42)', '#ffb703');
  if (state.hover) { const { x, y } = state.hover; c.strokeStyle = '#ffffff'; c.lineWidth = 2.6;
    const px = BOARD.x + x * T, py = BOARD.y + y * T;
    for (const [ox, oy, dx, dy] of [[3, 3, 1, 1], [T - 3, 3, -1, 1], [3, T - 3, 1, -1], [T - 3, T - 3, -1, -1]]) {
      c.beginPath(); c.moveTo(px + ox + dx * 11, py + oy); c.lineTo(px + ox, py + oy); c.lineTo(px + ox, py + oy + dy * 11); c.stroke(); } }
  // objective marker
  if (state.mission.objective === 'shrine') {
    c.fillStyle = 'rgba(16,10,28,0.85)'; rr(c, BOARD.x + 7 * T - 6, BOARD.y + 4 * T + 2, 116, 22, 6); c.fill();
    text(c, '◆ SEIZE SHRINE', BOARD.x + 8 * T + T / 2, BOARD.y + 4 * T + 13, 12.5, '#ffd60a', 'center', 800);
  }
}
function drawInitiative(c, state, t) {
  text(c, 'EMBERFALL', 18, 26, 25, '#ffd60a', 'left', 800);
  text(c, 'TACTICS', 18, 52, 15, '#f5ead6', 'left', 700);
  text(c, `ROUND ${state.round}`, 18, 74, 13, '#ffb703', 'left', 800);
  text(c, 'TURN ORDER ▸', 196, 24, 12.5, '#cbbf9f', 'left', 700);
  const order = state.order.filter(id => state.units.find(u => u.id === id));
  order.slice(0, 15).forEach((id, i) => {
    const u = state.units.find(v => v.id === id); const active = id === state.activeId;
    const x = 196 + i * 64, y = 34, w = 58, h = 52;
    c.fillStyle = active ? 'rgba(255,183,3,0.30)' : 'rgba(255,255,255,0.07)'; rr(c, x, y, w, h, 8); c.fill();
    c.strokeStyle = active ? '#ffd60a' : u.team === 'player' ? '#57cc5e' : '#ef476f'; c.lineWidth = active ? 3 : 1.6; c.stroke();
    if (u.alive) drawUnitFigure(c, x + w / 2, y + 30, 0.52, u, t);
    else { text(c, '✕', x + w / 2, y + 26, 22, '#8d8577', 'center', 800); }
    c.fillStyle = 'rgba(0,0,0,0.7)'; c.fillRect(x + 5, y + h - 9, w - 10, 5);
    c.fillStyle = u.team === 'player' ? '#57cc5e' : '#ef476f'; c.fillRect(x + 5, y + h - 9, (w - 10) * Math.max(0, u.hp / u.maxHp), 5);
    if (active) text(c, 'NOW', x + w / 2, y - 8, 10.5, '#ffd60a', 'center', 800);
  });
}
function drawSidePanel(c, state, t) {
  const x = 868, w = 394;
  c.fillStyle = 'rgba(22,16,36,0.92)'; rr(c, x, 96, w, 572, 14); c.fill();
  c.strokeStyle = 'rgba(255,183,3,0.45)'; c.lineWidth = 1.6; c.stroke();
  text(c, state.mission.name.toUpperCase(), x + 16, 118, 19, '#ffd60a', 'left', 800);
  const foes = state.units.filter(u => u.alive && u.team === 'enemy').length;
  const obj = state.mission.objective === 'shrine' ? '◆ Objective: end a move on the Sun Shrine' : `⚔ Objective: rout all ${foes} enemies`;
  text(c, obj, x + 16, 140, 13.5, '#ffe9b8', 'left', 700);
  const active = state.units.find(u => u.id === state.activeId);
  const focus = state.focusUnit || active;
  if (focus) {
    const cls = CLASSES[focus.cls];
    c.fillStyle = 'rgba(255,255,255,0.06)'; rr(c, x + 14, 154, w - 28, 104, 10); c.fill();
    drawUnitFigure(c, x + 58, 222, 1.05, focus, t);
    text(c, focus.name, x + 104, 172, 19, '#ffffff', 'left', 800);
    text(c, `${cls.name} · ${FACTIONS[cls.faction].name}`, x + 104, 193, 12.5, cls.accent, 'left', 700);
    text(c, `HP ${focus.hp}/${focus.maxHp}${focus.shield ? `  ⛨${focus.shield}` : ''}   AP ${focus.id === state.activeId ? state.ap : '—'}   MOVE ${cls.move}   ARMOR ${cls.armor}   SPD ${cls.speed}`, x + 104, 214, 13, '#f5ead6', 'left', 700);
    const st = focus.status.map(s => `${STATUS[s.id].icon} ${STATUS[s.id].name} ${s.turns}`).join('   ');
    text(c, st || cls.blurb, x + 104, 235, 12, st ? '#ffd60a' : '#cbbf9f', 'left', 600);
    // ability cards
    if (focus.team === 'player' && focus.id === state.activeId && state.phase === 'player') {
      cls.abilities.forEach((ab, i) => {
        const ay = 268 + i * 62, sel = state.selectedAbility === i, cd = focus.cooldowns[i] || 0;
        const afford = state.ap >= ab.ap && cd === 0;
        c.fillStyle = sel ? 'rgba(255,183,3,0.32)' : 'rgba(255,255,255,0.06)'; rr(c, x + 14, ay, w - 28, 56, 9); c.fill();
        c.strokeStyle = sel ? '#ffd60a' : 'rgba(255,255,255,0.18)'; c.lineWidth = sel ? 2.6 : 1.2; c.stroke();
        text(c, `${i + 1}`, x + 32, ay + 28, 17, '#ffd60a', 'center', 800);
        text(c, `${ab.icon} ${ab.name}`, x + 52, ay + 18, 16.5, afford ? '#ffffff' : '#8d8577', 'left', 800);
        text(c, `${ab.ap} AP · RNG ${ab.minRange ? ab.minRange + '–' : ''}${ab.range}${ab.radius ? ' · AoE' : ''}${ab.dmg ? ` · DMG ${ab.dmg}` : ''}${ab.heal ? ` · +${ab.heal}` : ''}${cd ? ` · CD ${cd}` : ''}`, x + 52, ay + 39, 12, '#cbbf9f', 'left', 600);
        text(c, ab.desc, x + w - 24, ay + 28, 11, '#a99f88', 'right', 500);
      });
      text(c, 'Click blue tile = move · click foe = attack · SPACE = end turn', x + w / 2, 462, 12.5, '#ffe9b8', 'center', 700);
    } else if (state.phase === 'enemy') text(c, '⚔ Enemy turn — watch their plan unfold…', x + w / 2, 292, 15, '#ff8fa3', 'center', 800);
  }
  // forecast / terrain readout
  let ly = 486;
  if (state.forecastInfo) {
    const f = state.forecastInfo;
    c.fillStyle = 'rgba(239,71,111,0.18)'; rr(c, x + 14, ly - 14, w - 28, 64, 9); c.fill();
    c.strokeStyle = '#ef476f'; c.lineWidth = 1.6; c.stroke();
    text(c, `◎ ${f.ability.name} → ${f.target.name}:  ${f.hit}% hit · ${f.dmg} dmg · ${f.crit}% crit${f.lethal ? ' · LETHAL!' : ''}`, x + 24, ly + 4, 14.5, '#ffffff', 'left', 800);
    text(c, f.reasons.length ? f.reasons.join(' · ') : 'clean shot, no modifiers', x + 24, ly + 27, 12.5, '#ffd6de', 'left', 600);
    ly += 72;
  } else if (state.hoverInfo) {
    text(c, state.hoverInfo, x + 16, ly + 8, 13, '#cbbf9f', 'left', 600); ly += 34;
  }
  text(c, 'BATTLE LOG', x + 16, ly + 6, 12, '#ffb703', 'left', 800); ly += 26;
  const maxLines = Math.max(1, Math.floor((640 - ly) / 19));
  for (const line of state.log.slice(-maxLines)) { text(c, '· ' + line, x + 16, ly, 12.5, '#e8dcc0', 'left', 500); ly += 19; }
  text(c, 'TAB next unit · 1-3 ability · H help · M mute · R restart', x + w / 2, 652, 12, '#a99f88', 'center', 600);
}
function drawEffects(c, state, t) {
  for (const p of state.projectiles) {
    const k = Math.min(1, (t - p.born) / p.dur);
    const x = p.x0 + (p.x1 - p.x0) * k, y = p.y0 + (p.y1 - p.y0) * k - Math.sin(k * Math.PI) * p.arc;
    c.strokeStyle = p.color; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath();
    c.moveTo(x - (p.x1 - p.x0) * 0.07, y - (p.y1 - p.y0) * 0.07 + 6); c.lineTo(x, y); c.stroke();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, 3.4, 0, 7); c.fill();
  }
  for (const p of state.particles) {
    const age = (t - p.born) / p.life; if (age > 1) continue;
    c.globalAlpha = 1 - age; c.fillStyle = p.color;
    c.beginPath(); c.arc(p.x + p.vx * age * 60, p.y + p.vy * age * 60 + age * age * 46, p.r * (1 - age * 0.5), 0, 7); c.fill();
  }
  c.globalAlpha = 1;
  for (const f of state.floaters) {
    const age = (t - f.born) / 2200; if (age > 1) continue;
    c.globalAlpha = 1 - age * age;
    c.shadowColor = 'rgba(0,0,0,0.9)'; c.shadowBlur = 6; c.shadowOffsetY = 2;
    text(c, f.text, f.x, f.y - age * 52, f.size || 21, f.color, 'center', 800);
    c.shadowBlur = 0; c.shadowOffsetY = 0;
  }
  c.globalAlpha = 1;
  if (state.banner && t < state.banner.until) {
    const a = Math.min(1, (state.banner.until - t) / 400);
    c.globalAlpha = a; c.fillStyle = 'rgba(16,10,28,0.78)'; rr(c, 240, 330, 560, 86, 14); c.fill();
    c.strokeStyle = '#ffd60a'; c.lineWidth = 2.4; c.stroke();
    text(c, state.banner.text, 520, 362, 30, '#ffd60a', 'center', 800);
    if (state.banner.sub) text(c, state.banner.sub, 520, 394, 15, '#f5ead6', 'center', 600);
    c.globalAlpha = 1;
  }
}
export function drawBattle(c, state, t) {
  drawBackdrop(c, t);
  c.save();
  if (state.shakeUntil > t) c.translate((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7);
  // board frame
  c.fillStyle = 'rgba(10,7,18,0.85)'; rr(c, BOARD.x - 8, BOARD.y - 8, GRID_W * BOARD.tile + 16, GRID_H * BOARD.tile + 16, 14); c.fill();
  c.strokeStyle = 'rgba(255,183,3,0.55)'; c.lineWidth = 2; c.stroke();
  for (let y = 0; y < GRID_H; y++) for (let x = 0; x < GRID_W; x++) drawTile(c, state.mission.rows[y][x], x, y, t);
  drawOverlays(c, state, t);
  const sorted = state.units.filter(u => u.alive).sort((a, b) => a.y - b.y);
  for (const u of sorted) drawUnitOnBoard(c, state, u, t);
  drawEffects(c, state, t);
  c.restore();
  drawInitiative(c, state, t);
  drawSidePanel(c, state, t);
  text(c, 'Blue = move range · Red = attack range · Forest/ruin = cover · Ridge = +hit & +dmg · Lava burns · Flank = +15% hit, +20% crit', 434, 692, 13.5, '#cbbf9f', 'center', 600);
  text(c, state.phase === 'player' ? 'YOUR TURN — select a move, then strike. Positioning wins battles.' : state.phase === 'enemy' ? 'ENEMY TURN' : '', 434, 718, 16, state.phase === 'player' ? '#8dff9a' : '#ff8fa3', 'center', 800);
  text(c, '6 missions · 12 classes · 36 abilities · 4 factions · 12 terrain types', 434, 744, 13, '#8d8577', 'center', 600);
  if (state.screen === 'help') drawHelp(c);
  if (state.screen === 'victory' || state.screen === 'defeat') drawEndScreen(c, state, t);
}
function drawHelp(c) {
  c.fillStyle = 'rgba(10,7,18,0.92)'; rr(c, 290, 110, 700, 580, 16); c.fill();
  c.strokeStyle = '#ffd60a'; c.lineWidth = 2.4; c.stroke();
  text(c, 'HOW TO COMMAND', 640, 148, 30, '#ffd60a', 'center', 800);
  const lines = [
    'Each round, every unit activates once in TURN ORDER (speed).',
    'On your activation: 2 AP. Moving is free up to your MOVE range',
    '(blue tiles, terrain costs apply). Abilities cost 1–2 AP (keys 1–3).',
    'Hover a foe in red range to preview hit %, damage, crit and WHY.',
    'Forest −25% / ruin −35% to be hit. High ground +hit, +damage.',
    'Flank (ally adjacent to target): +15% hit, +20% crit.',
    'Burn/poison tick, slow/freeze cut movement, stun skips a turn,',
    'weaken cuts damage, haste adds move, shields absorb first.',
    'Win by routing the enemy — or seizing the Sun Shrine (◆).',
    'Keys: TAB cycle · SPACE end turn · ESC cancel · R restart · M mute.',
    'Press H or click to return to battle.'];
  lines.forEach((l, i) => text(c, l, 640, 196 + i * 36, 17, '#f5ead6', 'center', 600));
}
function drawEndScreen(c, state, t) {
  const win = state.screen === 'victory';
  c.fillStyle = 'rgba(10,7,18,0.82)'; c.fillRect(0, 0, VIEW_W, VIEW_H);
  c.fillStyle = 'rgba(24,17,40,0.97)'; rr(c, 340, 150, 600, 500, 18); c.fill();
  c.strokeStyle = win ? '#ffd60a' : '#ef476f'; c.lineWidth = 3; c.stroke();
  text(c, win ? '☀ VICTORY ☀' : '☾ DEFEAT', 640, 212, 46, win ? '#ffd60a' : '#ff8fa3', 'center', 800);
  text(c, state.mission.name, 640, 258, 20, '#f5ead6', 'center', 700);
  if (win) { const stars = state.stars || 1; text(c, '★'.repeat(stars) + '☆'.repeat(3 - stars), 640, 306, 40, '#ffd60a', 'center', 800); }
  const alive = state.units.filter(u => u.alive && u.team === 'player').length;
  wrap(c, win ? `The banner still flies. ${alive} of 6 heroes standing, cleared in ${state.round} rounds (par ${state.mission.par}).`
    : 'The banner falls — but dawn always returns. Reposition, use cover, focus the healers first.',
    640, 356, 500, 16, '#e8dcc0', 24, 'center');
  state.units.filter(u => u.team === 'player').forEach((u, i) => {
    const x = 440 + i * 80;
    if (u.alive) drawUnitFigure(c, x, 470, 0.95, u, t); else text(c, '✕', x, 462, 26, '#8d8577', 'center', 800);
    text(c, u.name.split(' ')[0], x, 508, 12, '#cbbf9f', 'center', 700);
  });
  text(c, win && state.missionIdx < MISSIONS.length - 1 ? 'ENTER / click ▸ next mission      R ▸ replay      C ▸ campaign' : 'ENTER / click ▸ campaign map      R ▸ replay mission', 640, 576, 16, '#ffe9b8', 'center', 800);
}
export function drawCampaign(c, state, t) {
  drawBackdrop(c, t);
  text(c, 'EMBERFALL TACTICS', 640, 62, 52, '#ffd60a', 'center', 800);
  text(c, '6 MISSIONS · 12 CLASSES · 36 ABILITIES · 4 FACTIONS · 12 TERRAINS — a complete turn-based tactics campaign', 640, 102, 16.5, '#ffe9b8', 'center', 700);
  wrap(c, 'Command six heroes of the Ember Covenant against the Cinder Horde, Thornwild Court and Void Choir. Every activation: move on blue, strike in red, preview every shot — cover, height and flanking decide who sees dawn.',
    640, 132, 980, 15.5, '#d9cdb4', 21, 'center');
  MISSIONS.forEach((m, i) => {
    const x = 44 + (i % 3) * 408, y = 186 + Math.floor(i / 3) * 196, w = 384, h = 178;
    const locked = i > state.unlocked, done = state.completed[i];
    c.fillStyle = locked ? 'rgba(255,255,255,0.04)' : 'rgba(255,183,3,0.10)'; rr(c, x, y, w, h, 14); c.fill();
    c.strokeStyle = locked ? 'rgba(255,255,255,0.16)' : '#ffb703'; c.lineWidth = 2; c.stroke();
    // mini-map preview from the real mission rows
    const mw = 150, mh = 104, tw = mw / GRID_W, th = mh / GRID_H;
    for (let gy = 0; gy < GRID_H; gy++) for (let gx = 0; gx < GRID_W; gx++) { c.fillStyle = TERRAIN[m.rows[gy][gx]].top; c.fillRect(x + 14 + gx * tw, y + 52 + gy * th, tw - 0.6, th - 0.6); }
    for (const e of m.enemies) { c.fillStyle = '#ef476f'; c.beginPath(); c.arc(x + 14 + e[1] * tw + tw / 2, y + 52 + e[2] * th + th / 2, 3.2, 0, 7); c.fill(); }
    for (const p of m.player) { c.fillStyle = '#57cc5e'; c.beginPath(); c.arc(x + 14 + p[0] * tw + tw / 2, y + 52 + p[1] * th + th / 2, 3.2, 0, 7); c.fill(); }
    text(c, m.name, x + 16, y + 26, 18.5, locked ? '#8d8577' : '#ffffff', 'left', 800);
    text(c, done ? '★'.repeat(done) + '☆'.repeat(3 - done) : locked ? '🔒 locked' : '▶ PLAY', x + w - 16, y + 26, 15, '#ffd60a', 'right', 800);
    wrap(c, m.brief, x + 178, y + 62, 192, 12, '#cbbf9f', 16);
    text(c, `${m.enemies.length} enemies · ${m.objective === 'shrine' ? 'seize shrine' : 'rout'} · par ${m.par}`, x + 178, y + h - 18, 12, '#ffb703', 'left', 700);
  });
  // roster strip: all 12 classes
  text(c, 'THE TWELVE CLASSES', 640, 600, 15, '#ffb703', 'center', 800);
  Object.entries(CLASSES).forEach(([id, cls], i) => {
    const x = 76 + i * 102;
    drawUnitFigure(c, x, 656, 0.78, { cls: id, team: cls.faction === 'covenant' ? 'player' : 'enemy', seed: i * 1.3 }, t);
    text(c, cls.name.replace(' ', '\n').split('\n')[0], x, 692, 11.5, cls.accent, 'center', 700);
    text(c, cls.name.split(' ').slice(1).join(' '), x, 707, 11.5, '#cbbf9f', 'center', 600);
  });
  text(c, 'Click a mission (or keys 1–6) to deploy · H = how to play · M = mute', 640, 748, 15, '#ffe9b8', 'center', 700);
  if (state.screen === 'help') drawHelp(c);
}
