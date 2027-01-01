(function(){
const $=i=>document.getElementById(i),app=$('app'),A=window.SUONO,C=window.CARTE;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const store={get(k){try{return localStorage.getItem('cinco_'+k)}catch(e){return null}},set(k,v){try{v==null?localStorage.removeItem('cinco_'+k):localStorage.setItem('cinco_'+k,v)}catch(e){}}};
const TV=location.pathname==='/tv',KEY=TV?'tv':'sess';if(TV)document.body.classList.add('tv');
let S=null,sess=null,tab='crea',codeKo=false,busy=false,lost=0,ask='',until=0,quante=1,mano=store.get('mano')==='1',segni=new Set(),festaT=0,piccole=store.get('piccole');
try{sess=JSON.parse(store.get(KEY)||'null')}catch(e){}
const urlCode=(new URLSearchParams(location.search).get('s')||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);
if(urlCode){if(!TV)tab='entra';if(sess&&sess.code!==urlCode)sess=null}
A.acceso=store.get('mute')!=='1';
['pointerup','touchend','click','keydown'].forEach(e=>addEventListener(e,()=>A.sblocca(),true));
addEventListener('audio',()=>{diciAudio();render()});
const euro=c=>(c<0?'-':'')+'€ '+(Math.abs(c)/100).toFixed(2).replace('.',',');
const cart=n=>n===1?'1 cartella':n+' cartelle',vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const NOMI=C.NOMI,sprite=n=>`background-position:${(C.valore(n)-1)/9*100}% ${C.seme(n)/3*100}%`;
const carta=(n,c='')=>`<span class="carta ${n?'':'retro'} ${c}" ${n?`style="${sprite(n)}" role="img" aria-label="${C.nome(n)}"`:''}></span>`;
// Il disegnino di ogni combinazione sulla griglia 5 per 5
const ESEMPIO={centro:[12],angoli:[0,4,20,24],rombo:[7,11,13,17],poker:[0,1,2,3],cinco:[0,2,4,6,7,8,10,11,12,13,14,16,17,18,20,22,24]};
const mini=k=>k==='cinco'&&S&&S.righe!=='tutte'?'<svg class="mini" viewBox="0 0 50 50" aria-hidden="true"><rect x="1" y="1" width="48" height="48" rx="4"/><path d="M5 5h40v40H5zM5 5l40 40M45 5L5 45" class="lin"/></svg>':`<svg class="mini" viewBox="0 0 50 50" aria-hidden="true">${Array.from({length:25},(_,i)=>`<rect x="${i%5*10+1}" y="${Math.floor(i/5)*10+1}" width="8" height="8" rx="2" class="${ESEMPIO[k].includes(i)?'on':''}"/>`).join('')}</svg>`;

// ---- Collegamento
let tt;const toast=m=>{const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),3400)};
async function api(p,b,signal){let r,j;try{r=await fetch('/api/'+p,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b),signal})}catch(e){throw Error('Collegamento assente. Riprova.')}
  try{j=await r.json()}catch(e){throw Error('Il gioco non risponde. Riprova.')}if(!r.ok)throw Object.assign(Error(j.error||'Errore'),{game:r.status===400});return j}
const act=async(type,x)=>{if(!sess)return false;try{await api('act',Object.assign({},sess,x||{},{type}));return true}catch(e){toast(e.message);return false}};
let ctl=null,run=0;
async function listen(){const my=++run;if(ctl)ctl.abort();
  while(sess&&my===run){const c=ctl=new AbortController(),to=setTimeout(()=>c.abort(),28000);
    try{const j=await api('state',Object.assign({},sess,{v:S?S.v:0}),c.signal);if(my!==run)return;const was=lost;lost=0;if(!j.same)take(j);else if(was>=2)render()}
    catch(e){if(my!==run)return;if(e.game){quit();toast(e.message);return}if(++lost===2)render();await new Promise(r=>setTimeout(r,Math.min(3000,400*lost)))}
    finally{clearTimeout(to)}}}
