// Sombreadores GLSL (WebGL2). COMMON se antepone a casi todos.
const S={};
S.common=`#version 300 es
precision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DShadow;
uniform vec3 uCam,uSun,uSunC,uZen,uHor,uGnd; uniform float uT,uFog,uCv,uNight,uCity,uRefl; uniform mat4 uVP;
uniform sampler2D uN2;
#define CB 1700.
#define CT 3500.
#define PI 3.14159265
vec3 sky(vec3 d){
  float s=max(dot(d,uSun),0.), y=max(d.y,0.);
  vec3 c=mix(uHor,uZen,1.-exp(-y*3.4));
  c+=uSunC*(.030*pow(s,5.)+.07*pow(s,40.)+.16*pow(s,420.))*exp(-y*.6);
  if(d.y<0.) c=mix(c,uGnd,1.-exp(d.y*5.));
  return c;
}
vec3 fog(vec3 c,vec3 p){
  vec3 v=p-uCam; float L=length(v); if(L<.05) return c; vec3 d=v/L; float b=1./2600., k=d.y*b*L;
  float o=uFog*exp(-max(uCam.y,0.)*b)*L*(abs(k)<.001?1.:(1.-exp(-k))/k);
  vec3 h=normalize(vec3(d.x,max(d.y,.02),d.z));
  float s=max(dot(d,uSun),0.);
  return mix(c,uHor*.96+uSunC*(.030*pow(s,5.)+.05*pow(s,30.)),1.-exp(-o));
}
float covr(vec2 p){ vec2 q=p+vec2(uT*9.,uT*3.); vec4 a=textureLod(uN2,q/38000.,0.),b=textureLod(uN2,q/11000.,0.);
  return smoothstep(uCv,uCv+.30,a.r*.62+b.g*.38); }
float cshadow(vec3 p){ if(p.y>CB+500.) return 1.; vec2 q=p.xz+uSun.xz/max(uSun.y,.16)*(CB+500.-p.y); return 1.-.72*covr(q); }
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
bool bad(vec4 v){uvec4 b=floatBitsToUint(v)&uvec4(0x7f800000u);return any(equal(b,uvec4(0x7f800000u)));}
float D_GGX(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(PI*d*d);}
`;
S.quadV=`#version 300 es
out vec2 uv; void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,1.,1.);}`;

// ---------- cielo ----------
S.skyV=S.common+`uniform mat4 uIVP; out vec3 vd; void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;
 vec4 a=uIVP*vec4(p,1.,1.); vd=a.xyz/a.w; gl_Position=vec4(p,1.,1.);}`;
S.skyF=S.common+`in vec3 vd; out vec4 o; void main(){ vec3 d=normalize(vd); vec3 c=sky(d);
 float s=dot(d,uSun); c+=uSunC*(smoothstep(.99992,.99997,s)*30.+smoothstep(.9985,1.,s)*.6);
 if(uNight>.9&&d.y>0.){ vec3 q=d*230.; vec3 i=floor(q); float h=h21(i.xy+i.z*17.3); vec3 f=fract(q)-.5; c+=vec3(.7,.8,1.)*smoothstep(.994,1.,h)*smoothstep(.32,.0,length(f))*smoothstep(.02,.3,d.y)*.8; }
 if(d.y>.01){ vec2 p=(uCam.xz+d.xz/d.y*(9500.-uCam.y)); // cirros altos
   vec2 w=p+textureLod(uN2,p/60000.,0.).rg*9000.;
   float n=texture(uN2,w*vec2(1.,.35)/52000.+uT*.0002).r*.6+texture(uN2,w*vec2(1.,.28)/15000.).b*.4;
   float a=smoothstep(.5,.95,n)*smoothstep(.02,.28,d.y)*.55*(1.-uNight*.6);
   c=mix(c,uHor*.55+uSunC*(.20+.5*pow(max(s,0.),12.)),a);}
 if(uRefl>.5&&d.y>.015){ vec2 p=uCam.xz+d.xz/d.y*(2150.+uCam.y*-1.); float k=covr(p); vec2 q=p-uSun.xz/max(uSun.y,.2)*500.; c=mix(c,mix(uHor*.42,uZen*.6+uHor*.45+uSunC*.30,clamp(1.1-covr(q)*.75,0.,1.)),smoothstep(.05,.75,k)*.9*smoothstep(.015,.10,d.y)); }
 o=vec4(c,1.);}`;

// ---------- terreno y mar (clipmap) ----------
S.terV=S.common+`layout(location=0) in vec2 a; uniform vec2 uO; uniform float uS,uHalf; uniform sampler2D uH; out vec3 wp;
float hh(vec2 p){return max(textureLod(uH,p/32000.,0.).r,0.);}
void main(){ vec2 g=a*uS+uO; vec2 r=abs(g-uCam.xz)/(uHalf*uS); float m=clamp((max(r.x,r.y)-.72)/.2,0.,1.);
 vec2 f=fract(a*.5)*2.; vec2 g2=g-f*uS; float h=mix(hh(g),(hh(g2)+hh(g2+2.*f*uS))*.5,m);
 wp=vec3(g.x,h,g.y); gl_Position=uVP*vec4(wp,1.);}`;
