// Cinemática de apertura: primero intro1.jpg, después intro2.jpg.
const Intro=(()=>{const ez=x=>x<0?0:x>1?1:x*x*(3-2*x),out=x=>1-Math.pow(1-clamp(x,0,1),3);
 const T1=6.2,T2=7.6,CUT=T1+.25,END=CUT+T2;
 function play(done){const cv=$('introc'),box=$('intro'),A1=$('im1'),A2=$('im2'),g=cv.getContext('2d');box.hidden=false;const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;let t0=0,fin=false,shake=0,fl=0;const ev={},em=[];
  const ready=i=>i.decode?i.decode().catch(()=>{}):Promise.resolve();
  const off=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};const bl={},sw=off(672,378),sg=sw.getContext('2d');
  const once=(k,f)=>{if(!ev[k]){ev[k]=1;f()}};const end=()=>{if(fin)return;fin=true;removeEventListener('keydown',key);if(A.pad)A.pad(0);box.classList.add('go');done();setTimeout(()=>{box.hidden=true},900)};
  const key=e=>{if(performance.now()-t0>700&&!e.repeat)end()};addEventListener('keydown',key);$('skip').onclick=e=>{e.stopPropagation();end()};
  const glow=(x,y,r,c,a)=>{if(a<=0)return;const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(${c},${a})`);q.addColorStop(.35,`rgba(${c},${a*.35})`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)};
  // zoom: 1 = cubre la pantalla; en vertical se limita para que el texto entero quepa
  const place=(W,H,span,fx,fy,z,top)=>{const cover=Math.max(W/1344,H/756),s=Math.min(cover,W*.94/span)*z;let x=W/2-fx*s,y=H/2-fy*s;if(756*s>=H&&top!=null)y=clamp(-top*756*s,H-756*s,0);return{s,x,y}};
  const pic=(im,P,W,H,a)=>{const k=im.id;if(!bl[k]){const c=bl[k]=off(28,16);c.getContext('2d').drawImage(im,0,0,28,16)}if(P.x>0||P.y>0||P.x+1344*P.s<W||P.y+756*P.s<H){g.globalAlpha=a*.8;g.imageSmoothingQuality='high';const s=Math.max(W/28,H/16)*1.15;g.drawImage(bl[k],W/2-14*s,H/2-8*s,28*s,16*s)}g.globalAlpha=a;g.drawImage(im,P.x,P.y,1344*P.s,756*P.s);
   if(P.y>1){const f=Math.min(90,756*P.s*.18);for(const[y0,y1]of[[P.y-1,P.y+f],[P.y+756*P.s+1,P.y+756*P.s-f]]){const q=g.createLinearGradient(0,y0,0,y1);q.addColorStop(0,'rgba(8,7,6,.75)');q.addColorStop(1,'rgba(8,7,6,0)');g.fillStyle=q;g.fillRect(0,Math.min(y0,y1),W,f+1)}}g.globalAlpha=1};
  // barrido de luz que solo enciende las zonas claras
  const sweep=(im,P,c,w,a,col)=>{sg.globalCompositeOperation='source-over';sg.fillStyle='#000';sg.fillRect(0,0,672,378);const x=c*672,q=sg.createLinearGradient(x-w,0,x+w,60);q.addColorStop(0,'#000');q.addColorStop(.5,col);q.addColorStop(1,'#000');sg.fillStyle=q;sg.fillRect(0,0,672,378);sg.globalCompositeOperation='multiply';sg.drawImage(im,0,0,672,378);g.globalCompositeOperation='lighter';g.globalAlpha=a;g.drawImage(sw,P.x,P.y,1344*P.s,756*P.s);g.globalAlpha=1;g.globalCompositeOperation='source-over'};
  const embers=(W,H,dt,n,up)=>{while(em.length<n)em.push({x:R()*W,y:R()*H,s:.5+R()*1.8,v:8+R()*34,p:R()*7,l:R()});g.globalCompositeOperation='lighter';for(const e of em){e.y-=e.v*dt*up;e.x+=Math.sin(e.p+=dt*1.3)*14*dt+dt*9*up;if(e.y<-8){e.y=H+8;e.x=R()*W}const a=(.35+.5*Math.sin(e.p*2.1))*.9;if(a>0){g.fillStyle=`rgba(255,${150+e.l*70|0},70,${a})`;g.beginPath();g.arc(e.x,e.y,e.s,0,7);g.fill()}}g.globalCompositeOperation='source-over'};
  let lt=0;const frame=now=>{if(fin)return;requestAnimationFrame(frame);const dt=Math.min((now-lt)/1000,.05);lt=now;const t=Math.min((now-t0)/1000,END+1);const d=Math.min(devicePixelRatio||1,1.6),W=cv.clientWidth,H=cv.clientHeight;if(cv.width!=Math.round(W*d)||cv.height!=Math.round(H*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d);em.length=0}
   shake=Math.max(0,shake-dt*1.6);fl=Math.max(0,fl-dt*2.6);const S=calm?0:shake*shake*13;g.setTransform(d,0,0,d,(R()-.5)*S*d,(R()-.5)*S*d);g.fillStyle='#050404';g.fillRect(-30,-30,W+60,H+60);
   if(t<T1+.12){once('p',()=>snd('pad1'));const P=place(W,H,975,672,392,calm?1:1+.13*t/T1);const rev=ez((t-1.7)/1.1),o=1-ez((t-T1+.55)/.5);
    pic(A1,P,W,H,(.05+.20*ez(t/1.6)+.75*rev)*o);if(t>.5&&t<2.9)sweep(A1,P,-.1+1.25*ez((t-.5)/2.1),120,1.5*o,'#ffe2a8');if(t>1.75)once('b',()=>{snd('hit1');shake=.8;fl=.55});if(t>3.6&&t<5.2)sweep(A1,P,-.1+1.25*ez((t-3.6)/1.4),46,.9*o,'#fff3d6');
    g.globalCompositeOperation='lighter';glow(P.x+672*P.s,P.y+476*P.s,(60+260*rev)*P.s,'255,196,110',.30*Math.max(0,1-Math.abs(t-2.2)/1.1));g.globalCompositeOperation='source-over';embers(W,H,dt,34,.6);if(t>4.9)once('r',()=>snd('rise'));
    if(o<1){g.fillStyle=`rgba(5,4,4,${1-o})`;g.fillRect(-30,-30,W+60,H+60)}}
   else if(t>=CUT){once('c',()=>{snd('hit2');shake=1.35;fl=1;em.length=0});const u=t-CUT;const z=calm?1:1.06+.42*Math.pow(1-out(u/1.5),2)+.075*u/T2;const go=ez((u-T2+1.1)/1.05);const P=place(W,H,590,672+(400-672)*go,300+(310-300)*go,z*(1+go*2.6),go>0?null:.03);
    pic(A2,P,W,H,1);const X=x=>P.x+x*P.s,Y=y=>P.y+y*P.s,fk=.75+.25*Math.sin(t*47)*Math.sin(t*31);g.globalCompositeOperation='lighter';
    glow(X(402),Y(312),(210+60*Math.sin(t*1.4))*P.s,'255,190,110',.34);glow(X(960),Y(538),95*P.s,'255,150,70',.55*fk);glow(X(1018),Y(498),85*P.s,'255,150,70',.55*fk);
    const bo=(k,a,x,y,r)=>{if(u>a)once(k,()=>{snd('boom2');shake=Math.max(shake,.55)});const q=u-a;if(q>0&&q<1.6)glow(X(x),Y(y),r*(.5+q)*P.s,'255,176,86',1.0*Math.pow(1-q/1.6,2))};bo('x1',1.15,1082,195,210);bo('x2',2.35,410,612,190);bo('x3',4.1,1082,195,170);
    // trazadoras que cruzan el cuadro
    for(let i=0;i<5;i++){const q=(u*1.25+i*.37)%2.1;if(q<.5&&u>.5&&u<T2-1){const x=X(-80+q*2*1500),y=Y(690-i*66-q*2*420);g.strokeStyle='rgba(255,196,120,.75)';g.lineWidth=2.2*P.s;g.beginPath();g.moveTo(x,y);g.lineTo(x-95*P.s,y+27*P.s);g.stroke()}}g.globalCompositeOperation='source-over';
    for(const s of[1.7,4.6])if(u>s&&u<s+1.3)sweep(A2,P,.22+.6*ez((u-s)/1.1),60,.5,'#fff');embers(W,H,dt,70,1.8);if(u>T2-1.5)once('w',()=>snd('msl'));if(go>.35){g.fillStyle=`rgba(255,226,186,${ez((go-.35)/.6)})`;g.fillRect(-30,-30,W+60,H+60)}
    const bar=H*.055*(1-go);if(W>H){g.fillStyle='#050404';g.fillRect(-30,-30,W+60,bar+30);g.fillRect(-30,H-bar,W+60,bar+40)}}
   if(fl>0){g.fillStyle=`rgba(255,232,196,${fl*fl*.85})`;g.fillRect(-30,-30,W+60,H+60)}
   const v=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.45,W/2,H/2,Math.hypot(W,H)*.56);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.5)');g.fillStyle=v;g.fillRect(-30,-30,W+60,H+60);if(t>=END)end()};
  Promise.all([ready(A1),ready(A2)]).then(()=>{t0=lt=performance.now();window.__intro=x=>{t0=performance.now()-x*1000};requestAnimationFrame(frame)})}
 return{play}})();
