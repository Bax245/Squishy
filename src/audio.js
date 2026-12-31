// Alle Sounds werden live erzeugt: Blasen (nass), Rauschen (Schaum), Töne (Ploppen/Quieken)
const R=(a,b)=>a+Math.random()*(b-a);
export class Sound{
  constructor(ctx){
    this.c=ctx;const c=ctx;
    this.out=c.createGain();this.out.gain.value=.9;
    const lim=c.createDynamicsCompressor();lim.threshold.value=-12;lim.ratio.value=8;lim.attack.value=.003;lim.release.value=.15;
    this.out.connect(lim);lim.connect(c.destination);
    this.bus=c.createGain();this.bus.gain.value=3;this.bus.connect(this.out);
    // kleiner weicher Raum
    const n=c.sampleRate*.7|0,ir=c.createBuffer(2,n,c.sampleRate);
    for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);let lp=0;for(let i=0;i<n;i++){lp+=(Math.random()*2-1-lp)*.35;d[i]=lp*Math.pow(1-i/n,4)}}
    const v=c.createConvolver();v.buffer=ir;const vg=c.createGain();vg.gain.value=.3;this.bus.connect(v);v.connect(vg);vg.connect(this.out);
    const m=c.sampleRate*2,nb=this.nb=c.createBuffer(1,m,c.sampleRate),d=nb.getChannelData(0);let b=0;
    for(let i=0;i<m;i++){const w=Math.random()*2-1;b=.96*b+.04*w;d[i]=w*.3+b*2.2}
    // Dauergeräusch beim Kneten, folgt der Fingerbewegung
    const s=c.createBufferSource();s.buffer=nb;s.loop=true;
    this.kf=c.createBiquadFilter();this.kf.type='bandpass';this.kf.Q.value=1.4;this.kf.frequency.value=400;
    this.kg=c.createGain();this.kg.gain.value=0;s.connect(this.kf);this.kf.connect(this.kg);this.kg.connect(this.bus);s.start();
    this.acc=0;this.lastSqueak=-9;
  }
  bubble(t,f,dur,g,chirp=.6){
    const c=this.c,o=c.createOscillator(),a=c.createGain();
    o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*(1+chirp),t+dur);
    a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.003);a.gain.exponentialRampToValueAtTime(.0004,t+dur);
    o.connect(a);a.connect(this.bus);o.start(t);o.stop(t+dur+.02);
  }
  noise(t,dur,f0,f1,g,type='lowpass',q=1,att=.01){
    const c=this.c,s=c.createBufferSource(),f=c.createBiquadFilter(),a=c.createGain();
    s.buffer=this.nb;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+dur);
    a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+att);a.gain.exponentialRampToValueAtTime(.0004,t+dur);
    s.connect(f);f.connect(a);a.connect(this.bus);s.start(t,R(0,1.5));s.stop(t+dur+.02);
  }
  press(pitch=1){
    const t=this.c.currentTime+.002,p=pitch*R(.88,1.14);
    this.bubble(t,150*p,.11,.42,-.45);
    this.noise(t,R(.18,.26),1100*p,240*p,.34,'lowpass',2);
    for(let i=0,n=5+Math.random()*5|0;i<n;i++)this.bubble(t+R(.01,.17),R(260,900)*p,R(.02,.055),R(.04,.12),R(.2,.9));
  }
  release(amount,pitch=1){ // langsames Aufgehen, am Ende ein Plopp
    const t=this.c.currentTime+.002,p=pitch*R(.9,1.12),L=.25+amount*.45;
    this.noise(t,L,320*p,1500*p,.1+.12*amount,'bandpass',1.6,L*.3);
    for(let i=0,n=3+amount*9|0;i<n;i++){const u=Math.random();this.bubble(t+u*L,(300+u*700)*p*R(.85,1.15),R(.02,.045),R(.03,.075),R(.3,1))}
    this.bubble(t+L*.55,330*p,.09,.3*(.4+amount*.6),1.5);
  }
  snap(amount,pitch=1){ // langgezogen und losgelassen
    const c=this.c,t=c.currentTime+.002,p=pitch*R(.92,1.1),o=c.createOscillator(),a=c.createGain(),l=c.createOscillator(),lg=c.createGain();
    this.noise(t,.09,2200,500,.3*amount,'lowpass',1,.002);this.bubble(t,420*p,.08,.32,1.1);
    o.type='sine';o.frequency.setValueAtTime(300*p,t);o.frequency.exponentialRampToValueAtTime(150*p,t+.55);
    l.frequency.value=13;lg.gain.setValueAtTime(48*p,t);lg.gain.linearRampToValueAtTime(3,t+.55);l.connect(lg);lg.connect(o.frequency);
    a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(.24*amount,t+.01);a.gain.exponentialRampToValueAtTime(.0004,t+.55);
    o.connect(a);a.connect(this.bus);o.start(t);l.start(t);o.stop(t+.6);l.stop(t+.6);
  }
  squeak(){
    const c=this.c,t=c.currentTime+.03;if(t-this.lastSqueak<1.6)return;this.lastSqueak=t;
    const f=R(820,1050);
    [[1,.085],[2,.018]].forEach(([m,g])=>{const o=c.createOscillator(),a=c.createGain();
      o.frequency.setValueAtTime(f*m,t);o.frequency.exponentialRampToValueAtTime(f*m*1.4,t+.07);o.frequency.exponentialRampToValueAtTime(f*m*1.12,t+.17);
      a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.02);a.gain.exponentialRampToValueAtTime(.0004,t+.19);
      o.connect(a);a.connect(this.bus);o.start(t);o.stop(t+.2)});
  }
  knack(p=1,k=.6){ // Wachs / Schokolade bricht
    const t=this.c.currentTime+.001,q=p*R(.85,1.18),n=1+(k*4+Math.random()*2|0);
    for(let i=0;i<n;i++){const u=t+(i?R(.004,.05+k*.05):0),g=(i?R(.3,.7):1)*k;this.noise(u,R(.006,.016),R(2600,5200)*q,1500*q,2.6*g,'bandpass',1.1,.0006);this.bubble(u,R(700,1300)*q,.016,.34*g,-.4)}
    this.bubble(t,230*q,.05,.30*k,-.45);
  }
  knister(p=1,n=1){ // viele kleine Risse: trockenes, helles Knistern, jeder Riss einzeln
    const t=this.c.currentTime+.001;n=Math.min(7,n);for(let i=0;i<n;i++){const u=t+Math.pow(Math.random(),1.6)*.05,q=p*R(.7,1.5),g=R(.35,1)*(i?1:1.25);this.noise(u,R(.003,.010),R(3200,7200)*q,2200*q,2.1*g,'bandpass',1.6,.0004);if(Math.random()<.5)this.bubble(u,R(900,2300)*q,.010,.13*g,-.3)}
    if(n>4)this.bubble(t,260*p*R(.8,1.2),.035,.16,-.4);
  }
  klimper(p=1,k=.5){const t=this.c.currentTime+.001;if(t-(this.kl||0)<.025)return;this.kl=t;const q=p*R(.8,1.3);this.bubble(t,1500*q,.022,.07*k,-.15);this.noise(t,.009,3800*q,2400*q,.22*k,'bandpass',2,.0006)}
  tauchen(){const t=this.c.currentTime+.002;this.noise(t,1.2,260,760,.26,'lowpass',3,.3);for(let i=0;i<16;i++)this.bubble(t+R(0,1.15),R(170,520),R(.04,.09),R(.06,.15),R(.4,1.3))}
  sandDruck(){const t=this.c.currentTime+.002;this.noise(t,.2,1700*R(.85,1.15),650,.34,'bandpass',.8,.025);this.bubble(t,105,.09,.16,-.3)}
  sandSchnitt(){const t=this.c.currentTime+.002;this.noise(t,.07,3200,1500,.38,'bandpass',.9,.003);this.bubble(t,150,.07,.26,-.4)}
  blubb(p=1,k=1){const t=this.c.currentTime+.001,q=p*R(.8,1.25);this.bubble(t,230*q,R(.05,.09),.46*k,R(.7,1.5));this.noise(t,.05,900*q,360*q,.24*k,'lowpass',3,.006)} // Glibber quillt durch eine Masche
  ritz(p=1){const t=this.c.currentTime+.001,q=p*R(.88,1.12);this.noise(t,.045,2500*q,1500*q,1.6,'bandpass',1.3,.002);this.bubble(t,420*q,.03,.22,-.3)} // Kamm durch Seife
  seifeSchnitt(p=1){const t=this.c.currentTime+.001,q=p*R(.9,1.1);this.noise(t,.075,1500*q,620*q,1.4,'bandpass',1,.003);for(let i=0;i<4;i++)this.noise(t+R(0,.05),R(.004,.010),R(2600,4600)*q,2000*q,R(.5,1.1),'bandpass',1.4,.0005);this.bubble(t,190*q,.06,.26,-.35)}
  wuerfel(n=1){const t=this.c.currentTime+.001;n=Math.min(5,n);for(let i=0;i<n;i++){const u=t+R(0,.028),q=R(.75,1.45),g=R(.3,1);this.bubble(u,760*q,.026,.30*g,-.35);this.noise(u,.008,2300*q,1500*q,1.1*g,'bandpass',1.6,.0005)}} // Würfel prasseln
  paillette(n=1){ // Pailletten klappen um: feines, helles Rascheln
    const t=this.c.currentTime+.001;n=Math.min(6,1+n*.35|0);for(let i=0;i<n;i++){const u=t+R(0,.022),q=R(.75,1.4);this.noise(u,R(.006,.014),5200*q,3400*q,R(.5,1.25),'bandpass',1.5,.0008);if(Math.random()<.45)this.bubble(u,2100*q,.014,.045,-.12)}
  }
  perle(v,auf,dt){ // glatte, nasse Perlen klickern aneinander
    this.pe=Math.min(5,(this.pe||0)+v*dt*46+Math.min(3,auf*.6));const t=this.c.currentTime+.001;
    while(this.pe>=1){this.pe-=1;const u=t+R(0,.024),q=R(.65,1.6);this.bubble(u,640*q,R(.018,.036),R(.10,.26),R(.15,.6));this.noise(u,.006,2600*q,1700*q,R(.15,.5),'bandpass',2,.0006)}
  }
  dumpf(k=1){const t=this.c.currentTime+.002;this.bubble(t,120*R(.9,1.1),.13,.5*k,-.5);this.noise(t,.2,1100,300,.34*k,'lowpass',1,.004)}
  sand(v,dt){ // feines Rieseln beim Schneiden und Kneten
    if(!this.sg){const c=this.c,s=c.createBufferSource();s.buffer=this.nb;s.loop=true;this.sf=c.createBiquadFilter();this.sf.type='bandpass';this.sf.Q.value=.7;this.sg=c.createGain();this.sg.gain.value=0;s.connect(this.sf);this.sf.connect(this.sg);this.sg.connect(this.bus);s.start()}
    const t=this.c.currentTime;this.sg.gain.setTargetAtTime(v*.34,t,.03);this.sf.frequency.setTargetAtTime(1500+v*1500,t,.05);this.crunch(v*1.1,dt);
  }
  ruhe(){this.knead(0,0);if(this.sg)this.sg.gain.setTargetAtTime(0,this.c.currentTime,.03)}
  pop(p=1){ // Pop-it und Luftblasen
    const t=this.c.currentTime+.001,q=p*R(.97,1.03);
    this.noise(t,.018,5200,2600,.2,'bandpass',.8,.001);
    this.bubble(t,310*q,.075,.36,1.5);this.bubble(t+.004,125*q,.06,.3,-.35);
  }
  chime(){ // geschafft
    const t=this.c.currentTime+.12;[523,659,784,1047,1319].forEach((f,i)=>{this.bubble(t+i*.085,f,.5,.11,.001);this.bubble(t+i*.085,f*3,.16,.018,.001)});
  }
  whoosh(){this.noise(this.c.currentTime+.002,.4,300,1300,.16,'bandpass',.9,.16)}
  squelch(){ // Finger in den Schleim
    const t=this.c.currentTime+.002,p=R(.8,1.15);
    this.bubble(t,115*p,.13,.36,-.4);this.noise(t,.24,900*p,210*p,.32,'lowpass',4);
    for(let i=0;i<7;i++)this.bubble(t+R(.02,.2),R(180,620)*p,R(.03,.07),R(.05,.12),R(.3,1.1));
  }
  suck(){ // Finger wieder heraus
    const t=this.c.currentTime+.002,p=R(.85,1.2);
    this.noise(t,.17,260*p,1300*p,.24,'bandpass',3,.1);this.bubble(t+.12,240*p,.08,.32,1.8);
  }
  crunch(speed,dt){ // Schaumperlen knistern
    this.cr=(this.cr||0)+speed*dt*42;const t=this.c.currentTime;
    while(this.cr>1){this.cr-=R(.5,1.5);const f=R(1800,4800);this.noise(t+R(0,.03),R(.008,.02),f,f*.7,R(.3,.9)*(.4+speed),'bandpass',2,.001)}
  }
  knead(speed,dt){ // speed 0..1
    const t=this.c.currentTime;
    this.kg.gain.setTargetAtTime(speed*.3,t,.04);this.kf.frequency.setTargetAtTime(260+speed*800,t,.06);
    this.acc+=speed*dt*34;
    while(this.acc>1){this.acc-=R(.6,1.4);this.bubble(t+R(0,.03),R(240,950),R(.02,.05),R(.03,.09)*(.4+speed),R(.1,.9))}
  }
}
