// node physik-test.mjs  ->  misst Rechenzeit, Eindrücktiefe, Volumen, Rückkehr
import{Koerper}from'./src/koerper.js';
for(const name of['katze','axolotl','hase']){
  const d=(await import(`./src/modelle/${name}.js`)).default,pi=new Int16Array(Uint8Array.from(Buffer.from(d.pos,'base64')).buffer),pos=Float32Array.from(pi,v=>v/12000);
  let t0=performance.now();const k=new Koerper(pos);const bau=performance.now()-t0;
  const vol=()=>{let v=0;for(let t=0;t<k.nt;t++){const[a,b,c,e]=k.TI.subarray(t*4,t*4+4),X=k.X,s=(i,j)=>[X[i]-X[j],X[i+1]-X[j+1],X[i+2]-X[j+2]],p=s(b,a),q=s(c,a),r=s(e,a);v+=(p[0]*(q[1]*r[2]-q[2]*r[1])-q[0]*(p[1]*r[2]-p[2]*r[1])+r[0]*(p[1]*q[2]-p[2]*q[1]))/6}return v},v0=vol();
  const abw=()=>{let m=0;for(let i=0;i<k.M*3;i++)m=Math.max(m,Math.abs(k.X[i]-k.R[i]));return m};
  const top=k.cy*2*.95,f={on:true,r:.2,d:[0,.8,.6],c:[0,0,0],zug:[0,0,0],tief:0};const p=[.2,top*.85,.45];k.greifen(f,p);k.finger.push(f);
  t0=performance.now();let minV=1,maxB=0;for(let i=0;i<60;i++){f.tief=.45*(1-Math.exp(-i/14));for(let a=0;a<3;a++)f.c[a]=p[a]+f.d[a]*(f.r-f.tief)+f.zug[a];k.step(1/60);k.feld();minV=Math.min(minV,vol()/v0);}
  const ms=(performance.now()-t0)/60,druck=abw();let xb=0;for(let i=0;i<k.M*3;i+=3)xb=Math.max(xb,Math.abs(k.X[i])-Math.abs(k.R[i]));
  for(let i=0;i<40;i++){f.zug[0]=i*.025;f.c[0]=p[0]+f.zug[0];k.step(1/60)}const zug=abw();k.finger.length=0;const r=[];for(let i=0;i<120;i++){k.step(1/60);if(i%12===0)r.push(abw().toFixed(2))}
  console.log(name,{knoten:k.M,tets:k.nt,bau:bau.toFixed(0)+'ms',proBild:ms.toFixed(2)+'ms',druck:druck.toFixed(2),seitlich:xb.toFixed(2),volumen:minV.toFixed(3),zug:zug.toFixed(2)},'zurück alle 0,2s:',r.join(' '),'nan',k.X.some(Number.isNaN));
  // Dauertippen: 70 schnelle Druckstellen, danach Ruhe
  k.ruhe();const com=()=>{let c=0;for(let i=0;i<k.M;i++)c+=k.X[i*3+1]*k.m[i];return c/k.mt-k.cy};let hoch=0,um=0;
  for(let n=0;n<70;n++){const a=n*2.4,q=[Math.sin(a)*.6,top*(.3+.65*(n*.37%1)),.5],g={on:true,r:.2,d:[Math.sin(a)*.3,.35,.88],c:[0,0,0],b:q,zug:[0,0,0],tief:0};k.greifen(g,q,.46);k.finger.push(g);if(k.finger.length>5)k.finger.shift();
    for(let i=0;i<10;i++){for(const f of k.finger){f.tief+=((f.on?.6:-.1)-f.tief)*(f.on?.25:.06);for(let a=0;a<3;a++)f.c[a]=f.b[a]+f.d[a]*(f.r-f.tief)}if(i===7)g.on=false;k.step(1/60);hoch=Math.max(hoch,com())}um=Math.max(um,k.umgestuelpt().length)}
  k.finger.length=0;const nach=[];for(let i=0;i<120;i++){k.step(1/60);if(i%20===19)nach.push(abw().toFixed(3)+'/'+k.umgestuelpt().length)}
  console.log(name,'Dauertippen: höchster Sprung',hoch.toFixed(2),'max. umgestülpt',um,'danach Abweichung/umgestülpt alle 0,33s:',nach.join('  '));
}
