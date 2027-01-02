// Reguły gier z rundy 05. Czyste funkcje, wspólne dla strony i botów. Każda gra: start, moves, play, status.
(function (root) {
  const adj = (w, h, p) => { const x = p % w, y = (p / w) | 0, o = []; if (y) o.push(p - w); if (x) o.push(p - 1); if (x < w - 1) o.push(p + 1); if (y < h - 1) o.push(p + w); return o; };
  const G = {};
  // Waga: level {w:[wagi], lim}. Stan {s:[0 leży, -1 lewa, 1 prawa], d: prawa minus lewa}. Ruch [owoc, strona].
  G.waga = {
    start: l => ({ s: l.w.map(() => 0), d: 0 }),
    moves: (l, s) => l.w.flatMap((w, i) => s.s[i] ? [] : [-1, 1].filter(k => Math.abs(s.d + k * w) <= l.lim).map(k => [i, k])),
    play: (l, s, [i, k]) => ({ s: s.s.map((v, j) => j === i ? k : v), d: s.d + k * l.w[i] }),
    status: (l, s) => s.s.every(Boolean) ? (s.d ? 'lost' : 'won') : G.waga.moves(l, s).length ? 'play' : 'lost'
  };
  // Czekolada: level {w,h,k: ile kostek dla każdego,c:[0, 1 orzech]}. Stan: lista kawałków [x,y,w,h]. Ruch [kawałek, 0 pion / 1 poziom, ile pól od brzegu].
  G.czekolada = {
    start: l => [[0, 0, l.w, l.h]],
    count(l, [x, y, w, h]) { let a = 0; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) a += l.c[j * l.w + i]; return a; },
    fair: (l, p) => { const n = G.czekolada.count(l, p); return n > 0 && p[2] * p[3] === l.k * n; },
    cut: ([x, y, w, h], v, k) => v ? [[x, y, w, k], [x, y + k, w, h - k]] : [[x, y, k, h], [x + k, y, w - k, h]],
    all(l, p) { const o = []; if (G.czekolada.count(l, p) > 1) { for (let k = 1; k < p[2]; k++) o.push([0, k]); for (let k = 1; k < p[3]; k++) o.push([1, k]); } return o; },
    // zły kawałek: niesprawiedliwy albo taki, którego nie da się już sprawiedliwie przełamać
    bad: (l, p) => !G.czekolada.fair(l, p) || G.czekolada.count(l, p) > 1 && !G.czekolada.all(l, p).some(([v, k]) => G.czekolada.cut(p, v, k).every(q => G.czekolada.fair(l, q))),
    moves: (l, s) => s.flatMap((p, i) => G.czekolada.all(l, p).map(([v, k]) => [i, v, k])),
    play: (l, s, [i, v, k]) => [...s.filter((_, j) => j !== i), ...G.czekolada.cut(s[i], v, k)],
    status: (l, s) => s.some(p => G.czekolada.bad(l, p)) ? 'lost' : s.every(p => G.czekolada.count(l, p) === 1) ? 'won' : 'play'
  };
  // Szuflady: level {words:[...], st:['litery, wierzch na końcu']}. Stan {n:[ile zostało], i}. Ruch = numer stosu.
  G.szuflady = {
    start: l => ({ n: l.st.map(x => x.length), i: 0 }),
    moves: (l, s) => l.st.map((_, i) => i).filter(i => s.n[i] && l.st[i][s.n[i] - 1] === l.words.join('')[s.i]),
    play: (l, s, m) => ({ n: s.n.map((v, i) => i === m ? v - 1 : v), i: s.i + 1 }),
    status: (l, s) => s.i === l.words.join('').length ? 'won' : G.szuflady.moves(l, s).length ? 'play' : 'lost'
  };
  // Pszczoła: level {w,h,at,f:[pola]}. Stan {at,f,d: ostatni kierunek}. Ruch = kierunek 0 góra 1 prawo 2 dół 3 lewo.
  const D = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  G.pszczola = {
    start: l => ({ at: l.at, f: l.f.slice(), d: -1 }),
    to(l, s, d) { let x = s.at % l.w, y = (s.at / l.w) | 0; for (;;) { x += D[d][0]; y += D[d][1]; if (x < 0 || y < 0 || x >= l.w || y >= l.h) return -1; if (s.f.includes(y * l.w + x)) return y * l.w + x; } },
    moves: (l, s) => [0, 1, 2, 3].filter(d => (s.d < 0 || d !== (s.d + 2) % 4) && G.pszczola.to(l, s, d) >= 0),
    play(l, s, d) { const p = G.pszczola.to(l, s, d); return { at: p, f: s.f.filter(q => q !== p), d }; },
    status: (l, s) => !s.f.length ? 'won' : G.pszczola.moves(l, s).length ? 'play' : 'lost'
  };
  // Matrioszki: level {n,d:{pole:rozmiar}}. Stan {pole:[zewnętrzna, najmniejsza w środku]}. Ruch [pole, kierunek].
  G.matrioszki = {
    start: l => Object.fromEntries(Object.entries(l.d).map(([p, v]) => [p, [v, v]])),
    hit(l, s, p, d) { let x = p % l.n, y = (p / l.n) | 0; for (;;) { x += D[d][0]; y += D[d][1]; if (x < 0 || y < 0 || x >= l.n || y >= l.n) return -1; if (s[y * l.n + x]) return y * l.n + x; } },
    moves(l, s) { const o = []; for (const p in s) for (let d = 0; d < 4; d++) { const q = G.matrioszki.hit(l, s, +p, d); if (q >= 0 && s[q][0] === s[p][0] + 1 && s[q][1] === s[q][0]) o.push([+p, d]); } return o; },
    play(l, s, [p, d]) { const q = G.matrioszki.hit(l, s, p, d), n = { ...s }; n[q] = [s[q][0], s[p][1]]; delete n[p]; return n; },
    status(l, s) { const m = Math.max(...Object.values(l.d)); return Object.values(s).every(v => v[0] === m) ? 'won' : G.matrioszki.moves(l, s).length ? 'play' : 'lost'; }
  };
  // Walizka: level {w,h,p:[[[x,y],...],...]}. Stan {b:[0 lub numer klocka+1], u:[wrzucone]}. Ruch [klocek, kolumna].
  G.walizka = {
    start: l => ({ b: Array(l.w * l.h).fill(0), u: [] }),
    drop(l, s, [i, x]) { const c = l.p[i], pw = Math.max(...c.map(q => q[0])) + 1, ph = Math.max(...c.map(q => q[1])) + 1; if (x < 0 || x + pw > l.w) return -1; const fits = y => c.every(([a, b]) => b + y < 0 || (b + y < l.h && !s.b[(b + y) * l.w + a + x])); let y = -ph; while (fits(y + 1)) y++; return y < 0 ? -1 : y; },
    moves(l, s) { const o = []; l.p.forEach((_, i) => { if (!s.u.includes(i)) for (let x = 0; x < l.w; x++) if (G.walizka.drop(l, s, [i, x]) >= 0) o.push([i, x]); }); return o; },
    play(l, s, [i, x]) { const y = G.walizka.drop(l, s, [i, x]), b = s.b.slice(); for (const [a, c] of l.p[i]) b[(c + y) * l.w + a + x] = i + 1; return { b, u: [...s.u, i] }; },
    holes: (l, s) => s.b.map((_, p) => p).filter(p => { if (s.b[p]) return false; for (let q = p - l.w; q >= 0; q -= l.w) if (s.b[q]) return true; return false; }),
    status: (l, s) => s.u.length === l.p.length ? 'won' : G.walizka.holes(l, s).length || !G.walizka.moves(l, s).length ? 'lost' : 'play'
  };
  // Portmonetka: level {coins:[...], items:[ceny]}. Stan {u:[wydane monety], i, paid}. Ruch = numer monety.
  G.portmonetka = {
    start: () => ({ u: [], i: 0, paid: 0 }),
    moves: (l, s) => l.coins.map((_, j) => j).filter(j => !s.u.includes(j) && s.paid + l.coins[j] <= l.items[s.i]),
    play(l, s, j) { const paid = s.paid + l.coins[j], ok = paid === l.items[s.i]; return { u: [...s.u, j].sort((a, b) => a - b), i: s.i + (ok ? 1 : 0), paid: ok ? 0 : paid }; },
    status: (l, s) => s.i === l.items.length ? 'won' : G.portmonetka.moves(l, s).length ? 'play' : 'lost'
  };
  // Schodki: level {cols:[[karty, odkryta na końcu]], p:[a,b]}. Stan {n:[ile w kolumnie], p}. Ruch [kolumna, stos].
  G.schodki = {
    start: l => ({ n: l.cols.map(c => c.length), p: l.p.slice() }),
    moves(l, s) { const o = []; s.n.forEach((n, i) => { if (n) s.p.forEach((v, k) => { if (Math.abs(l.cols[i][n - 1] - v) === 1) o.push([i, k]); }); }); return o; },
    play: (l, s, [i, k]) => ({ n: s.n.map((n, j) => j === i ? n - 1 : n), p: s.p.map((v, j) => j === k ? l.cols[i][s.n[i] - 1] : v) }),
    status: (l, s) => s.n.every(n => !n) ? 'won' : G.schodki.moves(l, s).length ? 'play' : 'lost'
  };
  // Kra: level {w,h,at,home,t:[0 woda, 1 cienka, 2 gruba],fish:[pola]}. Stan {at,t,fish}. Ruch = sąsiednie pole. Kra, z której zejdziesz, traci warstwę.
  G.kra = {
    start: l => ({ at: l.at, t: l.t.slice(), fish: l.fish.slice() }),
    can: (l, s, p) => p === l.home ? !s.fish.length : s.t[p] > 0,
    moves: (l, s) => adj(l.w, l.h, s.at).filter(p => G.kra.can(l, s, p)),
    play(l, s, p) { const t = s.t.slice(); t[s.at]--; return { at: p, t, fish: s.fish.filter(q => q !== p) }; },
    // ryby i dom muszą być połączone z pingwinem, inaczej już się nie uda
    cut(l, s) { const seen = new Set([s.at]), q = [s.at]; for (const p of q) for (const a of adj(l.w, l.h, p)) if (!seen.has(a) && (a === l.home || s.t[a] > 0)) { seen.add(a); if (a !== l.home) q.push(a); } return [l.home, ...s.fish].some(p => !seen.has(p)); },
    status: (l, s) => s.at === l.home ? 'won' : G.kra.cut(l, s) || !G.kra.moves(l, s).length ? 'lost' : 'play'
  };
  // ---------- Paski ---------- level {w, h, c:[kolory wierszy, potem kolumn, null = nie ma paska], pre:[], sol:[]}. Ruch = numer paska, który kładzie się na wierzch.
  const Paski = {
    start: l => [...(l.pre || [])],
    moves: (l, s) => l.c.map((_, i) => i).filter(i => l.c[i] != null && s[s.length - 1] !== i),
    play: (l, s, i) => [...s.filter(x => x !== i), i],
    // kolor każdego pola, patrząc z góry
    view(l, s) { const o = []; for (let y = 0; y < l.h; y++) for (let x = 0; x < l.w; x++) { const r = s.indexOf(y), c = s.indexOf(l.h + x), t = Math.max(r, c); o.push(t < 0 ? null : l.c[s[t]]); } return o; },
    goal(l) { return Paski.view(l, l.sol.reduce((s, m) => Paski.play(l, s, m), Paski.start(l))); },
    wrong(l, s) { const a = Paski.view(l, s), b = Paski.goal(l); return a.map((_, i) => i).filter(i => a[i] !== b[i]); },
    status: (l, s) => Paski.wrong(l, s).length ? 'play' : 'won'
  };
  G.paski = Paski;
  // ---------- Łańcuch ---------- level {w, h, g:[kształt pola], p:[wzór], sol:[[pola],...]}. Ruch = pola łańcucha po kolei albo [-1, pole], czyli rozłączenie.
  const Lancuch = {
    start: () => [],
    // czy pola po kolei pasują do wzoru; wzór można czytać z obu stron
    way(l, c) { const k = l.p.length, n = c.length; return n <= k ? [0, 1].filter(d => c.every((p, i) => l.g[p] === l.p[d ? k - 1 - i : i])) : []; },
    moves(l, s) { const used = new Set(s.flat()), o = new Map(), go = c => { if (!Lancuch.way(l, c).length) return; if (c.length === l.p.length) { const k = [...c].sort((a, b) => a - b).join(); if (!o.has(k)) o.set(k, c); return; } for (const a of adj(l.w, l.h, c[c.length - 1])) if (!used.has(a) && !c.includes(a)) go([...c, a]); }; l.g.forEach((_, p) => { if (!used.has(p)) go([p]); }); return [...o.values()]; },
    play: (l, s, m) => m[0] < 0 ? s.filter(c => !c.includes(m[1])) : [...s, m],
    status: (l, s) => s.flat().length === l.g.length ? 'won' : 'play'
  };
  G.lancuch = Lancuch;
  // ---------- Warstwy ---------- level {w, h, n:[ile warstw potrzebuje pole, 0 = nie ma pola], p:[[[x, y],...] klocek], sol:[]}. Stan: pole lewego górnego rogu klocka albo -1. Ruch = [klocek, pole], a [klocek, -1] zdejmuje.
  const Warstwy = {
    start: l => l.p.map(() => -1),
    cells: (l, i, p) => l.p[i].map(([x, y]) => p + y * l.w + x),
    on: (l, i, p) => p >= 0 && p < l.w * l.h && l.p[i].every(([x, y]) => p % l.w + x < l.w && (p / l.w | 0) + y < l.h),
    // ile warstw jeszcze brakuje na każdym polu
    left(l, s, skip = -1) { const n = l.n.slice(); s.forEach((p, i) => { if (p >= 0 && i !== skip) for (const c of Warstwy.cells(l, i, p)) n[c]--; }); return n; },
    fits(l, s, i, p) { if (!Warstwy.on(l, i, p)) return false; const n = Warstwy.left(l, s, i); return Warstwy.cells(l, i, p).every(c => n[c] > 0); },
    moves(l, s) { const o = [], n = Warstwy.left(l, s), seen = new Set(); s.forEach((q, i) => { const k = JSON.stringify(l.p[i]); if (q >= 0 || seen.has(k)) return; seen.add(k); for (let p = 0; p < l.w * l.h; p++) if (Warstwy.on(l, i, p) && Warstwy.cells(l, i, p).every(c => n[c] > 0)) o.push([i, p]); }); return o; },
    play: (l, s, [i, p]) => s.map((q, j) => j === i ? p : q),
    // klocki, które nigdzie się już nie zmieszczą
    dead(l, s) { const m = Warstwy.moves(l, s), ok = new Set(m.map(([i]) => JSON.stringify(l.p[i]))); return s.map((q, i) => i).filter(i => s[i] < 0 && !ok.has(JSON.stringify(l.p[i]))); },
    status: (l, s) => s.every(p => p >= 0) ? 'won' : Warstwy.dead(l, s).length ? 'lost' : 'play'
  };
  G.warstwy = Warstwy;
  // ---------- Szkiełka ---------- poziom jak w Warstwach: n to obrazek (0 puste, 1 jasne, 2 ciemne). Klocki można kłaść wszędzie na planszy, wygrywa taki sam obrazek.
  const Szkielka = {
    start: Warstwy.start, cells: Warstwy.cells, on: Warstwy.on, play: Warstwy.play,
    view(l, s, skip = -1) { const d = l.n.map(() => 0); s.forEach((p, i) => { if (p >= 0 && i !== skip) for (const c of Warstwy.cells(l, i, p)) d[c]++; }); return d; },
    moves(l, s) { const o = []; s.forEach((q, i) => { for (let p = 0; q < 0 && p < l.w * l.h; p++) if (Warstwy.on(l, i, p)) o.push([i, p]); }); return o; },
    // pola za ciemne od razu, a gdy leżą wszystkie klocki, także za jasne
    wrong(l, s) { const d = Szkielka.view(l, s), all = s.every(p => p >= 0); return d.map((_, c) => c).filter(c => d[c] > l.n[c] || (all && d[c] < l.n[c])); },
    status: (l, s) => Szkielka.view(l, s).every((v, c) => v === l.n[c]) ? 'won' : 'play'
  };
  G.szkielka = Szkielka;
  // ---------- Diamenty ---------- level {n, rock:[], hole:[puste miejsca], at:[diamenty], sol:[]}. Ruch = [diament, kierunek]: sunie, aż wpadnie do dziury albo stuknie w klocek, ramkę lub drugi diament. Diament w dziurze już się nie rusza, ale zatrzymuje inne.
  const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const Diamenty = {
    dir: DIR,
    start: l => l.at.slice(),
    to(l, s, i, d) { const [dx, dy] = DIR[d]; let p = s[i]; for (;;) { const x = p % l.n + dx, y = (p / l.n | 0) + dy, q = y * l.n + x; if (x < 0 || y < 0 || x >= l.n || y >= l.n || l.rock.includes(q) || s.includes(q)) return p; p = q; if (l.hole.includes(p)) return p; } },
    moves(l, s) { const o = []; s.forEach((p, i) => l.hole.includes(p) || DIR.forEach((_, d) => { if (Diamenty.to(l, s, i, d) !== p) o.push([i, d]); })); return o; },
    play: (l, s, [i, d]) => s.map((p, j) => j === i ? Diamenty.to(l, s, i, d) : p),
    won: (l, s) => l.hole.every(h => s.includes(h)),
    key: s => s.slice().sort((a, b) => a - b).join(),
    // najkrótsza droga do wygranej albo null, gdy stąd już się nie da; cap ogranicza szukanie
    solve(l, s0, cap = 60000) { const seen = new Set([Diamenty.key(s0)]), q = [[s0, null, null]]; for (const e of q) { const s = e[0]; if (Diamenty.won(l, s)) { const o = []; for (let x = e; x[1]; x = x[1]) o.unshift(x[2]); return o; } if (seen.size > cap) return undefined; for (const m of Diamenty.moves(l, s)) { const t = Diamenty.play(l, s, m), k = Diamenty.key(t); if (!seen.has(k)) { seen.add(k); q.push([t, e, m]); } } } return null; },
    status: (l, s) => Diamenty.won(l, s) ? 'won' : Diamenty.solve(l, s) === null ? 'lost' : 'play'
  };
  G.diamenty = Diamenty;
  // ---------- Taśmy ---------- level {w, h, at:[pole kwadratu], sol:[]}. Stan: [pierwsze, ostatnie pole] każdej taśmy. Ruch = [kwadrat, pierwsze, ostatnie].
  const Tasmy = {
    start: l => l.at.map(p => [p, p]),
    step: (l, [a, b]) => a === b ? 0 : (a / l.w | 0) === (b / l.w | 0) ? 1 : l.w,
    cells(l, r) { const o = [r[0]], k = Tasmy.step(l, r); if (k) for (let p = r[0] + k; p <= r[1]; p += k) o.push(p); return o; },
    owner(l, s, skip = -1) { const o = Array(l.w * l.h).fill(-1); s.forEach((r, i) => { if (i !== skip) for (const p of Tasmy.cells(l, r)) o[p] = i; }); return o; },
    // pola, na które kwadrat i może się rozciągnąć w stronę d, aż do innej taśmy albo brzegu
    reach(l, s, i, d) { const o = Tasmy.owner(l, s, i), [dx, dy] = DIR[d], out = []; let x = l.at[i] % l.w + dx, y = (l.at[i] / l.w | 0) + dy; while (x >= 0 && y >= 0 && x < l.w && y < l.h && o[y * l.w + x] < 0) { out.push(y * l.w + x); x += dx; y += dy; } return out; },
    // taśma wysuwa się tylko w jedną stronę: kwadrat zawsze jest jej końcem
    pull: (l, s, i, d, t) => d === 1 || d === 2 ? [i, l.at[i], t] : [i, t, l.at[i]],
    play: (l, s, [i, a, b]) => s.map((r, j) => j === i ? [a, b] : r),
    status: (l, s) => Tasmy.owner(l, s).every(v => v >= 0) ? 'won' : 'play'
  };
  G.tasmy = Tasmy;
  const api = { G, adj5: adj, D4: D };
  if (typeof module !== 'undefined') module.exports = api; else root.Engine5 = api;
})(typeof self !== 'undefined' ? self : this);
