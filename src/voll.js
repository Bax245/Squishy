// Gemeinsames für Toys, die den ganzen Bildschirm füllen. Einheit: kürzere Bildschirmseite = 1, Ursprung unten links.
import {Vector3} from 'three';
export const hex=h=>new Vector3(...[0,2,4].map(i=>parseInt(h.substr(i,2),16)/255));
export const farben=l=>l.map(s=>s.split(' ').map(hex));
export const VS=`varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export const RAUSCH=`
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`;
export const mass=()=>{const m=Math.min(innerWidth,innerHeight);return[innerWidth/m,innerHeight/m,m]};
// Finger verfolgen: x,y = Ziel, px,py = letzter Stand
export function finger(n,A){
  const T=Array.from({length:n},()=>({id:null,x:9,y:9,px:9,py:9,an:0}));
  const pos=e=>[e.clientX/innerWidth*A.x,(1-e.clientY/innerHeight)*A.y];
  return{T,down(e){const t=T.find(t=>t.id===null&&t.an<.05)||T.find(t=>t.id===null);if(!t)return null;const[x,y]=pos(e);return Object.assign(t,{id:e.pointerId,x,y,px:x,py:y,an:0})},
    move(e){const t=T.find(t=>t.id===e.pointerId);if(!t)return null;[t.x,t.y]=pos(e);return t},
    up(e){const t=T.find(t=>t.id===e.pointerId);if(t)t.id=null;return t}};
}
