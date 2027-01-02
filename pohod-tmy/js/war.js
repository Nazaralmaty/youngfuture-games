// Уровни сложности и правила большой войны: два фланга по три отряда, новые враги, слабые стрелки, скромные дары.
import { UNITS, ENEMIES, LANDS, UNIT_ORDER, GIFTS, BOMB, STEP, MAX_LVL, LOOT, unitStats, upgradeCost, upgradeMax } from './data.js';

export const LEVELS = {
  easy:   { name: 'Лёгкая', short: 'Л', line: 'Прежний баланс: четыре отряда в ряд, сильные стрелки, щедрые дары.' },
  normal: { name: 'Обычная', short: 'О', war: 1, hp: 1, atk: 1, gold: 0.62, rest: 0.1, cd: 1.3, gift: 3, keep: 1, bomb: 160, bombs: 3, step: 1, line: 'Шесть отрядов на двух флангах, новые враги. Стрелки слабее, дары скромнее.' },
  hard:   { name: 'Тяжёлая', short: 'Т', war: 1, hp: 1.26, atk: 1.2, gold: 0.6, rest: 0.06, cd: 1.4, gift: 3, curse: 1, keep: 0.8, bomb: 220, bombs: 2, step: 2, line: 'Враги крепче, у каждого дара есть цена. За разгром теряешь пятую часть добычи, начать можно не с каждой земли.' },
  abyss:  { name: 'Бездна', short: 'Б', war: 1, hp: 1.3, atk: 1.22, gold: 0.6, rest: 0.03, cd: 1.5, gift: 2, curse: 1, keep: 0.6, bomb: 300, bombs: 1, step: 9, line: 'Каждый день путь начинается с деревни. Раны почти не заживают, даров два на выбор, разгром съедает две пятых добычи.' },
};
export const LEVEL_ORDER = ['easy', 'normal', 'hard', 'abyss'];

