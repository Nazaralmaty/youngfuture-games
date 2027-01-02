// Данные игры: отряды, враги, земли, дары. Никакой логики отрисовки.

// Характеристики: hp здоровье, arm броня, atk атака, agi ловкость (шанс попасть),
// def защита (шанс отбить), spd пауза между ударами, range дальность в «рядах».
export const UNITS = {
  goblin: {
    name: 'Гоблины', one: 'гоблин', price: 0, size: 10, start: 3,
    hp: 100, arm: 20, atk: 20, agi: 20, def: 20, spd: 0.95, move: 78,
    strong: ['peasant'], weak: ['swordsman', 'madman', 'guard', 'paladin'],
    skill: { id: 'gold', name: 'Жажда золота', dur: 9, cd: 18, text: 'Убитые дают больше золота, а гоблины бьют быстрее' },
    costs: { count: 40, hp: 80, arm: 70, atk: 70, agi: 40, def: 40, skill: 140 },
  },
  archer: {
    name: 'Костяные лучники', one: 'лучник', price: 350, size: 5, start: 3, ranged: 'arrow',
    hp: 100, arm: 10, atk: 17, agi: 40, def: 10, spd: 1.25, range: 3, move: 74,
    strong: ['peasant', 'militia'], weak: ['guard'],
    skill: { id: 'fire', name: 'Огненные стрелы', dur: 7, cd: 18, text: 'Стрелы жгут цель и всех рядом' },
    costs: { count: 80, hp: 120, arm: 110, atk: 140, spd: 200, range: 220, skill: 260 },
  },
  skeleton: {
    name: 'Скелеты-воины', one: 'скелет', price: 700, size: 10, start: 3,
    hp: 130, arm: 24, atk: 30, agi: 34, def: 26, spd: 1.0, move: 74,
    strong: ['peasant', 'militia', 'bowman'], weak: ['madman', 'guard', 'paladin'],
    skill: { id: 'blood', name: 'Щит крови', dur: 8, cd: 20, text: 'Чаще отбивают удары, и каждый отбитый удар лечит' },
    costs: { count: 130, hp: 280, arm: 240, atk: 260, agi: 150, def: 150, skill: 420 },
  },
  shaman: {
    name: 'Шаманы', one: 'шаман', price: 1100, size: 5, start: 3, ranged: 'orb',
    hp: 110, arm: 12, atk: 24, agi: 55, def: 12, spd: 1.35, range: 3, move: 72,
    strong: ['militia', 'swordsman'], weak: ['guard', 'paladin'],
    skill: { id: 'rain', name: 'Чёрный дождь', dur: 8, cd: 22, text: 'Враги получают в полтора раза больше урона и чаще мажут' },
    costs: { count: 220, hp: 380, arm: 340, atk: 420, spd: 560, range: 560, skill: 680 },
  },
  pit: {
    name: 'Бойцы бездны', one: 'боец', price: 1800, size: 10, start: 3,
    hp: 190, arm: 32, atk: 30, agi: 50, def: 42, spd: 0.85, move: 82,
    strong: ['militia', 'swordsman', 'bowman', 'guard'], weak: ['madman', 'paladin'],
    skill: { id: 'rise', name: 'Воскрешение', dur: 7, cd: 24, text: 'Павшие в бою встают снова' },
    costs: { count: 300, hp: 640, arm: 560, atk: 620, agi: 360, def: 360, skill: 980 },
  },
  knight: {
    name: 'Проклятые рыцари', one: 'рыцарь', price: 2800, size: 10, start: 3,
    hp: 240, arm: 46, atk: 46, agi: 44, def: 38, spd: 1.05, move: 68,
    strong: ['swordsman', 'guard', 'paladin'], weak: ['madman'],
    skill: { id: 'ward', name: 'Твердыня', dur: 8, cd: 22, text: 'Броня и защита резко растут' },
    costs: { count: 430, hp: 900, arm: 820, atk: 860, agi: 500, def: 500, skill: 1400 },
  },
  wolf: {
    name: 'Оборотни', one: 'оборотень', price: 4200, size: 10, start: 3,
    hp: 400, arm: 30, atk: 56, agi: 50, def: 32, spd: 0.8, move: 96,
    strong: ['madman', 'swordsman', 'bowman'], weak: ['guard', 'paladin'],
    skill: { id: 'howl', name: 'Вой', dur: 6, cd: 22, text: 'Атака стаи вырастает втрое' },
    costs: { count: 620, hp: 1300, arm: 1150, atk: 1300, agi: 760, def: 760, skill: 1900 },
  },
  mage: {
    name: 'Тёмные маги', one: 'маг', price: 5200, size: 5, start: 3, ranged: 'bolt',
    hp: 170, arm: 24, atk: 46, agi: 70, def: 20, spd: 1.4, range: 4, move: 70,
    strong: ['swordsman', 'guard'], weak: ['paladin'],
    skill: { id: 'meteor', name: 'Апокалипсис', dur: 5, cd: 26, text: 'На врагов падает огненный дождь' },
    costs: { count: 900, hp: 1250, arm: 1150, atk: 1500, spd: 1700, range: 1700, skill: 2400 },
  },
  demon: {
    name: 'Демон', one: 'демон', price: 8500, size: 1, start: 1, big: true,
    hp: 2100, arm: 52, atk: 190, agi: 55, def: 30, spd: 1.35, move: 66, splash: 46,
    strong: ['madman', 'paladin', 'swordsman'], weak: ['guard', 'titan'],
    skill: { id: 'smash', name: 'Сокрушение', dur: 0.1, cd: 14, text: 'Удар о землю сметает весь передний ряд' },
    costs: { hp: 2600, arm: 2300, atk: 2900, agi: 1400, def: 1400, skill: 3600 },
  },
};
export const UNIT_ORDER = ['goblin', 'archer', 'skeleton', 'shaman', 'pit', 'knight', 'wolf', 'mage', 'demon'];

