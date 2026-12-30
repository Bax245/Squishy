// node test.mjs <Ausgabeordner> [szene...]  ->  Szenen laufen parallel, Screenshots mit echten Touch-Eingaben + Tonpegel
import p from 'puppeteer-core';import{pathToFileURL}from'url';
const out=process.argv[2],pick=process.argv.slice(3),w=ms=>new Promise(r=>setTimeout(r,ms)),url=pathToFileURL('./index.html').href+'#test';
const S={
 async druck({tt,shot}){await shot('1_ruhe');await tt('touchStart',[380,250]);await w(1200);await shot('2_druck');await tt('touchEnd');await w(250);await shot('3_loslassen')},
 async ziehen({tt,shot,pg}){await tt('touchStart',[330,300],[570,300]);for(let i=1;i<=8;i++){await tt('touchMove',[330-i*17,300-i*4],[570+i*17,300-i*4]);await w(40)}await w(700);await shot('4_ziehen');await tt('touchEnd');await w(120);await shot('5_schnapp');await w(3000);
  console.log('Ruhe?',await pg.evaluate(()=>JSON.stringify({sq:T.G.sq.toFixed(4),on:T.slots.filter(s=>s.on).length,max:Math.max(...T.slots.map(s=>s.press+s.drag.length())).toFixed(4)})))},
 async quetschen({tt,shot}){await tt('touchStart',[300,300],[600,300]);for(let i=1;i<=8;i++){await tt('touchMove',[300+i*10,300],[600-i*10,300]);await w(40)}await w(700);await shot('6_quetschen');await tt('touchEnd')},
 async drehen({tt,shot}){await tt('touchStart',[60,600]);for(let i=1;i<=6;i++){await tt('touchMove',[60+i*22,600]);await w(30)}await tt('touchEnd');await w(1800);await shot('7_gedreht')},
 async handy({pg,shot}){await pg.setViewport({width:390,height:844,hasTouch:true,isMobile:true,deviceScaleFactor:1});await pg.reload();await w(1000);await shot('8_handy')},
 async icon({pg}){await pg.setViewport({width:512,height:512});await w(600);await pg.addStyleTag({content:'#snd,#hint{display:none!important}'});await w(300);await pg.screenshot({path:'./icon.png'})},
 async ton({pg}){console.log('Pegel [Spitze,RMS]',await pg.evaluate(async()=>{const r={};for(const[n,f]of Object.entries({press:s=>s.press(),release:s=>s.release(1),snap:s=>s.snap(1),squeak:s=>s.squeak(),knead:s=>s.knead(1,.5)})){const c=new OfflineAudioContext(1,48000,48000),s=new T.Sound(c);f(s);const d=(await c.startRendering()).getChannelData(0);let m=0,e=0;for(const v of d){m=Math.max(m,Math.abs(v));e+=v*v}r[n]=[+m.toFixed(2),+Math.sqrt(e/d.length).toFixed(3)]}return JSON.stringify(r)}))},
};
const b=await p.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required','--mute-audio']});
const todo=Object.keys(S).filter(n=>!pick.length||pick.includes(n));
const run=async n=>{const cx=await b.createBrowserContext(),pg=await cx.newPage();
 pg.on('console',m=>{const t=m.text();if(!/manifest|ERR_F|ReadPixels|Blit/.test(t))console.log(n,'LOG',t.slice(0,600))});pg.on('pageerror',e=>console.log(n,'ERR',e.message));
 await pg.setViewport({width:900,height:675,hasTouch:true});await pg.goto(url);await w(900);
 const cd=await pg.createCDPSession(),tt=(type,...q)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:q.map(([x,y],id)=>({x,y,id}))});
 try{await S[n]({pg,tt,shot:f=>pg.screenshot({path:`${out}/${f}.png`})})}catch(e){console.log(n,'FEHLER',e.message)}await cx.close()};
await Promise.all([0,1,2].map(async()=>{while(todo.length)await run(todo.shift())}));
await b.close();
