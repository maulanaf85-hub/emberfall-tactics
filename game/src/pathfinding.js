// Grid movement: Dijkstra reachable-set with terrain costs, A* paths, Bresenham line-of-sight.
import { TERRAIN } from './config.js';
import { GRID_W, GRID_H, terrainAt } from './maps.js';
export const key = (x, y) => x + ',' + y;
export const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export function tileInfo(mission, x, y) { return TERRAIN[terrainAt(mission, x, y)]; }
export function unitAt(units, x, y) { return units.find(u => u.alive && u.x === x && u.y === y); }
function neighbours(x, y) { return [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]; }
// Dijkstra from a unit: every tile it can reach this activation, with cost and parent for path preview.
export function reachableTiles(mission, units, unit, movePoints) {
  const dist = new Map([[key(unit.x, unit.y), 0]]), parent = new Map();
  const queue = [[0, unit.x, unit.y]];
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0]);
    const [d, x, y] = queue.shift();
    if (d > dist.get(key(x, y))) continue;
    for (const [nx, ny] of neighbours(x, y)) {
      if (nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H) continue;
      const t = tileInfo(mission, nx, ny);
      if (!t.pass) continue;
      const occ = unitAt(units, nx, ny);
      if (occ && occ.id !== unit.id) continue; // units block movement: positioning matters
      const nd = d + t.cost;
      if (nd <= movePoints && nd < (dist.get(key(nx, ny)) ?? Infinity)) {
        dist.set(key(nx, ny), nd); parent.set(key(nx, ny), key(x, y)); queue.push([nd, nx, ny]);
      }
    }
  }
  return { dist, parent };
}
export function pathTo(reach, unit, tx, ty) {
  const path = []; let k = key(tx, ty);
  if (!reach.dist.has(k)) return path;
  while (k && k !== key(unit.x, unit.y)) { const [x, y] = k.split(',').map(Number); path.unshift({ x, y }); k = reach.parent.get(k); }
  return path;
}
// A* used by the enemy AI to plan multi-turn approaches around walls, water and lava.
export function astarPath(mission, units, from, to, ignoreId) {
  const open = [{ x: from.x, y: from.y, g: 0, f: manhattan(from, to), parent: null }];
  const seen = new Map([[key(from.x, from.y), 0]]);
  while (open.length) {
    open.sort((a, b) => a.f - b.f);
    const cur = open.shift();
    if (cur.x === to.x && cur.y === to.y) {
      const path = []; let n = cur;
      while (n.parent) { path.unshift({ x: n.x, y: n.y }); n = n.parent; }
      return path;
    }
    for (const [nx, ny] of neighbours(cur.x, cur.y)) {
      if (nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H) continue;
      const t = tileInfo(mission, nx, ny);
      if (!t.pass) continue;
      const occ = unitAt(units, nx, ny);
      if (occ && occ.id !== ignoreId && !(nx === to.x && ny === to.y)) continue;
      const g = cur.g + t.cost + (t.hazard ? 3 : 0);
      if (g < (seen.get(key(nx, ny)) ?? Infinity)) {
        seen.set(key(nx, ny), g);
        open.push({ x: nx, y: ny, g, f: g + manhattan({ x: nx, y: ny }, to), parent: cur });
      }
    }
  }
  return [];
}
// Walls and sky peaks block sight; forest and ruins grant cover instead (see combat.js).
export function hasLineOfSight(mission, a, b) {
  let x0 = a.x, y0 = a.y; const x1 = b.x, y1 = b.y;
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy, guard = 0;
  while (!(x0 === x1 && y0 === y1) && guard++ < 64) {
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x0 += sx; }
    if (e2 < dx) { err += dx; y0 += sy; }
    if (x0 === x1 && y0 === y1) break;
    const ch = terrainAt(mission, x0, y0);
    if (ch === '#' || ch === 'H') return false;
  }
  return true;
}
export function tilesInRange(cx, cy, range, minRange = 0) {
  const out = [];
  for (let y = 0; y < GRID_H; y++) for (let x = 0; x < GRID_W; x++) {
    const d = Math.abs(x - cx) + Math.abs(y - cy);
    if (d <= range && d >= minRange) out.push({ x, y, d });
  }
  return out;
}
