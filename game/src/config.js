// Emberfall Tactics — data tables: 4 factions, 12 unit classes, 36 abilities, 9 terrain types.
export const FACTIONS = {
  covenant: { name: 'Ember Covenant', color: '#ffb347', dark: '#8a4b12', banner: '☀' },
  cinder:   { name: 'Cinder Horde',   color: '#ff5a4e', dark: '#7c1d16', banner: '♨' },
  thorn:    { name: 'Thornwild Court',color: '#7ee081', dark: '#1e5c2e', banner: '♣' },
  void:     { name: 'Void Choir',     color: '#b78bff', dark: '#3d1e73', banner: '☾' },
};
export const TERRAIN = {
  '.': { name: 'Ashen Plain', cost: 1, cover: 0, height: 0, pass: true,  base: '#4a4238', top: '#5d5344' },
  'g': { name: 'Ember Grass', cost: 1, cover: 0, height: 0, pass: true,  base: '#3d5231', top: '#527a3e' },
  'f': { name: 'Thorn Forest',cost: 2, cover: 25, height: 0, pass: true, base: '#243d24', top: '#2f5c33' },
  'h': { name: 'High Ridge',  cost: 2, cover: 10, height: 1, pass: true,  base: '#6b5a43', top: '#8a7554' },
  'H': { name: 'Sky Peak',    cost: 3, cover: 15, height: 2, pass: true,  base: '#7a6a55', top: '#a08a68' },
  'r': { name: 'Broken Ruin', cost: 2, cover: 35, height: 0, pass: true,  base: '#55525e', top: '#716d7d' },
  'w': { name: 'Deep Water',  cost: 99, cover: 0, height: 0, pass: false, base: '#173f5c', top: '#1f5f8a' },
  '~': { name: 'Shallows',    cost: 2, cover: 0, height: 0, pass: true,  base: '#2a5a74', top: '#3d82a3' },
  '#': { name: 'Obsidian Wall',cost: 99, cover: 0, height: 2, pass: false, base: '#2b2733', top: '#453e52' },
  'L': { name: 'Lava Flow',   cost: 2, cover: 0, height: 0, pass: true,  base: '#7c2408', top: '#e85d04', hazard: 6 },
  'B': { name: 'Stone Bridge',cost: 1, cover: 0, height: 1, pass: true,  base: '#5c5548', top: '#7d7462' },
  'S': { name: 'Sun Shrine',  cost: 1, cover: 10, height: 1, pass: true, base: '#6e5a26', top: '#c9a227', objective: true },
};
const A = (name, icon, ap, range, kind, opts = {}) => ({ name, icon, ap, range, kind, minRange: 0, radius: 0, dmg: 0, heal: 0, hit: 90, cd: 0, target: 'enemy', ...opts });
export const CLASSES = {
  knight: { name: 'Dawnblade Knight', faction: 'covenant', hp: 42, move: 4, speed: 6, armor: 4, shape: 'knight', color: '#f4c95d', accent: '#fff3c4',
    blurb: 'Armoured anchor. Holds chokepoints, punishes crowds.',
    abilities: [
      A('Sunsteel Slash', '⚔', 1, 1, 'damage', { dmg: 13, hit: 95, desc: 'Reliable melee strike.' }),
      A('Radiant Arc', '☀', 1, 1, 'aoe', { dmg: 9, hit: 90, radius: 1, cd: 2, desc: 'Hits every foe around the target tile.' }),
      A('Aegis Oath', '⛨', 1, 2, 'shield', { heal: 16, target: 'ally', cd: 3, desc: 'Grant an ally a 16-point shield.' }) ] },
  ranger: { name: 'Longbow Ranger', faction: 'covenant', hp: 28, move: 5, speed: 9, armor: 1, shape: 'ranger', color: '#8fd14f', accent: '#eaffb0',
    blurb: 'Long range, high ground. Fragile if cornered.',
    abilities: [
      A('Longshot', '➹', 1, 5, 'damage', { dmg: 12, hit: 88, minRange: 2, desc: 'Range 2–5. +accuracy from height.' }),
      A('Pinning Volley', '⇶', 1, 4, 'damage', { dmg: 8, hit: 92, minRange: 2, cd: 2, status: 'slow', desc: 'Slows the target for 2 turns.' }),
      A('Ember Arrow', '♨', 1, 4, 'damage', { dmg: 10, hit: 85, minRange: 2, cd: 3, status: 'burn', desc: 'Sets the target burning.' }) ] },
  sage: { name: 'Ember Sage', faction: 'covenant', hp: 26, move: 4, speed: 7, armor: 0, shape: 'sage', color: '#ff8c42', accent: '#ffe0b2',
    blurb: 'Area fire and battlefield control.',
    abilities: [
      A('Cinder Bolt', '✦', 1, 4, 'damage', { dmg: 14, hit: 86, minRange: 2, status: 'burn', desc: 'Burning magic bolt.' }),
      A('Meteor Bloom', '✺', 2, 4, 'aoe', { dmg: 15, hit: 82, radius: 1, cd: 3, status: 'burn', desc: '2 AP. Radius-1 meteor.' }),
      A('Ashen Veil', '≋', 1, 3, 'shield', { heal: 12, target: 'ally', cd: 2, desc: 'Smoke shield for an ally.' }) ] },
  cleric: { name: 'Tide Cleric', faction: 'covenant', hp: 30, move: 4, speed: 8, armor: 1, shape: 'cleric', color: '#4cc9f0', accent: '#d8f6ff',
    blurb: 'Heals, cleanses and turns the tide.',
    abilities: [
      A('Tide Lance', '†', 1, 3, 'damage', { dmg: 10, hit: 90, desc: 'Holy water lance.' }),
      A('Mending Wave', '✚', 1, 3, 'heal', { heal: 18, target: 'ally', cd: 1, desc: 'Heal an ally and cleanse burn/poison.' }),
      A('Blessing of Dawn', '♡', 1, 3, 'buff', { heal: 8, target: 'ally', cd: 3, status: 'haste', desc: 'Shield + haste for an ally.' }) ] },
  rogue: { name: 'Shade Rogue', faction: 'covenant', hp: 27, move: 6, speed: 12, armor: 1, shape: 'rogue', color: '#c77dff', accent: '#f3d9ff',
    blurb: 'Fastest blade. Backstabs for huge crits.',
    abilities: [
      A('Twin Fangs', '⚡', 1, 1, 'damage', { dmg: 11, hit: 96, crit: 35, desc: 'High crit chance in melee.' }),
      A('Venom Kiss', '☠', 1, 1, 'damage', { dmg: 7, hit: 94, cd: 2, status: 'poison', desc: 'Poisons for 3 turns.' }),
      A('Shadowstep Strike', '◈', 2, 3, 'damage', { dmg: 16, hit: 92, cd: 3, desc: '2 AP. Teleport-strike from range 3.' }) ] },
  lancer: { name: 'Storm Lancer', faction: 'covenant', hp: 36, move: 6, speed: 10, armor: 2, shape: 'lancer', color: '#ffd166', accent: '#fff7d6',
    blurb: 'Charges across the map, chains lightning.',
    abilities: [
      A('Storm Pike', '♞', 1, 2, 'damage', { dmg: 13, hit: 92, desc: 'Reach 2 spear thrust.' }),
      A('Chain Lightning', 'ϟ', 1, 3, 'chain', { dmg: 10, hit: 88, cd: 2, desc: 'Arcs to a second nearby foe.' }),
      A('Tempest Charge', '»', 2, 2, 'damage', { dmg: 18, hit: 88, cd: 3, status: 'stun', desc: '2 AP. May stun the target.' }) ] },
  brute: { name: 'Cinder Brute', faction: 'cinder', hp: 52, move: 4, speed: 5, armor: 3, shape: 'brute', color: '#e5383b', accent: '#ffb3ab',
    blurb: 'A walking siege engine of slag and rage.',
    abilities: [
      A('Slag Maul', '♜', 1, 1, 'damage', { dmg: 16, hit: 88, desc: 'Crushing maul.' }),
      A('Ground Shatter', '✸', 2, 1, 'aoe', { dmg: 12, hit: 84, radius: 1, cd: 3, desc: 'Shakes the ground.' }),
      A('Ember Roar', '♨', 1, 0, 'buff', { heal: 10, target: 'self', cd: 3, status: 'haste', desc: 'Roars, gains shield and haste.' }) ] },
  stalker: { name: 'Thorn Stalker', faction: 'thorn', hp: 30, move: 6, speed: 11, armor: 1, shape: 'stalker', color: '#52b788', accent: '#d8f3dc',
    blurb: 'Ambush predator of the Thornwild.',
    abilities: [
      A('Thorn Claws', '♣', 1, 1, 'damage', { dmg: 12, hit: 94, crit: 25, desc: 'Raking claws.' }),
      A('Spore Dart', '✿', 1, 3, 'damage', { dmg: 8, hit: 90, cd: 2, status: 'poison', desc: 'Poisoned dart.' }),
      A('Root Snare', '⌘', 1, 3, 'damage', { dmg: 6, hit: 88, cd: 3, status: 'slow', desc: 'Roots slow the prey.' }) ] },
  hexer: { name: 'Void Hexer', faction: 'void', hp: 27, move: 4, speed: 8, armor: 0, shape: 'hexer', color: '#9d4edd', accent: '#e0aaff',
    blurb: 'Unmakes armour, mind and hope.',
    abilities: [
      A('Void Needle', '☾', 1, 4, 'damage', { dmg: 13, hit: 87, minRange: 2, desc: 'Piercing void shard.' }),
      A('Withering Hex', '♆', 1, 4, 'damage', { dmg: 8, hit: 90, cd: 2, status: 'weaken', desc: 'Weakens attack.' }),
      A('Starless Nova', '✦', 2, 4, 'aoe', { dmg: 14, hit: 82, radius: 1, cd: 3, desc: 'Radius-1 void nova.' }) ] },
  revenant: { name: 'Iron Revenant', faction: 'void', hp: 46, move: 4, speed: 6, armor: 5, shape: 'revenant', color: '#adb5bd', accent: '#f8f9fa',
    blurb: 'Dead knight, still obeying old orders.',
    abilities: [
      A('Grave Blade', '♰', 1, 1, 'damage', { dmg: 14, hit: 92, desc: 'Rusted greatblade.' }),
      A('Soul Drain', '♡', 1, 2, 'drain', { dmg: 11, hit: 90, cd: 2, desc: 'Heals for half the damage.' }),
      A('Deathly Chill', '❄', 1, 3, 'damage', { dmg: 9, hit: 88, cd: 3, status: 'freeze', desc: 'Freezes movement.' }) ] },
  asharcher: { name: 'Ash Archer', faction: 'cinder', hp: 28, move: 5, speed: 9, armor: 1, shape: 'asharcher', color: '#f4845f', accent: '#ffe5d9',
    blurb: 'Rains burning arrows from the smoke.',
    abilities: [
      A('Ashen Shot', '➹', 1, 5, 'damage', { dmg: 11, hit: 87, minRange: 2, desc: 'Long burning shot.' }),
      A('Smoke Arrow', '≋', 1, 4, 'damage', { dmg: 7, hit: 92, cd: 2, status: 'weaken', desc: 'Blinding smoke.' }),
      A('Firestorm Rain', '☂', 2, 4, 'aoe', { dmg: 11, hit: 80, radius: 1, cd: 3, status: 'burn', desc: 'Radius-1 arrow rain.' }) ] },
  acolyte: { name: 'Plague Acolyte', faction: 'thorn', hp: 31, move: 4, speed: 7, armor: 1, shape: 'acolyte', color: '#95d5b2', accent: '#eafff2',
    blurb: 'Spreads rot, mends the horde.',
    abilities: [
      A('Rot Bolt', '☣', 1, 3, 'damage', { dmg: 10, hit: 89, status: 'poison', desc: 'Festering bolt.' }),
      A('Flesh Mend', '✚', 1, 3, 'heal', { heal: 16, target: 'ally', cd: 1, desc: 'Knits wounded flesh.' }),
      A('Spore Burst', '✿', 2, 3, 'aoe', { dmg: 9, hit: 84, radius: 1, cd: 3, status: 'poison', desc: 'Poison cloud burst.' }) ] },
};
export const STATUS = {
  burn:   { name: 'Burning', icon: '♨', color: '#ff7b00', turns: 2, tick: 5 },
  poison: { name: 'Poisoned', icon: '☠', color: '#80ed99', turns: 3, tick: 4 },
  slow:   { name: 'Slowed', icon: '⌛', color: '#90e0ef', turns: 2 },
  freeze: { name: 'Frozen', icon: '❄', color: '#caf0f8', turns: 1 },
  stun:   { name: 'Stunned', icon: '✦', color: '#ffe66d', turns: 1 },
  weaken: { name: 'Weakened', icon: '▼', color: '#f15bb5', turns: 2 },
  haste:  { name: 'Hasted', icon: '»', color: '#fee440', turns: 2 },
  regen:  { name: 'Regenerating', icon: '✚', color: '#06d6a0', turns: 2, tick: -6 },
};
export const PLAYER_SQUAD = ['knight', 'ranger', 'sage', 'cleric', 'rogue', 'lancer'];
