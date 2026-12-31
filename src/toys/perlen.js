import {Scene,OrthographicCamera,Mesh,PlaneGeometry,ShaderMaterial,InstancedBufferGeometry,InstancedBufferAttribute,DynamicDrawUsage} from 'three';
import {farben,mass,finger,VS,RAUSCH} from '../voll.js';
// Wasserperlen: glatte, weiche Kugeln in einer flachen Schale, von oben gesehen. Schwerkraft zeigt in den Bildschirm.
const FARBEN=farben(['ff6fae 7cc8ff b48bff ff9fd0 8ff0e0','57d9c0 8fe86f 5fc3ff c8f7a0 7fe8e8','ffb347 ff7f7f ffe066 ff9fc0 ffc890','8f7bff c58bff 6fa8ff ff8fe0 a8c0ff']);
const G=7,FR=.062,ZE=.15,H=1/120;
export default function perlen(env){
  const cam=new OrthographicCamera(-1,1,1,-1,0,1),scene=new Scene(),A={x:1,y:1},F=finger(5,A);
  const U={uA:{value:[1,1]},uC:{value:FARBEN[0]},uTime:{value:0}};
  const boden=new Mesh(new PlaneGeometry(2,2),new ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,vertexShader:VS,fragmentShader:`uniform vec3 uC[5];uniform vec2 uA;uniform float uTime;varying vec2 vU;${RAUSCH}
void main(){vec2 p=vU*uA;vec3 c=mix(uC[2],uC[1],smoothstep(.2,.8,ns(p*2.1)));c=mix(c,uC[0],smoothstep(.45,.9,ns(p*1.7+9.)));
  vec2 w=vec2(ns(p*5.+uTime*.2),ns(p*5.+17.-uTime*.17));float k=1.-abs(ns(p*7.+w*1.8)*2.-1.);c=mix(c,vec3(1.),.42)*.90+pow(k,7.)*.28;gl_FragColor=vec4(c,1.);}`}));
  boden.frustumCulled=false;boden.renderOrder=-1;scene.add(boden);
  const mat=new ShaderMaterial({uniforms:U,transparent:true,depthTest:false,depthWrite:false,vertexShader:`
attribute vec4 aP;attribute vec4 aQ;uniform vec2 uA;varying vec2 vQ,vO;varying float vZ,vK,vG,vA,vR;
void main(){vQ=position.xy*1.3;vO=aQ.xy;vZ=aP.z;vK=mod(aQ.w,8.);vG=step(8.,aQ.w);vR=aP.w;float s=max(0.,1.+(aP.z-.06)*.45);vA=smoothstep(-.45,-.02,aP.z)*smoothstep(1.7,.9,aP.z);if(aP.z<0.)s=max(0.,1.+aP.z*1.6);
  vec2 q=vQ*vec2(1.+aQ.z,1.-aQ.z);gl_Position=vec4((aP.xy+q*aP.w*s)/uA*2.-1.,0.,1.);}`,
  fragmentShader:`uniform vec3 uC[5];varying vec2 vQ,vO;varying float vZ,vK,vG,vA,vR;
void main(){float d=length(vQ),w=fwidth(d);
  // weicher Schatten auf die Perlen darunter
  float ds=length(vQ-vec2(.10,-.13)),sh=smoothstep(1.17,.72,ds)*.34;
  float a=smoothstep(1.,1.-w*1.6,d);if(max(a,sh)<.004)discard;
  int k=int(vK+.5);vec3 t=k==0?uC[0]:k==1?uC[1]:k==2?uC[2]:k==3?uC[3]:uC[4];
  float z=sqrt(max(0.,1.-min(1.,d*d)));vec3 n=vec3(vQ,z),L=normalize(vec3(-.44,.60,.72));
  float tief=mix(.50,1.,smoothstep(.02,.17,vZ));
  // Licht tritt oben links ein und sammelt sich unten rechts (Linse)
  float li=smoothstep(1.05,.0,length(vQ-vec2(.36,-.46))*1.05),rand=pow(1.-z,2.4);
  vec3 c=mix(t,t*t,.35)*mix(.82,1.04,smoothstep(-.6,.8,dot(n,L)));
  c=mix(c,t*t*.82,rand*.75);c+=(t*.60+.38)*li*li*.95;
  c+=vec3(1.)*pow(rand,1.6)*smoothstep(-.2,.9,dot(normalize(vQ+1e-4),vec2(.6,-.8)))*.45;
  vec2 g=mat2(.80,.60,-.60,.80)*(vQ-vec2(-.38,.47));float sp=smoothstep(1.15,.55,length(g/vec2(.25,.15)));
  c=mix(c,vec3(1.),sp*.93);c+=smoothstep(.075,.03,length(vQ-vec2(-.62,.14)))*.7;
  if(vG>.5){vec2 f=(vQ-vO)*1.02;f.x=abs(f.x);float e=smoothstep(.10,.075,length((f-vec2(.30,-.02))*vec2(1.,.82)));float m=smoothstep(.035,.012,abs(length(f-vec2(.075,-.13))-.075))*step(f.y,-.13);
    float b=smoothstep(.16,.04,length((f-vec2(.50,-.17))*vec2(1.,1.5)));c=mix(c,vec3(1.,.45,.62),b*.55);c=mix(c,vec3(.30,.14,.30),max(e,m)*.92);c=mix(c,vec3(1.),smoothstep(.040,.022,length((vQ-vO)*1.02-vec2(sign(vQ.x-vO.x)*.30-.03,.015)))*.95);}
  c=mix(t*t*.62,c,tief);float al=a*mix(.50,.95,clamp(max(max(rand*1.5,sp),li*li*.55),0.,1.));if(vG>.5)al=max(al,a*.80);
  float o=al+sh*(1.-al);gl_FragColor=vec4(mix(vec3(.28,.12,.34),c,al/max(o,.001)),o*vA);}`});
  let n=0,X,V,P0,R,K,S,SV,O,OV,ord,geo,mesh,aP,aQ,head,next,nx,ny,ab=0,halb=0,benutzt=false,t=0,auf=0;
  const rand=(a,b)=>a+Math.random()*(b-a);
  function regen(i,h0){R[i]=i%31===0?.074:rand(.034,.052);K[i]=(Math.random()*5|0)+(i%31===0?8:0);X[i*3]=rand(R[i],A.x-R[i]);X[i*3+1]=rand(R[i],A.y-R[i]);X[i*3+2]=h0;P0.set(X.subarray(i*3,i*3+3),i*3)}
  function bauen(){
    if(mesh){scene.remove(mesh);geo.dispose()}
    n=Math.min(900,Math.round(A.x*A.y*300));X=new Float32Array(n*3);P0=new Float32Array(n*3);R=new Float32Array(n);K=new Float32Array(n);S=new Float32Array(n);SV=new Float32Array(n);O=new Float32Array(n*2);OV=new Float32Array(n*3);ord=Array.from({length:n},(_,i)=>i);
    nx=Math.ceil(A.x/ZE)+1;ny=Math.ceil(A.y/ZE)+1;head=new Int32Array(nx*ny);next=new Int32Array(n);
    for(let i=0;i<n;i++)regen(i,rand(.05,.5));
    const q=new PlaneGeometry(2,2);geo=new InstancedBufferGeometry();geo.index=q.index;geo.setAttribute('position',q.attributes.position);geo.instanceCount=n;
    aP=new InstancedBufferAttribute(new Float32Array(n*4),4);aQ=new InstancedBufferAttribute(new Float32Array(n*4),4);for(const a of[aP,aQ])a.setUsage(DynamicDrawUsage);geo.setAttribute('aP',aP);geo.setAttribute('aQ',aQ);
    mesh=new Mesh(geo,mat);mesh.frustumCulled=false;scene.add(mesh);
    for(let i=0;i<240;i++)physik(); // schon liegen lassen
    auf=0;
  }
  function physik(){
    const dh=H,zf=ab>0?-9:0,damp=Math.exp(-1.1*dh);
    for(const f of F.T){const an=f.id!==null;f.an+=((an?1:0)-f.an)*(1-Math.exp(-(an?16:12)*dh));if(f.an<.01&&!an)f.an=0;const k=1-Math.exp(-45*dh);f.px+=(f.x-f.px)*k;f.py+=(f.y-f.py)*k;f.z=.42-.40*f.an}
    head.fill(-1);
    for(let i=0;i<n;i++){const a=i*3;
      for(let c=0;c<3;c++){let v=(X[a+c]-P0[a+c])*damp;const m=c<2?.022:.035;v=v>m?m:v<-m?-m:v;P0[a+c]=X[a+c];X[a+c]+=v}
      X[a+2]-=G*dh*dh;
      const cx=Math.max(0,Math.min(nx-1,X[a]/ZE|0)),cy=Math.max(0,Math.min(ny-1,X[a+1]/ZE|0)),z=cy*nx+cx;next[i]=head[z];head[z]=i}
    for(let it=0;it<2;it++){
      for(let cy=0;cy<ny;cy++)for(let cx=0;cx<nx;cx++)for(let i=head[cy*nx+cx];i>=0;i=next[i])for(let o=0;o<5;o++){
        const kx=cx+(o===0?0:o===1?1:o-3),ky=cy+(o<2?0:1);if(kx<0||kx>=nx||ky>=ny)continue;
        for(let j=o?head[ky*nx+kx]:next[i];j>=0;j=next[j]){
          const a=i*3,b=j*3,x=X[b]-X[a],y=X[b+1]-X[a+1],z=X[b+2]-X[a+2],r=R[i]+R[j],d2=x*x+y*y+z*z;if(d2>=r*r||d2<1e-10)continue;
          const d=Math.sqrt(d2),e=(r-d)/d*.42,mi=R[j]**3/(R[i]**3+R[j]**3)*2*e,mj=2*e-mi;
          X[a]-=x*mi*.5;X[a+1]-=y*mi*.5;X[a+2]-=z*mi*.5;X[b]+=x*mj*.5;X[b+1]+=y*mj*.5;X[b+2]+=z*mj*.5}}
      for(let i=0;i<n;i++){const a=i*3,r=R[i];
        for(const f of F.T)if(f.an>.05){const x=X[a]-f.px,y=X[a+1]-f.py,z=Math.min(0,X[a+2]-f.z-FR),d2=x*x+y*y+z*z,q=r+FR;if(d2<q*q){const d=Math.sqrt(d2)||1e-4,e=(q-d)/d*.5;X[a]+=x*e;X[a+1]+=y*e;X[a+2]+=z*e+(q-d)*.10;SV[i]+=(q-d)*9}}
        if(X[a]<r)X[a]=r;else if(X[a]>A.x-r)X[a]=A.x-r;if(X[a+1]<r)X[a+1]=r;else if(X[a+1]>A.y-r)X[a+1]=A.y-r;
        if(X[a+2]<zf+r){const v=P0[a+2]-X[a+2];if(it===0&&v>.007)auf++;X[a+2]=zf+r;P0[a]+=(X[a]-P0[a])*.03;P0[a+1]+=(X[a+1]-P0[a+1])*.03}}}
    for(let i=0;i<n;i++){const a=i*3,k=K[i]>=8;SV[i]+=(-S[i]*900-SV[i]*11)*dh;S[i]=Math.max(-.16,Math.min(.16,S[i]+SV[i]*dh));
      if(k){const b=i*2;for(let c=0;c<2;c++){O[b+c]+=((X[a+c]-P0[a+c])*22-O[b+c]*.05)*.5;O[b+c]=Math.max(-.22,Math.min(.22,O[b+c]))}}}
    if(ab>0){ab-=dh;if(ab<=0)for(let i=0;i<n;i++)regen(i,rand(.4,2.6))}
  }
  function frame(dt){
    if(dt<=0)return;t+=dt;U.uTime.value=t;let v=0;for(const f of F.T)if(f.id!==null)v=Math.max(v,Math.min(1,Math.hypot(f.x-f.px,f.y-f.py)*14));
    ord.sort((a,b)=>X[a*3+2]+R[a]-X[b*3+2]-R[b]);
    for(let k=0;k<n;k++){const i=ord[k],a=i*3;aP.setXYZW(k,X[a],X[a+1],X[a+2],R[i]);aQ.setXYZW(k,O[i*2],O[i*2+1],S[i],K[i])}aP.needsUpdate=aQ.needsUpdate=true;
    if(v>.03||auf)env.snd?.perle(v,auf,dt);env.snd?.knead(v*.35,dt);auf=0;
  }
  return{voll:true,hint:'Wühl in den Wasserperlen!',variants:FARBEN.length,setVariant(i){U.uC.value=FARBEN[i]},hop(){for(let i=0;i<n;i++)P0[i*3+2]-=Math.random()*.014},
    get act(){return benutzt&&ab<=0?'Neue Perlen':null},aktion(){ab=.5;benutzt=false;env.snd?.whoosh()},
    down(e){if(F.down(e)){benutzt=true;env.snd?.perle(.8,2,.02)}},move:F.move,up:F.up,step(){if(halb^=1)physik()},frame,draw(){env.renderer.render(scene,cam)},
    info(){let nan=0,h=0,tief=0;for(let i=0;i<n;i++){if(!(X[i*3]+X[i*3+2]<99))nan++;h=Math.max(h,X[i*3+2])}for(let i=0;i<n;i++)for(let j=0;j<i;j++)tief=Math.max(tief,1-Math.hypot(X[i*3]-X[j*3],X[i*3+1]-X[j*3+1],X[i*3+2]-X[j*3+2])/(R[i]+R[j]));let vm=0;for(let i=0;i<n*3;i++)vm=Math.max(vm,Math.abs(X[i]-P0[i]));return{n,nan,h:+h.toFixed(2),tief:+tief.toFixed(2),vm:+(vm/H).toFixed(3)}},
    size(){const[x,y]=mass();if(x!==A.x||y!==A.y||!mesh){A.x=x;A.y=y;U.uA.value=[x,y];bauen()}}};
}
