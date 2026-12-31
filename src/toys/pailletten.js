import {Scene,OrthographicCamera,Mesh,ShaderMaterial,InstancedBufferGeometry,InstancedBufferAttribute,CircleGeometry,DynamicDrawUsage,DoubleSide,Color,SRGBColorSpace} from 'three';
import {farben,mass,finger} from '../voll.js';
// Wendepailletten: jede hängt an ihrem oberen Rand am Stoff und klappt einzeln um (zwei stabile Lagen).
const SX=.029,SY=.0215,D=.037,A0=.17,PI=Math.PI;
const FARBEN=farben(['ff5fa2 9be8ff a83a78','a679ff ffe27a 5f3fae','3fd0c0 ffb3d9 1f7f86','ff8a5c d9c8ff b04a4a']);
const MOTIVE=[
  g=>{g.beginPath();g.moveTo(50,88);g.bezierCurveTo(-18,44,14,-2,50,28);g.bezierCurveTo(86,-2,118,44,50,88);g.fill()},
  g=>{g.beginPath();g.moveTo(14,8);g.lineTo(42,26);g.lineTo(58,26);g.lineTo(86,8);g.lineTo(90,52);g.bezierCurveTo(94,98,6,98,10,52);g.fill();g.globalCompositeOperation='destination-out';for(const x of[31,69]){g.beginPath();g.ellipse(x,53,5.5,7.5,0,0,7);g.fill()}g.lineWidth=4.5;g.lineCap='round';g.beginPath();g.arc(43.5,68,6.5,0,PI);g.arc(56.5,68,6.5,PI,0,true);g.stroke()},
  g=>{g.beginPath();for(let i=0;i<10;i++){const a=i*PI/5,r=i%2?22:49;g.lineTo(50+Math.sin(a)*r,53-Math.cos(a)*r)}g.closePath();g.lineJoin='round';g.lineWidth=5;g.fill();g.stroke()},
  g=>{for(const[x,y,r]of[[28,60,20],[50,44,26],[74,58,21]]){g.beginPath();g.arc(x,y,r,0,7);g.fill()}g.fillRect(28,58,46,22);g.globalCompositeOperation='destination-out';for(const x of[40,62]){g.beginPath();g.ellipse(x,53,4.5,6.5,0,0,7);g.fill()}g.lineWidth=4;g.lineCap='round';g.beginPath();g.arc(51,62,6,.2,PI-.2);g.stroke()}
].map(f=>{let d;return()=>{if(d)return d;const c=document.createElement('canvas');c.width=c.height=100;const g=c.getContext('2d');f(g);return d=g.getImageData(0,0,100,100).data}});
export default function pailletten(env){
  const cam=new OrthographicCamera(-1,1,1,-1,0,1),scene=new Scene(),A={x:1,y:1},F=finger(5,A);
  const U={uA:{value:[1,1]},uTime:{value:0},uC:{value:FARBEN[0]}};
  const mat=new ShaderMaterial({uniforms:U,side:DoubleSide,vertexShader:`
attribute vec4 aP;attribute float aT;uniform vec2 uA;varying vec3 vN;varying vec2 vQ,vW;varying float vR,vZ;
void main(){vec2 q=position.xy;float c=cos(aT),s=sin(aT),r1=(aP.z-.5)*.22,r2=(aP.w-.5)*.26;
  vec3 p=vec3(q.x*.5,(q.y-.86)*.5,0.)*${D};p.z=p.x*r2;p.xy=mat2(cos(r1),sin(r1),-sin(r1),cos(r1))*p.xy;
  vec3 n=normalize(vec3(q.x*.34-r2,q.y*.34,1.));
  p=vec3(p.x,p.y*c+p.z*s,-p.y*s+p.z*c);n=vec3(n.x,n.y*c+n.z*s,-n.y*s+n.z*c);
  vec2 w=aP.xy+p.xy;vN=n;vQ=q;vR=aP.z;vZ=p.z/${D};vW=w;gl_Position=vec4(w/uA*2.-1.,-(p.z+aP.w*.0012+smoothstep(.9,2.2,aT)*.022)*6.,1.);}`,
  fragmentShader:`uniform vec3 uC[3];uniform float uTime;varying vec3 vN;varying vec2 vQ,vW;varying float vR,vZ;
void main(){vec3 n=normalize(vN);float back=step(n.z,0.);if(n.z<0.)n=-n;
  if(length(vQ-vec2(0.,.80))<.085)discard;
  vec3 base=mix(uC[0],uC[1],back),r=2.*n.z*n-vec3(0.,0.,1.);
  // Spiegelt eine weiche Umgebung: helles Fenster oben, Lichtstreifen, dunkler Boden
  float sky=smoothstep(-.75,.95,r.y+r.x*-.35),str=.5+.5*sin(r.x*5.+r.y*7.+vW.x*2.2-vW.y*1.6+uTime*.35);
  vec3 holo=.5+.5*cos(6.283*(r.x*.55+r.y*.5+vW.x*.35+vW.y*.22+vR*.16+uTime*.025)+vec3(0.,2.1,4.2));
  vec3 c=base*(.50+.52*sky+back*.16)+base*str*str*.22;c=mix(c,c*(.55+holo*.95),.34);
  float s=max(dot(n,normalize(vec3(-.30+.10*sin(uTime*.4),.40,1.))),0.);
  c+=pow(s,90.)*.85+pow(s,14.)*.14;
  c+=pow(max(dot(n,normalize(vec3(.42,-.30,1.))),0.),120.)*.35*holo;
  float tw=pow(.5+.5*sin(uTime*1.7+vR*150.),24.)*step(.86,fract(vR*37.));c+=tw*.55;
  float e=length(vQ);c+=smoothstep(.90,.97,e)*.16;c*=1.-smoothstep(.965,1.,e)*.22;
  c*=mix(.58,1.,smoothstep(.02,.42,vZ*2.2+(1.-vQ.y)*.36));
  gl_FragColor=vec4(c,1.);}`});
  const back=new Color();let geo,mesh,n=0,X,Y,R2,th,om,ziel,wart,att,neu=0,benutzt=false,bild=0,t=0,front=0;
  function motiv(i){ // liegt hier das Bild?
    const s=.80*Math.min(A.x,A.y),u=(X[i]-A.x/2)/s+.5,v=.5-(Y[i]-SY*.5-A.y*.54)/s;if(u<0||v<0||u>=1||v>=1)return 0;
    return MOTIVE[bild%MOTIVE.length]()[((v*100|0)*100+(u*100|0))*4+3]>127?1:0;
  }
  function bauen(){
    if(mesh){scene.remove(mesh);geo.dispose()}
    const nx=Math.ceil(A.x/SX)+2,ny=Math.ceil(A.y/SY)+3;n=nx*ny;[X,Y,R2,th,om,ziel,wart]=Array.from({length:7},()=>new Float32Array(n));
    const P=new Float32Array(n*4);
    for(let j=0,i=0;j<ny;j++)for(let k=0;k<nx;k++,i++){X[i]=(k-.25+(j%2)*.5-.25)*SX;Y[i]=(j-.5)*SY;R2[i]=Math.random();P.set([X[i],Y[i],R2[i],k%2*.6+Math.random()*.4],i*4)}
    for(let i=0;i<n;i++){ziel[i]=motiv(i);th[i]=ziel[i]?PI-A0:A0}
    const c=new CircleGeometry(1,26);geo=new InstancedBufferGeometry();geo.index=c.index;geo.setAttribute('position',c.attributes.position);geo.instanceCount=n;
    geo.setAttribute('aP',new InstancedBufferAttribute(P,4));att=new InstancedBufferAttribute(th,1);att.setUsage(DynamicDrawUsage);geo.setAttribute('aT',att);
    mesh=new Mesh(geo,mat);mesh.frustumCulled=false;scene.add(mesh);
  }
  function frame(dt){
    if(dt<=0)return;t+=dt;U.uTime.value=t;let um=0;const RF=.066;
    if(neu){front-=dt*(A.y+A.x*.35+.2)/1.15;if(front<-.1)neu=0}
    const akt=F.T.filter(f=>f.id!==null);
    for(const f of akt){ // Strichrichtung: hoch = umklappen, runter = zurück; quer behält die Richtung
      const dx=f.x-f.px,dy=f.y-f.py;f.weg=(f.weg||0)*.8+dy;f.lauf=(f.lauf||0)+Math.hypot(dx,dy);
      if(Math.abs(f.weg)>.012&&Math.abs(dy)>Math.abs(dx)*.6)f.seite=f.weg>0?1:0;
      else if(f.seite<0&&f.lauf>.012)f.seite=1-f.start}
    const h=Math.min(dt,.033)/2;
    for(let i=0;i<n;i++){
      const cy=Y[i]-SY*.5;
      for(const f of akt){if(f.seite<0)continue;const vx=f.x-f.px,vy=f.y-f.py,l=vx*vx+vy*vy;if(l<1e-9)continue;
        const s=Math.max(0,Math.min(1,((X[i]-f.px)*vx+(cy-f.py)*vy)/l)),ex=X[i]-f.px-vx*s,ey=cy-f.py-vy*s,d=(ex*ex+ey*ey)/(RF*RF);
        if(d<1&&1-d>R2[i]*.42){wart[i]=.09;ziel[i]=f.seite}}
      if(neu&&Y[i]+X[i]*.35>front&&Y[i]+X[i]*.35<front+.12){const m=motiv(i);if(ziel[i]!==m||wart[i]<=0){ziel[i]=m;wart[i]=.16}}
      const vor=th[i]>PI/2;
      for(let k=0;k<2;k++){
        const an=wart[i]>0,rl=an?ziel[i]:th[i]>PI/2?1:0;soll=rl?PI-A0:A0,zug=an?620:300;
        om[i]+=((soll-th[i])*zug-om[i]*(an?26:13))*h;th[i]+=om[i]*h;
        if(th[i]<.05){th[i]=.05;om[i]*=-.35}else if(th[i]>PI-.05){th[i]=PI-.05;om[i]*=-.35}}
      if(wart[i]>0)wart[i]-=dt;if(th[i]>PI/2!==vor)um++;
    }
    let v=0;for(const f of akt){v=Math.max(v,Math.hypot(f.x-f.px,f.y-f.py)/dt);f.px=f.x;f.py=f.y}
    if(um)env.snd?.paillette(um);r.um+=um;att.needsUpdate=true;
  }
  const r={um:0,voll:true,hint:'Streich hoch und runter!',variants:FARBEN.length,setVariant(i){U.uC.value=FARBEN[i];back.setRGB(...FARBEN[i][2].toArray(),SRGBColorSpace)},
    hop(){for(let i=0;i<n;i++)om[i]+=(th[i]>PI/2?-1:1)*Math.random()*9},
    get act(){return benutzt&&!neu?'Neues Bild':null},aktion(){bild++;neu=1;benutzt=false;front=A.y+A.x*.35+.1;env.snd?.whoosh()},
    down(e){const f=F.down(e);if(!f)return;f.seite=-1;f.weg=f.lauf=0;let b=9;for(let i=0;i<n;i++){const d=Math.hypot(X[i]-f.x,Y[i]-SY*.5-f.y);if(d<b){b=d;f.start=th[i]>PI/2?1:0}if(d<.06)om[i]+=(th[i]>PI/2?-1:1)*(1-d/.06)*12}benutzt=true;env.snd?.paillette(2)},
    move:F.move,up:F.up,step(){},frame,info:()=>({n,oben:th.reduce((a,x)=>a+(x>PI/2),0),nan:th.some(x=>x!==x)}),
    draw(){const g=env.renderer;scene.background=back;g.render(scene,cam)},
    size(){const[x,y]=mass();if(x!==A.x||y!==A.y||!mesh){A.x=x;A.y=y;U.uA.value=[x,y];bauen()}}};
  return r;
}
