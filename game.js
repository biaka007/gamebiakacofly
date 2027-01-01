// Simulación: aviones, IA, armas, efectos y partida.
const CAMO=[[[.34,.41,.45],[.165,.20,.22],[.47,.51,.52],[.02,.05,.13]],[[.37,.25,.16],[.165,.108,.074],[.50,.40,.30],[.30,.045,.015]]];
const NAMES=['Halcón','Cobra','Tormenta','Lince','Cuervo','Rayo','Jaguar','Víbora','Cóndor','Puma','Trueno','Búho'];
const R=Math.random,FW=[0,0,-1];
const G={planes:[],bul:[],msl:[],flr:[],par:[],trails:[],deb:[],sc:[0,0],tl:300,goal:5,phase:'menu',me:null,feed:[],size:1,lvl:1,online:false,t:0,shake:0,hurt:0,hit:0,fx:1};
const center=[4000,-3000]; const ARENA=9500;
let evOut=()=>{}; // red: emite eventos
function mkPlane(slot,team,name,bot,local){return{slot,team,name,bot,local,p:[0,4000,0],q:[0,0,0,1],v:[0,0,0],spd:240,thr:.7,ab:0,w:[0,0,0],inp:{p:0,r:0,y:0,thr:.7,ab:0,brk:0,gun:0},hp:100,alive:true,rt:0,heat:0,oh:0,gt:0,ms:[0,0,0,0],fl:3,flT:0,flC:0,lock:null,lt:0,kills:0,deaths:0,g:1,last:null,lastT:0,ai:{t:0,m:'',tgt:null,j:[0,0,0]},abv:0,tw:[null,null],vis:true,dt:0}}
function spawn(p){const s=p.team?-1:1,k=(p.slot>>1);const alt=Math.max(G.alt,surf(center[0]+s*4300,center[1])+700);p.p=[center[0]+s*4300+(k%2)*160*s,alt+(k%3)*120,center[1]+(k-(G.size-1)/2)*340];p.q=Q.look([-s,0,0]);p.v=V.mul([-s,0,0],270);p.spd=270;p.w=[0,0,0];p.hp=100;p.alive=true;p.heat=0;p.oh=0;p.ms=[0,0,0,0];p.fl=3;p.lock=null;p.lt=0;p.last=null;p.inv=2.5;p.tw=[null,null];p.vis=true;p.smk=null}
const fwd=p=>Q.rot(p.q,FW),alivE=p=>p&&p.alive;
const enemies=p=>G.planes.filter(o=>o.team!=p.team&&o.alive);
function leadPoint(p,o,sp){let t=V.dist(p.p,o.p)/sp;for(let i=0;i<3;i++){const q=V.mad(o.p,V.sub(o.v,p.v),t);t=V.dist(p.p,q)/sp}return V.mad(o.p,V.sub(o.v,p.v),t)}
// ---------- física de vuelo ----------
function fly(p,dt){const i=p.inp,f=fwd(p);p.thr+=(i.thr-p.thr)*Math.min(1,dt*2);p.ab+=((i.ab?1:0)-p.ab)*Math.min(1,dt*3.5);
 const acc=p.thr*40+p.ab*34-.00036*p.spd*p.spd-Math.abs(p.w[0])*p.spd*.052-11*f[1]-(i.brk?48:0);p.spd=clamp(p.spd+acc*dt,70,520);
 const ef=clamp(p.spd/190,.25,1)*(p.spd>270?mix(1,.66,(p.spd-270)/250):1);const tw=[clamp(i.p,-.55,1)*1.12*ef,-i.y*.28*ef,-i.r*3.5*clamp(ef,.4,1)];const k=[5,3,6.5];
 for(let a=0;a<3;a++)p.w[a]+=(tw[a]-p.w[a])*Math.min(1,dt*k[a]);
 let q=p.q;const an=Math.hypot(...p.w)*dt;if(an>1e-6)q=Q.mul(q,Q.ax(V.norm(p.w),an));
 if(p.spd<115){const s=(115-p.spd)/115*1.4*dt;const ax=V.cross(f,[0,-1,0]);if(V.len(ax)>.05)q=Q.mul(Q.ax(V.norm(ax),s),q)}
 p.q=Q.norm(q);const nf=fwd(p);const vd=V.norm(V.lerp(V.norm(p.v),nf,Math.min(1,dt*3.6)));p.v=V.mul(vd,p.spd);p.p=V.mad(p.p,p.v,dt);
 p.g+=((1+p.w[0]*p.spd/9.8*.32)-p.g)*Math.min(1,dt*6)}
