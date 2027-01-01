// Matemáticas, mallas (avión y misil), piel y terreno.
const V={add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],
 mad:(a,b,s)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len:a=>Math.hypot(a[0],a[1],a[2]),
 dist:(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},lerp:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]};
const Q={mul:(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]],
 ax:(k,a)=>{const s=Math.sin(a/2);return[k[0]*s,k[1]*s,k[2]*s,Math.cos(a/2)]},norm:q=>{const l=Math.hypot(...q)||1;return q.map(x=>x/l)},conj:q=>[-q[0],-q[1],-q[2],q[3]],
 rot:(q,v)=>{const[x,y,z,w]=q,a=2*(y*v[2]-z*v[1]),b=2*(z*v[0]-x*v[2]),c=2*(x*v[1]-y*v[0]);return[v[0]+w*a+y*c-z*b,v[1]+w*b+z*a-x*c,v[2]+w*c+x*b-y*a]},
 slerp:(a,b,t)=>{let d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3];const s=d<0?-1:1;return Q.norm(a.map((x,i)=>x+(b[i]*s-x)*t))},
 look:(f,up=[0,1,0])=>{const z=V.mul(V.norm(f),-1);let x=V.cross(up,z);if(V.len(x)<1e-4)x=[1,0,0];x=V.norm(x);const y=V.cross(z,x);const m=[x[0],y[0],z[0],x[1],y[1],z[1],x[2],y[2],z[2]];
  const t=m[0]+m[4]+m[8];let q;if(t>0){const s=Math.sqrt(t+1)*2;q=[(m[7]-m[5])/s,(m[2]-m[6])/s,(m[3]-m[1])/s,s/4]}else if(m[0]>m[4]&&m[0]>m[8]){const s=Math.sqrt(1+m[0]-m[4]-m[8])*2;q=[s/4,(m[1]+m[3])/s,(m[2]+m[6])/s,(m[7]-m[5])/s]}
  else if(m[4]>m[8]){const s=Math.sqrt(1+m[4]-m[0]-m[8])*2;q=[(m[1]+m[3])/s,s/4,(m[5]+m[7])/s,(m[2]-m[6])/s]}else{const s=Math.sqrt(1+m[8]-m[0]-m[4])*2;q=[(m[2]+m[6])/s,(m[5]+m[7])/s,s/4,(m[3]-m[1])/s]}return Q.norm(q)}};
const M={mul:(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
 tr:(q,p,s=1)=>{const[x,y,z,w]=q;return new Float32Array([(1-2*(y*y+z*z))*s,2*(x*y+z*w)*s,2*(x*z-y*w)*s,0,2*(x*y-z*w)*s,(1-2*(x*x+z*z))*s,2*(y*z+x*w)*s,0,2*(x*z+y*w)*s,2*(y*z-x*w)*s,(1-2*(x*x+y*y))*s,0,p[0],p[1],p[2],1])},
 view:(q,p)=>{const c=Q.conj(q),t=Q.rot(c,p);return M.tr(c,[-t[0],-t[1],-t[2]])},
 persp:(f,a,n,r)=>{const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0])},
 ortho:(s,n,f)=>new Float32Array([1/s,0,0,0,0,1/s,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1]),
 inv:m=>{const a=m,o=new Float32Array(16),b=[];for(let i=0;i<3;i++)for(let j=i+1;j<4;j++){b.push(a[i]*a[4+j]-a[j]*a[4+i]);b.push(a[8+i]*a[12+j]-a[8+j]*a[12+i])}
  const[b0,b6,b1,b7,b2,b8,b3,b9,b4,b10,b5,b11]=b;let d=b0*b11-b1*b10+b2*b9+b3*b8-b4*b7+b5*b6;d=1/d;
  o[0]=(a[5]*b11-a[6]*b10+a[7]*b9)*d;o[1]=(a[2]*b10-a[1]*b11-a[3]*b9)*d;o[2]=(a[13]*b5-a[14]*b4+a[15]*b3)*d;o[3]=(a[10]*b4-a[9]*b5-a[11]*b3)*d;
  o[4]=(a[6]*b8-a[4]*b11-a[7]*b7)*d;o[5]=(a[0]*b11-a[2]*b8+a[3]*b7)*d;o[6]=(a[14]*b2-a[12]*b5-a[15]*b1)*d;o[7]=(a[8]*b5-a[10]*b2+a[11]*b1)*d;
  o[8]=(a[4]*b10-a[5]*b8+a[7]*b6)*d;o[9]=(a[1]*b8-a[0]*b10-a[3]*b6)*d;o[10]=(a[12]*b4-a[13]*b2+a[15]*b0)*d;o[11]=(a[9]*b2-a[8]*b4-a[11]*b0)*d;
  o[12]=(a[5]*b7-a[4]*b9-a[6]*b6)*d;o[13]=(a[0]*b9-a[1]*b7+a[2]*b6)*d;o[14]=(a[13]*b1-a[12]*b3-a[14]*b0)*d;o[15]=(a[8]*b3-a[9]*b1+a[10]*b0)*d;return o}};
const clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};

class Mesh{constructor(){this.v=[];this.i=[]}
 grid(P,mat,part=0,flip=0,wrap=false){ // P[i][j]; normales suaves por diferencias
  const n=P.length,m=P[0].length,b=this.v.length/8;let sgn=1;
  const N=P.map((r,i)=>r.map((p,j)=>{const a=P[Math.min(i+1,n-1)][j],c=P[Math.max(i-1,0)][j],d=wrap?r[(j+1)%(m-1)]:r[Math.min(j+1,m-1)],e=wrap?r[(j-1+m-1)%(m-1)]:r[Math.max(j-1,0)];
   let k=V.cross(V.sub(a,c),V.sub(d,e));if(V.len(k)<1e-9){const i2=i<n/2?i+1:i-1;const q=P[i2];k=V.cross(V.sub(P[Math.min(i2+1,n-1)][j],P[Math.max(i2-1,0)][j]),V.sub(wrap?q[(j+1)%(m-1)]:q[Math.min(j+1,m-1)],wrap?q[(j-1+m-1)%(m-1)]:q[Math.max(j-1,0)]))}return V.norm(k)}));
  if(flip)sgn=-1;
  P.forEach((r,i)=>r.forEach((p,j)=>{const k=N[i][j];this.v.push(...p,k[0]*sgn,k[1]*sgn,k[2]*sgn,mat,part)}));
  for(let i=0;i<n-1;i++)for(let j=0;j<m-1;j++){const a=b+i*m+j;this.i.push(a,a+m,a+1,a+1,a+m,a+m+1)}}
 // tubo: secciones [z, hw, yTop, yBot, exp]
 loft(S,mat,part=0,inside=0,seg=40){const P=S.map(([z,w,t,b,e=2,x=0])=>{const c=(t+b)/2,h=(t-b)/2,r=[];for(let j=0;j<=seg;j++){const a=j/seg*2*Math.PI,s=Math.sin(a),o=Math.cos(a);
   r.push([x+w*Math.sign(s)*Math.abs(s)**(2/e),c+h*Math.sign(o)*Math.abs(o)**(2/e),z])}return r});this.grid(P,mat,part,inside,true)}
 // ala: secciones {l:[x,y,z] borde ataque, t:[..] borde salida, k espesor}; u = dirección del espesor
 wing(S,u,mat,part=0,c0=0,c1=1,N=12){const pr=c=>2.6*(.2969*Math.sqrt(c)-.126*c-.3516*c*c+.2843*c**3-.1015*c**4)*1.9;
  const mk=s=>S.map(a=>{const r=[];for(let j=0;j<=N;j++){let q=j/N;q=c0+(c1-c0)*(c0==0?q*q*(1.6-.6*q):q);const p=V.lerp(a.l,a.t,q);r.push(V.mad(p,u,s*Math.max(pr(q)*a.k,.004)))}return r});
  const A=mk(1),B=mk(-1),d=V.cross(V.sub(A[A.length-1][0],A[0][0]),V.sub(A[0][N],A[0][0])),f=V.dot(d,u)<0?1:0;
  this.grid(A,mat,part,f);this.grid(B,mat,part,1-f);
  const e=S.length-1;this.quadStrip(A[e],B[e],V.sub(S[e].l,S[0].l),mat,part);if(c0>0||part)this.quadStrip(A[0],B[0],V.sub(S[0].l,S[e].l),mat,part);
  if(c1<1)this.quadStrip(A.map(r=>r[N]),B.map(r=>r[N]),V.sub(S[0].t,S[0].l),mat,part);if(c0>0)this.quadStrip(A.map(r=>r[0]),B.map(r=>r[0]),V.sub(S[0].l,S[0].t),mat,part)}
 quadStrip(A,B,n,mat,part){const k=V.norm(n),b=this.v.length/8;A.forEach((p,i)=>this.v.push(...p,...k,mat,part,...B[i],...k,mat,part));for(let i=0;i<A.length-1;i++){const a=b+i*2;this.i.push(a,a+1,a+2,a+2,a+1,a+3)}}
 disc(z,x,y,r,mat,sz){const b=this.v.length/8;this.v.push(x,y,z,0,0,sz,mat,0);for(let j=0;j<=24;j++){const a=j/24*6.2832;this.v.push(x+Math.sin(a)*r,y+Math.cos(a)*r,z,0,0,sz,mat,0);if(j)this.i.push(b,b+j,b+j+1)}}
 box(c,h,mat){for(const[a,s]of[[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]){const n=[0,0,0];n[a]=s;const u=(a+1)%3,w=(a+2)%3,p=(i,j)=>{const q=[...c];q[a]+=h[a]*s;q[u]+=h[u]*i;q[w]+=h[w]*j;return q};this.quadStrip([p(-1,-1),p(1,-1)],[p(-1,1),p(1,1)],n,mat,0)}}
}
function jetMesh(){const m=new Mesh();
 // fuselaje superior (medidas tomadas de las láminas)
 m.loft([[-7.75,.012,.02,-.004],[-6.95,.02,.03,-.03]],2,0,0,10);
 m.loft([[-6.96,.02,.04,-.02,2],[-6.8,.12,.13,-.11,2],[-6.4,.28,.30,-.20,2],[-5.9,.45,.46,-.27,2],[-5.4,.58,.575,-.31,2.05],[-5.2,.625,.61,-.32,2.1]],1);
 m.loft([[-5.2,.625,.61,-.32,2.1],[-4.8,.70,.70,-.35,2.15],[-4.2,.78,.80,-.37,2.2],[-3.4,.85,.88,-.38,2.3],[-2.6,.89,.96,-.40,2.4],[-1.6,.92,1.06,-.42,2.4],[-.6,.94,1.10,-.45,2.4],[.8,.96,1.09,-.50,2.5],[2.2,.96,1.05,-.52,2.5],[3.6,.95,1.02,-.50,2.4],[4.8,.90,.98,-.42,2.2],[5.7,.80,.94,-.34,2.05],[6.15,.72,.92,-.30,2]],0);
 // toma de aire ventral
 const I=[[-2.75,.80,-.42,-1.00,2.7],[-2.3,.86,-.36,-1.08,2.7],[-1.4,.88,-.30,-1.12,2.6],[0,.88,-.28,-1.12,2.6],[1.6,.86,-.26,-1.10,2.5],[3.0,.82,-.22,-1.00,2.4],[4.2,.78,-.14,-.82,2.2],[5.3,.74,0,-.60,2.1],[6.1,.70,.2,-.36,2]];
 m.loft(I,0);m.loft([[-2.75,.80,-.42,-1.00,2.7],[-2.72,.75,-.46,-.96,2.7],[-1.9,.72,-.48,-.98,2.6],[-.6,.55,-.5,-.95,2.3],[.2,.02,-.7,-.72,2]],4,0,1);
 m.box([0,-.38,-2.2],[.28,.10,.55],0);
 // LERX + plataformas laterales
 for(const s of[1,-1]){const X=(a)=>a.map(q=>({l:[q[0]*s,q[1],q[2]],t:[q[0]*s,q[1],q[3]],k:q[4]}));
  // extensión de borde de ataque
  m.wing(X([[.60,.20,-4.7,3.4,.16],[.78,.17,-3.7,3.4,.15],[.95,.14,-2.95,3.4,.13],[1.2,.12,-1.95,3.35,.10],[1.42,.11,-1.15,3.3,.085],[1.6,.10,-.7,3.3,.075]]),[0,1,0],0,0,0,1,16);
  const W=X([[1.58,.10,-.72,3.3,.075],[2.6,.085,.10,3.3,.058],[3.9,.065,1.12,3.3,.040],[4.92,.05,1.92,3.3,.026]]);
  m.wing(W,[0,1,0],0,0,0,.80,14);m.wing(X([[1.62,.10,-.70,3.3,.075],[3.75,.067,1.0,3.3,.041]]),[0,1,0],0,s<0?3:4,.805,1,4);m.wing(X([[3.78,.067,1.03,3.3,.041],[4.92,.05,1.92,3.3,.026]]),[0,1,0],0,0,.80,1,4);
  // plataforma trasera
  m.wing(X([[.70,.14,2.6,6.9,.12],[1.05,.13,2.9,6.75,.075],[1.30,.12,3.2,6.6,.04]]),[0,1,0],0,0,0,1,12);
  // estabilizadores
  m.wing([{l:[1.33*s,.12,4.4],t:[1.33*s,.12,6.98],k:.05},{l:[2.85*s,-.03,5.72],t:[2.85*s,-.03,6.98],k:.028},{l:[3.18*s,-.06,6.0],t:[3.18*s,-.06,6.62],k:.016}],[0,1,0],0,s<0?1:2);
  // aletas ventrales
  m.wing([{l:[.62*s,-.62,3.15],t:[.60*s,-.50,4.55],k:.03},{l:[.95*s,-1.48,3.72],t:[.93*s,-1.42,4.5],k:.018}],V.norm([1,.38*s,0]),0);
  // riel y luces de punta
  m.loft([[1.55,.02,.09,.03],[1.7,.055,.11,.0],[3.5,.055,.11,.0],[3.62,.02,.08,.03]].map(a=>[a[0],a[1],a[2],a[3],2.6,4.97*s]),0,0,0,12);
  m.box([4.95*s,.06,1.72],[.045,.045,.09],7);
  // pilones y tanques
  m.wing([{l:[3.95*s,.03,1.45],t:[3.95*s,.03,2.95],k:.05},{l:[3.95*s,-.20,1.55],t:[3.95*s,-.20,2.95],k:.05}],[1,0,0],0);
  m.wing([{l:[2.55*s,.04,.35],t:[2.55*s,.04,2.7],k:.07},{l:[2.55*s,-.34,.55],t:[2.55*s,-.34,2.6],k:.07}],[1,0,0],0);
  m.loft([[-1.0,.01,-.58,-.60],[-.6,.13,-.46,-.72],[0,.25,-.34,-.84],[.8,.30,-.29,-.89],[1.7,.30,-.29,-.89],[2.5,.22,-.37,-.81],[3.1,.09,-.50,-.68],[3.35,.01,-.58,-.60]].map(a=>[a[0],a[1],a[2],a[3],2,2.55*s]),0,0,0,20);
 }
 // cabina
 const C=[[-4.55,.02,.76,.70],[-4.3,.20,.97,.60],[-3.9,.34,1.22,.55],[-3.4,.43,1.42,.55],[-2.9,.465,1.505,.55],[-2.4,.46,1.49,.6],[-1.95,.43,1.42,.65],[-1.5,.36,1.31,.7],[-1.0,.24,1.18,.8],[-.6,.08,1.10,.95]];m.loft(C,3,0,0,28);
 for(const s of[1,-1])m.wing([{l:[.36*s,.80,-4.2],t:[.40*s,.88,-1.2],k:.02},{l:[.46*s,.90,-4.0],t:[.45*s,.98,-1.4],k:.015}],[0,1,0],0);
 // deriva y carenado
 m.wing([{l:[0,.95,2.2],t:[0,.95,6.9],k:.17},{l:[0,1.18,3.1],t:[0,1.18,6.95],k:.14},{l:[0,1.48,4.0],t:[0,1.48,6.92],k:.105}],[1,0,0],0);
 const F=[{l:[0,1.48,4.1],t:[0,1.48,6.62],k:.08},{l:[0,2.6,5.18],t:[0,2.6,7.02],k:.055},{l:[0,3.66,6.2],t:[0,3.66,7.42],k:.035}];
 m.wing(F,[1,0,0],0,0,0,.76);m.wing(F,[1,0,0],0,5,.765,1,4);
 m.loft([[6.1,.03,3.72,3.62],[6.3,.055,3.76,3.60],[7.3,.05,3.75,3.61],[7.5,.02,3.7,3.65]],1,0,0,12);
 m.loft([[6.4,.10,1.42,1.14],[7.1,.09,1.40,1.16],[7.22,.02,1.3,1.26]],0,0,0,12);
 // tobera
 m.loft([[5.95,.745,1.05,-.42],[6.3,.72,1.03,-.40],[6.75,.64,.95,-.32],[7.15,.555,.865,-.245]],2);
 m.loft([[7.15,.555,.865,-.245],[7.13,.52,.83,-.21],[6.7,.56,.87,-.25],[6.0,.5,.82,-.18]],4,0,1);m.disc(6.05,0,.32,.52,4,1);
 m.box([0,1.16,1.9],[.02,.09,.16],0);m.box([0,-1.17,.4],[.015,.09,.13],0);m.box([.42,.10,-4.95],[.24,.02,.05],2);m.box([-.42,.10,-4.95],[.24,.02,.05],2);
 m.box([-.86,.30,-1.7],[.03,.05,.22],4); // boca del cañón
 return m}
function mslMesh(){const m=new Mesh(),r=.095;const L=(a,mat)=>m.loft(a.map(([z,q])=>[z,q,q,-q]),mat,0,0,16);
 L([[-1.55,.004],[-1.5,.03],[-1.38,.055],[-1.15,.08],[-.85,r]],6);L([[-.85,r],[1.35,r],[1.4,r*.9]],5);L([[1.4,r*.9],[1.38,r*.7],[1.2,r*.5]],4);m.disc(1.22,0,0,.06,4,1);
 for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,d=[Math.sin(a),Math.cos(a),0],n=[d[1],-d[0],0],p=(q,z)=>[d[0]*q,d[1]*q,z];
  m.wing([{l:p(.08,-1.02),t:p(.08,-.62),k:.018},{l:p(.27,-.66),t:p(.27,-.60),k:.006}],n,6,0,0,1,4);
  m.wing([{l:p(.08,.78),t:p(.08,1.36),k:.018},{l:p(.27,1.05),t:p(.27,1.34),k:.01}],n,5,0,0,1,4)}
 m.box([0,r,-.25],[.03,.02,.08],5);m.box([0,r,.4],[.03,.02,.08],5);return m}

