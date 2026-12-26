// The tree is built from a small kit: straight pipes, ball joints and collars. Any tree can be put together from them,
// so branches can be added, cut or moved and still look right. Six materials, all drawn by the graphics card.
const Kit=(()=>{
const LOOK={enamel:0,wood:1,stone:2,glow:3,brass:4,paper:5};
const NOISE=`float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.28+vn(p*4.3+3.)*.17;}
`;
const VS=`#version 300 es
in vec2 p;in vec4 a;in vec4 c;in vec3 e;uniform vec3 V;uniform vec2 R,off;uniform float grow;out vec2 u;out vec4 col;out vec3 ex;out vec2 m;
void main(){vec2 q=p+a.xy*a.z*grow+off;u=a.xy*grow;col=c;ex=e;m=p;vec2 s=(q*V.z+V.xy)/R*2.-1.;gl_Position=vec4(s.x,-s.y,0,1);ex.x=e.x;}`;
// e: x kind (0 upright pipe, 1 level pipe, 2 ball, 3 upright collar, 4 level collar), y ended, z half width
const FS=`#version 300 es
precision highp float;in vec2 u,m;in vec4 col;in vec3 ex;const int look=LOOKN;uniform float shade,time;uniform vec3 V;out vec4 o;${NOISE}
void main(){int k=int(ex.x+.5);float w=ex.z,gone=ex.y;bool ball=k==2,level=k==1||k==4;float x=ball?length(u):level?u.y:u.x;
 if(shade>0.){float f=1.-smoothstep(.45,1.45,abs(x));gl_FragDepth=.999;o=look==3?vec4(col.rgb,f*f*.30*col.a*(1.-gone*.8)):look==5?vec4(.35,.25,.15,f*.20*col.a):vec4(0,.01,.02,f*.42*col.a);return;}
 float aa=1./(w*V.z);float A=1.-smoothstep(1.-aa,1.+aa*.2,abs(x));if(A<=0.)discard;x=clamp(x,-1.,1.);float h=sqrt(max(0.,1.-x*x));
 gl_FragDepth=clamp(.7-h*w/200.-w/400.-(k>=2?.05:0.),0.,.99);
 vec3 N=ball?normalize(vec3(u,h)):level?vec3(0.,x,h):vec3(x,0.,h),L=normalize(vec3(-.45,-.75,.62));float df=max(0.,dot(N,L)),r=max(0.,dot(reflect(-L,N),vec3(0,0,1))),fr=pow(1.-h,2.);bool cap=k>=2;vec3 c=col.rgb,g=vec3(dot(c,vec3(.33)));if(gone>.5)c=mix(g,vec3(.42,.47,.5),.6)*.75;
 vec2 q=level?m.yx:m;
 if(look==0){c=cap?mix(c,vec3(1),.18):c;c=c*(.34+.80*df)+fr*c*.25+smoothstep(.86,.93,r)*.45+pow(r,8.)*.10;}
 else if(look==1){float gr=sin((q.x+fb(q*vec2(.05,.012))*26.)*.75)*.5+.5;vec3 wd=mix(vec3(.66,.45,.27),vec3(.83,.63,.41),gr);wd=mix(wd,c,.20);if(cap)wd=mix(vec3(.36,.22,.13),c,.25);if(gone>.5)wd=mix(wd,vec3(.45,.43,.40),.7);c=wd*(.40+.72*df)+pow(r,14.)*.16;}
 else if(look==2){float v=fb(m*.02),vein=smoothstep(.03,.0,abs(v-.5))*.35;vec3 st=mix(vec3(.90,.88,.84),c,cap?.62:.16)-vein*vec3(.35,.33,.28);if(gone>.5)st*=.62;c=st*(.46+.62*df)+pow(r,20.)*.22;}
 else if(look==3){float core=exp(-x*x*7.),run=cap?0.:pow(.5+.5*sin((level?m.x:m.y)*.028-time*1.5),24.)*(1.-gone);vec3 b=mix(c,vec3(.6,.95,1.),.18);c=b*(.22+pow(1.-h,1.3)*.95+core*.55)+vec3(1)*(run*core*.65+smoothstep(.9,.96,r)*.35)+(cap?b*.35:vec3(0));}
 else if(look==4){vec3 env=mix(vec3(.13,.08,.03),vec3(1.,.83,.50),smoothstep(-.65,.75,-N.y-.45*N.x));vec3 me=cap?mix(vec3(.80,.60,.28),c,.75):vec3(.80,.60,.28);if(gone>.5)me=vec3(.36,.42,.40);c=me*(.16+.5*df+.72*env)+vec3(1.,.95,.8)*pow(r,26.)*.7;}
 else{float s=step(.30,df);vec3 pc=mix(c,vec3(1.,.97,.9),cap?.0:.14);c=pc*mix(.80,1.04,s);float ed=smoothstep(1.-2.6*aa-.02,1.-1.4*aa,abs(x));c=mix(c,vec3(.20,.14,.10),ed);}
 o=vec4(c,A*col.a);}`;
const VB=`#version 300 es
in vec2 p;out vec2 s;void main(){s=p;gl_Position=vec4(p,0,1);}`;
const FB=`#version 300 es
precision highp float;in vec2 s;const int look=LOOKN;uniform vec3 V;uniform vec2 R;uniform float time;out vec4 o;${NOISE}
void main(){vec2 px=vec2(s.x*.5+.5,.5-s.y*.5)*R,w=(px-V.xy)/V.z;float v=dot(s,s),t=px.y/R.y;vec3 c;vec2 g=abs(fract(w/54.)-.5)*54.;float d=length(vec2(27.)-g)*V.z,dots=smoothstep(1.7,.7,d);
 if(look==0){c=mix(vec3(.075,.135,.185),vec3(.045,.085,.12),t)+dots*.075;}
 else if(look==1){c=mix(vec3(.155,.215,.180),vec3(.095,.140,.118),t)*(.96+.08*vn(px*.7));}
 else if(look==2){c=mix(vec3(.300,.285,.275),vec3(.205,.195,.190),t)*(.93+.14*fb(w*.012));}
 else if(look==3){c=mix(vec3(.012,.075,.125),vec3(.006,.020,.050),t);for(int i=0;i<2;i++){float f=float(i);vec2 b=(px-V.xy*(-.06-.08*f))/(95.+40.*f)+vec2(0,-time*.03*(1.+f)),k=floor(b);float r=h1(k+f*31.);c+=vec3(.3,.75,.85)*smoothstep(.03,.0,length(b-k-.2-.6*vec2(h1(k+1.),h1(k+2.))))*step(.55,r)*.5;}}
 else if(look==4){float e=length(w);c=vec3(.055,.095,.135)*(1.15-.3*t)+vec3(.55,.42,.2)*.16*smoothstep(1.6/V.z,0.,abs(mod(e,260.)-130.));}
 else{c=vec3(.955,.925,.855)*(.985+.03*fb(px*.05))-dots*.10;}
 c*=1.-.10*v;o=vec4(c,1);}`;
let gl,cv,P,sets={},ok=false,look=0,view={x:0,y:0,k:1},raf=0,buf={},n=0,t0=performance.now();const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o};
const prog=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f.replace('LOOKN',look)));gl.linkProgram(p);const U={},m=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<m;i++){const a=gl.getActiveUniform(p,i).name;U[a]=gl.getUniformLocation(p,a)}return {p,U}};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
function init(c){cv=c;gl=c.getContext('webgl2',{antialias:true,alpha:false,preserveDrawingBuffer:true});if(!gl)return false;buf.q=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf.q);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);buf.r=gl.createBuffer();return ok=true}
// parts: {k:'v'|'h'|'ball'|'cv'|'ch', x,y, x2,y2, w: half width, c: colour, o: opacity, g: ended}
function build(parts){const A=[],K={v:0,h:1,ball:2,cv:3,ch:4};parts.sort((a,b)=>K[a.k]-K[b.k]||a.w-b.w);for(const t of parts){const c=rgb(t.c),e=[K[t.k],t.g?1:0,t.w],q=(x,y,ax,ay)=>A.push(x,y,ax,ay,t.w,0,...c,t.o??1,...e);let Q;
    if(t.k==='ball')Q=[[t.x,t.y,-1.05,-1.05],[t.x,t.y,1.05,-1.05],[t.x,t.y,-1.05,1.05],[t.x,t.y,1.05,1.05]];
    else if(t.k==='v'||t.k==='cv'){const y=Math.min(t.y,t.y2),z=Math.max(t.y,t.y2);Q=[[t.x,y,-1.05,0],[t.x,y,1.05,0],[t.x,z,-1.05,0],[t.x,z,1.05,0]]}
    else{const x=Math.min(t.x,t.x2),z=Math.max(t.x,t.x2);Q=[[x,t.y,0,-1.05],[z,t.y,0,-1.05],[x,t.y,0,1.05],[z,t.y,0,1.05]]}
    for(const i of [0,1,2,2,1,3])q(...Q[i])}
  n=A.length/13;gl.bindBuffer(gl.ARRAY_BUFFER,buf.r);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(A),gl.DYNAMIC_DRAW);paint()}
