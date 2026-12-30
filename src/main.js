import {WebGLRenderer,Scene,PerspectiveCamera,Mesh,BufferGeometry,BufferAttribute,ShaderMaterial,Vector3,Vector2,Raycaster,Plane,PlaneGeometry,CanvasTexture,Sprite,SpriteMaterial,MeshBasicMaterial,Group} from 'three';
import data from './axolotl.js';
import {Sound} from './audio.js';

const N=10,$=s=>document.querySelector(s),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const canvas=$('#c'),renderer=new WebGLRenderer({canvas,antialias:true,alpha:true});
const scene=new Scene(),cam=new PerspectiveCamera(30,1,.1,60),pivot=new Group();scene.add(pivot);

// ---------- Modell ----------
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
const pi=new Int16Array(bytes(data.pos)),pos=new Float32Array(pi.length);for(let i=0;i<pi.length;i++)pos[i]=pi[i]/12000;
const geo=new BufferGeometry();
geo.setAttribute('position',new BufferAttribute(pos,3));
geo.setAttribute('nao',new BufferAttribute(new Int8Array(bytes(data.nor)),4,true));
geo.setAttribute('part',new BufferAttribute(new Uint8Array(bytes(data.part)),1,true));
geo.setIndex(new BufferAttribute(new Uint16Array(bytes(data.idx)),1));
const parts=geo.attributes.part;
const vecs=()=>Array.from({length:N},()=>new Vector3());
const U={uC:{value:vecs()},uD:{value:vecs()},uP:{value:vecs()},uSq:{value:0},uLean:{value:new Vector3()},uTwist:{value:0},uBreath:{value:0},
  uEye:{value:0},uBlink:{value:0},uMouth:{value:0},uLook:{value:new Vector2()},uBlush:{value:0},uTime:{value:0}};
