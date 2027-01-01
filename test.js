// Controlli automatici: node test.js
const G = require('./gioco'), C = require('./public/carte'), assert = require('assert');
for (let k = 0; k < 4000; k++) { const pv = 1 + Math.floor(k / 40) % 10, centro = 1 + k % 40; if (C.valore(centro) === pv) continue; const c = G.cartella(centro, pv); assert.equal(c.length, 25); assert.equal(new Set(c).size, 25); assert(c.every(n => n >= 1 && n <= 40)); assert.equal(c[12], centro); assert(c.slice(0, 4).every(n => C.valore(n) === pv), 'poker in alto a sinistra'); }
assert.equal(C.POSTI.cinco.length, 12);
{ const c = Array.from({ length: 25 }, (_, i) => i + 1), ok = l => C.manca(c, 'cinco', n => l.includes(n - 1)) === 0; for (let k = 0; k < 5; k++) { assert(ok([0, 1, 2, 3, 4].map(x => k * 5 + x)), 'riga'); assert(ok([0, 1, 2, 3, 4].map(x => x * 5 + k)), 'colonna'); } assert(ok([0, 6, 12, 18, 24]) && ok([4, 8, 12, 16, 20]), 'diagonali'); assert(!ok([0, 1, 2, 3, 5])); } assert.equal(C.nome(7), 'Sette di denari'); assert.equal(C.nome(40), 'Re di bastoni');
for (const p of [0, 50, 150, 1230, 9950]) { const d = G.divisione(p); assert.equal(d.reduce((s, x) => s + x.valore, 0), p); assert(d.every(x => x.valore % 10 === 0)); if (p % 50 === 0) assert(d.every(x => x.valore === p / 5)); }
let ora = Date.now(); Date.now = () => ora;
const apri = (n, opz = () => {}) => { const h = G.create('G0'), t = [h]; for (let i = 1; i < n; i++) t.push(G.join(h.code, 'G' + i)); const r = G.rooms.get(h.code), fa = (i, type, x = {}) => G.act(h.code, t[i].token, { type, ...x }); opz(fa); return { h, t, r, fa }; };
const avanti = ms => { for (let e = ora + ms; ora < e;) { ora += 200; for (const r of G.rooms.values()) [...r.players, ...r.screens].forEach(p => { p.seen = ora; }); G.tick(ora); } };
const chiama = (g, i) => { for (const v of C.PREMI) try { g.fa(i, 'vinco', { v }); } catch (e) { assert(e.user, e.stack); } };
let carte = 0, partite = 0;
for (let k = 0; k < 160; k++) {
  const g = apri(1 + k % 9, fa => { fa(0, 'prezzo', { v: [0, 50, 100, 200, 500][k % 5] }); fa(0, 'ritmo', { v: 'veloce' }); }), { r } = g;
  assert.throws(() => g.fa(0, 'start'), /comprato/); g.t.forEach((_, i) => { if (i < 10) g.fa(i, 'compra', { n: g.t.length > 5 ? 1 : 1 + (k + i) % 2 }); });
  for (let giro = 0; giro < 2; giro++) {
    g.fa(0, 'start'); assert.throws(() => g.fa(0, 'compra', { n: 1 }), /prima di cominciare/);
    for (let x = 0; r.phase === 'gioco'; x++) { assert(x < 4000, 'la partita finisce'); avanti(1000); if (k % 6) { g.t.forEach((_, i) => chiama(g, i)); if (r.chiusura) { const n = r.estratti.length; assert.throws(() => g.fa(0, 'conferma'), /attimo/); avanti(90000); assert(r.chiusura && r.estratti.length === n, 'il gioco resta fermo'); g.fa(0, 'conferma'); } } }
    if (k % 6) { carte += r.estratti.length; partite++; }
    assert(r.premi.every(p => p.a && p.a.reduce((s, x) => s + x.valore, 0) === p.valore), 'ogni bicchiere è stato pagato per intero');
    assert.equal(r.players.reduce((s, p) => s + p.saldo, 0), 0, 'i conti tornano'); assert(r.players.every(p => p.saldo % 10 === 0), 'solo multipli di 10 centesimi');
    const set = new Set(r.estratti); for (const p of r.premi) for (const a of p.a) for (const id of a.cartelle) assert.equal(C.manca(r.players.flatMap(p => p.cartelle).find(c => c.id === id).carte, p.nome, n => set.has(n)), 0);
    const v = G.view(r, r.players[0]), s = {}; r.players.forEach(p => { s[p.name] = p.saldo; }); v.pagamenti.forEach(p => { s[p.da] += p.v; s[p.a] -= p.v; }); assert(Object.values(s).every(x => !x), 'i pagamenti chiudono i conti');
    g.fa(0, 'ancora'); assert.equal(r.phase, 'lobby');
  }
}
{ const g = apri(4); [3, 3, 2, 2].forEach((n, i) => g.fa(i, 'compra', { n })); assert.equal(new Set(g.r.players.flatMap(p => p.cartelle.map(c => c.carte[12]))).size, 10, 'dieci centri diversi'); assert.equal(new Set(g.r.players.flatMap(p => p.cartelle.map(c => C.valore(c.carte[0])))).size, 10, 'dieci poker diversi'); assert.throws(() => g.fa(1, 'start'), /solo chi guida/); assert.throws(() => g.fa(1, 'compra', { n: 1 }), /finite/); g.fa(1, 'togli'); assert.throws(() => g.fa(0, 'compra', { n: 2 }), /una sola/); g.fa(0, 'compra', { n: 1 }); assert.throws(() => g.fa(1, 'compra', { n: 1 }), /finite/); g.fa(0, 'togli'); g.fa(1, 'cambia'); assert.equal(g.r.players[1].cartelle.length, 2); for (const n of ['x', -3, 0, null, 11]) assert.throws(() => g.fa(1, 'compra', { n }));
  g.fa(0, 'start'); assert.throws(() => g.fa(0, 'vinco', { v: 'cinco' }), /Controlla bene/); assert.throws(() => g.fa(0, 'vinco', { v: 'boh' }), /sconosciuta/); avanti(20000); g.fa(0, 'pausa'); const n = g.r.estratti.length; assert(n > 1); avanti(60000); assert.equal(g.r.estratti.length, n, 'la pausa ferma'); g.fa(0, 'pausa'); avanti(20000); assert(g.r.estratti.length > n);
  // Il centro: chi lo ha lo prende, poi non si può più chiedere
  while (g.r.chiusura === null && g.r.phase === 'gioco') { avanti(1000); g.t.forEach((_, i) => { try { g.fa(i, 'vinco', { v: 'centro' }); } catch (e) { assert(e.user); } }); } avanti(4000); g.fa(0, 'conferma'); assert.throws(() => g.fa(0, 'vinco', { v: 'centro' }), /già stato preso/);
  const altri = JSON.stringify(G.view(g.r, g.r.players[0])); assert(!altri.includes(g.t[1].token)); g.fa(0, 'annulla'); assert(g.r.players.every(p => p.saldo === 0), 'annullare restituisce tutto'); g.fa(0, 'leave'); assert.equal(g.r.hostId, g.r.players[0].id); }
{ const g = apri(2); g.t.forEach((_, i) => g.fa(i, 'compra', { n: 2 })); g.fa(0, 'start'); g.fa(1, 'leave'); const s = G.join(g.h.code, 'g1'); assert.equal(G.view(g.r, g.r.players.find(p => p.token === s.token)).cartelle.length, 2, 'chi rientra ritrova le cartelle'); }
{ const tv = G.tv(), h = G.join(tv.code, 'Capo'), r = G.rooms.get(tv.code); assert.equal(r.hostId, r.players[0].id); const tv2 = G.tv(); G.act(h.code, h.token, { type: 'collega', codice: tv2.code }); assert.equal(r.screens.length, 2);
  G.state(tv2.code, tv2.token, 1).then(v => { assert.equal(v.code, tv.code, 'la TV segue la stanza'); console.log(`Tutto a posto. In media una partita dura ${(carte / partite).toFixed(1)} carte.`); process.exit(0); }).catch(e => { console.error(e); process.exit(1); }); }
