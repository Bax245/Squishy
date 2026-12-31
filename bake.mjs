// Backt alle Figuren (SDF -> glattes Netz) nach src/modelle/
import fs from 'fs';
const ell=(cx,cy,cz,rx,ry,rz)=>(x,y,z)=>{x-=cx;y-=cy;z-=cz;const a=Math.hypot(x/rx,y/ry,z/rz),b=Math.hypot(x/rx/rx,y/ry/ry,z/rz/rz);return b<1e-6?-Math.min(rx,ry,rz):a*(a-1)/b};
const cap=(a,b,r1,r2)=>(x,y,z)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=d[0]**2+d[1]**2+d[2]**2;let t=((x-a[0])*d[0]+(y-a[1])*d[1]+(z-a[2])*d[2])/l;t=Math.max(0,Math.min(1,t));return Math.hypot(x-a[0]-d[0]*t,y-a[1]-d[1]*t,z-a[2]-d[2]*t)-(r1+(r2-r1)*t)};

const FIG={
axolotl:[.032,add=>{
add(0,0,ell(0,1.12,.12,.96,.72,.72));
add(0,.22,ell(0,.52,-.05,.68,.56,.6));
for(const s of[-1,1]){
 add(0,.1,cap([s*.5,.55,.3],[s*.3,.36,.66],.15,.125));
 add(0,.1,ell(s*.46,.15,.5,.2,.16,.27));
 [[1.52,.62,.52,.34],[1.2,.9,.62,.08],[.88,.8,.56,-.2]].forEach(([y,x,L,dy])=>{
  const a=[s*x*.93,y,-.02],b=[s*(x+L*.62),y+dy*.75,-.1],c=[s*(x+L),y+dy*1.25+.06,-.12];
  add(1,.1,cap(a,b,.115,.095));add(1,.05,cap(b,c,.095,.06));
  // weiche Fransen, zur Spitze hin kürzer
  [[.34,.15],[.58,.145],[.8,.11]].forEach(([t,len])=>{const q=t<.62?a.map((v,j)=>v+(b[j]-v)*t/.62):b.map((v,j)=>v+(c[j]-v)*(t-.62)/.38);
   const dx=c[0]-a[0],dY=c[1]-a[1],l=Math.hypot(dx,dY),nx=-dY/l,ny=dx/l;
   for(const u of[-1,1])add(1,.07,cap(q,[q[0]+nx*u*len+dx/l*.09,q[1]+ny*u*len+dY/l*.09,q[2]+.02],.058,.056));});
 });
}
add(0,.15,cap([.1,.36,-.45],[.75,.33,-.72],.26,.2));
add(0,.12,cap([.75,.33,-.72],[1.2,.55,-.62],.2,.1));
add(1,.1,ell(1.02,.62,-.68,.3,.24,.07));
}],
katze:[.04,add=>{
add(0,0,ell(0,.74,0,1.04,.75,.86));
for(const s of[-1,1]){
 add(0,.16,cap([s*.56,1.2,0],[s*.74,1.62,0],.25,.07));
 add(1,.03,cap([s*.6,1.3,.17],[s*.705,1.5,.075],.085,.035));
 add(0,.1,ell(s*.34,.13,.78,.18,.135,.17));
}
add(0,.14,cap([.7,.25,-.5],[1.2,.36,-.5],.17,.145));add(0,.08,cap([1.2,.36,-.5],[1.34,.74,-.46],.145,.13));add(1,.05,cap([1.34,.78,-.46],[1.3,.9,-.45],.135,.12));
}],
kueken:[.042,add=>{
add(0,0,ell(0,.84,0,.88,.85,.82));
for(const s of[-1,1]){add(0,.08,ell(s*.87,.74,.05,.15,.3,.27));add(1,.04,ell(s*.3,.08,.6,.2,.085,.25));}
add(1,.03,ell(0,.86,.83,.15,.09,.17));
add(0,.1,cap([0,1.62,0],[-.1,1.86,.02],.09,.05));add(0,.08,cap([.04,1.62,0],[.14,1.8,.02],.08,.045));
}],
hase:[.042,add=>{
add(0,0,ell(0,1.02,.1,.8,.66,.66));add(0,.2,ell(0,.46,-.02,.6,.5,.54));
for(const s of[-1,1]){
 add(0,.12,cap([s*.3,1.5,0],[s*.42,2.2,-.04],.17,.15));add(1,.04,cap([s*.33,1.72,.13],[s*.41,2.14,.085],.075,.065));
 add(0,.08,ell(s*.34,.14,.52,.2,.145,.28));add(0,.09,cap([s*.44,.55,.25],[s*.24,.42,.55],.13,.11));}
add(1,.06,ell(0,.36,-.62,.2,.2,.18));
}],
baer:[.042,add=>{
add(0,0,ell(0,1.1,.08,.85,.7,.68));add(0,.2,ell(0,.5,-.03,.66,.54,.56));
for(const s of[-1,1]){
 add(0,.08,ell(s*.62,1.66,0,.26,.26,.16));add(1,.03,ell(s*.62,1.67,.12,.145,.145,.075));
 add(0,.08,ell(s*.42,.15,.5,.22,.16,.26));add(0,.09,cap([s*.52,.6,.22],[s*.3,.42,.58],.15,.125));}
}]};
fs.mkdirSync('src/modelle',{recursive:true});
for(const[name,[fein,bau]]of Object.entries(FIG)){const P=[];bau((id,k,f)=>P.push({id,k,f}));
const smin=(a,b,k)=>{if(k<=0)return Math.min(a,b);const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k/4};
const sdf=(x,y,z)=>{let d=1e9;for(const p of P)d=smin(d,p.f(x,y,z),p.k);return d};
const part=(x,y,z)=>{let a=1e9,b=1e9;for(const p of P){const d=p.f(x,y,z);p.id?b=Math.min(b,d):a=Math.min(a,d)}const t=Math.max(0,Math.min(1,.5+(a-b)/.16));return t*t*(3-2*t)};
const h=fein,lo=[-1.8,-.12,-1.15],n=[Math.ceil(3.6/h),Math.ceil(2.6/h),Math.ceil(2.25/h)];
const N=n.map(v=>v+1),id=(i,j,k)=>i+N[0]*(j+N[1]*k),g=new Float32Array(N[0]*N[1]*N[2]);
for(let k=0;k<N[2];k++)for(let j=0;j<N[1];j++)for(let i=0;i<N[0];i++)g[id(i,j,k)]=sdf(lo[0]+i*h,lo[1]+j*h,lo[2]+k*h);
const V=[],cell=new Int32Array(g.length).fill(-1),I=[];
for(let k=0;k<n[2];k++)for(let j=0;j<n[1];j++)for(let i=0;i<n[0];i++){
 let sx=0,sy=0,sz=0,c=0;
 for(let ax=0;ax<3;ax++)for(let u=0;u<2;u++)for(let w=0;w<2;w++){
  const o=[0,0,0];o[(ax+1)%3]=u;o[(ax+2)%3]=w;const e=[...o];e[ax]=1;
  const A=g[id(i+o[0],j+o[1],k+o[2])],B=g[id(i+e[0],j+e[1],k+e[2])];
  if((A<0)!==(B<0)){const t=A/(A-B);o[ax]=t;sx+=o[0];sy+=o[1];sz+=o[2];c++}}
 if(c){cell[id(i,j,k)]=V.length;V.push([lo[0]+(i+sx/c)*h,lo[1]+(j+sy/c)*h,lo[2]+(k+sz/c)*h])}}
for(let k=1;k<n[2];k++)for(let j=1;j<n[1];j++)for(let i=1;i<n[0];i++){const p=[i,j,k];
 for(let ax=0;ax<3;ax++){const q=[...p];q[ax]++;const A=g[id(...p)],B=g[id(...q)];if((A<0)===(B<0))continue;
  const u=(ax+1)%3,w=(ax+2)%3,f=(a,b)=>{const r=[...p];r[u]-=a;r[w]-=b;return cell[id(...r)]};
  const a=f(1,1),b=f(0,1),c=f(0,0),d=f(1,0);A<0?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c)}}
