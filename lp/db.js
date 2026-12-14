/*!
 * 1math / 1chinese · Supabase mirror (shared). Set window.LP_APP = 'math' | 'chinese' before this file.
 *
 * The screen always draws from localStorage; the base gets a copy. Writes that fail (no network) wait in a
 * queue on the phone and leave at the next open or when the network is back. The anon key is public by design:
 * students never touch tables, only lp_* functions (youngfuture-games/db/lp_platforms.sql).
 * Demo (?demo=1) never talks to the base.
 */
window.DB = (function () {
  'use strict';
  var URL_BASE = 'https://ckayydaqncvnbecjlltf.supabase.co';
  var ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNrYXl5ZGFxbmN2bmJlY2psbHRmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk2ODE1MjUsImV4cCI6MjA3NTI1NzUyNX0.o_7QJTdpkl14axm8vDfVH7NahbTvJreHAuI62dYG6U8';
  var APP = window.LP_APP;
  var OFF = /[?&]demo=1/.test(location.search);
  var QKEY = 'lp.' + APP + '.queue';
  var key = ''; // phone digits, or 'g:<uuid>' for a trial guest who has not left a number yet

  function rpc(fn, body, token) {
    var h = { apikey: ANON, 'Content-Type': 'application/json' };
    if (token) h.Authorization = 'Bearer ' + token;
    return fetch(URL_BASE + '/rest/v1/rpc/' + fn, { method: 'POST', headers: h, body: JSON.stringify(body) })
      .then(function (r) {
        return r.text().then(function (t) {
          var d = null; try { d = t ? JSON.parse(t) : null; } catch (e) { d = t; }
          if (!r.ok) { var e = new Error((d && d.message) || ('HTTP ' + r.status)); e.status = r.status; throw e; }
          return d;
        });
      });
  }
  function queue() { try { return JSON.parse(localStorage.getItem(QKEY)) || []; } catch (e) { return []; } }
  function keep(q) { try { localStorage.setItem(QKEY, JSON.stringify(q.slice(-200))); } catch (e) {} }
  // A write: try now; a network failure parks it. A server refusal (4xx) is final — retrying will not help.
  function send(fn, body) {
    if (OFF || !key) return Promise.resolve(null);
    body = Object.assign({ p_app: APP, p_phone: key }, body);
    return rpc(fn, body).catch(function (e) {
      if (!e.status || e.status >= 500) { var q = queue(); q.push([fn, body]); keep(q); }
      throw e;
    });
  }
  function flush() {
    var q = queue();
    if (OFF || !q.length || !navigator.onLine) return Promise.resolve();
    keep([]);
    return q.reduce(function (p, it) {
      return p.then(function () { return rpc(it[0], it[1]).catch(function (e) { if (!e.status || e.status >= 500) { var r = queue(); r.push(it); keep(r); } }); });
    }, Promise.resolve());
  }
  addEventListener('online', function () { flush(); });

  return {
    rpc: rpc,
    // Returns {profile, progress, works} or null when offline / demo. src (first visit's ref/utm) is kept only
    // when the base creates the student.
    enter: function (k, src) {
      key = k || '';
      if (OFF || !key) return Promise.resolve(null);
      return flush().then(function () { return rpc('lp_enter', { p_app: APP, p_phone: key, p_src: src || null }); })
        .catch(function () { return null; });
    },
    // The guest left a number: their progress moves to it. Same answer as enter(); null when offline (retry later).
    claim: function (guest, ph) {
      if (OFF) { key = ph; return Promise.resolve(null); }
      return flush().then(function () { key = ph; return rpc('lp_claim', { p_app: APP, p_guest: guest, p_phone: ph }); })
        .catch(function () { key = ph; return null; });
    },
    saveProfile: function (o) {
      return send('lp_save_profile', { p_name: o.name || '', p_level: o.level || null, p_lang: o.lang, p_prefs: o.prefs || {} })
        .catch(function () {});
    },
    saveStep: function (lesson, step, right, total) {
      return send('lp_save_step', { p_lesson: lesson, p_step: step, p_right: right == null ? null : right, p_total: total == null ? null : total })
        .catch(function () {});
    },
    // Resolves with the server row; rejects with e.status (4xx = refused, e.g. already with the curator).
    submitWork: function (point, answers, right, total) {
      return send('lp_work_submit', { p_point: point, p_answers: answers, p_right: right, p_total: total });
    },
    deleteMe: function () {
      var p = send('lp_delete_me', {}).catch(function () {});
      return p.then(function () { key = ''; });
    }
  };
})();
