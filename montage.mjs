// node montage.mjs <Ordner> <Name=bild,bild,...> ...  ->  Übersichtsbilder
import p from 'puppeteer-core';import fs from 'fs';
const [o,...sets]=process.argv.slice(2);const b=await p.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
await Promise.all(sets.map(async s=>{const[n,l]=s.split('='),g=await b.newPage();await g.setViewport({width:1500,height:760});
 await g.setContent('<body style="margin:0;display:flex;flex-wrap:wrap;gap:4px">'+l.split(",").filter(x=>fs.existsSync(`${o}/${x}.png`)).map(x=>`<img style="height:374px" src="data:image/png;base64,${fs.readFileSync(`${o}/${x}.png`).toString('base64')}">`).join(''));await g.screenshot({path:`${o}/${n}.png`})}));await b.close();
