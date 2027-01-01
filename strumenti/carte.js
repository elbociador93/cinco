// Disegna le 40 carte (disegni originali) e le salva in un'unica immagine: 10 colonne (valori) per 4 righe (semi).
// Uso: node strumenti/carte.js > carte.html, poi se ne fa una foto larga 2000x1280 (vedi strumenti/foto.py)
const K = '#2b1a12', ORO = '#f5b821', ROSSO = '#cf2e1f', BLU = '#1f5fa8', VERDE = '#3c8a3a', PELLE = '#f6cfa4', CREMA = '#fff8e6';
const S = `stroke="${K}" stroke-width="1.500" stroke-linejoin="round" stroke-linecap="round"`;
const petali = (n, r, l, w, c) => Array.from({ length: n }, (_, i) => `<path d="M0 ${-r}q${w} ${-l / 2} 0 ${-l}q${-w} ${l / 2} 0 ${l}z" fill="${c}" transform="rotate(${i * 360 / n})"/>`).join('');
const semi = [
  `<circle r="14.500" fill="${ORO}" ${S}/><circle r="11.300" fill="#fff1b8" stroke="${ROSSO}" stroke-width="1.300"/>${petali(8, 3, 7.5, 4, ROSSO)}${petali(8, 3, 5, 2, ORO)}<circle r="3.600" fill="${BLU}" stroke="${K}" stroke-width=".9"/>`,
  `<path d="M-5 12q4-2 4-7h2q0 5 4 7l5 3.500h-20z" fill="${ORO}" ${S}/><path d="M-13-14h26q1 19-13 20q-14-1-13-20z" fill="${ROSSO}" ${S}/><path d="M-12.600-8h25.200q-.4 4-1.600 6h-22q-1.200-2-1.600-6z" fill="${ORO}"/><path d="M-8-5l2-2 2 2-2 2zM-2-5l2-2 2 2-2 2zM4-5l2-2 2 2-2 2z" fill="${BLU}"/><ellipse cy="-14" rx="13" ry="3" fill="${BLU}" ${S}/>`,
  `<path d="M0-19l4 5v20h-8v-20z" fill="#9fd0ee" ${S}/><path d="M0-15v20" stroke="${BLU}" stroke-width="1.300"/><path d="M-9 5h18v4h-18z" fill="${ORO}" ${S}/><circle cx="-9" cy="7" r="2.400" fill="${ORO}" ${S}/><circle cx="9" cy="7" r="2.400" fill="${ORO}" ${S}/><path d="M-2.500 9h5v6h-5z" fill="${ROSSO}" ${S}/><circle cy="17" r="2.700" fill="${ORO}" ${S}/>`,
  `<path d="M-5-5l-6-4 2-4 6 4zM4 0l6-4 2 4-6 4z" fill="#c98436" ${S}/><path d="M-3 17l-4-29q0-7 7-7t7 7l-4 29q-3 3-6 0z" fill="#c98436" ${S}/><path d="M-2.500-13l1.500 24" stroke="#efb765" stroke-width="2" stroke-linecap="round"/><path d="M-5 2.500h10l-.6 4.500h-8.800z" fill="${ROSSO}" ${S}/><path d="M-9-11q-7-1-7-7 7 0 7 7zM10-2q0-6 6-7 1 6-6 7z" fill="${VERDE}" ${S}/><ellipse cy="-15" rx="4" ry="2" fill="#efb765" stroke="${K}" stroke-width=".9"/>`,
];
const seme = (s, x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${semi[s]}</g>`;
const P = { 2: [[50, 46], [50, 114]], 3: [[50, 35], [50, 80], [50, 125]], 4: [[29, 46], [71, 46], [29, 114], [71, 114]], 5: [[28, 38], [72, 38], [50, 80], [28, 122], [72, 122]], 6: [[30, 35], [70, 35], [30, 80], [70, 80], [30, 125], [70, 125]], 7: [[28, 35], [72, 35], [50, 57], [28, 80], [72, 80], [28, 125], [72, 125]] };
const K2 = { 2: 1.55, 3: 1.2, 4: 1.15, 5: 1.05, 6: 1.1, 7: .98 };
const abiti = [[ROSSO, ORO, BLU], [BLU, ROSSO, ORO], ['#6a3d8f', ORO, ROSSO], [VERDE, ROSSO, ORO]];
const viso = (x, y, extra = '') => `<g transform="translate(${x} ${y})"><path d="M-9-2q-3 14 2 15h14q5-1 2-15z" fill="#6b3a17" ${S}/><path d="M-7-5h14v8q0 9-7 9t-7-9z" fill="${PELLE}" ${S}/><circle cx="-3" cy="1" r="1.100" fill="${K}"/><circle cx="3" cy="1" r="1.100" fill="${K}"/><path d="M0 2v3M-2.300 8q2.300 1.600 4.600 0" stroke="${K}" stroke-width="1" fill="none" stroke-linecap="round"/><circle cx="-4.500" cy="5" r="1.500" fill="#ee9a7c"/><circle cx="4.500" cy="5" r="1.500" fill="#ee9a7c"/>${extra}</g>`;
const figure = {
  8(s) { const [a, b, c] = abiti[s]; return `
    <path d="M18 146h64" stroke="${K}" stroke-width="2"/><path d="M34 104h13l-2 34h-9z" fill="${b}" ${S}/><path d="M50 104h13l-1 34h-9z" fill="${c}" ${S}/><path d="M31 146q0-9 7-9h8v9zM52 146v-9h8q9 1 9 9z" fill="#6b3a17" ${S}/>
    <path d="M30 66q18-9 37 0l5 42q-23 8-47 0z" fill="${a}" ${S}/><path d="M43 63h11v47h-11z" fill="${b}" ${S}/><path d="M27 91h43v6h-44z" fill="${ORO}" ${S}/>
    <path d="M30 66q-14 6-14 26l8 1q2-10 9-14z" fill="${a}" ${S}/><circle cx="20" cy="96" r="4" fill="${PELLE}" ${S}/><path d="M67 66q12 0 13-12l-7-4q-3 8-10 8z" fill="${a}" ${S}/><circle cx="77" cy="50" r="4" fill="${PELLE}" ${S}/>
    <path d="M38 62q10 7 21 0l2 5q-12 7-25 0z" fill="${CREMA}" ${S}/>${viso(48.5, 48)}<path d="M36 43q0-15 13-15t13 15q-13-5-26 0z" fill="${c}" ${S}/><path d="M38 33q-14-4-15-17 15 1 20 13z" fill="${CREMA}" ${S}/>${seme(s, 77, 30, 1.05)}`; },
  9(s) { const [a, b, c] = abiti[s]; return `
    <path d="M12 148h76" stroke="${K}" stroke-width="2"/><path d="M76 96q16 2 12 32-4 2-6-1 1-16-8-20z" fill="#5a3316" ${S}/>
    <path d="M30 112l-4 34h8l6-28zM66 112l6 34h8l-3-38zM42 116l2 20h7l1-20z" fill="#d9b48a" ${S}/><path d="M25 146h10v-5h-9zM71 146h10v-5h-10z" fill="${K}"/>
    <path d="M20 60q-3-7 2-9l4 5q10 2 11 14l4 20h34q9 4 7 22-26 12-52 2-6-14-8-32l-9 6q-7 0-6-8z" fill="#f0d3ae" ${S}/><circle cx="21" cy="68" r="1.400" fill="${K}"/><path d="M26 56q12 6 14 32l-7-5q-1-16-9-23z" fill="#5a3316" ${S}/><path d="M14 79l16-4 20 9" stroke="${ROSSO}" stroke-width="2.200" fill="none"/>
    <path d="M43 86h30l3 18h-30z" fill="${b}" ${S}/><path d="M48 92h9l1 30h-9z" fill="${c}" ${S}/><path d="M45 122h13v6h-15z" fill="#6b3a17" ${S}/>
    <path d="M46 60q12-6 24 0l3 32h-29z" fill="${a}" ${S}/><path d="M70 60q10 10 12 34l-9-2z" fill="${c}" ${S}/><path d="M47 62q-6 10 1 21l6-2q-3-8 0-15z" fill="${a}" ${S}/><circle cx="50" cy="84" r="3.600" fill="${PELLE}" ${S}/>${viso(58, 44)}<path d="M45 39q2-13 13-13t14 13q-13-5-27 0z" fill="${ORO}" ${S}/><path d="M58 26q3-12 17-12-2 13-13 14z" fill="${ROSSO}" ${S}/>${seme(s, 31, 35, .8)}`; },
  10(s) { const [a, b, c] = abiti[s]; return `
    <path d="M14 148h72" stroke="${K}" stroke-width="2"/><path d="M28 66q21-10 43 0l13 80h-68z" fill="${a}" ${S}/><path d="M40 64h20l6 82h-32z" fill="${b}" ${S}/><path d="M34 138h31l1 8h-33z" fill="${ORO}" ${S}/><path d="M16 146l3-12 15 2-1 10zM84 146l-3-12-15 2 1 10z" fill="${CREMA}" ${S}/>
    <g fill="${ORO}"><circle cx="50" cy="92" r="3"/><circle cx="50" cy="106" r="3"/><circle cx="50" cy="120" r="3"/></g>
    <path d="M26 66q24-14 48 0l4 14q-28-12-56 0z" fill="${CREMA}" ${S}/><path d="M32 70l1 4M42 67l.5 4M58 67l-.5 4M68 70l-1 4" stroke="${K}" stroke-width="1.800" stroke-linecap="round"/>
    <path d="M25 79q-9 10-6 25l9-1q0-9 6-14z" fill="${a}" ${S}/><circle cx="24" cy="106" r="4.200" fill="${PELLE}" ${S}/><path d="M24 88v52" stroke="${K}" stroke-width="4.500"/><path d="M24 88v52" stroke="${ORO}" stroke-width="2.200"/><path d="M24 78l5 6-5 6-5-6z" fill="${ROSSO}" ${S}/>
    <path d="M75 79q9 2 8-16l-8 0q0 6-7 8z" fill="${a}" ${S}/><circle cx="79" cy="60" r="4.200" fill="${PELLE}" ${S}/>
    ${viso(50, 47, `<path d="M-8 4q0 17 8 19 8-2 8-19-4 5-8 2-4 3-8-2z" fill="#eee4d2" ${S}/><path d="M-2 9.500h4" stroke="${ROSSO}" stroke-width="1.600" stroke-linecap="round"/>`)}<path d="M37 41l-4-19 9 8 8-13 8 13 9-8-4 19q-13-4-26 0z" fill="${ORO}" ${S}/><circle cx="50" cy="33" r="2.500" fill="${ROSSO}"/><circle cx="41" cy="35" r="1.700" fill="${c}"/><circle cx="59" cy="35" r="1.700" fill="${c}"/>${seme(s, 79, 38, 1)}`; },
};
const asso = s => `<g transform="translate(50 80)"><circle r="39" fill="none" stroke="${ORO}" stroke-width="2"/>${petali(16, 40, 9, 5, s % 2 ? BLU : ROSSO)}</g>${seme(s, 50, 80, [2.3, 1.95, 1.75, 1.75][s])}`;
function carta(s, v) {
  const d = v === 1 ? asso(s) : v > 7 ? figure[v](s) : P[v].map(([x, y]) => seme(s, x, y, K2[v] * (s > 1 && v === 3 ? .88 : s > 1 && v === 6 ? .95 : 1))).join('');
  const n = (x, r = '') => `<g ${r}><text x="${x}" y="19" font-family="Figtree,Arial" font-weight="900" font-size="17" text-anchor="middle" fill="${K}" stroke="${CREMA}" stroke-width="4" paint-order="stroke">${v}</text></g>`;
  return `<svg viewBox="0 0 100 160" width="200" height="320"><rect width="100" height="160" fill="${CREMA}"/><rect x="3" y="3" width="94" height="154" rx="6" fill="none" stroke="${BLU}" stroke-width="1.400"/>${d}${n(v > 9 ? 15 : 12)}</svg>`;
}
let h = '<!DOCTYPE html><body style="margin:0;width:2000px;display:grid;grid-template-columns:repeat(10,200px);line-height:0">';
for (let s = 0; s < 4; s++) for (let v = 1; v <= 10; v++) h += carta(s, v);
console.log(h);
