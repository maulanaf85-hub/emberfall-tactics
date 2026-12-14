// Enemy AI: scores every reachable tile x ability x target with the real combat forecast,
// prefers kills, wounded targets, cover and high ground, heals allies, avoids lava.
import { CLASSES } from './config.js';
import { reachableTiles, hasLineOfSight, manhattan, tileInfo } from './pathfinding.js';
import { forecast, effectiveMove, hasStatus } from './combat.js';
export function planEnemyTurn(mission, units, enemy) {
  const cls = CLASSES[enemy.cls];
  const reach = reachableTiles(mission, units, enemy, effectiveMove(enemy));
  const foes = units.filter(u => u.alive && u.team === 'player');
  const allies = units.filter(u => u.alive && u.team === 'enemy');
  let best = null;
  const consider = (score, plan) => { if (!best || score > best.score) best = { score, ...plan }; };
  for (const [k, cost] of reach.dist) {
    const [x, y] = k.split(',').map(Number);
    const tile = tileInfo(mission, x, y);
    const ghost = { ...enemy, x, y };
    let tileScore = tile.cover * 0.35 + tile.height * 7 - cost * 0.6;
    if (tile.hazard) tileScore -= 45;
    const nearest = Math.min(...foes.map(f => manhattan(ghost, f)));
    tileScore -= nearest * 2.2; // close the distance when nothing is in range
    // Offensive abilities against every foe in range with line of sight.
    cls.abilities.forEach((ab, ai) => {
      if (enemy.cooldowns[ai] > 0 || ab.ap > 2) return;
      if (ab.target === 'enemy' && ab.dmg) {
        for (const foe of foes) {
          const d = manhattan(ghost, foe);
          if (d > ab.range || d < ab.minRange || !hasLineOfSight(mission, ghost, foe)) continue;
          const f = forecast(mission, units, ghost, foe, ab);
          let s = tileScore + f.dmg * (f.hit / 100) * 6 + (f.lethal ? 260 : 0)
            + (1 - foe.hp / foe.maxHp) * 55 + (ab.status ? 26 : 0) + (f.flank ? 30 : 0)
            - (ab.ap === 2 ? 18 : 0) + (ab.kind === 'aoe' ? 34 : 0);
          if (foe.cls === 'cleric' || foe.cls === 'sage') s += 22; // focus supports
          consider(s, { moveTo: { x, y }, abilityIndex: ai, targetId: foe.id, targetTile: { x: foe.x, y: foe.y } });
        }
      }
      if (ab.kind === 'heal' && ab.target === 'ally') {
        for (const ally of allies) {
          if (ally.hp > ally.maxHp * 0.62) continue;
          if (manhattan(ghost, ally) > ab.range) continue;
          consider(tileScore + (ally.maxHp - ally.hp) * 5 + 60,
            { moveTo: { x, y }, abilityIndex: ai, targetId: ally.id, targetTile: { x: ally.x, y: ally.y } });
        }
      }
      if (ab.target === 'self' && enemy.hp < enemy.maxHp * 0.6) {
        consider(tileScore + 70, { moveTo: { x, y }, abilityIndex: ai, targetId: enemy.id, targetTile: { x, y } });
      }
    });
    consider(tileScore - 40, { moveTo: { x, y }, abilityIndex: -1, targetId: null, targetTile: null });
  }
  if (hasStatus(enemy, 'stun')) return { moveTo: { x: enemy.x, y: enemy.y }, abilityIndex: -1, stunned: true };
  return best || { moveTo: { x: enemy.x, y: enemy.y }, abilityIndex: -1 };
}
export function describePlan(enemy, plan, units) {
  const target = units.find(u => u.id === plan.targetId);
  const ab = plan.abilityIndex >= 0 ? CLASSES[enemy.cls].abilities[plan.abilityIndex] : null;
  if (plan.stunned) return `${enemy.name} is stunned and loses its turn.`;
  if (ab && target) return `${enemy.name} uses ${ab.name} on ${target.name}.`;
  return `${enemy.name} advances to a better position.`;
}
