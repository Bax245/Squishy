// Echte Softbody-Physik: Figur steckt in einem Gitter aus Tetraedern (XPBD, Neo-Hooke: formstabil + volumentreu).
// Das verschobene Gitter wird geglättet und als Feld an die Grafikkarte gegeben.
export class Koerper{
  constructor(pos,{h=.2,weich=1/42,vol=1/900,daempf=2.2,liegt=0,reich=1.3,haft=0}={}){this.haft=haft;this.reich=reich;this.liegt=liegt; // reich: wie tief ein Finger wirkt. // liegt: flache Körper bleiben auch einseitig auf dem Tisch
   
    this.h=h;this.cd=weich;this.cv=vol;this.daempf=daempf;
    const lo=[9,9,9],hi=[-9,-9,-9];for(let i=0;i<pos.length;i++){const a=i%3;lo[a]=Math.min(lo[a],pos[i]);hi[a]=Math.max(hi[a],pos[i])}
    this.lo=lo.map(v=>v-h*2.02);const n=this.n=lo.map((v,a)=>Math.ceil((hi[a]-this.lo[a])/h)+4),[nx,ny,nz]=n,N=nx*ny*nz,id=(i,j,k)=>i+nx*(j+ny*k);
    // belegte Zellen: Oberfläche + Inneres
    const c=new Uint8Array(N);for(let i=0;i<pos.length;i+=3)c[id(...[0,1,2].map(a=>Math.floor((pos[i+a]-this.lo[a])/h)))]=1;
    const st=[0];c[0]=2;while(st.length){const q=st.pop(),i=q%nx,j=(q/nx|0)%ny,k=q/nx/ny|0;for(const[a,b,d]of[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const u=i+a,v=j+b,w=k+d;if(u<0||v<0||w<0||u>=nx-1||v>=ny-1||w>=nz-1)continue;const m=id(u,v,w);if(!c[m]){c[m]=2;st.push(m)}}}
    const map=this.map=new Int32Array(N).fill(-1),node=[],zellen=[];
    for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++)if(c[id(i,j,k)]!==2){zellen.push([i,j,k]);for(let m=0;m<8;m++){const q=id(i+(m&1),j+(m>>1&1),k+(m>>2));if(map[q]<0){map[q]=node.length;node.push(q)}}}
    const M=this.M=node.length;this.node=node;const R=this.R=new Float32Array(M*3);node.forEach((q,m)=>{R[m*3]=this.lo[0]+h*(q%nx);R[m*3+1]=this.lo[1]+h*((q/nx|0)%ny);R[m*3+2]=this.lo[2]+h*(q/nx/ny|0)});
    this.X=R.slice();this.P=R.slice();this.V=new Float32Array(M*3);const mass=new Float32Array(M),T=[];
    for(let i=zellen.length-1;i>0;i--){const j=(i*7919+13)%(i+1);[zellen[i],zellen[j]]=[zellen[j],zellen[i]]}
    for(const[i,j,k]of zellen){const g=(a,b,d)=>map[id(i+a,j+b,k+d)];
      const t=(i+j+k)&1?[[0,0,0,1,0,0,0,1,0,0,0,1],[1,1,0,0,1,0,1,0,0,1,1,1],[1,0,1,0,0,1,1,1,1,1,0,0],[0,1,1,1,1,1,0,0,1,0,1,0],[1,0,0,0,1,0,0,0,1,1,1,1]]
        :[[1,0,0,1,1,0,0,0,0,1,0,1],[0,1,0,0,0,0,1,1,0,0,1,1],[0,0,1,1,0,1,0,1,1,0,0,0],[1,1,1,0,1,1,1,0,1,1,1,0],[0,0,0,1,1,0,0,1,1,1,0,1]];
      for(const e of t){let v=[0,3,6,9].map(o=>g(e[o],e[o+1],e[o+2]));const A=(a,b)=>[0,1,2].map(q=>R[a*3+q]-R[b*3+q]);let a=A(v[1],v[0]),b=A(v[2],v[0]),d=A(v[3],v[0]);
        const det=(a,b,d)=>a[0]*(b[1]*d[2]-b[2]*d[1])-b[0]*(a[1]*d[2]-a[2]*d[1])+d[0]*(a[1]*b[2]-a[2]*b[1]);let D=det(a,b,d);if(D<0){[v[2],v[3]]=[v[3],v[2]];[b,d]=[d,b];D=-D}
        const x=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],r0=x(b,d),r1=x(d,a),r2=x(a,b);T.push({v,Q:[...r0,...r1,...r2].map(z=>z/D),V:D/6});for(const m of v)mass[m]+=D/24}}
    this.nt=T.length;this.TI=Int32Array.from(T.flatMap(t=>t.v.map(v=>v*3)));this.TQ=Float32Array.from(T.flatMap(t=>t.Q));this.TV=Float32Array.from(T,t=>1/t.V);this.W=Float32Array.from(mass,m=>1/m);this.m=mass;
    this.mt=mass.reduce((a,b)=>a+b,0);this.cy=0;for(let i=0;i<M;i++)this.cy+=R[i*3+1]*mass[i]/this.mt;
    // Nachbarn (für innere Reibung) und Fortsetzung des Feldes nach außen
    const nb=[];node.forEach((q,m)=>{for(const o of[1,nx,nx*ny]){const r=map[q+o];if(r>=0)nb.push(m*3,r*3)}});this.nb=Int32Array.from(nb);
    this.D=new Float32Array(N*3);const lvl=new Int8Array(N).fill(-1);node.forEach(q=>lvl[q]=0);this.aus=[];
    for(let L=1;L<4;L++)for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const q=id(i,j,k);if(lvl[q]>=0)continue;const s=[];for(let c=-1;c<2;c++)for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const u=i+a,v=j+b,w=k+c;if(u<0||v<0||w<0||u>=nx||v>=ny||w>=nz)continue;const r=id(u,v,w);if(lvl[r]>=0&&lvl[r]<L)s.push(r*3)}if(s.length){lvl[q]=L;this.aus.push([q*3,s])}}
    this.fn=n.map(v=>2*v-1);const[fx,fy,fz]=this.fn;this.A1=new Float32Array(fx*ny*nz*3);this.A2=new Float32Array(fx*fy*nz*3);this.F=new Float32Array(fx*fy*fz*3);
    this.finger=[];this.feld();
  }
  loese(dt){
    const{X,W,TI,TQ,TV,nt,cd,cv}=this,ad=cd/(dt*dt),av=cv/(dt*dt),g=cv/cd;
    for(let t=0;t<nt;t++){
      const o=t*4,q=t*9,i0=TI[o],i1=TI[o+1],i2=TI[o+2],i3=TI[o+3],w0=W[i0/3],w1=W[i1/3],w2=W[i2/3],w3=W[i3/3];
      const Q0=TQ[q],Q1=TQ[q+1],Q2=TQ[q+2],Q3=TQ[q+3],Q4=TQ[q+4],Q5=TQ[q+5],Q6=TQ[q+6],Q7=TQ[q+7],Q8=TQ[q+8];
      for(let s=0;s<2;s++){
        const x0=X[i0],y0=X[i0+1],z0=X[i0+2],ax=X[i1]-x0,ay=X[i1+1]-y0,az=X[i1+2]-z0,bx=X[i2]-x0,by=X[i2+1]-y0,bz=X[i2+2]-z0,cx=X[i3]-x0,cy=X[i3+1]-y0,cz=X[i3+2]-z0;
        const f0=ax*Q0+bx*Q3+cx*Q6,f1=ay*Q0+by*Q3+cy*Q6,f2=az*Q0+bz*Q3+cz*Q6,g0=ax*Q1+bx*Q4+cx*Q7,g1=ay*Q1+by*Q4+cy*Q7,g2=az*Q1+bz*Q4+cz*Q7,h0=ax*Q2+bx*Q5+cx*Q8,h1=ay*Q2+by*Q5+cy*Q8,h2=az*Q2+bz*Q5+cz*Q8;
        let C,al,A0,A1,A2,B0,B1,B2,C0,C1,C2;
        if(s===0){C=Math.sqrt(f0*f0+f1*f1+f2*f2+g0*g0+g1*g1+g2*g2+h0*h0+h1*h1+h2*h2);if(C<1e-6)continue;const r=1/C;A0=f0*r;A1=f1*r;A2=f2*r;B0=g0*r;B1=g1*r;B2=g2*r;C0=h0*r;C1=h1*r;C2=h2*r;al=ad*TV[t]}
        else{A0=g1*h2-g2*h1;A1=g2*h0-g0*h2;A2=g0*h1-g1*h0;B0=h1*f2-h2*f1;B1=h2*f0-h0*f2;B2=h0*f1-h1*f0;C0=f1*g2-f2*g1;C1=f2*g0-f0*g2;C2=f0*g1-f1*g0;C=f0*A0+f1*A1+f2*A2-1-g;al=av*TV[t]}
        const px=A0*Q0+B0*Q1+C0*Q2,py=A1*Q0+B1*Q1+C1*Q2,pz=A2*Q0+B2*Q1+C2*Q2,qx=A0*Q3+B0*Q4+C0*Q5,qy=A1*Q3+B1*Q4+C1*Q5,qz=A2*Q3+B2*Q4+C2*Q5,rx=A0*Q6+B0*Q7+C0*Q8,ry=A1*Q6+B1*Q7+C1*Q8,rz=A2*Q6+B2*Q7+C2*Q8,sx=-px-qx-rx,sy=-py-qy-ry,sz=-pz-qz-rz;
        const w=w0*(sx*sx+sy*sy+sz*sz)+w1*(px*px+py*py+pz*pz)+w2*(qx*qx+qy*qy+qz*qz)+w3*(rx*rx+ry*ry+rz*rz);if(w<1e-12)continue;const l=-C/(w+al);
        X[i0]+=sx*l*w0;X[i0+1]+=sy*l*w0;X[i0+2]+=sz*l*w0;X[i1]+=px*l*w1;X[i1+1]+=py*l*w1;X[i1+2]+=pz*l*w1;X[i2]+=qx*l*w2;X[i2+1]+=qy*l*w2;X[i2+2]+=qz*l*w2;X[i3]+=rx*l*w3;X[i3+1]+=ry*l*w3;X[i3+2]+=rz*l*w3;
      }}
  }
  // f: {c:[Spitze], d:[Richtung nach außen], r, on, griff:[{i,w,x,y,z}], zug:[x,y,z], tief}
  greifen(f,p,rad=.5){f.griff=[];const{X,M}=this;for(let i=0;i<M;i++){const a=X[i*3],b=X[i*3+1],c=X[i*3+2],e=((a-p[0])**2+(b-p[1])**2+(c-p[2])**2)/(rad*rad);if(e<2.2)f.griff.push({i:i*3,w:Math.exp(-e*1.6),x:a,y:b,z:c})}}
  step(dt,sub=7){
    if(this.leer>1.1&&!this.finger.length){ // Ruhephase: sanft exakt in die Grundform, ohne Physik
      const k=1-Math.exp(-dt*7),{X,R,V}=this;for(let i=0;i<X.length;i++)X[i]+=(R[i]-X[i])*k;V.fill(0);return}
    const{X,P,V,R,M,m}=this,h=dt/sub;let com=0,a0=0;for(let i=0;i<M;i++)com+=X[i*3+1]*m[i];com=com/this.mt-this.cy;const g=34*Math.max(0,Math.min(1,com/.06));
    for(let s=0;s<sub;s++){
      for(let i=0;i<M*3;i+=3){V[i+1]-=g*h;if(this.liegt){const l=X[i+1]-R[i+1];if(l>0)V[i+1]-=this.liegt*Math.min(1,l/.08)*Math.exp(-3*Math.max(0,R[i+1]))*h}const heim=6+(a0=R[i+1]>0?R[i+1]:0,20*Math.exp(-a0*3.2)+this.haft*Math.exp(-a0*7));for(let a=0;a<3;a++){V[i+a]+=(R[i+a]-X[i+a])*heim*h;P[i+a]=X[i+a];X[i+a]+=V[i+a]*h}}
      this.loese(h);
      for(const f of this.finger){
        if(f.on){const k=1-Math.pow(.0009,h*18);for(const q of f.griff){const w=q.w*k,t=f.tief*.42;X[q.i]+=(q.x+f.zug[0]-f.d[0]*t-X[q.i])*w;X[q.i+1]+=(q.y+f.zug[1]-f.d[1]*t-X[q.i+1])*w;X[q.i+2]+=(q.z+f.zug[2]-f.d[2]*t-X[q.i+2])*w}}
        if(f.r>.01)for(let i=0;i<M*3;i+=3){let x=X[i]-f.c[0],y=X[i+1]-f.c[1],z=X[i+2]-f.c[2];const s=x*f.d[0]+y*f.d[1]+z*f.d[2];x-=f.d[0]*s;y-=f.d[1]*s;z-=f.d[2]*s;const r=(x*x+y*y+z*z)/(f.r*f.r);if(r<3.2){const e=s-f.r*(-1+.55*r+.1*r*r);if(e>0&&e<this.reich){const k=Math.min(e,.25)*.16;X[i]-=f.d[0]*k;X[i+1]-=f.d[1]*k;X[i+2]-=f.d[2]*k}}}
      }
      for(let i=0;i<M*3;i+=3){const b=R[i+1]<.05?R[i+1]:.05;if(X[i+1]<b){X[i+1]=b;X[i]+=(P[i]-X[i])*.6;X[i+2]+=(P[i+2]-X[i+2])*.6}
        for(let a=0;a<3;a++){let v=(X[i+a]-P[i+a])/h;V[i+a]=v>14?14:v<-14?-14:v}}
    }
    // innere Reibung: glättet hochfrequentes Zittern, das große Wabbeln bleibt
    const k=Math.min(.45,dt*7),nb=this.nb;for(let e=0;e<nb.length;e+=2)for(let a=0;a<3;a++){const d=(V[nb[e+1]+a]-V[nb[e]+a])*k*.33;V[nb[e]+a]+=d;V[nb[e+1]+a]-=d}
    const q=Math.exp(-this.daempf*dt);for(let i=0;i<M*3;i++)V[i]*=q;
    this.entknicken(dt);
  }
  umgestuelpt(){ // Tetraeder, die auf links gedreht sind
    const{X,TI,nt}=this,l=[];for(let t=0;t<nt;t++){const a=TI[t*4],b=TI[t*4+1],c=TI[t*4+2],d=TI[t*4+3],x=X[a],y=X[a+1],z=X[a+2],p=X[b]-x,q=X[b+1]-y,r=X[b+2]-z,u=X[c]-x,v=X[c+1]-y,w=X[c+2]-z,e=X[d]-x,f=X[d+1]-y,g=X[d+2]-z;if(p*(v*g-w*f)-u*(q*g-r*f)+e*(q*w-r*v)<0)l.push(t)}return l}
  entknicken(dt){ // eingeknickte Stellen lösen; ohne Finger kehrt am Ende alles exakt in die Grundform zurück
    const{X,R,V,TI,M}=this,zieh=(i,k)=>{for(let a=0;a<3;a++){X[i+a]+=(R[i+a]-X[i+a])*k;V[i+a]*=1-k}};
    this.leer=this.finger.length?0:(this.leer||0)+dt;
    if(this.leer>.05){const k=1-Math.exp(-dt*9);for(const t of this.umgestuelpt())for(let m=0;m<4;m++)zieh(TI[t*4+m],k)}
    const u=Math.min(1,Math.max(0,(this.leer-.7)/.8));if(u>0){const k=1-Math.exp(-dt*7*u);for(let i=0;i<M*3;i+=3)zieh(i,k)}}
  feld(){ // Verschiebung -> doppelt feines, geglättetes Feld (kubische B-Spline-Verfeinerung)
    const{D,X,R,node,M,n:[nx,ny,nz],fn:[fx,fy,fz],A1,A2,F}=this;for(let m=0;m<M;m++){const q=node[m]*3;D[q]=X[m*3]-R[m*3];D[q+1]=X[m*3+1]-R[m*3+1];D[q+2]=X[m*3+2]-R[m*3+2]}
    for(const[q,s]of this.aus){let a=0,b=0,c=0;for(const r of s){a+=D[r];b+=D[r+1];c+=D[r+2]}const l=1/s.length;D[q]=a*l;D[q+1]=b*l;D[q+2]=c*l}
    const ax=(S,Z,n,vor,nach,st)=>{ // entlang einer Achse
      for(let o=0;o<nach;o++)for(let i=0;i<vor;i++){const s=(i+vor*n*o)*3,z=(i+vor*(2*n-1)*o)*3,d=vor*3;for(let j=0;j<n;j++){const p=s+j*d,l=j?p-d:p,r=j<n-1?p+d:p,t=z+2*j*d;for(let a=0;a<3;a++){Z[t+a]=S[p+a]*.75+(S[l+a]+S[r+a])*.125;if(j<n-1)Z[t+d+a]=(S[p+a]+S[r+a])*.5}}}};
    ax(D,A1,nx,1,ny*nz);ax(A1,A2,ny,fx,nz);ax(A2,F,nz,fx*fy,1);
  }
  probe(x,y,z,o){const{F,fn:[fx,fy,fz],lo}=this,s=2/this.h;let a=(x-lo[0])*s,b=(y-lo[1])*s,c=(z-lo[2])*s;a=Math.max(0,Math.min(fx-1.001,a));b=Math.max(0,Math.min(fy-1.001,b));c=Math.max(0,Math.min(fz-1.001,c));const i=a|0,j=b|0,k=c|0,u=a-i,v=b-j,w=c-k;o[0]=x;o[1]=y;o[2]=z;
    for(let m=0;m<8;m++){const g=(m&1?u:1-u)*(m&2?v:1-v)*(m&4?w:1-w),q=(i+(m&1)+fx*(j+(m>>1&1)+fy*(k+(m>>2))))*3;o[0]+=g*F[q];o[1]+=g*F[q+1];o[2]+=g*F[q+2]}return o}
  stoss(x,y,z,f=1){this.leer=0;const{V,R,M}=this;for(let i=0;i<M*3;i+=3){const h=R[i+1]*f;V[i]+=x*h;V[i+1]+=y*h;V[i+2]+=z*h}}
  ruhe(){this.X.set(this.R);this.V.fill(0);this.finger.length=0;this.feld()}
}