const grad=(p)=>{const e=.004,q=[sdf(p[0]+e,p[1],p[2])-sdf(p[0]-e,p[1],p[2]),sdf(p[0],p[1]+e,p[2])-sdf(p[0],p[1]-e,p[2]),sdf(p[0],p[1],p[2]+e)-sdf(p[0],p[1],p[2]-e)],l=Math.hypot(...q)||1;return q.map(v=>v/l)};
const pos=new Int16Array(V.length*3),nor=new Int8Array(V.length*4);
V.forEach((p,i)=>{for(let s=0;s<3;s++){const m=grad(p),d=Math.max(-h/2,Math.min(h/2,sdf(...p)));for(let a=0;a<3;a++)p[a]-=m[a]*d*.8}
 const m=grad(p);let ao=0;for(let s=1;s<=5;s++){const t=s*.07,q=p.map((v,a)=>v+m[a]*t);ao+=Math.max(0,t-Math.min(sdf(...q),q[1]+.02))/t*Math.pow(.72,s)}
 for(let a=0;a<3;a++){pos[i*3+a]=Math.round(p[a]*12000);nor[i*4+a]=Math.round(m[a]*127)}
 nor[i*4+3]=Math.round(Math.max(0,1-ao*.62)*127);p.part=part(...p)});
const prt=Uint8Array.from(V,p=>Math.round(p.part*255));
const b=a=>Buffer.from(a.buffer).toString('base64');
fs.writeFileSync(`src/modelle/${name}.js`,`export default {pos:"${b(pos)}",nor:"${b(nor)}",part:"${b(prt)}",idx:"${b(Uint16Array.from(I))}"};\n`);
console.log(name,'verts',V.length,'tris',I.length/3,'max',V.reduce((m,p)=>Math.max(m,Math.abs(p[0])),0));
}
