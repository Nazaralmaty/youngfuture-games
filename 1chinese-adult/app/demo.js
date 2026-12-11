/*!
 * 1Chinese · демо-страница (demo.html): выдуманные ученики и панель сверху.
 * Здесь нет ни одного настоящего имени и ни одного запроса в сеть.
 */
(function (global) {
'use strict';

/* Выдуманные ученики: уровень и сколько уроков пройдено. */
global.DEMO_STUDENTS = [
  { id: 's1', name: 'Мадияр Т.',   level: 'a-hsk1',  done: 6 },
  { id: 's2', name: 'Томирис К.',  level: 'a-hsk1', done: 9 },
  { id: 's3', name: 'Санжар О.',   level: 'a-hsk1', done: 3 },
  { id: 's4', name: 'Іңкәр Б.',    level: 'a-hsk1', done: 12 },
  { id: 's5', name: 'Дамир Ж.',    level: 'a-hsk1', done: 14 }
];

/* Стартовый набор работ. Ответы с ошибками намеренно: куратору есть что читать. */
global.DEMO_WORKS = function () {
  var names = {}, H = 3600e3, now = Date.now();
  global.DEMO_STUDENTS.forEach(function (s) { names[s.id] = s.name; });
  function test(lesson, wrong) {
    var q = CONTROL_POINTS[lesson].test;
    var ans = q.map(function (o, i) { return wrong.indexOf(i) >= 0 ? (o.a + 1) % 3 : o.a; });
    return { ans: ans, right: q.length - wrong.length, total: q.length };
  }
  function dict(lesson, edits) {
    var r = 0, n = 0, ans = CONTROL_POINTS[lesson].dict.map(function (s, i) { return edits[i] != null ? edits[i] : s; });
    CONTROL_POINTS[lesson].dict.forEach(function (s, i) { var d = CONTROL_LIB.diff(s, ans[i]); r += d.right; n += d.total; });
    return { ans: ans, right: r, total: n };
  }
  function w(student, kind, lesson, status, hours, data) {
    return Object.assign({ id: [student, kind, lesson].join('-'), student: student, name: names[student], kind: kind, lesson: lesson,
                           status: status, at: now - hours * H, tries: 1 }, data);
  }
  return [
    /* работы самого ученика демо */
    w('me', 'test', 'a3', 'accepted', 50, Object.assign(test('a3', [4]), { comment: { ru: 'Хорошо. Повторите, где ставится 吗.', kk: 'Жақсы. 吗 қай жерге қойылатынын қайталаңыз.' } })),
    w('me', 'dict', 'a3', 'submitted', 5, dict('a3', { 2: '您叫什么明字？', 4: '您多大？我三十。' })),
    /* остальные */
    w('s1', 'test', 'a6', 'submitted', 20, test('a6', [1, 7])),
    w('s1', 'dict', 'a3', 'accepted', 70, Object.assign(dict('a3', {}), { comment: '' })),
    w('s2', 'test', 'a9', 'returned', 44, Object.assign(test('a9', [0, 1, 3, 4, 5]), { comment: { ru: 'Пять ошибок. Посмотрите уроки 7 и 8 ещё раз и пройдите заново.', kk: 'Бес қате бар. 7 және 8-сабақты қайта көріп, қайта өтіңіз.' } })),
    w('s3', 'dict', 'a3', 'submitted', 3, dict('a3', { 0: '你好，我是阿斯兰。', 3: '我是哈萨克人。' })),
    w('s4', 'dict', 'a9', 'submitted', 26, dict('a9', { 1: '太贵了，能便宜点吗？' })),
    w('s5', 'test', 'a14', 'accepted', 90, Object.assign(test('a14', [2]), { comment: '' })),
    w('s5', 'dict', 'a12', 'submitted', 14, dict('a12', { 0: '我做地铁去公司。', 4: '周末我们看电影。' }))
  ];
};

/* ── панель ──────────────────────────────────────────────────────────── */
var P = { ru: { student: 'Ученик', curator: 'Куратор', news: 'Показать уведомление', reset: 'Сбросить демо', menu: 'Меню демо', resetOk: 'Демо сброшено' },
          kk: { student: 'Оқушы', curator: 'Куратор', news: 'Хабарламаны көрсету', reset: 'Демоны қайта бастау', menu: 'Демо мәзірі', resetOk: 'Демо қайта басталды' } };
global.DEMO_BAR = function () {
  var A = global.ENG, el = document.getElementById('demobar');
  function draw() {
    var S = A.state(), L = P[S.lang === 'kk' ? 'kk' : 'ru'], cur = /^#\/curator/.test(location.hash);
    document.documentElement.lang = S.lang;
    el.innerHTML = '<div class="dbin"><div class="seg2"><button data-role="s"' + (cur ? '' : ' class="on"') + '>' + L.student + '</button>' +
      '<button data-role="c"' + (cur ? ' class="on"' : '') + '>' + L.curator + '</button></div>' +
      '<select id="dlv" aria-label="' + A.t('level') + '"' + (cur ? ' hidden' : '') + '>' + COURSE.levels.map(function (l) {
        return '<option value="' + l.id + '"' + (l.id === S.level ? ' selected' : '') + '>' + l.code + '</option>'; }).join('') + '</select>' +
      '<button class="dbtn" id="dlang">' + (S.lang === 'kk' ? 'RU' : 'KZ') + '</button>' +
      '<button class="dbtn" id="dmenu" aria-label="' + L.menu + '">' + A.icon('gear', 20) + '</button></div>';
    Array.prototype.forEach.call(el.querySelectorAll('[data-role]'), function (b) {
      b.onclick = function () { A.go(b.getAttribute('data-role') === 'c' ? '#/curator' : '#/control'); };
    });
    el.querySelector('#dlv').onchange = function () { A.set({ level: this.value }); if (/^#\/(home|lessons|control)$/.test(location.hash)) A.route(); else A.go('#/lessons'); };
    el.querySelector('#dlang').onclick = function () { A.set({ lang: S.lang === 'kk' ? 'ru' : 'kk' }); A.route(); draw(); };
    el.querySelector('#dmenu').onclick = function () {
      A.openSheet('<div class="pick"><button id="dn">' + L.news + '</button><button id="dr">' + L.reset + '</button></div>', function (veil, close) {
        veil.querySelector('#dn').onclick = function () {
          /* шторка вместо шторки: запись в истории та же */
          A.showNews();
        };
        veil.querySelector('#dr').onclick = function () {
          ['1zh.demo', '1zh.demo.works', '1zh.demo.words'].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
          location.replace(location.pathname + '#/lessons'); location.reload();
        };
      });
    };
  }
  window.addEventListener('hashchange', draw);
  draw();
};
})(window);