const at=(p,name,k,st,of)=>{const i=gl.getAttribLocation(p.p,name);if(i<0)return;gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,k,gl.FLOAT,false,st*4,of*4)};
function frame(){raf=0;if(!ok||!cv.clientWidth)return;P=sets[look]??={b:prog(VB,FB),r:prog(VS,FS)};const d=Math.min(2,devicePixelRatio||1),W=Math.round(cv.clientWidth*d),H=Math.round(cv.clientHeight*d);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}gl.viewport(0,0,W,H);
  const set=p=>{gl.useProgram(p.p);gl.uniform3f(p.U.V,view.x,view.y,view.k);gl.uniform2f(p.U.R,cv.clientWidth,cv.clientHeight);if(p.U.time)gl.uniform1f(p.U.time,still?0:(performance.now()-t0)/1000)};
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);set(P.b);gl.bindBuffer(gl.ARRAY_BUFFER,buf.q);at(P.b,'p',2,2,0);gl.drawArrays(gl.TRIANGLES,0,3);if(!n)return;
  gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.BLEND);set(P.r);const p=P.r;gl.bindBuffer(gl.ARRAY_BUFFER,buf.r);at(p,'p',2,13,0);at(p,'a',4,13,2);at(p,'c',4,13,6);at(p,'e',3,13,10);const G=look===3;
  gl.uniform1f(p.U.shade,1);gl.uniform1f(p.U.grow,1.5);gl.uniform2f(p.U.off,G?0:3,G?0:6);gl.blendFunc(gl.SRC_ALPHA,G?gl.ONE:gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.TRIANGLES,0,n);
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.uniform1f(p.U.shade,0);gl.uniform1f(p.U.grow,1);gl.uniform2f(p.U.off,0,0);gl.drawArrays(gl.TRIANGLES,0,n);if(G&&!still&&!document.hidden)paint()}
const paint=()=>{if(!raf)raf=requestAnimationFrame(frame)};
return {init,build,LOOK,set look(l){look=LOOK[l]??0},view(v){view=v;paint()}};
})();
