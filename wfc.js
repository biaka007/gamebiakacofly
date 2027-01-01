// Wave Function Collapse genérico y determinista (solo enteros, para que todos vean la misma ciudad en línea).
// w: pesos; allow[dir][t]: máscara de losetas permitidas al vecino en dir (0 N, 1 E, 2 S, 3 O).
function wfc(W,H,w,allow,seed,fixed){const n=w.length,all=(1<<n)-1,DX=[0,1,0,-1],DZ=[-1,0,1,0];let tries=0,sd=seed;const rnd=m=>{sd=(sd*48271)%2147483647;return sd%m};const bits=m=>{let c=0;while(m){m&=m-1;c++}return c};
 for(;tries<60;tries++){const D=new Int32Array(W*H).fill(all),q=[];let bad=false;
  // propagación de restricciones
  const prop=()=>{while(q.length){const k=q.pop(),x=k%W,z=(k/W)|0,m=D[k];for(let d=0;d<4;d++){const a=x+DX[d],b=z+DZ[d];if(a<0||b<0||a>=W||b>=H)continue;let ok=0;for(let t=0;t<n;t++)if(m>>t&1)ok|=allow[d][t];const j=b*W+a,v=D[j]&ok;if(v!=D[j]){D[j]=v;if(!v)return false;q.push(j)}}}return true};
  if(fixed)for(const[k,m]of fixed){D[k]&=m;q.push(k)}if(!prop())continue;
  const open=new Set();for(let k=0;k<W*H;k++)if(D[k]&(D[k]-1))open.add(k);
  while(open.size){let best=99,c=[];for(const k of open){const b=bits(D[k]);if(b<2){open.delete(k);continue}if(b<best){best=b;c=[k]}else if(b==best)c.push(k)}if(!c.length)break;
   // observar: celda con menos opciones, loseta al azar según su peso
   const k=c[rnd(c.length)];let s=0;for(let t=0;t<n;t++)if(D[k]>>t&1)s+=w[t];let r=rnd(s),p=0;for(let t=0;t<n;t++)if(D[k]>>t&1){r-=w[t];if(r<0){p=t;break}}D[k]=1<<p;open.delete(k);q.push(k);if(!prop()){bad=true;break}}
  if(!bad)return{tries:tries+1,cells:Array.from(D,m=>31-Math.clz32(m))}}
 return null}