S.csh=`uniform sampler2DShadow uCT,uCT2; uniform mat4 uCSh,uCSh2; uniform float uCN;
float cfar(vec3 p){ vec3 q=(uCSh*vec4(p,1.)).xyz*.5+.5; if(q.x<.01||q.x>.99||q.y<.01||q.y>.99||q.z>1.) return 1.; float e=1.1/2048.; return (texture(uCT,vec3(q.xy+vec2(e,e*.4),q.z))+texture(uCT,vec3(q.xy+vec2(-e,-e*.4),q.z))+texture(uCT,vec3(q.xy+vec2(-e*.4,e),q.z))+texture(uCT,vec3(q.xy+vec2(e*.4,-e),q.z)))*.25; }
// cascada cercana (medio metro por punto) que se funde con la lejana
float cs2(vec3 a,vec3 b){ if(uCity<.5) return 1.; float w=0.; vec3 q=vec3(0.); if(uCN>.5){ q=(uCSh2*vec4(a,1.)).xyz*.5+.5; vec2 k=abs(q.xy-.5); w=smoothstep(.49,.42,max(k.x,k.y))*step(q.z,1.); } float f=w<1.?cfar(b):1.; if(w<=0.) return f; float s=0.,e=1./2048.; for(int i=0;i<9;i++) s+=texture(uCT2,vec3(q.xy+vec2(float(i%3)-1.,float(i/3)-1.)*e*1.15,q.z)); return mix(f,s/9.,w); }
float csh(vec3 p){ return cs2(p,p); }
float csh2(vec3 p,vec3 n){ return cs2(p+n*.75,p+n*3.5); }
`;
S.terF=S.common+S.csh+`uniform sampler2D uPl,uRT; uniform vec3 uRf; uniform vec2 uUp;
vec4 pl(vec2 c){return texelFetch(uPl,clamp(ivec2(c)+ivec2(40,34),ivec2(0),ivec2(80,68)),0);}
in vec3 wp; out vec4 o; uniform sampler2D uH; uniform vec4 uIn; 
void main(){
 if(wp.x>uIn.x&&wp.x<uIn.z&&wp.z>uIn.y&&wp.z<uIn.w) discard;
 vec2 wq=(texture(uN2,wp.xz/1500.).rg-.5)*95.+(texture(uN2,wp.xz/310.).gb-.5)*34.; if(uCity>.5) wq*=.06; vec4 t=texture(uH,(wp.xz+wq)/32000.); if(uRefl>.5&&t.r<=0.) discard; float L=length(wp-uCam); vec3 V=(uCam-wp)/L; float cs=cshadow(wp); if(uCity>.5) cs*=csh(wp+vec3(0.,1.5,0.)); vec3 c;
 vec4 n1=texture(uN2,wp.xz/5200.), n2=texture(uN2,wp.xz/760.), n3=texture(uN2,wp.xz/97.);
 float shore=t.r+ (n2.g-.5)*7.;
 if(t.r>0.&&uCity>.5&&abs(wp.x)<9600.){
  vec2 q=wp.xz, C=vec2(230.,300.), a=abs(fract(q/C+.5)-.5)*C, id=floor(q/C); vec2 fw=fwidth(q); float aa=max(fw.x,fw.y)*.7+.15;
  bool park=id.x>-4.&&id.x<3.&&id.y>-15.&&id.y<-3.; float urb=smoothstep(9500.,8300.,max(abs(q.x),abs(q.y)*.93)); float hC=h21(id+7.);
  vec3 lot=mix(vec3(.155,.150,.140),vec3(.235,.225,.205),hC)*(.75+.5*n3.g); lot=mix(lot,vec3(.040,.062,.022)*(.6+n3.r),smoothstep(.52,.66,n3.b*.6+n2.r*.4)*(.35+.5*step(2400.,abs(q.x))));
  vec3 E=vec3(0.);
  if(park){ vec3 gr=mix(vec3(.066,.088,.032),vec3(.108,.122,.050),n2.g), tr=mix(vec3(.018,.035,.010),vec3(.055,.075,.022),n3.g); lot=mix(gr,tr,smoothstep(.40,.56,n2.r*.6+n3.b*.4)); float pt=abs(n1.r-.5+(n2.g-.5)*.12); lot=mix(lot,vec3(.30,.27,.22),smoothstep(.012,.006,pt)*exp(-L/4000.));
   float lk=length((q-vec2(60.,-2500.))/vec2(330.,520.))+(n2.b-.5)*.5; if(lk<1.) lot=mix(lot,vec3(.02,.04,.045)+sky(reflect(-V,vec3(0.,1.,0.)))*.18,smoothstep(1.,.95,lk)); a=vec2(400.); if(abs(q.x)>664.) a.x=690.-abs(q.x); }
  vec2 gn=floor(q/C+.5); float hasV=pl(vec2(gn.x,id.y)).r, hasH=pl(vec2(id.x,gn.y)).g; float bt=floor(pl(id).b*5.1+.5); vec2 lc2=q-(id+.5)*C;
  float inX=smoothstep(19.+aa,19.-aa,a.x), inZ=smoothstep(12.+aa,12.-aa,a.y);
  if(!park){ // manzanas abiertas elegidas por el WFC
   float ring=length(lc2); vec2 pv=abs(fract(q/3.2)-.5); float jt=smoothstep(.5-aa*.4,.44,max(pv.x,pv.y));
   if(bt>.5&&bt<1.5){ lot=mix(vec3(.33,.31,.28),vec3(.24,.225,.21),step(.5,fract((floor(q.x/3.2)+floor(q.y/3.2))*.5)))*mix(1.,.8+.2*jt,exp(-L/900.)); lot=mix(lot,vec3(.40,.37,.32),smoothstep(1.2+aa,1.2,abs(ring-30.))); if(ring<24.) lot=mix(vec3(.45),vec3(.02,.07,.09)+sky(reflect(-V,vec3(0.,1.,0.)))*.25,smoothstep(23.,22.,ring)); }
   else if(bt>1.5&&bt<2.5){ lot=mix(vec3(.060,.085,.030),vec3(.100,.118,.046),n3.g*.5+n2.r*.5)*(.96+.07*step(.5,fract(lc2.x/9.))); float pt=min(abs(lc2.x-lc2.y*.67),abs(lc2.x+lc2.y*.67)); lot=mix(lot,vec3(.36,.32,.25),max(smoothstep(2.4+aa,2.4,pt),smoothstep(2.+aa,2.,abs(ring-34.)))); }
   else if(bt>2.5&&bt<3.5){ vec2 k=vec2(abs(lc2.x)-44.,mod(lc2.y+133.,66.)-33.); lot=mix(vec3(.05,.13,.10),vec3(.20,.075,.045),step(.5,fract(floor((lc2.y+133.)/66.)*.5+step(0.,lc2.x)*.5))); vec2 m=abs(k); float ln=max(smoothstep(.35+aa,.35,abs(max(m.x-17.,m.y-28.))),smoothstep(.35+aa,.35,m.y)*step(m.x,17.)); lot=mix(lot,vec3(.6),ln*step(max(m.x-17.,m.y-28.),1.)); }
  }
  // tramo sin calle: paseo peatonal arbolado
  vec3 walk=mix(vec3(.30,.27,.235),vec3(.08,.115,.04),smoothstep(4.+aa,4.-aa,min(abs(a.x-13.),abs(a.y-9.))));
  if(!park&&a.x<26.&&hasV<.5) lot=walk; else if(!park&&a.y<17.&&hasH<.5) lot=walk;
  float rd=max(inX*hasV,inZ*hasH), wk=max(smoothstep(26.+aa,26.-aa,a.x)*hasV,smoothstep(17.+aa,17.-aa,a.y)*hasH);
  c=mix(lot,vec3(.27,.265,.255),wk*(park?0.:1.)); vec3 asp=vec3(.058,.058,.062)*(.8+.4*n3.a);
  bool av=a.x<19.&&a.y>12.&&hasV>.5; bool stt=a.y<12.&&a.x>19.&&hasH>.5;
  asp*=1.-.35*smoothstep(.45,.75,n3.r)*exp(-L/1500.); c*=mix(1.,.86+.14*smoothstep(.0,.12,min(fract(q.x/2.4),fract(q.y/2.4))),wk*exp(-L/500.)); float fd=smoothstep(2.6,.7,aa);
  if(fd>0.&&(av||stt)){ float ac=av?a.x:a.y, al=av?q.y:q.x; float ln=smoothstep(.35+aa,.35-aa*.2,abs(ac-6.3))*step(.5,fract(al/12.)); ln=max(ln,smoothstep(.4+aa,.4-aa*.2,ac)); asp=mix(asp,ac<2.?vec3(.55,.40,.06):vec3(.5),ln*.7*fd);
   // pasos de peatones y líneas de alto
   float ed=av?a.y-12.:a.x-19., la=av?q.x:q.y, cross2=av?hasH:hasV; if(cross2>.5){ asp=mix(asp,vec3(.56),step(1.2,ed)*step(ed,4.6)*smoothstep(.5+aa*.5,.5-aa*.5,abs(fract(la/1.9)-.5)*2.)*fd); asp=mix(asp,vec3(.56),step(5.6,ed)*step(ed,6.2)*fd); }
   float cx=av?q.x-round(q.x/C.x)*C.x:q.y-round(q.y/C.y)*C.y; float lnI=floor(cx/4.2), lx=fract(cx/4.2)-.5; float dir=cx>0.?1.:-1.; float s=al/10.5+dir*uT*(1.1+.25*h21(vec2(lnI,av?id.x:id.y))); float ci=floor(s), sx=fract(s)-.5; float hs=h21(vec2(ci,lnI*3.1+(av?floor(q.x/C.x+.5)*19.:floor(q.y/C.y+.5)*31.+500.)));
   if(hs>.52){ float cr=smoothstep(.24+aa*.1,.22,abs(lx))*smoothstep(.24+aa*.05,.22,abs(sx)); vec3 cc=hs>.86?vec3(.62,.40,.02):hs>.75?vec3(.55):hs>.65?vec3(.03):hs>.58?vec3(.25,.03,.02):vec3(.16,.19,.24); cc*=1.-.65*smoothstep(.12,.05,abs(sx+.02)); asp=mix(asp,cc,cr*fd);
    float hd=smoothstep(.2,.0,length(vec2(lx,(sx+dir*.24)*2.))), tl=smoothstep(.2,.0,length(vec2(lx,(sx-dir*.24)*2.))); E+=(vec3(1.,.9,.7)*hd*1.6+vec3(1.,.05,.02)*tl)*fd*max(uNight-.15,0.); } }
  c=mix(c,asp,rd*urb); { float lp1=min(length(vec2(a.x-21.,mod(q.y,33.)-16.5)),length(vec2(mod(q.x,33.)-16.5,a.y-14.))); E+=vec3(1.,.56,.22)*(rd*.030+wk*.018+wk*.17*exp(-lp1*lp1/90.))*uNight*urb*(park?.2:1.); }
  vec3 wild=mix(vec3(.045,.065,.025),vec3(.17,.165,.14),smoothstep(.45,.62,n3.g*.5+n2.b*.5)); c=mix(wild,c,urb); E+=vec3(1.,.55,.22)*smoothstep(.62,.8,n3.a)*.16*uNight*(1.-urb);
  float oc=uCity>.5&&abs(q.x)<2300.?.55:.85; c=c*(uSunC*max(uSun.y,.05)*cs+(uZen*.8+uHor*.55)*oc)+E;
 } else if(t.r>0.){
  vec3 N=normalize(vec3(t.g,1.,t.b)); float near=exp(-L/2500.);
  float st0=1.-N.y;
  vec2 bmp=(vec2(n2.r-n2.b,n2.g-n2.a)*.55*exp(-L/9000.)+vec2(n3.r-n3.b,n3.g-n3.a)*.6*near)*(.35+st0*3.);
  N=normalize(N+vec3(bmp.x,0.,bmp.y)); float st=1.-N.y;
  float v=n1.r*.5+n2.g*.3+n3.b*.2;
  vec3 forest=mix(vec3(.018,.034,.012),vec3(.050,.066,.022),smoothstep(.3,.7,n3.g*.5+n2.r*.5));
  vec3 grass=mix(vec3(.085,.10,.036),vec3(.17,.155,.075),n1.g*.6+n2.b*.4);
  vec3 rock=mix(vec3(.115,.105,.095),vec3(.24,.22,.20),n2.b*.55+n3.r*.45); rock*=.8+.4*sin(wp.y*.045+n2.r*9.)*.35+.1;
  vec3 sand=vec3(.42,.36,.25), snow=vec3(.80,.84,.90);
  float fo=smoothstep(.40,.64,v+ (n1.b-.5)*.5-(t.r-520.)/2100.)*smoothstep(20.,60.,shore);
  c=mix(grass,forest,fo);
  c=mix(c,rock,smoothstep(.13,.30,st0+(n2.r-.5)*.16+smoothstep(900.,1700.,t.r)*.10));
  c=mix(sand,c,smoothstep(5.,17.,shore));
  float sn=smoothstep(1150.,1500.,t.r+(n1.g-.5)*620.+(n2.g-.5)*180.)*(1.-smoothstep(.26,.46,st0));
  c=mix(c,snow,sn);
  float ao=clamp(.55+t.a*.45,.25,1.);
  float nl=max(dot(N,uSun),0.); 
  c=c*(uSunC*nl*cs*smoothstep(-.03,.08,dot(normalize(vec3(t.g,1.,t.b)),uSun))+ao*mix(uGnd*.8,uZen*.62+uHor*.50,N.y*.5+.5));
  c+=uSunC*sn*cs*.10*pow(max(dot(N,normalize(uSun+V)),0.),40.);
 } else {
  float fd=exp(-L/7000.);
  vec2 q=wp.xz; vec4 w1=texture(uN2,q/410.+uT*vec2(.004,.002)),w2=texture(uN2,q/133.-uT*vec2(.006,-.004)),w3=texture(uN2,q/2300.+uT*.0006);
  vec2 s=(w1.rg-.5)*.20*fd+(w2.gb-.5)*.17*exp(-L/2200.)+(w3.rb-.5)*.07;
  vec3 N=normalize(vec3(s.x,1.,s.y)); float nv=max(dot(N,V),.02);
  float F=.02+.98*pow(1.-nv,5.); F=min(F,uRf.x>.5?.88:.62);
  vec3 R=reflect(-V,N); R.y=abs(R.y)+.02; float dep=clamp(-t.r/90.,0.,1.);
  vec3 body=mix(vec3(.035,.17,.17),vec3(.006,.030,.055),pow(dep,.55))*(uSunC*.36*cs*max(uSun.y,.12)+uZen*.8);
  float a=mix(.09,.24,1.-fd); vec3 H=normalize(uSun+V);
  float sp=D_GGX(max(dot(N,H),0.),a*a+.012)*.030*cs;
  vec3 rc=sky(normalize(R))*.85;
  if(uRf.x>.5){ vec2 uv=gl_FragCoord.xy/uRf.yz, up=normalize(uUp+vec2(1e-4)); vec2 sd=vec2(up.y,-up.x); vec2 fw=normalize(V.xz+1e-4); float al=dot(s,fw), ac=s.x*fw.y-s.y*fw.x; float am=.20*smoothstep(0.,60.,L)*mix(1.,.5,smoothstep(1500.,9000.,L));
   vec2 of=(up*al*1.25+sd*ac*.55)*am; vec3 a0=vec3(0.); float st=.012+.022*nv; for(int i=0;i<5;i++){ float k=float(i)-2.; vec2 p=clamp(uv+of+up*k*st*(1.+w2.r),.002,.998); a0+=texture(uRT,p).rgb*(i==2?.34:(i==1||i==3)?.22:.11); } rc=mix(rc,a0,.96); }
  c=mix(body,rc,F)+uSunC*min(sp,5.);
  float foam=smoothstep(-5.5,0.,t.r+(w1.g-.5)*5.+sin(uT*.7+t.r*.5)*.8)*smoothstep(.40,.66,w2.r*.6+n3.g*.4);
  foam+=smoothstep(.80,.92,w1.r*.55+w2.b*.45)*.35*fd;
  if(uCity>.5) foam*=.25; c=mix(c,vec3(.75,.80,.82)*(uSunC*.27*cs+uZen*.6),clamp(foam,0.,.85));
  if(uCity>.5&&uNight>.2&&uRf.x<.5) c+=vec3(1.,.6,.28)*pow(clamp(w2.g*.6+w1.b*.5,0.,1.),3.)*smoothstep(-60.,-4.,t.r)*F*uNight*.9;
 }
 o=vec4(fog(c,wp),1.);}`;