const mat=new ShaderMaterial({uniforms:U,vertexShader:`
#define N ${N}
attribute vec4 nao;attribute float part;
uniform vec3 uC[N],uD[N],uP[N],uLean;uniform float uSq,uTwist,uBreath,uTime;
varying vec3 vR,vN,vV;varying float vA,vG,vPress;
vec3 deform(vec3 p){
  vec3 o=p;
  // Kiemen wedeln leicht
  float g=smoothstep(.85,1.5,abs(p.x))*smoothstep(.7,1.,p.y);
  o.y+=g*sin(uTime*1.7+p.x*2.)*.022;o.z+=g*sin(uTime*1.3+p.y*3.)*.03;
  for(int i=0;i<N;i++){
    float pl=length(uP[i]),dl=length(uD[i]);if(pl+dl<.001)continue;
    vec3 q=p-uC[i];float qq=dot(q,q);
    float r=max(.36,pl*1.3);float w=exp(-qq/(r*r));
    o+=uP[i]*w;
    if(pl>.001){vec3 dir=uP[i]/pl;vec3 t=q-dir*dot(q,dir);float rb=r*1.45;o+=t/r*pl*.42*exp(-qq/(rb*rb));}
    float rd=max(.42,dl*1.12);o+=uD[i]*exp(-qq/(rd*rd));
  }
  float h=clamp(o.y/2.,0.,1.3);
  float s=uSq+uBreath*h;
  o.y*=1.-s;o.xz*=1.+s*.55;
  float a=uTwist*h*h,c=cos(a),n=sin(a);o.xz=mat2(c,n,-n,c)*o.xz;
  o+=uLean*h*h;
  // weich auf dem Boden aufliegen
  float k=.05;o.y=.5*(o.y+sqrt(o.y*o.y+k*k))-.012;
  return o;
}
void main(){
  vec3 n=normalize(nao.xyz),t=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))),b=cross(n,t);
  vec3 p=deform(position),nn=cross(deform(position+t*.02)-p,deform(position+b*.02)-p);
  vR=position;vA=nao.w;vG=part;
  vPress=0.;for(int i=0;i<N;i++){vec3 q=position-uC[i];vPress+=length(uP[i])*exp(-dot(q,q)/.12);}
  vec4 m=modelViewMatrix*vec4(p,1.);vV=-m.xyz;vN=normalMatrix*nn;
  gl_Position=projectionMatrix*m;
}`,fragmentShader:`
uniform float uEye,uBlink,uMouth,uBlush;uniform vec2 uLook;
varying vec3 vR,vN,vV;varying float vA,vG,vPress;
float W;
float aa(float d){float w=W;return 1.-smoothstep(-w,w,d);}
float seg(vec2 p,vec2 a,vec2 b,float r){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.))-r;}
float el(vec2 p,vec2 r){float k=length(p/r);return (k-1.)*min(r.x,r.y);}
float arc(vec2 p,float R,float up,float r){p.y*=up;return p.y>0.?abs(length(p)-R)-r:min(length(p-vec2(R,0)),length(p+vec2(R,0)))-r;}
void main(){
  W=clamp(length(fwidth(vR.xy))*.6,.0008,.012);
  vec3 n=normalize(vN),v=normalize(vV);
  float front=smoothstep(.25,.4,vR.z);
  // Farben
  vec3 col=mix(vec3(1.,.735,.80),vec3(1.,.86,.88),front*(1.-smoothstep(.2,.42,length((vR.xy-vec2(0,.48))*vec2(1.,.85)))));
  col=mix(col,vec3(1.,.46,.62),vG);
  vec2 m=vec2(abs(vR.x),vR.y);
  // Sommersprossen
  float fr=min(min(length(m-vec2(.17,1.6)),length(m-vec2(.3,1.53))*1.2),length(m-vec2(.06,1.5))*1.3);
  col=mix(col,vec3(.98,.55,.67),aa(fr-.028)*front*.65);
  // Bäckchen
  col=mix(col,vec3(1.,.47,.58),front*exp(-dot((m-vec2(.66,.95))/vec2(.15,.1),(m-vec2(.66,.95))/vec2(.15,.1)))*(.62+uBlush*.38));
  // Licht: weich, leicht durchscheinend
  vec3 L=normalize(vec3(-.45,.85,.6)),L2=normalize(vec3(.8,.15,.35));
  float d=dot(n,L)*.5+.5,f=pow(1.-max(dot(n,v),0.),2.6);
  float ao=mix(.55,1.,vA);
  vec3 lit=col*(mix(vec3(.96,.66,.76),vec3(1.02,1.0,1.0),smoothstep(.08,.95,d)));
  lit*=mix(vec3(1.,.68,.76),vec3(1.),ao);
  lit+=col*vec3(.16,.07,.09)*max(dot(n,L2),0.);
  lit=mix(lit,lit*vec3(1.,.82,.87),clamp(vPress*1.9,0.,.9));
  lit+=vec3(1.,.80,.86)*f*.20;
  // Gesicht
  float shine=1.;
  if(front>.5&&vG<.5){
    vec3 ink=vec3(.25,.12,.18);
    float sx=sign(vR.x);vec2 e=m-vec2(.43,1.13);
    if(uEye<.5){
      vec2 le=e-vec2(uLook.x*sx,uLook.y);float ry=mix(.145,.014,uBlink);
      float a=aa(el(le,vec2(.118,ry)));
      vec3 ec=mix(ink,vec3(.55,.24,.38),smoothstep(.02,-.14,le.y));
      vec2 w=vec2(vR.x-sx*(.43+uLook.x*sx),vR.y-1.13-uLook.y);
      float hi=max(aa(length(w-vec2(-.035,.055))-.042),aa(length(w-vec2(.04,-.05))-.02));
      ec=mix(ec,vec3(1.),hi*(1.-uBlink));
      lit=mix(lit,ec,a);shine=1.-a;
    }else if(uEye<1.5){lit=mix(lit,ink,aa(arc(e+vec2(0,.03),.095,1.,.021)));}
    else{float s=min(seg(e,vec2(.1,.085),vec2(-.07,0.),.021),seg(e,vec2(.1,-.085),vec2(-.07,0.),.021));lit=mix(lit,ink,aa(s));}
    vec2 q=vec2(m.x,vR.y-.975);
    float w=arc(q-vec2(.058,0.),.058,-1.,.0155);
    float o=el(vec2(vR.x,vR.y-.93),vec2(.075+.02*uMouth,.095*uMouth+.001));
    if(uMouth>.25){lit=mix(lit,mix(vec3(.62,.16,.28),vec3(1.,.5,.58),smoothstep(-.02,-.07,vR.y-.93)),aa(o));}
    else lit=mix(lit,ink,aa(w));
  }
  // Glanz
  vec3 h=normalize(L+v);float s1=pow(max(dot(n,h),0.),120.),s2=pow(max(dot(n,h),0.),12.);
  lit+=(vec3(1.)*s1*.32+vec3(1.,.95,.97)*s2*.035)*shine;
  gl_FragColor=vec4(lit,1.);
}`});
const body=new Mesh(geo,mat);body.frustumCulled=false;pivot.add(body);
geo.computeBoundingSphere();

