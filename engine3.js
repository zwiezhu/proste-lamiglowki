// Reguły gier z rundy 03. Ten sam plik ładuje strona i boty.
(function (root) {
  // ---------- Układ (Kamyki jako układanie) ---------- level {n, seq:[liczba,...], x:[zajęte pola, w stanie -1]}. Ruch [miejsce na ręce, pole].
  const HAND = 3;
  const Uklad = {
    start: l => ({ b: Array.from({ length: l.n * l.n }, (_, i) => ((l.x || []).includes(i) ? -1 : null)), hand: l.seq.slice(0, HAND), d: HAND, hit: [] }),
    ok(t) { const d = t[1] - t[0]; return Math.abs(d) === 1 && t[2] - t[1] === d; }, // schodek: 3-4-5 albo 5-4-3
    hits(l, b, p) { const x = p % l.n, y = (p / l.n) | 0, out = new Set(); for (const [dx, dy] of [[1, 0], [0, 1]]) for (let o = -2; o <= 0; o++) { const c = [0, 1, 2].map(i => [x + dx * (o + i), y + dy * (o + i)]); if (c.some(([a, e]) => a < 0 || e < 0 || a >= l.n || e >= l.n)) continue; const q = c.map(([a, e]) => e * l.n + a); if (q.every(i => b[i]) && Uklad.ok(q.map(i => b[i]))) q.forEach(i => out.add(i)); } return [...out]; },
    moves(l, s) { const o = []; s.hand.forEach((h, i) => { if (h) s.b.forEach((v, p) => { if (!v) o.push([i, p]); }); }); return o; },
    play(l, s, [i, p]) { const b = s.b.slice(), hand = s.hand.slice(); b[p] = hand[i]; hand[i] = l.seq[s.d] || null; const hit = Uklad.hits(l, b, p); for (const q of hit) b[q] = null; return { b, hand, d: s.d + 1, hit }; },
    status(l, s) { if (s.hand.every(h => !h)) return 'won'; return s.b.some(v => !v) ? 'play' : 'lost'; }
  };
  // ---------- Kolejka jednym ogonkiem ---------- level.q [kolor...]. Ruch = początek grupy.
  const group = (s, i) => { let a = i, b = i; while (a && s[a - 1] === s[i]) a--; while (b < s.length - 1 && s[b + 1] === s[i]) b++; return [a, b]; };
  const Ogonek = {
    group, start: l => l.q.slice(),
    moves(l, s) { const o = []; for (let i = 0; i < s.length;) { const [a, b] = group(s, i); if (b > a) o.push(a); i = b + 1; } return o; },
    play(l, s, i) { const [a, b] = group(s, i); return b > a ? [...s.slice(0, a), ...s.slice(b + 1)] : s; },
    status(l, s) { if (!s.length) return 'won'; return Ogonek.moves(l, s).length ? 'play' : 'lost'; }
  };
  // ---------- Zamiana samogłosek ---------- level {g:grupa, w:[słowa na start]}. Ruch [poleA, poleB] jako [słowo, litera].
  const VOW = 'AĄEĘIOÓUY';
  const Zamiana = {
    start: l => l.w.slice(),
    play(l, s, [[a, i], [b, j]]) { const m = s.map(w => [...w]); [m[a][i], m[b][j]] = [m[b][j], m[a][i]]; return m.map(w => w.join('')); },
    ok: (l, s, m, known) => { const n = Zamiana.play(l, s, m); return n.join() !== s.join() && n.every(w => known.has(w)); }, VOW
  };
  // ---------- Koszyk ---------- level {w,h,c:[owoc lub 0]}. Ruch [x0,y0,x1,y1].
  const Koszyk = {
    start: l => l.c.slice(),
    inside(l, s, [a, b, c, d]) { const o = []; for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) if (s[y * l.w + x]) o.push(y * l.w + x); return o; },
    ok(l, s, m) { const o = Koszyk.inside(l, s, m); return o.length > 1 && o.every(i => s[i] === s[o[0]]); },
    moves(l, s) { const seen = new Set(), o = []; for (let b = 0; b < l.h; b++) for (let a = 0; a < l.w; a++) for (let d = b; d < l.h; d++) for (let c = a; c < l.w; c++) { const m = [a, b, c, d], q = Koszyk.inside(l, s, m); if (q.length < 2) continue; if (!q.every(i => s[i] === s[q[0]])) break; const k = q.join(); if (!seen.has(k)) { seen.add(k); o.push(m); } } return o; },
    play(l, s, m) { const n = s.slice(); for (const i of Koszyk.inside(l, s, m)) n[i] = 0; return n; },
    status(l, s) { if (s.every(v => !v)) return 'won'; return Koszyk.moves(l, s).length ? 'play' : 'lost'; }
  };
  // ---------- Kameleon ---------- level {n, at, col, rock:[], leaf:{pole:kolor}, fly:{pole:kolor}}. Ruch = pole obok.
  const adj = (n, p) => { const x = p % n, o = []; if (p >= n) o.push(p - n); if (x < n - 1) o.push(p + 1); if (p < n * n - n) o.push(p + n); if (x) o.push(p - 1); return o; };
  const Kameleon = {
    start: l => ({ at: l.at, col: l.col, leaf: { ...l.leaf }, fly: { ...l.fly } }),
    can: (l, s, p) => adj(l.n, s.at).includes(p) && !l.rock.includes(p) && (s.fly[p] == null || s.fly[p] === s.col),
    moves: (l, s) => adj(l.n, s.at).filter(p => Kameleon.can(l, s, p)),
    play(l, s, p) { const n = { at: p, col: s.col, leaf: { ...s.leaf }, fly: { ...s.fly } }; if (n.leaf[p] != null) { n.col = n.leaf[p]; delete n.leaf[p]; } if (n.fly[p] != null) delete n.fly[p]; return n; },
    // pola, do których można dojść bez zmiany stanu, i cele na ich brzegu
    goals(l, s) { const par = { [s.at]: null }, q = [s.at], o = []; for (const p of q) for (const a of adj(l.n, p)) { if (a in par || l.rock.includes(a)) continue; if (s.fly[a] != null && s.fly[a] !== s.col) continue; par[a] = p; if (s.leaf[a] != null || s.fly[a] != null) { const t = [a]; for (let x = p; x !== s.at; x = par[x]) t.unshift(x); o.push(t); } else q.push(a); } return o; },
    status(l, s) { if (!Object.keys(s.fly).length) return 'won'; return Kameleon.goals(l, s).length ? 'play' : 'lost'; }
  };
  // ---------- Domino sylabowe ---------- level.w [[sylaba,sylaba],...]. Ruch = numer słowa.
  const Domino = {
    start: () => [],
    moves: (l, s) => l.w.map((_, i) => i).filter(i => !s.includes(i) && (!s.length || l.w[s[s.length - 1]][1] === l.w[i][0])),
    play: (l, s, i) => [...s, i],
    status(l, s) { if (s.length === l.w.length) return 'won'; return Domino.moves(l, s).length ? 'play' : 'lost'; }
  };
  const api = { Uklad, Ogonek, Zamiana, Koszyk, Kameleon, Domino, HAND };
  if (typeof module !== 'undefined') module.exports = api; else root.Engine3 = api;
})(typeof self !== 'undefined' ? self : this);
