// Carte e combinazioni: lo usano sia il server sia le schermate.
// Una carta è un numero da 1 a 40: denari 1-10, coppe 11-20, spade 21-30, bastoni 31-40.
(function(g){
const VALORI=['Asso','Due','Tre','Quattro','Cinque','Sei','Sette','Fante','Cavallo','Re'],SEMI=['denari','coppe','spade','bastoni'];
const PLURALI=['assi','due','tre','quattro','cinque','sei','sette','fanti','cavalli','re'];
const valore=n=>(n-1)%10+1,seme=n=>Math.floor((n-1)/10),nome=n=>VALORI[valore(n)-1]+' di '+SEMI[seme(n)];
const PREMI=['centro','angoli','rombo','poker','cinco'],NOMI={centro:'Centro',angoli:'Angoli',rombo:'Rombo',poker:'Poker',cinco:'Cinco'};
const n5=[0,1,2,3,4],FILE=[...n5.map(r=>n5.map(c=>r*5+c)),...n5.map(c=>n5.map(r=>r*5+c)),n5.map(i=>i*6),n5.map(i=>4+i*4)];
// Poker: le prime quattro carte in alto a sinistra. Cinco: i quattro lati e le due diagonali, come nell'originale; a scelta tutte le 12 file
const POSTI={centro:[[12]],angoli:[[0,4,20,24]],poker:[[0,1,2,3]],rombo:[[7,11,13,17]],cinco:[0,4,5,9,10,11].map(i=>FILE[i]),tutte:FILE};
// Le carte da coprire per una combinazione: una lista di gruppi, ne basta uno completo
const posti=(premio,righe)=>POSTI[premio==='cinco'&&righe==='tutte'?'tutte':premio];
const gruppi=(carte,premio,righe)=>posti(premio,righe).map(l=>l.map(i=>carte[i]));
const manca=(carte,premio,coperta,righe)=>Math.min(...gruppi(carte,premio,righe).map(l=>l.filter(n=>!coperta(n)).length));
const C={VALORI,SEMI,PLURALI,PREMI,NOMI,POSTI,valore,seme,nome,posti,gruppi,manca};
if(typeof module!=='undefined'&&module.exports)module.exports=C;else g.CARTE=C;
})(this);