// ---------- Schatten, Herzchen ----------
const tex=(s,f)=>{const c=document.createElement('canvas');c.width=c.height=s;f(c.getContext('2d'),s);return new CanvasTexture(c)};
const shadow=new Mesh(new PlaneGeometry(4.6,3.9),new MeshBasicMaterial({transparent:true,depthWrite:false,map:tex(256,(g,s)=>{
  const r=g.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);r.addColorStop(0,'rgba(190,80,130,.62)');r.addColorStop(.38,'rgba(190,80,130,.42)');r.addColorStop(.7,'rgba(200,100,150,.12)');r.addColorStop(1,'rgba(200,100,150,0)');g.fillStyle=r;g.fillRect(0,0,s,s)})}));
shadow.rotation.x=-Math.PI/2;shadow.position.y=-.03;shadow.renderOrder=-1;pivot.add(shadow);
const heart=tex(64,(g,s)=>{g.translate(32,34);g.fillStyle='#ff6f9f';g.beginPath();g.moveTo(0,22);g.bezierCurveTo(-34,-2,-20,-28,0,-12);g.bezierCurveTo(20,-28,34,-2,0,22);g.fill();g.fillStyle='rgba(255,255,255,.75)';g.beginPath();g.ellipse(-10,-9,4.5,3,-.7,0,7);g.fill()});
const hearts=Array.from({length:18},()=>{const s=new Sprite(new SpriteMaterial({map:heart,transparent:true,depthTest:false,opacity:0}));s.visible=false;s.v=new Vector3();scene.add(s);return s});
function love(p,n){for(const s of hearts){if(n<=0)break;if(s.visible)continue;n--;s.visible=true;s.t=0;s.k=.1+Math.random()*.1;s.position.copy(p);s.position.z+=.3;s.v.set((Math.random()-.5)*1.3,.9+Math.random()*.8,.2)}}

// ---------- Weicher Körper ----------
const slot=()=>({on:false,t:0,c:new Vector3(),dir:new Vector3(),press:0,pv:0,drag:new Vector3(),dv:new Vector3(),goal:new Vector3(),pitch:1,peak:0});
const slots=Array.from({length:N},slot),touches=new Map();
const G={sq:0,sv:0,lean:new Vector3(),lv:new Vector3(),tw:0,tv:0,yaw:-.12,yv:0,mood:0,moodT:0,blink:0,nextBlink:2,time:0,joy:0,speed:0,mouth:0};
const ray=new Raycaster(),ndc=new Vector2(),tmp=new Vector3(),tmp2=new Vector3(),plane=new Plane(),toLocal=v=>v.applyAxisAngle(UP,-pivot.rotation.y),UP=new Vector3(0,1,0);
const aim=e=>{ndc.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(ndc,cam)};