S.room=`// Interior mapping: el rayo de la vista entra por la ventana y choca con las paredes de un cuarto virtual.
vec3 room(vec2 q,vec2 S,vec3 d,float sd,float onL,vec3 lc){ vec2 id=floor(q/S), r=q-id*S; float h=h21(id+sd*311.),h2=fract(h*17.3),h3=fract(h*71.7),dp=4.2+4.*h2; vec3 P=vec3(r,0.),B=vec3(S,dp); vec3 sg=vec3(d.x<0.?-1.:1.,d.y<0.?-1.:1.,1.); vec3 dd=sg*max(abs(d),vec3(1e-3)); vec3 t=(max(sg,0.)*B-P)/dd; float tm=min(t.x,min(t.y,t.z)); vec3 p=P+dd*tm; vec3 al; float em=0.;
 vec3 wc=h3<.3?vec3(.62,.57,.48):h3<.5?vec3(.42,.49,.52):h3<.68?vec3(.58,.44,.34):h3<.84?vec3(.66,.65,.62):vec3(.35,.42,.36);
 if(tm==t.y){ if(d.y>0.){ al=vec3(.72); vec2 g=abs(fract(p.xz/vec2(2.2,2.4))-.5); em=step(g.x,.30)*step(g.y,.09); } else { al=h2<.5?vec3(.24,.145,.08)*(.8+.3*step(.5,fract(p.x*3.))):vec3(.17,.18,.20); } }
 else if(tm==t.z){ al=wc; vec2 c=p.xy-vec2(S.x*(.25+.5*h),1.65); if(h3<.55&&abs(c.x)<.62&&abs(c.y)<.42) al=abs(c.x)<.55&&abs(c.y)<.35?vec3(fract(h*5.),fract(h*9.),fract(h*23.))*.6:vec3(.05); else if(h3>.55){ float x=abs(p.x-S.x*.78); if(x<.48&&p.y<2.1) al=vec3(.20,.12,.07); else if(p.x<S.x*.5&&p.y<2.2) al=mix(vec3(.16,.09,.05),vec3(h21(floor(p.xy*vec2(7.,2.5))+h)*.6,.25,.2),step(.18,fract(p.y*2.5))); } }
 else al=wc*.86;
 // muebles y personas en planos intermedios
 for(int k=0;k<2;k++){ float z=dp*(k==0?.36:.66), tf=z/dd.z; if(tf>=tm) continue; vec3 f=P+dd*tf; float hk=fract(h*(k==0?37.:53.)); float x0=S.x*(.2+.6*hk), x=f.x-x0; float hit=0.; vec3 fc=vec3(.10,.065,.04);
  if(hk<.62){ hit=step(abs(x),.95)*(step(abs(f.y-.74),.05)+step(.85,abs(x))*step(f.y,.74)); if(abs(x-.1)<.33&&f.y>.82&&f.y<1.25){ hit=1.; fc=vec3(.03); em=max(em,.0); if(onL>.5&&abs(x-.1)<.29&&f.y>.86&&f.y<1.21){ fc=vec3(.25,.45,.75); } } } else { hit=step(abs(x),1.05)*step(f.y,.45+.4*step(.0,hk-.8)); fc=vec3(.18,.09+.2*h2,.12+.2*h3); }
  float px=f.x-S.x*fract(hk*7.7+.3); if(fract(hk*29.)>.55){ float bd=step(length(vec2(px,(f.y-1.12)*.42)),.24*step(f.y,1.52)), hd=step(length(vec2(px,f.y-1.66)),.125); if(bd+hd>.5){ hit=1.; fc=hd>.5?vec3(.42,.27,.19):vec3(fract(hk*91.),fract(hk*47.),fract(hk*13.))*.35+.03; } }
  if(hit>.5){ tm=tf; p=f; al=fc; em=0.; } }
 float cor=min(min(p.x,S.x-p.x),min(p.y,S.y-p.y)); float ao=.55+.45*smoothstep(0.,.7,cor);
 vec3 day=(uZen*.55+uHor*.55+uSunC*.10)*exp(-p.z*.42)*.75; vec3 lamp=lc*onL*mix(.50,1.05,uNight)*(1.15-.45*abs(p.y/S.y-.6));
 return al*ao*(day+lamp+uHor*.012)+lc*em*onL*mix(1.2,2.2,uNight); }
`;
// ---------- edificios (cajas instanciadas) ----------
S.bldV=S.common+`layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 a; layout(location=3) in vec4 b; layout(location=4) in vec4 e;
out vec3 wp,lp,wn; flat out vec4 sz; flat out float st,gr; void main(){ gr=e.z; float k=mix(1.,e.x,p.y); lp=vec3(p.x*a.z*k,p.y*(b.y-b.x),p.z*a.w*k); wp=vec3(a.x+lp.x,b.x+lp.y+p.x*e.y,a.y+lp.z); wn=n; if(e.x<1.&&n.y==0.) wn=normalize(n+vec3(0.,(1.-e.x)*mix(a.z,a.w,abs(n.z))/(b.y-b.x),0.)); sz=vec4(a.z,b.y-b.x,a.w,b.z); st=b.w; gl_Position=uVP*vec4(wp,1.); }`;
S.bshV=`#version 300 es
layout(location=0) in vec3 p; layout(location=2) in vec4 a; layout(location=3) in vec4 b; layout(location=4) in vec4 e; uniform mat4 uSh; void main(){ float k=mix(1.,e.x,p.y); gl_Position=uSh*vec4(a.x+p.x*a.z*k,mix(b.x,b.y,p.y)+p.x*e.y,a.y+p.z*a.w*k,1.); }`;
S.bldF=S.common+`precision highp sampler2DArray;`+S.csh+`uniform sampler2DArray uMA,uMN; flat in float gr; in vec3 wp,lp,wn; flat in vec4 sz; flat in float st; out vec4 o;
`+S.room+`float bx(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)-smoothstep(b-w,b+w,x);}
void main(){ if(uRefl>.5&&wp.y<0.) discard; vec3 N=normalize(wn),V=uCam-wp; float L=length(V); V/=L; float sd=sz.w; int s=int(st+.5); vec3 IN=vec3(0.); float im=0.; vec3 al,E=vec3(0.); float gl=0.; float cs=cshadow(wp)*csh2(wp,N);
 float nl=max(dot(N,uSun),0.);
 if(N.y>.7){ vec2 rq=lp.xz/vec2(5.2,3.6)+sd*91.; float h=h21(floor(rq)), nq=exp(-L/1400.); al=mix(vec3(.12,.115,.11),vec3(.30,.29,.27),fract(sd*7.3)); al*=.70+.42*texture(uN2,wp.xz/60.).g+.22*texture(uN2,wp.xz/13.).a; vec2 rf2=abs(fract(rq)-.5); float eq=step(.86,h)*step(max(rf2.x,rf2.y),.34); al=mix(al,vec3(.42,.42,.41)*(.7+.3*step(.5,fract(rf2.x*14.))),eq*nq); al*=1.-.45*nq*step(.86,h21(floor(rq-vec2(.22,.16))))*step(max(abs(fract(rq.x-.22)-.5),abs(fract(rq.y-.16)-.5)),.34)*(1.-eq); float ed=min(sz.x-abs(lp.x),sz.z-abs(lp.z)); { vec4 ga=texture(uMA,vec3(lp.xz*.14,12.)),gn=texture(uMN,vec3(lp.xz*.14,12.)); al*=mix(vec3(1.),ga.rgb*ga.rgb*3.6*gn.w,.55*nq); N=normalize(N+vec3(gn.x-.5,0.,gn.y-.5)*1.1*nq); } if(gr>.5){ vec4 pa=texture(uMA,vec3(lp.xz*.17,7.)),pn=texture(uMN,vec3(lp.xz*.17,7.)); vec2 cm=abs(lp.xz); float cam=step(min(cm.x,cm.y),1.3); al=mix(pa.rgb*pa.rgb*(.7+.6*texture(uN2,wp.xz/23.).g),vec3(.33,.30,.25),cam); N=normalize(vec3(pn.x-.5,.5,pn.y-.5)); al=mix(al,vec3(.13,.10,.075),step(ed,2.4)*(1.-cam)); } al=mix(al,vec3(.34,.32,.29),step(ed,1.3)); }
 else if(s==4||s==6){ al=s==4?vec3(.19,.20,.21):vec3(.24,.25,.25); al*=.8+.4*texture(uN2,wp.xy/40.).r; if(s==6) E=vec3(1.,.85,.6)*uNight*1.4*step(.55,fract(wp.x/22.)); }
 else if(s==7){ al=vec3(.23,.135,.075)*(.75+.4*step(.12,fract(atan(lp.x,lp.z)*5.))); }
 else if(s==5){ al=vec3(.36,.37,.38); gl=.35; E=vec3(1.,.8,.5)*uNight*.35; }
 else { bool fx=abs(N.x)>abs(N.z); float u=fx?lp.z+sz.z:lp.x+sz.x; float base=wp.y-lp.y; bool shop=base<0.&&wp.y<14.6; float gs=s==1?1.:0.;
  float bw=shop?7.5:mix(4.4,3.1,gs)+fract(sd*13.7)*1.2,fh=shop?5.6:mix(3.9,4.1,gs); vec2 nb=vec2(0.); float vv=shop?wp.y-9.:lp.y-(base<0.?14.6-base:0.); vec2 S2=vec2(bw,fh), g=vec2(u,vv)/S2,id=floor(g),f=fract(g); vec2 fw=max(vec2(fwidth(u),fwidth(lp.y))/S2,1e-4); float mf=max(fw.x,fw.y); float ax=fw.x*.6,ay=fw.y*.6;
  float x0=shop?.05:s==1?.05:s==2?.26:.24,y0=shop?.08:s==1?.09:s==2?.10:.28,y1=shop?.72:s==1?.97:.84; float m=bx(f.x,x0,1.-x0,min(ax,.4))*bx(f.y,y0,y1,min(ay,.4)); float av=(1.-2.*x0)*(y1-y0); float far=smoothstep(.45,1.3,mf); m=mix(m,av,far);
  vec3 w; float k=fract(sd*5.13); if(s==0) w=k<.25?vec3(.27,.125,.080):k<.45?vec3(.40,.34,.26):k<.65?vec3(.21,.155,.115):k<.82?vec3(.34,.33,.31):vec3(.52,.49,.44); else if(s==2) w=k<.55?vec3(.46,.42,.345):k<.8?vec3(.36,.33,.30):vec3(.50,.47,.42); else w=k<.4?vec3(.10,.115,.13):k<.7?vec3(.30,.31,.32):vec3(.05,.055,.065);
  float nr=1.-smoothstep(.10,.30,mf); if(uRefl>.5) nr=0.;
  w*=.80+.30*texture(uN2,vec2(u,lp.y)/85.+sd).g+.10*texture(uN2,vec2(u*.6,lp.y*.05)/9.+sd).b; if(s==0&&nr>0.){ vec2 bk=vec2(u/.62+.5*floor(lp.y/.24),lp.y/.24); float ba=fwidth(bk.y); w*=mix(1.,.82+.22*h21(floor(bk)),smoothstep(.8,.25,ba)); }
  { float ly=s==0?(k<.25?2.:k<.45?10.:k<.65?2.:k<.82?6.:10.):s==2?0.:13.; float ts=s==0?(k<.25||(k>=.45&&k<.65)?.42:.16):.208; vec2 tu=vec2(u,lp.y)*ts; vec4 ta=texture(uMA,vec3(tu,ly)),tn=texture(uMN,vec3(tu,ly)); float q=exp(-L/1100.)*(s==1?.3:1.); vec3 tc=ta.rgb*ta.rgb; float lum=dot(tc,vec3(.33)),avg=ly==2.?.17:ly==10.?.47:ly==6.?.35:ly==0.?.40:.48; w*=mix(1.,clamp(lum/avg,.35,1.6)*mix(1.,tn.w,.6),q); w*=1.-.30*q*smoothstep(.52,.80,texture(uN2,vec2(u/7.,lp.y/60.)+sd).r); nb=(tn.xy*2.-1.)*q*(s==1?.2:.85); } if(s==2) w*=.9+.2*step(.5,fract(u/(bw*3.))); if(s!=1){ w*=mix(1.,.72,bx(f.y,.0,.05,ay)*(1.-far)); w*=1.+.18*bx(f.y,y0-.06,y0,ay)*bx(f.x,x0-.04,1.04-x0,ax)*(1.-far); } if(lp.y>sz.y-4.) {w*=1.15;m*=.25;nr=0.;}
  float pj=h21(id+sd*177.); vec3 gc=mix(vec3(.018,.030,.040),vec3(.035,.055,.060),fract(sd*3.7));
  float fl=h21(vec2(id.y,sd*37.)); float th=1.-(shop?.85:mix(.34,s==1?.30+.35*step(.6,fl):.26,uNight)); float on=step(th+(s==1&&!shop?.14:0.)*(1.-uNight),pj); float lit=mix(on,(1.-th)*.9,smoothstep(1.2,3.5,mf)); vec3 lc=mix(vec3(1.,.62,.27),vec3(.85,.92,1.),step(.72,h21(id.yy+sd))*.8);
  if(nr>0.&&m>.01){ // hueco de la ventana + cuarto
   vec3 D=-V; vec3 d=vec3(fx?D.z:D.x,D.y,max(dot(D,-N),.03)); vec2 off=d.xy/d.z*(s==1&&!shop?.08:.38); vec2 q=vec2(u,vv)+off, f2=q/S2-id; float m2=bx(f2.x,x0,1.-x0,ax)*bx(f2.y,y0,y1,ay); float mull=s==1?1.:smoothstep(.012-ax,.012+ax,abs(f2.x-.5))*smoothstep(.014-ay,.014+ay,abs(f2.y-(y0+y1)*.52)); if(shop) mull=1.;
   float rn=s==1?2.+floor(fract(sd*9.1)*2.):1.; vec2 RS=vec2(bw*rn,fh); vec3 rm=room(vec2(q.x,q.y),RS,normalize(d),sd,on,lc);
   float ct=fract(pj*43.); if(!shop){ float bl=ct<.22?1.:ct<.5?step(y1-(y1-y0)*fract(pj*7.)*.75,f2.y):0.; if(ct>.8) bl=step(.30,abs(f2.x-.5)/(1.-2.*x0)*.9); vec3 cc=(ct>.8?vec3(.52,.40,.33):vec3(.60,.58,.53))*(.8+.2*sin(f2.x*bw*(ct>.8?26.:0.)+f2.y*fh*(ct>.8?0.:42.))); rm=mix(rm,cc*((uZen*.4+uHor*.45+uSunC*.12*nl*cs)+lc*on*.45*mix(.5,1.,uNight)),bl*.94); }
   IN=rm; im=m*m2*mull*nr; w=mix(w,w*.42,m*(1.-m2)*nr); w=mix(w,vec3(.09,.09,.095),m*m2*(1.-mull)*nr); m=mix(m,m*m2*mull,nr); }
  if(shop&&f.y>.74&&f.y<.95){ float hs=h21(vec2(id.x,sd*51.)); vec3 sc=.5+.5*cos(6.283*(hs+vec3(0.,.33,.67))); w=mix(w,sc*.45,.8*(1.-far)); E+=sc*(.10+1.1*uNight)*step(.35,hs)*(1.-far); }
  al=mix(w,gc,m); gl=m*(s==1?.85:.5); E+=lc*lit*m*(.45+.9*fract(pj*31.))*uNight*1.25*(1.-nr);
  { vec3 tv=fx?vec3(0.,0.,1.):vec3(1.,0.,0.); N=normalize(N+(tv*nb.x+vec3(0.,1.,0.)*nb.y)*(1.-m)); nl=max(dot(N,uSun),0.); } N=normalize(N+vec3(pj-.5,fract(pj*7.)-.5,fract(pj*13.)-.5)*.022*gl*(1.-far)); }
 float ao=mix(.34,1.,smoothstep(0.,110.,wp.y)); if(N.y>.7) ao=mix(ao,1.,.5);
 vec3 amb=mix(uGnd*1.2+uHor*.12,uZen*.75+uHor*.55,N.y*.5+.5); vec3 c=al*(1.-gl*.6)*(uSunC*nl*cs*.95+amb*ao*1.25);
 if(gl>0.){ vec3 R=reflect(-V,N); float F=(im>0.?.075:.10)+.90*pow(1.-max(dot(N,V),0.),5.); if(st>.5&&st<1.5) F=max(F,mix(.30,.17,uNight)); if(im>0.) c=mix(c,IN*(1.-F),im); vec3 rf=R.y<.03?mix(uHor*.42,uGnd,clamp(-R.y*3.,0.,1.)):sky(R); if(R.y<.22) rf*=mix(.45,1.,smoothstep(-.05,.22,R.y+(wp.y-90.)/900.)); c+=rf*F*gl*mix(ao,1.,.4)*1.5; c+=uSunC*pow(max(dot(R,uSun),0.),900.)*9.*gl*cs; }
 c+=E+vec3(1.,.5,.2)*al*uNight*.35*exp(-wp.y/22.);
 o=vec4(fog(c,wp),1.);}`;

