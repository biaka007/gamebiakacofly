// Materiales de la arquitectura: atlas de 16 texturas generado en la GPU (color+relieve, normal+rugosidad+oclusión)
// y sombreador por capas: base, suciedad y escurrimientos, liquen o pátina, humedad y reflejos.
S.matLib=`
float hh1(vec2 p){ uvec2 q=uvec2(ivec2(p))*uvec2(1597334673u,3812015801u); uint n=(q.x^q.y)*1597334673u; n^=n>>15; n*=2798796415u; n^=n>>13; return float(n)*(1./4294967295.); }
float vn(vec2 u,float f,float s){ vec2 p=u*f,i=floor(p),q=p-i; q=q*q*(3.-2.*q); vec2 o=vec2(s*17.,s*31.); float a=hh1(mod(i,f)+o),b=hh1(mod(i+vec2(1,0),f)+o),c=hh1(mod(i+vec2(0,1),f)+o),d=hh1(mod(i+1.,f)+o); return mix(mix(a,b,q.x),mix(c,d,q.x),q.y); }
float fb(vec2 u,float f,float s){ float r=0.,a=.5; for(int i=0;i<5;i++){ r+=a*vn(u,f,s+float(i)); f*=2.; a*=.5; } return r/.97; }
vec3 wor2(vec2 u,float f,float s){ vec2 p=u*f,i=floor(p),q=p-i; float d1=9.,d2=9.,id=0.; for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){ vec2 g=vec2(x,y),c=mod(i+g,f)+s*13.; vec2 r=g+vec2(hh1(c),hh1(c+57.))*.9-q; float d=dot(r,r); if(d<d1){d2=d1;d1=d;id=hh1(c+91.);} else d2=min(d2,d); } return vec3(sqrt(d1),sqrt(d2),id); }
// aparejo: devuelve distancia al borde (en celdas de alto 1), posición local y azar por pieza
vec4 apar(vec2 u,vec2 n,float off,float s){ vec2 p=u*n; float r=floor(p.y); p.x+=off*mod(r,2.); vec2 i=floor(p),f=p-i; i.x=mod(i.x,n.x); vec2 e=min(f,1.-f)*vec2(n.y/n.x,1.); return vec4(min(e.x,e.y),hh1(i+s*29.),f); }
// color (xyz) y altura (w); ro: rugosidad
vec4 pieza(int m,vec2 u,out float ro){ vec3 c=vec3(.5); float h=.5; ro=.85; float g=fb(u,16.,1.),f=fb(u,64.,2.),l=fb(u,4.,3.);
 if(m==0){ vec4 a=apar(u,vec2(4.,8.),.5,1.); float j=smoothstep(.015,.06,a.x); float pit=smoothstep(.62,.75,fb(u,48.,5.)); c=vec3(.50,.45,.365)*(.80+.28*a.y+.16*(g-.5)+.16*(f-.5)); c=mix(c,c*vec3(.78,.74,.68),pit*.6+.25*smoothstep(.5,.75,l)); c=mix(c*.48,c,j); h=j*(.62+.08*a.y+.12*f)-.12*pit; }
 else if(m==1){ vec4 a=apar(u,vec2(10.,14.),.5,2.); float cu=1.-a.w; float j=smoothstep(.0,.05,min(a.z,1.-a.z)); float bo=smoothstep(.0,.10,a.w); c=mix(vec3(.060,.072,.088),vec3(.125,.135,.150),a.y)*(.8+.4*g); c=mix(c,vec3(.14,.125,.115),step(.9,a.y)*.7); c*=mix(.35,1.,j*bo); h=(.35+.5*cu)*mix(.3,1.,j)*mix(.2,1.,bo)+.10*f; ro=.48+.2*f; }
 else if(m==2){ vec4 a=apar(u,vec2(10.,32.),.5,3.); float e=a.x+.06*(f-.5); float j=smoothstep(.08,.19,e); vec3 b=mix(vec3(.30,.105,.060),vec3(.40,.175,.105),a.y); b=mix(b,vec3(.17,.075,.055),step(.86,fract(a.y*7.3))); b*=.8+.4*f; c=mix(vec3(.40,.37,.32)*(.75+.4*f),b,j); c*=.85+.3*l; h=j*(.6+.18*fract(a.y*5.)+.14*f)+.12*f; ro=.88; }
 else if(m==3){ vec2 p=u*vec2(12.,10.); vec2 i=floor(p),q=p-i; float r=hh1(mod(i,vec2(12.,10.))+77.); float w=sin(q.x*PI); float lap=smoothstep(0.,.10,q.y); c=mix(vec3(.36,.135,.065),vec3(.52,.235,.12),r)*(.75+.5*g); c=mix(c,vec3(.20,.12,.085),smoothstep(.55,.8,f)*.6); c*=mix(.32,1.,lap)*mix(.35,1.,smoothstep(0.,.45,w)); h=w*.55+(1.-q.y)*.32*lap+.08*f; ro=.8; }
 else if(m==4){ float p=u.x*8.,q=fract(p); float s=smoothstep(.06,.02,abs(q-.5)); c=vec3(.33,.355,.375)*(.82+.25*hh1(vec2(floor(p),5.))+.28*(l-.5)+.15*(f-.5)); c*=mix(1.,.72,smoothstep(.14,.05,abs(q-.5))*(1.-s)); float t=smoothstep(.012,.0,abs(fract(u.y*2.+.5*mod(floor(p),2.))-.5)); c*=1.-.3*t; h=.35+s*.6+.05*(l-.5); ro=.38+.25*g; }
 else if(m==5){ vec4 a=apar(u,vec2(4.,8.),.5,5.); float j=smoothstep(.008,.03,a.x); c=mix(vec3(.50,.47,.43),vec3(.60,.585,.56),a.y)*(.92+.14*g); c*=mix(.35,1.,j); float ab=sin(a.z*PI)*sin(a.w*PI); h=.5*j+.34*ab*(.5+.7*a.y)+.14*l; ro=.24+.14*a.y+.10*f; }
 else if(m==6){ vec2 p=u*vec2(1.,2.); vec4 a=apar(u,vec2(2.,4.),0.,6.); float j=smoothstep(.0,.018,a.x); vec2 t=abs(vec2(a.z,a.w)-.5); float hole=smoothstep(.030,.022,length((t-vec2(.34,.28))*vec2(2.,1.))); c=vec3(.37,.36,.345)*(.86+.14*a.y+.34*(l-.5)+.22*(f-.5)); float v=fb(vec2(u.x,fract(u.y*.5)),32.,8.); c*=.93+.14*v; float po=smoothstep(.74,.80,fb(u,90.,9.)); c=mix(c,c*.6,max(hole,po*.45)); c*=mix(.6,1.,j); h=.6*j-.5*hole-.25*po+.1*f; ro=.82; }
 else if(m==7){ float b=vn(u*vec2(1.,1.),128.,4.),d=fb(u,32.,6.); c=mix(vec3(.040,.060,.020),vec3(.105,.128,.046),d*.65+b*.45); c=mix(c,vec3(.19,.165,.075),smoothstep(.58,.78,fb(u,8.,12.))*.55); c=mix(c,vec3(.35,.33,.10),step(.982,hh1(floor(u*96.)+7.))*.7); h=b*.6+d*.4; c*=.55+.75*b; ro=.95; }
 else if(m==8){ vec2 p=u+(vec2(vn(u,8.,1.),vn(u,8.,2.))-.5)*.006; vec4 a=apar(p,vec2(12.,12.),.5,8.); float j=smoothstep(.04,.16,a.x); c=mix(vec3(.26,.245,.225),vec3(.40,.375,.34),a.y)*(.82+.36*f); c=mix(vec3(.13,.12,.105),c,j); h=j*(.5+.15*a.y+.14*sin(a.z*PI)*sin(a.w*PI))+.1*f; ro=.8; }
 else if(m==9){ vec2 p=u+(vec2(vn(u,12.,4.),vn(u,12.,5.))-.5)*.008; vec4 a=apar(p,vec2(5.,10.),.5,9.); float j=smoothstep(.02,.12,a.x+.03*(f-.5)); c=mix(vec3(.385,.355,.295),vec3(.45,.415,.345),a.y)*(.68+.6*g); float er=smoothstep(.5,.75,fb(u,20.,14.)); c=mix(c,vec3(.19,.18,.165),er*.55); c=mix(c,vec3(.30,.31,.20),smoothstep(.64,.8,fb(u,12.,18.))*.45); c*=mix(.70,1.,j); h=j*(.5+.16*a.y+.18*g)-.18*er+.14*f; ro=.9; }
 else if(m==10){ float tr=fb(u*vec2(1.,1.),40.,10.); c=vec3(.52,.50,.455)*(.86+.24*(l-.5)+.20*(tr-.5)); float cr=abs(fb(u,6.,21.)-.5); c*=mix(.72,1.,smoothstep(.0,.010,cr+.006*step(.5,l))); float ca=smoothstep(.70,.74,fb(u,7.,30.)); c=mix(c,vec3(.36,.27,.20)*(.7+.5*f),ca*.55); h=.5+.3*tr+.16*f-.28*ca; ro=.9; }
 else if(m==11){ vec4 a=apar(u+(vec2(vn(u,10.,4.),vn(u,10.,8.))-.5)*.007,vec2(4.,8.),.5,11.); float j=smoothstep(.02,.20,a.x); float sp=hh1(floor(u*256.)); c=mix(vec3(.23,.215,.20),vec3(.38,.345,.305),a.y)*(.72+.34*sp+.3*(g-.5)); c=mix(c,vec3(.17,.15,.125),smoothstep(.55,.8,l)*.4); c=mix(vec3(.11,.10,.088),c,smoothstep(.01,.07,a.x)); h=j*(.55+.35*g)+.12*f; ro=.86; }
 else if(m==12){ vec3 w=wor2(u,40.,3.),v=wor2(u,90.,5.); float k=smoothstep(.1,.5,w.y-w.x); c=mix(vec3(.15,.125,.10),vec3(.36,.335,.30),w.z*.7+.3*v.z)*(.45+.65*k); c*=.8+.3*l; h=k*.7+.3*v.z; ro=.95; }
 else if(m==13){ c=vec3(.50)*(.90+.14*(g-.5)+.12*(f-.5)); float rs=smoothstep(.70,.82,fb(u,10.,33.)); c=mix(c,vec3(.30,.20,.14),rs*.30); h=.5+.05*f-.1*rs; ro=.40+.25*rs+.12*f; }
 else if(m==14){ float p=u.x*10.,i=floor(p),q=p-i; float gr=fb(vec2(fract(u.x+hh1(vec2(i,3.))),fract(u.y*.12+hh1(vec2(i,9.)))),64.,15.); c=vec3(.42,.30,.19)*(.62+.35*hh1(vec2(i,1.))+.42*(gr-.3)); float j=smoothstep(.0,.05,min(q,1.-q)); c*=mix(.3,1.,j); h=j*.6+gr*.3; ro=.72; }
 else { vec3 w=wor2(u,22.,7.); c=mix(vec3(.030,.055,.014),vec3(.105,.150,.040),w.z*.6+.5*f)*(.35+.9*smoothstep(.55,.0,w.x)); h=1.-w.x; ro=.7; }
 return vec4(max(c,0.),clamp(h,0.,1.)); }`;