function down(e){
  wake();aim(e);const hit=ray.intersectObject(body,false)[0];
  $('#hint').classList.add('off');
  if(!hit){touches.set(e.pointerId,{spin:true,x:e.clientX});return}
  // freien (oder schwächsten) Abdruck nehmen
  const s=slots.filter(s=>!s.on).sort((a,b)=>a.press+a.drag.length()-b.press-b.drag.length())[0];if(!s)return;
  s.on=true;s.t=0;s.press=s.pv=s.peak=0;s.drag.set(0,0,0);s.dv.set(0,0,0);s.goal.set(0,0,0);
  s.c.copy(hit.point);body.worldToLocal(s.c);
  s.dir.copy(ray.ray.direction);toLocal(s.dir);
  s.dir.addScaledVector(hit.face.normal,-.9).normalize();
  s.pitch=1+parts.getX(hit.face.a)*.6;
  const nrm=cam.getWorldDirection(new Vector3()).negate();
  touches.set(e.pointerId,{s,start:hit.point.clone(),plane:new Plane().setFromNormalAndCoplanarPoint(nrm,hit.point),last:new Vector3()});
  G.sv+=.55;snd?.press(s.pitch);if(Math.random()<.3)snd?.squeak();
}
function move(e){
  aim(e);
  if(e.pointerType==='mouse'||touches.size)look.set(clamp(ndc.x*.05,-.03,.03),clamp((ndc.y)*.04,-.025,.025));
  const t=touches.get(e.pointerId);if(!t)return;
  if(t.spin){const dx=(e.clientX-t.x)/Math.min(innerWidth,700)*4.2;t.x=e.clientX;G.yaw+=dx;G.yv=dx*60*.6;G.tv+=dx*2.2;return}
  if(!ray.ray.intersectPlane(t.plane,tmp))return;
  tmp.sub(t.start);const l=tmp.length(),M=1.35;if(l>1e-5)tmp.multiplyScalar(M*Math.tanh(l/M)/l); // elastischer Widerstand
  G.speed=Math.min(1,G.speed+tmp2.copy(tmp).sub(t.last).length()*2.2);t.last.copy(tmp);
  t.s.goal.copy(toLocal(tmp));
}
function up(e){
  const t=touches.get(e.pointerId);if(!t)return;touches.delete(e.pointerId);if(t.spin)return;
  const s=t.s,d=s.drag.length();s.on=false;
  G.lv.addScaledVector(s.drag,-3.2);G.sv-=.5+s.press*1.2;G.joy+=.35+s.t*.25+d*.6;
  if(d>.45)snd?.snap(clamp(d,.4,1),s.pitch);else snd?.release(clamp(s.press/.45,.15,1),s.pitch);
  if(G.joy>1.6){G.joy=0;G.mood=1;G.moodT=1.5;love(tmp.set(0,1.75,.2),4+Math.random()*3|0);snd?.squeak()}
}
const look=new Vector2();
canvas.addEventListener('pointerdown',e=>{try{canvas.setPointerCapture(e.pointerId)}catch{}down(e)});
canvas.addEventListener('pointermove',move);
for(const n of['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(n,up);
for(const n of['gesturestart','contextmenu','dblclick','selectstart'])document.addEventListener(n,e=>e.preventDefault());
document.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
// iOS: Ton erst nach Berührung, auch bei stumm geschaltetem Gerät
let ac,snd,muted=false;try{muted=localStorage.squishyMute==='1'}catch{}
function wake(){
  if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
    try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
    ac=new A({latencyHint:'interactive'});snd=new Sound(ac);setMute()}
  if(ac.state!=='running'&&!document.hidden)ac.resume().catch(()=>{});
}
function setMute(){$('#snd').classList.toggle('mute',muted);$('#snd').setAttribute('aria-label',muted?'Ton einschalten':'Ton ausschalten');if(snd)snd.out.gain.value=muted?0:.9}
for(const n of['touchend','pointerup','click'])document.addEventListener(n,wake);
document.addEventListener('visibilitychange',()=>{if(!ac)return;document.hidden?ac.suspend():ac.resume().catch(()=>{})});
$('#snd').addEventListener('click',()=>{muted=!muted;try{localStorage.squishyMute=muted?'1':'0'}catch{}setMute()});setMute();

function step(dt){
  G.time+=dt;let held=0,maxP=0,stretch=0;
  for(const s of slots){
    if(s.on){
      s.t+=dt;held++;const dl=s.goal.length();
      const want=(.17+.3*(1-Math.exp(-s.t/.3)))*(1-.75*Math.min(1,dl/.7))/s.pitch;
      s.pv+=((want-s.press)*420-s.pv*30)*dt;s.press+=s.pv*dt;
      s.dv.addScaledVector(tmp.copy(s.goal).sub(s.drag),380*dt).multiplyScalar(Math.exp(-26*dt));
    }else{
      // Druckstelle geht langsam auf, Zug federt wabbelig zurück
      s.pv=0;s.press*=Math.exp(-dt/(.2+s.press*1.1));
      s.dv.addScaledVector(s.drag,-420*dt).multiplyScalar(Math.exp(-6.5*dt));
    }
    s.drag.addScaledVector(s.dv,dt);maxP+=s.press;stretch=Math.max(stretch,s.drag.length());
  }
  const sqT=held?Math.min(.17,maxP*.16):0;
  G.sv+=((sqT-G.sq)*190-G.sv*7)*dt;G.sq=clamp(G.sq+G.sv*dt,-.2,.32);
  tmp.set(0,0,0);for(const s of slots)if(s.on)tmp.addScaledVector(s.drag,.16);tmp.y*=.4;
  G.lv.addScaledVector(tmp.sub(G.lean),150*dt).multiplyScalar(Math.exp(-4.2*dt));G.lean.addScaledVector(G.lv,dt);
  G.tv+=(-G.tw*130-G.tv*5)*dt;G.tw=clamp(G.tw+G.tv*dt,-.7,.7);
  G.yaw+=G.yv*dt;G.yv*=Math.exp(-3*dt);
  G.speed*=Math.exp(-9*dt);G.moodT-=dt;G.joy=Math.max(0,G.joy-dt*.06);
  // Gesicht
  const sum=maxP+stretch*.5;
  const eye=held&&sum>.52?2:(held&&sum>.3)||G.moodT>0?1:0;
  G.nextBlink-=dt;if(G.nextBlink<0){G.nextBlink=Math.random()<.2?.28:2+Math.random()*3}
  const bl=G.nextBlink<.14?Math.sin(G.nextBlink/.14*Math.PI):0;
  const mo=held&&(sum>.6||stretch>.4)?1:G.moodT>0?.8:0;G.mouth+=(mo-G.mouth)*(1-Math.exp(-16*dt));
  U.uEye.value=eye;U.uBlink.value=bl;U.uMouth.value=G.mouth;
  U.uBlush.value+=((held||G.moodT>0?1:0)-U.uBlush.value)*(1-Math.exp(-5*dt));
  if(!touches.size)look.multiplyScalar(Math.exp(-1.2*dt));U.uLook.value.lerp(look,1-Math.exp(-10*dt));
  for(const h of hearts)if(h.visible){h.t+=dt;h.position.addScaledVector(h.v,dt);h.v.multiplyScalar(Math.exp(-1.1*dt));const k=h.k*Math.min(1,h.t*7);h.scale.set(k,k,1);h.material.opacity=clamp((1.5-h.t)*2,0,1);if(h.t>1.5)h.visible=false}
}
function draw(){
  slots.forEach((s,i)=>{U.uC.value[i].copy(s.c);U.uP.value[i].copy(s.dir).multiplyScalar(s.press);U.uD.value[i].copy(s.drag)});
  U.uSq.value=G.sq;U.uLean.value.copy(G.lean);U.uTwist.value=G.tw;U.uBreath.value=Math.sin(G.time*2.1)*.012;U.uTime.value=G.time;
  pivot.rotation.y=G.yaw;const k=1+G.sq*.6;shadow.scale.set(k,k,1);
  renderer.render(scene,cam);
}
function size(){
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(innerWidth,innerHeight,false);
  cam.aspect=innerWidth/innerHeight;const t=Math.tan(cam.fov*Math.PI/360),D=Math.max(3.1/(2*t),3.75/(2*t*cam.aspect));
  cam.position.set(0,1.02+D*.17,D);cam.lookAt(0,.93,0);cam.updateProjectionMatrix();
}
addEventListener('resize',size);size();
let last=0,left=0;
function frame(now){
  requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000||0);last=now;
  left+=dt;while(left>=1/240){step(1/240);left-=1/240}
  if(snd&&ac.state==='running')snd.knead(slots.some(s=>s.on)?G.speed:0,dt);
  draw();
}
requestAnimationFrame(frame);
if(location.hash==='#test')window.T={G,slots,Sound,U};
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