// Особенность отряда работает всегда, умение включает игрок.
export const TRAITS = {
  pack: ['Стая', 'Бьют на 30% сильнее, если цель уже атакует другой боец'],
  hunter: ['Охотники', 'Выбивают вражеских лучников, жрецов и баллисты за спинами строя. По щитам почти бесполезны'],
  wall: ['Стена щитов', 'Вдвое режут урон от стрел себе и всем за спиной, останавливают всадников'],
  curse: ['Порча', 'Каждое попадание ослабляет броню цели, до трёх раз. Щиты от магии не спасают'],
  blood: ['Жажда крови', 'Убив врага, боец лечится на 18%'],
  regen: ['Живучесть', 'Раны затягиваются прямо в бою'],
  dread: ['Жуть', 'Враги на этом фланге бьют на 14% слабее, пока жива хоть одна'],
  plate: ['Латы', 'Не боятся сильных ударов, останавливают всадников'],
  leap: ['Прыжок в тыл', 'Из первых двух рядов перелетают строй и рвут задний ряд. Копейщики ранят их на лету'],
  fireball: ['Огненный шар', 'Каждый выстрел задевает соседей цели'],
  giant: ['Великан', 'Каждый удар накрывает нескольких врагов'],
};
const u = (id, o) => ({ ...UNITS[id], ...o, skill: { ...(UNITS[id] || {}).skill, ...o.skill } });
export const WAR_UNITS = {
  goblin: u('goblin', { start: 4, hp: 130, atk: 21, trait: 'pack', strong: ['peasant', 'bowman', 'ballista'], weak: ['swordsman', 'madman', 'guard', 'paladin'], skill: { text: 'Убитые дают на треть больше золота, а гоблины бьют быстрее' } }),
  archer: u('archer', { price: 260, size: 6, hp: 90, atk: 15, trait: 'hunter', strong: ['bowman', 'priest', 'madman'], weak: ['shielder', 'guard', 'paladin'], skill: { text: 'Стрелы поджигают цель и соседей' } }),
  skeleton: u('skeleton', { price: 650, hp: 190, arm: 28, atk: 29, trait: 'wall', strong: ['militia', 'rider', 'bowman'], weak: ['madman', 'guard'] }),
  shaman: u('shaman', { price: 1100, hp: 105, atk: 17, trait: 'curse', strong: ['shielder', 'guard'], weak: ['paladin', 'rider'], skill: { text: 'Враги получают на четверть больше урона и чаще мажут' } }),
  pit: u('pit', { price: 1800, hp: 245, atk: 34, trait: 'blood', strong: ['swordsman', 'pikeman', 'militia'], weak: ['paladin', 'shielder'], skill: { dur: 5, text: 'Павшие в эти секунды встают с третью здоровья' } }),
  troll: { name: 'Тролли', one: 'тролль', price: 2400, size: 3, start: 1, big: true, hp: 1150, arm: 26, atk: 88, agi: 40, def: 14, spd: 1.6, move: 58, splash: 34, trait: 'regen', strong: ['shielder', 'swordsman', 'rider'], weak: ['pikeman', 'madman'],
    skill: { id: 'rock', name: 'Валун', dur: 0.1, cd: 17, text: 'Швыряют глыбу в самую гущу фланга и разбрасывают строй' }, costs: { count: 1700, hp: 760, arm: 620, atk: 760, agi: 420, def: 420, skill: 1150 } },
  banshee: { name: 'Плакальщицы', one: 'плакальщица', price: 2900, size: 4, start: 2, ranged: 'wail', hp: 150, arm: 8, atk: 20, agi: 70, def: 30, spd: 1.7, range: 3, move: 72, trait: 'dread', strong: ['madman', 'captain'], weak: ['priest', 'paladin'],
    skill: { id: 'scream', name: 'Вопль', dur: 0.1, cd: 20, text: 'Все враги фланга цепенеют на 2,5 секунды, сбивается и натиск всадников' }, costs: { count: 800, hp: 720, arm: 600, atk: 760, spd: 900, range: 900, skill: 1300 } },
  knight: u('knight', { price: 3400, hp: 310, trait: 'plate', strong: ['pikeman', 'swordsman', 'guard'], weak: ['madman', 'ballista'] }),
  wolf: u('wolf', { price: 4600, hp: 360, atk: 52, trait: 'leap', strong: ['bowman', 'priest', 'ballista'], weak: ['pikeman', 'guard'], skill: { text: 'Атака стаи растёт почти вдвое' } }),
  mage: u('mage', { price: 5800, hp: 150, atk: 32, trait: 'fireball', strong: ['shielder', 'guard', 'pikeman'], weak: ['paladin', 'rider'] }),
  demon: u('demon', { price: 9500, hp: 2700, atk: 170, trait: 'giant', strong: ['madman', 'paladin', 'swordsman'], weak: ['pikeman', 'titan'] }),
};
export const WAR_ORDER = ['goblin', 'archer', 'skeleton', 'shaman', 'pit', 'troll', 'banshee', 'knight', 'wolf', 'mage', 'demon'];
export const WAR_ENEMIES = {
  ...ENEMIES,
  peasant: { ...ENEMIES.peasant, hp: 78 }, militia: { ...ENEMIES.militia, hp: 190 }, bowman: { ...ENEMIES.bowman, atk: 15 }, swordsman: { ...ENEMIES.swordsman, hp: 270 },
  guard: { ...ENEMIES.guard, hp: 410 }, paladin: { ...ENEMIES.paladin, hp: 520 }, captain: { ...ENEMIES.captain, hp: 800 }, titan: { ...ENEMIES.titan, hp: 9200, atk: 170 },
  shielder: { name: 'Щитоносцы', hp: 290, arm: 40, atk: 22, agi: 32, def: 40, spd: 1.25, move: 52, gold: 25, trait: 'wall', note: 'Закрывают от стрел всех за спиной. Их ломают магия, тролли и бомбы' },
  pikeman: { name: 'Копейщики', hp: 200, arm: 18, atk: 31, agi: 44, def: 18, spd: 1.35, move: 56, gold: 27, reach: 1, note: 'Достают из второго ряда, опасны для троллей, демона и оборотней' },
  priest: { name: 'Жрецы', hp: 150, arm: 6, atk: 14, agi: 40, def: 14, spd: 1.9, move: 54, gold: 48, ranged: 'holy', range: 3, heals: 34, note: 'Лечат свой фланг. Убейте их первыми: лучниками или прыжком оборотней' },
  rider: { name: 'Всадники', hp: 560, arm: 32, atk: 54, agi: 48, def: 26, spd: 1.3, move: 100, gold: 80, big: true, charge: 1, note: 'Проламывают первый ряд с разгона. Держат удар скелеты, рыцари и тролли' },
  ballista: { name: 'Баллиста', hp: 460, arm: 16, atk: 84, agi: 90, def: 0, spd: 3.8, move: 34, gold: 95, big: true, ranged: 'spike', range: 7, pierce: 1, note: 'Болт прошивает все ряды насквозь. До неё надо добраться' },
};
const SQ = [
  [[[['peasant', 5]], []], [[['peasant', 5]], [['peasant', 3]]], [[['peasant', 5], ['bowman', 2]], []], [[['militia', 3], ['peasant', 3]], [['peasant', 4]]]],
  [[[['militia', 4]], [['militia', 3]]], [[['militia', 4], ['bowman', 3]], [['peasant', 7]]], [[['shielder', 3], ['bowman', 3]], [['militia', 5]]], [[['captain', 1, 1], ['militia', 3]], [['militia', 4], ['bowman', 3]]]],
  [[[['swordsman', 4]], [['militia', 5], ['bowman', 3]]], [[['shielder', 3], ['pikeman', 4]], [['swordsman', 3]]], [[['rider', 2]], [['swordsman', 4], ['priest', 1]]], [[['captain', 1, 1.7], ['swordsman', 3]], [['shielder', 4], ['bowman', 4]]]],
  [[[['madman', 3]], [['madman', 3]]], [[['madman', 4]], [['pikeman', 5], ['bowman', 4]]], [[['shielder', 4], ['madman', 3], ['priest', 2]], [['rider', 2]]], [[['captain', 1, 2.5], ['bowman', 4]], [['madman', 5], ['swordsman', 3]]]],
  [[[['guard', 4]], [['swordsman', 5], ['ballista', 1]]], [[['shielder', 5], ['ballista', 1]], [['rider', 3]]], [[['guard', 4], ['priest', 2]], [['pikeman', 6], ['bowman', 4]]], [[['captain', 1, 3.4], ['guard', 4]], [['rider', 2], ['guard', 3], ['bowman', 4]]]],
  [[[['paladin', 4]], [['guard', 5], ['priest', 2]]], [[['rider', 3], ['paladin', 2]], [['shielder', 6], ['ballista', 1]]], [[['paladin', 4], ['bowman', 5]], [['guard', 4], ['pikeman', 5], ['priest', 1]]], [[['captain', 1, 4.4], ['priest', 2]], [['paladin', 5], ['rider', 2], ['ballista', 1]]]],
  [[[['guard', 5], ['paladin', 3], ['priest', 2]], [['rider', 3], ['paladin', 3], ['ballista', 1]]], [[['paladin', 3]], [['paladin', 3]], [['titan', 1]]]],
];
const BONUS = [40, 110, 240, 480, 850, 1400, 0];
export const WAR_LANDS = LANDS.map((l, i) => ({ ...l, bonus: BONUS[i], squads: SQ[i] }));
// Фланги меняются местами день ото дня: вчерашняя расстановка может не подойти
export const mirrored = (day, land, squad) => ((day * 7 + land * 3 + squad * 5 + ((day * 13 + land * squad) >> 2)) % 2) === 1;
export function layout(land, squad, day) { const q = WAR_LANDS[land].squads[squad], f = mirrored(day, land, squad); return { lanes: f ? [q[1], q[0]] : [q[0], q[1]], mid: q[2] || [] }; }

