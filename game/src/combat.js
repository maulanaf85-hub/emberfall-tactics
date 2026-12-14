// Combat maths: hit chance with cover/height/flanking, damage preview, status effects.
import { CLASSES, STATUS } from './config.js';
import { tileInfo, manhattan } from './pathfinding.js';
export function hasStatus(unit, id) { return unit.status.some(s => s.id === id); }
export function effectiveMove(unit) {
  let m = CLASSES[unit.cls].move;
  if (hasStatus(unit, 'slow')) m = Math.max(1, m - 2);
  if (hasStatus(unit, 'freeze')) m = 1;
  if (hasStatus(unit, 'haste')) m += 2;
  return m;
}
export function flankedBy(units, target, attacker) {
  // Flanked when another living ally of the attacker stands adjacent to the target.
  return units.some(u => u.alive && u.team === attacker.team && u.id !== attacker.id && manhattan(u, target) === 1);
}
export function forecast(mission, units, attacker, target, ability) {
  const aTile = tileInfo(mission, attacker.x, attacker.y);
  const tTile = tileInfo(mission, target.x, target.y);
  const reasons = [];
  let hit = ability.hit;
  const heightDiff = aTile.height - tTile.height;
  if (heightDiff > 0) { hit += 8 * heightDiff; reasons.push(`high ground +${8 * heightDiff}%`); }
  if (heightDiff < 0) { hit += 6 * heightDiff; reasons.push(`shooting uphill ${6 * heightDiff}%`); }
  if (tTile.cover && manhattan(attacker, target) > 1) { hit -= tTile.cover; reasons.push(`${tTile.name} cover −${tTile.cover}%`); }
  const flank = flankedBy(units, target, attacker);
  if (flank) { hit += 15; reasons.push('flanked +15%'); }
  if (hasStatus(attacker, 'weaken')) reasons.push('weakened −30% dmg');
  let dmg = ability.dmg + Math.max(0, heightDiff) * 2;
  if (hasStatus(attacker, 'weaken')) dmg = Math.round(dmg * 0.7);
  dmg = Math.max(1, dmg - CLASSES[target.cls].armor);
  const crit = (ability.crit || 10) + (flank ? 20 : 0);
  hit = Math.max(25, Math.min(99, hit));
  return { hit, dmg, crit, flank, reasons, lethal: dmg >= target.hp + target.shield };
}
export function applyStatus(unit, id) {
  if (!id || !STATUS[id]) return null;
  const ex = unit.status.find(s => s.id === id);
  if (ex) ex.turns = Math.max(ex.turns, STATUS[id].turns);
  else unit.status.push({ id, turns: STATUS[id].turns });
  return STATUS[id];
}
// Returns log lines; mutates hp/shield. Shield absorbs first.
export function dealDamage(unit, amount) {
  let left = amount, absorbed = 0;
  if (unit.shield > 0) { absorbed = Math.min(unit.shield, left); unit.shield -= absorbed; left -= absorbed; }
  unit.hp -= left;
  if (unit.hp <= 0) { unit.hp = 0; unit.alive = false; }
  return { absorbed, hpLost: left, died: !unit.alive };
}
export function tickStatuses(unit) {
  const events = [];
  for (const s of [...unit.status]) {
    const def = STATUS[s.id];
    if (def.tick) {
      if (def.tick > 0) { const r = dealDamage(unit, def.tick); events.push({ text: `${unit.name} ${def.name.toLowerCase()} −${def.tick} HP`, died: r.died }); }
      else { unit.hp = Math.min(unit.maxHp, unit.hp - def.tick); events.push({ text: `${unit.name} regenerates +${-def.tick} HP` }); }
    }
    s.turns--;
    if (s.turns <= 0) unit.status = unit.status.filter(x => x !== s);
  }
  return events;
}
export function initiativeOrder(units) {
  // Speed decides activation order each round; ties break to the player, then name.
  return units.filter(u => u.alive)
    .sort((a, b) => CLASSES[b.cls].speed - CLASSES[a.cls].speed || (a.team === b.team ? a.name.localeCompare(b.name) : a.team === 'player' ? -1 : 1))
    .map(u => u.id);
}