export const ENEMIES = {
  peasant:   { name: 'Крестьяне', hp: 60,  arm: 0,  atk: 10, agi: 10, def: 10, spd: 1.1, move: 56, gold: 7 },
  militia:   { name: 'Ополчение', hp: 150, arm: 12, atk: 20, agi: 22, def: 20, spd: 1.05, move: 60, gold: 14 },
  bowman:    { name: 'Лучники',   hp: 130, arm: 14, atk: 17, agi: 40, def: 20, spd: 1.45, move: 58, gold: 17, ranged: 'arrow', range: 3 },
  swordsman: { name: 'Мечники',   hp: 210, arm: 30, atk: 32, agi: 40, def: 30, spd: 1.0, move: 62, gold: 26 },
  madman:    { name: 'Безумцы',   hp: 345, arm: 32, atk: 50, agi: 52, def: 52, spd: 0.8, move: 88, gold: 52 },
  guard:     { name: 'Стража',    hp: 340, arm: 52, atk: 46, agi: 50, def: 56, spd: 1.1, move: 54, gold: 58 },
  paladin:   { name: 'Паладины',  hp: 430, arm: 54, atk: 60, agi: 56, def: 60, spd: 1.0, move: 62, gold: 80 },
  captain:   { name: 'Капитан', hp: 620, arm: 30, atk: 40, agi: 44, def: 26, spd: 1.35, move: 58, gold: 90, big: true, splash: 34 },
  treasurer: { name: 'Казначей', hp: 170, arm: 10, atk: 8, agi: 20, def: 24, spd: 1.6, move: 84, gold: 0, runner: true },
  titan:     { name: 'Титан',     hp: 11500, arm: 60, atk: 210, agi: 70, def: 34, spd: 1.7, move: 40, gold: 3000, big: true, splash: 52 },
};

