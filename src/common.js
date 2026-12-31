import {CanvasTexture,Sprite,SpriteMaterial,Vector3,SRGBColorSpace} from 'three';
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const tex=(s,f)=>{const c=document.createElement('canvas');c.width=c.height=s;f(c.getContext('2d'),s);return new CanvasTexture(c)};
let heart;
// Aufsteigende Herzchen, von allen Toys genutzt
export function makeHearts(scene,n=22){
  if(!heart){heart=tex(64,g=>{g.translate(32,34);g.fillStyle='#ff6f9f';g.beginPath();g.moveTo(0,22);g.bezierCurveTo(-34,-2,-20,-28,0,-12);g.bezierCurveTo(20,-28,34,-2,0,22);g.fill();g.fillStyle='rgba(255,255,255,.75)';g.beginPath();g.ellipse(-10,-9,4.5,3,-.7,0,7);g.fill()});heart.colorSpace=SRGBColorSpace}
  const list=Array.from({length:n},()=>{const s=new Sprite(new SpriteMaterial({map:heart,transparent:true,depthTest:false,opacity:0}));s.visible=false;s.renderOrder=9;s.v=new Vector3();scene.add(s);return s});
  return{
    burst(p,n,spread=0){for(const s of list){if(n<=0)break;if(s.visible)continue;n--;s.visible=true;s.t=0;s.k=.12+Math.random()*.12;s.position.copy(p);s.position.x+=(Math.random()-.5)*spread;s.position.y+=(Math.random()-.5)*spread;s.v.set((Math.random()-.5)*1.3,.8+Math.random()*.8,.1)}},
    step(dt){for(const h of list)if(h.visible){h.t+=dt;h.position.addScaledVector(h.v,dt);h.v.multiplyScalar(Math.exp(-1.1*dt));const k=h.k*Math.min(1,h.t*7);h.scale.set(k,k,1);h.material.opacity=clamp((1.5-h.t)*2,0,1);if(h.t>1.5)h.visible=false}}
  };
}
