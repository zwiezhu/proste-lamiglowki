// Reguły gier z rundy 02. Ten sam plik ładuje strona i boty.
(function (root) {
  // ---------- Kolejka ---------- level.q: [[kolor,...]], indeks 0 to przód. Ruch [skąd, dokąd].
  const CAP = 4, uni = q => q.every(c => c === q[0]);
  const Kolejka = {
    start: l => l.q.map(q => q.slice()),
    can(s, a, b) { if (a === b || !s[a].length || s[b].length >= CAP) return false; if (!s[b].length) return !uni(s[a]); return s[b][s[b].length - 1] === s[a][0]; },
    moves(l, s) { const o = []; for (let a = 0; a < s.length; a++) for (let b = 0; b < s.length; b++) if (Kolejka.can(s, a, b)) o.push([a, b]); return o; },
    play(l, s, [a, b]) { const n = s.map(q => q.slice()), c = n[a][0]; while (n[a].length && n[a][0] === c && n[b].length < CAP) n[b].push(n[a].shift()); return n; },
    status(l, s) { if (s.every(q => !q.length || (q.length === CAP && uni(q)))) return 'won'; return Kolejka.moves(l, s).length ? 'play' : 'lost'; }
  };

  // ---------- Pociąg ---------- level {n, head, rock:[pola], w:{pole:kolor}, z:{pole:kolor}}. Ruch = pole obok.
  // Stan: body[0] to lokomotywa, cars[i] jedzie na body[i+1].
  const adj = (n, p) => { const x = p % n, o = []; if (p >= n) o.push(p - n); if (x < n - 1) o.push(p + 1); if (p < n * n - n) o.push(p + n); if (x) o.push(p - 1); return o; };
  const Pociag = {
    start: l => ({ body: [l.head], cars: [], w: { ...l.w }, z: { ...l.z } }),
    can(l, s, p) { if (l.rock.includes(p) || !adj(l.n, s.body[0]).includes(p)) return false; if (s.z[p] != null && s.cars[s.cars.length - 1] !== s.z[p]) return false;
      const i = s.body.indexOf(p); return i < 0 || (i === s.body.length - 1 && i > 1); },
    moves: (l, s) => adj(l.n, s.body[0]).filter(p => Pociag.can(l, s, p)),
    play(l, s, p) { const body = [p, ...s.body], cars = s.cars.slice(), w = { ...s.w }, z = { ...s.z };
      if (w[p] != null) { cars.push(w[p]); delete w[p]; } else body.pop();
      if (z[p] != null) { cars.pop(); body.pop(); delete z[p]; }
      return { body, cars, w, z }; },
    status(l, s) { if (!Object.keys(s.z).length) return 'won'; return Pociag.moves(l, s).length ? 'play' : 'lost'; }
  };

  // ---------- Zagięcie ---------- level {w,h,c:[znak lub 0], tw, th}. Ruch [strona 'L','P','G','D', ile].
  const Zagiecie = {
    start: l => ({ w: l.w, h: l.h, c: l.c.slice() }),
    folds(s) { const o = []; for (let k = 1; k <= s.w / 2; k++) { o.push(['L', k]); if (k < s.w / 2) o.push(['P', k]); } for (let k = 1; k <= s.h / 2; k++) { o.push(['G', k]); if (k < s.h / 2) o.push(['D', k]); } return o; },
    pairs(s, [d, k]) { const o = []; for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { let X = x, Y = y; if (d === 'L' && x < k) X = 2 * k - 1 - x; else if (d === 'P' && x >= s.w - k) X = 2 * (s.w - k) - 1 - x; else if (d === 'G' && y < k) Y = 2 * k - 1 - y; else if (d === 'D' && y >= s.h - k) Y = 2 * (s.h - k) - 1 - y; else continue; o.push([y * s.w + x, Y * s.w + X]); } return o; },
    bad: (s, m) => Zagiecie.pairs(s, m).filter(([a, b]) => s.c[a] && s.c[b] && s.c[a] !== s.c[b]),
    fits(l, s, [d, k]) { return d === 'L' || d === 'P' ? s.w - k >= l.tw : s.h - k >= l.th; },
    moves: (l, s) => Zagiecie.folds(s).filter(m => Zagiecie.fits(l, s, m) && !Zagiecie.bad(s, m).length),
    play(l, s, m) { const c = s.c.slice(); for (const [a, b] of Zagiecie.pairs(s, m)) if (c[a]) c[b] = c[a]; const [d, k] = m, n = []; const x0 = d === 'L' ? k : 0, x1 = d === 'P' ? s.w - k : s.w, y0 = d === 'G' ? k : 0, y1 = d === 'D' ? s.h - k : s.h;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) n.push(c[y * s.w + x]); return { w: x1 - x0, h: y1 - y0, c: n }; },
    status(l, s) { if (s.w === l.tw && s.h === l.th) return 'won'; return Zagiecie.moves(l, s).length ? 'play' : 'lost'; }
  };

  // ---------- Dwa stosy ---------- level {rows:[ile kart], c:[wartość 0-12], top:[a,b], deck:[...]}. Ruch [karta, stos] albo ['t', stos].
  const cover = l => { const o = []; let i = 0; l.rows.forEach((n, r) => { for (let k = 0; k < n; k++) o.push(r + 1 < l.rows.length ? [i + n, i + n + 1] : []), i++; }); // karta k w rzędzie r leży pod kartami k i k+1 niżej
    i = 0; l.rows.forEach((n) => { for (let k = 0; k < n; k++) { if (o[i + k].length) o[i + k] = [i + n + k, i + n + k + 1]; } i += n; }); return o; };
  const near = (a, b) => { const d = Math.abs(a - b); return d === 1 || d === 12; };
  const Stosy = {
    cover, near, start: l => ({ gone: l.c.map(() => false), top: l.top.slice(), d: 0 }),
    free: (l, s, i) => !s.gone[i] && (l._c ??= cover(l))[i].every(j => s.gone[j]),
    moves(l, s) { const o = []; for (let i = 0; i < l.c.length; i++) if (Stosy.free(l, s, i)) for (const p of [0, 1]) if (near(l.c[i], s.top[p])) o.push([i, p]); if (s.d < l.deck.length) o.push(['t', 0], ['t', 1]); return o; },
    play(l, s, [i, p]) { const n = { gone: s.gone.slice(), top: s.top.slice(), d: s.d }; if (i === 't') n.top[p] = l.deck[n.d++]; else { n.gone[i] = true; n.top[p] = l.c[i]; } return n; },
    status(l, s) { if (s.gone.every(Boolean)) return 'won'; return Stosy.moves(l, s).length ? 'play' : 'lost'; }
  };
  const api = { Kolejka, Pociag, Zagiecie, Stosy, CAP, adj };
  if (typeof module !== 'undefined') module.exports = api; else root.Engine2 = api;
})(typeof self !== 'undefined' ? self : this);