let accende=false;
async function accendi(){if(accende||sess)return;accende=true;while(!sess){try{sess=urlCode&&!codeKo?await api('screen',{code:urlCode}):await api('tv',{});store.set(KEY,JSON.stringify(sess))}catch(e){if(e.game)codeKo=true;await new Promise(r=>setTimeout(r,2000))}}accende=false;wake();render();listen()}
let detto='';const diciAudio=()=>{if(S&&S.tv){const k=S.code+(A.pronto()&&A.acceso);if(detto!==k){detto=k;act('audio',{v:A.pronto()&&A.acceso})}}};
const partita=()=>S.code+S.partite;
function take(j){const o=S;S=j;if(j.code!==sess.code){sess.code=j.code;store.set(KEY,JSON.stringify(sess))}until=j.left!=null?Date.now()+j.left:0;
  if(!o||o.partite!==j.partite||o.phase!==j.phase){ask='';if(!j.tv&&o)scrollTo(0,0);try{const m=JSON.parse(store.get('segni')||'{}');segni=new Set(m.k===partita()?m.l:[])}catch(e){segni=new Set()}}
  render();diciAudio();
  if(o){const nuovo=j.estratti.length>o.estratti.length,n=j.estratti[j.estratti.length-1];
    if(nuovo){if(j.narra){A.carta();A.parla(['c'+n],260)}if(!j.tv&&j.cartelle.some(c=>c.carte.includes(n)))vib(60)}
    if(j.annuncio&&(!o.annuncio||o.annuncio.n!==j.annuncio.n)){const a=j.annuncio;
      if(a.tipo==='via'){if(j.narra)A.parla(j.finale?['ultima','via']:['via'],300)}
      else if(a.tipo==='ultima'){avvisoUltima();if(j.narra)A.parla(['ultima'],200)}
      else{festeggia(a);if(j.narra||!j.tv&&a.vinti.some(x=>x.a.some(y=>y.id===j.me)))A.fanfara(a.vinti.some(x=>x.nome==='cinco'));if(j.narra)A.parla(a.vinti.map(x=>x.nome),700)}}
    if(!o.controllo&&j.controllo){vib([80,60,80]);if(j.narra){A.zitto();A.fanfara()}}
    if(j.narra&&!o.pausa&&j.pausa)A.parla(['pausa'])}}
function avvisoUltima(){const f=$('festa');f.innerHTML='<div class="fbox"><h2>Ultima mano!</h2><p>Si vincono tutti i bicchieri</p></div>';f.classList.add('tanti','on');vib(120);clearTimeout(festaT);festaT=setTimeout(()=>f.classList.remove('on'),3800)}
function festeggia(a){const f=$('festa'),mio=a.vinti.some(v=>v.a.some(x=>x.id===S.me)),g=a.vinti.some(v=>v.nome==='cinco');f.innerHTML=`<div class="fbox ${mio?'mio':''}">${a.vinti.map(v=>`<h2>${NOMI[v.nome]}!</h2>${v.a.slice(0,8).map(x=>`<p>${esc(x.name)}${S.prezzo?` <b>${euro(x.valore)}</b>`:''}</p>`).join('')}`).join('')}</div>`;f.classList.toggle('tanti',a.vinti.length>1);f.classList.add('on');if(mio)vib([120,60,120,60,300]);clearTimeout(festaT);festaT=setTimeout(()=>f.classList.remove('on'),g?6000:4300)}
const chiudi=()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close());
function quit(){sess=null;S=null;run++;if(ctl)ctl.abort();store.set(KEY,null);chiudi();A.zitto();$('festa').classList.remove('on');detto='';render();if(TV)accendi()}
let luce=null;const wake=async()=>{try{if(sess&&!document.hidden&&navigator.wakeLock)luce=await navigator.wakeLock.request('screen')}catch(e){}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&sess){listen();wake()}});
addEventListener('online',()=>{if(sess)listen()});