S.treV=S.common+`layout(location=0) in vec3 p; layout(location=1) in vec4 n; layout(location=2) in vec4 a; out vec3 wp,wn,lp; flat out vec2 k; void main(){ float r=h21(a.xz)*6.283, c=cos(r),s=sin(r); mat2 R=mat2(c,s,-s,c); vec3 q=p*a.w; q.xz=R*q.xz; float sw=sin(uT*1.4+a.x*.1)*.05*p.y*a.w*.2; q.x+=sw; lp=p; wn=vec3(R*n.xz,n.y).xzy; k=vec2(n.w,h21(a.zx)); wp=a.xyz+q; gl_Position=uVP*vec4(wp,1.); }`;
S.trsV=`#version 300 es
layout(location=0) in vec3 p; layout(location=2) in vec4 a; uniform mat4 uSh; void main(){ gl_Position=uSh*vec4(a.xyz+p*a.w,1.); }`;
S.treF=S.common+`precision highp sampler2DArray;`+S.csh+`uniform sampler2DArray uMA,uMN; in vec3 wp,wn,lp; flat in vec2 k; out vec4 o; void main(){ vec3 N=normalize(wn),V=uCam-wp; float L=length(V); V/=L; vec3 w=abs(normalize(lp-vec3(0.,6.3,0.))); vec2 tu=w.x>w.z?lp.zy:lp.xy; if(w.y>.75) tu=lp.xz; tu*=.42; tu+=k.y; vec4 a=texture(uMA,vec3(tu,15.)),b=texture(uMN,vec3(tu,15.)),t2=texture(uN2,lp.zy*.09+lp.x*.05+k.y); float near=exp(-L/420.);
 // borde de hojas: recorta huecos cerca de la silueta
 if(k.x>.5&&uRefl<.5){ float e=1.-abs(dot(N,V)); if(a.a<(e*.80-.18)*near) discard; }
 N=normalize(N+(vec3(b.x-.5,0.,b.y-.5)*1.5*near+(vec3(t2.r,t2.g,t2.b)-.5)*.9)); float cs=cshadow(wp)*csh(wp+normalize(wn)*.9+vec3(0.,.6,0.)); vec3 hoja=mix(vec3(.9,1.,.75),vec3(1.25,1.02,.62),fract(k.y*7.3)); vec3 al=k.x>.5?a.rgb*a.rgb*hoja*mix(1.,1.25,near)*(.65+.7*t2.r):vec3(.085,.062,.045)*(.5+a.a); float ao=mix(.40,1.,smoothstep(3.5,9.2,lp.y))*mix(1.,b.w,near); float nl=max(dot(N,uSun),0.); float tr=pow(max(dot(-V,uSun),0.),3.)*.45*k.x; vec3 c=al*(uSunC*(nl*.85+tr+.07)*mix(.25,1.,cs)*cs+(uZen*.8+uHor*.55)*ao*(.7+.4*N.y))+al*vec3(1.,.5,.2)*uNight*.8*ao; o=vec4(fog(c,wp),1.); }`;