// Piel: R=líneas de panel, G=camuflaje oscuro, B=marcas
function skinCanvas(){const c=document.createElement('canvas');c.width=c.height=2048;const g=c.getContext('2d');g.fillStyle='rgb(255,0,0)';g.fillRect(0,0,2048,2048);
 let sd=7;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;const tx=z=>(z+8)*128,ty=x=>(x+5.5)*128,sy=y=>1408+(3.9-y)*128;
 // camuflaje (suma en G)
 g.globalCompositeOperation='lighter';
 const blob=(x,y,rx,ry)=>{g.save();g.translate(x,y);g.scale(rx,ry);const k=g.createRadialGradient(0,0,.1,0,0,1);k.addColorStop(0,'rgb(0,235,0)');k.addColorStop(1,'rgb(0,0,0)');g.fillStyle=k;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore()};
 g.save();g.beginPath();g.rect(0,0,2048,1408);g.clip();blob(tx(-1.2),ty(0),560,150);blob(tx(2.3),ty(2.6),250,110);blob(tx(2.3),ty(-2.6),250,110);blob(tx(4),ty(0),330,190);blob(tx(5.9),ty(2.2),130,80);blob(tx(5.9),ty(-2.2),130,80);g.restore();
 g.save();g.beginPath();g.rect(0,1408,2048,640);g.clip();blob(tx(5.6),sy(1.9),190,170);blob(tx(-1.2),sy(1.0),560,52);blob(tx(3.4),sy(.9),240,60);g.restore();
 g.globalCompositeOperation='multiply';
 const ln=(p,w=2,a=.55)=>{g.strokeStyle=`rgba(0,255,255,${a})`;g.lineWidth=w;g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.stroke()};
 const riv=(p,q)=>{const L=Math.hypot(q[0]-p[0],q[1]-p[1]);g.fillStyle='rgba(0,255,255,.36)';for(let t=0;t<L;t+=9){g.fillRect(mix(p[0],q[0],t/L)-1,mix(p[1],q[1],t/L)-1,2,2)}};
 const T=(a,w,o)=>{for(const s of[1,-1]){const p=a.map(([x,z])=>[tx(z),ty(x*s)]);ln(p,w,o);for(let i=0;i<p.length-1;i++)riv([p[i][0]+4,p[i][1]+5*s],[p[i+1][0]+4,p[i+1][1]+5*s])}};
 // arriba: fuselaje
 for(const z of[-5.2,-4.7,-1.0,-.4,.2,.75,1.4,2.1,2.7,3.3,3.9,4.5,5.1,5.8])T([[0,z],[.95,z]],z==-5.2?4:2);
 T([[.45,-.9],[.5,5.8]]);T([[.78,-4.6],[.92,-1],[.92,5.8]],2.5);T([[.95,-2.8],[1.5,-.9],[1.5,3.3]]);
 T([[1.6,-.35],[4.9,2.25]],3,.7);T([[1.62,.35],[4.9,2.5]],1.5,.4);T([[1.6,2.48],[3.76,2.84],[3.76,3.3]],5,.95);T([[3.76,2.84],[4.92,3.03]],2,.5);
 for(const x of[2.1,2.6,3.2,3.95,4.45])T([[x,(x-1.6)*.8-.2],[x,2.5+(x-1.6)*.16]],1.6,.42);T([[1.7,1.2],[4.8,2.75]],1.4,.35);
 T([[1.4,5.0],[3.0,6.15]],2);T([[1.4,6.55],[3.1,6.55]],1.6,.45);T([[2.1,5.2],[2.1,6.9]],1.5,.4);
 for(let i=0;i<46;i++){const x=.12+R()*.7,z=-.8+R()*6.2,w=.08+R()*.18,h=.1+R()*.3;T([[x,z],[x+w,z],[x+w,z+h],[x,z+h],[x,z]],1.4,.42)}
 for(let i=0;i<22;i++){const x=1.8+R()*2.8,z=(x-1.6)*.8+.3+R()*(2.0-(x-1.6)*.6);T([[x,z],[x+.16,z],[x+.16,z+.2],[x,z+.2],[x,z]],1.3,.36)}
 // lado
 const Z=(p,w,o)=>ln(p.map(([z,y])=>[tx(z),sy(y)]),w,o);
 for(const z of[-5.2,-4.7,-4.1,-3.3,-2.4,-1.6,-.8,0,.8,1.6,2.4,3.2,4,4.8,5.5])Z([[z,1.1],[z,-1.1]],z==-5.2?4:2);
 Z([[-5.2,.25],[6,.45]],2);Z([[-2.7,-.36],[5,-.2]],4,.85);Z([[-2.6,-.75],[4,-.7]],1.6,.45);
 Z([[4.1,1.55],[6.7,1.55]],3);Z([[5.95,1.5],[7.12,3.6]],5,.95);for(const y of[2.1,2.7,3.25])Z([[4.1+(y-1.48)*.95,y],[6.55+(y-1.48)*.36,y]],1.6,.5);Z([[4.6,1.5],[6.6,3.6]],1.5,.4);
 for(let i=0;i<34;i++){const z=-4.5+R()*9.4,y=-.9+R()*1.6,w=.12+R()*.35,h=.08+R()*.16;Z([[z,y],[z+w,y],[z+w,y+h],[z,y+h],[z,y]],1.3,.4)}
 // manchas de uso
 for(let i=0;i<420;i++){const y=R()*2048,x=R()*2048;g.fillStyle=`rgba(0,255,255,${.02+R()*.05})`;g.fillRect(x,y,30+R()*190,1+R()*4)}
 const st=(x,y,w,h,a)=>{const k=g.createLinearGradient(x,0,x+w,0);k.addColorStop(0,`rgba(0,255,255,${a})`);k.addColorStop(1,'rgba(0,255,255,0)');g.fillStyle=k;g.fillRect(x,y-h/2,w,h)};
 st(tx(-1.6),sy(.3),330,26,.65);for(const x of[-1,1]){st(tx(2.6),ty(x*2.2),90,50,.2);st(tx(5.2),ty(x*.6),160,50,.3)}
 // marcas (B)
 g.globalCompositeOperation='lighter';g.fillStyle='rgb(0,0,255)';g.strokeStyle='rgb(0,0,255)';
 for(const s of[1,-1]){const x=tx(1.75),y=ty(3.15*s);g.lineWidth=7;g.beginPath();g.arc(x,y,42,0,7);g.stroke();g.beginPath();g.moveTo(x-34,y);g.lineTo(x+22,y-26);g.lineTo(x+6,y);g.lineTo(x+22,y+26);g.fill()}
 {const x=tx(-.9),y=sy(.52);g.lineWidth=4;g.beginPath();g.arc(x,y,20,0,7);g.stroke();g.beginPath();g.moveTo(x-15,y);g.lineTo(x+10,y-12);g.lineTo(x+3,y);g.lineTo(x+10,y+12);g.fill()}
 g.save();g.beginPath();g.moveTo(tx(5.75),sy(3.2));g.lineTo(tx(7.35),sy(3.2));g.lineTo(tx(7.42),sy(3.5));g.lineTo(tx(6.05),sy(3.5));g.fill();g.fillRect(tx(5.72),sy(3.08),205,6);g.restore();
 g.save();g.translate(tx(-3.3),sy(.18));g.fillStyle='rgb(0,0,140)';for(let i=0;i<3;i++)g.fillRect(i*13,0,8,22);g.restore();
 return c}