function steer(p,dir,k=1,lvl=1){const l=Q.rot(Q.conj(p.q),dir),i=p.inp;const an=Math.acos(clamp(-l[2],-1,1));const r=Math.atan2(l[0],l[1]);const rt=Q.rot(p.q,[1,0,0]),u=Q.rot(p.q,[0,1,0]);
 if(an<.10){const bank=Math.atan2(-rt[1],u[1]);i.p=clamp(l[1]*7*k,-1,1);i.y=clamp(l[0]*8,-1,1);i.r=clamp(l[0]*7-bank*.35*lvl,-1,1)}
 else{i.r=clamp(r*1.7,-1,1);i.p=clamp(an*2.6*k,0,1)*Math.max(.05,Math.cos(r));i.y=clamp(l[0]*1.5,-1,1)}}
// ---------- IA ----------
const LV=[{n:'Recluta',aim:.055,turn:.62,rea:1.4,gun:650,ms:12,fl:.3},{n:'Piloto',aim:.026,turn:.84,rea:.7,gun:950,ms:7,fl:.65},{n:'As',aim:.011,turn:1,rea:.3,gun:1250,ms:4,fl:.93}];
function think(p,dt){const a=p.ai,L=p.team==(G.me?G.me.team:0)&&!G.online?LV[1]:LV[G.lvl],i=p.inp;a.t-=dt;a.mt=(a.mt??R()*L.ms+7)-dt;i.gun=0;i.brk=0;const f=fwd(p);
 if(a.t<=0){a.t=.5+R()*.5;const E=enemies(p);let b=null,bs=1e9;for(const o of E){const d=V.sub(o.p,p.p),D=V.len(d);const bus=G.planes.filter(q=>q!=p&&q.team==p.team&&q.ai.tgt==o).length;const s=D*(1.5-V.dot(V.norm(d),f))+(bus*1800)-(o==a.tgt?700:0);if(s<bs){bs=s;b=o}}a.tgt=b;a.j=[R()-.5,R()-.5,R()-.5].map(x=>x*2*L.aim)}
 const im=G.msl.find(m=>m.tgt==p&&V.dist(m.p,p.p)<2600);if(im){a.see=(a.see||0)+dt}else a.see=0;
 const gh=Math.max(surf(p.p[0]+p.v[0]*1.4,p.p[2]+p.v[2]*1.4),surf(p.p[0]+p.v[0]*3,p.p[2]+p.v[2]*3),cityOn()?0:ground(p.p[0]+p.v[0]*6,p.p[2]+p.v[2]*6),surf(p.p[0],p.p[2]));const cl=p.p[1]-gh,out=Math.hypot(p.p[0]-center[0],p.p[2]-center[1]);
 i.thr=.85;i.ab=p.spd<230?1:0;let dir;
 if(cl<(cityOn()?90:260)+Math.max(0,-p.v[1])*4.2){steer(p,V.norm([f[0]*.6,1,f[2]*.6]),1);i.p=Math.max(i.p,.1);i.ab=1;return}
 if(p.p[1]>8200||out>ARENA*.93){steer(p,V.norm([center[0]-p.p[0],(G.alt-400-p.p[1])*.8,center[1]-p.p[2]]),L.turn);return}
 if(im&&a.see>L.rea){const d=V.norm(V.sub(im.p,p.p));let s=V.norm(V.cross(d,[0,1,0]));if(V.dot(s,f)<0)s=V.mul(s,-1);steer(p,V.norm(V.add(s,[0,Math.sin(G.t*1.3+p.slot)*.7,0])),1);i.ab=1;if(V.dist(im.p,p.p)<1300&&p.flC<=0&&p.fl>0&&!a.fd){a.fd=1;if(R()<L.fl)flare(p)}return}
 if(!im)a.fd=0;
 // evitar choques en el aire
 {let bt=1.7,bd=null;for(const o of G.planes){if(o==p||!o.alive)continue;const d=V.sub(o.p,p.p),v=V.sub(o.v,p.v),vv=V.dot(v,v)||1,t=-V.dot(d,v)/vv;if(t<0||t>bt)continue;const m=V.mad(d,v,t);if(V.len(m)<38){bt=t;bd=m}}if(bd){const l=V.len(bd);let s=l>4?V.mul(bd,-1/l):Q.rot(p.q,[0,1,0]);const u=Q.rot(p.q,[0,1,0]);if(V.dot(s,u)<-.3)s=V.norm(V.add(s,V.mul(u,.9)));steer(p,V.norm(V.add(V.mul(f,.55),s)),1);i.p=Math.max(i.p,.35);return}}
 // enemigo a la cola
 const tail=enemies(p).find(o=>{const d=V.sub(p.p,o.p),D=V.len(d);return D<900&&V.dot(V.norm(d),fwd(o))>.965&&V.dot(V.norm(d),f)>.3});
 if(tail&&G.lvl>0){a.jk=(a.jk||0)-dt;if(a.jk<=0){a.jk=1.4+R()*1.6;const s=R()<.5?-1:1;a.jd=V.norm(V.add(V.add(V.mul(Q.rot(p.q,[1,0,0]),s*1.6),V.mul(f,.35)),[0,R()*1.4-.5,0]))}steer(p,a.jd,L.turn);if(R()<dt*.6)i.brk=1;return}
 const o=a.tgt;if(!o){steer(p,V.norm([center[0]-p.p[0],G.alt-300-p.p[1],center[1]-p.p[2]]),.5);return}
 const d=V.sub(o.p,p.p),D=V.len(d),ld=leadPoint(p,o,1150);dir=V.norm(V.add(V.norm(V.sub(D<1800?ld:o.p,p.p)),a.j));
 if(D<130&&V.dot(V.norm(d),f)>.5){dir=V.norm(V.add(f,V.mul(Q.rot(p.q,[0,1,0]),.8)))}
 if(D>700&&D<2600&&dir[1]>.75&&p.spd<170)dir=V.norm([dir[0],.1,dir[2]]);
 steer(p,dir,L.turn);if(D>2200)i.ab=1;if(D<380&&p.spd>o.spd+25){i.thr=.25;i.ab=0;i.brk=p.spd>o.spd+60?1:0}
 const off=V.dot(V.norm(V.sub(ld,p.p)),f);if(D<L.gun&&off>Math.cos(.035+10/D)&&sees(p.p,o.p))i.gun=1;
 if(a.mt<=0&&D>500&&D<3600&&V.dot(V.norm(d),f)>.92&&!G.msl.some(m=>m.own==p)&&sees(p.p,o.p)){a.mt=L.ms*(.8+R()*.7);launch(p,o)}}
