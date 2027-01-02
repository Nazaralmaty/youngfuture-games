// Сохранения на устройстве: у каждого уровня сложности свой поход. Лёгкий уровень хранится там же, где прежняя игра.
const TEST = new URLSearchParams(location.search).has('test'), P = TEST ? 'pohod-tmy-test' : 'pohod-tmy';
const key = (level) => (level === 'easy' ? (TEST ? 'pohod-tmy-test' : 'pohod-tmy-v1') : P + '-' + level);
const fresh = (level) => ({ v: 1, gold: 0, day: 1, circle: 0, owned: level === 'easy' ? { goblin: {} } : { goblin: {}, archer: {} }, army: level === 'easy' ? ['goblin'] : ['goblin', 'archer', null, null, null, null], bombs: 0, clear: 0, start: 0, best: 0, got: {}, won: 0, bestDays: 0, kills: 0, earned: 0, seen: {}, deeds: {} });
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* хранилище недоступно: играем без сохранения */ } };
export function load(level) { const s = read(key(level)); return s && s.v === 1 ? { ...fresh(level), ...s } : fresh(level); }
export const store = (level, s) => write(key(level), s);
export function wipe(level) { const f = fresh(level); store(level, f); return f; }
// Краткая сводка для экрана выбора уровня
export function peek(level) { const s = read(key(level)); return s && s.v === 1 && (s.day > 1 || s.kills || s.won || (s.seen && s.seen.start)) ? s : null; }
// Общие настройки. Кто уже играл раньше, остаётся на лёгком уровне со своим походом
export function loadMeta() { const m = read(P + '-meta'); if (m) return { sound: true, speed: 1, seen: {}, ...m }; const old = peek('easy'); return { level: old ? 'easy' : null, sound: old ? old.sound !== false : true, speed: (old && old.speed) || 1, seen: (old && old.seen) || {}, news: !!old }; }
export const storeMeta = (m) => write(P + '-meta', m);