// ---- Pezzi comuni
const io=()=>S.players.find(p=>p.id===S.me),capo=()=>S.host===S.me,link=()=>location.origin+'/?s='+S.code;
const qr=t=>{try{const q=qrcode(0,'M');q.addData(t);q.make();return `<div class="qr" role="img" aria-label="Codice QR per entrare">${q.createSvgTag({cellSize:4,margin:0,scalable:true})}</div>`}catch(e){return ''}};
const seg=(a,l,cur)=>`<div class="seg">${l.map(([v,t])=>`<button data-a="${a}" data-v="${v}" class="${String(cur)===String(v)?'on':''}" aria-pressed="${String(cur)===String(v)}">${t}</button>`).join('')}</div>`;
const opz=(a,on,t,d)=>`<button class="opz ${on?'on':''}" data-a="${a}" role="switch" aria-checked="${on}"><span><b>${t}</b><small>${d}</small></span><i></i></button>`;
const usaPiccole=()=>piccole==null?S.cartelle.length>2:piccole==='1';
const poker=c=>C.PLURALI[C.valore(c.carte[0])-1];
const cartella=(c,i)=>`<article class="cartella" id="c${c.id}" aria-label="Cartella ${i+1}"><div class="gr">${c.carte.map(n=>`<button class="carta n" data-n="${n}" style="${sprite(n)}" aria-label="${C.nome(n)}" tabindex="-1"></button>`).join('')}<svg class="righe" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg></div><footer><span>N. ${c.id} · Poker di ${poker(c)}</span><em></em>${S.phase==='lobby'?`<button class="txt" data-a="togli" data-v="${c.id}" aria-label="Togli la cartella ${c.id}">Togli</button>`:''}</footer></article>`;
// I cinque bicchieri. In partita sul telefono sono anche i pulsanti per dichiarare
const bicchieri=tasti=>`<div class="bicchieri">${S.premi.map(p=>{const io=S.controllo&&S.controllo.io.includes(p.nome),t=tasti?'button':'div';return `<${t} class="bic ${p.a?'preso':''} ${io?'detto':''}" ${tasti?`data-a="vinco" data-v="${p.nome}" ${p.a||io||S.pausa?'disabled':''}`:''} data-p="${p.nome}">${mini(p.nome)}<b>${NOMI[p.nome]}</b><small>${p.a?p.a.map(x=>esc(x.name)).join(', '):io?'Valido!':S.prezzo?euro(p.valore):''}</small></${t}>`}).join('')}</div>`;
const premi=()=>`<ol class="premi">${S.premi.map(p=>`<li class="${p.a?'preso':''}">${mini(p.nome)}<b>${NOMI[p.nome]}</b>${S.prezzo?`<span>${euro(p.valore)}</span>`:''}${p.a?`<small>${p.a.map(x=>esc(x.name)).join(', ')}</small>`:S.phase==='fine'?'<small>Non vinto: resta nel bicchiere</small>':S.phase==='lobby'&&p.prima?`<small>${euro(p.prima)} dalla partita prima</small>`:''}</li>`).join('')}</ol>`;
const mazzo=()=>Array.from({length:40},(_,i)=>`<span class="carta" data-n="${i+1}" style="${sprite(i+1)}" role="img" aria-label="${C.nome(i+1)}"></span>`).join('');
const tabellone=()=>{const s=new Set(S.estratti);return `<p>In chiaro le carte già uscite.</p><div class="tabella">${Array.from({length:40},(_,i)=>carta(i+1,s.has(i+1)?'':'no')).join('')}</div>`};
const modo=()=>seg('segna',[['0','Automatico'],['1','A mano']],mano?'1':'0');
const audio=()=>S.narra&&A.acceso&&!A.pronto()?`<button class="avv" data-a="nulla">${TV?'Premi OK per sentire la voce':'Tocca qui per accendere la voce'}</button>`:'';
const RITMI=[['lento','Lento'],['normale','Normale'],['veloce','Veloce']];
const illustrazione=()=>`<div class="ventaglio" aria-hidden="true">${[10,18,7,29,31].map(n=>carta(n)).join('')}</div>`;

// ---- Ingresso
function home(){if(TV)return [['h','<h1 class="grande">Cinco</h1><p>Preparo il tavolo...</p>']];
  const n=esc(store.get('name')||''),qrOk=tab==='entra'&&urlCode&&!codeKo;
  return [['h',`<section class="home">${illustrazione()}<h1>Chi fa Cinco stasera?</h1></section>`],['f'+tab+qrOk,`<form class="pan" id="f"><div class="seg" ${qrOk?'hidden':''}><button type="button" data-a="tab" data-v="crea" class="${tab==='crea'?'on':''}">Crea</button><button type="button" data-a="tab" data-v="entra" class="${tab==='entra'?'on':''}">Entra</button></div>
  <label>Il tuo nome<input id="name" maxlength="14" autocomplete="given-name" value="${n}" required></label>${tab==='crea'?'':`<label ${qrOk?'hidden':''}>Codice della partita<input id="code" maxlength="4" autocomplete="off" autocapitalize="characters" value="${esc(urlCode)}" required></label>`}
  <button class="go">${tab==='crea'?'Crea la partita':'Siediti al tavolo'}</button></form>`],['t',qrOk?'':`<p class="nota">Avete una TV con internet? Apri <b>${esc(location.host)}/tv</b> sulla TV e inquadra il QR.</p>`]]}