S.matF=`#version 300 es
precision highp float; precision highp int;
#define PI 3.14159265
in vec2 uv; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; uniform int uM;`+S.matLib+`
void main(){ float ro,r; vec4 a=pieza(uM,uv,ro); float e=1./512.; float l=pieza(uM,fract(uv-vec2(e,0.)),r).w,q=pieza(uM,fract(uv+vec2(e,0.)),r).w,d=pieza(uM,fract(uv-vec2(0.,e)),r).w,t=pieza(uM,fract(uv+vec2(0.,e)),r).w;
 vec2 g=vec2(l-q,d-t)*1.6; g/=sqrt(1.+dot(g,g)); float av=0.; for(int i=0;i<8;i++){ float k=float(i)*.785; av+=pieza(uM,fract(uv+vec2(cos(k),sin(k))*e*7.),r).w; } float ao=clamp(1.-(av/8.-a.w)*1.5,.35,1.);
 o0=vec4(sqrt(a.rgb),a.w); o1=vec4(g*.5+.5,ro,ao); }`;
// repeticiones por metro, relieve y metal de cada capa
S.matTab=`const float MS[16]=float[16](.208,.24,.42,.28,.20,.072,.13,.17,.25,.185,.16,.17,.30,.33,.55,.45);
const float MB[16]=float[16](.9,1.1,.9,1.3,.8,.40,.8,1.2,1.1,1.35,.8,1.4,1.2,.35,.9,1.4);`;
S.arcV=S.common+`layout(location=0) in vec3 p; layout(location=1) in vec2 t; layout(location=2) in vec4 n; layout(location=3) in vec4 a; layout(location=4) in vec4 c; layout(location=5) in vec4 i0; uniform float uMov; out vec3 wp,wn,tin; out vec2 uv; out float vao,ly; flat out vec4 mt;
void main(){ float r=i0.w; vec2 k=r<.5?vec2(1.,0.):r<1.5?vec2(0.,1.):r<2.5?vec2(-1.,0.):vec2(0.,-1.); mat2 R=mat2(k.x,-k.y,k.y,k.x); wp=vec3(R*p.xz,p.y).xzy+i0.xyz; wn=vec3(R*n.xz,n.y).xzy; uv=t; vao=a.y/255.; mt=vec4(a.x,a.z,a.w,h21(i0.xz*.013)); tin=c.rgb/80.; ly=p.y; if(a.x>14.5&&a.x<15.5) wp.x+=sin(uT*1.7+wp.x*.3+wp.z*.2)*.05; gl_Position=uVP*vec4(wp,1.); }`;
S.arsV=`#version 300 es
layout(location=0) in vec3 p; layout(location=5) in vec4 i0; uniform mat4 uSh; void main(){ float r=i0.w; vec2 k=r<.5?vec2(1.,0.):r<1.5?vec2(0.,1.):r<2.5?vec2(-1.,0.):vec2(0.,-1.); mat2 R=mat2(k.x,-k.y,k.y,k.x); gl_Position=uSh*vec4(vec3(R*p.xz,p.y).xzy+i0.xyz,1.); }`;
S.arcF=S.common+`precision highp sampler2DArray;`+S.csh+S.room+`
uniform sampler2DArray uMA,uMN; uniform float uWet;
in vec3 wp,wn,tin; in vec2 uv; in float vao,ly; flat in vec4 mt; out vec4 o;
`+S.matTab+`
// horizonte urbano falso para los reflejos: siluetas de edificios con ventanas
vec3 refl(vec3 R,float y,float ro){ vec3 s=sky(vec3(R.x,max(R.y,.0),R.z)); float az=atan(R.x,R.z)*9.; float h=.10+.30*h21(vec2(floor(az*2.)+3.,7.))*h21(vec2(floor(az*5.),2.)); h*=clamp(1.-y/420.,.1,1.); float k=smoothstep(h+.02+ro*.3,h-.02-ro*.3,R.y); vec3 b=mix(uHor*.30,uHor*.55+uSunC*.05,h21(vec2(floor(az*5.),9.))); b*=.90+.10*step(.45,fract(R.y*55.))*(1.-ro); b+=vec3(1.,.7,.4)*uNight*.10*step(.7,h21(floor(vec2(az*18.,R.y*70.)))); return mix(s,mix(b,uGnd*1.3,smoothstep(.0,-.5,R.y)),k); }
void main(){ if(uRefl>.5&&wp.y<0.) discard; int m=int(mt.x+.5); vec3 V=uCam-wp; float L=length(V); V/=L;
 vec3 d1=dFdx(wp),d2=dFdy(wp); vec2 e1=dFdx(uv),e2=dFdy(uv); vec3 N=normalize(wn); if(dot(N,V)<0.) N=-N; vec3 N0=N;
 vec3 r1=cross(d2,N),r2=cross(N,d1); vec3 T=r1*e1.x+r2*e2.x,B=r1*e1.y+r2*e2.y; float iv=1./sqrt(max(max(dot(T,T),dot(B,B)),1e-20)); T*=iv; B*=iv;
 int ly0=m<16?m:m==31?int(mt.z+.5):13; float sc=MS[ly0]; vec2 tu=uv*sc; if(m==31) tu=vec2(uv.x*4.,uv.y*3.5)*sc; vec4 A=texture(uMA,vec3(tu,float(ly0))),Q=texture(uMN,vec3(tu,float(ly0)));
 vec4 m1=texture(uN2,wp.xz/83.+wp.y/131.),m2=texture(uN2,vec2(uv.x/7.3,uv.y/61.)),m3=texture(uN2,uv/3.1);
 float cs=cshadow(wp)*csh2(wp,N0); float ao=vao; vec3 al=A.rgb*A.rgb*tin,E=vec3(0.); float ro=Q.z,me=0.,gl=0.,im=0.; vec3 IN=vec3(0.); float det=exp(-L/1400.);
 if(m<16){ N=normalize(N+((T*(Q.x*2.-1.)+B*(Q.y*2.-1.))*MB[m])*mix(.35,1.,exp(-L/700.))); ao*=mix(1.,Q.w,.8);
  float up=clamp(N0.y,0.,1.); al*=.84+.34*m1.g;
  if(m==4||m==13){ me=m==4?.22:.38; if(m==4) al=mix(al,vec3(dot(al,vec3(.34))),.35); } else if(m==5){ me=.85; al*=mix(vec3(1.),vec3(1.06,1.,.90),m1.r); ro=clamp(ro+(m1.b-.5)*.2,.12,.6); }
  bool piedra=m==0||m==2||m==6||m==9||m==10||m==11;
  if(piedra){ float wl=1.-up; float st=smoothstep(.50,.78,m2.r*.6+m2.g*.4)*wl; float dirt=st*.42+.45*(1.-vao)+.35*exp(-max(ly,0.)/3.5)*(.5+m3.g); if(m==9||m==11) dirt+=.25*smoothstep(.45,.7,m1.b); al*=mix(vec3(1.),vec3(.44,.41,.37),clamp(dirt,0.,.85)); float li=smoothstep(.42,.66,m3.r*.5+m1.r*.5)*(m==9||m==11?.55:.25)*(.25+up); al=mix(al,vec3(.15,.155,.085)*(.6+A.w),li*det); if(m==11) al=mix(al,vec3(.035,.045,.025),smoothstep(4.5,1.,wp.y+(m3.g-.5)*4.)); }
  if(m==1||m==3) al=mix(al,vec3(.10,.11,.055),smoothstep(.56,.74,m1.r*.5+m3.g*.5)*.5);
  if(m==7){ al*=.72+.55*texture(uN2,wp.xz/17.).b;  }
  if(m==7||m==15) E+=al*uSunC*.10*cs*max(dot(-V,uSun),0.); }
 else if(m==31){ vec2 f=fract(uv),w=fwidth(uv); float fa=smoothstep(.4,1.2,max(w.x,w.y)); float q=smoothstep(.27-w.x,.27+w.x,f.x)*smoothstep(.73+w.x,.73-w.x,f.x)*smoothstep(.20-w.y,.20+w.y,f.y)*smoothstep(.78+w.y,.78-w.y,f.y); q=mix(q,.27,fa); al*=.84+.34*m1.g; float on=step(mix(.86,.42,uNight),h21(floor(uv)+mt.y+mt.w*99.)); al=mix(al,vec3(.035,.045,.055),q); gl=q*.5; ro=.85; E+=vec3(1.,.64,.30)*q*mix(on,.35,fa)*uNight*.85; }
 else if(m==20||m==21||m==22){ gl=1.; ro=.05; al=vec3(.02,.03,.038)*tin; vec2 S2=m==21?vec2(3.,4.):vec2(3.6,3.2); vec2 id=floor(uv/S2); float pj=h21(id+mt.y*3.1+mt.w*57.); float fw=max(fwidth(uv.x)/S2.x,fwidth(uv.y)/S2.y); float nr=(1.-smoothstep(.10,.30,fw))*(1.-uRefl);
  if(m==22){ vec2 q=uv*vec2(1.5,.95); vec2 i=floor(q),f=fract(q)-.5; float dm=abs(f.x)+abs(f.y),h=h21(i+step(.42,dm)*33.+mt.y); vec3 v=h<.3?vec3(.03,.08,.55):h<.52?vec3(.55,.03,.04):h<.68?vec3(.05,.35,.12):h<.85?vec3(.70,.42,.05):vec3(.35,.08,.45); float ld=smoothstep(.02,.05,abs(dm-.42))*smoothstep(.02,.05,.5-max(abs(f.x),abs(f.y))); float fa=smoothstep(.15,.6,fwidth(q.x)+fwidth(q.y)); v=mix(v*ld,vec3(.20,.085,.15),fa); al=v*.20; E+=v*(.05+uNight*.55); gl=.55; }
  else { float th=mix(m==21?.74:.86,m==21?.45:.42,uNight); float on=step(th,m==21?mix(pj,h21(vec2(id.y,mt.y+5.)),.35):pj); vec3 lc=mix(vec3(1.,.62,.27),vec3(.85,.92,1.),step(m==21?.45:.8,h21(id.yy+mt.y))*.8);
   if(nr>0.){ vec3 D=-V; vec3 d=vec3(dot(D,normalize(T+1e-9)),dot(D,normalize(B+1e-9)),max(dot(D,-N0),.03)); IN=room(uv,S2,normalize(d),pj,on,lc); float ct=fract(pj*43.); vec2 fq=fract(uv/S2); float bl=m==21?step(1.-.5*ct*step(.6,ct),fq.y):ct<.18?1.:ct<.42?step(.9-.6*fract(pj*7.),fq.y):ct>.82?step(.22,abs(fq.x-.5)):0.; vec3 cc=(ct>.8?vec3(.52,.40,.33):vec3(.60,.58,.53))*(.8+.2*sin(ct>.8?fq.x*80.:fq.y*130.)); IN=mix(IN,cc*((uZen*.4+uHor*.45)+lc*on*.45*mix(.5,1.,uNight)),bl*.92); im=nr; IN*=m==21?tin*.75:vec3(1.); }
   E+=lc*on*(.35+.7*fract(pj*31.))*uNight*.9*(1.-nr)*(m==21?.7:1.);
   if(m==21){ vec2 f=fract(uv/S2)*S2; vec2 w=fwidth(uv); float g1=smoothstep(.05+w.x,.05,min(f.x,S2.x-f.x)),g2=smoothstep(.07+w.y,.07,min(f.y,S2.y-f.y)); float ant=smoothstep(1.05+w.y,1.05,f.y); float fa=1.-smoothstep(.25,.9,fw); al=mix(al,vec3(.055,.065,.075)*tin,ant); im*=1.-ant; gl*=1.-.85*max(g1,g2)*fa; al=mix(al,vec3(.16,.17,.18),max(g1,g2)*fa); im*=1.-max(g1,g2)*fa;
    vec2 wob=(vec2(pj,fract(pj*7.))-.5)*.007+(texture(uN2,uv/31.).rg-.5)*.011; N=normalize(N+(T*wob.x+B*wob.y)*(1.-.6*smoothstep(.3,1.2,fw))); } else N=normalize(N+(T*(pj-.5)+B*(fract(pj*7.)-.5))*.02); } }
 else if(m==23){ al=tin; E=tin*(.15+5.*uNight); }
 else if(m==24){ vec2 s=(texture(uN2,wp.xz/9.+uT*.03).rg-.5)*.16+(texture(uN2,wp.xz/4.-uT*.04).ba-.5)*.12; N=normalize(vec3(s.x,1.,s.y)); al=vec3(.02,.075,.080); gl=1.; ro=.06; }
 // humedad con tormenta: oscurece, alisa y hace charcos
 if(uWet>0.&&m<16&&m!=7&&m!=15){ float pu=smoothstep(.48,.62,m1.b*.6+m3.r*.4)*smoothstep(.8,.97,N0.y); al*=mix(1.,.58,uWet); ro=mix(ro,mix(.34,.07,pu),uWet*.85); N=normalize(mix(N,N0,pu*uWet)); }
 float nl=max(dot(N,uSun),0.),nv=max(dot(N,V),.03); vec3 H=normalize(uSun+V); float nh=max(dot(N,H),0.),vh=max(dot(V,H),0.); float sky0=mix(.50,1.,smoothstep(0.,70.,wp.y))*ao;
 vec3 amb=mix(uGnd*1.3+uHor*.16,uZen*.75+uHor*.55,N.y*.5+.5); amb+=uSunC*.045*max(uSun.y,0.)*(1.-N.y)*(.6+.4*cs);
 vec3 f0=mix(vec3(.04),al,me); vec3 F=f0+(1.-f0)*pow(1.-vh,5.); float a=max(ro*ro,.01),k=(ro+1.)*(ro+1.)*.125; float G=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));
 vec3 c=al*(1.-me)*(1.-gl*.6)*(uSunC*nl*cs*.95+amb*sky0*1.3);
 if(gl<=0.||m==31) c+=F*min(D_GGX(nh,a)*G,10.)*uSunC*nl*cs;
 if(m<16&&(me>0.||uWet>0.||ro<.5)){ vec3 R=reflect(-V,N); vec3 fa=f0+(max(vec3(1.-ro),f0)-f0)*pow(1.-nv,5.); c+=mix(refl(normalize(R),wp.y,ro),amb,smoothstep(.25,.95,ro))*fa*sky0*1.15; }
 if(gl>0.){ vec3 R=reflect(-V,N); float Fr=.05+.95*pow(1.-nv,5.); if(m==21) Fr=max(Fr,mix(.34,.16,uNight)); else if(m==20) Fr=max(Fr,.10); if(im>0.) c=mix(c,IN*(1.-Fr)*mix(.75,1.,ao),im); c+=refl(R,wp.y,.0)*Fr*gl*mix(ao,1.,.4)*1.35*(m==21?mix(vec3(1.),tin,.6):vec3(1.)); c+=uSunC*pow(max(dot(R,uSun),0.),900.)*9.*gl*cs; }
 // iluminación nocturna: luz cálida de calle y focos desde el suelo
 if(uNight>0.) E+=al*vec3(1.,.56,.26)*uNight*ao*(.55*exp(-max(ly,0.)/16.)+((m==9||m==11||m==5)?.42*exp(-max(ly-4.,0.)/70.)*(.5+.5*clamp(1.-N.y,0.,1.)):0.));
 o=vec4(fog(c+E,wp),1.); }`;
