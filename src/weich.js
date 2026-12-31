import {Scene,PerspectiveCamera,Mesh,BufferGeometry,BufferAttribute,ShaderMaterial,Vector3,Vector2,Vector4,Raycaster,Plane,PlaneGeometry,MeshBasicMaterial,Group,Data3DTexture,HalfFloatType,RGBAFormat,LinearFilter,DataUtils} from 'three';
import {tex,clamp,makeHearts} from './common.js';
import {Koerper} from './koerper.js';
const N=5,UP=new Vector3(0,1,0);
// Verformung auf der Grafikkarte: Feld aus der Physik + exakter Fingerabdruck
export const VERFORM=`
precision highp sampler3D;
uniform highp sampler3D uFeld;uniform vec3 uLo,uFn;uniform float uH,uAtem,uReich;uniform vec4 uFi[${N}];uniform vec3 uFd[${N}];
vec3 deform(vec3 p){
  vec3 o=p+texture(uFeld,((p-uLo)/uH+.5)/uFn).xyz;
  o+=vec3(p.x,0.,p.z)*uAtem*smoothstep(.1,1.,p.y);
  for(int i=0;i<${N};i++){float R=uFi[i].w;if(R<.01)continue;vec3 q=o-uFi[i].xyz;float s=dot(q,uFd[i]),r=length(q-uFd[i]*s)/R;if(r>2.6)continue;
    // Oberfläche folgt der Fingerkuppe nach innen, weicher Übergang nach außen
    float z=R*(-1.+.55*r*r+.10*r*r*r*r),e=s-z,k=R*.8,w=smoothstep(uReich+.2,uReich-.2,e),m=max(k-abs(e),0.)/k;
    o-=uFd[i]*(max(e,0.)+m*m*k*.25)*w*smoothstep(2.6,1.9,r);}
  float k=.03;o.y=.5*(o.y+sqrt(o.y*o.y+k*k))-.007;return o;}`;
export const STUDIO=`float studio(vec3 r){vec2 a=vec2(dot(r,normalize(vec3(.88,0.,.45))),dot(r,normalize(vec3(.25,.72,-.52))));float f=dot(r,normalize(vec3(-.42,.68,.6)));
  vec2 q=abs(a+vec2(.0,.0))-vec2(.17,.23);float d=length(max(q,0.))+min(max(q.x,q.y),0.);float box=(1.-smoothstep(-.10,.15,d))*step(0.,f);
  float st=(1.-smoothstep(.02,.10,abs(r.x-.80)))*smoothstep(-.25,.1,r.y)*(1.-smoothstep(.45,.7,r.y))*.35;return box+st;}`;