// ---- Prima di cominciare
const gente=()=>`<ul class="gente">${S.players.filter(p=>!p.via||p.saldo).map(p=>{const n=[];if(p.id===S.host)n.push('Guida');if(p.via)n.push('È andato via');else if(!p.on)n.push('Non collegato');return `<li class="${p.on&&!p.via?'':'off'}"><span class="nm">${esc(p.name)}${p.id===S.me?' (tu)':''}${n.length?`<small>${n.join(' · ')}</small>`:''}</span>${S.prezzo||p.saldo?`<span class="sal ${p.saldo>0?'su':p.saldo<0?'giu':''}">${S.partite?euro(p.saldo):''}</span>`:''}<b class="qt">${p.n?cart(p.n):'Nessuna'}</b>${capo()&&p.id!==S.me&&!p.via&&S.phase==='lobby'?`<button class="rm" data-a="kick" data-v="${p.id}" aria-label="Togli ${esc(p.name)}">${ask==='kick'+p.id?'Togli?':'×'}</button>`:''}</li>`}).join('')}</ul>`;
const avanzi=()=>S.resto?`<p>Nei bicchieri restano <b>${euro(S.resto)}</b> per la prossima partita. Per chiudere la serata fate l'ultima mano: si vincono tutti.</p>`:'';
const conti=()=>S.pagamenti.length?`<ul class="paga">${S.pagamenti.map(p=>`<li>${esc(p.da)} deve ${p.a?`dare <b>${euro(p.v)}</b> a ${esc(p.a)}`:`mettere <b>${euro(p.v)}</b> nei bicchieri`}</li>`).join('')}</ul>`:'<p>Siete tutti pari.</p>';
function negozio(){const n=S.cartelle.length,L=S.libere;quante=Math.max(1,Math.min(quante,L||1));const m=quante;
  return `<div class="pan negozio"><div class="riga2"><h2>Compra le cartelle</h2><b class="prezzo">${S.prezzo?euro(S.prezzo)+' l\'una':'Gratis'}</b></div>
  ${L?`<div class="passo"><button data-a="meno" aria-label="Una in meno">−</button><input id="quante" type="number" inputmode="numeric" min="1" max="${L}" value="${m}" aria-label="Quante cartelle"><button data-a="piu" aria-label="Una in più">+</button></div>
  <div class="svelte">${[1,2,3,4,5].map(k=>`<button data-a="quante" data-v="${k}" ${k>L?'disabled':''}>${k}</button>`).join('')}</div>
  <button class="go" data-a="compra" id="bcompra">${testoCompra()}</button><p class="nota">${L===1?'Ne resta 1':`Ne restano ${L}`} su 10 per tutto il tavolo.</p>`:'<p><b>Le 10 cartelle sono finite.</b> Se qualcuno ne rende una, la puoi prendere.</p>'}
  ${n?`<p class="mie"><b>Hai ${cart(n)}</b>${S.prezzo?` per ${euro(n*S.prezzo)}`:''}</p><div class="due"><button class="alt" data-a="cambia">Cambia carte</button><button class="alt" data-a="svuota">${ask==='svuota'?'Tocca ancora':'Rendi tutte'}</button></div>`:''}</div>`}
