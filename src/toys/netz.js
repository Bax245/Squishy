import {Vector3,Vector4,IcosahedronGeometry,BufferGeometry,BufferAttribute,ShaderMaterial,Mesh} from 'three';
import weich,{VERFORM,STUDIO} from '../weich.js';
// Glibberball im Netz: beim Quetschen quillt er durch jede Masche einzeln heraus
const RX=.98,RY=.90,CY=.885,zuf=(a,b)=>a+Math.random()*(b-a);
// Glibber, Farbe der Blasen, Netz, Schatten
const FARBEN=[
  [[1,.34,.62],[1,.80,.42],[1,.97,.98],[.82,.42,.66]],
  [[.24,.58,1],[.46,1,.86],[.97,.99,1],[.36,.44,.88]],
  [[.60,.36,1],[1,.62,.88],[1,.97,1],[.50,.36,.84]],
  [[.20,.80,.52],[.96,1,.42],[.99,1,.95],[.24,.60,.62]],
];
// Maschen: 92 Mitten, gleichmäßig auf der Kugel; das Netz verläuft genau dazwischen
const IG=new IcosahedronGeometry(1,2).attributes.position,Z=[],DREI=[];
for(let i=0;i<IG.count;i+=3){const t=[0,1,2].map(k=>{const v=new Vector3().fromBufferAttribute(IG,i+k).normalize();let j=Z.findIndex(z=>z.distanceToSquared(v)<1e-4);if(j<0){j=Z.length;Z.push(v)}return j});DREI.push(t)}
for(const z of Z)z.applyAxisAngle(new Vector3(1,0,0),.69); // so sitzt jedes Auge und der Mund mitten in einer Masche
const NZ=Z.length,auf=(v,r=1)=>[v.x*RX*r,Math.max(.012,CY+v.y*RY*r),v.z*RX*r];
export function form(){
  const n=60,V=[],idx=[],map=new Map();
  for(let s=0;s<6;s++){const id=[];for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){const a=Math.tan((i/n*2-1)*Math.PI/4),b=Math.tan((j/n*2-1)*Math.PI/4),p=[[1,a,b],[-1,b,a],[b,1,a],[a,-1,b],[a,b,1],[b,a,-1]][s],v=new Vector3(...p).normalize(),k=v.toArray().map(x=>Math.round(x*1e4)).join();let q=map.get(k);if(q===undefined){q=V.length;V.push(v);map.set(k,q)}id.push(q)}
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){const a=id[i*(n+1)+j],b=id[(i+1)*(n+1)+j],c=id[(i+1)*(n+1)+j+1],d=id[i*(n+1)+j+1];idx.push(a,b,c,a,c,d)}}
  const pos=new Float32Array(V.length*3),nao=new Float32Array(V.length*4),part=new Float32Array(V.length);V.forEach((v,i)=>{const p=auf(v);pos.set(p,i*3);const m=new Vector3(v.x/RX,v.y/RY,v.z/RX).normalize();nao.set([m.x,m.y,m.z,Math.min(1,.30+p[1]*1.3)],i*4)});
  return{pos,nao,part,idx:Uint16Array.from(idx)};
}
const MASCHE=`uniform vec4 uMa[${NZ}];varying vec2 vMa;
vec3 vor(vec3 p,out vec2 z){
  vec3 q=normalize((p-vec3(0.,${CY},0.))/vec3(${RX},${RY.toFixed(2)},${RX}));float a=-2.,b=-2.;vec4 A=vec4(0.),B=vec4(0.);
  for(int i=0;i<${NZ};i++){float d=dot(q,uMa[i].xyz);if(d>a){b=a;B=A;a=d;A=uMa[i];}else if(d>b){b=d;B=uMa[i];}}
  // Abstand zum Netzfaden -> Kuppel; pralle Blasen hängen etwas über den Faden
  vec3 k=A.xyz-B.xyz;float s=clamp((dot(q,k)/length(k)-.010)/.165,0.,1.),h=sqrt(s*(2.-s)+.0004)-.02;z=vec2(s,A.w);
  vec3 seit=q-A.xyz*a;return p+q*(h*A.w*.20-.050*pow(1.-s,3.))+seit*A.w*.24*s*(1.-s)*(1.-s);}`;