// ---------- armas ----------
let mid=1;
function launch(p,o){const n=p.ms.findIndex(t=>t<=0);if(n<0)return false;p.ms[n]=9;const x=[-5.12,5.12,-3.95,3.95][n];const pos=V.add(p.p,Q.rot(p.q,[x,-.3,1]));const m={id:p.slot*1000+(mid++%1000),own:p,tgt:o||null,p:pos,d:fwd(p),s:p.spd+60,t:0,tr:null};G.msl.push(m);if(p.local)evOut(['m',m.id,p.slot,o?o.slot:-1,...pos.map(q=>+q.toFixed(1)),...m.d.map(q=>+q.toFixed(3)),Math.round(m.s)]);
 if(o==G.me&&o)say(t('MISIL ENEMIGO'),2);snd('msl',pos);return true}
function flare(p,remote){if(!remote){if(p.fl<=0||p.flC>0)return;p.fl--;p.flT=p.flT||9;p.flC=.9;evOut(['f',p.slot])}
 for(let i=0;i<8;i++){const s=i%2?1:-1;G.flr.push({p:V.add(p.p,Q.rot(p.q,[s*.8,-.6,3])),v:V.add(V.mul(p.v,.72),Q.rot(p.q,[s*(18+i*7),-22-R()*18,20])),t:-i*.07,own:p})}snd('flr',p.p);
 if(p.local)for(const m of G.msl)if(m.tgt==p&&V.dist(m.p,p.p)<2200&&R()<.8){decoy(m);evOut(['d',m.id])}}
