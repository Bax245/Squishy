import {BufferGeometry,BufferAttribute,ShaderMaterial,Mesh,Vector3,Quaternion,DataTexture,RGBAFormat,FloatType,NearestFilter,DoubleSide,FrontSide} from 'three';
import {VERFORM,STUDIO} from './weich.js';
// Zerbrechliche Schicht. Sie besteht aus vielen winzigen, unregelmäßigen Körnern, die fest verbunden sind (unsichtbar).
// Risse entstehen erst durch Spannung: sie laufen mit Zufallsrauschen los, verzweigen sich und trennen Verbindungen.
// Was ringsum getrennt ist, wird zum starren Splitter und fällt irgendwann ab.
const UP=new Vector3(0,1,0),zuf=(a,b)=>a+Math.random()*(b-a);
const hash=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)};
const rausch=(x,y,z)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),s=t=>t*t*(3-2*t),u=s(x-i),v=s(y-j),w=s(z-k);let r=0;for(let m=0;m<8;m++)r+=(m&1?u:1-u)*(m&2?v:1-v)*(m&4?w:1-w)*hash(i+(m&1),j+(m>>1&1),k+(m>>2));return r*2-1};
export function schale(env,{pos,nor,idx,dicke,korn,farbe,uniforms,glas=false,rand=1.05,ton=1,koerper=null,zaeh=1,guss=false,hindernis=null,los:abfall=null}){
  const nv=pos.length/3,W=new Float32Array(nv*3);for(let i=0;i<nv;i++){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2],a=korn*.26,f=.75/korn;W[i*3]=x+a*rausch(x*f,y*f,z*f);W[i*3+1]=y+a*rausch(x*f+31,y*f,z*f+7);W[i*3+2]=z+a*rausch(x*f,y*f+57,z*f+3)}
  const P=i=>[pos[i*3],pos[i*3+1],pos[i*3+2],nor[i*3],nor[i*3+1],nor[i*3+2],W[i*3],W[i*3+1],W[i*3+2]];
  // Körner gleichmäßig streuen (Raster zum schnellen Suchen)
  const gr=new Map(),key=(x,y,z)=>(Math.floor(x/korn)+99)*40000+(Math.floor(y/korn)+99)*200+Math.floor(z/korn)+99,um=(x,y,z,f,r=1)=>{const X=Math.floor(x/korn),Y=Math.floor(y/korn),Z=Math.floor(z/korn);for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)for(let c=-r;c<=r;c++){const l=gr.get((X+a+99)*40000+(Y+b+99)*200+Z+c+99);if(l)for(const s of l)f(s)}};
  const C=[];for(let t=0;t<nv*3;t++){const i=Math.random()*nv|0,x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];let ok=true;um(x,y,z,s=>{const c=C[s];if((c[0]-x)**2+(c[1]-y)**2+(c[2]-z)**2<korn*korn*.72)ok=false});if(ok){const k=key(x,y,z);gr.has(k)?gr.get(k).push(C.length):gr.set(k,[C.length]);C.push(P(i))}}
  const K=C.length,near=new Uint16Array(nv);for(let i=0;i<nv;i++){let b=1e9;for(const r of[1,2,4]){um(W[i*3],W[i*3+1],W[i*3+2],s=>{const c=C[s],d=(W[i*3]-c[0])**2+(W[i*3+1]-c[1])**2+(W[i*3+2]-c[2])**2;if(d<b){b=d;near[i]=s}},r);if(b<1e8)break}}
  const side=(p,a,b)=>{const A=C[a],B=C[b];let d=0;for(let k=0;k<3;k++)d+=(p[6+k]-B[k])**2-(p[6+k]-A[k])**2;return d};
  const vp=[],vn=[],vi=[],bon=new Map(),B=[];
  const bond=(a,b,p,q)=>{const k=a<b?a*65536+b:b*65536+a;let i=bon.get(k);if(i===undefined){i=B.length;bon.set(k,i);B.push({a:Math.min(a,b),b:Math.max(a,b),m:[0,0,0],n:0})}const o=B[i],l=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])+1e-6;for(let c=0;c<3;c++)o.m[c]+=(p[c]+q[c])/2*l;o.n+=l;return i};
  const put=(p,o,n,s,b,art,e)=>{vp.push(p[0]+p[3]*o,p[1]+p[4]*o,p[2]+p[5]*o);vn.push(n[0],n[1],n[2]);vi.push(s,b,art,e)};
  for(let t=0;t<idx.length;t+=3){const T=[idx[t],idx[t+1],idx[t+2]],set=[...new Set(T.map(i=>near[i]))],tri=T.map(P);
    for(const s of set){let L=tri.map(p=>[p,-1]);
      for(const o of set){if(o===s)continue;const R=[];for(let i=0;i<L.length;i++){const[p,f]=L[i],q=L[(i+1)%L.length][0],dp=side(p,s,o),dq=side(q,s,o),I=()=>{const k=dp/(dp-dq);return p.map((v,j)=>v+(q[j]-v)*k)};
          if(dp>=0){R.push([p,f]);if(dq<0)R.push([I(),o])}else if(dq>=0)R.push([I(),f])}L=R;if(L.length<3)break}
      if(L.length<3)continue;
      for(let i=1;i<L.length-1;i++){const v=[L[0][0],L[i][0],L[i+1][0]];for(const p of v)put(p,dicke,p.slice(3,6),s,-1,0,0);if(!glas)for(const p of[v[0],v[2],v[1]])put(p,0,[-p[3],-p[4],-p[5]],s,-1,1,0)}
      L.forEach(([p,o],i)=>{if(o<0)return;const q=L[(i+1)%L.length][0],b=bond(s,o,p,q),d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],n=[d[1]*p[5]-d[2]*p[4],d[2]*p[3]-d[0]*p[5],d[0]*p[4]-d[1]*p[3]],l=Math.hypot(...n)||1;for(let c=0;c<3;c++)n[c]/=l;
        // Bruchkante + heller Saum (nur sichtbar, wenn die Verbindung gerissen ist)
        for(const[a,h]of[[p,dicke],[p,0],[q,0],[p,dicke],[q,0],[q,dicke]])put(a,h,n,s,b,2,h?1:0);
        const w=glas?.017:.011,In=a=>a.map((v,j)=>j<3?v-n[j]*w:v),pi=In(p),qi=In(q);for(const[a,e]of[[p,1],[qi,0],[pi,0],[p,1],[q,1],[qi,0]])put(a,dicke+.0025,a.slice(3,6),s,b,3,e)})}}
  const nB=B.length,g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(vp),3));g.setAttribute('normal',new BufferAttribute(Int8Array.from(vn,v=>Math.round(v*127)),3,true));g.setAttribute('aI',new BufferAttribute(new Float32Array(vi),4));
  const z1=new Float32Array(K*3*4),t1=new DataTexture(z1,K,3,RGBAFormat,FloatType),BW=128,BH=Math.ceil(nB/BW),z2=new Float32Array(BW*BH*4),t2=new DataTexture(z2,BW,BH,RGBAFormat,FloatType);for(const t of[t1,t2]){t.minFilter=t.magFilter=NearestFilter;t.needsUpdate=true}
  const U={...uniforms,uZ:{value:t1},uBo:{value:t2},uRise:{value:guss?-9:9},uFarbe:{value:new Vector3(1,1,1)}};
  const mat=new ShaderMaterial({uniforms:U,transparent:glas,side:glas?DoubleSide:FrontSide,vertexShader:VERFORM+`
attribute vec4 aI;uniform highp sampler2D uZ,uBo;varying vec3 vR,vN,vV;varying vec4 vI;varying vec2 vS;
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){int i=int(aI.x+.5);vec4 q=texelFetch(uZ,ivec2(i,0),0),t=texelFetch(uZ,ivec2(i,1),0),s=texelFetch(uZ,ivec2(i,2),0);
  float auf=1.;if(aI.y>=0.){int b=int(aI.y+.5);auf=texelFetch(uBo,ivec2(b%${BW},b/${BW}),0).x;}
  vR=position;vI=vec4(aI.zw,auf,aI.x);vS=s.xy;
  if((aI.y>=0.&&auf<.01)||s.z<.01){gl_Position=vec4(0.,0.,9.,1.);return;}
  vec3 n=normalize(normal),p=position;vec3 w=p,dn=n;
  if(t.w<.999){${koerper?`vec3 a=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))),b=cross(n,a);w=deform(p);dn=normalize(cross(deform(p+a*.028)-w,deform(p+b*.028)-w));`:''}}
  vec3 st=rot(q,p)*1.+t.xyz;w=mix(w,st,t.w);dn=mix(dn,rot(q,n),t.w);if(s.z<1.){vec3 c=vec3(s.w,0.,0.);}
  vN=normalMatrix*dn;vec4 m=modelViewMatrix*vec4(w,1.);vV=-m.xyz;gl_Position=projectionMatrix*m;}`,
  fragmentShader:`uniform float uRise;uniform vec3 uFarbe;varying vec3 vR,vN,vV;varying vec4 vI;varying vec2 vS;
float h1(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
${STUDIO}
${farbe}
void main(){
  float lv=${guss?'vR.y+.07*sin(vR.x*8.)+.06*sin(vR.z*9.+1.)-uRise':'uRise-(vR.y+.10*sin(vR.x*7.)+.07*sin(vR.z*9.+1.))'};if(lv<0.)discard;
  if(vS.y>0.&&h1(floor(vR*60.))<vS.y)discard;
  float haar=0.;if(vI.x>2.5){haar=1.-smoothstep(.15,.85,(1.-vI.y)/max(fwidth(vI.y),1e-4));if(haar<.03)discard;}
  vec3 v=normalize(vV),n=normalize(vN);if(dot(n,v)<0.&&!gl_FrontFacing)n=-n;
  vec3 L=normalize(vec3(-.45,.85,.6)),h=normalize(L+v);
  gl_FragColor=stoff(n,v,L,h,vS.x);if(vI.x>2.5)gl_FragColor.a*=haar;
  gl_FragColor.rgb+=vec3(1.,.95,.9)*exp(-lv*12.)*.4*step(abs(uRise),8.);
}`});
  const mesh=new Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=1;

  // ---------- Zustand ----------
  const an=Array.from({length:K},()=>[]);B.forEach((b,i)=>{for(let c=0;c<3;c++)b.m[c]/=b.n;b.l=Math.hypot(...[0,1,2].map(c=>C[b.a][c]-C[b.b][c]));an[b.a].push(i);an[b.b].push(i)});
  B.forEach((b,i)=>{b.nb=[...an[b.a],...an[b.b]].filter(j=>j!==i&&Math.hypot(...[0,1,2].map(c=>B[j].m[c]-b.m[c]))<korn*1.0)});
  const zu=new Uint8Array(nB),grenz=new Float32Array(nB),los=new Float32Array(K),weiss=new Float32Array(K),stress=new Float32Array(K),comp=new Int32Array(K),pause=new Float32Array(K),ab=new Uint8Array(K),X=new Float32Array(K*3),X0=new Float32Array(K*3);
  let teile=[],risse=[],neuT=false,knack=0,anz=K,sperre=0;const O=[0,0,0],q1=new Quaternion(),q2=new Quaternion(),va=new Vector3(),vb=new Vector3(),vc=new Vector3();
  C.forEach((c,i)=>{for(let a=0;a<3;a++)X[i*3+a]=X0[i*3+a]=c[a]+c[3+a]*dicke*.5});
  const brich=i=>{if(zu[i])return;zu[i]=1;neuT=true;knack++;const b=B[i];weiss[b.a]=Math.min(1,weiss[b.a]+.06);weiss[b.b]=Math.min(1,weiss[b.b]+.06)};
  function neu(){sperre=.9;zu.fill(0);los.fill(0);weiss.fill(0);stress.fill(0);ab.fill(0);comp.fill(0);teile=[];risse=[];anz=K;const o=Math.random()*99;
    // Festigkeit: ungleichmäßig wie echte Schichten (grobes + feines Rauschen)
    B.forEach((b,i)=>grenz[i]=zaeh*Math.max(.09,(.17+.09*rausch(b.m[0]*2.1+o,b.m[1]*2.1,b.m[2]*2.1)+.05*rausch(b.m[0]*6+o,b.m[1]*6,b.m[2]*6))*zuf(.75,1.3)));z2.fill(0);teileSuchen()}
  const naechst=(p,frei=false)=>{let b=9,r=-1;for(let i=0;i<K;i++){if(frei&&ab[i])continue;const d=(C[i][0]-p.x)**2+(C[i][1]-p.y)**2+(C[i][2]-p.z)**2;if(d<b){b=d;r=i}}return[r,b]};
  // Riss, der sich mit Rauschen seinen Weg sucht
  function riss(p,winkel,len,kraft=1){const[i]=naechst(p);if(i<0||risse.length>26)return;const n=new Vector3(C[i][3],C[i][4],C[i][5]),d=new Vector3(0,1,0).cross(n);if(d.lengthSq()<.01)d.set(1,0,0);d.normalize().applyAxisAngle(n,winkel);risse.push({p:p.clone(),d,n,len,s:Math.random()*99,z:0,alt:0,kraft})}
  function stern(p,kraft){const n=2+Math.round(kraft*2.4+Math.random()*1.3),o=Math.random()*6.28;for(let i=0;i<n;i++)riss(p,o+(i+zuf(-.33,.33))/n*6.283,zuf(.35,.8)+kraft*zuf(.2,.9),kraft)}
  function laufen(dt){for(let r=risse.length-1;r>=0;r--){const c=risse[r];c.z+=dt*zuf(3,9);const st=korn*.45;
      while(c.z>st&&c.len>0){c.z-=st;c.len-=st;c.s+=.33;c.d.applyAxisAngle(c.n,rausch(c.s,1.7,c.s*.3)*.30);if(Math.random()<.035)c.d.applyAxisAngle(c.n,zuf(-.9,.9));
        va.crossVectors(c.n,c.d);let tr=0;const px=c.p.x,py=c.p.y,pz=c.p.z;
        um(px,py,pz,s=>{for(const i of an[s]){const b=B[i];if(b.a!==s||zu[i]&&false)continue;const x=b.m[0]-px,y=b.m[1]-py,z=b.m[2]-pz,l=x*c.d.x+y*c.d.y+z*c.d.z,q=x*va.x+y*va.y+z*va.z;if(l<-st*.9||l>st*1.3||Math.abs(q)>korn*.62||x*x+y*y+z*z>korn*korn*1.2)continue;
            const A=C[b.a],E=C[b.b],sa=(A[0]-px)*va.x+(A[1]-py)*va.y+(A[2]-pz)*va.z,sb=(E[0]-px)*va.x+(E[1]-py)*va.y+(E[2]-pz)*va.z;if(sa*sb<0){if(zu[i])tr++;else brich(i)}}},2);
        c.alt+=st;if(tr>1&&c.alt>.12&&Math.random()<.75){c.len=0;break} // endet meist an einem alten Riss
        c.p.addScaledVector(c.d,st);const[i,d]=naechst(c.p);const N=C[i];if(ab[i]||d>korn*korn*6){c.len=0;break}
        c.n.set(N[3],N[4],N[5]);c.p.addScaledVector(c.n,-((c.p.x-N[0])*N[3]+(c.p.y-N[1])*N[4]+(c.p.z-N[2])*N[5]));c.d.addScaledVector(c.n,-c.d.dot(c.n)).normalize();
        if(Math.random()<.030*c.kraft&&risse.length<26)risse.push({p:c.p.clone(),d:c.d.clone().applyAxisAngle(c.n,(Math.random()<.5?-1:1)*zuf(.5,1.3)),n:c.n.clone(),len:c.len*zuf(.3,.8),s:Math.random()*99,z:0,alt:0,kraft:c.kraft*.8})}
      if(c.len<=0)risse.splice(r,1)}}
  function teileSuchen(){const alt=teile.filter(t=>t.fall);comp.fill(-1);teile=alt;alt.forEach((t,i)=>t.z.forEach(c=>comp[c]=i));
    for(let i=0;i<K;i++){if(ab[i]||comp[i]>=0)continue;const id=teile.length,z=[i];comp[i]=id;for(let h=0;h<z.length;h++)for(const b of an[z[h]]){if(zu[b])continue;const o=B[b].a===z[h]?B[b].b:B[b].a;if(comp[o]<0&&!ab[o]){comp[o]=id;z.push(o)}}
      const m=new Vector3(),n=new Vector3();for(const c of z){m.x+=X0[c*3];m.y+=X0[c*3+1];m.z+=X0[c*3+2];n.x+=C[c][3];n.y+=C[c][4];n.z+=C[c][5]}m.divideScalar(z.length);n.normalize();
      teile.push({z,m,n,q:new Quaternion(),t:new Vector3(),fall:false,v:new Vector3(),w:new Vector3(),alter:0,h:.015+Math.random()*.05+Math.min(.3,z.length/K*1.6),starr:0})}neuT=false}
  function loese(t,kraft=1){if(t.fall)return;t.fall=true;t.alter=0;for(const c of t.z)ab[c]=1;anz-=t.z.length;
    vb.copy(t.n).applyQuaternion(t.q);t.v.copy(vb).multiplyScalar(zuf(.35,1.1)*kraft);t.v.y+=zuf(.1,.9)*kraft;const l=(t.z.length>9?5:11)*kraft;t.w.set(zuf(-l,l),zuf(-l,l),zuf(-l,l));
    t.lage=new Quaternion().setFromUnitVectors(t.n,va.set(0,t.n.y<-.2||Math.random()<.4?-1:1,0)).premultiply(q1.setFromAxisAngle(UP,Math.random()*6.3));abfall?.(t)}
  // starre Splitter auf dem weichen Körper: beste Drehung + Lage suchen
  function anpassen(t,dt){const n=t.z.length;if(n>190||!koerper){t.starr=0;if(koerper)return}
    vc.set(0,0,0);for(const c of t.z){vc.x+=X[c*3];vc.y+=X[c*3+1];vc.z+=X[c*3+2]}vc.divideScalar(n);
    if(!koerper){t.t.copy(t.m).negate().applyQuaternion(t.q).add(t.m);return}
    const c0=C[t.z[0]];
    // Drehung aus der verformten Oberfläche am Mittelpunkt (Normale + Tangente)
    const e=.05,N=t.n,a=va.crossVectors(N,Math.abs(N.y)<.9?UP:vb.set(1,0,0)).normalize().clone(),b=new Vector3().crossVectors(N,a);const s=(d,k)=>{koerper().probe(t.m.x+d.x*k,t.m.y+d.y*k,t.m.z+d.z*k,O);return new Vector3(O[0],O[1],O[2])};
    const A=s(a,e).sub(s(a,-e)).normalize(),D=s(b,e).sub(s(b,-e)),M=new Vector3().crossVectors(A,D).normalize();q2.setFromUnitVectors(N,M);const a2=a.clone().applyQuaternion(q2);let w=Math.atan2(vb.crossVectors(a2,A).dot(M),a2.dot(A));if(Number.isFinite(w))q2.premultiply(q1.setFromAxisAngle(M,w));
    if(!Number.isFinite(q2.x))return;t.q.slerp(q2,1-Math.exp(-30*dt));
    let lift=0;for(const c of t.z){va.set(X0[c*3]-t.m.x,X0[c*3+1]-t.m.y,X0[c*3+2]-t.m.z).applyQuaternion(t.q).add(vc);lift=Math.max(lift,(X[c*3]-va.x)*M.x+(X[c*3+1]-va.y)*M.y+(X[c*3+2]-va.z)*M.z)}
    vc.addScaledVector(M,Math.min(.07,lift*.85)+.002);t.t.copy(t.m).negate().applyQuaternion(t.q).add(vc);t.starr=Math.min(1,t.starr+dt*7)}
  const A={mesh,U,K,get rest(){return anz/K},neu,stern,riss,
    vorn(yaw){const a=Math.sin(yaw),b=Math.cos(yaw);let n=0,m=0;for(let i=0;i<K;i++)if(C[i][5]*b-C[i][3]*a>.55){n++;if(!ab[i])m++}return n?m/n:0},
    frei(p){let a=0,b=0;for(let i=0;i<K;i++){const d=(C[i][0]-p.x)**2+(C[i][1]-p.y)**2+(C[i][2]-p.z)**2;if(d<.14){b++;if(ab[i])a++;else a+=Math.min(.85,weiss[i]*.8)}}return b?a/b:1},
    korn(p){return naechst(p)[0]},
    fest(p){const[i]=naechst(p);return i>=0&&!ab[i]},
    // Schlag auf eine starre Schale (Schokolade)
    schlag(p,kraft){stern(p,kraft);const r=.16+.16*kraft;B.forEach((b,i)=>{const d=Math.hypot(b.m[0]-p.x,b.m[1]-p.y,b.m[2]-p.z)/r;if(d<1.6&&Math.random()<.42*kraft*Math.exp(-d*d))brich(i)});for(let i=0;i<K;i++){const d=((C[i][0]-p.x)**2+(C[i][1]-p.y)**2+(C[i][2]-p.z)**2)/(r*r*2.2);if(d<4)los[i]+=kraft*.75*Math.exp(-d)}},
    alle(kraft=1){for(let i=0;i<nB;i++)if(!zu[i]&&rausch(B[i].m[0]*4.4,B[i].m[1]*4.4,B[i].m[2]*4.4)*zuf(.6,1.4)>.75)brich(i);knack=0;for(let k=0;k<34;k++){const c=C[Math.random()*K|0];riss(vb.set(c[0],c[1],c[2]).clone(),Math.random()*6,2.5,1)}for(let k=0;k<30;k++)laufen(.03);teileSuchen();
      // zu große Stücke noch einmal quer durchbrechen
      for(const t of teile){const n=t.z.length;if(t.fall||n<K*.03)continue;const q=Array.from({length:Math.ceil(n/(K*.016))},()=>C[t.z[Math.random()*n|0]]),zu2=new Map();
        for(const c of t.z){const A=C[c];let b=9,r=0;q.forEach((Q,i)=>{const d=Math.hypot(A[0]-Q[0],A[1]-Q[1],A[2]-Q[2])+.07*rausch(A[0]*7+i*9,A[1]*7,A[2]*7);if(d<b){b=d;r=i}});zu2.set(c,r)}
        for(const c of t.z)for(const e of an[c])if(!zu[e]&&zu2.get(B[e].a)!==zu2.get(B[e].b))brich(e)}
      teileSuchen();risse=[];knack=0;for(const t of teile)loese(t,kraft*zuf(.5,1.2))},
    step(dt){
      sperre-=dt;laufen(dt);
      if(koerper&&sperre<0){const k=koerper();
        for(let i=0;i<K;i++)if(!ab[i]){k.probe(X0[i*3],X0[i*3+1],X0[i*3+2],O);X[i*3]=O[0];X[i*3+1]=O[1];X[i*3+2]=O[2]}
        // Fingerkuppe drückt die Schicht direkt ein
        for(const f of k.finger)if(f.r>.02)for(let i=0;i<K;i++){if(ab[i])continue;let x=X[i*3]-f.c[0],y=X[i*3+1]-f.c[1],z=X[i*3+2]-f.c[2];const s=x*f.d[0]+y*f.d[1]+z*f.d[2];x-=s*f.d[0];y-=s*f.d[1];z-=s*f.d[2];const r=(x*x+y*y+z*z)/(f.r*f.r);if(r<5){const e=s-f.r*(-1+.55*r+.1*r*r);if(e>0&&e<k.reich+.1){X[i*3]-=f.d[0]*e;X[i*3+1]-=f.d[1]*e;X[i*3+2]-=f.d[2]*e}}}
        stress.fill(0);for(let i=0;i<K;i++)pause[i]-=dt;let best=1,bi=-1;for(let i=0;i<nB;i++){const b=B[i];if(ab[b.a]||ab[b.b])continue;const a=b.a*3,e=b.b*3,s=Math.abs(Math.hypot(X[a]-X[e],X[a+1]-X[e+1],X[a+2]-X[e+2])/b.l-1);stress[b.a]=Math.max(stress[b.a],s);stress[b.b]=Math.max(stress[b.b],s);
          if(zu[i]||pause[b.a]>0)continue;const g=teile[comp[b.a]]?.z.length||K,x=s/(grenz[i]*(1+3.2*Math.max(0,1-g/(K*.13))));if(x>best){let nah=9;for(const f of k.finger)nah=Math.min(nah,Math.hypot(X[a]-f.b[0]-f.zug[0],X[a+1]-f.b[1]-f.zug[1],X[a+2]-f.b[2]-f.zug[2]));const y=x*(nah<.75?1:Math.max(.3,1-(nah-.75)*1.1));if(y>best){best=y;bi=i}}}
        if(bi>=0&&risse.length<20){const b=B[bi],m=new Vector3(...b.m),N=new Vector3(C[b.a][3],C[b.a][4],C[b.a][5]),d=new Vector3(C[b.b][0]-C[b.a][0],C[b.b][1]-C[b.a][1],C[b.b][2]-C[b.a][2]).cross(N).normalize(),len=zuf(.3,.95);brich(bi);
          for(const v of[1,-1])risse.push({p:m.clone(),d:d.clone().multiplyScalar(v),n:N.clone(),len,s:Math.random()*99,z:0,alt:0,kraft:.7});
          for(let i=0;i<K;i++)if((C[i][0]-m.x)**2+(C[i][1]-m.y)**2+(C[i][2]-m.z)**2<.05)pause[i]=zuf(.25,.6)}
        for(let i=0;i<K;i++)if(!ab[i]&&stress[i]>.06)los[i]+=dt*Math.min(1.6,stress[i]*1.7)}
      if(neuT)teileSuchen();
      for(const t of teile){if(t.fall)continue;const n=t.z.length;if(n<K*.2){let l=0;for(const c of t.z)l+=los[c];if(l/n>(koerper?.42:.16)+Math.min(.5,n*6.2/K)){loese(t,koerper?.8:1.1);env.snd?.klimper(ton,.4+Math.min(.5,n*.02));continue}}anpassen(t,dt)}
      if(knack){env.snd?.knister(ton,knack);knack=0}
      for(const t of teile){if(!t.fall)continue;if(t.liegt>1.2)continue;t.alter+=dt;t.starr=Math.min(1,t.starr+dt*14);const s=t.s||(t.s=vc.copy(t.m).applyQuaternion(t.q).add(t.t).clone());
        t.v.y-=(koerper?7.5:9.5)*dt;s.addScaledVector(t.v,dt);let bo=false;
        if(s.y<t.h){s.y=t.h;if(t.v.y<-1.3&&t.alter<2.5)env.snd?.klimper(ton,Math.min(1,-t.v.y/6)*(.3+Math.min(.7,t.z.length*.04)));t.v.y=t.v.y<-1.2?-t.v.y*.22:0;t.w.multiplyScalar(.35);bo=true}
        hindernis?.(s,t.v,.03);const r=Math.hypot(s.x,s.z)||.01;if(!hindernis&&s.y<.7&&r<rand){const k=(rand-r)*(s.y<.12?9:5)*dt;s.x+=s.x/r*k;s.z+=s.z/r*k}if(r>1.75){t.v.x-=s.x/r*6*dt;t.v.z-=s.z/r*6*dt}
        if(bo||s.y<t.h+.02){t.q.slerp(t.lage,1-Math.exp(-14*dt));t.v.x*=Math.exp(-7*dt);t.v.z*=Math.exp(-7*dt);t.liegt=(t.liegt||0)+dt}
        else{const l=t.w.length();if(l>.01)t.q.premultiply(q1.setFromAxisAngle(va.copy(t.w).divideScalar(l),l*dt))}
        t.t.copy(t.m).negate().applyQuaternion(t.q).add(s)}
    },
    raeum(k){U.k=k},
    draw(){const k=U.k||0;teile.forEach(t=>{const f=t.starr*t.starr*(3-2*t.starr);for(const c of t.z){z1.set([t.q.x,t.q.y,t.q.z,t.q.w],c*4);z1.set([t.t.x,t.t.y,t.t.z,t.fall?f:f*.88],(K+c)*4);z1.set([weiss[c],t.fall?k:0,t.fall&&k>.98?0:1,0],(2*K+c)*4)}});
      for(let i=0;i<nB;i++)z2[i*4]=zu[i]?Math.min(1,z2[i*4]+.35):0;t1.needsUpdate=true;t2.needsUpdate=true}};
  neu();return A;
}
