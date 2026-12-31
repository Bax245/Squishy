import {Scene,PerspectiveCamera,Group,Mesh,Shape,LatheGeometry,ExtrudeGeometry,ShaderMaterial,InstancedMesh,InstancedBufferAttribute,BufferGeometry,BufferAttribute,Matrix4,Vector2,Vector3,Raycaster,Plane,DoubleSide,PlaneGeometry,MeshBasicMaterial} from 'three';
import {clamp,tex,makeHearts} from '../common.js';
const R=.18,PITCH=.46,H=.25,MAX=60,TAU=Math.PI*2;
const hex=s=>s.split(' ').map(h=>new Vector3(...[0,2,4].map(i=>parseInt(h.substr(i,2),16)/255)));
const FARBEN=['ff9fb8 ffbf94 ffe08a a9e6b0 9fd4ff c9b1ff','ffb3d1 ff9cc4 f58fc8 dc93e0 bf9bf0 a5a9fa','a5f0dc 93e3e4 8fd0f2 9dbcf8 b3aef8 cdaef5','ffd9a0 ffc08f ffa58c ff8f9a fb8bb4 e693cf'].map(hex);
const polar=f=>Array.from({length:180},(_,i)=>{const a=i/180*TAU,r=f(a);return new Vector2(Math.cos(a)*r,Math.sin(a)*r)});
const ear=(a,c)=>{const d=Math.abs(Math.atan2(Math.sin(a-c),Math.cos(a-c)));return .62*Math.max(0,1-Math.pow(d/.36,1.25))};
// gleichmäßig verteilen und Spitzen abrunden
const rund=(p,n)=>{const L=[0];for(let i=0;i<p.length;i++)L.push(L[i]+p[i].distanceTo(p[(i+1)%p.length]));let j=0;
  let q=Array.from({length:180},(_,i)=>{const d=i/180*L[p.length];while(L[j+1]<=d)j++;return p[j].clone().lerp(p[(j+1)%p.length],(d-L[j])/(L[j+1]-L[j]))});
  while(n--)q=q.map((v,i)=>v.clone().multiplyScalar(2).add(q[(i+179)%180]).add(q[(i+1)%180]).multiplyScalar(.25));return q};
const FORMEN=[
  polar(a=>1/Math.hypot(Math.cos(a)/1.62,Math.sin(a)/1.36)+ear(a,.88)+ear(a,Math.PI-.88)), // Katze
  rund(Array.from({length:180},(_,i)=>{const t=i/180*TAU;return new Vector2(.112*16*Math.sin(t)**3,.112*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))+.25)}).reverse(),14), // Herz
  polar(a=>1.5+.17*Math.cos(5*(a-Math.PI/2))), // Blume
];
const LIGHT=`
uniform vec3 uCol[6];
vec3 band(float y){float t=clamp((1.75-y)/3.5,0.,.999)*6.;float i=floor(t),f=smoothstep(.46,.54,fract(t)-.0);
  vec3 a=uCol[int(i)],b=uCol[int(min(i+1.,5.))];return mix(a,b,smoothstep(.94,1.,fract(t)));}
vec3 light(vec3 c,vec3 n,vec3 v,float ao){
  vec3 L=normalize(vec3(-.45,.8,.7)),h=normalize(L+v);float d=dot(n,L)*.5+.5;
  vec3 o=c*mix(vec3(.74,.64,.80),vec3(1.05),smoothstep(.1,.95,d));
  o*=mix(c*c*.8+.1,vec3(1.),ao);
  o+=vec3(1.,.93,.97)*pow(1.-clamp(dot(n,v),0.,1.),2.8)*.2;
  float s=max(dot(n,h),0.);return o+pow(s,90.)*.5+pow(s,14.)*.05;}`;