// ---------- aviones y misiles ----------
S.objV=S.common+`layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 mp;
uniform mat4 uM,uSh; uniform vec4 uCtl; out vec3 wp,wn,op,on; flat out float mt; out vec4 sc;
vec3 rot(vec3 v,vec3 k,float a){float c=cos(a),s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}
void main(){ vec3 q=p,m=n; vec3 X=vec3(1.,0.,0.); int k=int(mp.y+.5);
 vec3 h=vec3(0.),ax=X; float a=0.;
 if(k==1){h=vec3(0.,.12,5.75);a=uCtl.x-uCtl.y;} else if(k==2){h=vec3(0.,.12,5.75);a=uCtl.x+uCtl.y;}
 else if(k==3){h=vec3(0.,.1,2.5);a=-uCtl.y*1.3+uCtl.w;} else if(k==4){h=vec3(0.,.1,2.5);a=uCtl.y*1.3+uCtl.w;}
 else if(k==5){h=vec3(0.,1.5,6.0);ax=normalize(vec3(0.,2.1,.95));a=uCtl.z;}
 if(a!=0.){q=rot(q-h,ax,a)+h;m=rot(m,ax,a);}
 op=p;on=n;mt=mp.x; vec4 w=uM*vec4(q,1.); wp=w.xyz; wn=mat3(uM)*m; sc=uSh*w; gl_Position=uVP*w;}`;