function decoy(m){m.dec=G.flr.length?G.flr[G.flr.length-3]:null;m.tgt=null}
function dmg(p,n,by,w){if(!p.alive||p.inv>0)return;p.hp-=n;p.last=by;p.lastT=G.t;p.lw=w;if(p==G.me){G.hurt=Math.min(1,G.hurt+n/45);G.shake=Math.min(1.6,G.shake+n/26);snd('hitme')}if(p.hp<=0)die(p,by,w)}
function die(p,by,w){if(!p.alive)return;p.alive=false;p.hp=0;p.rt=5;p.lw=w;p.deaths++;const b=by||(G.t-p.lastT<9?p.last:null);kill(p,b,w);evOut(['k',p.slot,b?b.slot:-1,w])}
function kill(p,b,w){p.alive=false;p.vis=false;if(b&&b!=p&&b.team!=p.team)b.kills++;if(G.phase=='play'&&(!G.online||Net.isHost()))G.sc[1-p.team]++;boom(p.p,p.v,1);
 G.feed.unshift({a:b&&b!=p?dn(b):'',at:b?b.team:0,b:dn(p),bt:p.team,w,t:G.t});G.feed.length=Math.min(G.feed.length,4);if(b&&b==G.me&&p!=b){say(t('DERRIBADO: {0}',dn(p).toUpperCase()),2.4);G.streak=(G.streak||0)+1;snd('kill')}
 if(p==G.me){G.streak=0;G.dc={p:[...p.p],t:0,v:V.mul(p.v,.35)};G.shake=1.6}}
function guns(p,dt){p.gt-=dt;if(p.oh>0){p.oh-=dt;p.inp.gun=0}p.heat=Math.max(0,p.heat-dt*(p.inp.gun?0:.42));if(!p.inp.gun||!p.alive)return;p.heat+=dt*.27;if(p.heat>1&&p.local){p.oh=2;p.heat=1}
 while(p.gt<=0){p.gt=Math.max(p.gt+.045,-.05);const s=.0028;const d=Q.rot(p.q,V.norm([(R()-.5)*s*2,(R()-.5)*s*2,-1]));G.bul.push({p:V.add(p.p,Q.rot(p.q,[-.9,.3,-3])),v:V.add(V.mul(d,1150),p.v),t:0,own:p,n:G.bul.length%2})}
 if(R()<dt*30)addP({p:V.add(p.p,Q.rot(p.q,[-.95,.3,-2.4])),v:p.v,s:.5,gs:1,c:[1,.6,.25],a:3,k:2,l:.04});if(p==G.me)G.shake=Math.max(G.shake,.13)}