export default function popit(env){
  const scene=new Scene(),cam=new PerspectiveCamera(26,1,.1,60),board=new Group();scene.add(board);
  const herz=makeHearts(scene,30),col={value:FARBEN[0]};
  const matB=n=>new ShaderMaterial({uniforms:{uCol:col,uH:{value:n}},vertexShader:`varying vec3 vN,vV,vP;void main(){vP=position;vN=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);vV=-m.xyz;gl_Position=projectionMatrix*m;}`,
    fragmentShader:LIGHT+`uniform vec2 uH[${MAX}];varying vec3 vN,vV,vP;void main(){for(int i=0;i<${MAX};i++){vec2 q=vP.xy-uH[i];if(dot(q,q)<${(R+.028)**2})discard;}gl_FragColor=vec4(light(band(vP.y),normalize(vN),normalize(vV),mix(.75,1.,smoothstep(-.02,.09,abs(vP.z)))),1.);}`});
  // Rundes Loch-Rähmchen, verdeckt die Schnittkante
  const matR=new ShaderMaterial({uniforms:{uCol:col},vertexShader:`varying vec3 vN,vV;varying float vY,vA;void main(){vec4 p=instanceMatrix*vec4(position,1.);vY=instanceMatrix[3].y;vA=smoothstep(-.02,.1,abs(position.z));vN=normalMatrix*normal;vec4 m=modelViewMatrix*p;vV=-m.xyz;gl_Position=projectionMatrix*m;}`,
    fragmentShader:LIGHT+`varying vec3 vN,vV;varying float vY,vA;void main(){gl_FragColor=vec4(light(band(vY),normalize(vN),normalize(vV),mix(.6,1.,vA)),1.);}`});
  const ring=new LatheGeometry(Array.from({length:21},(_,i)=>{const a=i/20*TAU;return new Vector2(R+.03+Math.cos(a)*.03,Math.sin(a)*.122)}),40);ring.rotateX(Math.PI/2);
  // Blase: stülpt sich von der Mitte her um. aS = (Startrichtung, Fortschritt, Drücken)
  const matD=new ShaderMaterial({side:DoubleSide,uniforms:{uCol:col,uSide:{value:1}},vertexShader:`
attribute vec3 aS;varying vec3 vN,vV;varying float vZ,vY;
float prof(float r){float dome=sqrt(max(0.,1.-r*r*.985))-.12*(1.-r);float p=aS.y;
  float f=mix(1.,-1.,smoothstep(-.28,.28,p*1.56-.28-r));return ${H}*dome*f*aS.x*(1.+(p>1.?(p-1.)*1.1:0.));}
void main(){float r=length(position.xy);vec2 u=r>1e-4?position.xy/r:vec2(0.);float e=.02,r0=max(r-e,0.),r1=min(r+e,1.);
  float z=prof(r),s=(prof(r1)-prof(r0))/((r1-r0)*${R+.012});if(r<1e-4)s=0.;
  vec3 c=vec3(instanceMatrix[3].xy,0.);vec3 q=c+vec3(position.xy*${R+.012},z);
  vZ=z;vY=c.y;vN=normalMatrix*vec3(-u*s,1.);vec4 m=modelViewMatrix*vec4(q,1.);vV=-m.xyz;gl_Position=projectionMatrix*m;}`,
    fragmentShader:LIGHT+`uniform float uSide;varying vec3 vN,vV;varying float vZ,vY;void main(){vec3 n=normalize(vN);vec3 v=normalize(vV);if(dot(n,v)<0.)n=-n;
  float o=smoothstep(-${H},.08,vZ*uSide);gl_FragColor=vec4(light(band(vY)*mix(.97,1.03,o),n,v,mix(.35,1.,o)),1.);}`});
  const disc=(()=>{const p=[0,0,0],ix=[],A=36,B=14;for(let j=1;j<=B;j++)for(let i=0;i<A;i++){const a=i/A*TAU,r=j/B;p.push(Math.cos(a)*r,Math.sin(a)*r,0)}
    for(let i=0;i<A;i++)ix.push(0,1+i,1+(i+1)%A);for(let j=1;j<B;j++)for(let i=0;i<A;i++){const a=1+(j-1)*A+i,b=1+(j-1)*A+(i+1)%A,c=a+A,d=b+A;ix.push(a,c,b,b,c,d)}
    const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));g.setIndex(ix);return g})();
  const forms=FORMEN.map(pts=>{
    const inside=(x,y)=>{let c=false,m=9;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if(a.y>y!==b.y>y&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)c=!c;m=Math.min(m,Math.hypot(x-a.x,y-a.y))}return c&&m>R+.095};
    const shape=new Shape(pts),list=[];
    for(let r=-5;r<=5;r++){const y=r*PITCH*.88,o=r&1?PITCH/2:0;for(let i=-5;i<=5;i++){const x=i*PITCH+o;if(inside(x,y))list.push({x,y,dir:1,from:1,p:1,v:0})}}
    // Start: alle zeigen nach vorn
    for(const b of list)b.from=-1;
    if(list.length>MAX)throw Error('zu viele Blasen');
    const holes=Array.from({length:MAX},(_,i)=>list[i]?new Vector2(list[i].x,list[i].y):new Vector2(99,99));
    const g=new ExtrudeGeometry(shape,{depth:.06,bevelEnabled:true,bevelSize:.06,bevelOffset:-.06,bevelThickness:.075,bevelSegments:6,curveSegments:26});g.translate(0,0,-.03);
    const grp=new Group(),dg=disc.clone(),at=new InstancedBufferAttribute(new Float32Array(list.length*3),3);dg.setAttribute('aS',at);
    const inst=new InstancedMesh(dg,matD,list.length),m=new Matrix4();inst.frustumCulled=false;list.forEach((b,i)=>inst.setMatrixAt(i,m.makeTranslation(b.x,b.y,0)));
    const rings=new InstancedMesh(ring,matR,list.length);rings.instanceMatrix=inst.instanceMatrix;rings.frustumCulled=false;grp.add(new Mesh(g,matB(holes)),rings,inst);grp.visible=false;board.add(grp);return{list,at,grp};
  });
  const shadow=new Mesh(new PlaneGeometry(5,4.8),new MeshBasicMaterial({transparent:true,depthWrite:false,map:tex(256,(g,s)=>{const r=g.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);r.addColorStop(0,'rgba(150,90,170,.5)');r.addColorStop(.55,'rgba(150,90,170,.32)');r.addColorStop(1,'rgba(170,110,190,0)');g.fillStyle=r;g.fillRect(0,0,s,s)})}));
  shadow.position.set(.08,-.22,-1);scene.add(shadow);

  const S={form:0,side:1,rot:0,flip:0,done:0,scale:1,sv:0,swap:0,tx:0,ty:0,vx:0,vy:0,z:0,vz:0,combo:0,comboT:0,wait:0};
  forms[0].grp.visible=true;
  const ray=new Raycaster(),ndc=new Vector2(),plane=new Plane(new Vector3(0,0,1),-.12),pt=new Vector3(),touches=new Map(),SCALE=[1,1.125,1.25,1.5,1.667,2,2.25,2.5];
  const at=e=>{ndc.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(ndc,cam);return ray.ray.intersectPlane(plane,pt)?{x:pt.x,y:pt.y}:{x:9,y:9}};
  const busy=()=>S.flip>0||S.swap>0||S.wait>0;
  function flip(){if(busy())return;S.flip=1;touches.forEach(t=>t.spin=true);env.snd?.whoosh()}
  function poke(x,y){
    if(busy())return false;
    for(const b of forms[S.form].list){
      if(b.dir*S.side<0||Math.hypot(x-b.x*S.side,y-b.y)>PITCH*.48)continue;
      b.from=b.dir;b.dir=-b.dir;b.p=.12;b.v=15;
      S.combo=S.comboT>0?S.combo+1:0;S.comboT=.7;
      env.snd?.pop(SCALE[(S.combo>>1)%SCALE.length]);
      S.vz-=.9;S.vx-=y*.9;S.vy+=x*.9;
      if(!forms[S.form].list.some(b=>b.dir*S.side>0)){S.wait=.75;S.done++;env.snd?.chime();herz.burst(new Vector3(0,.1,.4),16,2.2)}
      return true;
    }
    return false;
  }
  function down(e){const p=at(e);const near=Math.hypot(p.x,p.y)<1.95;poke(p.x,p.y);touches.set(e.pointerId,{...p,spin:!near,sx:e.clientX});if(near&&!busy()){S.vx-=p.y*.35;S.vy+=p.x*.35}}
  function move(e){const t=touches.get(e.pointerId);if(!t)return;
    if(t.spin){if(!t.used&&Math.abs(e.clientX-t.sx)>70){t.used=true;flip()}return}
    const p=at(e),d=Math.hypot(p.x-t.x,p.y-t.y),n=Math.min(40,Math.ceil(d/.1));for(let i=1;i<=n;i++)poke(t.x+(p.x-t.x)*i/n,t.y+(p.y-t.y)*i/n);t.x=p.x;t.y=p.y}
  function up(e){touches.delete(e.pointerId)}
  function step(dt){
    for(const b of forms[S.form].list){b.v+=((1-b.p)*900-b.v*24)*dt;b.p+=b.v*dt}
    S.vx+=(-S.tx*170-S.vx*9)*dt;S.tx=clamp(S.tx+S.vx*dt,-.35,.35);S.vy+=(-S.ty*170-S.vy*9)*dt;S.ty=clamp(S.ty+S.vy*dt,-.35,.35);
    S.vz+=(-S.z*220-S.vz*12)*dt;S.z+=S.vz*dt;S.comboT-=dt;
    if(S.wait>0){S.wait-=dt;if(S.wait<=0){S.wait=0;if(S.done%2)flip();else{S.swap=1;env.snd?.whoosh()}}}
    if(S.flip>0){S.flip=Math.max(0,S.flip-dt/.6);if(!S.flip){S.side=-S.side;S.vy+=1.6}}
    if(S.swap>0){const o=S.swap;S.swap=Math.max(0,S.swap-dt/.22);S.scale=S.swap;if(!S.swap){forms[S.form].grp.visible=false;S.form=(S.form+1)%forms.length;const f=forms[S.form];f.grp.visible=true;f.list.forEach(b=>{b.dir=1;b.from=-1;b.p=1;b.v=0});S.side=1;S.scale=.02;S.sv=6;env.snd?.pop(.8)}}
    else{S.sv+=((1-S.scale)*260-S.sv*15)*dt;S.scale+=S.sv*dt}
    herz.step(dt);
  }
  function draw(){
    const f=forms[S.form],e=1-S.flip,k=S.flip>0?e*e*(3-2*e):0,base=S.side>0?0:Math.PI;
    board.rotation.set(S.tx,base+k*Math.PI+S.ty,0);board.position.z=S.z+Math.sin(k*Math.PI)*.4;board.scale.setScalar(Math.max(.01,S.scale));
    const fl=Math.abs(Math.cos(k*Math.PI));shadow.scale.set(S.scale*(.25+.75*fl)+.01,S.scale+.01,1);
    matD.uniforms.uSide.value=k>.5?-S.side:S.side;
    f.list.forEach((b,i)=>f.at.setXYZ(i,b.from,b.p,0));f.at.needsUpdate=true;env.renderer.render(scene,cam);
  }
  function size(){cam.aspect=innerWidth/innerHeight;const t=Math.tan(cam.fov*Math.PI/360),D=Math.max(4.75/(2*t),3.95/(2*t*cam.aspect));cam.position.set(0,-.18,D);cam.lookAt(0,-.18,0);cam.updateProjectionMatrix()}
  return{S,forms,hint:'Drück die Blasen oder wisch drüber!',variants:FARBEN.length,setVariant(i){col.value=FARBEN[i]},hop(){S.sv+=3},down,move,up,step,draw,size,frame(){}};
}
