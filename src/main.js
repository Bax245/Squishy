import {WebGLRenderer} from 'three';
import {Sound} from './audio.js';
import axolotl from './toys/axolotl.js';
import popit from './toys/popit.js';
import schleim from './toys/schleim.js';
import wachs from './toys/wachs.js';
import sand from './toys/sand.js';
import ei from './toys/ei.js';
import donut from './toys/donut.js';
import seife from './toys/seife.js';
import netz from './toys/netz.js';
import pailletten from './toys/pailletten.js';
import perlen from './toys/perlen.js';
import zen from './toys/zen.js';

const $=s=>document.querySelector(s),canvas=$('#c');
const renderer=new WebGLRenderer({canvas,antialias:true,alpha:true});
const env={renderer,snd:null},MAKE=[axolotl,popit,schleim,wachs,sand,ei,donut,seife,netz,pailletten,perlen,zen],toys=[],store={};
try{Object.assign(store,JSON.parse(localStorage.squishy||'{}'))}catch{}
const save=()=>{try{localStorage.squishy=JSON.stringify(store)}catch{}};
store.farbe=Array.isArray(store.farbe)?store.farbe:[];
let cur=-1,toy;const active=new Set();

// ---------- Toy wechseln (jedes wird erst beim ersten Öffnen gebaut) ----------
const buttons=[...document.querySelectorAll('#toys button')];
function open(i){
  if(i===cur)return;
  if(toy){for(const id of active)toy.up({pointerId:id});active.clear();env.snd?.ruhe()}
  fn=ft=before=0;cur=i;toy=toys[i]||=MAKE[i](env);store.toy=i;save();
  toy.setVariant((store.farbe[i]|0)%toy.variants);size();toy.hop();
  buttons.forEach((b,j)=>{b.classList.toggle('on',j===i);b.setAttribute('aria-pressed',j===i)});buttons[i].scrollIntoView({inline:'center',block:'nearest'});
  document.body.classList.toggle('voll',!!toy.voll);
  $('#hint').innerHTML=`<span>${toy.hint}</span>`;$('#hint').classList.remove('off');
}
// Ruckelt es, sinkt die Auflösung stufenweise (nur solange das wirklich hilft)
const Q=MAKE.map(()=>1),stop=[];let fn=0,ft=0,before=0;
function measure(ms){
  if(ms>200||stop[cur])return;ft+=ms;if(++fn<50)return;const avg=ft/fn;fn=ft=0;
  if(before&&avg>before*.92){Q[cur]/=.8;stop[cur]=true;before=0;return size()}
  before=0;if(avg>21&&Q[cur]>.5){before=avg;Q[cur]*=.8;size()}
}
function size(){renderer.setPixelRatio(Math.min(devicePixelRatio||1,2)*Q[cur]);renderer.setSize(innerWidth,innerHeight,false);toy.size()}

// ---------- Eingabe ----------
canvas.addEventListener('pointerdown',e=>{wake();try{canvas.setPointerCapture(e.pointerId)}catch{}active.add(e.pointerId);$('#hint').classList.add('off');toy.down(e)});
canvas.addEventListener('pointermove',e=>toy.move(e));
for(const n of['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(n,e=>{if(active.delete(e.pointerId))toy.up(e)});
for(const n of['gesturestart','contextmenu','dblclick','selectstart'])document.addEventListener(n,e=>e.preventDefault());
document.addEventListener('touchmove',e=>{if(!e.target.closest?.('#toys'))e.preventDefault()},{passive:false});
buttons.forEach((b,i)=>b.addEventListener('click',()=>{wake();if(i!==cur){env.snd?.pop(1.2);open(i)}}));
$('#farbe').addEventListener('click',()=>{wake();store.farbe[cur]=((store.farbe[cur]|0)+1)%toy.variants;save();toy.setVariant(store.farbe[cur]);toy.hop();env.snd?.pop(1.5)});

// ---------- Ton (iOS: erst nach Berührung, auch bei stumm geschaltetem Gerät) ----------
let ac;
function wake(){
  if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
    try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
    ac=new A({latencyHint:'interactive'});env.snd=new Sound(ac);mute()}
  if(ac.state!=='running'&&!document.hidden)ac.resume().catch(()=>{});
}
function mute(){$('#snd').classList.toggle('mute',!!store.stumm);$('#snd').setAttribute('aria-label',store.stumm?'Ton einschalten':'Ton ausschalten');if(env.snd)env.snd.out.gain.value=store.stumm?0:.9}
for(const n of['touchend','pointerup','click'])document.addEventListener(n,wake);
document.addEventListener('visibilitychange',()=>{if(!ac)return;document.hidden?ac.suspend():ac.resume().catch(()=>{})});
$('#snd').addEventListener('click',()=>{store.stumm=!store.stumm;save();mute()});mute();

addEventListener('resize',size);
open(MAKE[store.toy]?store.toy:0);
let last=0,left=0,akt='';
$('#akt').addEventListener('click',()=>{wake();if(!toy.act)return;env.snd?.pop(1.1);toy.aktion()});
requestAnimationFrame(function frame(now){
  requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000||0);measure(now-last);last=now;
  left+=dt;while(left>=1/240){toy.step(1/240);left-=1/240}
  toy.frame(dt);toy.draw();
  const a=toy.act||'';if(a!==akt){akt=a;if(a)$('#akt').textContent=a;$('#akt').classList.toggle('da',!!a)}
});
if(location.hash==='#test')window.T={Q,toys,open,Sound,get toy(){return toy}};
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
