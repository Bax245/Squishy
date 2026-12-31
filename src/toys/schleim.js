import {Scene,OrthographicCamera,Mesh,PlaneGeometry,ShaderMaterial,WebGLRenderTarget,HalfFloatType,LinearFilter,ClampToEdgeWrapping,Vector2,Vector3,Vector4,Points,BufferGeometry,BufferAttribute} from 'three';
import {clamp} from '../common.js';
// Schleim: eine Textur speichert Verschiebung (xy), Höhe (z) und Höhen-Geschwindigkeit (w).
// Finger rühren quellfrei (wie eine zähe Flüssigkeit), Muster und Falten wandern mit.
const F=5,B=5,NP=150,hex=h=>new Vector3(...[0,2,4].map(i=>parseInt(h.substr(i,2),16)/255));
const FARBEN=['ff9ecb ffc9e2 c7a6ff 9fdcff','8fe8cf d3fbe6 7fd0f5 c0b4ff','ffc27a ffe9a8 ff9fa8 ffc3dd','b69cff e2cfff 7fb2ff ff9fe0'].map(s=>s.split(' ').map(hex));
const FLOW=`
vec2 flow(vec2 p){vec2 v=vec2(0.);for(int i=0;i<${F};i++){vec2 q=p-uF[i].xy;float a=dot(q,q)/(.15*.15);vec2 u=uF[i].zw;float w=exp(-a);
  v+=w*(u*(1.-2.*a)+2.*q*dot(q,u)/(.15*.15));}return v;}`;
