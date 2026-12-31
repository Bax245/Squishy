import {Vector3,Raycaster} from 'three';
import kueken from '../modelle/kueken.js';
import hase from '../modelle/hase.js';
import baer from '../modelle/baer.js';
import weich from '../weich.js';
import {schale} from '../schale.js';
const rosa=[[1,.80,.86],[1,.93,.95],[1,.55,.68],[.96,.68,.78]],mint=[[.74,.95,.87],[.93,1,.97],[1,.66,.62],[.70,.88,.90]],lila=[[.87,.80,1],[.97,.94,1],[1,.62,.80],[.80,.72,.95]],creme=[[1,.95,.87],[1,1,.98],[1,.68,.72],[.92,.80,.84]];
const FIG=[
  {data:kueken,farben:[[[1,.90,.52],[1,.96,.76],[1,.62,.28],[1,.76,.56]],[[1,.80,.86],[1,.92,.94],[1,.64,.36],[.96,.68,.78]],[[.70,.90,1],[.90,.97,1],[1,.70,.36],[.70,.76,.98]]],gesicht:{auge:[.33,1.02],gross:.9,mund:-5,backe:[.55,.84]}},
  {data:hase,farben:[creme,rosa,lila,mint],gesicht:{auge:[.34,1.06],gross:.88,mund:.89,backe:[.54,.88],nase:1}},
  {data:baer,farben:[[[.86,.65,.49],[1,.90,.78],[1,.72,.66],[.80,.60,.66]],creme,rosa,lila],gesicht:{auge:[.36,1.18],gross:.88,mund:.97,backe:[.57,.99],nase:1,schnauze:1}},
];
// Schokolade: Grundfarbe, Verzierung
const SCHOKO=[[[.50,.29,.19],[1,.66,.78]],[[.98,.90,.78],[.98,.55,.68]],[[.99,.66,.74],[1,.96,.93]],[[.32,.18,.14],[.62,.88,.80]]];
const KLEIN=.5;
export default env=>{
  let sch,offen=0,neu=0,fig=-1,folge=[],sv=0,gr=KLEIN,gross=false;const p=new Vector3(),letzt=new Vector3(),zuf=(a,b)=>a+Math.random()*(b-a);
  const naechste=()=>{if(!folge.length)folge=[0,1,2].sort(()=>Math.random()-.5);let i=folge.pop();if(i===fig&&folge.length){folge.unshift(i);i=folge.pop()}fig=i;t.setModell(i);const f=FIG[i].farben;fv=Math.random()*f.length|0;figFarbe(fv)};
  let fv=0,figFarbe;
  const t=weich(env,{hint:'Was steckt im Schoko-Ei? Knack es auf!',modelle:FIG,platz:[3.75,.66],
    act:()=>!neu&&gross?'Neues Ei':null,
    greif(ray,e){ // zuerst die Schale treffen, sonst die Figur kneten
      if(neu)return true;if(gross)return false;
      const hit=ray.intersectObject(ei,false)[0];if(!hit)return false;
      t.pivot.worldToLocal(p.copy(hit.point));if(!sch.fest(p)&&sch.rest<.6)return false;
      const neuTipp=e.type==='pointerdown';if(neuTipp){sch.schlag(p,zuf(.6,1));stoss=1;env.snd?.knack(.7,.7);letzt.copy(p)}else if(letzt.distanceTo(p)>.13){letzt.copy(p);sch.schlag(p,.38)}
      return true},
    step(dt){
      stoss*=Math.exp(-9*dt);
      if(neu){neu=Math.max(0,neu-dt/1.3);const k=1-neu;
        if(k<.3){sch.raeum(k/.3+.001);gr=(1-k/.3)*1}
        else if(sch.U.k){sch.raeum(0);sch.neu();naechste();gr=KLEIN;gross=false;eiS=.01;eiV=5;env.snd?.pop(.7)}
        if(!neu)sv=0}
      eiV+=((1-eiS)*200-eiV*13)*dt;eiS+=eiV*dt;
      if(!neu&&!gross&&sch.vorn(t.G.yaw)<.62){gross=true;sch.alle(1.25);env.snd?.knack(.8,1);env.snd?.chime();t.G.moodT=2.4;t.love(p.set(0,1.5,.3),9)}
      if(!neu){sv+=(((gross?1:KLEIN)-gr)*170-sv*11)*dt;gr+=sv*dt}
      hub+=((gross?0:.2)-hub)*(1-Math.exp(-9*dt));
    }});
  let stoss=0,eiS=1,eiV=0,hub=.2;figFarbe=t.setVariant;
  // Ei-Form
  const A=64,B=44,pos=[],idx=[];for(let j=0;j<=B;j++)for(let i=0;i<A;i++){const v=j/B*Math.PI,u=i/A*Math.PI*2,y=Math.cos(v),r=Math.sin(v)*(.90-.13*y);pos.push(Math.cos(u)*r,1.02+y*1.0,Math.sin(u)*r)}
  for(let j=0;j<B;j++)for(let i=0;i<A;i++){const a=j*A+i,b=j*A+(i+1)%A,c=a+A,d=b+A;if(j)idx.push(a,b,c);if(j<B-1)idx.push(b,d,c)}
  const nor=[];for(let j=0;j<=B;j++)for(let i=0;i<A;i++){const k=(j*A+i)*3,x=pos[k],y=pos[k+1]-1.02,z=pos[k+2],r=.90-.13*y,n=[x/r/r,y+(x*x+z*z)*-.13/(r*r*r),z/r/r],l=Math.hypot(...n)||1;nor.push(...n.map(v=>v/l))}
  sch=schale(env,{pos,nor,idx,dicke:.07,korn:.095,uniforms:t.U,rand:1.2,ton:.7,farbe:`
uniform vec3 uDeko;
vec3 schoko(){
  float innen=dot(uFarbe,vec3(1.))<1.6?.74:.4;vec3 milch=mix(uFarbe,vec3(1.,.94,.84),innen);
  if(vI.x>2.5)return uFarbe*.45;if(vI.x>1.5)return mix(milch,uFarbe*.92,smoothstep(.42,.5,vI.y+.05*ns(vR*30.)));if(vI.x>.5)return milch;
  vec3 c=uFarbe*(.94+.12*ns(vR*4.));float a=atan(vR.x,vR.z);
  // Zuckerguss-Wellen und bunte Streusel
  float w=min(abs(vR.y-1.32-.075*sin(a*9.)),abs(vR.y-.74-.075*sin(a*9.+3.14)));c=mix(c,uDeko,1.-smoothstep(.026,.034,w));
  vec2 g=vec2(a*3.8197,(vR.y-1.03)*4.6+.5);if(abs(vR.y-1.03)<.17){vec2 i=floor(g*vec2(1.,2.)),f=fract(g*vec2(1.,2.))-.5;float h=h1(vec3(i,3.));vec2 o=(vec2(h,fract(h*7.))-.5)*.3;float an=h*6.28;f=mat2(cos(an),sin(an),-sin(an),cos(an))*(f-o);f.x=max(abs(f.x)-.13,0.);
    vec3 k=h<.25?vec3(1.,.84,.42):h<.5?vec3(.56,.86,.98):h<.75?vec3(.99,.56,.70):vec3(.72,.92,.62);c=mix(c,k,1.-smoothstep(.075,.10,length(f)));}
  return c;}
vec4 stoff(vec3 n,vec3 v,vec3 L,vec3 h,float weiss){vec3 c=schoko();c*=mix(vec3(.62,.54,.68),vec3(1.06),smoothstep(.08,.95,dot(n,L)*.5+.5));
  if(vI.x<.5)c+=studio(reflect(-v,n))*.30+pow(max(dot(n,h),0.),18.)*.10;c+=vec3(1.,.95,.97)*pow(1.-clamp(dot(n,v),0.,1.),3.)*.14;return vec4(c,1.);}`});
  sch.U.uDeko={value:new Vector3()};sch.mesh.material.uniforms.uDeko=sch.U.uDeko;t.pivot.add(sch.mesh);const ei=sch.mesh;
  // zum Treffen reicht die einfache Ei-Form
  const treff=ei.geometry;treff.computeBoundingSphere();
  const setz=v=>{sch.U.uFarbe.value.set(...SCHOKO[v][0]);sch.U.uDeko.value.set(...SCHOKO[v][1])};
  naechste();
  const d=t.draw,fr=t.frame;t.frame=dt=>{fr(dt);if(dt>0&&!(neu&&sch.U.k))sch.step(dt)};t.draw=()=>{sch.draw();t.body.scale.setScalar(Math.max(.01,gr));t.body.position.y=hub;const k=eiS*(1-stoss*.03);ei.scale.set(eiS*(1+stoss*.02),k,eiS*(1+stoss*.02));d()};
  t.variants=SCHOKO.length;t.setVariant=v=>{setz(v);if(gross)figFarbe(++fv)};
  t.aktion=()=>{neu=1;env.snd?.whoosh()};t.sch=sch;t.info=()=>({fig,gross,gr});
  return t;
};
