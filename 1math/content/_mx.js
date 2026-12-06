// Helpers for task generators (gen). Loaded before every content file.
window.MX = {
  // pack('12', ['10', '14', 12, '8', '6']) → { o: five unique strings in random order, a: index of the right one }.
  // Wrong answers equal to the right one or to each other are dropped; a numeric answer ('−3', '2,5') is topped up with ±1, ±2… in the same typography.
  pack: function (right, wrongs) {
    var r = window.MX.typo(right), seen = {}, o = [];
    seen[r] = 1;
    (wrongs || []).forEach(function (w) { w = window.MX.typo(w); if (!seen[w] && o.length < 4) { seen[w] = 1; o.push(w); } });
    var n = Number(r.replace('−', '-').replace(',', '.')), k = 1;
    while (o.length < 4 && r !== '' && isFinite(n) && k < 50) {
      [n + k, n - k].forEach(function (x) { x = window.MX.num(Math.round(x * 1e6) / 1e6); if (!seen[x] && o.length < 4) { seen[x] = 1; o.push(x); } });
      k++;
    }
    var at = Math.floor(Math.random() * 5);
    o.splice(at, 0, r);
    return { o: o, a: at };
  },
  // One spelling per value, so '-19', −19 and '−19' count as the same option: typographic minus, decimal comma.
  typo: function (x) {
    if (typeof x === 'number') return window.MX.num(Math.round(x * 1e6) / 1e6);
    return String(x).replace(/(^|[^A-Za-zА-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі])-/g, '$1−').replace(/(\d)\.(\d)/g, '$1,$2');
  },
  gcd: function (a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; },
  // frac(6, 8) → '3/4', frac(8, 4) → '2', frac(-3, 6) → '−1/2'
  frac: function (p, q) {
    if (q < 0) { p = -p; q = -q; }
    var g = window.MX.gcd(p, q) || 1; p /= g; q /= g;
    var s = (p < 0 ? '−' : '') + Math.abs(p);
    return q === 1 ? s : s + '/' + q;
  },
  // num(-3) → '−3' (typographic minus), num(2.5) → '2,5'
  num: function (x) { return (x < 0 ? '−' : '') + String(Math.abs(x)).replace('.', ','); },
  pick: function (arr) { return arr[Math.floor(Math.random() * arr.length)]; }
};