// ---------- efectos ----------
function addP(o){if(G.par.length>900)G.par.shift();o.t=0;o.r=R()*6.28;o.vr=(R()-.5)*.8;o.sd=R()*20;G.par.push(o)}
function sparks(p){for(let i=0;i<4;i++)addP({p:[...p],v:[(R()-.5)*50,(R()-.2)*40,(R()-.5)*50],s:.6,gs:2,c:[1,.75,.4],a:4,k:2,l:.2,gr:1});addP({p:[...p],v:[0,3,0],s:1.5,gs:7,c:[.5,.48,.45],a:.6,k:0,l:.9})}
const HB_=[[0,0,-7],[0,0,0],[0,1.6,6.3],[4.9,0,2.5],[-4.9,0,2.5]];function crash(p){if(!cityOn()||p.p[1]>560)return false;for(const h of HB_)if(City.hit(V.add(p.p,Q.rot(p.q,h)),.4))return true;return false}
function setMap(m){if(!MAPS[m])m='montana';const ch=MAP!=m||!G.alt;MAP=m;center[0]=MAPS[m].c[0];center[1]=MAPS[m].c[1];G.alt=MAPS[m].alt;if(ch)E.setMap(m)}
function boom(p,v,k){const n=k*16|0;addP({p:[...p],v:V.mul(v,.2),s:26*k,gs:40,c:[1,.75,.45],a:5,k:2,l:.35});
 for(let i=0;i<n;i++){const d=V.norm([R()-.5,R()-.5,R()-.5]),s=8+R()*30;addP({p:V.mad(p,d,R()*4*k),v:V.add(V.mul(v,.28+R()*.25),V.mul(d,s*k)),s:(4+R()*5)*k,gs:9*k,c:[1,1,1],a:1,k:1,l:.7+R()*.9,dr:1.4})}
 for(let i=0;i<n;i++){const d=V.norm([R()-.5,R()-.3,R()-.5]);const g=.05+R()*.10;addP({p:V.mad(p,d,R()*5*k),v:V.add(V.mul(v,.25+R()*.3),V.mul(d,(5+R()*20)*k)),s:(5+R()*4)*k,gs:7*k,c:[g,g,g],a:.85,k:0,l:2.6+R()*2.6,dr:1.1,dl:.12})}
 for(let i=0;i<14*k;i++){const d=V.norm([R()-.5,R()-.5,R()-.5]);addP({p:[...p],v:V.add(V.mul(v,.5),V.mul(d,60+R()*120)),s:.7,gs:0,c:[1,.55,.2],a:5,k:2,l:.6+R()*.9,gr:1})}
 if(k>=1)for(let i=0;i<6;i++){const d=V.norm([R()-.5,R()-.35,R()-.5]);const t=trail(0,1.9);G.deb.push({p:[...p],v:V.add(V.mul(v,.55),V.mul(d,30+R()*70)),t:0,l:2+R()*2,tr:t})}
 snd('boom',p,k)}
