// The person: free MakeHuman bodies (CC0), shaped here in the browser. Everything is measured in tenths of a metre.
export let D,IDX,N,BASE,J,M={};
const T={u16:Uint16Array,i16:Int16Array,f32:Float32Array,u8:Uint8Array};let raw;
export const arr=n=>{const [k,o,c]=IDX[n];return new T[k](raw,o,c)};
export async function load(){
  const [j,b]=await Promise.all([fetch('body.json').then(r=>r.json()),fetch('body.bin').then(r=>new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())]);
  D=j;IDX=j.idx;N=j.n;raw=b;BASE=arr('base');J=j.joints;for(const k of ['armL','armR','foreL','foreR','hand','head','leg','foot'])M[k]=arr('m.'+k);
}
const mean=(P,v)=>{const o=[0,0,0];for(const i of v)for(let a=0;a<3;a++)o[a]+=P[i*3+a]/v.length;return o};
function add(P,n,w){if(Math.abs(w)<1e-4||!IDX['i:'+n])return;const i=arr('i:'+n),d=arr('d:'+n),c=i.length,k=w*D.q;for(let j=0;j<c;j++){const v=i[j]*3;P[v]+=d[j]*k;P[v+1]+=d[j+c]*k;P[v+2]+=d[j+2*c]*k}}
/** `p`: sex 0 (woman) to 1 (man), age 0 (25) to 1 (90), muscle, weight and height -1 to 1, mix of three starting faces, s: one number per slider. */
export function shape(p){
  const P=new Float32Array(BASE),tot=p.mix[0]+p.mix[1]+p.mix[2]||1,E=['african','asian','caucasian'];
  const ends=v=>v<0?[['min',-v],['average',1+v]]:[['average',1-v],['max',v]];
  for(const [s,ws] of [['female',1-p.sex],['male',p.sex]])for(const [a,wa] of [['young',1-p.age],['old',p.age]]){const w=ws*wa;if(!w)continue;
    E.forEach((e,i)=>add(P,`${e}-${s}-${a}`,w*p.mix[i]/tot));
    for(const [m,wm] of ends(p.muscle))for(const [g,wg] of ends(p.weight))add(P,`u-${s}-${a}-${m}-${g}`,w*wm*wg);
    add(P,`h-${s}-${a}-${p.height<0?'min':'max'}`,w*Math.abs(p.height)*.55)}
  p.s.forEach((v,i)=>v&&add(P,`s${i}${v<0?'-':'+'}`,Math.abs(v)));
  return P}
// arms come down from the open pose the bodies are made in
const rotZ=(x,y,c,s,o)=>[o[0]+(x-o[0])*c-(y-o[1])*s,o[1]+(x-o[0])*s+(y-o[1])*c];
export function poser(P,arm=.42){const S={L:mean(P,J['l-shoulder']),R:mean(P,J['r-shoulder'])},el={L:mean(P,J['l-elbow']),R:mean(P,J['r-elbow'])};
  return (Q,i,mL,mR,fL,fR)=>{const o=i*3;for(const [k,m,f,g] of [['L',mL,fL,-1],['R',mR,fR,1]]){if(m<=0)continue;
      if(f>0){const a=f*-.16,c=Math.cos(a),s=Math.sin(a),y=Q[o+1]-el[k][1],z=Q[o+2]-el[k][2];Q[o+1]=el[k][1]+y*c-z*s;Q[o+2]=el[k][2]+y*s+z*c}
      const a=g*arm*m,[x,y]=rotZ(Q[o],Q[o+1],Math.cos(a),Math.sin(a),S[k]);Q[o]=x;Q[o+1]=y}}}
export function pose(P,arm){const Q=new Float32Array(P),f=poser(P,arm);for(let i=0;i<N;i++)f(Q,i,M.armL[i]/255,M.armR[i]/255,M.foreL[i]/255,M.foreR[i]/255);return Q}
/** Puts a made piece (hair, shoes, a shirt) on a shaped body. */
export function fit(name,P,ps,push=0){const b=arr(name+'.b'),w=arr(name+'.w'),n=b.length/3,O=new Float32Array(n*3),sc=D.parts[name].scale,S=[1,1,1];['x','y','z'].forEach((a,k)=>{if(sc[a]){const [i,j,d]=sc[a];S[k]=Math.abs(P[i*3+k]-P[j*3+k])/d}});
  for(let i=0;i<n;i++){let mL=0,mR=0,fL=0,fR=0;for(let c=0;c<3;c++){const v=b[i*3+c],k=w[i*6+c];O[i*3]+=P[v*3]*k;O[i*3+1]+=P[v*3+1]*k;O[i*3+2]+=P[v*3+2]*k;mL+=M.armL[v]*k;mR+=M.armR[v]*k;fL+=M.foreL[v]*k;fR+=M.foreR[v]*k}
    for(let a=0;a<3;a++)O[i*3+a]+=w[i*6+3+a]*S[a];const C=x=>Math.max(0,Math.min(1,x/255));ps(O,i,C(mL),C(mR),C(fL),C(fR))}
  return O}