S.objF=S.common+`in vec3 wp,wn,op,on; flat in float mt; in vec4 sc; out vec4 o;
uniform sampler2D uSkin; uniform sampler2DShadow uShT; uniform float uShOn,uAB,uDmg,uHeat; uniform vec3 uC0,uC1,uC2,uAcc;
void main(){
 vec3 N=normalize(wn),V=uCam-wp; float L=length(V); V/=L; if(dot(N,V)<0.&&mt>3.5&&mt<4.5) N=-N;
 vec3 al=vec3(.3); float ro=.42,me=0.,em=0.; vec3 E=vec3(0.); int m=int(mt+.5);
 if(m==0||m==1){
  float up=smoothstep(.42,.58,abs(on.y));
  vec2 ut=vec2((op.z+8.)/16.,(op.x+5.5)/16.), us=vec2((op.z+8.)/16.,(11.+3.9-op.y)/16.);
  vec3 k=mix(texture(uSkin,us).rgb,texture(uSkin,ut).rgb,up);
  float bel=smoothstep(.15,-.45,on.y); vec2 cq=mix(op.zy,op.zx,up); k.g=smoothstep(.40,.56,k.g*.75+.12+(texture(uN2,cq*.045+.37).g-.5)*1.15+(texture(uN2,cq*.16).b-.5)*.18);
  al=mix(mix(uC0,uC1,k.g),uC2,bel*(1.-k.g*.35));
  float g=texture(uN2,op.zx*vec2(.11,.23)).r,g2=texture(uN2,op.zx*vec2(.035,.6)).b;
  al*=.80+.26*g+.18*g2; al*=mix(.34,1.,smoothstep(.0,1.,k.r));
  if(m==1) al=mix(al,uC1*1.15,.75);
  al=mix(al,uAcc,k.b*.9);
  float d2=smoothstep(.62-uDmg*.55,.72-uDmg*.45,texture(uN2,op.zy*.13+op.x*.1).g)*step(.05,uDmg); al=mix(al,vec3(.012),d2*.9);
  ro=.36+.22*g+d2*.4; me=.12;
 } else if(m==2){ float s=.5+.5*sin(atan(op.x,op.y-.32)*18.); al=mix(vec3(.10,.085,.07),vec3(.30,.255,.21),s)*(1.15-.5*smoothstep(6.,7.1,op.z)); ro=.38;me=.85;
   E=vec3(1.,.25,.05)*uAB*smoothstep(6.4,7.1,op.z)*.35; }
 else if(m==3){ al=vec3(.045,.036,.016); ro=.06; me=0.;
   float fr=smoothstep(.035,.02,abs(op.z+1.95)); al=mix(al,uC1,fr); ro=mix(ro,.5,fr);
   float pil=smoothstep(.34,.2,length((op-vec3(0.,1.28,-2.75))*vec3(1.,1.1,.8))); al=mix(al,vec3(.10,.10,.09),pil*.8*(1.-fr)); }
 else if(m==4){ al=vec3(.015); ro=.8; if(op.z>4.){ float r=length(op.xy-vec2(0.,.32)); float q=smoothstep(.6,.0,r); E=mix(vec3(1.,.28,.05),vec3(.95,.75,1.),q*uAB)*(.05+uAB*3.4)*(.25+q)*(.92+.08*sin(uT*70.)); } }
 else if(m==5){ al=vec3(.52,.55,.57); ro=.35; me=.1; float b=smoothstep(.02,.0,abs(abs(op.z+.05)-.55)-.035); al=mix(al,vec3(.12),b); }
 else if(m==6){ al=mix(vec3(.085,.09,.095),vec3(.7),smoothstep(-1.42,-1.46,op.z)); ro=.3; me=.2; }
 else if(m==7){ E=(op.x<0.?vec3(4.,.1,.05):vec3(.1,4.,.5)); al=vec3(.1);} 
 float sh=cshadow(wp); 
 if(uShOn>.5){ vec3 q=sc.xyz*.5+.5; float b=.0025; vec2 e=vec2(1./1024.); float s=0.;
  for(int i=0;i<4;i++) s+=texture(uShT,vec3(q.xy+e*vec2(float(i&1)*1.5-.75,float(i>>1)*1.5-.75),q.z-b)); 
  if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.) sh*=s*.25; }
 vec3 H=normalize(uSun+V); float nl=max(dot(N,uSun),0.),nv=max(dot(N,V),.04),nh=max(dot(N,H),0.),vh=max(dot(V,H),0.);
 vec3 f0=mix(vec3(.04),al,me); if(m==3) f0=vec3(.26,.21,.12);
 vec3 F=f0+(1.-f0)*pow(1.-vh,5.); float a=max(ro*ro,.012),k=(ro+1.)*(ro+1.)*.125;
 float G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k))*.25;
 vec3 c=(al*(1.-me)/1.35+F*min(D_GGX(nh,a)*G,18.))*uSunC*nl*sh;
 vec3 R=reflect(-V,N); vec3 amb=mix(uGnd,uZen*.75+uHor*.55,N.y*.5+.5);
 vec3 fa=f0+(max(vec3(1.-ro),f0)-f0)*pow(1.-nv,5.);
 vec3 refl=mix(sky(R),amb,smoothstep(.1,.75,ro)); 
 float ao=mix(.62,1.,smoothstep(-1.,.4,on.y));
 c+=(al*(1.-me)*amb*ao+refl*fa*mix(.5,1.,sh))*.95+E;
 o=vec4(L>900.?fog(c,wp):c,1.);}`;
