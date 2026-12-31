import {Scene,PerspectiveCamera,Mesh,Group,CapsuleGeometry,BoxGeometry,PlaneGeometry,InstancedBufferGeometry,InstancedBufferAttribute,ShaderMaterial,Vector2,Vector3,Quaternion,Raycaster,Plane,DynamicDrawUsage,MeshBasicMaterial} from 'three';
import {tex,clamp,makeHearts} from '../common.js';
import {STUDIO} from '../weich.js';
// Seifenstück aus NX x NY Würfeln und NZ Schichten: Muster einritzen, Schicht abschneiden, Würfel prasseln lassen
const S=.12,NX=20,NY=12,NZ=6,N=NX*NY*NZ,W=NX*S/2,H=NY*S,Z0=-.30,zuf=(a,b)=>a+Math.random()*(b-a);
// zwei Verlaufsfarben, Motivfarbe, Schattenton
const FARBEN=[
  [[1,.62,.76],[.80,.70,1],[1,.93,.95],[.80,.58,.76]],
  [[.60,.86,1],[.60,.95,.82],[1,.97,.86],[.52,.68,.90]],
  [[1,.86,.50],[1,.66,.62],[1,.98,.90],[.92,.64,.56]],
  [[.76,.66,1],[1,.70,.88],[.98,.94,1],[.66,.56,.88]],
];
const SEIFE=`
uniform vec3 uA,uB,uM,uS;uniform float uMotiv;uniform vec4 uRitz;varying vec3 vR,vL,vN,vV,vO;varying float vFrei,vHoch;
float h1(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
${STUDIO}
float el(vec2 p,vec2 r){float k=length(p/r);return (k-1.)*min(r.x,r.y);}
float arc(vec2 p,float R,float r){p.y=-p.y;return p.y>0.?abs(length(p)-R)-r:min(length(p-vec2(R,0)),length(p+vec2(R,0)))-r;}
float herz(vec2 p){p.x=abs(p.x);p.y+=.56;if(p.x+p.y>1.)return sqrt(dot(p-vec2(.25,.75),p-vec2(.25,.75)))-.3536;float a=max(p.x+p.y,0.)*.5;return sqrt(min(dot(p-vec2(0.,1.),p-vec2(0.,1.)),dot(p-a,p-a)))*sign(p.x-p.y);}
float stern(vec2 p){float a=atan(p.x,p.y),k=6.28318/5.;a=abs(mod(a+k*.5,k)-k*.5);return length(p)*(cos(a)*.62+sin(a)*.80)-.36;}
float motiv(vec2 p){
  if(uMotiv<.5)return herz(p/1.12)*1.12;if(uMotiv<1.5)return min(min(el(p-vec2(0.,-.08),vec2(.66,.30)),length(p-vec2(-.20,.14))-.30),length(p-vec2(.24,.08))-.27);
  if(uMotiv<2.5)return stern(p-vec2(0.,-.03))*1.25;vec2 q=vec2(abs(p.x),p.y);return min(el(q-vec2(0.,-.05),vec2(.58,.43)),max(max(dot(q-vec2(.52,.10),vec2(.94,.34)),dot(q-vec2(.16,.38),vec2(-.62,.78))),.02-q.y));}
vec3 seife(vec3 r){
  float t=clamp((${Z0.toFixed(3)}-r.z)/${(S*NZ).toFixed(3)},0.,1.);vec3 q=r*2.2;q+=.7*vec3(ns(q*1.3),ns(q*1.3+7.),ns(q*1.3+13.));float m=ns(q*1.5);
  float mix1=smoothstep(.1,.9,t*.75+.25*r.y+.35*(m-.5)+.05);vec3 c=mix(uA,uB,mix1);c=mix(c,vec3(1.),.34*smoothstep(.55,.80,ns(q*vec3(1.,2.6,1.)+3.)));
  vec2 p=vec2(r.x,r.y-${(H/2).toFixed(3)});float w=.006,d=motiv(p);c=mix(c,uM,1.-smoothstep(-w,w,d));
  float y0=uMotiv<.5?.06:uMotiv<1.5?-.03:uMotiv<2.5?-.0:-.02;vec2 f=vec2(abs(p.x),p.y-y0);
  c=mix(c,vec3(1.,.50,.62),(1.-smoothstep(-w,w,el(f-vec2(.25,-.075),vec2(.062,.038))))*.75);
  vec3 ink=vec3(.32,.16,.26);c=mix(c,ink,1.-smoothstep(-w,w,el(f-vec2(.155,.02),vec2(.042,.055))));c=mix(c,vec3(1.),1.-smoothstep(-w,w,length(vec2(p.x-sign(p.x)*.155,f.y)-vec2(-.012,.040))-.015));
  c=mix(c,ink,1.-smoothstep(-w,w,arc(f-vec2(.028,-.055),.028,.010)));return c;}
void main(){
  vec2 fw=fwidth(vR.xy);vec3 o=normalize(vO),r=vR-o*.012,col=seife(r),n0=o;float ritz=0.;
  if(vFrei>.5){vec3 e=smoothstep(.33,.5,abs(vL));n0=o+sign(vL)*e*e*.75*(1.-abs(o));}
  else{ // glatter Block: nur Außenkanten gerundet, Rillen dort, wo schon geritzt ist
    vec3 a=vec3(${W.toFixed(3)}-abs(vR.x),${H.toFixed(3)}-vR.y,1.);vec3 e=smoothstep(.07,0.,a);n0=o+vec3(sign(vR.x)*e.x*(1.-abs(o.x)),e.y*(1.-abs(o.y)),0.)*.8;
    if(o.z>.5){vec2 g=vec2(vR.x+${W.toFixed(3)},vR.y)/${S.toFixed(3)},d=(abs(fract(g+.5)-.5))*${S.toFixed(3)},s=sign(fract(g+.5)-.5);
      float kv=max(step(${H.toFixed(3)}-vR.y,uRitz.x),step(vR.y,uRitz.y)),kh=max(step(vR.x+${W.toFixed(3)},uRitz.z),step(${W.toFixed(3)}-vR.x,uRitz.w));
      if(g.x>.5&&g.x<${NX}.-.5&&kv>.5){ritz=max(ritz,1.-smoothstep(.0,.0022+fw.x*.9,d.x));n0.x-=s.x*(1.-smoothstep(.002,.013,d.x))*.55;}
      if(g.y>.5&&g.y<${NY}.-.5&&kh>.5){ritz=max(ritz,1.-smoothstep(.0,.0022+fw.y*.9,d.y));n0.y-=s.y*(1.-smoothstep(.002,.013,d.y))*.55;}}}
  vec3 n=normalize(vN+(n0-o).x*normalize(vX)+(n0-o).y*normalize(vY)+(n0-o).z*normalize(vZ)),v=normalize(vV),L=normalize(vec3(-.45,.85,.6));
  float d=dot(n,L)*.5+.5,f=pow(1.-max(dot(n,v),0.),3.);
  vec3 c=col*mix(uS,vec3(1.04),smoothstep(.10,.92,d));c+=col*.10*(1.-d);c*=mix(.80,1.,smoothstep(0.,.34,vHoch));c=mix(c,col*uS*.80,ritz*.8);
  c+=studio(reflect(-v,n))*.20*(1.-ritz)+pow(max(dot(n,normalize(L+v)),0.),22.)*.12+f*.12;gl_FragColor=vec4(c,1.);}`;
