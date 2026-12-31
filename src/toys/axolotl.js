import data from '../modelle/axolotl.js';
import weich from '../weich.js';
const FARBEN=[
  [[1,.735,.80],[1,.86,.88],[1,.46,.62],[.96,.66,.76]],
  [[.70,.95,.86],[.88,.99,.94],[.30,.80,.70],[.68,.88,.92]],
  [[.85,.77,1],[.94,.90,1],[.63,.47,.95],[.80,.70,.95]],
  [[1,.88,.60],[1,.95,.80],[1,.62,.36],[1,.78,.66]],
];
export default env=>weich(env,{hint:'Drück mich, zieh mich, knete mich!',modelle:[{data,farben:FARBEN,gesicht:{auge:[.43,1.13],mund:.975,backe:[.66,.95],punkte:1,wedel:1}}]});
