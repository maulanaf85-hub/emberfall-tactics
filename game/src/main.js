// Emberfall Tactics — game state, initiative turn loop, input, enemy turns, campaign, shots.
import { CLASSES, PLAYER_SQUAD, STATUS, TERRAIN } from './config.js';
import { MISSIONS, GRID_W, GRID_H, terrainAt } from './maps.js';
import { reachableTiles, pathTo, hasLineOfSight, manhattan, tileInfo, unitAt, tilesInRange, key } from './pathfinding.js';
import { forecast, effectiveMove, applyStatus, dealDamage, tickStatuses, initiativeOrder, hasStatus } from './combat.js';
import { planEnemyTurn, describePlan } from './enemy-ai.js';
import { drawBattle, drawCampaign, BOARD, VIEW_W, VIEW_H, tileCenter } from './render.js';
import { initAudio, sfx, toggleMute, isMuted } from './audio.js';
const HERO_NAMES = { knight: 'Bram', ranger: 'Wren', sage: 'Kael', cleric: 'Mira', rogue: 'Nyx', lancer: 'Torin' };
const FOE_NAMES = ['Vex', 'Mora', 'Skarn', 'Ilya', 'Drog', 'Sable', 'Fen', 'Rook', 'Ashka'];
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
let rngState = (Number(params.get('seed')) || 20261214) >>> 0;
function rng() { rngState |= 0; rngState = rngState + 0x6D2B79F5 | 0; let t = Math.imul(rngState ^ rngState >>> 15, 1 | rngState); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const sleep = ms => new Promise(r => setTimeout(r, ms));
let uid = 1, generation = 0;
const state = {
  screen: 'campaign', missionIdx: 0, mission: MISSIONS[0], units: [], order: [], orderIdx: 0,
  activeId: null, round: 1, ap: 2, moveLeft: 0, phase: 'player', selectedAbility: 0,
  hover: null, hoverInfo: '', forecastInfo: null, focusUnit: null, reachable: null,
  rangeTiles: null, pathPreview: null, aoePreview: null, log: [], particles: [], floaters: [],
  projectiles: [], banner: null, shakeUntil: 0, busy: false, stars: 0,
  unlocked: 0, completed: {},
};
try { const save = JSON.parse(localStorage.getItem('emberfall-save') || '{}'); state.unlocked = save.unlocked || 0; state.completed = save.completed || {}; } catch { /* offline/private mode */ }
function persist() { try { localStorage.setItem('emberfall-save', JSON.stringify({ unlocked: state.unlocked, completed: state.completed })); } catch { /* ignore */ } }
function log(line) { state.log.push(line); if (state.log.length > 40) state.log.shift(); }
function banner(text, sub = '', ms = 1500) { state.banner = { text, sub, until: performance.now() + ms }; }
function makeUnit(cls, team, x, y, name, hpMul = 1, boss = false) {
  const def = CLASSES[cls];
  return { id: uid++, cls, team, x, y, name, maxHp: Math.round(def.hp * hpMul), hp: Math.round(def.hp * hpMul),
    shield: 0, alive: true, status: [], cooldowns: [0, 0, 0], seed: rng() * 10, boss, animX: 0, animY: 0, flashUntil: 0 };
}
export function startMission(idx) {
  generation++;
  state.missionIdx = idx; state.mission = MISSIONS[idx]; state.screen = 'battle';
  state.units = []; state.round = 1; state.log = []; state.particles = []; state.floaters = []; state.projectiles = [];
  PLAYER_SQUAD.forEach((cls, i) => { const [x, y] = state.mission.player[i]; state.units.push(makeUnit(cls, 'player', x, y, HERO_NAMES[cls])); });
  state.mission.enemies.forEach((e, i) => state.units.push(makeUnit(e[0], 'enemy', e[1], e[2], e[3] || FOE_NAMES[i % FOE_NAMES.length], e[4] || 1, !!e[3])));
  state.order = initiativeOrder(state.units); state.orderIdx = 0;
  log(`${state.mission.name} — ${state.mission.objective === 'shrine' ? 'seize the Sun Shrine!' : 'rout the enemy!'}`);
  banner(state.mission.name.toUpperCase(), state.mission.brief.slice(0, 72) + '…', 2100);
  sfx.turn();
  beginActivation();
}
function activeUnit() { return state.units.find(u => u.id === state.activeId); }
function refreshOverlays() {
  const u = activeUnit();
  state.reachable = null; state.rangeTiles = null; state.pathPreview = null; state.aoePreview = null; state.forecastInfo = null;
  if (!u || !u.alive || state.screen !== 'battle') return;
  // Panel always shows the acting unit + its abilities; the hovered foe appears in the forecast.
  state.focusUnit = u;
  if (u.team === 'player' && state.phase === 'player' && !state.busy) {
    if (state.moveLeft > 0) state.reachable = reachableTiles(state.mission, state.units, u, state.moveLeft);
    const ab = CLASSES[u.cls].abilities[state.selectedAbility];
    if (ab && state.ap >= ab.ap && !u.cooldowns[state.selectedAbility])
      state.rangeTiles = tilesInRange(u.x, u.y, ab.range, ab.minRange)
        .filter(t => ab.range <= 1 || hasLineOfSight(state.mission, u, t));
    if (state.hover && state.reachable?.dist.has(key(state.hover.x, state.hover.y)))
      state.pathPreview = pathTo(state.reachable, u, state.hover.x, state.hover.y);
    updateHoverReadout(u, ab);
  }
}
function updateHoverReadout(u, ab) {
  if (!state.hover) { state.hoverInfo = ''; return; }
  const { x, y } = state.hover, ch = terrainAt(state.mission, x, y), def = TERRAIN[ch];
  const target = unitAt(state.units, x, y);
  state.hoverInfo = `${def.name}${def.cover ? ` · cover ${def.cover}%` : ''}${def.height ? ` · height ${def.height}` : ''}${def.hazard ? ` · burns ${def.hazard} HP` : ''}${def.pass ? ` · move cost ${def.cost}` : ' · impassable'}`;
  if (ab?.radius) state.aoePreview = tilesInRange(x, y, ab.radius).filter(t => Math.abs(t.x - x) + Math.abs(t.y - y) <= ab.radius);
  if (target && ab && ab.target === 'enemy' && target.team === 'enemy' && canTarget(u, ab, target)) {
    const f = forecast(state.mission, state.units, u, target, ab);
    state.forecastInfo = { ...f, ability: ab, target };
  }
}
function canTarget(attacker, ab, target) {
  const d = manhattan(attacker, target);
  if (d > ab.range || d < ab.minRange) return false;
  if (ab.target === 'enemy' && target.team === attacker.team) return false;
  if ((ab.target === 'ally') && target.team !== attacker.team) return false;
  if (ab.target === 'self' && target.id !== attacker.id) return false;
  if (d > 1 && !hasLineOfSight(state.mission, attacker, target)) return false;
  return true;
}
function beginActivation() {
  const gen = generation;
  while (state.orderIdx < state.order.length) {
    const u = state.units.find(v => v.id === state.order[state.orderIdx]);
    if (u && u.alive) break;
    state.orderIdx++;
  }
  if (state.orderIdx >= state.order.length) { // new round: re-roll initiative from speed
    state.round++; state.order = initiativeOrder(state.units); state.orderIdx = 0;
    log(`— Round ${state.round} —`); banner(`ROUND ${state.round}`, 'Turn order re-rolled by speed', 1100); sfx.turn();
    if (!state.order.length) return checkEnd();
    return beginActivation();
  }
  const u = state.units.find(v => v.id === state.order[state.orderIdx]);
  state.activeId = u.id; state.ap = 2; state.selectedAbility = 0;
  u.cooldowns = u.cooldowns.map(cd => Math.max(0, cd - 1));
  for (const ev of tickStatuses(u)) { log(ev.text); floater(u, ev.text.split(' ').slice(1).join(' '), '#ff7b00', 15); }
  if (!u.alive) { log(`${u.name} succumbs to their wounds!`); return endActivation(); }
  state.moveLeft = effectiveMove(u);
  state.phase = u.team === 'player' ? 'player' : 'enemy';
  if (hasStatus(u, 'stun')) {
    log(`${u.name} is stunned and loses the turn!`); banner('✦ STUNNED', `${u.name} loses this activation`, 1000);
    state.busy = true; refreshOverlays();
    setTimeout(() => { if (gen === generation) { state.busy = false; endActivation(); } }, 950);
    return;
  }
  if (u.team === 'player') { log(`${u.name}'s turn — ${state.ap} AP, move ${state.moveLeft}.`); sfx.select(); refreshOverlays(); }
  else { refreshOverlays(); setTimeout(() => { if (gen === generation) runEnemyTurn(u); }, 620); }
}
function endActivation() {
  if (checkEnd()) return;
  state.orderIdx++; beginActivation();
}
function checkEnd() {
  const players = state.units.filter(u => u.alive && u.team === 'player');
  const foes = state.units.filter(u => u.alive && u.team === 'enemy');
  const shrineWin = state.mission.objective === 'shrine' && players.some(u => terrainAt(state.mission, u.x, u.y) === 'S');
  if (foes.length === 0 || shrineWin) {
    state.screen = 'victory'; state.phase = 'over';
    state.stars = 1 + (state.round <= state.mission.par ? 1 : 0) + (players.length >= 5 ? 1 : 0);
    state.completed[state.missionIdx] = Math.max(state.completed[state.missionIdx] || 0, state.stars);
    state.unlocked = Math.max(state.unlocked, Math.min(MISSIONS.length - 1, state.missionIdx + 1));
    persist(); sfx.victory(); burst(640, 300, '#ffd60a', 70); burst(430, 380, '#57cc5e', 40);
    log(shrineWin ? 'The Sun Shrine is seized — victory!' : 'Enemy routed — victory!');
    return true;
  }
  if (players.length === 0) { state.screen = 'defeat'; state.phase = 'over'; sfx.defeat(); log('The squad has fallen.'); return true; }
  return false;
}
function floater(unit, text, color = '#ffffff', size = 21) {
  const { px, py } = tileCenter(unit.x, unit.y);
  state.floaters.push({ x: px + (rng() - 0.5) * 22, y: py - 44, text, color, size, born: performance.now() });
}
function burst(px, py, color, n = 22, speed = 1) {
  for (let i = 0; i < n; i++) { const a = rng() * Math.PI * 2, v = (0.4 + rng()) * speed;
    state.particles.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.7, r: 2 + rng() * 3.4, color, born: performance.now(), life: 950 + rng() * 750 }); }
}
async function animateMove(unit, path) {
  const gen = generation; state.busy = true; refreshOverlays();
  for (const step of path) {
    if (gen !== generation) return;
    const cost = tileInfo(state.mission, step.x, step.y).cost;
    unit.x = step.x; unit.y = step.y; state.moveLeft = Math.max(0, state.moveLeft - cost);
    sfx.move(); await sleep(105);
  }
  const tile = tileInfo(state.mission, unit.x, unit.y);
  if (tile.hazard && unit.alive) {
    const r = dealDamage(unit, tile.hazard);
    floater(unit, `-${tile.hazard} LAVA`, '#ff7b00'); burst(...Object.values(tileCenter(unit.x, unit.y)), '#ff7b00', 26);
    log(`${unit.name} crosses lava and burns for ${tile.hazard}.`); sfx.boom();
    if (r.died) log(`${unit.name} is consumed by the lava!`);
  }
  state.busy = false; refreshOverlays();
}
function strikeFx(attacker, target, ab) {
  const a = tileCenter(attacker.x, attacker.y), b = tileCenter(target.x, target.y);
  const ranged = manhattan(attacker, target) > 1;
  if (ranged) { state.projectiles.push({ x0: a.px + 14, y0: a.py - 30, x1: b.px, y1: b.py - 18, arc: 46, color: CLASSES[attacker.cls].accent, born: performance.now(), dur: 300 });
    (ab.kind === 'aoe' || attacker.cls.includes('sage') || attacker.cls === 'hexer' ? sfx.magic : sfx.bow)(); }
  else { attacker.animX = Math.sign(target.x - attacker.x) * 13; attacker.animY = Math.sign(target.y - attacker.y) * 8; sfx.sword(); }
}
async function useAbility(attacker, abilityIndex, targetUnit, targetTile) {
  const ab = CLASSES[attacker.cls].abilities[abilityIndex];
  const gen = generation; state.busy = true; refreshOverlays();
  state.ap -= ab.ap; attacker.cooldowns[abilityIndex] = ab.cd;
  log(`${attacker.name} uses ${ab.name}${targetUnit ? ' on ' + targetUnit.name : ''}.`);
  const targets = [];
  if (ab.kind === 'aoe') {
    const c = targetTile || targetUnit;
    for (const u of state.units) if (u.alive && u.team !== attacker.team && Math.abs(u.x - c.x) + Math.abs(u.y - c.y) <= ab.radius) targets.push(u);
    const ctr = tileCenter(c.x, c.y);
    state.projectiles.push({ x0: tileCenter(attacker.x, attacker.y).px, y0: tileCenter(attacker.x, attacker.y).py - 34, x1: ctr.px, y1: ctr.py, arc: 80, color: '#ffb703', born: performance.now(), dur: 340 });
    await sleep(340); if (gen !== generation) return;
    burst(ctr.px, ctr.py, '#ff7b00', 52, 1.7); burst(ctr.px, ctr.py, '#ffd60a', 30, 1.1);
    state.shakeUntil = performance.now() + 260; sfx.boom();
    if (!targets.length) log('The blast catches no one.');
  } else if (targetUnit) targets.push(targetUnit);
  if (ab.kind === 'chain' && targetUnit) {
    const second = state.units.filter(u => u.alive && u.team !== attacker.team && u.id !== targetUnit.id && manhattan(u, targetUnit) <= 2)
      .sort((a, b) => manhattan(a, targetUnit) - manhattan(b, targetUnit))[0];
    if (second) { targets.push(second); log(`Lightning arcs to ${second.name}!`); }
  }
  for (const target of targets) {
    if (!target.alive) continue;
    strikeFx(attacker, target, ab);
    await sleep(manhattan(attacker, target) > 1 ? 300 : 190);
    if (gen !== generation) return;
    if (ab.kind === 'heal') {
      const healed = Math.min(ab.heal, target.maxHp - target.hp); target.hp += healed;
      target.status = target.status.filter(s => s.id !== 'burn' && s.id !== 'poison');
      floater(target, `+${healed} HP`, '#57cc5e'); burst(...Object.values(tileCenter(target.x, target.y)), '#57cc5e', 24, 0.7);
      log(`${target.name} healed ${healed} and cleansed.`); sfx.heal();
    } else if (ab.kind === 'shield' || ab.kind === 'buff') {
      target.shield += ab.heal; if (ab.status) applyStatus(target, ab.status);
      floater(target, `⛨ +${ab.heal}`, '#4cc9f0'); burst(...Object.values(tileCenter(target.x, target.y)), '#4cc9f0', 22, 0.7);
      log(`${target.name} gains a ${ab.heal}-point shield${ab.status ? ' and ' + STATUS[ab.status].name : ''}.`); sfx.heal();
    } else {
      const f = forecast(state.mission, state.units, attacker, target, ab);
      const roll = rng() * 100;
      if (roll > f.hit) {
        floater(target, 'MISS', '#cbbf9f', 19);
        log(`${target.name} dodges! (${f.hit}% hit${f.reasons.length ? ' — ' + f.reasons.join(', ') : ''})`); sfx.miss();
      } else {
        const crit = rng() * 100 < f.crit;
        const dmg = crit ? Math.round(f.dmg * 1.6) : f.dmg;
        const r = dealDamage(target, dmg); target.flashUntil = performance.now() + 240;
        floater(target, crit ? `-${dmg} CRIT!` : `-${dmg}`, crit ? '#ffd60a' : '#ff8fa3', crit ? 27 : 22);
        burst(...Object.values(tileCenter(target.x, target.y)), crit ? '#ffd60a' : '#ef476f', crit ? 36 : 22);
        if (crit) state.shakeUntil = performance.now() + 200;
        log(`${target.name} takes ${dmg}${crit ? ' CRITICAL' : ''}${r.absorbed ? ` (${r.absorbed} absorbed by shield)` : ''}.`);
        sfx.hurt();
        if (ab.status && target.alive) { applyStatus(target, ab.status); floater(target, `${STATUS[ab.status].icon} ${STATUS[ab.status].name}`, STATUS[ab.status].color, 16);
          log(`${target.name} is ${STATUS[ab.status].name.toLowerCase()}.`); }
        if (ab.kind === 'drain' && attacker.alive) { const got = Math.ceil(dmg / 2); attacker.hp = Math.min(attacker.maxHp, attacker.hp + got); floater(attacker, `+${got}`, '#57cc5e', 17); }
        if (r.died) { log(`☠ ${target.name} falls!`); floater(target, '☠ FALLEN', '#ffffff', 20);
          burst(...Object.values(tileCenter(target.x, target.y)), '#adb5bd', 34); sfx.death(); }
      }
    }
  }
  await sleep(240);
  state.busy = false;
  if (checkEnd()) return;
  if (attacker.team === 'player' && state.ap <= 0) return endActivation();
  refreshOverlays();
}
async function runEnemyTurn(enemy) {
  const gen = generation;
  const plan = planEnemyTurn(state.mission, state.units, enemy);
  if (plan.abilityIndex < 0) log(describePlan(enemy, plan, state.units));
  const reach = reachableTiles(state.mission, state.units, enemy, effectiveMove(enemy));
  const path = pathTo(reach, enemy, plan.moveTo.x, plan.moveTo.y);
  if (path.length) await animateMove(enemy, path);
  if (gen !== generation || checkEnd()) return;
  if (plan.abilityIndex >= 0 && enemy.alive) {
    const target = state.units.find(u => u.id === plan.targetId);
    if (target && (target.alive || plan.targetTile)) await useAbility(enemy, plan.abilityIndex, target, plan.targetTile);
    if (gen !== generation) return;
  }
  await sleep(260);
  if (gen === generation && state.screen === 'battle') endActivation();
}
// ---------- input ----------
function boardTileFromEvent(ev) {
  const r = canvas.getBoundingClientRect();
  const mx = (ev.clientX - r.left) * VIEW_W / r.width, my = (ev.clientY - r.top) * VIEW_H / r.height;
  const x = Math.floor((mx - BOARD.x) / BOARD.tile), y = Math.floor((my - BOARD.y) / BOARD.tile);
  return { mx, my, tile: (x >= 0 && y >= 0 && x < GRID_W && y < GRID_H) ? { x, y } : null };
}
canvas.addEventListener('pointermove', ev => {
  const { tile } = boardTileFromEvent(ev);
  state.hover = tile; refreshOverlays();
});
canvas.addEventListener('pointerdown', async ev => {
  initAudio();
  const { mx, my, tile } = boardTileFromEvent(ev);
  if (state.screen === 'help') { state.screen = state.units.length ? 'battle' : 'campaign'; return; }
  if (state.screen === 'campaign') {
    for (let i = 0; i < MISSIONS.length; i++) {
      const x = 44 + (i % 3) * 408, y = 186 + Math.floor(i / 3) * 196;
      if (mx >= x && mx <= x + 384 && my >= y && my <= y + 178 && i <= state.unlocked) return startMission(i);
    }
    return;
  }
  if (state.screen === 'victory' || state.screen === 'defeat') {
    if (state.screen === 'victory' && state.missionIdx < MISSIONS.length - 1) startMission(state.missionIdx + 1);
    else state.screen = 'campaign';
    return;
  }
  const u = activeUnit();
  if (!u || u.team !== 'player' || state.busy || state.phase !== 'player') return;
  // ability cards
  if (mx >= 882 && mx <= 1248 && my >= 268 && my < 268 + 3 * 62) {
    const i = Math.floor((my - 268) / 62);
    if (i >= 0 && i < 3) { state.selectedAbility = i; sfx.select(); refreshOverlays(); }
    return;
  }
  if (!tile) return;
  await confirmTile(tile);
});
async function confirmTile(tile) {
  const u = activeUnit(); if (!u || state.busy) return;
  const ab = CLASSES[u.cls].abilities[state.selectedAbility];
  const target = unitAt(state.units, tile.x, tile.y);
  const usable = state.ap >= ab.ap && !u.cooldowns[state.selectedAbility];
  if (usable && ab.kind === 'aoe' && manhattan(u, tile) <= ab.range && manhattan(u, tile) >= ab.minRange
      && (ab.range <= 1 || hasLineOfSight(state.mission, u, tile))) {
    return useAbility(u, state.selectedAbility, target, tile);
  }
  if (usable && target && target.id !== u.id && canTarget(u, ab, target)) return useAbility(u, state.selectedAbility, target, tile);
  if (usable && ab.target === 'self' && target?.id === u.id) return useAbility(u, state.selectedAbility, u, tile);
  if (state.reachable?.dist.has(key(tile.x, tile.y)) && !(tile.x === u.x && tile.y === u.y)) {
    const path = pathTo(state.reachable, u, tile.x, tile.y);
    await animateMove(u, path);
    if (checkEnd()) return;
    if (state.moveLeft <= 0 && state.ap <= 0) endActivation(); else refreshOverlays();
    return;
  }
  if (target) { state.focusUnit = target; log(`${target.name} — ${CLASSES[target.cls].name}, HP ${target.hp}/${target.maxHp}.`); }
}
window.addEventListener('keydown', async ev => {
  initAudio();
  const k = ev.key.toLowerCase();
  if (k === 'm') { log(toggleMute() ? 'Sound muted.' : 'Sound on.'); return; }
  if (k === 'h') { state.screen = state.screen === 'help' ? (state.units.length ? 'battle' : 'campaign') : 'help'; return; }
  if (state.screen === 'campaign') { const n = Number(k); if (n >= 1 && n <= 6 && n - 1 <= state.unlocked) startMission(n - 1); return; }
  if (state.screen === 'victory' || state.screen === 'defeat') {
    if (k === 'r') startMission(state.missionIdx);
    else if (k === 'c') state.screen = 'campaign';
    else if (k === 'enter' || k === ' ') { if (state.screen === 'victory' && state.missionIdx < 5) startMission(state.missionIdx + 1); else state.screen = 'campaign'; }
    return;
  }
  if (k === 'r') return startMission(state.missionIdx);
  if (k === 'c') { state.screen = 'campaign'; return; }
  const u = activeUnit();
  if (!u || u.team !== 'player' || state.busy) return;
  if (['1', '2', '3'].includes(k)) { state.selectedAbility = Number(k) - 1; sfx.select(); refreshOverlays(); }
  else if (k === ' ' || k === 'enter' && !state.hover) { ev.preventDefault(); endActivation(); }
  else if (k === 'tab') { ev.preventDefault(); const heroes = state.units.filter(v => v.alive && v.team === 'player');
    const i = heroes.indexOf(state.focusUnit); state.focusUnit = heroes[(i + 1) % heroes.length];
    state.hover = { x: state.focusUnit.x, y: state.focusUnit.y }; refreshOverlays(); }
  else if (k.startsWith('arrow') || ['w', 'a', 's', 'd'].includes(k)) {
    ev.preventDefault();
    const cur = state.hover || { x: u.x, y: u.y };
    const d = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] }[k];
    state.hover = { x: Math.max(0, Math.min(GRID_W - 1, cur.x + d[0])), y: Math.max(0, Math.min(GRID_H - 1, cur.y + d[1])) };
    refreshOverlays();
  }
  else if (k === 'enter' && state.hover) await confirmTile(state.hover);
  else if (k === 'escape') { state.selectedAbility = 0; refreshOverlays(); }
});
// ---------- screenshot scenes (real renders of live game state) ----------
function wound(cls, hp, statuses = []) { const u = state.units.find(v => v.cls === cls && v.alive); if (u) { u.hp = hp; u.status = statuses.map(id => ({ id, turns: STATUS[id].turns })); } return u; }
function place(cls, team, x, y) { const u = state.units.find(v => v.cls === cls && v.team === team); if (u) { u.x = x; u.y = y; } return u; }
function setupShot(n) {
  generation++;
  if (n === 2) { state.screen = 'campaign'; state.unlocked = 5; state.completed = { 0: 3, 1: 2, 2: 3 }; return; }
  if (n === 1) { // COVER: densest mid-battle — Emberfall Crossing, round 4
    startMission(3); generation++;
    state.round = 4; state.busy = false;
    place('knight', 'player', 6, 5); place('rogue', 'player', 7, 4); place('lancer', 'player', 6, 7);
    place('sage', 'player', 5, 5); place('ranger', 'player', 4, 3); place('cleric', 'player', 4, 7);
    place('brute', 'enemy', 8, 5); place('stalker', 'enemy', 8, 4); place('hexer', 'enemy', 10, 5);
    const st2 = state.units.filter(u => u.cls === 'stalker')[1]; if (st2) { st2.x = 8; st2.y = 7; }
    const aa = state.units.filter(u => u.cls === 'asharcher'); aa[0].x = 11; aa[0].y = 3; aa[1].x = 11; aa[1].y = 8;
    place('acolyte', 'enemy', 10, 7);
    wound('knight', 24); wound('brute', 31, ['burn']); wound('rogue', 17, ['poison']); wound('hexer', 15);
    const sage = state.units.find(u => u.cls === 'sage');
    state.activeId = sage.id; state.phase = 'player'; state.ap = 2; state.moveLeft = 4; state.selectedAbility = 1;
    state.order = initiativeOrder(state.units); state.orderIdx = state.order.indexOf(sage.id);
    state.hover = { x: 8, y: 5 };
    state.log = ['Wren Longshot hits Ash Archer for 11.', 'Bram Radiant Arc — 2 foes burning!', 'Nyx Twin Fangs CRIT 18 on Cinder Brute.', 'Mira Mending Wave heals Bram +16.', 'Kael readies Meteor Bloom…'];
    const now = performance.now();
    const brute = state.units.find(u => u.cls === 'brute');
    state.floaters = [
      { ...tileCenter(8, 5), x: tileCenter(8, 5).px, y: tileCenter(8, 5).py - 52, text: '-18 CRIT!', color: '#ffd60a', size: 27, born: now - 150 },
      { x: tileCenter(11, 3).px, y: tileCenter(11, 3).py - 52, text: '-11', color: '#ff8fa3', size: 22, born: now - 350 },
      { x: tileCenter(6, 5).px, y: tileCenter(6, 5).py - 52, text: '+16 HP', color: '#57cc5e', size: 21, born: now - 250 },
      { x: tileCenter(8, 4).px, y: tileCenter(8, 4).py - 52, text: '♨ Burning', color: '#ff7b00', size: 16, born: now - 450 }];
    state.projectiles = [{ x0: tileCenter(4, 3).px + 14, y0: tileCenter(4, 3).py - 30, x1: tileCenter(11, 3).px, y1: tileCenter(11, 3).py - 18, arc: 60, color: '#eaffb0', born: now - 170, dur: 300 }];
    burst(tileCenter(8, 5).px, tileCenter(8, 5).py - 10, '#ff7b00', 34, 1.3);
    burst(tileCenter(6, 5).px, tileCenter(6, 5).py - 10, '#57cc5e', 20, 0.7);
    banner('', '', 0); state.banner = null;
    refreshOverlays();
    // forecast for the meteor on the brute
    const ab = CLASSES.sage.abilities[1];
    state.forecastInfo = { ...forecast(state.mission, state.units, sage, brute, ab), ability: ab, target: brute };
    return;
  }
  if (n === 3) { // shrine mission, ranger forecast + path preview
    startMission(1); generation++;
    state.round = 3; state.busy = false;
    place('ranger', 'player', 5, 4); place('knight', 'player', 6, 5); place('lancer', 'player', 5, 7);
    place('sage', 'player', 3, 6); place('rogue', 'player', 6, 3); place('cleric', 'player', 3, 4);
    place('brute', 'enemy', 9, 5);
    wound('knight', 29); wound('stalker', 19, ['slow']);
    const ranger = state.units.find(u => u.cls === 'ranger');
    const foe = state.units.find(u => u.cls === 'brute');
    state.activeId = ranger.id; state.phase = 'player'; state.ap = 2; state.moveLeft = 5; state.selectedAbility = 0;
    state.order = initiativeOrder(state.units); state.orderIdx = state.order.indexOf(ranger.id);
    state.hover = { x: foe.x, y: foe.y };
    state.log = ['Torin Chain Lightning arcs to Thorn Stalker!', 'Mira shields Bram ⛨ +16.', 'Wren takes the ridge — high ground +8%.'];
    const now3 = performance.now();
    state.floaters = [{ x: tileCenter(9, 5).px, y: tileCenter(9, 5).py - 52, text: 'MISS — cover!', color: '#cbbf9f', size: 17, born: now3 - 200 },
      { x: tileCenter(6, 5).px, y: tileCenter(6, 5).py - 52, text: '⛨ +16', color: '#4cc9f0', size: 19, born: now3 - 300 }];
    state.banner = null; refreshOverlays();
    if (state.reachable) state.pathPreview = pathTo(state.reachable, ranger, 6, 4);
    return;
  }
  if (n === 4) { // victory screen after the final mission
    startMission(5); generation++;
    state.round = 8; state.stars = 3; state.screen = 'victory'; state.phase = 'over';
    for (const u of state.units) if (u.team === 'enemy') u.alive = false;
    wound('knight', 21); wound('rogue', 12);
    state.banner = null;
    return;
  }
}
function frame(t) {
  for (const u of state.units) { u.animX *= 0.82; u.animY *= 0.82; }
  state.particles = state.particles.filter(p => t - p.born < p.life);
  state.floaters = state.floaters.filter(f => t - f.born < 2200);
  state.projectiles = state.projectiles.filter(p => t - p.born < p.dur + 60);
  if (state.screen === 'campaign' || (state.screen === 'help' && !state.units.length)) drawCampaign(ctx, state, t);
  else drawBattle(ctx, state, t);
  requestAnimationFrame(frame);
}
const shot = Number(params.get('shot'));
if (shot >= 1 && shot <= 4) setupShot(shot);
requestAnimationFrame(frame);
setTimeout(() => { window.__shotReady = true; }, 450);
window.__emberfall = { state, startMission, MISSIONS, CLASSES };