// Земли: 4 заставы в каждой, последняя земля — трон Титана. Запись: [враг, сколько, сила] по рядам от переднего.
// Последнюю заставу земли держит капитан.
export const LANDS = [
  { name: 'Деревня', theme: 'village', bonus: 60, squads: [[['peasant', 4]], [['peasant', 6]], [['peasant', 9]], [['militia', 3], ['peasant', 5]]] },
  { name: 'Застава', theme: 'outpost', bonus: 180, squads: [[['militia', 5]], [['militia', 5], ['bowman', 3]], [['militia', 9]], [['captain', 1, 1], ['militia', 7], ['bowman', 3]]] },
  { name: 'Графство', theme: 'fields', bonus: 400, squads: [[['swordsman', 5]], [['swordsman', 6], ['bowman', 4]], [['swordsman', 9]], [['captain', 1, 1.7], ['swordsman', 7], ['bowman', 4]]] },
  { name: 'Лес безумцев', theme: 'forest', bonus: 900, squads: [[['madman', 3]], [['madman', 5]], [['swordsman', 7], ['madman', 4]], [['captain', 1, 2.5], ['madman', 6], ['bowman', 4]]] },
  { name: 'Столица', theme: 'city', bonus: 1600, squads: [[['guard', 6]], [['guard', 8], ['bowman', 5]], [['madman', 5], ['guard', 7]], [['captain', 1, 3.4], ['guard', 8], ['bowman', 4]]] },
  { name: 'Белый город', theme: 'holy', bonus: 2600, squads: [[['paladin', 5]], [['paladin', 7], ['bowman', 5]], [['guard', 8], ['paladin', 6]], [['captain', 1, 4.4], ['paladin', 7], ['bowman', 4]]] },
  { name: 'Трон Титана', theme: 'throne', bonus: 0, squads: [[['guard', 8], ['paladin', 5]], [['titan', 1], ['paladin', 5]]] },
];

// Дары тьмы: выбор одного из трёх после каждой взятой земли, действуют до конца похода.
export const GIFTS = {
  rage:   { icon: '⚔️', name: 'Ярость', text: 'Атака всех отрядов +25%' },
  skin:   { icon: '🛡️', name: 'Каменная кожа', text: 'Броня всех отрядов +35%' },
  feast:  { icon: '🍖', name: 'Пир победителей', text: 'Все живые лечатся полностью' },
  raise:  { icon: '⚰️', name: 'Поднять мёртвых', text: 'Половина павших возвращается в строй' },
  haste:  { icon: '⏳', name: 'Спешка', text: 'Умения заряжаются на 30% быстрее' },
  greed:  { icon: '💰', name: 'Мародёрство', text: 'Золото за убитых +50%' },
  vamp:   { icon: '🩸', name: 'Вампиризм', text: 'Бойцы лечатся на 12% от нанесённого урона' },
  fury:   { icon: '🔥', name: 'Бешеный ритм', text: 'Все бьют на 20% быстрее' },
  bombs:  { icon: '💣', name: 'Ящик бомб', text: 'Два подрывника бесплатно' },
};

export const BOMB = { price: 120, max: 5, dmg: 300, radius: 74 };
export const STAT_NAMES = {
  count: 'Призыв', hp: 'Здоровье', arm: 'Броня', atk: 'Атака', agi: 'Ловкость',
  def: 'Защита', spd: 'Скорострельность', range: 'Дальность', skill: 'Умение',
};
export const MAX_LVL = 2;
export const STEP = 0.28; // прирост характеристики за уровень

export function unitStats(id, up = {}) {
  const u = UNITS[id];
  const k = (s) => 1 + STEP * (up[s] || 0);
  return {
    hp: Math.round(u.hp * k('hp')), arm: Math.round(u.arm * k('arm')), atk: Math.round(u.atk * k('atk')),
    agi: Math.round(u.agi * k('agi')), def: Math.round(u.def * k('def')),
    spd: u.spd / (1 + 0.22 * (up.spd || 0)), range: u.range ? u.range + (up.range || 0) : 0,
    count: u.start + (up.count || 0), skill: up.skill || 0,
  };
}
export function upgradeMax(id, stat) {
  return stat === 'count' ? UNITS[id].size - UNITS[id].start : MAX_LVL;
}
export function upgradeCost(id, stat, lvl) {
  const c = UNITS[id].costs[stat];
  const raw = stat === 'count' ? c * (1 + lvl * 0.14) : c * (lvl ? 1.9 : 1);
  return Math.round(raw / 5) * 5;
}
// Казначей с мешком: появляется случайно, несёт много золота и сбегает, если медлить
export const LOOT = { chance: 0.2, after: 9, gold: [45, 110, 220, 420, 700, 1100, 0] };
// Общее число застав и номер заставы от начала кампании
export const TOTAL = LANDS.reduce((n, l) => n + l.squads.length, 0);
export function squadIndex(land, squad) {
  let n = 0;
  for (let i = 0; i < land; i++) n += LANDS[i].squads.length;
  return n + squad;
}
