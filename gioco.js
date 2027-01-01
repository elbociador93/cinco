// Cinco: stanze, cartelle, carte girate, premi e conti. Tutti gli importi sono in centesimi.
const crypto = require('crypto'), C = require('./public/carte');
const rooms = new Map(), spostate = new Map();
const ONLINE_MS = 12000, SCADE = 6 * 3600e3, MAX_CARTELLE = 10, MAX_GIOCATORI = 60;
const MONETA = 10;
const PREMI = C.PREMI;
// Prezzi divisibili per 5 bicchieri a monete da 10 centesimi
const PREZZI = [0, 50, 100, 200, 500], RITMI = { lento: 9000, normale: 6000, veloce: 3500 };
const err = m => { throw Object.assign(new Error(m), { user: true }); };
const caso = n => crypto.randomInt(n), mescola = a => { for (let i = a.length - 1; i > 0; i--) { const j = caso(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const token = () => crypto.randomBytes(16).toString('hex');
const codice = () => { let c; do { c = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[caso(24)]).join(''); } while (rooms.has(c) || spostate.has(c)); return c; };
const nomeOk = s => { const n = String(s || '').replace(/\s+/g, ' ').trim().slice(0, 14); if (!n) err('Scrivi il tuo nome.'); return n; };
const bump = r => { r.v++; r.touched = Date.now(); const w = [...r.waiters]; r.waiters.clear(); w.forEach(f => f()); };
const online = (p, now = Date.now()) => p.open > 0 || now - p.seen < ONLINE_MS;

// ---- Cartelle: 25 carte diverse su 40. Le prime quattro in alto a sinistra hanno lo stesso valore (il poker)
function cartella(centro, pv) {
  const conta = { [C.valore(centro)]: 1 }, altre = [];
  for (const n of mescola(Array.from({ length: 40 }, (_, i) => i + 1))) { const v = C.valore(n); if (v === pv || n === centro || altre.length === 20 || conta[v] === 3) continue; conta[v] = (conta[v] || 0) + 1; altre.push(n); }
  const c = [...mescola([0, 1, 2, 3].map(s => s * 10 + pv)), ...altre]; c.splice(12, 0, centro); return c;
}
// Le cartelle sono 10 in tutto, come nella scatola: ognuna ha al centro un denaro diverso e il poker di un altro valore
function coppie() { for (;;) { const v = mescola([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); if (v.every((pv, i) => pv !== i + 1)) return v; } }
function prendi(room, p, n) {
  for (; n > 0; n--) {
    const presi = room.players.flatMap(x => x.cartelle.map(c => c.carte[12])), liberi = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(d => !presi.includes(d)), centro = liberi[caso(liberi.length)];
    p.cartelle.push({ id: ++room.ultima, carte: cartella(centro, room.coppie[centro - 1]) });
  }
}

// ---- Stanze
const pulita = () => ({ phase: 'lobby', estratti: [], ordine: [], prossimo: 0, pausa: false, premi: [], chiusura: null, vincite: [], piatto: 0, annuncio: null, finita: 0 });
function stanza() {
  const code = codice(), r = { code, v: 1, players: [], screens: [], waiters: new Set(), hostId: null, prezzo: 50, ritmo: 'normale', bicchieri: 'uguali', righe: 'originali', finale: false, resto: {}, coppie: coppie(), partite: 0, ultima: 0, touched: Date.now(), ...pulita() };
  rooms.set(code, r); return r;
}
const trova = c => { c = String(c || '').toUpperCase().trim(); for (let i = 0; i < 5 && spostate.has(c); i++) c = spostate.get(c); return rooms.get(c) || err('Stanza non trovata. Controlla il codice.'); };
const nuovo = (r, name) => { const p = { id: 'g' + crypto.randomBytes(4).toString('hex'), token: token(), name, cartelle: [], saldo: 0, speso: 0, vinto: 0, open: 0, seen: Date.now(), on: true, via: false }; r.players.push(p); if (!r.hostId) r.hostId = p.id; return p; };
const schermo = r => { const s = { id: 's' + token().slice(0, 8), token: token(), tv: true, open: 0, seen: Date.now(), on: true, audio: false }; r.screens.push(s); if (r.screens.length > 6) r.screens.shift(); return s; };
const sess = (r, p) => ({ code: r.code, token: p.token });
function create(name) { const n = nomeOk(name), r = stanza(); return sess(r, nuovo(r, n)); }
function tv() { const r = stanza(); return sess(r, schermo(r)); }
function screen(c) { const r = trova(c), s = schermo(r); bump(r); return sess(r, s); }
function join(c, name) {
  const r = trova(c), n = nomeOk(name), gia = r.players.find(p => p.name.toLowerCase() === n.toLowerCase());
  if (gia) {
    if (!gia.via && online(gia)) err('C\'è già un giocatore con questo nome.');
    // Chi rientra con lo stesso nome ritrova cartelle e conti
    gia.via = false; gia.token = token(); gia.seen = Date.now(); gia.on = true; if (!r.hostId) r.hostId = gia.id; bump(r); return sess(r, gia);
  }
  if (r.players.length >= MAX_GIOCATORI) err('La stanza è piena.');
  const p = nuovo(r, n); bump(r); return sess(r, p);
}
const chi = (r, t) => r.players.find(p => !p.via && p.token === t) || r.screens.find(p => p.token === t) || err('Non sei più in questa stanza.');

// ---- Soldi
const totale = r => r.players.reduce((s, p) => s + p.cartelle.length, 0);
// I soldi nuovi si dividono nei cinque bicchieri, in parti uguali o secondo la difficoltà, e si sommano a quelli non vinti prima
const PESI = { uguali: { centro: 1, angoli: 1, rombo: 1, poker: 1, cinco: 1 }, difficolta: { centro: 1, rombo: 2, cinco: 3, poker: 4, angoli: 5 } };
function divisione(piatto, modo = 'uguali', resto = {}) {
  const pesi = PESI[modo], tot = PREMI.reduce((s, n) => s + pesi[n], 0), ultimo = modo === 'uguali' ? 'cinco' : 'angoli';
  const out = PREMI.map(nome => ({ nome, valore: Math.max(piatto >= 50 ? MONETA : 0, Math.floor(piatto * pesi[nome] / tot / MONETA) * MONETA), prima: resto[nome] || 0, a: null }));
  out.find(x => x.nome === ultimo).valore += piatto - out.reduce((s, x) => s + x.valore, 0);
  out.forEach(x => { x.valore += x.prima; }); return out;
}
const avanzo = r => Object.values(r.resto).reduce((s, x) => s + x, 0);
// Chi deve dare a chi, con meno passaggi possibile
function pagamenti(r) {
  const d = r.players.filter(p => p.saldo < 0).map(p => ({ n: p.name, v: -p.saldo })).sort((a, b) => b.v - a.v), c = r.players.filter(p => p.saldo > 0).map(p => ({ n: p.name, v: p.saldo })).sort((a, b) => b.v - a.v), out = [];
  while (d.length && c.length) { const v = Math.min(d[0].v, c[0].v); out.push({ da: d[0].n, a: c[0].n, v }); d[0].v -= v; c[0].v -= v; if (!d[0].v) d.shift(); if (!c[0].v) c.shift(); }
  // Quello che avanza è dei bicchieri non ancora vinti
  d.forEach(x => out.push({ da: x.n, a: null, v: x.v }));
  return out;
}

// Divide in parti uguali a passi di 10 centesimi; quello che avanza va ai primi che hanno dichiarato
const dividi = (v, n) => { const q = Math.floor(v / n / MONETA) * MONETA; let r = v - q * n; return Array.from({ length: n }, () => { const x = Math.min(MONETA, r); r -= x; return q + x; }); };

// ---- Partita
function start(r) {
  if (!totale(r)) err('Nessuno ha ancora comprato una cartella.');
  r.premi = divisione(totale(r) * r.prezzo, r.bicchieri, r.resto); r.piatto = r.premi.reduce((s, x) => s + x.valore, 0);
  for (const p of r.players) { const c = p.cartelle.length * r.prezzo; p.speso = c; p.saldo -= c; p.vinto = 0; }
  Object.assign(r, { phase: 'gioco', ordine: mescola(Array.from({ length: 40 }, (_, i) => i + 1)), estratti: [], chiusura: null, vincite: [], pausa: false, partite: r.partite + 1, annuncio: { n: 1, tipo: 'via' } });
  r.prossimo = Date.now() + 5000; bump(r);
}
const aperti = r => r.premi.filter(x => !x.a);
const fatta = (r, c, nome) => { const set = new Set(r.estratti); return C.manca(c.carte, nome, n => set.has(n), r.righe) === 0; };
const mie = (r, p, nome) => p.cartelle.filter(c => fatta(r, c, nome)).map(c => c.id);
// Mazzo finito senza dichiarazioni: ogni premio va a chi lo aveva completato per primo, ma solo se prima del Cinco
function primi(r, nome, limite = Infinity) {
  const pos = new Map(r.estratti.map((n, i) => [n, i])), tutte = r.players.flatMap(p => p.cartelle.map(c => ({ p, c, q: Math.min(...C.gruppi(c.carte, nome, r.righe).map(l => Math.max(...l.map(n => pos.get(n))))) })));
  const q = Math.min(...tutte.map(x => x.q)), out = []; out.q = q; if (q > limite) return out;
  for (const x of tutte) if (x.q === q) { const v = out.find(v => v.id === x.p.id); if (v) v.cartelle.push(x.c.id); else out.push({ id: x.p.id, name: x.p.name, nome, cartelle: [x.c.id] }); }
  return out;
}
const suona = (r, tipo, extra) => { r.annuncio = { n: (r.annuncio ? r.annuncio.n : 0) + 1, tipo, ...extra }; };
// Ogni premio si divide per cartella vincente
function assegna(r, vv, now) {
  const vinti = [];
  for (const pr of aperti(r)) {
    const chi = vv.filter(v => v.nome === pr.nome); if (!chi.length) continue;
    const parti = chi.flatMap(v => v.cartelle.map(() => v.id)), quote = dividi(pr.valore, parti.length), per = new Map(); parti.forEach((id, i) => per.set(id, (per.get(id) || 0) + quote[i]));
    pr.a = chi.map(v => { const p = r.players.find(p => p.id === v.id), val = per.get(v.id); p.saldo += val; p.vinto += val; return { id: v.id, name: v.name, valore: val, cartelle: v.cartelle }; });
    vinti.push({ nome: pr.nome, valore: pr.valore, a: pr.a });
  }
  r.chiusura = null; suona(r, 'vinto', { vinti });
  // Con il Cinco la partita finisce e i bicchieri non vinti restano pieni. Nell'ultima mano invece si va avanti finché sono tutti vinti
  if (r.finale ? !aperti(r).length : r.premi.find(x => x.nome === 'cinco').a) { r.resto = {}; aperti(r).forEach(x => { r.resto[x.nome] = x.valore; }); r.phase = 'fine'; r.finita = now; r.prossimo = 0; } else r.prossimo = now + Math.max(6500, RITMI[r.ritmo]) + (r.estratti.length === 40 ? 10000 : 0);
}
function estrai(r, now = Date.now()) {
  if (r.phase !== 'gioco' || r.chiusura || r.estratti.length >= 40) return;
  r.estratti.push(r.ordine[r.estratti.length]);
  r.prossimo = now + RITMI[r.ritmo];
  if (r.estratti.length === 40) r.prossimo = now + 15000;
  bump(r);
}
function annulla(r) { for (const p of r.players) { p.saldo += p.speso - p.vinto; p.speso = p.vinto = 0; } Object.assign(r, pulita()); }
function lobby(r) { for (const p of r.players) { p.speso = p.vinto = 0; } r.players = r.players.filter(p => !p.via || p.saldo); r.players.forEach(p => { if (p.via) p.cartelle = []; }); Object.assign(r, pulita()); }
function esci(r, p) {
  p.via = true; p.token = ''; p.open = 0;
  if (r.phase === 'lobby') { p.cartelle = []; if (!p.saldo) r.players = r.players.filter(x => x !== p); }
  if (r.hostId === p.id) { const v = r.players.filter(x => !x.via), n = v.find(x => online(x)) || v[0]; r.hostId = n ? n.id : null; }
}
function act(c, t, b) {
  const r = trova(c), me = chi(r, t), now = Date.now(); me.seen = now;
  const capo = () => { if (me.id !== r.hostId) err('Può farlo solo chi guida la partita.'); }, inLobby = () => { if (r.phase !== 'lobby') err('Si può fare solo prima di cominciare.'); };
  if (me.tv) { if (b.type === 'audio') { me.audio = !!b.v; return bump(r); } err('La TV non può farlo.'); }
  switch (b.type) {
    case 'compra': { inLobby(); const n = Math.floor(+b.n), libere = MAX_CARTELLE - totale(r); if (!(n >= 1 && n <= MAX_CARTELLE)) err('Quante cartelle vuoi? Scrivi un numero.'); if (!libere) err('Le 10 cartelle sono finite.'); if (n > libere) err(libere === 1 ? 'È rimasta una sola cartella.' : `Sono rimaste solo ${libere} cartelle.`); prendi(r, me, n); break; }
    case 'togli': { inLobby(); const i = b.id ? me.cartelle.findIndex(c => c.id === +b.id) : me.cartelle.length - 1; if (i < 0) err('Non hai cartelle.'); me.cartelle.splice(i, 1); break; }
    case 'cambia': { inLobby(); const n = me.cartelle.length; if (!n) err('Non hai cartelle.'); me.cartelle = []; prendi(r, me, n); break; }
    case 'svuota': inLobby(); me.cartelle = []; break;
    case 'prezzo': capo(); inLobby(); if (!PREZZI.includes(+b.v)) err('Prezzo non valido.'); r.prezzo = +b.v; break;
    case 'ritmo': capo(); if (!(b.v in RITMI)) err('Ritmo non valido.'); r.ritmo = b.v; if (r.phase === 'gioco' && !r.chiusura) r.prossimo = Math.max(now + 1500, Math.min(r.prossimo || Infinity, now + RITMI[b.v])); break;
    case 'bicchieri': capo(); inLobby(); if (!Object.hasOwn(PESI, b.v)) err('Scelta non valida.'); r.bicchieri = b.v; break;
    case 'righe': capo(); inLobby(); if (!['originali', 'tutte'].includes(b.v)) err('Scelta non valida.'); r.righe = b.v; break;
    case 'finale': capo(); if (r.phase === 'fine') return; if (r.phase === 'gioco' && r.finale && r.premi.find(x => x.nome === 'cinco').a) err('Il Cinco è già uscito: l\'ultima mano va finita.'); r.finale = !r.finale; if (r.phase === 'gioco' && r.finale) { suona(r, 'ultima'); if (!r.chiusura && !r.pausa) r.prossimo = Math.max(r.prossimo, now + 4500); } break;
    case 'start': capo(); inLobby(); return start(r);
    case 'pausa': capo(); if (r.phase !== 'gioco') return; r.pausa = !r.pausa; if (r.pausa) { r.resta = Math.max(1500, r.prossimo - now); if (r.chiusura) r.restaCh = Math.max(500, r.chiusura.a - now); } else { r.prossimo = now + r.resta; if (r.chiusura) r.chiusura.a = now + r.restaCh; } break;
    case 'vinco': {
      if (r.phase !== 'gioco' || r.pausa) err('Adesso non si può chiamare.');
      const pr = r.premi.find(x => x.nome === b.v) || err('Combinazione sconosciuta.'); if (pr.a) err(`${C.NOMI[pr.nome]} è già stato preso.`);
      const cc = mie(r, me, pr.nome); if (!cc.length) err(`Controlla bene: non hai ancora ${C.NOMI[pr.nome]}.`);
      const v = { id: me.id, name: me.name, nome: pr.nome, cartelle: cc };
      if (!r.chiusura) r.chiusura = { vv: [v], a: now + 60000, da: now }; else if (!r.chiusura.vv.some(x => x.id === me.id && x.nome === pr.nome)) r.chiusura.vv.push(v); else return;
      break;
    }
    case 'conferma': capo(); if (r.phase !== 'gioco' || !r.chiusura) return; if (now - r.chiusura.da < 3000) err('Un attimo: forse ce l\'ha anche qualcun altro.'); r.pausa = false; assegna(r, r.chiusura.vv, now); break;
    case 'annulla': capo(); if (r.phase !== 'gioco') return; annulla(r); break;
    case 'ancora': capo(); if (r.phase !== 'fine') return; lobby(r); r.finale = false; break;
    case 'ricomincia': capo(); if (r.phase !== 'fine') return; lobby(r); r.finale = !!b.finale; if (!totale(r)) break; return start(r);
    case 'azzera': capo(); inLobby(); r.players = r.players.filter(p => !p.via); r.players.forEach(p => { p.saldo = 0; }); r.partite = 0; break;
    case 'guida': { capo(); const p = r.players.find(p => p.id === b.id && !p.via); if (!p) err('Giocatore non trovato.'); r.hostId = p.id; break; }
    case 'kick': { capo(); const p = r.players.find(p => p.id === b.id && !p.via); if (!p || p === me) return; esci(r, p); break; }
    case 'leave': esci(r, me); break;
    case 'collega': { capo(); const o = trova(b.codice); if (o === r) err('Questa TV è già collegata.'); if (o.players.length || !o.screens.length) err('Questo non è il codice di una TV libera.'); r.screens.push(...o.screens); rooms.delete(o.code); spostate.set(o.code, r.code); bump(o); break; }
    default: err('Comando sconosciuto.');
  }
  bump(r);
}
function tick(now = Date.now()) {
  for (const r of rooms.values()) {
    for (const p of [...r.players, ...r.screens]) if (!p.via && p.on !== online(p, now)) { p.on = !p.on; bump(r); }
    if (r.screens.some(s => !online(s, now) && now - s.seen > 60000)) { r.screens = r.screens.filter(s => online(s, now) || now - s.seen <= 60000); bump(r); }
    if (now - r.touched > SCADE || !r.players.length && !r.screens.length && now - r.touched > 60000) { rooms.delete(r.code); bump(r); for (const [a, b] of spostate) if (b === r.code) spostate.delete(a); continue; }
    if (r.phase !== 'gioco' || r.pausa) continue;
    // Una vincita dichiarata ferma tutto finché chi guida non la conferma (o dopo un minuto, se non è collegato)
    if (r.chiusura) { const h = r.players.find(p => p.id === r.hostId); if (now >= r.chiusura.a && !(h && online(h, now))) { assegna(r, r.chiusura.vv, now); bump(r); } continue; }
    // Mazzo finito e nessuno chiama: i premi rimasti vanno a chi li ha completati per primo
    if (r.estratti.length >= 40) { if (now >= r.prossimo) { assegna(r, aperti(r).flatMap(x => primi(r, x.nome, r.finale ? Infinity : primi(r, 'cinco').q)), now); bump(r); } continue; }
    if (now >= r.prossimo) estrai(r, now);
  }
}

// ---- Quello che vede ciascuno
function view(r, me) {
  const now = Date.now(), gioco = r.phase !== 'lobby', tot = totale(r);
  return {
    code: r.code, v: r.v, now, me: me.id, tv: !!me.tv, host: r.hostId, phase: r.phase, prezzo: r.prezzo, prezzi: PREZZI, ritmo: r.ritmo, partite: r.partite,
    piatto: gioco ? r.piatto : tot * r.prezzo + avanzo(r), resto: avanzo(r), bicchieri: r.bicchieri, righe: r.righe, finale: r.finale, totCartelle: tot, libere: MAX_CARTELLE - tot, premi: gioco ? r.premi : divisione(tot * r.prezzo, r.bicchieri, r.resto), estratti: r.estratti, pausa: r.pausa, left: r.phase === 'gioco' && !r.chiusura ? Math.max(0, r.pausa ? r.resta : r.prossimo - now) : null,
    controllo: r.chiusura ? { chi: r.chiusura.vv.map(x => ({ name: x.name, nome: x.nome })), io: r.chiusura.vv.filter(x => x.id === me.id).map(x => x.nome) } : null, annuncio: r.annuncio,
    screens: r.screens.filter(s => s.on).length, voceTv: r.screens.some(s => s.on && s.audio), narra: me.tv ? r.screens.find(s => s.on && s.audio) === me || !r.screens.some(s => s.on && s.audio) : me.id === r.hostId && !r.screens.some(s => s.on && s.audio),
    players: r.players.map(p => ({ id: p.id, name: p.name, on: p.on, via: p.via, n: p.cartelle.length, saldo: p.saldo, vinto: p.vinto, speso: p.speso })),
    pagamenti: r.phase === 'gioco' ? [] : pagamenti(r), cartelle: me.tv ? [] : me.cartelle,
  };
}
function state(c, t, v, ms = 20000, onAbort = () => {}) {
  let r = trova(c); const me = chi(r, t); me.seen = Date.now();
  const via = () => { r = trova(c); return view(r, chi(r, t)); };
  if (+v !== r.v || String(c).toUpperCase() !== r.code) return Promise.resolve(via());
  me.open++;
  return new Promise((ok, no) => {
    let fatto = false, to; const end = () => { if (fatto) return; fatto = true; clearTimeout(to); r.waiters.delete(end); me.open = Math.max(0, me.open - 1); me.seen = Date.now(); try { const x = trova(c); ok(+v === x.v && x === r ? { same: true } : view(x, chi(x, t))); } catch (e) { no(e); } };
    to = setTimeout(end, ms); r.waiters.add(end); onAbort(end);
  });
}
module.exports = { rooms, create, join, tv, screen, act, state, tick, view, cartella, divisione, pagamenti };