function trail(kind,life){const t={k:kind,l:life,pts:[],u:0,on:true};G.trails.push(t);return t}
function tpt(t,p,w,a){const n=t.pts,l=n[n.length-1];if(l){const d=V.dist(l.p,p);if(d<(t.st||9))return;t.u+=d;}n.push({p:[...p],w,a,t:0,u:t.u});if(n.length>170)n.shift()}
// ---------- paso ----------
function step(dt){G.t+=dt;
 for(const p of G.planes){p.inv=Math.max(0,(p.inv||0)-dt);p.flC-=dt;if(p.fl<3){p.flT-=dt;if(p.flT<=0){p.fl++;p.flT=9}}for(let i=0;i<4;i++)p.ms[i]=Math.max(0,p.ms[i]-dt);
  if(p.local){if(!p.alive){p.rt-=dt;if(p.rt<=0&&G.phase!='end'){spawn(p);if(p==G.me)G.cut=1}continue}
   if(p.bot||G.auto)think(p,dt);else if(p==G.me)playerInput(p,dt);fly(p,dt);const gh=ground(p.p[0],p.p[2]);if(p.p[1]<gh+3){dmg(p,999,null,'tierra');p.inv=0;if(p.alive)die(p,null,'tierra')}else if(crash(p)){sparks(p.p);die(p,null,'edificio')}
   const o=Math.hypot(p.p[0]-center[0],p.p[2]-center[1]);p.out=o>ARENA||p.p[1]>9500;if(p.out){p.ot=(p.ot||0)+dt;if(p.ot>12)die(p,null,'zona')}else p.ot=0;
   for(const q of G.planes)if(q!=p&&q.alive&&q.slot>p.slot&&V.dist(q.p,p.p)<9&&!p.inv&&!q.inv){dmg(p,999,q,'choque');if(q.local)dmg(q,999,p,'choque')}}
  else Net.predict(p,dt);
  if(p.alive){guns(p,dt);fxPlane(p,dt)}else if(p.tw[0]){p.tw.forEach(t=>t&&(t.on=false));p.tw=[null,null];p.smk&&(p.smk.on=false);p.smk=null}}
 // proyectiles
 for(const b of G.bul){const a=b.p;b.t+=dt;b.p=V.mad(b.p,b.v,dt);if(b.t>1.5){b.dead=1;continue}if(cityOn()&&b.p[1]<560){let h=0;for(let i=1;i<4&&!h;i++){const q=V.lerp(a,b.p,i/3);if(City.hit(q,0)||q[1]<ground(q[0],q[2])){h=1;if(V.dist(q,E.cam)<2500)sparks(V.mad(q,V.norm(b.v),-3))}}if(h){b.dead=1;continue}}const sg=V.sub(b.p,a),L2=V.dot(sg,sg);
  for(const o of G.planes){if(!o.alive||o.team==b.own.team)continue;const w=V.sub(o.p,a),k=clamp(V.dot(w,sg)/L2,0,1),c=V.mad(a,sg,k),r=b.own.bot?5.5:8;if(V.dist(c,o.p)<r){b.dead=1;for(let i=0;i<3;i++)addP({p:V.add(o.p,[(R()-.5)*5,(R()-.5)*2,(R()-.5)*5]),v:V.add(o.v,[(R()-.5)*60,(R()-.5)*60,(R()-.5)*60]),s:.8,gs:3,c:[1,.7,.3],a:4,k:2,l:.18});
    if(b.own.local){const n=b.own.bot?[2,3,4][G.lvl]:6;if(b.own==G.me){G.hit=.18;snd('hit')}if(o.local)dmg(o,n,b.own,'cañón');else{o.pend=(o.pend||0)+n;o.pby=b.own}}break}}}
 G.bul=G.bul.filter(b=>!b.dead);if(G.bul.length>500)G.bul.splice(0,G.bul.length-500);
 for(const m of G.msl){m.t+=dt;m.s=m.t<2.6?Math.min(m.s+430*dt,860):Math.max(m.s-46*dt,260);const T=m.tgt&&m.tgt.alive?m.tgt:null;const tp=T?T.p:m.dec?m.dec.p:null;
  if(tp&&m.t>.25){const tv=T?T.v:m.dec.v,D=V.dist(tp,m.p),tt=Math.min(D/m.s,2.2),aim=V.norm(V.sub(V.mad(tp,tv,tt),m.p));const c=clamp(V.dot(aim,m.d),-1,1),an=Math.acos(c),mx=(m.t>6?.7:1.25)*dt;if(an>1e-4)m.d=V.norm(V.lerp(m.d,aim,Math.min(1,mx/an)));if(c<.05&&m.t>1)m.miss=(m.miss||0)+dt;if(m.miss>.35){m.tgt=null;m.dec=null}
   if(T&&D<Math.max(11,m.s*dt*.7)){m.dead=1;boom(m.p,V.mul(T.v,.8),.42);if(T.local)dmg(T,T==G.me?52:62,m.own,'misil');if(m.own==G.me){G.hit=.4;say(t('IMPACTO'),1)}continue}}
  m.p=V.mad(m.p,m.d,m.s*dt);if(!m.tr){m.tr=trail(0,4.6);m.tr.st=11}if(m.t<3.4)tpt(m.tr,V.mad(m.p,m.d,-1.6),.75,.85);else m.tr.on=false;
  if(m.t>9||m.p[1]<ground(m.p[0],m.p[2])||bhit(m.p,0)){m.dead=1;boom(m.p,[0,0,0],.35)}if(m.dead)m.tr.on=false}
 G.msl=G.msl.filter(m=>{if(m.dead)m.tr.on=false;return!m.dead});
 for(const f of G.flr){f.t+=dt;if(f.t<0)f.p=V.mad(f.p,f.own.v,dt);else{f.v=V.mul(f.v,1-dt*.9);f.v[1]-=14*dt;f.p=V.mad(f.p,f.v,dt);if(!f.tr){f.tr=trail(0,2.2);f.tr.st=6}tpt(f.tr,f.p,.55,.55)}}G.flr=G.flr.filter(f=>f.t<3.2||(f.tr&&(f.tr.on=false)));
 for(const d of G.deb){d.t+=dt;d.v[1]-=20*dt;d.p=V.mad(d.p,d.v,dt);tpt(d.tr,d.p,1.1*(1-d.t/d.l)+.2,.7);if(d.t>d.l)d.tr.on=false}G.deb=G.deb.filter(d=>d.t<d.l);
 for(const p of G.par){p.t+=dt;if(p.dr)p.v=V.mul(p.v,1-Math.min(.9,p.dr*dt));if(p.gr)p.v[1]-=30*dt;p.p=V.mad(p.p,p.v,dt);p.s+=p.gs*dt*(p.k==1?1:Math.exp(-p.t));p.r+=p.vr*dt}G.par=G.par.filter(p=>p.t<p.l);
 for(const t of G.trails){for(const q of t.pts)q.t+=dt;while(t.pts.length&&t.pts[0].t>t.l)t.pts.shift()}G.trails=G.trails.filter(t=>t.on||t.pts.length>1);
 G.shake=Math.max(0,G.shake-dt*1.7);G.hurt=Math.max(0,G.hurt-dt*.8);G.hit=Math.max(0,G.hit-dt);
 if(G.phase=='play'){G.tl=Math.max(0,G.tl-dt);if((!G.online||Net.isHost())&&(G.tl<=0||Math.max(...G.sc)>=G.goal))endMatch()}}
