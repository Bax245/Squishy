import {Vector3} from 'three';
import data from '../modelle/katze.js';
import weich from '../weich.js';
import {schale} from '../schale.js';
const FARBEN=[ // kräftig, damit es unter dem blassen Wachs leuchtet
  [[1,.36,.66],[1,.60,.80],[1,.80,.30],[.86,.26,.66]],
  [[.26,.70,1],[.60,.88,1],[1,.52,.74],[.26,.46,.94]],
  [[1,.72,.16],[1,.89,.50],[1,.42,.42],[.98,.50,.26]],
  [[.62,.40,1],[.82,.68,1],[1,.52,.80],[.46,.26,.90]],
];
const WACHS=[[1,.93,.95],[.90,.97,1],[1,.97,.88],[.95,.92,1],[.90,1,.95]];
export default env=>{
  let sch,neu=0,wf=0,fertig=false;const p=new Vector3();
  const t=weich(env,{hint:'Knack das Wachs auf und knete das Kätzchen!',nass:.7,platz:[3.75,.62],
    modelle:[{data,farben:FARBEN,gesicht:{auge:[.38,.88],gross:.92,mund:.735,backe:[.62,.72],schnurr:1,nase:1}}],
    haerte:f=>.42+.58*sch.frei(f.ruhe),
    beruehrt(f){if(!neu&&sch.fest(f.ruhe))sch.stern(f.ruhe,.25+Math.random()*.25)},
    act:()=>neu||!fertig?null:'Neu eintauchen',
    step(dt){
      if(neu){neu=Math.max(0,neu-dt/1.7);const k=1-neu;
        if(k<.18)sch.raeum(k/.18);else{if(sch.U.k){sch.raeum(0);sch.neu();sch.U.uFarbe.value.set(...WACHS[wf=(wf+1)%WACHS.length]);env.snd?.tauchen()}sch.U.uRise.value=-.2+(k-.18)/.82*2.3}
        if(!neu){sch.U.uRise.value=9;env.snd?.klimper(1,.6)}return}
      if(!fertig&&(sch.vorn(t.G.yaw)<.22||sch.rest<.25)){fertig=true;sch.alle(.7);env.snd?.knack(1.1,.9);env.snd?.chime();t.G.moodT=2;t.love(p.set(0,1.6,.3),8)}
    }});
  const g=t.body.geometry,n=g.attributes.nao,nor=new Float32Array(n.count*3);for(let i=0;i<n.count;i++){nor[i*3]=n.getX(i);nor[i*3+1]=n.getY(i);nor[i*3+2]=n.getZ(i)}
  sch=schale(env,{pos:g.attributes.position.array,nor,idx:g.index.array,dicke:.012,korn:.07,uniforms:t.U,zaeh:1.25,glas:true,ton:1.3,koerper:()=>t.k,farbe:`
uniform vec3 uTief2;
// Dünnes Wachs: klar von vorn, milchig am Rand, weißer Bruch
vec4 stoff(vec3 n,vec3 v,vec3 L,vec3 h,float weiss){
  float f=1.-clamp(dot(n,v),0.,1.),m=ns(vR*vec3(4.,2.2,4.))*.6+ns(vR*11.)*.4,frost=weiss*(.35+.65*ns(vR*16.));
  float a=.50+.10*m+.30*pow(f,1.8)+.12*frost;vec3 c=mix(uFarbe,vec3(1.),.15*m);
  c*=mix(vec3(.84,.78,.88),vec3(1.03),smoothstep(.1,.9,dot(n,L)*.5+.5));
  if(vI.x>2.5){a=.62;c=uTief2;}else if(vI.x>1.5){a=.45;c=mix(uFarbe,uTief2,.35);}
  float s=vI.x>1.5?0.:studio(reflect(-v,n))*.42+pow(max(dot(n,h),0.),26.)*.10;
  c+=s*.9;return vec4(c,clamp(a+s*.8,0.,.97));}`});
  sch.U.uFarbe.value.set(...WACHS[0]);t.pivot.add(sch.mesh);
  sch.U.uTief2={value:new Vector3()};sch.mesh.material.uniforms.uTief2=sch.U.uTief2;
  const sv=t.setVariant;t.setVariant=i=>{sv(i);sch.U.uTief2.value.set(...FARBEN[i][3]).multiplyScalar(.9)};t.setVariant(0);
  const d=t.draw,fr=t.frame;t.draw=()=>{sch.draw();d()};t.frame=dt=>{fr(dt);if(dt>0&&!neu)sch.step(dt)};
  t.aktion=()=>{neu=1;fertig=false;sch.raeum(.001);t.stoss(0,1.4,0)};t.sch=sch;t.hop=()=>{if(fertig)t.stoss(0,2.4,0);t.G.moodT=.8};
  return t;
};