// Terreno periódico (32 km) con pérdida por pendiente, da valles creíbles
const TW=32000,TN=1024;let HF=null;
const hsh=(a,b,c)=>{let h=Math.imul(a+1,374761393)^Math.imul(b+7,668265263)^Math.imul(c+13,2147483629);h=Math.imul(h^h>>>15,2246822519);h=Math.imul(h^h>>>13,3266489917);return(h^h>>>16)>>>0&65535};
function makePerm(seed){let s=seed;const r=()=>(s=(s*48271)%2147483647)/2147483647;const g=new Float32Array(65536*1);for(let i=0;i<65536;i++)g[i]=r()*2-1;return g}
async function makeTerrain(prog){const G=makePerm(4242),H=new Float32Array(TN*TN),out=new Float32Array(TN*TN*4);
 const val=(x,y,f,o)=>{const X=x*f,Y=y*f,i=Math.floor(X),j=Math.floor(Y),u=X-i,v=Y-j,m=q=>((q%f)+f)%f,h=(a,b)=>G[hsh(m(a),m(b),o)];
  const a=h(i,j),b=h(i+1,j),c=h(i,j+1),d=h(i+1,j+1),su=u*u*u*(u*(u*6-15)+10),sv=v*v*v*(v*(v*6-15)+10),du=30*u*u*(u*(u-2)+1),dv=30*v*v*(v*(v-2)+1),k=a-b-c+d;
  VN=a+(b-a)*su+(c-a)*sv+k*su*sv;VX=du*(b-a+k*sv);VY=dv*(c-a+k*su)};let VN=0,VX=0,VY=0;
 for(let y=0;y<TN;y++){for(let x=0;x<TN;x++){const p=x/TN,q=y/TN;
   val(p,q,3,1);const c0=VN;val(p,q,6,2);const c1=VN;val(p,q,13,3);let c=c0*.62+c1*.36+VN*.14;
   val(p,q,5,9);const mm=sst(-.25,.55,VN*.6+c*1.1);
   let a=1,f=9,dx=0,dy=0,h=0,rg=0;for(let o=0;o<6;o++){val(p,q,f,10+o);dx+=VX*a;dy+=VY*a;const e=1/(1+.42*(dx*dx+dy*dy));h+=a*VN*e;rg+=a*(1-Math.abs(VN)*1.9)*e;a*=.5;f*=2}
   const land=c+.10;let z=land*620+h*95*sst(-.15,.3,land)+h*14;z+=mm*sst(.0,.35,land)*(rg*980+260);H[y*TN+x]=z>0?z:z*.55}
  if(y%96==0){prog&&prog(y/TN);await new Promise(r=>setTimeout(r))}}
 const s=2*TW/TN,at=(x,y)=>H[((y+TN)%TN)*TN+((x+TN)%TN)];
 for(let y=0;y<TN;y++)for(let x=0;x<TN;x++){const i=(y*TN+x)*4,h=at(x,y);out[i]=h;out[i+1]=-(at(x+1,y)-at(x-1,y))/s;out[i+2]=-(at(x,y+1)-at(x,y-1))/s;
  out[i+3]=clamp(1+(h-(at(x-3,y)+at(x+3,y)+at(x,y-3)+at(x,y+3))/4)/90,-1,1)}
 HF=H;return out}