function fxPlane(p,dt){const hiG=p.g>5.2&&p.spd>150;[-1,1].forEach((s,i)=>{if(hiG){if(!p.tw[i]){p.tw[i]=trail(3,1.5);p.tw[i].st=7}tpt(p.tw[i],V.add(p.p,Q.rot(p.q,[s*5.1,.05,3.4])),.11,clamp((p.g-5)/4,0,1)*.6)}else if(p.tw[i]){p.tw[i].on=false;p.tw[i]=null}});
 if(p.g>7&&R()<dt*50)for(const s of[-1,1])addP({p:V.add(p.p,Q.rot(p.q,[s*(1.2+R()*2.4),.45,-.2+R()*2])),v:V.mul(p.v,.93),s:.9,gs:5,c:[1.1,1.1,1.1],a:.13,k:0,l:.16});
 if(p.hp<55){if(!p.smk){p.smk=trail(0,2.8);p.smk.st=8}tpt(p.smk,V.add(p.p,Q.rot(p.q,[0,.3,7.3])),.8+(55-p.hp)*.03,.55);p.fireT=(p.fireT||0)-dt;if(p.fireT<=0){p.fireT=.03;const g=p.hp<28?.03:.12;addP({p:V.add(p.p,Q.rot(p.q,[(R()-.5),.4,6.5])),v:V.mul(p.v,.55),s:1.1,gs:6,c:[g,g,g],a:.6,k:0,l:1.1});if(p.hp<28)addP({p:V.add(p.p,Q.rot(p.q,[(R()-.5),.6,5])),v:V.mul(p.v,.86),s:1,gs:2.5,c:[1,1,1],a:.9,k:1,l:.35})}}else if(p.smk){p.smk.on=false;p.smk=null}}