S.shV=`#version 300 es
layout(location=0) in vec3 p; uniform mat4 uM,uSh; void main(){gl_Position=uSh*uM*vec4(p,1.);}`;
S.shF=`#version 300 es
precision mediump float; void main(){}`;

// ---------- ruido 3D y nubes ----------
S.n3F=`#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform float uZ;
vec3 h3(vec3 p){uvec3 q=uvec3(ivec3(p))*uvec3(1597334673u,3812015801u,2798796415u);uint n=q.x^q.y^q.z;uvec3 r=n*uvec3(1597334673u,3812015801u,2798796415u);return vec3(r)*(1./4294967295.);}
float wor(vec3 p,float f){p*=f;vec3 i=floor(p),q=fract(p);float d=1.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z);vec3 r=g+h3(mod(i+g,f)+f*3.)-q;d=min(d,dot(r,r));}return 1.-clamp(d,0.,1.);}
float per(vec3 p,float f){p*=f;vec3 i=floor(p),q=fract(p),u=q*q*q*(q*(q*6.-15.)+10.);float r=0.;for(int k=0;k<8;k++){vec3 g=vec3(k&1,(k>>1)&1,k>>2);vec3 v=h3(mod(i+g,f)+17.)*2.-1.;vec3 w=mix(1.-u,u,g);r+=w.x*w.y*w.z*dot(v,q-g);}return r;}
void main(){vec3 p=vec3(uv,uZ);float pf=per(p,4.)+.5*per(p,8.)+.25*per(p,16.);pf=clamp(pf*.9+.5,0.,1.);
 float w1=wor(p,4.)*.625+wor(p,8.)*.25+wor(p,16.)*.125,w2=wor(p,8.)*.6+wor(p,16.)*.4,w3=wor(p,6.)*.5+wor(p,12.)*.5;
 float r=clamp((pf-(w1-1.))/(2.-w1),0.,1.); r=clamp(mix(pf,1.,w1*.55)*w1*1.25,0.,1.);
 o=vec4(r,w2,w3,1.);}`;
S.cloudLib=`uniform sampler3D uN3;
float dens(vec3 p,bool hi){ float h=(p.y-CB)/(CT-CB); if(h<0.||h>1.) return 0.; float cv=covr(p.xz); if(cv<.02) return 0.;
 vec3 q=p+vec3(uT*14.,0.,uT*5.); float s=textureLod(uN3,q/3100.,0.).r;
 float top=mix(.32,1.,cv*cv); float hg=smoothstep(0.,.07,h)*(1.-smoothstep(top*.45,top,h));
 float d=s*hg*(.35+.95*cv)-(1.-cv)*.36-.16; if(d<=0.) return 0.;
 if(hi){ float e=textureLod(uN3,q/610.,0.).g*.65+textureLod(uN3,q/190.,0.).b*.35; d-=(1.-e)*.27*(1.-clamp(d*1.6,0.,.85)); }
 return clamp(d*2.6,0.,1.); }`;
S.cloudF=S.common+S.cloudLib+`in vec2 uv; layout(location=0) out vec4 o; layout(location=1) out vec4 o2;
uniform mat4 uIVP,uPVP; uniform sampler2D uHist,uHistD,uDepth; uniform float uFr,uHasH; uniform int uSteps; uniform vec2 uNF;
float hg(float c,float g){float g2=g*g;return (1.-g2)/(12.566*pow(1.+g2-2.*g*c,1.5));}
void main(){
 vec4 a=uIVP*vec4(uv*2.-1.,1.,1.); vec3 d=normalize(a.xyz/a.w); 
 float t0=0.,t1=0.; float ta=(CB-uCam.y)/d.y,tb=(CT-uCam.y)/d.y; 
 if(abs(d.y)<1e-4){ if(uCam.y>CB&&uCam.y<CT){t0=0.;t1=26000.;} } else { t0=max(min(ta,tb),0.); t1=min(max(ta,tb),34000.); }
 // tope con terreno (profundidad de la escena si está lejos)
 float z=texture(uDepth,uv).r; float ld=uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); if(z<1.&&ld>700.) t1=min(t1,ld*1.02);
 vec3 C=vec3(0.); float T=1.,dm=0.,dw=0.;
 if(t1>t0){
  float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+uFr*5.588238,vec2(.06711056,.00583715))));
  float c=dot(d,uSun); float ph=mix(hg(c,.62),hg(c,-.18),.42)*3.6+.22;
  vec3 amT=uZen*.95+uHor*.55, amB=uHor*.42+uGnd*.25;
  float t=t0, n=float(uSteps); float ds=max(38.,t*.052)*(56./n); t+=ds*(.03+.97*j);
  for(int i=0;i<uSteps;i++){ if(t>t1||T<.015) break; vec3 p=uCam+d*t; ds=max(38.,t*.052)*(56./n);
   float e=dens(p,t<9000.);
   if(e>0.){ float od=0.,ls=60.; vec3 q=p; for(int k=0;k<4;k++){ q+=uSun*ls; od+=dens(q,k<1)*ls; ls*=1.9; }
    float h=(p.y-CB)/(CT-CB); float be=exp(-od*.0085)*.80+exp(-od*.0018)*.26; float pw=1.-.55*exp(-e*ds*.03-e*3.);
    vec3 li=uSunC*be*pw*ph*1.05+mix(amB,amT,clamp(h*1.25,0.,1.))*.62;
    float tr=exp(-e*ds*.016); vec3 f=fog(li,p); C+=T*(1.-tr)*f; dm+=T*(1.-tr)*t; dw+=T*(1.-tr); T*=tr; }
   else ds*=1.35;
   t+=ds; }
 }
 float al=1.-T; float md=dw>1e-3?dm/dw:20000.; 
 float fa=smoothstep(33000.,18000.,md); C*=fa; al*=fa;
 vec4 cur=vec4(C,al); if(bad(cur)||bad(vec4(md))){cur=vec4(0.);md=20000.;dw=0.;}
 if(uHasH>.5){ vec4 pc=uPVP*vec4(uCam+d*md,1.); vec2 pu=pc.xy/pc.w*.5+.5;
  if(pc.w>0.&&pu.x>0.&&pu.x<1.&&pu.y>0.&&pu.y<1.){ vec4 h=texture(uHist,pu); float hd=texture(uHistD,pu).r; 
   float k=.93; if(bad(h)||bad(vec4(hd))) k=0.; if(k>0.) cur=mix(cur,h,k); if(k==0.){} else if(dw<=1e-3) md=hd; else md=mix(md,hd,k*(h.a>.02?1.:0.));} }
 o=clamp(cur,vec4(0.),vec4(60.,60.,60.,1.)); o2=vec4(clamp(md,1.,40000.),0.,0.,1.);}`;
// mezcla nubes + escena
S.mixV=S.common+S.cloudLib+`out vec2 uv; flat out float vd; void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;
 vd=dens(uCam,true)*.6+dens(uCam+vec3(40.,20.,30.),false)*.4; gl_Position=vec4(p*2.-1.,1.,1.);}`;
S.mixF=S.common+`in vec2 uv; flat in float vd; out vec4 o; uniform sampler2D uCol,uDepth,uCl,uClD; uniform vec2 uNF;
void main(){ vec3 c=texture(uCol,uv).rgb; float z=texture(uDepth,uv).r; float L=uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); if(z>=1.) L=1e6;
 vec2 e=.75/vec2(textureSize(uCl,0)); vec4 k=(texture(uCl,uv)*2.+texture(uCl,uv+e*vec2(1.,.4))+texture(uCl,uv+e*vec2(-1.,-.4))+texture(uCl,uv+e*vec2(-.4,1.))+texture(uCl,uv+e*vec2(.4,-1.)))/6.; float md=texture(uClD,uv).r; float w=smoothstep(md*.55,md*1.02,L);
 vec3 mist=uHor*.62+uSunC*.12+uZen*.2; c=mix(c,mist,(1.-exp(-min(L,250.)*vd*.012))*.85);
 vec3 r=c*(1.-k.a*w)+k.rgb*w; if(bad(vec4(r,1.))) r=bad(vec4(c,1.))?uHor:c; o=vec4(min(r,vec3(200.)),1.);}`;

