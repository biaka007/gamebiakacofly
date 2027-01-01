// Red: presencia de la sala. Cada quien simula su avión; el anfitrión simula los bots y lleva el marcador.
const Net={room:null,lobby:null,code:'',peers:[],me:'',j:0,seen:{},seq:0,ev:[],wish:null,h:null,state:'off',ros:[],last:0,
 async init(){if(this.state=='wait'||this.state=='ok')return;this.state='wait';UI.rooms();try{const r=window.claude&&claude.use?await claude.use('room'):await WebRoom.open();if(!r)throw 0;this.lobby=r;this.state='ok';r.onPeers(()=>UI.rooms(),()=>{this.lobby=null;this.state='no';UI.rooms()});const c=UI.inv;UI.inv='';if(c)UI.go(c)}catch(e){this.state='no'}UI.rooms()},
 list(){const o=[];if(this.lobby)for(const p of this.lobby.peers()){const g=p.presence&&p.presence.g;if(g&&!p.sameTab&&typeof g.c=='string'&&/^[A-Z0-9]{4}$/.test(g.c)&&Date.now()-p.updatedAt<20000)o.push({c:g.c,s:clamp(g.s|0,1,4),n:g.n|0,h:String(g.h||'').slice(0,14),ph:g.ph})}return o},
 async join(code,size){if(!this.lobby)return;await this.leave();this.code=code;const r=await this.lobby.join('cielo-'+code.toLowerCase());this.room=r;this.peers=[];this.j=size?1:0;this.dk='';this.last=0;this.lb=0;this.seen={};this.ev=[];this.h=null;this.wish=null;this.t0=performance.now();this.created=!!size;G.size=size||1;
  r.onPeers(c=>this.onPeers(c),e=>{UI.banner(t('Se perdió la conexión'));bannerT=3;this.quit()});r.presence({n:UI.name()||'Piloto',j:this.j||null});if(!size)setTimeout(()=>{if(this.room==r)this.turn()},900);this.iv=setInterval(()=>this.tick(),66)},
 async leave(){clearInterval(this.iv);this.lb=0;const r=this.room;this.room=null;this.ros=[];if(this.lobby)this.lobby.presence({g:null}).catch(()=>{});if(r)try{await r.leave()}catch(e){}},
 turn(){this.j=1+Math.max(0,...this.peers.filter(p=>!p.sameTab&&Date.now()-p.updatedAt<6000).map(p=>+(p.presence&&p.presence.j)||0));this.t0=performance.now()-(this.last>0&&this.j>1?0:1000);this.room.presence({j:this.j})},
 quit(){this.leave();UI.toMenu()},
 live(){const n=Date.now();return this.peers.filter(p=>p.kind=='viewer'&&p.presence&&p.presence.j&&(p.sameTab||n-p.updatedAt<6000))},
 host(){const l=this.live();if(!l.length)return null;return l.reduce((a,b)=>(b.presence.j<a.presence.j||(b.presence.j==a.presence.j&&b.peer<a.peer))?b:a)},
 isHost(){const h=this.host();return!!h&&h.sameTab&&performance.now()-this.t0>(this.created?300:2200)},
 onPeers(c){this.peers=c.peers;const me=c.peers.find(p=>p.sameTab);if(me)this.me=me.peer;const H=this.host();
  for(const p of c.updated.concat(c.joined)){if(p.sameTab)continue;const s=p.presence;if(!s)continue;
   if(H&&p.peer==H.peer&&s.h&&typeof s.h=='object')this.applyHost(s.h);
   if(Array.isArray(s.s))for(const a of s.s)this.applyState(a,p.peer,H);
   if(Array.isArray(s.e)){const k=this.seen[p.peer];let m=k||0;for(const e of s.e){if(!Array.isArray(e)||!(e[0]>m))continue;m=e[0];if(k!==undefined)this.event(e.slice(1),p.peer)}this.seen[p.peer]=m}else if(this.seen[p.peer]===undefined)this.seen[p.peer]=0}
  UI.lobby()},
 owns(pl,peer,H){return pl.peer?pl.peer==peer:!!H&&H.peer==peer},
 applyState(a,peer,H){if(!Array.isArray(a)||a.length<14||!a.every(Number.isFinite))return;const p=G.planes[a[0]];if(!p||p.local||!this.owns(p,peer,H))return;const sp=clamp(a[8],0,900);const n={p:[a[1],a[2],a[3]],q:Q.norm([a[4],a[5],a[6],a[7]].map(x=>x/1000)),spd:sp,t:performance.now()};const f=a[10];
  n.v=V.mul(Q.rot(n.q,FW),sp);const al=!!(f&1);if(al&&!p.alive){p.alive=true;p.vis=true;p.p=n.p;p.q=n.q;p.tw=[null,null]}else if(!al&&p.alive&&G.t-(p.dk||-9)>1){p.alive=false;p.vis=false}
  p.net=n;p.thr=a[9]/100;p.inp.gun=f&2?1:0;p.inp.ab=f&4?1:0;p.inp.brk=f&8?1:0;p.inv=f&16?.3:0;p.hp=a[11];p.inp.p=a[12]/100;p.inp.r=a[13]/100;p.w[0]=(a[14]||0)/100;p.w[2]=(a[15]||0)/100},
 predict(p,dt){p.ab+=((p.inp.ab?1:0)-p.ab)*Math.min(1,dt*3.5);const n=p.net;if(!n||!p.alive)return;const a=Math.min((performance.now()-n.t)/1000+.07,.6);const tp=V.mad(n.p,n.v,a);const k=Math.min(1,dt*7);p.p=V.mad(p.p,p.v,dt);if(V.dist(p.p,tp)>400)p.p=tp;p.p=V.lerp(p.p,tp,k);let q=n.q;const w=[p.w[0],0,p.w[2]],an=Math.hypot(...w)*Math.min(a,.25);if(an>1e-4)q=Q.mul(q,Q.ax(V.norm(w),an));p.q=Q.slerp(p.q,q,Math.min(1,dt*10));p.v=V.lerp(p.v,n.v,k);p.spd=n.spd;p.g+=((1+p.w[0]*p.spd/9.8*.32)-p.g)*Math.min(1,dt*6)},
 event(e,peer){const P=i=>G.planes[i];const k=e[0];
  if(k=='m'){const p=P(e[2]);if(!p||p.local||e.length<11||!e.slice(1).every(Number.isFinite))return;const m={id:e[1],own:p,tgt:P(e[3])||null,p:[e[4],e[5],e[6]],d:V.norm([e[7],e[8],e[9]]),s:clamp(e[10],50,900),t:0,tr:null};G.msl.push(m);const n=p.ms.findIndex(t=>t<=0);if(n>=0)p.ms[n]=9;if(m.tgt&&m.tgt==G.me)say(t('MISIL ENEMIGO'),2);snd('msl',m.p)}
  else if(k=='f'){const p=P(e[1]);if(p&&!p.local)flare(p,1)}else if(k=='d'){const m=G.msl.find(m=>m.id==e[1]);if(m)decoy(m)}
  else if(k=='g'){const p=P(e[1]);if(p&&p.local)dmg(p,clamp(+e[2]||0,0,60),P(e[3]),'cañón')}
  else if(k=='k'){const p=P(e[1]);if(p&&!p.local){p.dk=G.t;p.deaths++;kill(p,P(e[2])||null,String(e[3]).slice(0,8))}}},
 emit(e){if(!this.room)return;this.ev.push([++this.seq,...e]);this.et=this.et||[];this.et.push(performance.now());while(this.ev.length>22||(this.et.length&&performance.now()-this.et[0]>2500)){this.ev.shift();this.et.shift()}},
 applyHost(h){this.h=h;const s=clamp(h.md|0,1,4);const ch=G.size!=s;G.size=s;const r=Array.isArray(h.r)?h.r.slice(0,8):[];this.setRoster(r);if(Array.isArray(h.sc))G.sc=[h.sc[0]|0,h.sc[1]|0];if(Number.isFinite(h.tl)&&Math.abs(h.tl-G.tl)>1.5)G.tl=h.tl;G.goal=GOAL[s];G.lvl=clamp(h.lv|0,0,2);if(MAPS[h.mp]&&h.mp!=MAP){setMap(h.mp);if(G.phase=='lobby')menuScene(1)}if(ENV[h.ev]&&E.env!=ENV[h.ev])E.setEnv(h.ev);
  if(h.ph=='play'&&(G.phase!='play'||!G.online))this.start(false);else if(h.ph=='end'&&G.phase=='play')endMatch();else if(h.ph=='lobby'&&G.phase=='end'){G.phase='lobby';UI.show('room')}
  if(Array.isArray(h.kd))h.kd.forEach((k,i)=>{const p=G.planes[i];if(p&&Array.isArray(k)){p.kills=k[0]|0;p.deaths=k[1]|0}})},
 setRoster(r){this.ros=r.map((x,i)=>({peer:typeof x[0]=='string'?x[0]:null,name:String(x[1]||'IA').slice(0,14),team:i%2}));if(G.online&&G.planes.length==this.ros.length)this.own()},
 own(){const h=this.isHost();this.ros.forEach((r,i)=>{const p=G.planes[i];p.peer=r.peer;p.name=r.name;p.bot=!r.peer;const mine=r.peer?r.peer==this.me:h;if(mine&&!p.local){p.local=true;p.net=null;p.w=[0,0,0];if(r.peer){spawn(p);p.kills=p.deaths=0}}else if(!mine)p.local=false;if(r.peer==this.me&&G.me!=p){G.me=p;G.cut=1;IN.thr=.72}})},
 // el anfitrión reparte lugares
 deal(){const n=G.size*2,L=this.live(),old=this.ros.length==n?this.ros:[];const used=new Set(L.map(p=>p.peer));const out=Array.from({length:n},(_,i)=>old[i]&&old[i].peer&&used.has(old[i].peer)?old[i].peer:null);
  for(const p of L){const w=p.presence.w;let i=out.indexOf(p.peer);if(i>=0&&(w===0||w===1)&&i%2!=w&&G.phase!='play'){const k=out.findIndex((x,q)=>!x&&q%2==w);if(k>=0){out[i]=null;out[k]=p.peer;i=k}}if(i<0){const c=[0,1].map(t=>out.filter((x,q)=>x&&q%2==t).length);const pf=c[0]<=c[1]?0:1;let k=out.findIndex((x,q)=>!x&&q%2==pf);if(k<0)k=out.findIndex(x=>!x);if(k>=0)out[k]=p.peer}}
  return out.map((x,i)=>{const p=x&&L.find(q=>q.peer==x);return[x,p?String(p.presence.n||'Piloto').slice(0,14):NAMES[(i*5+3)%NAMES.length]]})},
 start(asHost){G.online=true;clearFx();if(asHost){G.sc=[0,0];G.tl=300;G.goal=GOAL[G.size]}G.me=null;G.planes=this.ros.map((r,i)=>{const p=mkPlane(i,i%2,r.name,!r.peer,false);spawn(p);p.peer=r.peer;return p});this.own();begin()},
 hostStart(){this.setRoster(this.deal());this.start(true);this.tick()},
 tick(){const r=this.room;if(!r)return;const now=performance.now();if(now-this.last>5000&&this.last)this.turn();this.last=now;const H=this.isHost();
  if(H){const d=this.deal();const ks=JSON.stringify(d);if(ks!=this.dk||this.ros.length!=d.length){this.dk=ks;this.setRoster(d);UI.lobby()}const ph=G.online&&(G.phase=='play'||G.phase=='end')?G.phase:'lobby';
   this.hs={ph,md:G.size,r:d,sc:G.sc,tl:Math.round(G.tl),lv:G.lvl,mp:MAP,ev:Object.keys(ENV).find(k=>ENV[k]==E.env),kd:G.online?G.planes.map(p=>[p.kills,p.deaths]):[]};
   if(now-(this.lb||0)>2500){this.lb=now;this.lobby.presence({g:{c:this.code,s:G.size,n:this.live().length,h:UI.name()||'Piloto',ph,k:(this.lk=(this.lk||0)+1)%99}}).catch(()=>{})}}
  else if(this.lb){this.lb=0;this.lobby.presence({g:null}).catch(()=>{})}
  if(G.online)this.own();
  const st=[];if(G.online)for(const p of G.planes){if(p.pend&&now-(p.pt||0)>120){p.pt=now;this.emit(['g',p.slot,p.pend,p.pby.slot]);p.pend=0}if(!p.local)continue;const q=p.q;st.push([p.slot,...p.p.map(x=>Math.round(x*10)/10),...q.map(x=>Math.round(x*1000)),Math.round(p.spd),Math.round(p.thr*100),(p.alive?1:0)|(p.inp.gun?2:0)|(p.inp.ab?4:0)|(p.inp.brk?8:0)|(p.inv>0?16:0),Math.round(p.hp),Math.round(p.inp.p*100),Math.round(p.inp.r*100),Math.round(p.w[0]*100),Math.round(p.w[2]*100)])}
  r.presence({s:st,e:this.ev,h:H?this.hs:null,w:this.wish,n:UI.name()||'Piloto',z:Math.floor(now/1000)%1000}).catch(()=>{})}};
evOut=e=>{if(G.online)Net.emit(e)};
