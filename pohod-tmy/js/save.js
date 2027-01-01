// Сохранение на устройстве. Ключ свой, чтобы не пересечься с другими играми на том же адресе.
const KEY = new URLSearchParams(location.search).has('test') ? 'pohod-tmy-test' : 'pohod-tmy-v1';
const fresh = () => ({ v: 1, gold: 0, day: 1, circle: 0, owned: { goblin: {} }, army: ['goblin'], bombs: 0, clear: 0, start: 0, best: 0, got: {}, won: 0, bestDays: 0, kills: 0, earned: 0, sound: true, speed: 1, seen: {}, deeds: {} });
export function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return { ...fresh(), ...s }; } catch (e) { /* повреждённое сохранение: начинаем заново */ }
  return fresh();
}
export function store(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* хранилище недоступно: играем без сохранения */ } }
export function wipe() { const f = fresh(); store(f); return f; }