// ---------- estelas y partículas ----------
S.ribF=S.common+`in vec2 uv; in float al; flat in float kd; in vec3 wp; out vec4 o; void main(){ float r=abs(uv.y);
 if(kd<.5){ float n=texture(uN2,vec2(uv.x*.013,uv.y*.11+.3)).g*.6+texture(uN2,vec2(uv.x*.05,uv.y*.23)).a*.4;
  float a=al*smoothstep(1.,.15,r+(n-.5)*.9); vec3 c=uSunC*.27*cshadow(wp)*(1.-uv.y*.25)+uZen*.55+uHor*.22; c=fog(c,wp); o=vec4(c*a,a);} 
 else if(kd<1.5){ float g=exp(-r*r*5.); o=vec4((vec3(1.,.62,.22)*3.+vec3(6.)*exp(-r*r*30.))*g*al,0.);} 
 else if(kd<2.5){ float x=uv.x; float w=mix(1.,.25,x); float g=smoothstep(w,0.,r); float dia=.6+.8*pow(.5+.5*cos(x*38.),3.)*exp(-x*2.2); float f=(1.-x)*(1.-x)*(.9+.1*sin(uT*90.+x*20.));
  o=vec4(mix(vec3(1.,.30,.08),vec3(.55,.55,1.3),exp(-x*4.)*g)*g*dia*f*al*3.2,0.);} 
 else { float a=al*smoothstep(1.,0.,r); vec3 c=uSunC*.3+uZen*.6+uHor*.3; o=vec4(c*a,a);} }`;
S.parV=S.common+`layout(location=0) in vec4 p; layout(location=1) in vec4 c; layout(location=2) in vec4 e; uniform vec3 uR,uU;
out vec2 uv; out vec4 vc; flat out vec4 ve; out vec3 wp; void main(){ int i=gl_VertexID; vec2 q=vec2((i==1||i==2||i==4)?1.:-1.,(i==2||i==4||i==5)?1.:-1.); if(i==3)q=vec2(-1.,-1.); if(i==0)q=vec2(-1.,-1.);
 float a=e.x; vec2 r=vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a)); wp=p.xyz+(uR*r.x+uU*r.y)*p.w; uv=q; vc=c; ve=e; gl_Position=uVP*vec4(wp,1.);}`;
S.parF=S.common+`in vec2 uv; in vec4 vc; flat in vec4 ve; in vec3 wp; uniform vec3 uR,uU; out vec4 o; void main(){ float r=length(uv); if(r>1.) discard; int k=int(ve.y+.5);
 if(k==2){ float g=exp(-r*r*7.)+.35*exp(-r*r*60.)*4.; o=vec4(vc.rgb*g*vc.a*(1.-r),0.); return; }
 vec2 q=uv*.16+ve.z; float n=texture(uN2,q).r*.45+texture(uN2,q*2.7+uT*.004).g*.35+texture(uN2,q*6.).b*.2;
 float a=smoothstep(.0,.42,(1.-r)*1.15-(1.-n)*.62+.12);
 if(k==0){ float ca=cos(ve.x),sa=sin(ve.x); vec2 s=vec2(uv.x*ca-uv.y*sa,uv.x*sa+uv.y*ca); vec3 N=normalize(uR*s.x+uU*s.y+cross(uR,uU)*sqrt(max(0.,1.-r*r))+(n-.5)*1.6);
  float l=clamp(dot(N,uSun)*.5+.5,0.,1.); vec3 c=vc.rgb*(uSunC*.42*l*l*cshadow(wp)+uZen*.7+uHor*.3)*(.55+n*.9); a*=vc.a; if(length(wp-uCam)>900.) c=fog(c,wp); o=vec4(c*a,a);} 
 else { float t=clamp(n*1.5-ve.w*1.15+.35-(r*.35),0.,1.); vec3 c=mix(vec3(.05,.022,.012),mix(vec3(1.5,.36,.06),vec3(6.,3.3,1.35),smoothstep(.42,1.,t)),smoothstep(.12,.52,t)); float b=a*vc.a; o=vec4(c*b*vc.rgb*1.25,b*mix(.85,.25,t)); } }`;

// ---------- postproceso ----------
S.dnF=`#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uCol; uniform vec2 uPx; uniform float uTh;
void main(){ vec3 c=vec3(0.); c+=texture(uCol,uv+uPx*vec2(-1.,-1.)).rgb+texture(uCol,uv+uPx*vec2(1.,-1.)).rgb+texture(uCol,uv+uPx*vec2(-1.,1.)).rgb+texture(uCol,uv+uPx*vec2(1.,1.)).rgb; c*=.25;
 c=min(c,vec3(24.)); if(uTh>0.){ float l=max(c.r,max(c.g,c.b)); c*=max(l-uTh,0.)/max(l,.001);} o=vec4(c,1.);}`;
S.upF=`#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uCol; uniform vec2 uPx;
void main(){ vec3 c=texture(uCol,uv).rgb*4.; for(int i=0;i<4;i++){ vec2 d=vec2(i&1,i>>1)*2.-1.; c+=texture(uCol,uv+d*uPx).rgb*1.; c+=texture(uCol,uv+vec2(i<2?d.x*0.+float(i*2-1):0.,i<2?0.:float((i-2)*2-1))*uPx*1.4).rgb*2.; } o=vec4(c/16.,1.);}`;
S.outF=`#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uCol,uBl; uniform vec3 uSunP,uSunCol; uniform float uAsp,uG,uHurt,uEx,uFr,uBlur;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){ vec2 q=uv-.5; vec3 c;
 if(uBlur>.01){ c=vec3(0.); for(int i=0;i<6;i++){ float s=1.-uBlur*.045*float(i)/5.*smoothstep(.12,.7,length(q)); c+=texture(uCol,.5+q*s).rgb; } c/=6.; } else c=texture(uCol,uv).rgb;
 vec3 b=texture(uBl,uv).rgb; c+=b*.16;
 if(uSunP.z>0.){ vec2 d=(uv-uSunP.xy)*vec2(uAsp,1.); float r=length(d); c+=uSunCol*uSunP.z*(.055*exp(-r*3.2)+.05*exp(-r*18.)+.02*exp(-abs(d.y)*70.)*exp(-abs(d.x)*3.5));
  vec2 g=(.5-uSunP.xy); for(int i=1;i<4;i++){ vec2 e=(uv-(uSunP.xy+g*(float(i)*.62+.35)))*vec2(uAsp,1.); float rr=.028*float(i)+.014; c+=uSunCol*uSunP.z*.006*smoothstep(rr,rr*.75,length(e))*vec3(1.,.8+.1*float(i),.6+.2*float(i)); } }
 c*=uEx; c=max(mix(vec3(dot(c,vec3(.25,.65,.10))),c,1.14),0.); c=aces(c); c=pow(c,vec3(1./2.2));
 c=mix(c,c*c*(3.-2.*c),.32); float v=dot(q,q); c*=1.-v*.42;
 float e=smoothstep(.95-uG*.85,1.25-uG*.6,length(q)*1.55); c=mix(c,vec3(0.),e*min(uG*1.3,1.)); 
 c=mix(c,vec3(.55,.02,.0),smoothstep(.35,.85,length(q))*uHurt*.65);
 float n=fract(sin(dot(gl_FragCoord.xy+uFr,vec2(12.9898,78.233)))*43758.5453)-.5; o=vec4(c+n*.012,1.);}`;
// limpiar el vértice de estelas (tabla explícita)
S.ribV=S.common+`layout(location=0) in vec4 p0; layout(location=1) in vec4 p1; layout(location=2) in vec4 d0; layout(location=3) in vec4 d1; layout(location=4) in vec4 e;
out vec2 uv; out float al; flat out float kd; out vec3 wp; void main(){ int i=gl_VertexID; bool b=(i==2||i==4||i==5); float s=(i==1||i==3||i==4)?1.:-1.;
 vec4 P=b?p1:p0,D=b?d1:d0; vec3 v=normalize(P.xyz-uCam); vec3 sd=cross(D.xyz,v); float l=length(sd); sd=l>1e-4?sd/l:vec3(1.,0.,0.);
 wp=P.xyz+sd*s*P.w; uv=vec2(b?e.y:e.x,s); al=D.w; kd=e.z; gl_Position=uVP*vec4(wp,1.);}`;
