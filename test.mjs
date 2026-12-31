// node test.mjs <Ausgabeordner> [szene...]  ->  Szenen laufen parallel, Screenshots mit echten Touch-Eingaben + Tonpegel
import p from 'puppeteer-core';import{pathToFileURL}from'url';
const out=process.argv[2],pick=process.argv.slice(3),w=ms=>new Promise(r=>setTimeout(r,ms)),url=pathToFileURL('./index.html').href+'#test';
const S={
 async druck({tt,shot}){await shot('1_ruhe');await tt('touchStart',[380,250]);await w(1200);await shot('2_druck');await tt('touchEnd');await w(250);await shot('3_loslassen')},
 async ziehen({tt,shot,pg}){await tt('touchStart',[330,300],[570,300]);for(let i=1;i<=8;i++){await tt('touchMove',[330-i*17,300-i*4],[570+i*17,300-i*4]);await w(40)}await w(700);await shot('4_ziehen');await tt('touchEnd');await w(120);await shot('5_schnapp');await w(3000);
  console.log('Ruhe?',await pg.evaluate(()=>JSON.stringify({sq:T.toy.G.sq.toFixed(4),on:T.toy.slots.filter(s=>s.on).length,max:Math.max(...T.toy.slots.map(s=>s.press+s.drag.length())).toFixed(4)})))},
 async quetschen({tt,shot}){await tt('touchStart',[300,300],[600,300]);for(let i=1;i<=8;i++){await tt('touchMove',[300+i*10,300],[600-i*10,300]);await w(40)}await w(700);await shot('6_quetschen');await tt('touchEnd')},
 async drehen({tt,shot}){await tt('touchStart',[60,600]);for(let i=1;i<=6;i++){await tt('touchMove',[60+i*22,600]);await w(30)}await tt('touchEnd');await w(1800);await shot('7_gedreht')},
 async handy({pg,shot}){await pg.setViewport({width:390,height:844,hasTouch:true,isMobile:true,deviceScaleFactor:1});await pg.reload();await w(1000);await shot('8_handy')},
 async popit({pg,tt,shot}){await pg.evaluate(()=>T.open(1));await w(900);await shot('p1');await tt('touchStart',[300,260]);for(let i=1;i<=12;i++){await tt('touchMove',[300+i*25,260+(i%2)*4]);await w(16)}await tt('touchEnd');await w(500);await shot('p2');
  const left=()=>pg.evaluate(()=>{const S=T.toy.S;return[T.toy.forms[S.form].list.filter(b=>b.dir*S.side>0).length,T.toy.forms[S.form].list.length,S.form,S.side,S.done]});console.log('popit nach Wisch',await left());
  for(let y=70;y<620&&(await left())[0];y+=22){await tt('touchStart',[200,y]);for(let x=240;x<=700;x+=60)await tt('touchMove',[x,y]);await tt('touchEnd')}
  await w(250);await shot('p3');console.log('popit alles',await left());await w(1800);await shot('p4');console.log('popit gewendet',await left())},
 async formen({pg,shot}){await pg.evaluate(()=>T.open(1));for(const f of[1,2]){await pg.evaluate(f=>{const t=T.toy;t.forms.forEach((g,i)=>g.grp.visible=i===f);t.S.form=f;t.setVariant(f)},f);await w(500);await shot('form'+f)}},
 async schleim({pg,tt,shot}){await pg.evaluate(()=>T.open(2));await w(3000);await shot('s1');await tt('touchStart',[250,250],[650,400]);for(let i=1;i<=26;i++){const a=i*.3;await tt('touchMove',[450-200*Math.cos(a),330-120*Math.sin(a)],[450+200*Math.cos(a),330+120*Math.sin(a)]);await w(30)}await w(150);await shot('s2');await tt('touchEnd');await w(1800);await shot('s3');console.log('Schleim FPS',await pg.evaluate(()=>new Promise(r=>{let n=0,t=performance.now();(function f(){if(++n>90)r((90000/(performance.now()-t)).toFixed(0)+' Q='+T.Q);else requestAnimationFrame(f)})()})))},
 async farben({pg,shot}){for(const i of[1,2,3]){await pg.evaluate(i=>T.toy.setVariant(i),i);await w(300);await shot('farbe'+i)}},
 async handy2({pg,shot}){await pg.setViewport({width:390,height:844,hasTouch:true,isMobile:true,deviceScaleFactor:1});await pg.evaluate(()=>T.open(1));await w(900);await shot('h1');await pg.evaluate(()=>T.open(2));await w(1500);await shot('h2')},
 async icon({pg}){await pg.setViewport({width:512,height:512});await w(600);await pg.addStyleTag({content:'#snd,#hint,#farbe,#toys{display:none!important}'});await w(300);await pg.screenshot({path:'./icon.png'})},
 async ton({pg}){console.log('Pegel [Spitze,RMS]',await pg.evaluate(async()=>{const r={};for(const[n,f]of Object.entries({press:s=>s.press(),release:s=>s.release(1),snap:s=>s.snap(1),squeak:s=>s.squeak(),knead:s=>s.knead(1,.5),pop:s=>s.pop(),chime:s=>s.chime(),squelch:s=>s.squelch(),suck:s=>s.suck(),crunch:s=>s.crunch(1,.5)})){const c=new OfflineAudioContext(1,48000,48000),s=new T.Sound(c);f(s);const d=(await c.startRendering()).getChannelData(0);let m=0,e=0;for(const v of d){m=Math.max(m,Math.abs(v));e+=v*v}r[n]=[+m.toFixed(2),+Math.sqrt(e/d.length).toFixed(3)]}return JSON.stringify(r)}))},
};
const b=await p.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--mute-audio']});
{const g=await b.newPage();console.log('GPU',await g.evaluate(()=>{const c=document.createElement('canvas').getContext('webgl2'),e=c?.getExtension('WEBGL_debug_renderer_info');return e&&c.getParameter(e.UNMASKED_RENDERER_WEBGL)}));await g.close()}
const todo=Object.keys(S).filter(n=>!pick.length||pick.includes(n));
const run=async n=>{const cx=await b.createBrowserContext(),pg=await cx.newPage();
 pg.on('console',m=>{const t=m.text();if(!/manifest|ERR_F|ReadPixels|Blit/.test(t))console.log(n,'LOG',t.slice(0,600))});pg.on('pageerror',e=>console.log(n,'ERR',e.message));
 await pg.setViewport({width:900,height:675,hasTouch:true});await pg.goto(url);await w(900);
 const cd=await pg.createCDPSession(),tt=(type,...q)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:q.map(([x,y],id)=>({x,y,id}))});
 try{await S[n]({pg,tt,shot:f=>pg.screenshot({path:`${out}/${f}.png`})})}catch(e){console.log(n,'FEHLER',e.message)}await cx.close()};
await Promise.all([0,1,2].map(async()=>{while(todo.length)await run(todo.shift())}));
await b.close();
