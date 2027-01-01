// Voce registrata ed effetti: funziona anche sulle TV che non sanno leggere i testi.
window.SUONO=(function(){
let ac,out,voci=[],turno=0,acceso=true;const buf={};
function sblocca(){try{if(navigator.audioSession)navigator.audioSession.type='playback';
  if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();out=ac.createDynamicsCompressor();out.threshold.value=-9;out.connect(ac.destination);ac.onstatechange=()=>dispatchEvent(new Event('audio'))}
  if(ac.state!=='running')ac.resume()}catch(e){}}
const pronto=()=>!!ac&&ac.state==='running';
const carica=n=>buf[n]||(buf[n]=fetch('/voce/'+n+'.mp3?v=1').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((ok,no)=>ac.decodeAudioData(b,ok,no))).catch(()=>{delete buf[n];return null}));
const dopo=ms=>new Promise(r=>setTimeout(r,ms));
function zitto(){turno++;voci.forEach(s=>{try{s.stop()}catch(e){}});voci=[]}
async function parla(lista,attesa=0){zitto();const mio=turno;if(!acceso||!pronto())return;lista.forEach(carica);if(attesa)await dopo(attesa);
  for(const n of lista){const b=await carica(n);if(mio!==turno||!acceso)return;if(!b)continue;const s=ac.createBufferSource();s.buffer=b;s.connect(out);voci.push(s);await new Promise(f=>{s.onended=f;s.start()});if(mio!==turno)return;await dopo(120)}}
// Il fruscio della carta girata
function carta(){if(!acceso||!pronto())return;const t=ac.currentTime,n=Math.floor(ac.sampleRate*.14),b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;f.type='bandpass';f.Q.value=.8;f.frequency.setValueAtTime(1400,t);f.frequency.linearRampToValueAtTime(3800,t+.12);g.gain.value=.5;s.connect(f);f.connect(g);g.connect(out);s.start(t)}
function fanfara(grande){if(!acceso||!pronto())return;const t=ac.currentTime,n=grande?[523,659,784,1047,784,1047,1319]:[659,784,1047];n.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),q=t+i*.13;o.type='square';o.frequency.value=f;g.gain.setValueAtTime(.0001,q);g.gain.linearRampToValueAtTime(.07,q+.01);g.gain.exponentialRampToValueAtTime(.0001,q+(i===n.length-1?.7:.16));o.connect(g);g.connect(out);o.start(q);o.stop(q+.75)})}
return{sblocca,pronto,parla,zitto,carta,fanfara,prepara:l=>{if(ac)l.forEach(carica)},get acceso(){return acceso},set acceso(v){acceso=v;if(!v)zitto()}}})();