const testoCompra=()=>`Compra ${cart(quante)}${S.prezzo?' · '+euro(quante*S.prezzo):''}`;
const regole=()=>`<h3>Prezzo di una cartella</h3>${seg('prezzo',S.prezzi.map(p=>[p,p?p<100?p+' cent':p/100+' €':'Gratis']),S.prezzo)}${S.prezzo&&S.bicchieri==='uguali'?`<p class="nota">Ogni cartella mette ${S.prezzo/5<100?S.prezzo/5+' cent':euro(S.prezzo/5)} in ognuno dei 5 bicchieri.</p>`:''}${opz('finale',S.finale,'Ultima mano','Non ci si ferma al Cinco: si vincono tutti i bicchieri')}<h3>Dove vale il Cinco</h3>${seg('righe',[['originali','Lati e diagonali'],['tutte','Tutte le file']],S.righe)}<h3>Soldi nei bicchieri</h3>${seg('bicchieri',[['uguali','Parti uguali'],['difficolta','Secondo la difficoltà']],S.bicchieri)}${S.bicchieri==='uguali'?'':'<p class="nota">Dal meno al più ricco: Centro, Rombo, Cinco, Poker, Angoli.</p>'}<h3>Velocità</h3>${seg('ritmo',RITMI,S.ritmo)}<p class="nota">Le carte escono da sole. Puoi cambiare velocità o mettere in pausa durante la partita.</p>`;
function lobby(){const h=capo(),b=[['a',audio()]];
  if(!S.screens)b.push(['inv',`<div class="pan invito">${qr(link())}<div><p class="cod">${S.code}</p><button class="go" data-a="share">Invita</button></div></div>`]);
  b.push(['neg',negozio()]);
  b.push(['mo',`<div class="pan"><h2>Come copri le carte?</h2>${modo()}<p class="nota">${mano?'Metti tu la fiche su ogni carta uscita.':'Le fiches vanno da sole sulle carte uscite.'} La vincita la dichiari sempre tu.</p></div>`]);
  b.push(['g',`<div class="pan"><div class="riga2"><h2>Al tavolo</h2><b class="prezzo">${S.totCartelle} cartelle su 10</b></div>${gente()}${h?`<button class="go" data-a="start" ${S.totCartelle?'':'disabled'}>${ask==='start'?'Qualcuno è senza cartelle. Comincia lo stesso':'Comincia la partita'}</button>`:`<p class="nota">Quando siete pronti, comincia ${esc((S.players.find(p=>p.id===S.host)||{name:'chi guida'}).name)}.</p>`}</div>`]);
  b.push(['p',`<div class="pan"><div class="riga2"><h2>I cinque bicchieri</h2><b class="prezzo">${S.prezzo?euro(S.piatto):''}</b></div>${premi()}</div>`]);
  if(S.cartelle.length)b.push(['mc',`<div class="segna"><h2>Le tue cartelle</h2>${misura()}</div><div class="cartelle ${usaPiccole()?'pic':''}">${S.cartelle.map(cartella).join('')}</div>`]);
  if(h)b.push(['r',`<div class="pan"><h2>Regole del tavolo</h2>${regole()}</div>`]);
  if(S.partite&&(S.pagamenti.length||S.resto))b.push(['cs',`<div class="pan"><h2>Conti della serata</h2>${conti()}${avanzi()}${h?`<button class="alt" data-a="azzera">${ask==='azzera'?'Tocca ancora: i conti tornano a zero':'Abbiamo pagato, azzera i conti'}</button>`:''}</div>`]);
  if(h)b.push(['tv',`<div class="pan"><h2>TV</h2>${S.screens?`<p>TV collegata. ${S.voceTv?'La voce esce da lì.':'Premete OK sul telecomando per sentire la voce dalla TV.'}</p><p class="nota">Codice per entrare: <b>${S.code}</b></p>`:`<p>Apri <b>${esc(location.host)}/tv</b> sulla TV e scrivi qui il codice che appare.</p><form id="ftv" class="riga2"><input id="codtv" maxlength="4" autocomplete="off" autocapitalize="characters" aria-label="Codice sulla TV" placeholder="Codice"><button class="alt">Collega</button></form>`}</div>`]);
  b.push(['x',`<button class="txt chiaro" data-a="leave">${ask==='leave'?'Tocca ancora per uscire':'Esci dalla partita'}</button>`]);return b}

// ---- In partita, sul telefono
const misura=()=>S.cartelle.length>1?`<button class="txt chiaro" data-a="misura">${usaPiccole()?'Ingrandisci':'Rimpicciolisci'}</button>`:'';
function gioco(){const e=S.estratti,u=e[e.length-1],n=S.cartelle.length,b=[];
  b.push(['top',`<div class="ora">${carta(u,'g')}<div class="dx"><b class="nomec">${u?C.nome(u):'Si comincia...'}</b><div class="prec">${e.slice(-6,-1).reverse().map(x=>carta(x)).join('')}</div><button class="txt" data-a="tab90">Uscite ${e.length} su 40</button></div></div>${bicchieri(n>0)}`]);
  if(S.finale)b.push(['fi','<p class="ultima"><b>Ultima mano.</b> Si gioca finché sono vinti tutti i bicchieri.</p>']);
  b.push(['a',audio()+(lost>=2?'<p class="avv">Collegamento perso. Sto riprovando...</p>':'')+(S.pausa?'<p class="avv">Partita in pausa.</p>':'')+(S.controllo?`<p class="avv">${detti()} Gioco fermo: se hai vinto anche tu, dichiaralo adesso.</p>`:'')]);
  if(capo())b.push(['e',S.controllo?'<button class="go" data-a="conferma">Conferma e continua</button>':S.pausa?'<button class="go" data-a="pausa">Riprendi la partita</button>':S.finale?'':'<button class="alt" data-a="finale">Dichiara l\'ultima mano</button>']);
  else if(S.controllo)b.push(['e',`<p class="nota">Si riparte quando ${esc((S.players.find(x=>x.id===S.host)||{name:'chi guida'}).name)} conferma.</p>`]);
  if(!n)b.push(['no','<div class="pan"><h2>Stavolta guardi</h2><p>Non hai cartelle in questa partita. Le potrai comprare per la prossima.</p></div>']);
  else b.push(['seg',`<div class="segna"><span id="stato"></span>${misura()}${modo()}</div>`],['C'+S.partite,`<div class="cartelle" id="mie">${S.cartelle.map(cartella).join('')}</div>`]);
  return b}