// Дары: [что даёт, цена на тяжёлой и в Бездне]
export const WAR_GIFTS = {
  rage: { name: 'Ярость', text: 'Атака всех отрядов +12%', cost: 'Броня −8%' }, skin: { name: 'Каменная кожа', text: 'Броня всех отрядов +20%', cost: 'Удары на 5% реже' },
  feast: { name: 'Пир победителей', text: 'Живые лечатся на 40%', cost: 'Золото за убитых −10%' }, raise: { name: 'Поднять мёртвых', text: 'Четверть павших возвращается в строй', cost: 'Золото за убитых −10%' },
  haste: { name: 'Спешка', text: 'Умения заряжаются на 12% быстрее', cost: 'Атака −5%' }, greed: { name: 'Мародёрство', text: 'Золото за убитых +20%', cost: 'Враги крепче на 5%' },
  vamp: { name: 'Вампиризм', text: 'Бойцы лечатся на 4% от нанесённого урона', cost: 'Броня −8%' }, fury: { name: 'Бешеный ритм', text: 'Все бьют на 8% быстрее', cost: 'Броня −8%' },
  bombs: { name: 'Ящик бомб', text: 'Один подрывник бесплатно', cost: 'Золото за убитых −10%' }, wall: { name: 'Сомкнуть ряды', text: 'Первые ряды получают на 12% меньше урона', cost: 'Удары на 5% реже' },
  ambush: { name: 'Клещи', text: 'Удар во фланг сильнее ещё на 25%', cost: 'Броня −5%' },
};
export function applyGift(b, id, curse) {
  const m = b.mod; ({
    rage() { m.atk *= 1.12; if (curse) m.arm *= 0.92; }, skin() { m.arm *= 1.2; if (curse) m.spd *= 0.95; }, haste() { m.cd *= 0.88; if (curse) m.atk *= 0.95; }, greed() { m.gold *= 1.2; if (curse) b.L = { ...b.L, hp: b.L.hp * 1.05 }; },
    vamp() { m.vamp += 0.04; if (curse) m.arm *= 0.92; }, fury() { m.spd *= 1.08; if (curse) m.arm *= 0.92; }, wall() { m.front = (m.front || 1) * 0.88; if (curse) m.spd *= 0.95; }, ambush() { m.flank = (m.flank || 1.25) + 0.25; if (curse) m.arm *= 0.95; },
    bombs() { b.bombs++; if (curse) m.gold *= 0.9; }, feast() { for (const s of b.men) if (!s.dead) s.hp = Math.min(s.max, s.hp + s.max * 0.4); if (curse) m.gold *= 0.9; },
    raise() { for (const l of b.lines) if (l) { const d = b.men.filter((s) => s.line === l && s.dead); d.slice(0, Math.ceil(d.length / 4)).forEach((s) => b.revive(s, 0.6)); } if (curse) m.gold *= 0.9; },
  })[id]();
}