export default function schleim(env){
  const cam=new OrthographicCamera(-1,1,1,-1,0,1),quad=new PlaneGeometry(2,2),simS=new Scene(),scene=new Scene();
  const rt=()=>new WebGLRenderTarget(4,4,{type:HalfFloatType,minFilter:LinearFilter,magFilter:LinearFilter,wrapS:ClampToEdgeWrapping,wrapT:ClampToEdgeWrapping,depthBuffer:false});
  let a=rt(),b=rt(),fresh=true;
  const U={uT:{value:null},uF:{value:Array.from({length:F},()=>new Vector4(9,9,0,0))},uPr:{value:new Array(F).fill(0)},uA:{value:new Vector2(1,1)},uPx:{value:new Vector2()},uDt:{value:.016},uReset:{value:0},uGlatt:{value:0},
    uC:{value:FARBEN[0]},uTime:{value:0},uB:{value:Array.from({length:B},()=>new Vector4(9,9,0,0))}};
  const vs=`varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}`;
  simS.add(new Mesh(quad,new ShaderMaterial({uniforms:U,depthTest:false,vertexShader:vs,fragmentShader:`
uniform sampler2D uT;uniform vec4 uF[${F}];uniform float uPr[${F}],uDt,uReset,uGlatt;uniform vec2 uA,uPx;varying vec2 vU;${FLOW}
void main(){
  if(uReset>.5){gl_FragColor=vec4(0.);return;}
  vec2 p=vU*uA,v=flow(p);vec2 mid=p-v*uDt*.5;v=flow(mid);
  vec2 s=(p-v*uDt)/uA;vec4 c=texture2D(uT,s);
  c.xy-=v*uDt;c.xy*=exp(-uDt*(1./28.+uGlatt));
  vec4 l=texture2D(uT,s+vec2(uPx.x,0.)),r=texture2D(uT,s-vec2(uPx.x,0.)),t=texture2D(uT,s+vec2(0.,uPx.y)),d=texture2D(uT,s-vec2(0.,uPx.y));
  float lap=l.z+r.z+t.z+d.z-4.*c.z;
  float f=0.;for(int i=0;i<${F};i++){vec2 q=p-uF[i].xy;float a=dot(q,q);f+=uPr[i]*(-exp(-a/.0050)+.42*exp(-pow((sqrt(a)-.125)/.045,2.)));
    float sp=length(uF[i].zw);if(sp>.01)f+=uPr[i]*.55*min(sp,1.5)*dot(q,uF[i].zw)/sp*9.*exp(-a/.012);}
  c.w+=(lap*70.+(f*1.15-c.z)*(f==0.?16.:16.+abs(f)*170.))*uDt;c.w*=exp(-7.5*uDt);
  c.z=clamp(c.z+c.w*uDt+lap*.05,-1.4,1.2);
  gl_FragColor=c;
}`})));
  const show=new Mesh(quad,new ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,vertexShader:vs,fragmentShader:`
uniform sampler2D uT;uniform vec2 uA,uPx;uniform vec3 uC[4];uniform float uTime;uniform vec4 uB[${B}];varying vec2 vU;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float folds(vec2 m){vec2 w=vec2(ns(m*2.1+3.),ns(m*2.1+17.));return ns(m*3.2+w*2.2)*.62+ns(m*7.+w*3.)*.15;}
float hgt(vec2 u){vec4 c=texture2D(uT,u);vec2 m=u*uA+c.xy;return c.z*.075+folds(m)*.085;}
void main(){
  vec4 c=texture2D(uT,vU);vec2 p=vU*uA,m=p+c.xy;
  float e=.0045;vec2 g=vec2(hgt(vU+vec2(e/uA.x,0.))-hgt(vU-vec2(e/uA.x,0.)),hgt(vU+vec2(0.,e/uA.y))-hgt(vU-vec2(0.,e/uA.y)))/(2.*e);
  vec2 w=vec2(ns(m*1.6+5.),ns(m*1.6+29.));float k=ns(m*2.3+w*2.6),k2=ns(m*1.7+w*3.1+40.);
  vec3 col=mix(uC[0],uC[1],smoothstep(.3,.62,k));col=mix(col,uC[2],smoothstep(.52,.72,k2));col=mix(col,uC[3],smoothstep(.36,.2,k2)*.85);
  vec3 n=normalize(vec3(-g*1.15,1.));float bub=0.,rim=0.;
  // Luftblasen: gewölbte, durchsichtige Kuppeln
  for(int i=0;i<${B};i++){float r=uB[i].z;if(r<.002)continue;vec2 q=(p-uB[i].xy)/r;float d=length(q);if(d<1.){float s=smoothstep(1.,.94,d);n=normalize(mix(n,normalize(vec3(q*1.15,sqrt(1.-d*d)+.18)),s*.9));bub=max(bub,s);rim=max(rim,s*pow(d,5.));}
    else rim=max(rim,-.0);col*=1.-.22*exp(-pow((d-1.)*5.,2.))*step(1.,d);}
  vec3 L=normalize(vec3(-.42,.62,.75)),v=vec3(0.,0.,1.),h=normalize(L+v);
  float d=dot(n,L);
  vec3 lit=col*mix(vec3(.62,.50,.74),vec3(1.06),smoothstep(-.05,.95,d));
  lit*=mix(vec3(.72,.58,.78),vec3(1.),smoothstep(-1.,.0,c.z));
  lit=mix(lit,lit*1.05+vec3(.09),bub*.6)+vec3(.5,.42,.5)*rim*.55;
  // Glitzer liegt im Schleim und wandert mit
  vec2 gm=m*46.,gi=floor(gm);float gr=h1(gi);if(gr>.80){vec2 o=vec2(h1(gi+7.),h1(gi+13.))*.6+.2;float tw=.45+.55*sin(uTime*2.+gr*400.+g.x*14.+g.y*9.);lit+=smoothstep(.2,.05,length(fract(gm)-o))*tw*vec3(1.,.95,.9)*.6;}
  float s=max(dot(n,h),0.);vec3 h2=normalize(normalize(vec3(.55,.35,.7))+v);
  lit+=pow(s,130.)*.95+pow(s,22.)*.14+pow(max(dot(n,h2),0.),200.)*.35;
  gl_FragColor=vec4(lit,1.);
}`}));show.frustumCulled=false;scene.add(show);
  // Schaumperlen, Herzchen und Sternchen
  const P=Array.from({length:NP},(_,i)=>({hx:Math.random(),hy:Math.random(),x:0,y:0,s:.6+Math.random()*.6,k:i%9===0?1:i%9===4?2:0,c:i%5}));
  const pg=new BufferGeometry(),pp=new BufferAttribute(new Float32Array(NP*3),3),pa=new BufferAttribute(new Float32Array(NP*3),3);
  P.forEach((p,i)=>pa.setXYZ(i,p.k?p.s*1.9+.5:p.s,p.k,p.c));pg.setAttribute('position',pp);pg.setAttribute('aP',pa);
  const pm=new ShaderMaterial({uniforms:{uS:{value:20},uC:U.uC},transparent:true,depthTest:false,depthWrite:false,vertexShader:`attribute vec3 aP;uniform float uS;varying vec3 vP;void main(){vP=aP;gl_Position=vec4(position.xy,0.,1.);gl_PointSize=uS*aP.x;}`,
    fragmentShader:`uniform vec3 uC[4];varying vec3 vP;void main(){vec2 q=(gl_PointCoord*2.-1.)*vec2(1.,-1.)*1.12;float d;
  if(vP.y<.5)d=length(q)-.86;
  else if(vP.y<1.5){vec2 u=vec2(abs(q.x),q.y*1.02+.62);d=(u.y+u.x>1.?length(u-vec2(.36,.94))-.50:min(length(u-vec2(0.,1.15)),length(u-.5*max(u.x+u.y,0.)))*sign(u.x-u.y))*.95;}
  else{float a=atan(q.x,q.y),k=abs(fract(a/1.2566+.5)-.5)*2.;d=length(q)-mix(.9,.5,k);}
  float A=smoothstep(.04,-.05,d);float sh=smoothstep(.24,-.1,d)*.28;
  vec3 c=vP.y>1.5?vec3(1.,.87,.42):vP.y>.5?vec3(1.,.42,.6):vP.z<1.?vec3(1.):vP.z<2.?vec3(1.,.78,.88):vP.z<3.?vec3(.78,.93,1.):vP.z<4.?vec3(1.,.95,.75):vec3(.88,.82,1.);
  float z=sqrt(max(0.,1.-dot(q,q)*.9));vec3 n=normalize(vec3(q,z+.25));float l=dot(n,normalize(vec3(-.42,.62,.75)));
  c*=mix(vec3(.72,.62,.8),vec3(1.04),smoothstep(-.2,.9,l));c+=pow(max(dot(n,normalize(vec3(-.22,.33,.95))),0.),60.)*.55;
  float o=max(A,sh);if(o<.01)discard;gl_FragColor=vec4(mix(vec3(.45,.25,.5),c,A/max(o,.001)),o);}`});
  const pts=new Points(pg,pm);pts.frustumCulled=false;pts.renderOrder=1;scene.add(pts);

  const bubbles=Array.from({length:B},()=>({x:9,y:9,r:0,max:0,wait:.6+Math.random()*4}));
  const T=Array.from({length:F},()=>({id:null,x:9,y:9,px:9,py:9,vx:0,vy:0,pr:0}));let speed=0,ax=1,ay=1,time=0,neu=0,benutzt=false;
  const pos=e=>[e.clientX/innerWidth*ax,(1-e.clientY/innerHeight)*ay];
  function popAt(x,y,rad){for(const q of bubbles)if(q.r>.012&&Math.hypot(x-q.x,y-q.y)<q.r+rad){env.snd?.pop(clamp(.075/q.r,.7,1.9));T.kick={x:q.x,y:q.y};q.r=0;q.wait=1.5+Math.random()*4.5;return true}}
  function down(e){const t=T.find(t=>t.id===null&&t.pr<.05)||T.find(t=>t.id===null);if(!t)return;const[x,y]=pos(e);Object.assign(t,{id:e.pointerId,x,y,px:x,py:y,vx:0,vy:0});benutzt=true;if(!popAt(x,y,.03))env.snd?.squelch()}
  function move(e){const t=T.find(t=>t.id===e.pointerId);if(!t)return;const[x,y]=pos(e);t.x=x;t.y=y;popAt(x,y,.01)}
  function up(e){const t=T.find(t=>t.id===e.pointerId);if(!t)return;t.id=null;env.snd?.suck()}
  function frame(dt){
    if(dt<=0)return;time+=dt;let sp=0;
    // Neuer Schleim: Muster und Perlen gleiten zügig an ihren Anfang zurück
    neu=Math.max(0,neu-dt);const glatt=neu>0?6:0;U.uGlatt.value=glatt;
    T.forEach((t,i)=>{
      const on=t.id!==null,k=1-Math.exp(-22*dt); // Schleim zieht zäh hinterher
      const nx=t.px+(t.x-t.px)*k,ny=t.py+(t.y-t.py)*k;let vx=on?(nx-t.px)/dt:0,vy=on?(ny-t.py)/dt:0;const l=Math.hypot(vx,vy),m=Math.min(1,3/(l||1));vx*=m;vy*=m;
      t.px=nx;t.py=ny;t.vx=vx;t.vy=vy;t.pr+=((on?1:0)-t.pr)*(1-Math.exp(-(on?20:9)*dt));if(t.pr<.004)t.pr=0;
      if(on)sp=Math.max(sp,Math.min(1,l*.75));U.uF.value[i].set(nx,ny,vx,vy);U.uPr.value[i]=t.pr;
    });
    speed+=(sp-speed)*(1-Math.exp(-14*dt));env.snd?.knead(speed*.85,dt);env.snd?.crunch(speed,dt);
    const act=T.filter(t=>Math.hypot(t.vx,t.vy)>.005),fl=(x,y)=>{let u=0,v=0;for(const t of act){const qx=x-t.px,qy=y-t.py,a=(qx*qx+qy*qy)/.0225;if(a>9)continue;const w=Math.exp(-a),d=2*(qx*t.vx+qy*t.vy)/.0225;u+=w*(t.vx*(1-2*a)+qx*d);v+=w*(t.vy*(1-2*a)+qy*d)}return[u,v]};
    P.forEach((p,i)=>{const[u,v]=fl(p.x,p.y),b=1-Math.exp(-dt*(1/30+glatt));p.x+=u*dt+(p.hx*ax-p.x)*b;p.y+=v*dt+(p.hy*ay-p.y)*b;p.x=clamp(p.x,0,ax);p.y=clamp(p.y,0,ay);pp.setXYZ(i,p.x/ax*2-1,p.y/ay*2-1,0)});pp.needsUpdate=true;
    bubbles.forEach((q,i)=>{if(q.wait>0){q.wait-=dt;if(q.wait<=0){q.x=(.12+Math.random()*.76)*ax;q.y=(.2+Math.random()*.62)*ay;q.max=.03+Math.random()*.045;if(bubbles.some(o=>o!==q&&o.wait<=0&&Math.hypot(o.x-q.x,o.y-q.y)<.2)){q.wait=.3;return U.uB.value[i].set(9,9,0,0)}q.r=.001}}
      else{q.r+=(q.max-q.r)*(1-Math.exp(-1.6*dt));const[u,v]=fl(q.x,q.y);q.x+=u*dt;q.y+=v*dt}U.uB.value[i].set(q.x,q.y,q.wait>0?0:q.r*(1+Math.sin(time*3+i)*.025),0)});
    const r=env.renderer,n=Math.max(1,Math.min(4,Math.round(dt/.0084)));U.uDt.value=dt/n;U.uTime.value=time;
    for(let i=0;i<n;i++){U.uReset.value=fresh?1:0;fresh=false;U.uT.value=a.texture;r.setRenderTarget(b);r.render(simS,cam);[a,b]=[b,a]}
    r.setRenderTarget(null);U.uT.value=a.texture;
  }
  function draw(){env.renderer.render(scene,cam)}
  function size(){const m=Math.min(innerWidth,innerHeight);const nx=innerWidth/m,ny=innerHeight/m;P.forEach(p=>{p.x=ax===nx&&ay===ny&&p.x?p.x:p.hx*nx;p.y=ax===nx&&ay===ny&&p.y?p.y:p.hy*ny});
    if(ax!==nx||ay!==ny||a.width<9){const q=300;a.setSize(Math.round(q*nx),Math.round(q*ny));b.setSize(a.width,a.height);U.uPx.value.set(1/a.width,1/a.height);fresh=true}
    ax=nx;ay=ny;U.uA.value.set(ax,ay);pm.uniforms.uS.value=m*.032*env.renderer.getPixelRatio()}
  return{voll:true,bubbles,T,hint:'Rühr im Schleim und lass Blasen platzen!',variants:FARBEN.length,setVariant(i){U.uC.value=FARBEN[i];},hop(){},get act(){return benutzt&&!neu?'Neuer Schleim':null},aktion(){neu=1.4;benutzt=false;for(const t of T)t.id=null;for(const q of bubbles){q.r=0;q.wait=1.4+Math.random()*4}env.snd?.whoosh()},down,move,up,frame,step(){},draw,size};
}