const detti=()=>S.controllo.chi.map(x=>`${esc(x.name)}: ${NOMI[x.nome]}!`).join(' ');
// Si aggiornano solo le fiches: con tante cartelle ridisegnare tutto sarebbe lento
function segna(){if(!S||S.tv||S.phase==='lobby'||!$('mie'))return;$('mie').classList.toggle('pic',usaPiccole());const s=new Set(S.estratti),u=S.estratti[S.estratti.length-1],liberi=S.premi.filter(p=>!p.a).map(p=>p.nome),vinte=new Set(S.premi.flatMap(p=>p.a?p.a.flatMap(x=>x.cartelle):[]));let persi=0;const pronti=new Set();
  const si=n=>s.has(n)&&(!mano||segni.has(n));
  for(const c of S.cartelle){const el=$('c'+c.id);if(!el)continue;
    el.querySelectorAll('.n').forEach(b=>{const n=+b.dataset.n,on=si(n);b.classList.toggle('si',on);b.classList.toggle('ult',on&&n===u)});
    c.carte.forEach(n=>{if(s.has(n)&&!si(n))persi++});
    const st=liberi.map(k=>({k,m:C.manca(c.carte,k,si,S.righe)})).sort((a,b)=>a.m-b.m);st.forEach(x=>{if(!x.m)pronti.add(x.k)});
    // Le righe del Cinco: intera se completa, a puntini se manca una carta sola. La carta che manca ha il bordo giallo
    const serve=new Set();liberi.forEach(k=>C.gruppi(c.carte,k,S.righe).forEach(l=>{const no=l.filter(n=>!si(n));if(no.length===1)serve.add(no[0])}));el.querySelectorAll('.n').forEach(b=>b.classList.toggle('serve',serve.has(+b.dataset.n)));
    const pc=S.premi.find(p=>p.nome==='cinco'),mia=!pc.a||pc.a.some(x=>x.cartelle.includes(c.id));
    metti(el.querySelector('.righe'),mia?C.posti('cinco',S.righe).map(l=>{const q=l.filter(i=>!si(c.carte[i])).length,a=l[0],z=l[4],t=k=>`<line class="${k}" x1="${a%5*20+10}" y1="${Math.floor(a/5)*20+10}" x2="${z%5*20+10}" y2="${Math.floor(z/5)*20+10}"/>`;return q===0?t('ombra')+t('fatta'):q===1&&!pc.a?t('velo')+t('quasi'):''}).join(''):'');
    const m=st.length?st[0].m:9,fatti=st.filter(x=>!x.m),una=st.filter(x=>x.m===1);
    el.querySelector('em').textContent=fatti.length?fatti.map(x=>NOMI[x.k]+'!').join(' '):una.length?'Manca 1: '+una.map(x=>NOMI[x.k]).join(', '):'';el.classList.toggle('vicina',!m);el.classList.toggle('vinta',vinte.has(c.id))}
  document.querySelectorAll('.b-top .bic').forEach(b=>b.classList.toggle('pronto',pronti.has(b.dataset.p)&&!b.disabled));
  const st=$('stato');if(st)st.textContent=mano&&persi?(persi===1?'1 carta da coprire':persi+' carte da coprire'):cart(S.cartelle.length)}

function fine(){const t=S.premi.filter(p=>p.nome==='cinco'&&p.a),me=io(),b=[['h',`<section class="home"><h1 class="grande">${t[0]?t[0].a.map(x=>esc(x.name)).join(' e ')+(t[0].a.length>1?' fanno':' fa')+' Cinco!':'Partita finita'}</h1>${me&&S.prezzo?`<p class="esito">Hai speso ${euro(me.speso)} e vinto ${euro(me.vinto)}.</p>`:''}</section>`]];
  b.push(['p',`<div class="pan"><h2>I premi</h2>${premi()}</div>`]);
  if(S.players.some(p=>p.saldo))b.push(['c',`<div class="pan"><h2>Conti della serata</h2><ul class="gente">${[...S.players].sort((a,b)=>b.saldo-a.saldo).map(p=>`<li><span class="nm">${esc(p.name)}</span><b class="sal ${p.saldo>0?'su':p.saldo<0?'giu':''}">${p.saldo>0?'+':''}${euro(p.saldo)}</b></li>`).join('')}</ul><h3>Per chiudere i conti</h3>${conti()}${avanzi()}</div>`]);
  b.splice(1,0,['go',capo()?`<button class="go" data-a="ricomincia">Ricomincia la partita</button><button class="alt" data-a="finale">Ricomincia: ultima mano</button><button class="alt" data-a="ancora">Cambiate prima le cartelle</button><p class="nota">${S.prezzo?'Stesse cartelle: ognuno paga di nuovo la sua quota.':'Si riparte con le stesse cartelle.'}</p>`:'<p class="nota">Chi guida fa ricominciare la partita.</p>']);return b}

