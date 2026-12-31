// Reguły trzech gier. Ten sam plik ładuje strona i boty.
(function (root) {
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ---------- Kamyki ----------
  // level.stones: [x, y, z, liczba, kolor], x i y w połówkach pola. Stan: {gone:[bool], shelf:[id], pend:null|[[id,id,id]...]}
  const SHELF = 7;
  const Kamyki = {
    start: l => ({ gone: l.stones.map(() => false), shelf: [], pend: null }),
    free(l, s, i) {
      if (s.gone[i]) return false; const a = l.stones[i];
      return !l.stones.some((b, j) => !s.gone[j] && b[2] > a[2] && Math.abs(b[0] - a[0]) < 2 && Math.abs(b[1] - a[1]) < 2);
    },
    moves(l, s) { return s.pend ? s.pend.map((_, i) => i) : l.stones.map((_, i) => i).filter(i => Kamyki.free(l, s, i)); },
    triples(l, shelf, id) { // różne trójki z nowym kamieniem
      const o = shelf.filter(i => i !== id), out = [], seen = new Set();
      for (let a = 0; a < o.length; a++) for (let b = a + 1; b < o.length; b++) {
        const t = [id, o[a], o[b]], st = t.map(i => l.stones[i]), n = st.map(q => q[3]).sort((p, q) => p - q);
        const same = n[0] === n[2], run = n[1] === n[0] + 1 && n[2] === n[1] + 1 && st.every(q => q[4] === st[0][4]);
        if (!same && !run) continue;
        const k = st.map(q => q[3] + '.' + q[4]).sort().join();
        if (!seen.has(k)) { seen.add(k); out.push(t); }
      } return out;
    },
    play(l, s, m) {
      const n = { gone: s.gone.slice(), shelf: s.shelf.slice(), pend: null };
      if (s.pend) { const t = s.pend[m]; n.shelf = n.shelf.filter(i => !t.includes(i)); return n; }
      n.gone[m] = true; n.shelf.push(m);
      const t = Kamyki.triples(l, n.shelf, m);
      if (t.length === 1) n.shelf = n.shelf.filter(i => !t[0].includes(i)); else if (t.length > 1) n.pend = t;
      return n;
    },
    status(l, s) { if (s.pend) return 'play'; if (s.gone.every(Boolean)) return 'won'; return s.shelf.length >= SHELF ? 'lost' : 'play'; }
  };

  // ---------- Strzałki ----------
  // level: {n, a:[kierunek 0 góra,1 prawo,2 dół,3 lewo, -1 puste]}. Stan: tablica kierunków.
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  const Strzalki = {
    start: l => l.a.slice(),
    blocker(l, s, i) { let x = i % l.n, y = (i / l.n) | 0; const d = s[i]; for (;;) { x += DX[d]; y += DY[d]; if (x < 0 || y < 0 || x >= l.n || y >= l.n) return -1; if (s[y * l.n + x] >= 0) return y * l.n + x; } },
    near(l, s, i) { const x = i % l.n, y = (i / l.n) | 0, o = []; for (let d = 0; d < 4; d++) { const a = x + DX[d], b = y + DY[d]; if (a >= 0 && b >= 0 && a < l.n && b < l.n && s[b * l.n + a] >= 0) o.push(b * l.n + a); } return o; },
    moves(l, s) { const o = []; for (let i = 0; i < s.length; i++) if (s[i] >= 0 && Strzalki.blocker(l, s, i) < 0) o.push(i); return o; },
    play(l, s, i) { const n = s.slice(); n[i] = -1; for (const j of Strzalki.near(l, s, i)) n[j] = (n[j] + 1) % 4; return n; },
    status(l, s) { if (s.every(v => v < 0)) return 'won'; return Strzalki.moves(l, s).length ? 'play' : 'lost'; }
  };

  // ---------- Samogłoski ----------
  const VOW = 'AĄEĘIOÓUY';
  const skel = w => [...w].map(c => (VOW.includes(c) ? '_' : c)).join('');
  const vows = w => [...w].filter(c => VOW.includes(c));
  function take(bag, need) { const b = bag.slice(); for (const v of need) { const i = b.indexOf(v); if (i < 0) return null; b.splice(i, 1); } return b; }

  const api = { rng, shuffle, SHELF, Kamyki, Strzalki, VOW, skel, vows, take };
  if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(typeof self !== 'undefined' ? self : this);