const KOPF='varying vec3 vR,vL,vN,vV,vO,vX,vY,vZ;varying float vFrei,vHoch;';
export default env=>{
  const scene=new Scene(),cam=new PerspectiveCamera(30,1,.1,60),welt=new Group();scene.add(welt);
  const U={uA:{value:new Vector3()},uB:{value:new Vector3()},uM:{value:new Vector3()},uS:{value:new Vector3()},uMotiv:{value:0},uRitz:{value:null},uBlock:{value:new Vector3()},uFall:{value:0},uWeg:{value:1}};
  const ritz=[0,0,0,0];U.uRitz.value=ritz;
  // ---------- Würfel ----------
  const X=new Float32Array(N*3),P=new Float32Array(N*3),V=new Float32Array(N*3),Q=new Float32Array(N*4),Om=new Float32Array(N*3),still=new Float32Array(N),frei=new Uint8Array(N);
  const box=new BoxGeometry(1,1,1),inst=()=>{const g=new InstancedBufferGeometry();return g},ig=inst();ig.index=box.index;for(const a of['position','normal'])ig.setAttribute(a,box.attributes[a]);ig.instanceCount=N;
  const attr=(k)=>{const a=new InstancedBufferAttribute(new Float32Array(N*k),k);a.setUsage(DynamicDrawUsage);return a},aX=attr(4),aQ=attr(4),aZ=attr(3);ig.setAttribute('aX',aX);ig.setAttribute('aQ',aQ);ig.setAttribute('aZ',aZ);
  const zelle=i=>[i%NX,(i/NX|0)%NY,i/NX/NY|0];for(let i=0;i<N;i++){const[a,b,c]=zelle(i);aZ.array.set([-W+(a+.5)*S,(b+.5)*S,Z0-(c+.5)*S],i*3)}
  const fs=SEIFE.replace('varying vec3 vR,vL,vN,vV,vO;varying float vFrei,vHoch;',KOPF);
  const wm=new Mesh(ig,new ShaderMaterial({uniforms:U,vertexShader:KOPF+`attribute vec4 aX,aQ;attribute vec3 aZ;uniform float uFall;
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){vFrei=step(1.5,aX.w);float k=aX.w<.5?0.:vFrei>.5?(aX.w-1.)*.97:1.;vL=position;vR=aZ+position*${S.toFixed(3)};vO=normal;
  vec3 w=aX.xyz+rot(aQ,position*${S.toFixed(3)}*k);if(vFrei<.5)w.y+=uFall;vHoch=w.y+.12*vFrei;vN=normalMatrix*rot(aQ,normal);vX=normalMatrix*rot(aQ,vec3(1,0,0));vY=normalMatrix*rot(aQ,vec3(0,1,0));vZ=normalMatrix*rot(aQ,vec3(0,0,1));
  vec4 m=modelViewMatrix*vec4(w,1.);vV=-m.xyz;gl_Position=k==0.?vec4(0.,0.,9.,1.):projectionMatrix*m;}`,fragmentShader:fs}));wm.frustumCulled=false;welt.add(wm);
  // restlicher Block hinter der aktuellen Schicht
  const block=new Mesh(box,new ShaderMaterial({uniforms:U,vertexShader:KOPF+`uniform vec3 uBlock;uniform float uFall;void main(){vFrei=0.;vL=position;vO=normal;vR=vec3(position.x*${(W*2).toFixed(3)},(position.y+.5)*${H.toFixed(3)},mix(uBlock.x,uBlock.y,position.z+.5));vHoch=vR.y;vN=normalMatrix*normal;vX=normalMatrix*vec3(1,0,0);vY=normalMatrix*vec3(0,1,0);vZ=normalMatrix*vec3(0,0,1);vec4 m=modelViewMatrix*vec4(vR+vec3(0.,uFall,0.),1.);vV=-m.xyz;gl_Position=projectionMatrix*m;}`,fragmentShader:fs}));block.frustumCulled=false;welt.add(block);
  // weiche Schatten
  const sg=inst(),pl=new PlaneGeometry(1,1).rotateX(-Math.PI/2);sg.index=pl.index;sg.setAttribute('position',pl.attributes.position);sg.setAttribute('aX',aX);sg.instanceCount=N;
  const sch=new Mesh(sg,new ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`attribute vec4 aX;varying vec2 vU;varying float vA;void main(){vU=position.xz*2.;float h=max(aX.y-.06,0.);vA=aX.w>1.5?(aX.w-1.)*.30*exp(-h*3.5):0.;vec4 m=vec4(aX.x+position.x*(.30+h*.4)+.02,.003,aX.z+position.z*(.30+h*.4)+.03,1.);gl_Position=vA<.004?vec4(0.,0.,9.,1.):projectionMatrix*modelViewMatrix*m;}`,fragmentShader:`varying vec2 vU;varying float vA;void main(){float d=length(vU);gl_FragColor=vec4(.72,.30,.52,vA*pow(max(1.-d,0.),1.4));}`}));sch.frustumCulled=false;sch.renderOrder=-1;welt.add(sch);
  const grund=new Mesh(new PlaneGeometry(4.3,2.7),new MeshBasicMaterial({transparent:true,depthWrite:false,map:tex(256,(g,s)=>{g.filter='blur(22px)';g.fillStyle='rgba(185,75,130,.55)';g.fillRect(s*.20,s*.26,s*.60,s*.42)})}));grund.rotation.x=-Math.PI/2;grund.position.set(0,.001,Z0-S*NZ/2+.10);grund.renderOrder=-2;welt.add(grund);
  // ---------- Werkzeuge: Kamm zum Ritzen, Messer zum Schneiden ----------
  const metall=(c,m)=>new ShaderMaterial({uniforms:{c:{value:new Vector3(...c)}},vertexShader:'varying vec3 vN,vV;void main(){vN=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);vV=-m.xyz;gl_Position=projectionMatrix*m;}',fragmentShader:`uniform vec3 c;varying vec3 vN,vV;${STUDIO}
void main(){vec3 n=normalize(vN),v=normalize(vV),r=reflect(-v,n);float d=dot(n,normalize(vec3(-.45,.85,.6)))*.5+.5;gl_FragColor=vec4(c*mix(.70,1.06,d)+studio(r)*${m?'.6':'.3'}+${m?'.16*smoothstep(-.2,.6,r.y)':'0.'},1.);}`});
  const stahl=metall([.90,.92,1],1),griff=metall([1,.50,.68],0);
  function kamm(L,n){const g=new Group(),b=new Mesh(new CapsuleGeometry(.055,L+.10,6,14).rotateZ(Math.PI/2),griff);b.position.set(0,.02,.15);g.add(b);const zahn=new BoxGeometry(.014,.05,.13);for(let i=1;i<n;i++){const z=new Mesh(zahn,stahl);z.position.set(-L/2+i*S,0,.06);g.add(z)}return g}
  function messer(L){const g=new Group(),k=new Mesh(new BoxGeometry(L+.34,.30,.022),stahl);k.position.set(0,.15,-.0);const r=new Mesh(new CapsuleGeometry(.06,L+.36,6,14).rotateZ(Math.PI/2),griff);r.position.set(0,.32,0);g.add(k,r);g.rotation.x=.42;const o=new Group();o.add(g);return o}
  const zeug={kv:kamm(W*2,NX),kh:kamm(H,NY),mv:messer(W*2),mh:messer(H)};for(const z of Object.values(zeug)){z.visible=false;welt.add(z)}
  const herzen=makeHearts(scene);

  // ---------- Zustand ----------
  let lage=0,rest=NX*NY,fertig=false,neu=0,fall=0,fv=0,zeit=0,warten=0,aktiv=0,blink=0;const zf=()=>Z0-lage*S,wert={kv:-.3,kh:-.3,mv:-.3,mh:-.3},alpha={kv:0,kh:0,mv:0,mh:0};
  const geritztV=()=>ritz[0]+ritz[1]>=H-.01,geritztH=()=>ritz[2]+ritz[3]>=W*2-.01;
  function setzeBlock(){U.uBlock.value.set(Z0-NZ*S,Z0-(lage+1)*S,0);block.visible=lage<NZ-1}
  function frisch(){lage=0;rest=NX*NY;fertig=false;ritz.fill(0);frei.fill(0);still.fill(0);V.fill(0);Om.fill(0);for(let i=0;i<N;i++){X.set(aZ.array.subarray(i*3,i*3+3),i*3);Q.set([0,0,0,1],i*4)}setzeBlock();warten=.5}
  function loesen(i,dx,dy,vk){if(frei[i])return;frei[i]=1;rest--;still[i]=0;const o=i*3;V[o]=dx*vk*.2+zuf(-.22,.22);V[o+1]=dy*vk*.25+zuf(-.1,.7);V[o+2]=zuf(.45,1.15);X[o+2]+=.004;for(let a=0;a<3;a++)Om[o+a]=zuf(-9,9)}

  // ---------- Finger ----------
  const ray=new Raycaster(),ndc=new Vector2(),ebene=new Plane(new Vector3(0,0,1),0),boden=new Plane(new Vector3(0,1,0),-.08),p=new Vector3(),fin=new Map();let schnitt=null;
  const ziel=(e,E)=>{ndc.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(ndc,cam);return ray.ray.intersectPlane(E,p)};
  const vorn=e=>{ebene.constant=-zf();return ziel(e,ebene)};
  function down(e){const f={wuehl:null};fin.set(e.pointerId,f);if(!neu&&!fertig&&!schnitt&&vorn(e)&&p.y>-.12&&Math.abs(p.x)<W+.7){const q=ziel(e,boden);if(!q||q.z<zf()+.75){vorn(e);schnitt={id:e.pointerId,x0:p.x,y0:p.y,x:p.x,y:p.y,art:null,vor:0};return}}
    // im Haufen wühlen: auf Höhe des getroffenen Würfels
    if(ziel(e,boden)){let t=9e9,h=.08;const o=ray.ray.origin,d=ray.ray.direction;for(let i=0;i<N;i++)if(frei[i]){const x=X[i*3]-o.x,y=X[i*3+1]-o.y,z=X[i*3+2]-o.z,l=x*d.x+y*d.y+z*d.z;if(l<t&&x*x+y*y+z*z-l*l<.006){t=l;h=X[i*3+1]}}
      f.E=new Plane(UP,-Math.max(.06,h-.05));ziel(e,f.E);f.wuehl=p.clone();f.alt=p.clone();f.v=new Vector3()}}
  function move(e){const f=fin.get(e.pointerId);if(!f)return;
    if(schnitt?.id===e.pointerId){if(vorn(e)){schnitt.x=p.x;schnitt.y=p.y;
        if(!schnitt.art){const dx=p.x-schnitt.x0,dy=p.y-schnitt.y0;if(Math.hypot(dx,dy)>.07){const quer=Math.abs(dx)>Math.abs(dy);let k=geritztV()&&geritztH();
            // ist diese Richtung schon geritzt, hilft der Kamm trotzdem weiter, sobald quer gewischt wird
            if(!k&&(quer?geritztH():geritztV())){schnitt.x0=p.x;schnitt.y0=p.y;return}
            schnitt.art=(k?'m':'k')+(quer?'h':'v');schnitt.d=Math.sign(quer?dx:dy);schnitt.vor=0;schnitt.zahl=0;env.snd?.whoosh()}}}return}
    if(f.wuehl&&ziel(e,f.E))f.wuehl.copy(p)}
  function up(e){if(schnitt?.id===e.pointerId)schnitt=null;fin.delete(e.pointerId)}

  function schneiden(dt){
    const s=schnitt;for(const k in alpha)alpha[k]+=((s?.art===k?1:0)-alpha[k])*(1-Math.exp(-16*dt));
    if(!s?.art)return;const quer=s.art[1]==='h',L=quer?W*2:H,pos=quer?s.x+W:s.y,z=clamp(s.d>0?pos:L-pos,0,L+.12),alt=s.vor;if(z>s.vor)s.vor=Math.min(z,s.vor+dt*(s.art[0]==='m'?3.4:5));
    wert[s.art]=s.d>0?s.vor:L-s.vor;const a=Math.floor(alt/S),b=Math.floor(s.vor/S);
    if(s.art[0]==='k'){const j=quer?(s.d>0?2:3):(s.d>0?1:0);ritz[j]=Math.max(ritz[j],Math.min(s.vor,L));if(b>a)env.snd?.ritz(1);
      if(ritz[quer?2:0]+ritz[quer?3:1]>=L-.01){env.snd?.pop(quer?1.3:1.1);ritz[quer?2:0]=L;schnitt=null}}
    else if(b>a){let n=0;for(let i=lage*NX*NY;i<(lage+1)*NX*NY;i++){if(frei[i])continue;const[x,y]=zelle(i),c=quer?x:y,k=s.d>0?c:(quer?NX:NY)-1-c;if(k<b){loesen(i,quer?s.d:0,quer?0:s.d,3);n++}}if(n)env.snd?.seifeSchnitt(1);
      if(!rest){schnitt=null;lage++;ritz.fill(0);rest=NX*NY;warten=.35;if(lage>=NZ){fertig=true;env.snd?.chime();herzen.burst(p.set(0,.9,.2),10,1)}else env.snd?.pop(1.5);setzeBlock()}}
  }

  // ---------- Physik: viele Würfel, einfache Kugelkontakte, sie schlafen schnell ein ----------
  const G=.128,gx=40,gy=26,gz=36,kopf=new Int32Array(gx*gy*gz),kette=new Int32Array(N),D=.118;let klang=0;
  const zk=(x,y,z)=>{const a=clamp((x+2.5)/G|0,0,gx-1),b=clamp(y/G|0,0,gy-1),c=clamp((z+2.2)/G|0,0,gz-1);return a+gx*(b+gy*c)};
  const q0=new Quaternion(),q1=new Quaternion(),va=new Vector3(),vb=new Vector3(),UP=new Vector3(0,1,0);
  function physik(dt){
    kopf.fill(-1);aktiv=0;for(let i=0;i<N;i++){if(!frei[i])continue;const o=i*3;P[o]=X[o];P[o+1]=X[o+1];P[o+2]=X[o+2];if(still[i]<.45){aktiv++;V[o+1]-=11*dt;for(let a=0;a<3;a++)X[o+a]+=V[o+a]*dt}const k=zk(X[o],X[o+1],X[o+2]);kette[i]=kopf[k];kopf[k]=i}
    if(!aktiv&&![...fin.values()].some(f=>f.wuehl))return;
    // Finger wühlt im Haufen
    for(const f of fin.values()){if(!f.wuehl)continue;f.v.copy(f.wuehl).sub(f.alt);const l=f.v.length();f.alt.addScaledVector(f.v,Math.min(1,l>1e-5?dt*7/l:1));const R=.29;for(let i=0;i<N;i++){if(!frei[i])continue;const o=i*3,x=X[o]-f.alt.x,y=X[o+1]-f.alt.y+.04,z=X[o+2]-f.alt.z,d=Math.hypot(x,y,z);if(d<R&&d>1e-4){const k=(R-d)/d*.5;X[o]+=x*k;X[o+1]+=Math.max(y*k,-.01)+.003;X[o+2]+=z*k;still[i]=0;if(klang<8&&Math.random()<.02)klang++}}}
    for(let it=0;it<2;it++)for(let i=0;i<N;i++){if(!frei[i]||still[i]>=.45)continue;const o=i*3,cx=clamp((X[o]+2.5)/G|0,0,gx-1),cy=clamp(X[o+1]/G|0,0,gy-1),cz=clamp((X[o+2]+2.2)/G|0,0,gz-1);
      for(let c=Math.max(0,cz-1);c<=Math.min(gz-1,cz+1);c++)for(let b=Math.max(0,cy-1);b<=Math.min(gy-1,cy+1);b++)for(let a=Math.max(0,cx-1);a<=Math.min(gx-1,cx+1);a++)for(let j=kopf[a+gx*(b+gy*c)];j>=0;j=kette[j]){if(j===i)continue;const w=j*3,x=X[o]-X[w],y=X[o+1]-X[w+1],z=X[o+2]-X[w+2],d2=x*x+y*y+z*z;if(d2>=D*D||d2<1e-9)continue;const d=Math.sqrt(d2),schl=still[j]>=.45,k=(D-d)/d*(schl?.8:.42);X[o]+=x*k;X[o+1]+=y*k;X[o+2]+=z*k;if(!schl){X[w]-=x*k;X[w+1]-=y*k;X[w+2]-=z*k}else if(D-d>.03)still[j]=.1;
          // Reibung am Nachbarn
          const r=.12;X[o]+=(P[o]-X[o])*r;X[o+2]+=(P[o+2]-X[o+2])*r}
      if(X[o+1]<S/2){X[o+1]=S/2;X[o]+=(P[o]-X[o])*.16;X[o+2]+=(P[o+2]-X[o+2])*.16}
      const f=zf()+S/2;if(!fertig&&X[o+2]<f&&X[o+1]<H+S/2&&Math.abs(X[o])<W+S/2&&X[o+2]>Z0-NZ*S-S/2){if(f-X[o+2]<.16)X[o+2]+=(f-X[o+2])*.5;else X[o]+=Math.sign(X[o])*.02}
      if(X[o]>2.0)X[o]=2.0;if(X[o]<-2.0)X[o]=-2.0;if(X[o+2]>1.5)X[o+2]=1.5;if(X[o+2]<-1.6)X[o+2]=-1.6}
    for(let i=0;i<N;i++){if(!frei[i]||still[i]>=.45)continue;const o=i*3,vy=V[o+1];let s=0;for(let a=0;a<3;a++){let v=(X[o+a]-P[o+a])/dt;v=clamp(v,-7,7);V[o+a]=v;s+=v*v}
      const kontakt=V[o+1]>vy+.6;if(kontakt){if(vy<-1.6){V[o+1]=Math.min(1.5,-vy*.20);klang++;for(let a=0;a<3;a++)Om[o+a]=zuf(-1,1)*Math.min(12,-vy*3)}else if(V[o+1]>0)V[o+1]*=.3}
      if(X[o+1]>S*.5+.002&&!kontakt&&s>1){}else{const k=Math.exp(-9*dt);Om[o]*=k;Om[o+1]*=k;Om[o+2]*=k}
      s<.09?still[i]+=dt:still[i]=Math.max(0,still[i]-dt*2);
      // Drehung: fliegend frei, liegend auf die nächste Seite kippen
      q0.fromArray(Q,i*4);va.set(Om[o],Om[o+1],Om[o+2]);const w=va.length();if(w>.05)q0.premultiply(q1.setFromAxisAngle(va.divideScalar(w),w*dt));
      if(s<2.2&&w<6){let b=0,m=-1;for(let a=0;a<3;a++){vb.set(a===0?1:0,a===1?1:0,a===2?1:0).applyQuaternion(q0);if(Math.abs(vb.y)>m){m=Math.abs(vb.y);b=vb.y<0?-1:1;va.copy(vb).multiplyScalar(b)}}q1.setFromUnitVectors(va,UP).multiply(q0);q0.slerp(q1,1-Math.exp(-14*dt))}
      q0.normalize().toArray(Q,i*4)}
  }
  function daten(){const k=clamp(neu?1-(1-neu)/.3:1,0,1),a=aX.array;for(let i=0;i<N;i++){const o=i*3,j=i*4,z=i/NX/NY|0;a[j]=X[o];a[j+1]=X[o+1];a[j+2]=X[o+2];a[j+3]=frei[i]?(k>.01?1+k:0):z===lage?1:0}aQ.array.set(Q);aX.needsUpdate=aQ.needsUpdate=true}

  function werkzeug(dt){zeit+=dt;warten-=dt;
    // ohne Finger zeigt das Werkzeug, was als Nächstes geht
    const tipp=neu||fertig||warten>0||schnitt?.art?null:!geritztV()?'kv':!geritztH()?'kh':'mv',w=.5-.5*Math.cos(Math.max(0,-warten)*2.4);
    for(const k in zeug){const z=zeug[k],quer=k[1]==='h',m=k[0]==='m',L=quer?W*2:H;let a=alpha[k],pos=wert[k],ab=0;
      if(k===tipp){a=1;blink=Math.min(1,blink+dt*4);const v=k==='kv'?Math.max(ritz[0],ritz[1]):k==='kh'?Math.max(ritz[2],ritz[3]):0,r=quer?v:L-v;pos=r+(quer?1:-1)*(w*.16-.10);ab=.10;wert[k]+=(pos-wert[k])*(1-Math.exp(-12*dt));pos=wert[k]}
      z.visible=a>.04;if(!z.visible)continue;const tiefe=zf()+(m?-S*.96:-.02)+ab+(1-a)*.5;z.scale.setScalar(.7+.3*a);
      if(quer){z.position.set(pos-W,H/2,tiefe);z.rotation.z=m?(schnitt?.d<0?-1:1)*Math.PI/2:Math.PI/2}
      else{z.position.set(0,pos,tiefe);z.rotation.z=m&&schnitt?.art==='mv'&&schnitt.d>0?Math.PI:0}}
  }
  const t={scene,cam,hint:'Ritz ein Muster in die Seife und schneide sie ab!',variants:FARBEN.length,get act(){return fertig&&!neu?'Neue Seife':null},
    setVariant(v){const f=FARBEN[v%FARBEN.length];U.uA.value.set(...f[0]);U.uB.value.set(...f[1]);U.uM.value.set(...f[2]);U.uS.value.set(...f[3]);U.uMotiv.value=v%4},
    hop(){if(fall===0&&!frei.some(x=>x))fv=1.1},aktion(){neu=1;fin.clear();env.snd?.whoosh()},down,move,up,
    step(dt){herzen.step(dt);if(neu){const a=neu;neu=Math.max(0,neu-dt/1.25);if(a>.7&&neu<=.7){frisch();fall=2.6;fv=0}}
      if(fall>0||fv>0){fv-=16*dt;fall+=fv*dt;if(fall<=0){fall=0;if(fv<-1){env.snd?.dumpf(Math.min(1,-fv/7));fv=-fv*.22;if(fv<.5)fv=0}else fv=0}}U.uFall.value=fall},
    frame(dt){if(dt>0){if(!neu)schneiden(dt);if(!(neu>.7))for(let k=0;k<2;k++)physik(Math.min(dt,1/40)/2);werkzeug(dt);if(klang){env.snd?.wuerfel(klang);klang=0}}daten()},
    draw(){env.renderer.render(scene,cam)},
    size(){cam.aspect=innerWidth/innerHeight;const a=Math.tan(cam.fov*Math.PI/360),d=Math.max(3.15/(2*a),3.05/(2*a*cam.aspect)),y=.42;cam.position.set(0,y+d*.44,d*.898);cam.lookAt(0,y,-.12);cam.updateProjectionMatrix()},
    info:()=>({lage,rest,aktiv,fertig,frei:frei.reduce((a,b)=>a+b,0),ritz:[...ritz],hoch:Math.max(...X.filter((_,i)=>i%3===1&&frei[i/3|0])),nan:X.some(Number.isNaN)})};
  t.setVariant(0);frisch();return t;
};