// ---- TV
function tele(){const p=S.phase;
  if(p==='lobby')return [['l',`<div class="tvl"><section>${qr(link())}<p>Inquadra il QR per entrare</p><p class="cod">${S.code}</p><p>${esc(location.host)}</p></section><section><h1>Cinco</h1>${audio()}<ul class="gente due2">${S.players.filter(x=>!x.via).map(x=>`<li class="${x.on?'':'off'}"><span class="nm">${esc(x.name)}</span><b class="qt">${x.n?cart(x.n):'Sta scegliendo'}</b></li>`).join('')||'<li><span class="nm">Il primo che entra guida la partita</span></li>'}</ul><p class="monte">${S.prezzo?`Montepremi <b>${euro(S.piatto)}</b>`:S.totCartelle?cart(S.totCartelle):''}</p></section></div>`]];
  if(p==='fine')return [['f',`<div class="tvl fin"><section><h1>${(S.premi.find(x=>x.nome==='cinco').a||[]).map(x=>esc(x.name)).join(' e ')}</h1><p class="monte">Cinco!</p></section><section>${premi()}${S.prezzo?`<ul class="gente">${[...S.players].sort((a,b)=>b.saldo-a.saldo).slice(0,6).map(x=>`<li><span class="nm">${esc(x.name)}</span><b>${x.saldo>0?'+':''}${euro(x.saldo)}</b></li>`).join('')}</ul>`:''}</section></div>`]];
  return [['T',`<div class="tvg"><div class="sx"><div id="board">${mazzo()}</div><div id="tvp"></div></div><aside id="tvn"></aside></div>${S.finale?'<p class="ultima">Ultima mano</p>':''}`],['a',(S.controllo||S.pausa?'':audio())+(S.pausa&&!S.controllo?'<p class="avv">In pausa</p>':'')+(S.controllo?`<p class="avv">${detti()}</p>`:'')]]}
const metti=(el,h)=>{if(el&&el._h!==h){el._h=h;el.innerHTML=h}};
function tvAgg(){if(!$('board'))return;const s=new Set(S.estratti),e=S.estratti,u=e[e.length-1];
  $('board').querySelectorAll('.carta').forEach(x=>{const n=+x.dataset.n;x.className='carta '+(s.has(n)?n===u?'ult':'':'no')});
  metti($('tvn'),`${carta(u,'xl')}<p class="nomec">${u?C.nome(u):'Si comincia'}</p><div class="prec">${e.slice(-5,-1).reverse().map(x=>carta(x)).join('')}</div>`);
  metti($('tvp'),bicchieri(false))}

// ---- Disegno: si cambiano solo i blocchi diversi da prima
function render(){const b=!sess||!S?home():S.tv?tele():S.phase==='lobby'?lobby():S.phase==='gioco'?gioco():fine();
  const v={};[...app.children].forEach(x=>{v[x.dataset.k]=x});const usati=[];
  b.forEach(([k,h],i)=>{let d=v[k];if(!d){d=document.createElement('div');d.dataset.k=k;d.className='bl b-'+k}if(d._h!==h){const f=document.activeElement,id=d.contains(f)&&f.id,val=id&&f.value;d._h=h;d.innerHTML=h;if(id&&$(id)){if(val!==undefined&&$(id).tagName==='INPUT')$(id).value=val;$(id).focus({preventScroll:true})}}usati.push(d);if(app.children[i]!==d)app.insertBefore(d,app.children[i]||null)});
  [...app.children].forEach(x=>{if(!usati.includes(x))x.remove()});
  segna();if(S&&S.tv)tvAgg();
  document.body.dataset.f=S?S.phase:'home';
  $('snd').innerHTML=A.acceso?'<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/></svg>':'<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM16.500 9.500l5 5M21.500 9.500l-5 5"/></svg>';$('snd').setAttribute('aria-label',A.acceso?'Spegni i suoni':'Accendi i suoni');
  const g=!!S&&S.phase==='gioco';$('bmenu').hidden=!(g&&!S.tv);$('pausa').hidden=!(g&&capo());$('pausa').innerHTML=S&&S.pausa?'<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>':'<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>';$('pausa').setAttribute('aria-label',S&&S.pausa?'Riprendi':'Pausa');
  if($('menu').open)menu();if($('tab').open&&S)metti($('tabb'),tabellone())}
