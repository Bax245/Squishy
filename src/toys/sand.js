import {Scene,PerspectiveCamera,Group,Mesh,BufferGeometry,BufferAttribute,ShaderMaterial,Vector2,Vector3,Raycaster,Plane,Points,PlaneGeometry,MeshBasicMaterial,BoxGeometry} from 'three';
import {clamp,tex} from '../common.js';
// Kinetischer Sand: Block aus Scheiben. Jede Scheibe hat ein Gitter bleibender Verschiebungen (knetbar).
const W=2.1,H=1.12,D=1.15,NY=7,NZ=8,hex=s=>s.split(' ').map(h=>new Vector3(...[0,2,4].map(i=>parseInt(h.substr(i,2),16)/255)));
const FARBEN=['ff9ec0 ffc79e ffe79a a8e6c4 a3cdff','c9a7ff f3a9e0 ffc2d6 b7c4ff 9fe0ef','8fe0cf b9efc8 f4f3b0 8ecff0 a9b6fa','ffb08a ffd29a fff0c2 ff9d9d f7b6d2'].map(hex);
export default env=>{
  const scene=new Scene(),cam=new PerspectiveCamera(28,1,.1,60),tisch=new Group();scene.add(tisch);tisch.rotation.y=-.42;
  const col={value:FARBEN[0]};
  const LICHT=`vec3 li(vec3 c,vec3 n){vec3 L=normalize(vec3(-.4,.85,.55));float d=dot(n,L)*.5+.5;return c*mix(vec3(.74,.62,.80),vec3(1.06),smoothstep(.1,.98,d));}
float h1(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}`;
  const mat=()=>new ShaderMaterial({uniforms:{uCol:col,uCut:{value:new Vector2(9,9)}},vertexShader:`attribute vec3 rest;varying vec3 vR,vN,vW;void main(){vR=rest;vN=normalMatrix*normal;vec4 m=modelMatrix*vec4(position,1.);vW=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}`,
    fragmentShader:`uniform vec3 uCol[5];uniform vec2 uCut;varying vec3 vR,vN,vW;${LICHT}
void main(){float y=vR.y/${H}*5.+.16*sin(vR.x*4.+1.)+.13*sin(vR.z*5.+vR.x*2.);vec3 g=floor(vR*95.);float a=h1(g),b=h1(g+71.);y+=(a-.5)*.16;
  vec3 c=uCol[int(clamp(y,0.,4.99))];
  vec3 n=normalize(normalize(vN)+(vec3(a,b,h1(g+19.))-.5)*.34);
  c=li(c*(.95+.10*b),n);c+=step(.982,a)*vec3(.35);c*=mix(.80,1.,smoothstep(-.02,.16,vW.y));
  if(vR.y>uCut.y){float d=abs(vR.x-uCut.x);c*=mix(.45,1.,smoothstep(.006,.03,d));}
  gl_FragColor=vec4(c,1.);}`});
  const shadow=new Mesh(new PlaneGeometry(4.8,3.4),new MeshBasicMaterial({transparent:true,depthWrite:false,map:tex(256,(g,s)=>{const r=g.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);r.addColorStop(0,'rgba(160,90,150,.6)');r.addColorStop(.5,'rgba(160,90,150,.4)');r.addColorStop(1,'rgba(180,100,160,0)');g.fillStyle=r;g.fillRect(0,0,s,s)})}));
  shadow.rotation.x=-Math.PI/2;shadow.position.y=-.02;shadow.renderOrder=-1;tisch.add(shadow);

  // ---------- Scheiben ----------
  let teile=[];const v=new Vector3(),q=new Vector3(),nxOf=w=>2+Math.max(1,Math.round(w/.2));
  const probe=(t,x,y,z,o)=>{const a=clamp((x-t.x0)/(t.x1-t.x0),0,1)*(t.nx-1),b=clamp(y/H,0,1)*(NY-1),c=clamp(z/D+.5,0,1)*(NZ-1),i=Math.min(a|0,t.nx-2),j=Math.min(b|0,NY-2),k=Math.min(c|0,NZ-2),f=a-i,g=b-j,h=c-k;o[0]=o[1]=o[2]=0;
    for(let m=0;m<8;m++){const w=(m&1?f:1-f)*(m&2?g:1-g)*(m&4?h:1-h),n=((i+(m&1))+t.nx*((j+(m>>1&1))+NY*(k+(m>>2&1))))*3;o[0]+=w*t.L[n];o[1]+=w*t.L[n+1];o[2]+=w*t.L[n+2]}return o};
  const O=[0,0,0];
  function teil(x0,x1,von){
    const w=x1-x0,t={x0,x1,w,nx:nxOf(w),ox:von?von.ox:0,seite:0,ang:0,av:0,px:0,py:0,zx:0,vy:0,liegt:false,dreck:true};t.L=new Float32Array(t.nx*NY*NZ*3);
    if(von)for(let k=0;k<NZ;k++)for(let j=0;j<NY;j++)for(let i=0;i<t.nx;i++){probe(von,x0+w*i/(t.nx-1),H*j/(NY-1),D*(k/(NZ-1)-.5),O);t.L.set(O,(i+t.nx*(j+NY*k))*3)}
    // Oberfläche: verschweißtes Gitter mit kleiner Fase
    const r=.022,ax=(a,b,n)=>[a,a+r,...Array.from({length:n-1},(_,i)=>a+r+(b-a-2*r)*(i+1)/n),b-r,b],X=ax(x0,x1,Math.max(1,Math.round(w/.075))),Y=ax(0,H,14),Z=ax(-D/2,D/2,14),map=new Map(),P=[],I=[];
    const at=(i,j,k)=>{const key=i+j*64+k*4096;let n=map.get(key);if(n===undefined){n=P.length/3;map.set(key,n);let x=X[i],y=Y[j],z=Z[k];const ex=i===0||i===X.length-1,ey=j===0||j===Y.length-1,ez=k===0||k===Z.length-1;if(ex+ey+ez>1){const c=.3*r*(ex+ey+ez-1);if(ex)x+=i?-c:c;if(ey)y+=j?-c:c;if(ez)z+=k?-c:c}P.push(x,y,z)}return n};
    const face=(A,B,f)=>{for(let a=0;a<A-1;a++)for(let b=0;b<B-1;b++){const p=f(a,b),q=f(a+1,b),s=f(a+1,b+1),u=f(a,b+1);I.push(p,q,s,p,s,u)}};const nx=X.length,ny=Y.length,nz=Z.length;
    face(nx,ny,(a,b)=>at(a,b,nz-1));face(ny,nx,(b,a)=>at(a,b,0));face(ny,nz,(a,b)=>at(nx-1,a,b));face(nz,ny,(b,a)=>at(0,a,b));face(nz,nx,(b,a)=>at(a,ny-1,b));face(nx,nz,(a,b)=>at(a,0,b));
    const g=new BufferGeometry();t.R=new Float32Array(P);g.setAttribute('rest',new BufferAttribute(t.R,3));g.setAttribute('position',new BufferAttribute(new Float32Array(P),3));g.setIndex(I);
    t.mesh=new Mesh(g,mat());t.mesh.t=t;tisch.add(t.mesh);return t;
  }
  function form(t){if(!t.dreck)return;t.dreck=false;const g=t.mesh.geometry,p=g.attributes.position,R=t.R;for(let i=0;i<p.count;i++){probe(t,R[i*3],R[i*3+1],R[i*3+2],O);p.setXYZ(i,R[i*3]+O[0],R[i*3+1]+O[1],R[i*3+2]+O[2])}p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere()}
  function lage(t){const c=Math.cos(t.ang),s=Math.sin(t.ang),bx=t.seite>0?t.x1:t.x0;t.mesh.rotation.z=t.ang;if(!t.seite)t.mesh.position.set(t.ox,0,0);else t.mesh.position.set(t.px-c*bx,t.py-s*bx,0);t.mesh.updateMatrixWorld()}
  const weg=t=>{tisch.remove(t.mesh);t.mesh.geometry.dispose();t.mesh.material.dispose()};
  teile=[teil(-W/2,W/2)];const haufen={1:0,'-1':0};let veraendert=false,neu=0,huepf=0,hv=0;

  // ---------- Körnchen ----------
  const NG=420,K=Array.from({length:NG},()=>({p:new Vector3(0,-9,0),v:new Vector3(),on:false})),kp=new BufferAttribute(new Float32Array(NG*3).fill(-9),3),kc=new BufferAttribute(new Float32Array(NG),1);for(let i=0;i<NG;i++)kc.setX(i,i%5+Math.random()*.9);let kn=0;
  const kg=new BufferGeometry();kg.setAttribute('position',kp);kg.setAttribute('aC',kc);const km=new ShaderMaterial({uniforms:{uCol:col,uS:{value:6}},vertexShader:`attribute float aC;uniform float uS;varying float vC;void main(){vC=aC;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=uS*(.6+fract(aC*7.3)*.9)/-m.z;}`,
    fragmentShader:`uniform vec3 uCol[5];varying float vC;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;gl_FragColor=vec4(uCol[int(vC)]*(.82+.28*smoothstep(1.,-1.,q.x+q.y)),1.);}`});
  const kornP=new Points(kg,km);kornP.frustumCulled=false;tisch.add(kornP);
  const korn=(x,y,z,n,sx,sz,kraft=1)=>{while(n-->0){const k=K[kn=(kn+1)%NG];k.on=true;k.p.set(x+(Math.random()-.5)*sx,y,z+(Math.random()-.5)*sz);k.v.set((Math.random()-.5)*1.1,Math.random()*1.1,(Math.random()-.5)*1.1).multiplyScalar(kraft)}};

  // ---------- Schaber ----------
  const messer=new Group(),flach=(c,g)=>new Mesh(g,new ShaderMaterial({uniforms:{c:{value:new Vector3(...c)}},vertexShader:`varying vec3 vN;void main(){vN=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform vec3 c;varying vec3 vN;${LICHT}void main(){gl_FragColor=vec4(li(c,normalize(vN)),1.);}`}));
  const kl=flach([.93,.95,1],new BoxGeometry(.022,1.25,1.5)),gr=flach([1,.50,.68],new BoxGeometry(.13,.24,1.62));kl.position.y=.625;gr.position.y=1.32;messer.add(kl,gr);messer.visible=false;tisch.add(messer);

  // ---------- Eingabe ----------
  const ray=new Raycaster(),ndc=new Vector2(),plane=new Plane(),T=new Map();let tempo=0,mx=0,my=9,mz=0;
  const strahl=e=>{ndc.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(ndc,cam)};
  const treffer=()=>{const h=ray.intersectObjects(teile.map(t=>t.mesh),false)[0];return h&&{t:h.object.t,p:tisch.worldToLocal(h.point.clone())}};
  const vorn=()=>{plane.setFromNormalAndCoplanarPoint(q.set(0,0,1).transformDirection(tisch.matrixWorld),tisch.localToWorld(v.set(0,0,D/2)));const p=ray.ray.intersectPlane(plane,new Vector3());return p?tisch.worldToLocal(p):new Vector3(9,9,0)};
  const standTeile=()=>teile.filter(t=>!t.seite).sort((a,b)=>a.x0-b.x0);
  function druck(t,p,m){ // Sand nachgeben lassen: nach unten und zur Seite, bleibt so
    const c=Math.cos(t.ang),s=Math.sin(t.ang),X=t.mesh.position,r2=.30*.30;let n=0;
    for(let k=0;k<NZ;k++)for(let j=0;j<NY;j++)for(let i=0;i<t.nx;i++){const o=(i+t.nx*(j+NY*k))*3,rx=t.x0+t.w*i/(t.nx-1),ry=H*j/(NY-1),lx=rx+t.L[o],ly=ry+t.L[o+1],z=D*(k/(NZ-1)-.5)+t.L[o+2];
      const wx=c*lx-s*ly+X.x,wy=s*lx+c*ly+X.y,dx=wx-p.x,dy=wy-p.y,dz=z-p.z,g=Math.exp(-(dx*dx+dy*dy*.8+dz*dz)/r2);if(g<.01)continue;
      const frac=t.seite?(t.seite>0?(t.x1-rx):(rx-t.x0))/t.w:ry/H,dick=t.seite?t.w:H,min=t.py+frac*Math.min(dick*.16,.12)+.002;
      let ux=dx*m*g*2.1,uy=-m*g,uz=dz*m*g*2.1-m*g*.18;if(wy+uy<min)uy=Math.min(0,min-wy);
      t.L[o]+=c*ux+s*uy;t.L[o+1]+=-s*ux+c*uy;t.L[o+2]+=uz;n++}
    if(n){t.dreck=true;veraendert=true}
  }
  function down(e){if(neu)return;strahl(e);const h=treffer();
    if(h){T.set(e.pointerId,{art:'druck',ev:e,lp:h.p});druck(h.t,h.p,.07);env.snd?.sandDruck();korn(h.p.x,h.p.y+.02,h.p.z,5,.3,.3,.8);return}
    const p=vorn();if([...T.values()].some(t=>t.art==='messer'))return;T.set(e.pointerId,{art:'messer',p,ly:p.y,x:null});mx=p.x;my=p.y}
  function move(e){const t=T.get(e.pointerId);if(!t||neu)return;t.ev=e;if(t.art!=='messer')return;strahl(e);const p=vorn();
    const alt=t.p;t.p=p;
    if(t.x===null){mx=p.x;my=p.y;
      if(alt.y>=H-.02&&p.y<H){const f=(alt.y-H)/(alt.y-p.y||1),x=alt.x+(p.x-alt.x)*f,s=teile.find(s=>!s.seite&&x>s.x0+s.ox+.09&&x<s.x1+s.ox-.09);if(s){t.x=x;t.s=s;t.tief=H}}}
    if(t.x!==null){const y=Math.max(0,p.y);mx=t.x;my=y;if(y<t.tief){const d=t.tief-y;tempo=Math.min(1,tempo+d*3.5);t.tief=y;t.s.mesh.material.uniforms.uCut.value.set(t.x-t.s.ox,y);korn(t.x,y+.05,D/2+.03,Math.ceil(d*22),.08,.05,.5);
        if(y<=.04){schnitt(t.s,t.x-t.s.ox);t.x=null;t.p.y=-1}}
      else if(p.y>H+.1){t.s.mesh.material.uniforms.uCut.value.set(9,9);t.x=null}}}
  function up(e){const t=T.get(e.pointerId);if(t?.art==='messer'&&t.x!==null)t.s.mesh.material.uniforms.uCut.value.set(9,9);T.delete(e.pointerId)}
  function schnitt(s,x){
    const st=standTeile(),i=st.indexOf(s),li=teil(s.x0,x,s),re=teil(x,s.x1,s);teile.splice(teile.indexOf(s),1,li,re);weg(s);form(li);form(re);veraendert=true;
    const links=i===0,rechts=i===st.length-1,dir=links&&rechts?(li.w<re.w?-1:1):links?-1:1;
    env.snd?.sandSchnitt();
    const raus=dir>0?re:li;
    if((dir>0?rechts:links)&&raus.w<.5){raus.seite=dir;raus.px=(dir>0?raus.x1:raus.x0)+raus.ox;raus.zx=dir*Math.max(.92,Math.min(1.05,Math.abs(raus.px)));raus.av=-dir*.5;raus.ziel=haufen[dir];haufen[dir]+=raus.w+.004}
    else for(const t of teile)if(!t.seite&&(dir>0?t.x0>=x-.001:t.x1<=x+.001))t.zo=(t.zo??t.ox)+dir*.05;
    lage(li);lage(re);
  }
  function step(dt){
    hv+=(-huepf*300-hv*16)*dt;huepf+=hv*dt;tempo*=Math.exp(-9*dt);
    if(neu){neu=Math.max(0,neu-dt/.75);const k=Math.exp(-9*dt);for(const t of teile){for(let i=0;i<t.L.length;i++)t.L[i]*=k;t.dreck=true;t.ang*=k;t.ox*=k;t.zo=0;if(t.seite){t.py*=k;t.px+=((t.seite>0?t.x1:t.x0)-t.px)*(1-k)}}
      if(!neu){teile.forEach(weg);teile=[teil(-W/2,W/2)];haufen[1]=haufen[-1]=0;veraendert=false;hv=-2.6;env.snd?.dumpf(1);korn(0,.05,0,46,W+.2,D+.3,1.2)}}
    else for(const t of teile){
      if(t.zo!==undefined)t.ox+=(t.zo-t.ox)*(1-Math.exp(-12*dt));
      if(t.seite&&!t.liegt){t.av+=-t.seite*(1.2+Math.abs(Math.sin(t.ang))*13)*dt;t.ang+=t.av*dt;const f=Math.min(1,Math.abs(t.ang)/1.5708);t.px+=(t.zx-t.px)*(1-Math.exp(-7*dt));t.py=t.ziel*f*f;
        if(f>=1){t.ang=-t.seite*Math.PI/2;t.py=t.ziel;t.px=t.zx;t.liegt=true;hv-=.7;env.snd?.dumpf(clamp(t.w*2.4,.35,1));korn(t.px+t.seite*.5,t.py+.04,0,16,1.1,D,.9)}}
    }
    for(const k of K)if(k.on){k.v.y-=8*dt;k.p.addScaledVector(k.v,dt);if(k.p.y<.012){k.p.y=.012;k.on=false}}
  }
  function frame(dt){
    for(const t of T.values())if(t.art==='druck'&&!neu){strahl(t.ev);const h=treffer();if(h){const d=h.p.distanceTo(t.lp);t.lp.copy(h.p);druck(h.t,h.p,Math.min(.05,dt*.42+d*.10));tempo=Math.min(1,tempo+dt*1.2+d*2.2);if(Math.random()<dt*14+d*3)korn(h.p.x,h.p.y+.03,h.p.z,2,.35,.35,.7)}}
    env.snd?.sand(tempo,dt);
  }
  function draw(){
    for(const t of teile){form(t);lage(t)}tisch.scale.set(1-huepf*.3,1+huepf,1-huepf*.3);
    const mt=[...T.values()].some(t=>t.art==='messer');messer.visible=mt;if(mt)messer.position.set(mx,Math.max(.005,my),mz);
    K.forEach((k,i)=>kp.setXYZ(i,k.p.x,k.p.y,k.p.z));kp.needsUpdate=true;env.renderer.render(scene,cam);
  }
  function size(){cam.aspect=innerWidth/innerHeight;const t=Math.tan(cam.fov*Math.PI/360),E=Math.max(3.7/(2*t),4.25/(2*t*cam.aspect));cam.position.set(0,.55+E*.36,E*.94);cam.lookAt(0,.42,0);cam.updateProjectionMatrix();cam.updateMatrixWorld();tisch.updateMatrixWorld(true);km.uniforms.uS.value=.035*innerHeight*env.renderer.getPixelRatio()/(2*t)}
  return{get teile(){return teile},hint:'Wisch von oben durch zum Schneiden, drück zum Kneten!',variants:FARBEN.length,setVariant(i){col.value=FARBEN[i]},hop(){hv-=1.6},get act(){return veraendert&&!neu?'Neu formen':null},aktion(){neu=1;T.clear();env.snd?.sandDruck()},down,move,up,step,frame,draw,size};
};
