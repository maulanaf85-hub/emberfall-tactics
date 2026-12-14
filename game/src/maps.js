// Six hand-built campaign missions: 16x11 grids, distinct terrain puzzles and enemy factions.
export const GRID_W = 16, GRID_H = 11;
export const MISSIONS = [
  { name: '1 · Ashes at Dawn', faction: 'cinder', objective: 'rout', par: 6,
    brief: 'The Cinder Horde torched the border village. Rout them in the ember grass — use the forest for cover, the ridge for range.',
    rows: [
      'gggg..ffff..gggg','gg....ffff....gg','..hh..f..f..hh..','..hh....rr....h.','....gg..rr..gg..',
      '.ff.gg......ggff','.ff....hhhh....f','....gg.hhhh.gg..','..rr....~~....rr','..rr..gg~~gg..rr','gggg..gg~~gg..gg'],
    player: [[1,9],[2,10],[0,8],[1,7],[3,9],[0,10]],
    enemies: [['brute',13,2],['asharcher',14,1],['asharcher',12,4],['stalker',11,7],['brute',14,8],['acolyte',13,5]] },
  { name: '2 · The Drowned Bridge', faction: 'thorn', objective: 'shrine', par: 7,
    brief: 'Seize the Sun Shrine across the river. The bridge is a kill-zone: shallows flank it, but Thornwild stalkers guard both banks.',
    rows: [
      'ggg..wwBBBww..gg','gg...wwBBBww...g','..ff.wwBBBww.ff.','..ff.wwBBBww.ff.','....~wwBBBww~...',
      '.hh.~wwBSBww~.hh','.hh.~wwBBBww~.hh','....~wwBBBww~...','..rr.wwBBBww.rr.','..rr.wwBBBww.rr.','ggg..wwBBBww..gg'],
    player: [[1,5],[2,4],[0,6],[1,8],[3,5],[0,3]],
    enemies: [['stalker',13,3],['stalker',13,7],['acolyte',14,5],['asharcher',12,1],['asharcher',12,9],['brute',12,5],['stalker',12,2]] },
  { name: '3 · Ruins of the Choir', faction: 'void', objective: 'rout', par: 7,
    brief: 'Void Hexers sing in the broken ruins. Ruin cover blunts their needles — close fast, chain lightning through the choir.',
    rows: [
      'rr..rr..##..rr.r','r....r..##..r..r','..hh....##....hh','..hh.rr....rr.hh','....rr..hh..rr..',
      '.ff....hhhh....f','.ff.rr.hhhh.rr.f','....rr......rr..','..hh....##....hh','..hh.rr.##.rr.hh','rr....r.##..r..r'],
    player: [[1,9],[2,10],[0,8],[1,7],[3,9],[0,10]],
    enemies: [['hexer',13,2],['hexer',14,8],['revenant',12,5],['revenant',11,3],['stalker',10,7],['acolyte',14,5],['hexer',12,9]] },
  { name: '4 · Emberfall Crossing', faction: 'cinder', objective: 'rout', par: 8,
    brief: 'Lava splits the crossing. Every ford is watched by Ash Archers — shield the lancer, burn the brute, own the high ridge.',
    rows: [
      'hhh..LL....ffff.','hh...LL..rr.ffff','..gg.LL..rr...f.','..gg..LL....hh..','....rr.LL.hh....',
      '.ff.rr..BB..rrff','.ff....LL....rr.','....hh.LL.rr....','..gg.hh.LL...gg.','..gg....LL.ff.gg','gggg..LL...ffggg'],
    player: [[1,5],[2,4],[0,6],[1,8],[3,5],[0,3]],
    enemies: [['brute',12,5],['asharcher',13,2],['asharcher',13,8],['hexer',14,5],['stalker',11,3],['stalker',11,7],['acolyte',14,3],['brute',12,9]] },
  { name: '5 · Thornwild Ambush', faction: 'thorn', objective: 'shrine', par: 8,
    brief: 'The forest itself fights. Reach the shrine grove before the ambush closes — poison and roots punish a slow advance.',
    rows: [
      'ffff..gggg..ffff','fff....hh....fff','ff..rr.hhhh.rrff','f...rr......rr.f','.gg....ffff...gg',
      '.gg.ff.fSSf.ffgg','....ff.ffff..gg.','..hh...gggg..hh.','..hh.rr....rr.hh','.ff..rr.ff.rr.ff','ffff....ff...fff'],
    player: [[1,9],[2,10],[0,8],[1,7],[3,9],[0,10]],
    enemies: [['stalker',7,2],['stalker',9,8],['acolyte',13,5],['stalker',12,2],['stalker',12,8],['hexer',14,5],['brute',10,5],['acolyte',13,1]] },
  { name: '6 · The Last Banner', faction: 'void', objective: 'rout', par: 9,
    brief: 'All three enemy factions converge on the obsidian gate. Break the Revenant Warlord and the Emberfall ends at dawn.',
    rows: [
      '##..hh..LL..hh##','#....h..LL..h..#','..rr....BB....rr','..rr.ff.BB.ff.rr','....ff..LL..ff..',
      '.hh....HSSH....h','.hh.rr..LL..rr.h','....rr..BB..rr..','..ff....BB....ff','..ff.hh.LL.hh.ff','gggg.hh.LL.hhggg'],
    player: [[1,9],[2,10],[0,8],[1,7],[3,9],[0,10]],
    enemies: [['revenant',12,5,'WARLORD',1.9],['hexer',14,2],['hexer',14,8],['brute',11,3],['brute',11,7],['asharcher',13,1],['asharcher',13,9],['acolyte',14,5],['stalker',10,5]] },
];
export function terrainAt(mission, x, y) {
  if (x < 0 || y < 0 || x >= GRID_W || y >= GRID_H) return '#';
  return mission.rows[y][x];
}