export default function weich(env,opt){
const scene=new Scene(),cam=new PerspectiveCamera(30,1,.1,60),pivot=new Group();scene.add(pivot);
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
const arr=C=>Array.from({length:N},()=>new C());
const U={uFeld:{value:null},uLo:{value:new Vector3()},uFn:{value:new Vector3(1,1,1)},uH:{value:.1},uAtem:{value:0},uReich:{value:opt.stoff?.reich||1.3},uFi:{value:arr(Vector4)},uFd:{value:arr(Vector3)},uTime:{value:0},uTief:{value:new Array(N).fill(0)},
  uEye:{value:0},uBlink:{value:0},uMouth:{value:0},uLook:{value:new Vector2()},uBlush:{value:0},uSkin:{value:new Vector3()},uBelly:{value:new Vector3()},uGill:{value:new Vector3()},uShade:{value:new Vector3()},
  uEP:{value:new Vector2()},uES:{value:1},uMP:{value:1},uCh:{value:new Vector2()},uFx:{value:new Vector4()}};
// ---------- Modelle: Netz + Physik ----------
const geos=[];let M,parts;
function geoVon(i){if(geos[i])return geos[i];const data=opt.modelle[i].data;
  const fertig=typeof data.pos!=='string',pi=fertig?null:new Int16Array(bytes(data.pos)),pos=fertig?data.pos:Float32Array.from(pi,v=>v/12000); // gebacken oder direkt berechnet
  const geo=new BufferGeometry();
  geo.setAttribute('position',new BufferAttribute(pos,3));
  geo.setAttribute('nao',fertig?new BufferAttribute(data.nao,4):new BufferAttribute(new Int8Array(bytes(data.nor)),4,true));
  geo.setAttribute('part',fertig?new BufferAttribute(data.part,1):new BufferAttribute(new Uint8Array(bytes(data.part)),1,true));
  geo.setIndex(new BufferAttribute(fertig?data.idx:new Uint16Array(bytes(data.idx)),1));
  const k=new Koerper(pos,opt.stoff),[a,b,c]=k.fn,half=new Uint16Array(a*b*c*4),t=new Data3DTexture(half,a,b,c);t.format=RGBAFormat;t.type=HalfFloatType;t.minFilter=t.magFilter=LinearFilter;t.unpackAlignment=1;
  // eigenes Netz zum Treffen mit dem Finger (nur beim Antippen berechnet)
  const tg=new BufferGeometry();tg.setAttribute('position',new BufferAttribute(new Float32Array(pos.length),3));tg.setIndex(geo.index);
  return geos[i]={geo,k,half,t,tm:new Mesh(tg),pos}}
const mat=new ShaderMaterial({uniforms:U,vertexShader:VERFORM+`
uniform float uTief[${N}];attribute vec4 nao;attribute float part;varying vec3 vR,vN,vV;varying float vA,vG,vPress;
${opt.vor||''}
vec3 lage(vec3 p){${opt.vor?'vec2 z;return deform(vor(p,z));':'return deform(p);'}}
void main(){
  vec3 n=normalize(nao.xyz),t=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))),b=cross(n,t);
  vec3 p=lage(position),nn=cross(lage(position+t*${opt.vor?'.016':'.028'})-p,lage(position+b*${opt.vor?'.016':'.028'})-p);${opt.vor?'vor(position,vMa);':''}
  vR=position;vA=nao.w;vG=part;
  vPress=0.;for(int i=0;i<${N};i++){float R=uFi[i].w;if(R>.01){vec3 q=p-uFi[i].xyz;q-=uFd[i]*max(0.,dot(q,uFd[i]));vPress+=uTief[i]*(1.-smoothstep(R*.8,R*2.5,length(q)));}}
  vec4 m=modelViewMatrix*vec4(p,1.);vV=-m.xyz;vN=normalMatrix*nn;gl_Position=projectionMatrix*m;
}`,fragmentShader:`
uniform vec3 uSkin,uBelly,uGill,uShade;uniform float uEye,uBlink,uMouth,uBlush;uniform vec2 uLook,uEP,uCh;uniform float uES,uMP;uniform vec4 uFx;
varying vec3 vR,vN,vV;varying float vA,vG,vPress;
${opt.hilfe||''}
float W;
float aa(float d){float w=W;return 1.-smoothstep(-w,w,d);}
float seg(vec2 p,vec2 a,vec2 b,float r){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.))-r;}
float el(vec2 p,vec2 r){float k=length(p/r);return (k-1.)*min(r.x,r.y);}
float arc(vec2 p,float R,float up,float r){p.y*=up;return p.y>0.?abs(length(p)-R)-r:min(length(p-vec2(R,0)),length(p+vec2(R,0)))-r;}
${STUDIO}
void main(){
  W=clamp(length(fwidth(vR.xy))*.6,.0008,.012);
  vec3 n=normalize(vN),v=normalize(vV);
  vec3 g=${opt.raum||'vR'};
  float front=smoothstep(.25,.4,g.z);
  // Farben
  vec3 col=mix(uSkin,uBelly,front*(1.-smoothstep(.2,.42,length((vR.xy-vec2(0,.48))*vec2(1.,.85)))));
  col=mix(col,uGill,vG);
  ${opt.farbe||''}
  vec2 m=vec2(abs(g.x),g.y);
  col=mix(col,uBelly,uFx.w*front*(1.-smoothstep(.9,1.05,length((g.xy-vec2(0.,uMP+.02))/vec2(.25,.19)))));
  // Sommersprossen
  float fr=min(min(length(m-vec2(.17,1.6)),length(m-vec2(.3,1.53))*1.2),length(m-vec2(.06,1.5))*1.3);
  col=mix(col,uGill,aa(fr-.028)*front*.65*uFx.x);
  // Bäckchen
  col=mix(col,vec3(1.,.47,.58),front*exp(-dot((m-uCh)/vec2(.15,.1),(m-uCh)/vec2(.15,.1)))*(.62+uBlush*.38));
  // Licht: weich, leicht durchscheinend
  vec3 L=normalize(vec3(-.45,.85,.6)),L2=normalize(vec3(.8,.15,.35));
  float d=dot(n,L)*.5+.5,f=pow(1.-max(dot(n,v),0.),2.6);
  float ao=mix(.55,1.,vA);
  vec3 lit=col*(mix(uShade,vec3(1.02,1.0,1.0),smoothstep(.08,.95,d)));
  lit*=mix(uShade,vec3(1.),ao);
  lit+=col*vec3(.16,.07,.09)*max(dot(n,L2),0.);
  lit=mix(lit,lit*mix(uShade,vec3(1.),.4),clamp(vPress*1.9,0.,.9));
  lit+=vec3(1.,.80,.86)*f*.20;
  // Gesicht
  float shine=1.;
  if(front>.5${opt.raum?'':'&&vG<.5'}){
    vec3 ink=vec3(.25,.12,.18);
    float sx=sign(g.x);vec2 e=(m-uEP)/uES;
    if(uEye<.5){
      vec2 le=e-vec2(uLook.x*sx,uLook.y);float ry=mix(.145,.014,uBlink);
      float a=aa(el(le,vec2(.118,ry)));
      vec3 ec=mix(ink,vec3(.55,.24,.38),smoothstep(.02,-.14,le.y));
      vec2 w=vec2(g.x-sx*uEP.x-uLook.x*uES,g.y-uEP.y-uLook.y*uES)/uES;
      float hi=max(aa(length(w-vec2(-.035,.055))-.042),aa(length(w-vec2(.04,-.05))-.02));
      ec=mix(ec,vec3(1.),hi*(1.-uBlink));
      lit=mix(lit,ec,a);shine=1.-a;
    }else if(uEye<1.5){lit=mix(lit,ink,aa(arc(e+vec2(0,.03),.095,1.,.021)));}
    else{float s=min(seg(e,vec2(.1,.085),vec2(-.07,0.),.021),seg(e,vec2(.1,-.085),vec2(-.07,0.),.021));lit=mix(lit,ink,aa(s));}
    if(uFx.y>.5){vec2 k=m-vec2(uCh.x+.03,uCh.y);float s=min(seg(k,vec2(0.,.045),vec2(.17,.075),.009),seg(k,vec2(0.,-.03),vec2(.17,-.035),.009));lit=mix(lit,mix(lit,ink,.55),aa(s));}
    if(uFx.z>.5){lit=mix(lit,vec3(.95,.42,.55),aa(el(vec2(g.x,g.y-uMP-.055),vec2(.05,.034))));}
    vec2 q=vec2(m.x,g.y-uMP);
    float w=arc(q-vec2(.058,0.),.058,-1.,.0155);
    float o=el(vec2(g.x,g.y-uMP+.045),vec2(.075+.02*uMouth,.095*uMouth+.001));
    if(uMouth>.25){lit=mix(lit,mix(vec3(.62,.16,.28),vec3(1.,.5,.58),smoothstep(-.02,-.07,g.y-uMP+.045)),aa(o));}
    else lit=mix(lit,ink,aa(w));
  }
  // Glanz: weiche Studiolampen spiegeln sich
  vec3 h=normalize(L+v);float s2=pow(max(dot(n,h),0.),14.);
  lit+=(vec3(1.)*studio(reflect(-v,n))*.27+vec3(1.,.95,.97)*s2*.05)*shine;
  gl_FragColor=vec4(lit,1.);
}`});
const body=new Mesh(geoVon(0).geo,mat);body.frustumCulled=false;pivot.add(body);
let modell=0;
function setModell(i){modell=i;M=geoVon(i);body.geometry=M.geo;parts=M.geo.attributes.part;const g=opt.modelle[i].gesicht,k=M.k;
  U.uFeld.value=M.t;U.uLo.value.set(...k.lo);U.uH.value=k.h/2;U.uFn.value.set(...k.fn);
  U.uEP.value.set(...g.auge);U.uES.value=g.gross||1;U.uMP.value=g.mund;U.uCh.value.set(...g.backe);U.uFx.value.set(g.punkte|0,g.schnurr|0,g.nase|0,g.schnauze|0);
  k.ruhe();touches.clear();lade()}
function setVariant(v){const f=opt.modelle[modell].farben[v%opt.modelle[modell].farben.length];U.uSkin.value.set(...f[0]);U.uBelly.value.set(...f[1]);U.uGill.value.set(...f[2]);U.uShade.value.set(...f[3])}
function lade(){const{k,half,t}=M,F=k.F,H=DataUtils.toHalfFloat;k.feld();for(let i=0,j=0;i<F.length;i+=3,j+=4){half[j]=H(F[i]);half[j+1]=H(F[i+1]);half[j+2]=H(F[i+2])}t.needsUpdate=true}

// ---------- Schatten, Herzchen ----------
const shadow=new Mesh(new PlaneGeometry(4.6,3.9),new MeshBasicMaterial({transparent:true,depthWrite:false,map:tex(256,(g,s)=>{
  const r=g.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);r.addColorStop(0,'rgba(190,80,130,.62)');r.addColorStop(.38,'rgba(190,80,130,.42)');r.addColorStop(.7,'rgba(200,100,150,.12)');r.addColorStop(1,'rgba(200,100,150,0)');g.fillStyle=r;g.fillRect(0,0,s,s)})}));