// ---------- entrada del jugador ----------
const IN={x:0,y:0,gun:0,ab:0,brk:0,msl:0,flr:0,thr:.72,assist:true,inv:false,yaw:0};
function playerInput(p,dt){const i=p.inp,rt=Q.rot(p.q,[1,0,0]),u=Q.rot(p.q,[0,1,0]),f=fwd(p);let x=IN.x,y=IN.y*(IN.inv?-1:1);const cv=v=>Math.sign(v)*Math.abs(v)**1.45;x=cv(x);y=cv(y);i.gun=IN.gun&&p.oh<=0?1:0;i.ab=IN.ab;i.brk=IN.brk;i.thr=IN.thr;i.y=IN.yaw;
 if(IN.assist){const bank=Math.atan2(-rt[1],u[1]),v=1-sst(.62,.93,Math.abs(f[1]));const tb=x*1.42;let e=tb-bank;e=Math.atan2(Math.sin(e),Math.cos(e));const lv=Math.abs(x)>.04?1:(Math.abs(y)>.35?0.12:.55);i.r=clamp(e*1.9*lv*Math.max(v,Math.abs(x)>.04?.35:0),-1,1);const cb=Math.cos(bank);i.p=clamp(y+Math.abs(x)*.78*sst(.35,1.15,Math.abs(bank))*(cb>-.2?1:0),-1,1);i.y=clamp(i.y+x*.5,-1,1)}else{i.r=x;i.p=y}
 // ayuda de puntería suave
 const o=p.lock||nearest(p);if(o){const D=V.dist(o.p,p.p);if(D<1500){const l=Q.rot(Q.conj(p.q),V.norm(V.sub(leadPoint(p,o,1150),p.p)));if(-l[2]>.985){const s=IN.assist?1:.5;i.p=clamp(i.p+l[1]*5.5*s,-1,1);i.y=clamp(i.y+l[0]*9*s,-1,1);if(Math.abs(x)<.25)i.r=clamp(i.r+l[0]*2.2*s,-1,1)}}}
 // fijado de misil
 const b=nearest(p);if(b!=p.cand){p.cand=b;p.lt=0;p.lock=null}if(b&&!sees(p.p,b.p)){p.lt=0;p.lock=null}else if(b){p.lt+=dt;if(p.lt>1.05)p.lock=b}else{p.lt=0;p.lock=null}
 if(IN.msl){IN.msl=0;if(p.lock){if(!launch(p,p.lock))say(t('RECARGANDO'),.8)}else say(t('SIN FIJAR'),.8)}if(IN.flr){IN.flr=0;flare(p)}}
function nearest(p){const f=fwd(p);let b=null,s=.9;for(const o of enemies(p)){const d=V.sub(o.p,p.p),D=V.len(d);if(D>4300)continue;const k=V.dot(V.norm(d),f);if(k<.89)continue;const c=k-D/60000+(o==p.cand?.03:0);if(c>s){s=c;b=o}}return b}
// ---------- partida ----------
function clearFx(){G.bul=[];G.msl=[];G.flr=[];G.par=[];G.trails=[];G.deb=[];G.feed=[]}
const GOAL=[0,3,8,12,16];
function startSolo(size,lvl){G.online=false;G.size=size;G.lvl=lvl;G.goal=GOAL[size];G.sc=[0,0];G.tl=300;clearFx();const nm=NAMES.slice().sort(()=>R()-.5);G.planes=[];for(let i=0;i<size*2;i++){const tm=i%2,pl=mkPlane(i,tm,i==0?(UI.name()||t('Tú')):nm[i],i>0,true);G.planes.push(pl);spawn(pl)}G.me=G.planes[0];begin()}
function begin(){G.phase='play';G.cut=1;G.streak=0;G.me&&(G.me.inp.gun=0);IN.thr=.72;say(t('¡A COMBATIR!'),2);UI.show('game')}
function endMatch(){if(G.phase=='end')return;G.phase='end';UI.end()}
function menuScene(k){G.phase=k?'lobby':'menu';G.online=false;clearFx();G.size=1;G.planes=[mkPlane(0,UI.camo,'',true,true)];const p=G.planes[0];p.p=[center[0],G.alt,center[1]];p.q=Q.look([-1,0,.25]);p.v=V.mul(fwd(p),230);p.spd=230;G.me=null;G.cut=1}
let bannerT=0;function say(s,t){UI.banner(s);bannerT=t}