// Бои дольше, чем на лёгком: здоровья больше у обеих сторон
export const TOUGH = 1.5, FOE = 1.5, POWER = [1, 1.08, 1.22, 1.42, 1.6, 1.72, 1.55];
// Единая справка по уровню: экраны и бой берут данные только отсюда
function warStats(id, up = {}) {
  const q = WAR_UNITS[id], k = (s) => 1 + STEP * (up[s] || 0);
  return { hp: Math.round(q.hp * TOUGH * k('hp')), arm: Math.round(q.arm * k('arm')), atk: Math.round(q.atk * k('atk')), agi: Math.round(q.agi * k('agi')), def: Math.round(q.def * k('def')), spd: q.spd / (1 + 0.22 * (up.spd || 0)), range: q.range ? q.range + (up.range || 0) : 0, count: q.start + (up.count || 0), skill: up.skill || 0 };
}
export function book(level) {
  const L = LEVELS[level];
  if (!L.war) return { level, L, war: false, units: UNITS, order: UNIT_ORDER, foes: ENEMIES, lands: LANDS, gifts: GIFTS, bomb: BOMB, slots: 4, stats: unitStats, cost: upgradeCost, max: upgradeMax, starts: (clear) => LANDS.map((_, i) => i <= clear) };
  const max = (id, st) => (st === 'count' ? WAR_UNITS[id].size - WAR_UNITS[id].start : MAX_LVL);
  return { level, L, war: true, units: WAR_UNITS, order: WAR_ORDER, foes: WAR_ENEMIES, lands: WAR_LANDS, gifts: WAR_GIFTS, bomb: { ...BOMB, price: L.bomb, max: L.bombs }, slots: 6, stats: warStats, max,
    cost: (id, st, l) => { const c = WAR_UNITS[id].costs[st]; return Math.round((st === 'count' ? c * (1 + l * 0.14) : c * (l ? 1.9 : 1)) / 5) * 5; }, starts: (clear) => LANDS.map((_, i) => i <= clear && i % L.step === 0) };
}
export { LOOT };
