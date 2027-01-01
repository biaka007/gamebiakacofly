// Salas en línea fuera de Claude: WebRTC con PeerJS. Un navegador hace de enlace; si se va, otro ocupa su lugar.
const WebRoom=(()=>{const LIB='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
 const me=Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,'0')).join('');
 const site=(location.hostname||'local').replace(/[^a-z0-9]/gi,'').slice(-24).toLowerCase();const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const load=()=>window.Peer?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src=LIB;s.onload=()=>ok();s.onerror=()=>no(Error('lib'));document.head.append(s)});
 function room(name){const hubId='ch-'+site+'-'+name,P=new Map(),L=[],E=[];let my={},seq=0,dead=false,mode='',peer=null,link=null,conns=new Map(),tm=null,heard=0,busy=false,said=0;
  const mk=(id,d)=>({peer:id,by:null,isMe:id==me,sameTab:id==me,kind:'viewer',guest:false,presence:d,updatedAt:Date.now()});P.set(me,mk(me,{}));
  const fire=(j,u,l)=>{const peers=[...P.values()];for(const f of L)f({peers,joined:j,updated:u,left:l})};
  const put=(id,d,q)=>{if(typeof id!='string'||id==me||!d||typeof d!='object')return false;const o=P.get(id);if(o&&q<=o.q)return false;const n=mk(id,d);n.q=q;P.set(id,n);o?fire([],[n],[]):fire([n],[],[]);return true};
  const del=id=>{const o=P.get(id);if(o&&id!=me){P.delete(id);fire([],[],[o])}};
  const tx=(c,m)=>{try{if(c&&c.open)c.send(m)}catch(e){}},all=(m,x)=>{for(const c of conns.keys())if(c!=x)tx(c,m)};
  const mine=()=>({t:'p',id:me,d:my,q:seq});
  const close=()=>{const p=peer;peer=null;link=null;conns=new Map();mode='';if(p)try{p.destroy()}catch(e){}};
  const asClient=()=>new Promise((ok,no)=>{const p=peer=new Peer();let done=false;const end=e=>{if(done)return;done=true;clearTimeout(t);e?no(e):ok()};const t=setTimeout(()=>end(Error('timeout')),9000);
   p.on('error',e=>end(e));p.on('disconnected',()=>{});p.on('open',()=>{const c=p.connect(hubId,{serialization:'json',reliable:true});c.on('open',()=>tx(c,{...mine(),t:'hi'}));
    c.on('data',m=>{if(peer!=p||!m)return;heard=Date.now();if(m.t=='all'&&Array.isArray(m.l)){const ids=new Set([me]);for(const[i,d,q]of m.l){ids.add(i);const o=P.get(i);if(o)o.q=-1;put(i,d,q)}for(const i of[...P.keys()])if(!ids.has(i))del(i);link=c;mode='client';end()}else if(m.t=='p')put(m.id,m.d,m.q);else if(m.t=='x')del(m.id)});
    c.on('close',()=>{end(Error('close'));if(peer==p&&mode=='client')again()});c.on('error',()=>end(Error('conn')))})});
  const asHub=()=>new Promise((ok,no)=>{const p=peer=new Peer(hubId);let open=false;const t=setTimeout(()=>{if(!open)no(Error('timeout'))},9000);
   p.on('error',e=>{if(!open){clearTimeout(t);no(e)}});p.on('open',()=>{if(open)return;open=true;clearTimeout(t);mode='hub';for(const i of[...P.keys()])if(i!=me)P.get(i).q=-1;setTimeout(()=>{if(peer!=p)return;const h=new Set([me,...[...conns.values()].map(r=>r.id)]);for(const i of[...P.keys()])if(!h.has(i)){del(i);all({t:'x',id:i})}},12000);ok()});p.on('disconnected',()=>{if(peer==p)setTimeout(()=>{try{peer==p&&!p.destroyed&&p.reconnect()}catch(e){}},1500)});
   p.on('connection',c=>{c.on('data',m=>{if(peer!=p||!m||!m.d||typeof m.id!='string')return;let r=conns.get(c);if(m.t=='hi'){if(m.id==me||conns.size>60){c.close();return}for(const[k,v]of conns)if(v.id==m.id)conns.delete(k);conns.set(c,r={id:m.id,h:Date.now()});const o=P.get(m.id);if(o)o.q=-1;tx(c,{t:'all',l:[...P.values()].filter(x=>x.peer!=m.id).map(x=>[x.peer,x.presence,x.peer==me?seq:x.q])})}
     if(!r||r.id!=m.id)return;r.h=Date.now();if(m.t!='k'&&put(m.id,m.d,m.q))all({t:'p',id:m.id,d:m.d,q:m.q},c)});c.on('close',()=>{const r=conns.get(c);if(r&&peer==p){conns.delete(c);del(r.id);all({t:'x',id:r.id})}});c.on('error',()=>{})})});
  const connect=async n=>{for(let i=0;i<n&&!dead;i++){try{await asClient();return true}catch(e){const gone=e.type=='peer-unavailable'||e.message=='timeout'&&i>0;close();if(dead)return false;if(gone){try{await asHub();return true}catch(e2){close()}}await wait(400+Math.random()*900)}}return false};
  const again=async()=>{if(busy||dead)return;busy=true;close();await wait(Math.random()*900);const ok=await connect(7);busy=false;if(ok){tm=tm||0;send()}else if(!dead)E.forEach(f=>f({code:'upstream_error',message:'sin conexión'}))};
  const send=()=>{said=Date.now();if(mode=='hub')all(mine());else if(mode=='client')tx(link,mine())};
  const iv=setInterval(()=>{const n=Date.now();if(mode=='hub'){if(n-said>1800)all({t:'k'});for(const[c,r]of[...conns])if(n-r.h>14000){conns.delete(c);del(r.id);all({t:'x',id:r.id});try{c.close()}catch(e){}}}else if(mode=='client'){tx(link,{t:'k',id:me,d:{}});if(n-heard>6000)again()}},2000);
  const hide=()=>{if(!dead)close()},show=e=>{if(e.persisted)again()};addEventListener('pagehide',hide);addEventListener('pageshow',show);
  const api={name,start:async()=>{busy=true;const ok=await connect(5);busy=false;if(!ok){api.leave();throw Error('sin conexión')}send();return api},peers:()=>[...P.values()],connected:()=>!!mode,
   onPeers(f,e){L.push(f);if(e)E.push(e);queueMicrotask(()=>{const p=[...P.values()];f({peers:p,joined:p,updated:[],left:[]})});return()=>{}},
   async presence(p){const n={...my};for(const k in p)p[k]===null?delete n[k]:n[k]=p[k];my=n;seq++;P.set(me,mk(me,my));send()},async leave(){dead=true;removeEventListener('pagehide',hide);removeEventListener('pageshow',show);clearInterval(iv);close()}};return api}
 return{async open(){await load();const l=await room('lobby').start();l.join=n=>room(n).start();return l}}})();