const menu=()=>{if(S)metti($('menub'),`${capo()?`<h3>Velocità</h3>${seg('ritmo',RITMI,S.ritmo)}<button class="alt" data-a="annulla">${ask==='annulla'?'Tocca ancora: si annulla e si rende tutto':'Annulla la partita'}</button>`:''}<p>Codice della partita: <b>${S.code}</b></p><button class="txt" data-a="leave">${ask==='leave'?'Tocca ancora per uscire. Le tue cartelle restano in gioco':'Esci dalla partita'}</button>`)};

// ---- Comandi
const sicuro=(k,f)=>{if(ask===k){ask='';f()}else{ask=k;setTimeout(()=>{if(ask===k){ask='';render()}},4000)}render()};
const setQ=n=>{quante=Math.max(1,Math.min(S.libere||1,Math.floor(n)||1));const i=$('quante');if(i)i.value=quante;if($('bcompra'))$('bcompra').textContent=testoCompra()};
document.addEventListener('input',e=>{if(e.target.id==='quante'){quante=Math.max(1,Math.min(S.libere||1,Math.floor(+e.target.value)||1));$('bcompra').textContent=testoCompra()}});
document.addEventListener('change',e=>{if(e.target.id==='quante')setQ(+e.target.value)});
document.addEventListener('submit',async e=>{e.preventDefault();if(e.target.id==='ftv'){act('collega',{codice:$('codtv').value});return}
  if(busy)return;busy=true;const name=$('name').value.trim();store.set('name',name);try{sess=tab==='crea'?await api('create',{name}):await api('join',{code:$('code').value,name});S=null;store.set(KEY,JSON.stringify(sess));listen();wake()}catch(x){if(/non trovata/.test(x.message))codeKo=true;toast(x.message);render()}busy=false});
const AZ={nulla(){},tab(v){tab=v;const n=$('name').value;store.set('name',n);render()},close:chiudi,rules(){$('rules').showModal()},menu(){menu();$('menu').showModal()},tab90(){metti($('tabb'),tabellone());$('tab').showModal()},
  sound(){A.acceso=!A.acceso;store.set('mute',A.acceso?null:'1');detto='';diciAudio();render()},
  meno(){setQ(quante-1)},piu(){setQ(quante+1)},quante(v){setQ(+v)},async compra(){const n=quante;if(await act('compra',{n})){vib(40);toast(`Fatto: ${cart(n)} per te.`)}},togli(v){act('togli',{id:v})},cambia(){act('cambia')},svuota(){sicuro('svuota',()=>act('svuota'))},
  finale(){if(S.phase==='fine'){A.prepara(['ultima']);act('ricomincia',{finale:true})}else act('finale')},
  start(){const senza=S.players.some(p=>!p.via&&p.on&&!p.n);A.prepara(['via']);if(senza)sicuro('start',()=>act('start'));else act('start')},
  leave(){sicuro('leave',async()=>{await act('leave');quit()})},annulla(){sicuro('annulla',()=>{act('annulla');chiudi()})},azzera(){sicuro('azzera',()=>act('azzera'))},kick(v){sicuro('kick'+v,()=>act('kick',{id:v}))},
  misura(){piccole=usaPiccole()?'0':'1';store.set('piccole',piccole);render()},
  segna(v){mano=v==='1';store.set('mano',mano?'1':null);render()},
  async share(){try{if(navigator.share){await navigator.share({title:'Cinco',text:'Vieni a giocare a Cinco! Codice '+S.code,url:link()});return}}catch(e){if(e.name==='AbortError')return}try{await navigator.clipboard.writeText(link());toast('Link copiato.')}catch(e){toast(link())}}};
document.addEventListener('click',e=>{if(e.target.tagName==='DIALOG'){e.target.close();return}
  const n=e.target.closest('.n');if(n){if(S&&S.phase==='gioco'&&mano){const k=+n.dataset.n;if(!S.estratti.includes(k))toast(`${C.nome(k)}: non è ancora uscita.`);else{segni.has(k)?segni.delete(k):segni.add(k);store.set('segni',JSON.stringify({k:partita(),l:[...segni]}));segna()}}return}
  const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a,v=b.dataset.v;AZ[a]?AZ[a](v):act(a,v===undefined?{}:{v})});
render();if(sess){listen();wake()}else if(TV)accendi();
})();