shadow.rotation.x=-Math.PI/2;shadow.position.y=-.03;shadow.renderOrder=-1;pivot.add(shadow);
const herz=makeHearts(scene),love=(p,n)=>herz.burst(p,n);

// ---------- Finger ----------
const touches=new Map(),G={yaw:-.12,yv:0,mood:0,moodT:0,nextBlink:2,time:0,joy:0,speed:0,mouth:0};
const ray=new Raycaster(),ndc=new Vector2(),tmp=new Vector3(),tmp2=new Vector3(),look=new Vector2(),O=[0,0,0];
const lokal=v=>v.applyAxisAngle(UP,-pivot.rotation.y);
const aim=e=>{ndc.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(ndc,cam)};
function triff(){const a=M.tm.geometry.attributes.position,P=M.pos,f=U.uFi.value;for(let i=0;i<P.length;i+=3){M.k.probe(P[i],P[i+1],P[i+2],O);a.array[i]=O[0];a.array[i+1]=Math.max(0,O[1]);a.array[i+2]=O[2]}
  M.tm.geometry.computeBoundingSphere();M.tm.matrixWorld.copy(body.matrixWorld);return ray.intersectObject(M.tm,false)[0]}
function down(e){
  aim(e);if(opt.greif?.(ray,e)){touches.set(e.pointerId,{fremd:true});return}
  const hit=triff();
  if(!hit){touches.set(e.pointerId,{spin:true,x:e.clientX});return}
  if(M.k.finger.length>=N){const i=M.k.finger.findIndex(f=>!f.on);if(i<0)return;M.k.finger.splice(i,1)}
  const sk=body.scale.x,b=body.worldToLocal(hit.point.clone()),ruhe=new Vector3(M.pos[hit.face.a*3],M.pos[hit.face.a*3+1],M.pos[hit.face.a*3+2]);
  // Druckrichtung: vom Blick weg, etwas nach unten auf den Tisch
  const d=lokal(ray.ray.direction.clone()).negate();d.y+=.28;d.addScaledVector(hit.face.normal,opt.gerade||.75).normalize();d.y=Math.max(d.y,.22);d.normalize();opt.richtung?.(d,ruhe);
  const dist=hit.distance,px=2*dist*Math.tan(cam.fov*Math.PI/360)/innerHeight,r=clamp(38*px,.17,.27)/sk;
  const f={on:true,t:0,r,r0:r,d:[d.x,d.y,d.z],b:[b.x,b.y,b.z],c:[0,0,0],zug:[0,0,0],ziel:new Vector3(),tief:0,tv:0,ruhe,pitch:1+parts.getX(hit.face.a)*.5,max:.86/Math.pow(sk,.5)};
  M.k.greifen(f,f.b,.46);M.k.finger.push(f);setze(f);
  touches.set(e.pointerId,{f,start:hit.point.clone(),plane:new Plane().setFromNormalAndCoplanarPoint(cam.getWorldDirection(new Vector3()).negate(),hit.point),last:new Vector3()});
  env.snd?.press(f.pitch/Math.sqrt(sk));if(Math.random()<.25)env.snd?.squeak();opt.beruehrt?.(f);
}
const setze=f=>{for(let a=0;a<3;a++)f.c[a]=f.b[a]+f.zug[a]+f.d[a]*(f.r-f.tief)};
function move(e){
  aim(e);if(e.pointerType==='mouse'||touches.size)look.set(clamp(ndc.x*.05,-.03,.03),clamp(ndc.y*.04,-.025,.025));
  const t=touches.get(e.pointerId);if(!t)return;
  if(t.fremd){opt.greif(ray,e);return}
  if(t.spin){const dx=(e.clientX-t.x)/Math.min(innerWidth,700)*4.2;t.x=e.clientX;G.yaw+=dx;G.yv=dx*36;dreh(dx*3);return}
  if(!ray.ray.intersectPlane(t.plane,tmp))return;
  tmp.sub(t.start);const l=tmp.length(),X=1.5;if(l>1e-5)tmp.multiplyScalar(X*Math.tanh(l/X)/l);
  G.speed=Math.min(1,G.speed+tmp2.copy(tmp).sub(t.last).length()*2.2);t.last.copy(tmp);t.f.ziel.copy(lokal(tmp)).divideScalar(body.scale.x);
}
function up(e){
  const t=touches.get(e.pointerId);if(!t)return;touches.delete(e.pointerId);if(t.spin||t.fremd)return;
  const f=t.f,d=f.ziel.length();f.on=false;G.joy+=.3+f.t*.25+d*.6;
  if(d>.45)env.snd?.snap(clamp(d,.4,1),f.pitch);else env.snd?.release(clamp(f.tief/.5,.15,1),f.pitch);
  if(G.joy>1.8){G.joy=0;G.mood=1;G.moodT=1.5;love(tmp.set(0,1.75,.2),4+Math.random()*3|0);env.snd?.squeak()}
}
const dreh=v=>{const{V,X,M:n}=M.k;M.k.leer=0;for(let i=0;i<n*3;i+=3){V[i]-=X[i+2]*v*X[i+1];V[i+2]+=X[i]*v*X[i+1]}};
const stoss=(x,y,z)=>M.k.stoss(x,y,z);

