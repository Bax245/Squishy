// node build.mjs  ->  index.html (alles in einer Datei)
import fs from 'fs';import{buildSync}from'esbuild';
const r=buildSync({entryPoints:['src/main.js'],bundle:true,minify:true,write:false,format:'iife',target:'safari15'});
const js=r.outputFiles[0].text.replace(/<\/script/g,'<\\/script');
fs.writeFileSync('./index.html',fs.readFileSync('src/index.html','utf8').replace('/*BUNDLE*/',()=>js));
fs.writeFileSync('./manifest.json',JSON.stringify({name:'Squishy',short_name:'Squishy',start_url:'./',scope:'./',display:'standalone',background_color:'#ffe6ee',theme_color:'#ffe6ee',icons:[{src:'icon.png',sizes:'512x512',type:'image/png'}]},null,1));
fs.writeFileSync('./sw.js',`// Erst Internet (immer neueste Version), sonst gespeicherte Kopie (offline)
const C='squishy';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./','manifest.json','icon.png'])))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
`);
console.log('ok',(fs.statSync('./index.html').size/1024|0)+' KB');
