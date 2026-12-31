// Reguły gier z rundy 04. Czyste funkcje, wspólne dla strony i botów.
(function (root) {
  const adj = (n, p) => { const x = p % n, y = (p / n) | 0, o = []; if (y) o.push(p - n); if (x) o.push(p - 1); if (x < n - 1) o.push(p + 1); if (y < n - 1) o.push(p + n); return o; };
  const omit = (o, k) => { const n = { ...o }; delete n[k]; return n; };
  // ---------- Śnieżka ---------- level {n, at, rock:[pola], snow:[pola], gate:{pole:największy rozmiar}}. Ruch = sąsiednie pole.
  const Sniezka = {
    start: l => ({ at: l.at, size: 1, snow: l.snow.slice() }),
    can: (l, s, p) => !l.rock.includes(p) && (l.gate[p] == null || s.size <= l.gate[p]),
    moves: (l, s) => adj(l.n, s.at).filter(p => Sniezka.can(l, s, p)),
    play(l, s, p) { const hit = s.snow.includes(p); return { at: p, size: s.size + (hit ? 1 : 0), snow: hit ? s.snow.filter(q => q !== p) : s.snow }; },
    // drogi do osiągalnych zasp bez zebrania innej po drodze
    goals(l, s) { const par = { [s.at]: null }, q = [s.at], o = []; for (const p of q) for (const a of adj(l.n, p)) { if (a in par || !Sniezka.can(l, s, a)) continue; par[a] = p; if (s.snow.includes(a)) { const t = [a]; for (let x = p; x !== s.at; x = par[x]) t.unshift(x); o.push(t); } else q.push(a); } return o; },
    status(l, s) { if (!s.snow.length) return 'won'; return Sniezka.goals(l, s).length ? 'play' : 'lost'; }
  };
  // ---------- Kret ---------- level {n, at, b:[0 pusto, 1 ziemia, 2 kamień, 3 marchewka, 4 korzeń]}. Ruch = sąsiednie pole.
  const Kret = {
    start: l => ({ at: l.at, b: l.b.slice() }),
    can: (l, s, p) => s.b[p] !== 2 && s.b[p] !== 4,
    moves: (l, s) => adj(l.n, s.at).filter(p => Kret.can(l, s, p)),
    // kamień spada w puste pole pod sobą, kret go podtrzymuje
    fall(l, s) { const b = s.b.slice(), f = []; for (let p = l.n * (l.n - 1) - 1; p >= 0; p--) if (b[p] === 2) { let q = p; while (q + l.n < l.n * l.n && b[q + l.n] === 0 && q + l.n !== s.at) q += l.n; if (q !== p) { b[p] = 0; b[q] = 2; f.push([p, q]); } } return { b, f }; },
    play(l, s, p) { const b = s.b.slice(); b[p] = 0; const r = Kret.fall(l, { at: p, b }); return { at: p, b: r.b }; },
    left: s => s.b.filter(v => v === 3).length,
    // stan wart zapamiętania to plansza i pole, więc przegraną sprawdzam przeszukaniem z limitem
    winnable(l, s, cap = 6000) { const seen = new Set(), st = [s]; let n = 0; while (st.length) { if (n++ > cap) return null; const x = st.pop(); if (!Kret.left(x)) return true; const k = x.at + '|' + x.b.join(''); if (seen.has(k)) continue; seen.add(k); for (const m of Kret.moves(l, x)) st.push(Kret.play(l, x, m)); } return false; },
    status(l, s) { if (!Kret.left(s)) return 'won'; const seen = new Set([s.at]), q = [s.at]; for (const p of q) for (const a of adj(l.n, p)) if (!seen.has(a) && Kret.can(l, s, a)) { seen.add(a); q.push(a); } return q.length > 1 ? 'play' : 'lost'; }
  };
  // ---------- Farby ---------- level {w, h, c:[0 pusto, 1 czerwona, 2 żółta, 4 niebieska], want:{3,6,5: ile}}. Ruch [z, na].
  const Farby = {
    start: l => ({ c: l.c.slice(), want: { ...l.want } }),
    near: (l, a, b) => Math.abs(a % l.w - b % l.w) + Math.abs((a / l.w | 0) - (b / l.w | 0)) === 1,
    can(l, s, [a, b]) { const x = s.c[a], y = s.c[b]; return x > 0 && y > 0 && x !== y && Farby.near(l, a, b) && s.want[x + y] > 0; },
    moves(l, s) { const o = []; for (let p = 0; p < s.c.length; p++) { if (p % l.w < l.w - 1 && Farby.can(l, s, [p, p + 1])) o.push([p, p + 1]); if (p + l.w < s.c.length && Farby.can(l, s, [p, p + l.w])) o.push([p, p + l.w]); } return o; },
    play(l, s, [a, b]) { const c = s.c.slice(), k = c[a] + c[b]; c[a] = c[b] = 0; return { c, want: { ...s.want, [k]: s.want[k] - 1 } }; },
    status(l, s) { if (!s.c.some(Boolean)) return 'won'; return Farby.moves(l, s).length ? 'play' : 'lost'; }
  };
  // ---------- Żaby ---------- level {f:[ile żab na liściu]}. Stos skacze dokładnie o tyle, ile ma żab, i musi trafić na żaby. Ruch [z, na].
  const Zaby = {
    start: l => l.f.slice(),
    moves(l, s) { const o = []; s.forEach((k, i) => { if (k) for (const j of [i - k, i + k]) if (s[j] > 0) o.push([i, j]); }); return o; },
    play: (l, s, [a, b]) => s.map((k, i) => i === a ? 0 : i === b ? k + s[a] : k),
    status(l, s) { if (s.filter(Boolean).length === 1) return 'won'; return Zaby.moves(l, s).length ? 'play' : 'lost'; }
  };
  const api = { Sniezka, Kret, Farby, Zaby, adj };
  if (typeof module !== 'undefined') module.exports = api; else root.Engine4 = api;
})(typeof self !== 'undefined' ? self : this);