function step(dt){
  G.time+=dt;const fs=M.k.finger;let held=0,tief=0,zug=0;
  for(let i=fs.length-1;i>=0;i--){const f=fs[i];
    if(f.on){held++;f.t+=dt;const l=f.ziel.length(),w=(.26+(f.max-.26)*(1-Math.exp(-f.t/.34)))*(1-.7*Math.min(1,l/.9))*(opt.haerte?opt.haerte(f):1);
      f.tief+=(w-f.tief)*(1-Math.exp(-17*dt));const z=[f.ziel.x,f.ziel.y,f.ziel.z],k=1-Math.exp(-20*dt);for(let a=0;a<3;a++)f.zug[a]+=(z[a]-f.zug[a])*k;tief+=f.tief;zug=Math.max(zug,l)}
    else{ // Abdruck geht langsam auf
      f.tief-=(f.tief+.12)*(1-Math.exp(-dt/(opt.langsam||.30)));for(let a=0;a<3;a++)f.zug[a]*=Math.exp(-9*dt);if(f.tief<.02)f.r-=dt*f.r0*5;if(f.r<.02){fs.splice(i,1);continue}}
    setze(f)}
  G.yaw+=G.yv*dt;G.yv*=Math.exp(-3*dt);G.speed*=Math.exp(-9*dt);G.moodT-=dt;G.joy=Math.max(0,G.joy-dt*.06);
  // Gesicht
  const sum=tief+zug*.6,eye=held&&sum>.72?2:(held&&sum>.3)||G.moodT>0?1:0;
  G.nextBlink-=dt;if(G.nextBlink<0)G.nextBlink=Math.random()<.2?.28:2+Math.random()*3;
  const mo=held&&(sum>.8||zug>.5)?1:G.moodT>0?.8:0;G.mouth+=(mo-G.mouth)*(1-Math.exp(-16*dt));
  U.uEye.value=eye;U.uBlink.value=G.nextBlink<.14?Math.sin(G.nextBlink/.14*Math.PI):0;U.uMouth.value=G.mouth;
  U.uBlush.value+=((held||G.moodT>0?1:0)-U.uBlush.value)*(1-Math.exp(-5*dt));
  if(!touches.size)look.multiplyScalar(Math.exp(-1.2*dt));U.uLook.value.lerp(look,1-Math.exp(-10*dt));
  herz.step(dt);opt.step?.(dt);
}
function draw(){
  const fs=M.k.finger;for(let i=0;i<N;i++){const f=fs[i];if(f){U.uFi.value[i].set(f.c[0],f.c[1],f.c[2],f.r);U.uFd.value[i].set(...f.d);U.uTief.value[i]=clamp(f.tief*1.1,0,.8)}else U.uFi.value[i].w=0}
  U.uAtem.value=Math.sin(G.time*2.1)*.010;U.uTime.value=G.time;pivot.rotation.y=G.yaw;env.renderer.render(scene,cam);
}
function size(){
  cam.aspect=innerWidth/innerHeight;const t=Math.tan(cam.fov*Math.PI/360),D=Math.max((opt.platz?.[0]||3.4)/(2*t),(opt.platz?.[3]||3.75)/(2*t*cam.aspect)),Y=opt.platz?.[1]||.80;
  const s=opt.platz?.[2]||.30;cam.position.set(0,Y+D*s,D*Math.sqrt(1-s*s));cam.lookAt(0,Y,0);cam.updateProjectionMatrix();
}
setModell(0);
return{G,U,scene,cam,pivot,body,shadow,love,setModell,stoss,get k(){return M.k},get act(){return opt.act?.()},hint:opt.hint,variants:opt.modelle[0].farben.length,setVariant,
  hop(){stoss(0,2.6,0);G.moodT=.8},down,move,up,size,draw,step,
  frame(dt){if(dt>0){M.k.step(Math.min(dt,1/30));lade()}env.snd?.knead(M.k.finger.some(f=>f.on)?G.speed*(opt.nass??1):0,dt)}};
}
