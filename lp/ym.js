/*!
 * 1math / 1chinese · Yandex Metrika with Webvisor (screen recordings of every visitor, number left or not).
 * Counter number per platform below; 0 = Metrika off. Demo (?demo=1) is never counted.
 * Our own copy of the same facts lives in Supabase (lp_students.src, lp_progress); UserID ties a Webvisor
 * recording to the guest row (lp_students.guest). The phone itself never goes to Yandex.
 */
window.YM = (function () {
  'use strict';
  var IDS = { chinese: 0, math: 0 };
  var ID = IDS[window.LP_APP] || 0;
  if (!ID || /[?&]demo=1/.test(location.search)) return { goal: function () {}, user: function () {} };

  (function (m, e, t, r, i, k, a) {
    m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
    m[i].l = 1 * new Date();
    k = e.createElement(t); a = e.getElementsByTagName(t)[0]; k.async = 1; k.src = r; a.parentNode.insertBefore(k, a);
  })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');
  window.ym(ID, 'init', { webvisor: true, clickmap: true, trackLinks: true, accurateTrackBounce: true, trackHash: true });

  return {
    goal: function (name) { window.ym(ID, 'reachGoal', name); },
    user: function (id) { if (id) window.ym(ID, 'userParams', { UserID: id }); }
  };
})();