export default env=>{
  const amp=new Float32Array(NZ),v=new Float32Array(NZ),fest=Float32Array.from({length:NZ},()=>zuf(.72,1.25)),mitte=Z.map(z=>new Vector3(...auf(z))),ma=Z.map(z=>new Vector4(z.x,z.y,z.z,.12));let ton=0;const p=new Vector3();
  const t=weich(env,{hint:'Quetsch den Netzball, bis er Blasen macht!',nass:1,platz:[3.0,.66,.30,2.75],langsam:.22,
    modelle:[{data:form(),farben:FARBEN,gesicht:{auge:[.198,1.02],gross:.80,mund:.775,backe:[.42,.84]}}],
    vor:MASCHE,
    hilfe:`varying vec2 vMa;float h1(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}`,
    farbe:`{float prall=smoothstep(.12,1.05,vMa.y)*smoothstep(.05,.75,vMa.x);col=mix(uSkin,uBelly,prall*.88);col+=vec3(.16)*prall*vMa.x;col*=mix(.66,1.,smoothstep(0.,.42,vMa.x));
      vec3 z=vR*34.,i=floor(z);float r=h1(i);vec3 o=fract(z)-.5-(vec3(h1(i+3.),h1(i+7.),h1(i+11.))-.5)*.5;float an=.5+.5*sin(r*60.+dot(vV,vec3(9.,7.,5.))+vMa.y*9.);col=mix(col,vec3(1.),step(.90,r)*(1.-smoothstep(.10,.22,length(o)))*an*.8);}`,
    step(dt){
      // Druck im Ball: je mehr er zusammengedrückt oder gezogen wird, desto praller die Maschen
      const F=t.k.finger;let druck=0;for(const f of F)druck+=Math.max(0,f.tief)*1.05+Math.hypot(...f.zug)*.30;druck=1.5*Math.tanh(druck/1.35);
      if(ton>0)ton-=dt;
      for(let i=0;i<NZ;i++){let nah=0,frei=1;for(const f of F){if(f.tief<.02)continue;const d=Math.hypot(mitte[i].x-f.ruhe.x-f.zug[0],mitte[i].y-f.ruhe.y-f.zug[1],mitte[i].z-f.ruhe.z-f.zug[2]);nah=Math.max(nah,Math.exp(-(((d-.52)/.30)**2))*Math.min(1,f.tief*2.2));const u=Math.min(1,Math.max(0,(d-.16)/.24));frei=Math.min(frei,1-(1-u)*Math.min(1,f.tief*4))}
        const z=(.12+druck*(.50+.75*nah)*fest[i])*frei,alt=amp[i];v[i]+=((z-amp[i])*230-v[i]*10)*dt;amp[i]+=v[i]*dt;if(amp[i]<0){amp[i]=0;v[i]*=-.3}if(amp[i]>1.7){amp[i]=1.7;v[i]=0}
        if(ton<=0){if(alt<.62&&amp[i]>=.62){env.snd?.blubb(1.25-fest[i]*.35,1);ton=.022}else if(alt>.5&&amp[i]<=.5){env.snd?.blubb(1.7-fest[i]*.4,.55);ton=.030}}
        ma[i].w=amp[i]}
    }});
  t.U.uMa={value:ma};t.body.material.uniforms.uMa=t.U.uMa;
  // ---------- Netz: Fäden zwischen den Maschen ----------
  const knoten=DREI.map(d=>new Vector3().add(Z[d[0]]).add(Z[d[1]]).add(Z[d[2]]).normalize()),kante=new Map(),P=[],M=[],I=[];
  DREI.forEach((d,i)=>{for(let k=0;k<3;k++){const a=d[k],b=d[(k+1)%3],s=Math.min(a,b)+'_'+Math.max(a,b);kante.has(s)?kante.get(s).push(i):kante.set(s,[i])}});
  const SEG=6,E=7,R=.019,pu=new Vector3(),ta=new Vector3(),q=new Vector3(),no=new Vector3();
  for(const[a,b]of kante.values()){const A=knoten[a],B=knoten[b],o=P.length/3;for(let i=0;i<=SEG;i++){const u=-.03+1.06*i/SEG;pu.lerpVectors(A,B,u).normalize();no.copy(pu);ta.subVectors(B,A).addScaledVector(pu,-ta.dot(pu)).normalize();q.crossVectors(no,ta).normalize();const c=auf(pu,1.010),r=R*(1+.35*Math.pow(Math.abs(u*2-1),4));
      for(let j=0;j<E;j++){const w=j/E*6.2832,x=Math.cos(w),y=Math.sin(w),m=[q.x*x+no.x*y,q.y*x+no.y*y,q.z*x+no.z*y];P.push(c[0]+m[0]*r,Math.max(.01,c[1]+m[1]*r),c[2]+m[2]*r);M.push(...m);if(i<SEG){const e=o+i*E+j,f=o+i*E+(j+1)%E;I.push(e,f,e+E,f,f+E,e+E)}}}}
  const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(P),3));g.setAttribute('normal',new BufferAttribute(new Float32Array(M),3));g.setIndex(I);
  const netz=new Mesh(g,new ShaderMaterial({uniforms:t.U,vertexShader:VERFORM+`varying vec3 vN,vV;varying float vY;
void main(){vec3 n=normalize(normal),a=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))),b=cross(n,a),w=deform(position),dn=normalize(cross(deform(position+a*.03)-w,deform(position+b*.03)-w));vY=w.y;
  vec4 m=modelViewMatrix*vec4(w,1.);vN=normalMatrix*dn;vV=-m.xyz;m.xyz+=normalize(vV)*.010;gl_Position=projectionMatrix*m;}`,fragmentShader:`uniform vec3 uGill,uShade;varying vec3 vN,vV;varying float vY;${STUDIO}
void main(){vec3 n=normalize(vN),v=normalize(vV);float d=dot(n,normalize(vec3(-.45,.85,.6)))*.5+.5;vec3 c=uGill*mix(mix(uShade,vec3(1.),.35),vec3(1.03),smoothstep(.1,.9,d));c*=mix(.82,1.,smoothstep(0.,.5,vY));c+=studio(reflect(-v,n))*.25;gl_FragColor=vec4(c,1.);}`,side:2}));
  netz.frustumCulled=false;t.pivot.add(netz);t.setVariant(0);t.amp=amp;return t;
};