function ground(x,z){if(!HF)return 0;const u=(x/TW*TN%TN+TN)%TN-.5,v=(z/TW*TN%TN+TN)%TN-.5,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,A=(p,q)=>HF[((q+TN)%TN)*TN+((p+TN)%TN)];return Math.max(0,mix(mix(A(i,j),A(i+1,j),a),mix(A(i,j+1),A(i+1,j+1),a),b))}
function makeNoise2(){const N=512,o=new Uint8Array(N*N*4),G=makePerm(99);const base=[4,8,20,48];for(let ch=0;ch<4;ch++){const t=new Float32Array(N*N);let mn=0,sq=0;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let a=1,f=base[ch],h=0;for(let k=0;k<4;k++){const X=x/N*f,Y=y/N*f,i=X|0,j=Y|0,u=X-i,v=Y-j,g=(p,q)=>G[hsh(p%f,q%f,ch*31+k)],su=u*u*(3-2*u),sv=v*v*(3-2*v);h+=a*mix(mix(g(i,j),g(i+1,j),su),mix(g(i,j+1),g(i+1,j+1),su),sv);a*=.55;f*=2}t[y*N+x]=h;mn+=h;sq+=h*h}
  mn/=N*N;const sd=Math.sqrt(sq/(N*N)-mn*mn);for(let i=0;i<N*N;i++)o[i*4+ch]=clamp(.5+(t[i]-mn)/sd*.19,0,1)*255}return[o,N]}
