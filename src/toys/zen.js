import {Scene,OrthographicCamera,Mesh,PlaneGeometry,ShaderMaterial,WebGLRenderTarget,HalfFloatType,LinearFilter,ClampToEdgeWrapping,Vector2,Vector4} from 'three';
import {farben,mass,finger,VS,RAUSCH} from '../voll.js';
// Sand als Höhenfeld: Der Finger verdrängt ihn (nichts verschwindet), zu steile Hänge rutschen nach.
// Textur: r + b = Höhe (b = Rundungsrest, sonst schrumpft der Sand mit der Zeit), g = Farbschicht der obersten Körner (0 oben .. 4 tief)
const F=5,RF=.052,TIEF=.10,FARBEN=farben(['ffd3e2 ff8fbd b48bff 6fc4ff 9ff0d8','d9f3ea 6fdcc4 5fa8f5 a58bff ffb0dc','ffe9c4 ffbe6b ff8a78 e673b8 8f7bff','e4dcff b79bff 7f8cff 62d0ee fff0a0']);
export default function zen(env){
  const cam=new OrthographicCamera(-1,1,1,-1,0,1),quad=new PlaneGeometry(2,2),sim=new Scene(),scene=new Scene(),A={x:1,y:1},Fi=finger(F,A);
  const rt=()=>new WebGLRenderTarget(4,4,{type:HalfFloatType,minFilter:LinearFilter,magFilter:LinearFilter,wrapS:ClampToEdgeWrapping,wrapT:ClampToEdgeWrapping,depthBuffer:false});
  let a=rt(),b=rt(),fresh=true,neu=0,front=9,benutzt=false,t=0,v=0;
  const U={uT:{value:null},uF:{value:Array.from({length:F},()=>new Vector4(9,9,0,0))},uA:{value:new Vector2(1,1)},uPx:{value:new Vector2()},uW:{value:new Vector2(9,9)},uReset:{value:0},uC:{value:FARBEN[0]},uTime:{value:0},uKorn:{value:400}};
  const FRISCH=`float frisch(vec2 p){return .0034*sin(6.2832*(p.x+.03*sin(p.y*4.+p.x*2.))/.052)+(ns(p*30.)-.5)*.002;}`;
  sim.add(new Mesh(quad,new ShaderMaterial({uniforms:U,depthTest:false,vertexShader:VS,fragmentShader:`
uniform sampler2D uT;uniform vec4 uF[${F}];uniform vec2 uA,uPx,uW;uniform float uReset;varying vec2 vU;${RAUSCH}${FRISCH}
vec4 pack(float h,float y){float g=floor(h*2048.+.5)/2048.;return vec4(g,y,h-g,1.);}
// Was über der Fingerkuppe steht, muss weg: Menge und Richtung
vec3 weg(vec2 p,float h){float bm=9.;vec2 o=vec2(0.);for(int i=0;i<${F};i++){if(uF[i].z<=.001)continue;vec2 q=p-uF[i].xy;float d2=dot(q,q);if(d2>${RF*RF})continue;float b=-uF[i].z+d2*${(.125/(RF*RF)).toFixed(3)};if(b<bm){bm=b;o=q;}}
  float e=max(0.,h-bm)*.85;o+=vec2(1e-5,2e-5);return vec3(e,o/(abs(o.x)+abs(o.y)));}
void main(){vec2 p=vU*uA;
  if(uReset>.5||(p.y>=uW.x&&p.y<uW.y)){gl_FragColor=pack(frisch(p),0.);return;}
  vec4 c=texture2D(uT,vU);float h=c.x+c.z,ein=0.,far=0.,dx=uPx.y*uA.y;vec3 w=weg(p,h);float aus=w.x;
  for(int j=0;j<8;j++){vec2 s=j==0?vec2(1,0):j==1?vec2(-1,0):j==2?vec2(0,1):j==3?vec2(0,-1):j==4?vec2(1,1):j==5?vec2(-1,1):j==6?vec2(1,-1):vec2(-1,-1);
    vec2 u=vU+s*uPx;
    if(u.x<0.||u.y<0.||u.x>1.||u.y>1.){if(j<4)aus-=w.x*max(0.,dot(s,w.yz));continue;}
    vec4 n=texture2D(uT,u);n.x+=n.z;
    float lim=dx*length(s)*(.50+.30*ns((p+s*dx*.5)*46.)),d=n.x-h,f=max(0.,abs(d)-lim)*.10;
    if(d>0.){ein+=f;far+=f*n.y;}else aus+=f;
    if(j<4){vec3 k=weg(p+s*dx,n.x);float g=k.x*max(0.,dot(-s,k.yz));ein+=g;far+=g*n.y;}}
  float h2=clamp(h+ein-aus,-.9,.9),y=c.y;
  if(ein>1e-6)y=mix(y,far/ein,min(1.,ein/.012));
  if(h2<h)y=mix(y,max(y,clamp(-h2/.031,0.,4.)),min(1.,(h-h2)/.004));
  gl_FragColor=pack(h2,y);}`})));
  const show=new Mesh(quad,new ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,vertexShader:VS,fragmentShader:`
uniform sampler2D uT;uniform vec2 uA,uPx,uW;uniform vec3 uC[5];uniform float uTime,uKorn;varying vec2 vU;${RAUSCH}
float H(vec2 u){float y=(u.y*uA.y-uW.x);vec4 c=texture2D(uT,u);return c.x+c.z+(uW.x<8.?.045*exp(-pow((y+.022)/.018,2.)):0.);}
void main(){vec2 p=vU*uA,e=uPx*.75;float h=H(vU);
  vec2 g=vec2(H(vU+vec2(e.x,0.))-H(vU-vec2(e.x,0.)),H(vU+vec2(0.,e.y))-H(vU-vec2(0.,e.y)))/(2.*e*uA);
  // einzelne Körner
  vec2 k=p*uKorn;k.x+=.5*mod(floor(k.y),2.);vec2 ki=floor(k),kf=fract(k)-.5;float r=h1(ki),r2=h1(ki+31.7),r3=h1(ki+77.1);
  float y=texture2D(uT,vU).y,i=floor(clamp(y+(r3-.5)*.95+.5,0.,4.99));
  vec3 c=i<.5?uC[0]:i<1.5?uC[1]:i<2.5?uC[2]:i<3.5?uC[3]:uC[4];
  c*=.90+.17*r;c=mix(c,vec3(1.),step(.93,r2)*.32);
  vec3 n=normalize(vec3(-g*1.25+(vec2(r,r2)-.5)*.30+kf*.34,1.)),L=normalize(vec3(-.55,.62,.62));
  float s=0.;for(int j=1;j<=9;j++){float q=float(j)*.011;s=max(s,(H(vU+L.xy*q/uA)-h-q*.72)/(.006+q*.16));}
  float sch=1.-clamp(s,0.,1.)*.50,d=max(dot(n,L),0.);
  float mul=clamp(1.+(h-(H(vU+vec2(.03,0.)/uA)+H(vU-vec2(.03,0.)/uA)+H(vU+vec2(0.,.03)/uA)+H(vU-vec2(0.,.03)/uA))*.25)*7.,.62,1.08);
  vec3 lit=c*(vec3(.60,.53,.66)*mul+vec3(1.,.95,.88)*d*sch*.74);
  // Glitzerkörner
  float gl=step(.965,r3)*pow(.5+.5*sin(uTime*1.4+r*60.+(g.x-g.y)*9.),10.);lit+=gl*smoothstep(.5,.1,length(kf))*(.35+.65*sch);
  gl_FragColor=vec4(lit,1.);}`}));show.frustumCulled=false;scene.add(show);
  function frame(dt){
    if(dt<=0)return;t+=dt;U.uTime.value=t;const n=Math.max(2,Math.min(16,Math.round(dt*600))),r=env.renderer;let sp=0;
    const w0=front;if(neu){front-=dt*(A.y+.2)/1.25;if(front<-.08){neu=0;front=9}}
    for(let i=0;i<n;i++){
      Fi.T.forEach((f,j)=>{const an=f.id!==null,h=dt/n;f.an+=((an?1:0)-f.an)*(1-Math.exp(-(an?13:26)*h));if(!an&&f.an<.03)f.an=0;const q=1-Math.exp(-40*h),ox=f.px,oy=f.py;f.px+=(f.x-f.px)*q;f.py+=(f.y-f.py)*q;if(an)sp=Math.max(sp,Math.hypot(f.px-ox,f.py-oy)/h);U.uF.value[j].set(f.px,f.py,f.an*TIEF,0)});
      const q=i/n,q1=(i+1)/n;if(w0<8)U.uW.value.set(neu?w0+(front-w0)*q1:-1,w0+(front-w0)*q+.02);else U.uW.value.set(9,9);
      U.uReset.value=fresh?1:0;fresh=false;U.uT.value=a.texture;r.setRenderTarget(b);r.render(sim,cam);[a,b]=[b,a]}
    r.setRenderTarget(null);U.uT.value=a.texture;if(!neu)U.uW.value.set(9,9);
    v+=(Math.min(1,sp*.9)-v)*(1-Math.exp(-14*dt));env.snd?.sand(neu?.7:v,dt);
  }
  return{voll:true,hint:'Zieh Spuren und grab die Farben aus!',variants:FARBEN.length,setVariant(i){U.uC.value=FARBEN[i]},hop(){},
    get act(){return benutzt&&!neu?'Glatt harken':null},aktion(){neu=1;front=A.y+.03;benutzt=false},
    down(e){if(Fi.down(e)){benutzt=true;env.snd?.sandDruck()}},move:Fi.move,up:Fi.up,step(){},frame,draw(){env.renderer.render(scene,cam)},
    info(){const w=a.width,h=a.height,d=new Uint16Array(w*h*4);env.renderer.readRenderTargetPixels(a,0,0,w,h,d);const f=x=>{const s=x>>15?-1:1,e=x>>10&31,m=x&1023;return e===31?NaN:s*(e?2**(e-15)*(1+m/1024):2**-14*m/1024)};let su=0,mi=9,ma=-9;for(let i=0;i<d.length;i+=4){const q=f(d[i])+f(d[i+2]);su+=q;mi=Math.min(mi,q);ma=Math.max(ma,q)}return{mittel:+(su/w/h).toFixed(5),mi:+mi.toFixed(3),ma:+ma.toFixed(3)}},
    size(){const[x,y,m]=mass();if(x!==A.x||y!==A.y||a.width<9){A.x=x;A.y=y;const q=320;a.setSize(Math.round(q*x),Math.round(q*y));b.setSize(a.width,a.height);U.uPx.value.set(1/a.width,1/a.height);U.uA.value.set(x,y);fresh=true}
      U.uKorn.value=Math.min(430,m*env.renderer.getPixelRatio()/2.1)}};
}