export const joint=(P,k)=>mean(P,J[k]);
/** Smooth normals for corners that share a place. `id` says which place each corner is at. */
export function normals(P,t,id,n){const A=new Float32Array(n*3);for(let i=0;i<t.length;i+=3){const a=t[i]*3,b=t[i+1]*3,c=t[i+2]*3,x=P[b]-P[a],y=P[b+1]-P[a+1],z=P[b+2]-P[a+2],u=P[c]-P[a],v=P[c+1]-P[a+1],w=P[c+2]-P[a+2],nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;for(let k=0;k<3;k++){const q=id[t[i+k]]*3;A[q]+=nx;A[q+1]+=ny;A[q+2]+=nz}}
  const O=new Float32Array(P.length);for(let i=0;i<P.length/3;i++){const q=id[i]*3,l=Math.hypot(A[q],A[q+1],A[q+2])||1;O[i*3]=A[q]/l;O[i*3+1]=A[q+1]/l;O[i*3+2]=A[q+2]/l}return O}
export const weld=(b,w,n)=>{const m=new Map(),o=new Uint32Array(n);for(let i=0;i<n;i++){let k='';for(let c=0;c<3;c++)k+=b[i*3+c]+',';for(let c=0;c<6;c++)k+=w[i*6+c].toFixed(4)+',';let v=m.get(k);if(v===undefined)m.set(k,v=m.size);o[i]=v}return[o,m.size]};
// ---- clothes cut here, for the ages and worlds the free wardrobe has nothing for. Cut from the body's own loose outlines.
const lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
/** `test(x,y,z,v)` on the resting body picks the faces, `off` lifts them off the skin, `zone` says where the second colour goes. */
export function cut(P,ps,g){
  let vs=[],map=new Map(),Q=[];for(const src of g.from){const q=arr(src);for(let i=0;i<q.length;i+=4){let ok=1;for(let c=0;c<4;c++){const v=q[i+c],o=v*3;if(!g.test(BASE[o],BASE[o+1],BASE[o+2],v,src))ok=0}if(!ok)continue;Q.push([0,1,2,3].map(c=>{const v=q[i+c];if(!map.has(v)){map.set(v,vs.length);vs.push(v)}return map.get(v)}))}}
  // lift along the smoothed outside
  const n=vs.length,nm=new Float32Array(n*3),R=vs.map(v=>[BASE[v*3],BASE[v*3+1],BASE[v*3+2]]);let X=vs.map(v=>[P[v*3],P[v*3+1],P[v*3+2]]);
  for(const [a,b,c,d] of Q){const x=X[c][0]-X[a][0],y=X[c][1]-X[a][1],z=X[c][2]-X[a][2],u=X[d][0]-X[b][0],v=X[d][1]-X[b][1],w=X[d][2]-X[b][2];for(const i of [a,b,c,d]){nm[i*3]+=y*w-z*v;nm[i*3+1]+=z*u-x*w;nm[i*3+2]+=x*v-y*u}}
  X=X.map((p,i)=>{const l=Math.hypot(nm[i*3],nm[i*3+1],nm[i*3+2])||1,v=vs[i],[x,y,z]=R[i],o=g.off(x,y,z,v),q=[p[0]+nm[i*3]/l*o,p[1]+nm[i*3+1]/l*o,p[2]+nm[i*3+2]/l*o];g.move?.(q,x,y,z,v);return q});
  let W=vs.map((v,i)=>[M.armL[v]/255,M.armR[v]/255,M.foreL[v]/255,M.foreR[v]/255,...R[i]]);
  // two rounds of smoothing and splitting, so that cloth looks like cloth
  for(let k=0;k<(g.rounds??2);k++){const F=Q.map(q=>{const a=[0,0,0],w=Array(7).fill(0);for(const i of q){for(let c=0;c<3;c++)a[c]+=X[i][c]/4;for(let c=0;c<7;c++)w[c]+=W[i][c]/4}return[a,w]}),E=new Map(),V0=X.length;
    Q.forEach((q,f)=>q.forEach((a,i)=>{const b=q[(i+1)%4],e=a<b?a+'_'+b:b+'_'+a;(E.get(e)||E.set(e,{a,b,f:[]}).get(e)).f.push(f)}));
    const NX=X.map(()=>({f:[0,0,0],n:0,e:[0,0,0],m:0,b:[0,0,0],bn:0}));Q.forEach((q,f)=>q.forEach(i=>{for(let c=0;c<3;c++)NX[i].f[c]+=F[f][0][c];NX[i].n++}));
    const X2=[],W2=W.map(w=>w);for(const e of E.values())for(const i of [e.a,e.b])for(let c=0;c<3;c++){const m=(X[e.a][c]+X[e.b][c])/2;NX[i].e[c]+=m;if(e.f.length===1)NX[i].b[c]+=m}for(const e of E.values()){NX[e.a].m++;NX[e.b].m++;if(e.f.length===1){NX[e.a].bn++;NX[e.b].bn++}}
    X.forEach((p,i)=>{const t=NX[i];X2.push(t.bn?p.map((v,c)=>(v*2+t.b[c]*2/t.bn*1)/4+v*0+(0)):p.map((v,c)=>(t.f[c]/t.n+2*t.e[c]/t.m+(t.n-3)*v)/t.n))});
    const fi=F.map(([a,w])=>{X2.push(a);W2.push(w);return X2.length-1});for(const e of E.values()){e.i=X2.length;const m=[0,1,2].map(c=>(X[e.a][c]+X[e.b][c])/2);X2.push(e.f.length===2?m.map((v,c)=>(v*2+F[e.f[0]][0][c]+F[e.f[1]][0][c])/4):m);W2.push(W[e.a].map((v,c)=>(v+W[e.b][c])/2))}
    const Q2=[];Q.forEach((q,f)=>q.forEach((a,i)=>{const b=q[(i+1)%4],z=q[(i+3)%4],k1=a<b?a+'_'+b:b+'_'+a,k2=a<z?a+'_'+z:z+'_'+a;Q2.push([a,E.get(k1).i,fi[f],E.get(k2).i])}));X=X2;W=W2;Q=Q2}
  const c=X.length,O=new Float32Array(c*3),t=[];X.forEach((p,i)=>{O.set(p,i*3);ps(O,i,W[i][0],W[i][1],W[i][2],W[i][3])});for(const [a,b,d,e] of Q)t.push(a,b,d,a,d,e);
  // around and up, for the weave; every triangle keeps its own corners so that the seam at the back stays clean
  const id=new Uint32Array(c).map((_,i)=>i),nn=normals(O,t,id,c),m=t.length,pos=new Float32Array(m*3),nor=new Float32Array(m*3),uv=new Float32Array(m*2),zo=new Float32Array(m);
  const sh=mean(BASE,J['l-shoulder']),ha=mean(BASE,J['l-hand']),ax=[ha[0]-sh[0],ha[1]-sh[1],ha[2]-sh[2]],al=Math.hypot(...ax);
  const at=(i,arm)=>{const [,,,,x0,y,z]=W[i];if(arm){const x=Math.abs(x0),u=((x-sh[0])*ax[0]+(y-sh[1])*ax[1]+(z-sh[2])*ax[2])/al,cx=sh[0]+ax[0]/al*u,cy=sh[1]+ax[1]/al*u,cz=sh[2]+ax[2]/al*u;return[Math.atan2(z-cz,(x-cx)*.77+(y-cy)*.63)*.75,-u,.75*2*Math.PI]}if(y<.3&&!g.skirt){const lx=x0>0?1.35:-1.35;return[Math.atan2(x0-lx,z-.1)*.9,y,.9*2*Math.PI]}return[Math.atan2(x0,z)*1.5,y,3*Math.PI]};
  for(let i=0;i<m;i+=3){const am=[0,1,2].reduce((s,k)=>s+Math.max(W[t[i+k]][0],W[t[i+k]][1]),0)>1.5;let u=[0,1,2].map(k=>at(t[i+k],am));const w=u[0][2];for(let k=1;k<3;k++){while(u[k][0]-u[0][0]>w/2)u[k][0]-=w;while(u[k][0]-u[0][0]<-w/2)u[k][0]+=w}
    for(let k=0;k<3;k++){const v=t[i+k],q=W[v];for(let a=0;a<3;a++){pos[(i+k)*3+a]=O[v*3+a];nor[(i+k)*3+a]=nn[v*3+a]}uv[(i+k)*2]=u[k][0];uv[(i+k)*2+1]=u[k][1];zo[i+k]=g.zone?g.zone(q[4],q[5],q[6],Math.max(q[0],q[1])):0}}
  return{pos,nor,uv,zo}}
export {lerp,ss};
