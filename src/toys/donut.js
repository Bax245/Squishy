import {Vector3,Quaternion,CapsuleGeometry,InstancedBufferGeometry,InstancedBufferAttribute,ShaderMaterial,Mesh,DynamicDrawUsage} from 'three';
import weich,{VERFORM,STUDIO} from '../weich.js';
import {schale} from '../schale.js';
const R0=.80,r0=.43,zuf=(a,b)=>a+Math.random()*(b-a),smooth=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
// Teig, Zuckerguss 1, Zuckerguss 2, Schatten
const FARBEN=[
  [[.96,.72,.42],[1,.30,.62],[1,.58,.22],[.86,.40,.56]],
  [[.96,.72,.42],[.20,.66,1],[.56,.38,1],[.52,.44,.86]],
  [[.62,.38,.26],[1,.62,.14],[1,.32,.42],[.74,.36,.44]],
  [[.96,.72,.42],[.10,.80,.68],[.36,.62,1],[.40,.58,.78]],
];
const STREU=[[1,.98,.94],[1,.86,.28],[.36,.80,1],[1,.42,.62],[.56,.90,.48],[.74,.54,1]];
// Rand des Zuckergusses: läuft in weichen Nasen herunter
const kante=u=>.33+.055*Math.sin(u*5+.6)+.045*Math.sin(u*8+2.1)+.025*Math.sin(u*13);
export function form(){
  const A=168,B=64,flach=(u,v)=>{const c=Math.cos(v),s=Math.sin(v),y=r0+s*r0*(s<0?.93:.98),w=1+.012*Math.sin(u*3+1)+.010*Math.sin(u*7);
    const g=smooth(-.02,.045,y-kante(u))*.034,r=r0*w+g,ro=R0+c*r;return[Math.sin(u)*ro,Math.max(.012,r0+s*r*(s<0?.95:.98)),Math.cos(u)*ro]};
  const n=A*B,pos=new Float32Array(n*3),nao=new Float32Array(n*4),part=new Float32Array(n),idx=[],nor=(u,v)=>{const e=.012,a=flach(u+e,v),b=flach(u-e,v),c=flach(u,v+e),d=flach(u,v-e),p=a.map((x,i)=>x-b[i]),q=c.map((x,i)=>x-d[i]),m=[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],o=[Math.sin(u)*Math.cos(v),Math.sin(v),Math.cos(u)*Math.cos(v)],s=m[0]*o[0]+m[1]*o[1]+m[2]*o[2]<0?-1:1,l=Math.hypot(...m)*s||1;return m.map(x=>x/l)};
  for(let i=0;i<A;i++)for(let j=0;j<B;j++){const u=i/A*Math.PI*2,v=j/B*Math.PI*2,k=i*B+j,p=flach(u,v),m=nor(u,v);pos.set(p,k*3);nao.set([...m,Math.min(1,.25+p[1]*1.5)*(Math.cos(v)<0?.86+.14*smooth(-1,0,Math.cos(v)):1)],k*4);part[k]=smooth(-.012,.012,p[1]-kante(u));
    const a=k,b=((i+1)%A)*B+j,c=i*B+(j+1)%B,d=((i+1)%A)*B+(j+1)%B;idx.push(a,b,d,a,d,c)}
  return{pos,nao,part,idx:Uint16Array.from(idx),flach,nor};
}
// Donut als Hindernis: Teile rutschen außen oder durchs Loch herunter
function hindernis(s,v,h){
  const ro=Math.hypot(s.x,s.z)||.01,r=r0+h,dy=s.y-r0,q=ro-R0;if(Math.abs(dy)>=r||q*q+dy*dy>=r*r)return;
  if(dy<0){const w=Math.sqrt(r*r-dy*dy),z=R0+(q<0?-w:w),k=Math.max(.02,z)/ro;s.x*=k;s.z*=k;return}
  const l=Math.hypot(q,dy)||1,a=q/l,b=dy/l,nx=s.x/ro*a,nz=s.z/ro*a,z=(r-l);s.x+=nx*z;s.y+=b*z;s.z+=nz*z;
  const d=v.x*nx+v.y*b+v.z*nz;if(d<0){v.x-=nx*d*1.25;v.y-=b*d*1.25;v.z-=nz*d*1.25}
}
export default env=>{
  const F=form();let sch,neu=0,fertig=false;const p=new Vector3(),n1=new Vector3();
  const W=.62,cw=Math.cos(W).toFixed(4),sw=Math.sin(W).toFixed(4);
  const t=weich(env,{hint:'Knack die Glasur und knete den Donut!',nass:.6,platz:[3.45,.18,.74,2.95],stoff:{h:.18,reich:.65,liegt:60,haft:1100,vol:.004},gerade:1.6,
    // an der Lochwand nach unten statt quer drücken, sonst rollt sich der Ring um
    richtung(d,r){const l=Math.hypot(r.x,r.z)||1,q=(d.x*r.x+d.z*r.z)/l;if(q<0){d.x-=q*r.x/l;d.z-=q*r.z/l;d.normalize()}},
    modelle:[{data:F,farben:FARBEN,gesicht:{auge:[.25,.05],gross:.72,mund:-.075,backe:[.38,-.07]}}],
    // Gesicht liegt schräg vorn auf dem Zuckerguss
    raum:`vec3(vR.x,dot(vR-vec3(0.,.43,.80),vec3(0.,${cw},-${sw})),dot(vR-vec3(0.,.43,.80),vec3(0.,${sw},${cw}))+.08-step(vR.z,.2))`,
    farbe:`float u=atan(vR.x,vR.z);vec3 teig=mix(uSkin*1.02,uSkin*vec3(.90,.76,.62),smoothstep(.30,.02,abs(vR.y-.20)));teig=mix(teig,vec3(1.,.90,.70),.55*smoothstep(.10,.0,abs(vR.y-.25+.02*sin(u*6.))));
      vec3 guss=mix(uBelly,uGill,smoothstep(-.75,.75,sin(u+.9)+.22*sin(u*3.+vR.y*4.)));col=mix(teig,guss,smoothstep(.35,.65,vG));`,
    haerte:f=>(.40+.34*sch.frei(f.ruhe)),
    beruehrt(f){if(!neu&&sch.fest(f.ruhe))sch.stern(f.ruhe,.25+Math.random()*.25);for(const s of S)if(!s.los&&!sch.fest(s.a)&&s.a.distanceTo(f.ruhe)<.34&&Math.random()<.2)abspringen(s,null)},
    act:()=>neu||!fertig?null:'Neue Glasur',
    step(dt){if(neu)frisch(dt);else if(!fertig&&sch.rest<.52){fertig=true;sch.alle(.8);env.snd?.knack(1.1,.9);env.snd?.chime();t.G.moodT=2;t.love(p.set(0,.9,.3),8)}}});

  // ---------- Streusel: sitzen auf dem Guss, springen mit der Glasur ab ----------
  const S=[],MAX=230;for(let v=0;v<9000&&S.length<MAX;v++){const u=Math.random()*6.2832,w=zuf(-.15,Math.PI+.15),a=F.flach(u,w);if(a[1]<kante(u)+.10||Math.random()>(R0+Math.cos(w)*r0)/1.24)continue;
    const g=[a[0],(a[1]-.43)*+cw-(a[2]-.8)*+sw];if(a[2]>.5&&Math.abs(g[0])<.52&&g[1]>-.27&&g[1]<.21)continue; // Gesicht frei lassen
    if(S.some(s=>(s.a.x-a[0])**2+(s.a.y-a[1])**2+(s.a.z-a[2])**2<.0098))continue;const m=F.nor(u,w);
    S.push({a:new Vector3(...a),n:new Vector3(...m),dreh:Math.random()*6.283,los:false,x:new Vector3(),v:new Vector3(),q:new Quaternion(),w:new Vector3(),ruhig:0,start:Math.random()})}
  const cap=new CapsuleGeometry(.024,.082,4,10),ig=new InstancedBufferGeometry();ig.index=cap.index;ig.setAttribute('position',cap.attributes.position);ig.setAttribute('normal',cap.attributes.normal);ig.instanceCount=S.length;
  const at=(n,k,f)=>{const a=new InstancedBufferAttribute(new Float32Array(S.length*k),k);S.forEach((s,i)=>a.array.set(f(s),i*k));a.setUsage(DynamicDrawUsage);ig.setAttribute(n,a);return a};
  at('aA',4,s=>[s.a.x,s.a.y,s.a.z,s.dreh]);at('aN',3,s=>s.n.toArray());at('aC',3,()=>STREU[Math.random()*STREU.length|0]);const aX=at('aX',4,()=>[0,0,0,0]),aQ=at('aQ',4,()=>[0,0,0,1]);
  const sm=new Mesh(ig,new ShaderMaterial({uniforms:t.U,vertexShader:VERFORM+`
attribute vec4 aA,aX,aQ;attribute vec3 aN,aC;varying vec3 vC,vN,vV;
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){vC=aC;vec3 w,n;
  if(aX.w>.5){float k=2.-aX.w;w=aX.xyz+rot(aQ,position)*k;n=rot(aQ,normal);}
  else{vec3 t=normalize(cross(aN,abs(aN.y)<.9?vec3(0,1,0):vec3(1,0,0))),b=cross(aN,t),d=t*cos(aA.w)+b*sin(aA.w);b=cross(aN,d);
    vec3 o=deform(aA.xyz),D=normalize(deform(aA.xyz+d*.04)-o),E=deform(aA.xyz+b*.04)-o,N=normalize(cross(D,E));if(dot(cross(d,b),aN)<0.)N=-N;E=cross(N,D);
    w=o+N*(.021+aX.y)+vec3(0.,aX.x,0.)+(D*position.y+E*position.x+N*position.z)*aX.z;n=D*normal.y+E*normal.x+N*normal.z;}
  vN=normalMatrix*n;vec4 m=modelViewMatrix*vec4(w,1.);vV=-m.xyz;gl_Position=projectionMatrix*m;}`,fragmentShader:`varying vec3 vC,vN,vV;${STUDIO}
void main(){vec3 n=normalize(vN),v=normalize(vV),L=normalize(vec3(-.45,.85,.6));vec3 c=vC*mix(vec3(.66,.52,.70),vec3(1.05),smoothstep(.05,.9,dot(n,L)*.5+.5));c+=studio(reflect(-v,n))*.35+pow(max(dot(n,normalize(L+v)),0.),30.)*.25;gl_FragColor=vec4(c,1.);}`}));
  sm.frustumCulled=false;t.pivot.add(sm);
  const O=[0,0,0],O2=[0,0,0],HOCH=new Vector3(0,1,0),q1=new Quaternion();
  function abspringen(s,v){s.los=true;s.ruhig=0;t.k.probe(s.a.x,s.a.y,s.a.z,O);s.x.set(...O).addScaledVector(s.n,.04);
    s.q.setFromUnitVectors(HOCH,n1.set(Math.cos(s.dreh),0,Math.sin(s.dreh)));s.v.copy(s.n).multiplyScalar(zuf(.5,1.6));s.v.y+=zuf(.5,1.9);s.v.x+=zuf(-.6,.6);s.v.z+=zuf(-.6,.6);if(v)s.v.addScaledVector(v,.6);s.w.set(zuf(-14,14),zuf(-14,14),zuf(-14,14))}
  function streuselSchritt(dt){for(const s of S){if(!s.los||s.ruhig>.8)continue;s.v.y-=9*dt;s.x.addScaledVector(s.v,dt);hindernis(s.x,s.v,.05);
      if(s.x.y<.022){if(s.v.y<-1.2)env.snd?.klimper(1.9,.35);s.x.y=.022;s.v.y=s.v.y<-1?-s.v.y*.32:0;const k=Math.exp(-(s.v.y?40:7)*dt);s.v.x*=k;s.v.z*=k;s.w.multiplyScalar(.6);
        // flach hinlegen
        n1.copy(HOCH).applyQuaternion(s.q);n1.y=0;if(n1.lengthSq()<.01)n1.set(1,0,0);n1.normalize();q1.setFromUnitVectors(HOCH,n1);s.q.slerp(q1,.35);if(!s.v.y)s.ruhig+=dt}
      const r=Math.hypot(s.x.x,s.x.z);if(r>1.7){s.v.x-=s.x.x/r*5*dt;s.v.z-=s.x.z/r*5*dt}
      const l=s.w.length();if(l>.01)s.q.premultiply(q1.setFromAxisAngle(n1.copy(s.w).divideScalar(l),l*dt)).normalize()}}

  // ---------- klare Zuckerglasur ----------
  {const nor=new Float32Array(F.pos.length),pos=F.pos.slice(),idx=[];for(let i=0;i<nor.length/3;i++)for(let a=0;a<3;a++){nor[i*3+a]=F.nao[i*4+a];pos[i*3+a]+=F.nao[i*4+a]*.036}
    for(let i=0;i<F.idx.length;i+=3)if([0,1,2].some(k=>F.pos[F.idx[i+k]*3+1]>.13))idx.push(F.idx[i],F.idx[i+1],F.idx[i+2]);
    // nur benutzte Punkte behalten
    const m=new Map(),P=[],N=[],I=idx.map(i=>{if(!m.has(i)){m.set(i,P.length/3);P.push(...pos.subarray(i*3,i*3+3));N.push(...nor.subarray(i*3,i*3+3))}return m.get(i)});
  sch=schale(env,{pos:P,nor:N,idx:I,dicke:.014,korn:.074,uniforms:t.U,zaeh:1.1,glas:true,ton:1.55,koerper:()=>t.k,guss:true,hindernis,
    los(st){st.v.x+=st.m.x*.9;st.v.z+=st.m.z*.9;const M=new Set(st.z);for(const s of S)if(!s.los&&M.has(s.korn)&&Math.random()<.5)abspringen(s,st.v)},
    farbe:`
uniform vec3 uTief2;
vec4 stoff(vec3 n,vec3 v,vec3 L,vec3 h,float weiss){
  float f=1.-clamp(dot(n,v),0.,1.),m=ns(vR*vec3(4.,3.,4.))*.6+ns(vR*12.)*.4,frost=weiss*(.35+.65*ns(vR*16.));
  float a=.26+.09*m+.38*pow(f,2.)+.13*frost;vec3 c=mix(uFarbe,vec3(1.),.2*m);
  c*=mix(vec3(.86,.80,.90),vec3(1.03),smoothstep(.1,.9,dot(n,L)*.5+.5));
  if(vI.x>2.5){a=.60;c=uTief2;}else if(vI.x>1.5){a=.5;c=mix(uFarbe,uTief2,.3);}
  float s=vI.x>1.5?0.:studio(reflect(-v,n))*.55+pow(max(dot(n,h),0.),60.)*.45;
  c+=s*.9;return vec4(c,clamp(a+s*.8,0.,.97));}`})}
  sch.U.uFarbe.value.set(1,.96,.97);t.pivot.add(sch.mesh);sch.U.uTief2={value:new Vector3()};sch.mesh.material.uniforms.uTief2=sch.U.uTief2;
  for(const s of S)s.korn=sch.korn(s.a);

  // ---------- neu glasieren: Streusel regnen, dann fließt die Glasur darüber ----------
  let regen=9;
  function frisch(dt){const alt=1-neu;neu=Math.max(0,neu-dt/2.9);const k=1-neu;
    if(k<.14)sch.raeum(k/.14+.001);
    else{if(sch.U.k){sch.raeum(0);sch.neu();sch.U.uRise.value=2;for(const s of S){s.neu=s.los;s.los=false;s.start=Math.random()}regen=0;t.G.moodT=2.5}
      if(alt<.62&&k>=.62)env.snd?.tauchen();
      if(k>.62)sch.U.uRise.value=1.15-(k-.62)/.38*1.35}
    if(!neu){sch.U.uRise.value=-9;env.snd?.klimper(1,.6);for(const s of S)s.neu=false}}
  function streuselDaten(dt){const vor=regen;regen+=dt;const weg=sch.U.k||0;
    S.forEach((s,i)=>{const j=i*4;if(s.los){aX.array[j]=s.x.x;aX.array[j+1]=s.x.y;aX.array[j+2]=s.x.z;aX.array[j+3]=1+Math.min(1,weg);aQ.array[j]=s.q.x;aQ.array[j+1]=s.q.y;aQ.array[j+2]=s.q.z;aQ.array[j+3]=s.q.w}
      else{const T=.38,b=s.start*.85+T,z=s.neu?Math.max(0,b-regen):0;if(s.neu&&vor<b&&regen>=b&&i%4===0)env.snd?.klimper(1.8,.4);aX.array[j]=z?z*3.4:0;aX.array[j+1]=0;aX.array[j+2]=z>T?0:1;aX.array[j+3]=0}});aX.needsUpdate=aQ.needsUpdate=true}

  const sv=t.setVariant;t.setVariant=i=>{sv(i);sch.U.uTief2.value.set(...FARBEN[i][1]).multiplyScalar(.72)};t.setVariant(0);
  const d=t.draw,fr=t.frame;t.draw=()=>{sch.draw();d()};t.frame=dt=>{fr(dt);if(dt>0&&!(neu&&sch.U.k))sch.step(dt);for(let i=0;i<2;i++)streuselSchritt(dt/2);streuselDaten(dt)};
  t.aktion=()=>{neu=1;fertig=false;env.snd?.whoosh();t.stoss(0,1.2,0)};t.sch=sch;t.streusel=S;t.hop=()=>{if(fertig)t.stoss(0,2,0);t.G.moodT=.8};
  return t;
};
