import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as B from './body.js';
import {ss,lerp} from './body.js';
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
// ---- the wardrobe
const near=(x,y,z,v)=>Math.max(B.M.armL[v],B.M.armR[v])>120;
const T='helper-tights',K='helper-skirt',X=Math.abs;
/** kind: 'made' pieces come from the free wardrobe, 'cut' pieces are made in body.js */
const ln=d=>Math.max(0,Math.min(1,.5+d*1.6));
const body=(low,sleeve,o={})=>({from:[T],test:(x,y,z,v)=>y>low&&y<(o.neck??5.95)&&X(x)<sleeve,off:(x,y,z,v)=>(o.d??.12)+(o.cuff??0)*ss(2.6,4.1,X(x))*(near(x,y,z,v)?1:0)+(o.loose??0)*ss(4.6,1.6,y)*(near(x,y,z,v)?0:1),zone:(x,y,z,a)=>!o.trim?0:Math.max(a>.3?ln(X(x)-sleeve+(o.trimW??.32)):0,ln(y-(o.neck??5.95)+.42-1.6*ss(.6,1.3,X(x))),o.band?Math.min(ln(o.band-X(x)),ln(z*3),ln(5.75-y)):0)});
const skirt=(len,o={})=>({from:[K],skirt:1,test:(x,y)=>y>len-.1,off:(x,y)=>(o.d??.2)+(o.flare??.0)*ss(1.5,-7,y),zone:(x,y)=>o.trim?ln(len+(o.hem??.45)-y):0});
const legs=(low,o={})=>({from:[T],test:(x,y,z,v)=>y<(o.top??2.1)&&y>low&&!near(x,y,z,v),off:()=>o.d??.05});
const belt=(y0,d)=>({from:[T],test:(x,y,z,v)=>y>y0-.3&&y<y0+.32&&!near(x,y,z,v),off:()=>d,rounds:2});
const TOPS={tank:{n:'Tank top',age:'now',cut:[[{from:[T],test:(x,y,z,v)=>y>.6&&y<5.98&&X(x)<1.62&&!(X(x)<.4&&y>(z>0?5.0:5.45))&&!(X(x)>1.42&&y>5.0),off:()=>.085},'weave']],bare:1},
 kaftan:{n:'Kaftan',age:'east',cut:[[body(.6,3.95,{trim:1,cuff:.5,d:.17,band:.24,trimW:.4}),'brocade'],[skirt(-6.4,{d:.24,trim:1,flare:.8,hem:.4}),'brocade'],[belt(1.5,.42),'weave','sash']]},
 linen:{n:'Linen shirt',age:'east',cut:[[body(.6,3.95,{d:.13,cuff:.28,loose:.2,trim:1,trimW:.1}),'weave'],[belt(1.5,.52),'weave','sash']]},tee:{n:'T-shirt',age:'now',made:['top.female_casualsuit01','top.male_casualsuit04'],dye:1},long:{n:'Long sleeves',age:'now',made:['top.male_casualsuit02','top.male_casualsuit02'],dye:1},shirt:{n:'Striped shirt',age:'now',made:['top.female_elegantsuit01','top.male_casualsuit03']},jacket:{n:'Jacket',age:'now',made:['top.male_casualsuit05','top.male_casualsuit05']},suit:{n:'Suit and tie',age:'now',made:['top.male_elegantsuit01','top.male_elegantsuit01']},
 tunic:{n:'Tunic',age:'old',cut:[[body(.6,3.95,{trim:1,cuff:.1,loose:.12}),'weave'],[skirt(-2.6,{d:.17,trim:1,flare:.4}),'weave'],[belt(1.75,.31),'leather','belt']]},
 gown:{n:'Gown',age:'old',cut:[[body(.6,3.95,{trim:1,cuff:.3,d:.1,band:.28}),'brocade'],[skirt(-7.3,{d:.13,trim:1,flare:.9,hem:.6}),'brocade'],[belt(1.55,.24),'gold','metal']]},
 robe:{n:'Robe',age:'old',cut:[[body(.6,3.8,{trim:1,cuff:.75,d:.2,loose:.2,trimW:.45}),'weave'],[skirt(-7.4,{d:.3,trim:1,flare:1.1,hem:.5}),'weave'],[belt(1.3,.66),'rope','belt']]},
 mail:{n:'Mail shirt',age:'old',cut:[[body(.6,3.4,{d:.17,loose:.08}),'mail'],[skirt(-2.2,{d:.22,flare:.3}),'mail'],[belt(1.75,.33),'leather','belt']]},
 plate:{n:'Breastplate',age:'old',cut:[[body(.6,3.8,{d:.12}),'mail'],[{from:[T],test:(x,y,z,v)=>y>1.45&&y<5.75&&X(x)<1.9,off:(x,y,z)=>.3+.16*ss(1.2,3.8,y)*(z>0?1:.3),zone:(x,y)=>Math.max(ln(1.7-y),ln(y-5.5))},'plate'],[skirt(-1.6,{d:.28,flare:.3}),'leather','belt']]},
 bodysuit:{n:'Pressure suit',age:'next',cut:[[body(.4,4.05,{d:.1,neck:6.15}),'panel'],[belt(1.7,.24),'plate','metal']]},
 armor:{n:'Field armor',age:'next',cut:[[body(.4,4.05,{d:.08,neck:6.15}),'rib'],[{from:[T],test:(x,y,z,v)=>y>2.3&&y<5.75&&X(x)<1.55,off:(x,y,z)=>.34+.1*ss(2,4.4,y),zone:(x,y,z)=>0},'panel'],[{from:[T],test:(x,y,z,v)=>near(x,y,z,v)&&X(x)<2.6&&y>4,off:()=>.32,rounds:2},'panel'],[belt(1.75,.3),'plate','metal']]},
 wrap:{n:'Station jacket',age:'next',cut:[[body(.9,4.0,{d:.2,neck:6.35,trim:1,cuff:.08,band:.2,trimW:.5}),'quilt']]}};
const LOWS={shalvar:{n:'Wide trousers',age:'east',cut:[[{from:[T],test:(x,y,z,v)=>y<2.1&&y>-7&&!near(x,y,z,v),off:(x,y)=>.09+.36*ss(-6.7,-5.6,y)*ss(2.1,.0,y)},'weave']]},jeans:{n:'Jeans',made:['low.female_casualsuit01','low.male_casualsuit04']},shorts:{n:'Shorts',short:1,cut:[[{from:[T],test:(x,y,z,v)=>y<2.1&&y>-1.9&&!near(x,y,z,v),off:(x,y)=>.07+.06*ss(.5,-1.6,y)},'weave']]},trousers:{n:'Trousers',made:['low.male_elegantsuit01','low.male_elegantsuit01']},skirt:{n:'Skirt',made:['low.female_elegantsuit01','low.female_elegantsuit01']},hose:{n:'Hose',cut:[[legs(-7.3,{d:.05}),'weave']]},suit:{n:'Suit legs',cut:[[legs(-7.3,{d:.09}),'panel']]}};
const OUT={none:{n:'None'},yelek:{n:'Embroidered vest',cut:[[{from:[T],test:(x,y,z,v)=>y>1.3&&y<5.75&&X(x)<1.72&&!(z>.2&&X(x)<.42),off:()=>.33,zone:(x,y,z)=>Math.max(z>0?ln(.8-X(x)):0,ln(1.75-y),ln(X(x)-1.55))},'brocade']]},
 cloak:{n:'Cloak',cut:[[{from:[T],test:(x,y,z,v)=>y>3.4&&y<6.05&&X(x)<2.05&&(z<.35||y>5.25),off:(x,y,z)=>.38+.12*ss(5,3.4,y),zone:(x,y)=>ln(y-5.7),move:(q,x,y,z)=>{}},'weave'],[{from:[K],skirt:1,test:(x,y,z)=>z<.12&&y>-7.4,off:(x,y)=>.5+.5*ss(1,-7,y),zone:(x,y)=>ln(-6.85-y),move:(q,x,y,z)=>{if(y>1.1){const k=ss(1.1,1.95,y);q[1]+=k*2.1;q[2]-=.12;q[0]*=1+.18*k}}},'weave']]},
 coat:{n:'Long coat',cut:[[{from:[T],test:(x,y,z,v)=>y>1.2&&y<6.1&&X(x)<4&&!(z>.25&&X(x)<.42),off:(x,y,z,v)=>.34+.08*ss(2.6,4.1,X(x)),zone:(x,y,z)=>y>5.55||(z>0&&X(x)<.75&&y>3.6)?1:0},'leather'],[{from:[K],skirt:1,test:(x,y,z)=>y>-5.6&&!(z>.3&&X(x)<.5),off:(x,y)=>.42+.3*ss(1,-5,y),zone:()=>0},'leather']]}};
const SHOES={shoes01:'Leather shoes',shoes04:'Black shoes',shoes05:'Trainers',shoes06:'Running shoes',boots:'Tall boots'};
const HAIR={none:'Shaved',short01:'Short',short02:'Tousled',short03:'Side part',short04:'Swept',bob01:'Bob',bob02:'Long bob',afro01:'Afro',ponytail01:'Ponytail',braid01:'Braid',long01:'Long'};
const HATS={none:'None',cap:'Cap',beanie:'Beanie',fez:'Fez',scarf:'Headscarf',crown:'Crown',circlet:'Circlet',hood:'Hood',fedora01:'Fedora',visor:'Visor',glasses:'Glasses',shades:'Tinted aviators'};
const BEARDS={none:'None',stubble:'Stubble',moustache:'Moustache',short:'Short beard',full:'Full beard'};
const EARS={none:'None',studs:'Studs',hoops:'Hoops'},NECK={none:'None',choker:'Choker',chain:'Chain'},LINER={none:'Bare',wing:'Eyeliner',smoky:'Smoky'};
const LOOK={plain:'Plain',painted:'Painted',ink:'Ink and wash',fresco:'Fresco',street:'Street',third:'Third Place',neon:'Neon'};
const SKINS=['#f0cdb2','#e2b08e','#cc9168','#a96f49','#81502f','#5c3722','#3d2519'],HAIRC=['#15110f','#33221a','#5a3a24','#8a5a30','#b98a4c','#dcc28a','#a4452a','#8d8d8f','#dedbd4','#3f6f9e','#a04e8a'],DYE=['#e9e3d6','#8c2f2a','#b8622d','#c9a24a','#50723e','#2f6d73','#2c4a86','#5a3a7a','#6b4a33','#77797c','#23262b'],EYES=['brown','brownlight','deepblue','blue','lightblue','bluegreen','green','grey','ice'];
// ---- a person
const blank=()=>({name:'',sex:.5,age:.15,muscle:0,weight:0,height:0,mix:[0,0,1],s:B.D.sliders.map(()=>0),skin:1,hair:'short02',hairC:1,brow:'eyebrow001',eyes:'brown',lips:0,beard:'none',freckle:0,top:'tee',topC:6,top2:3,low:'jeans',lowC:9,out:'none',outC:1,shoes:'shoes01',hat:'none',hatC:1,ears:'none',neck:'none',liner:'none',metal:0,glow:5});
const rnd=(a,b)=>a+Math.random()*(b-a),pick=l=>l[Math.floor(Math.random()*l.length)],bell=s=>(Math.random()+Math.random()+Math.random()-1.5)*s;
function dice(era){const p=blank(),e=Math.floor(Math.random()*3),f=(e+1+Math.floor(Math.random()*2))%3,k=rnd(0,.5);p.mix=[0,0,0];p.mix[e]=1-k;p.mix[f]=k;p.sex=Math.random()<.5?rnd(0,.18):rnd(.82,1);p.age=Math.random()<.25?rnd(.45,1):rnd(0,.4);p.muscle=bell(.8);p.weight=bell(.9);p.height=bell(1);
  p.s=B.D.sliders.map(([g,n,two])=>n==='Pointed ears'||n==='Cleft'&&Math.random()<.7?0:n==='Corners'?rnd(0,.6):n==='Laugh lines'?rnd(-.3,.2):two?bell(g==='Body'?.4:.55):Math.random()<.3?rnd(0,.6):0);p.skin=Math.max(0,Math.min(6,Math.round((p.mix[0]*4.6+p.mix[1]*1.3+p.mix[2]*.6)+rnd(-.8,.8))));const m=p.sex>.5;p.hair=pick(m?['short01','short02','short03','short04','short02','ponytail01','none','afro01']:['bob01','bob02','long01','ponytail01','braid01','short03','afro01']);p.hairC=p.age>.6?pick([7,8]):p.mix[2]>.6?pick([1,2,3,4,5,6]):pick([0,0,1]);p.eyes=p.mix[2]>.6?pick(EYES):pick(['brown','brownlight','brown']);p.beard=m?pick(['none','none','stubble','short','full','moustache']):'none';p.brow=pick(['eyebrow001','eyebrow002','eyebrow003','eyebrow006','eyebrow010']);p.lips=m?0:pick([0,0,1,2]);p.freckle=Math.random()<.15?.7:0;return dress(p,era||pick(['old','now','next']))}
function dress(p,era){const w={east:{top:['kaftan','linen'],low:['shalvar'],out:['none','yelek'],shoes:['shoes01'],hat:['none','fez','scarf']},old:{top:['tunic','gown','robe','mail','plate'],low:['hose'],out:['none','cloak','cloak','none'],shoes:['boots','shoes01'],hat:['none','none','crown','circlet','hood']},now:{top:['tee','long','shirt','jacket','suit'],low:['jeans','trousers'],out:['none'],shoes:['shoes01','shoes05','shoes04'],hat:['none','none','none','glasses','fedora01']},next:{top:['bodysuit','armor','wrap'],low:['suit'],out:['none','none','coat'],shoes:['boots'],hat:['none','none','visor']}}[era];for(const k in w)p[k]=pick(w[k]);p.topC=Math.floor(rnd(0,11));p.top2=pick([0,3,3,10]);p.outC=pick([1,4,5,6,7,10,8]);p.lowC=pick([8,9,10,10]);p.glow=pick([3,5,2]);if(p.top==='suit')p.low='trousers';p.era=era;return p}
// ---- drawing
let R,scene,cam,root,rt,post,quad,pcam,P0,cur,view='head',look='painted',spin=0,tilt=0,zoom=1,own=null,need=1;
const tex={},loader=new THREE.TextureLoader();
const tx=(n,srgb=1)=>{if(tex[n])return tex[n];const t=tex[n]=loader.load(window.PICS?.[n]?'data:image/webp;base64,'+window.PICS[n]:'t/'+n+'.webp',()=>{need=3},undefined,()=>{t.lost=1});t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
const C=h=>new THREE.Color(h);
const PAT={weave:0,mail:1,quilt:2,leather:3,plate:4,panel:5,brocade:6,rib:7,gold:8,rope:9};
const NOISE=`
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return vn(p)*.5+vn(p*2.03)*.25+vn(p*4.1)*.125+vn(p*8.2)*.06;}
`;
const BUMP=`vec3 lift(vec3 n,float h,float k){vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);vec3 r1=cross(b,n),r2=cross(n,a);float d=dot(a,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*n-k*g);}`;
function cloth(kind,c1,c2,glow){const p=PAT[kind],m=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:[.92,.42,.8,.55,.28,.5,.6,.75,.3,.95][p],metalness:[0,.45,0,0,.5,.12,0,0,.5,0][p]});
  m.onBeforeCompile=s=>{s.uniforms.c1={value:C(c1)};s.uniforms.c2={value:C(c2)};s.uniforms.gl={value:C(glow)};s.vertexShader='attribute float zo;varying float vZo;varying vec2 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvZo=zo;vW=uv;');
    s.fragmentShader='uniform vec3 c1,c2,gl;varying float vZo;varying vec2 vW;float gH;vec3 gC,gE;\n'+NOISE+`
void look(vec2 w){gE=vec3(0.);float z=smoothstep(.45,.55,vZo);gC=mix(c1,c2,z);float n=fb(w*2.3);float fw=max(length(dFdx(w)),length(dFdy(w)));
#if ${p}==0
 vec2 t=w*22.;gH=.35*(sin(t.x*3.14)*.5+.5)*(sin(t.y*3.14)*.5+.5)+n*1.6;gC*=.86+.22*n;
#elif ${p}==1
 vec2 t=w*vec2(9.,12.);float r=mod(floor(t.y),2.);vec2 f=vec2(fract(t.x+r*.5),fract(t.y))-.5;float d=abs(length(f*vec2(1.,1.15))-.36);gH=smoothstep(.17,.02,d)*2.6;gC=mix(vec3(.045,.05,.055),vec3(.56,.58,.6),smoothstep(.2,.04,d))*mix(.8,1.1,n);gC=mix(gC,vec3(.3,.31,.33)*(.75+.5*n),smoothstep(.03,.09,fw));
#elif ${p}==2
 vec2 t=vec2(w.x*1.1,w.y*2.6);float a=abs(fract(t.y)-.5)*2.;gH=sqrt(1.-a*a*.96)*5.+n;gC*=.72+.34*sqrt(1.-a*a*.96);
#elif ${p}==3
 gH=fb(w*9.)*1.7+n;gC*=.72+.5*n;
#elif ${p}==4
 gH=n*.5;gC=mix(vec3(.62,.64,.67),c2,z*.8)*(.9+.2*n);float e=abs(vZo-.5);gH-=smoothstep(.5,.1,e)*1.5;
#elif ${p}==5
 vec2 t=vec2(w.x*.85,w.y*.62);vec2 f=abs(fract(t+vec2(.5,.13))-.5);float g=min(f.x/.85,f.y/.62);gH=smoothstep(.0,.035,g)*2.4+n*.2;gC=mix(c1*.25,c1,smoothstep(.005,.03,g))*(.9+.16*n);float row=step(.74,h1(floor(t+vec2(.5,.13)+.5)));gE=gl*smoothstep(.022,.006,g)*row*1.6;gC=mix(gC,c2,z);
#elif ${p}==6
 vec2 t=w*vec2(1.6,1.6);vec2 q=fract(t+vec2(mod(floor(t.y),2.)*.5,0.))-.5;float r=length(q),a=atan(q.y,q.x);float fl=smoothstep(.03,-.03,r-.2-.09*cos(a*4.))-smoothstep(.02,-.02,r-.09)+smoothstep(.02,-.02,abs(r-.4)-.012);gC=mix(gC,mix(c2,c1,z),fl*.55*(1.-smoothstep(.1,.3,fw)))*(.86+.22*n);gH=fl*1.1+n*1.4;
#elif ${p}==7
 float a=sin(w.y*34.);gH=a*.8+n;gC*=.7+.2*n+.12*a;
#elif ${p}==8
 gC=vec3(.83,.6,.24);gH=sin(w.x*26.)*sin(w.y*26.)*1.2;
#else
 gH=sin((w.x*1.2+w.y)*34.)*2.;gC=vec3(.66,.55,.38)*(.8+.3*n);
#endif
gH*=clamp(1.1-fw*22.,0.,1.);
}
`+s.fragmentShader.replace('void main() {',BUMP+'\nvoid main() {').replace('#include <color_fragment>','#include <color_fragment>\nlook(vW);diffuseColor.rgb=gC;').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=lift(normal,gH*.028,1.);').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gE;')};
  m.defines={...m.defines,PATTERN:p};m.customProgramCacheKey=()=>'cloth'+p;return m}
function skinMat(p){const m=new THREE.MeshStandardMaterial({roughness:.56});const g=p.sex>.5?'male':'female',names=['african','asian','caucasian'],e=names[p.mix.indexOf(Math.max(...p.mix))],a=p.age;m.map=tx(`${a>.62?'old':a>.3?'middleage':'young'}_${e}_${g}`);
  const own={african:'#7a4a2c',asian:'#d9a883',caucasian:'#dfb08f'}[e],t=C(SKINS[p.skin]),o=C(own);
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tint:{value:new THREE.Vector3(t.r/o.r,t.g/o.g,t.b/o.b)},lip:{value:C(['#000000','#7c1f27','#b8434e','#5a2140','#a8553c','#2a1416'][p.lips])},lipK:{value:p.lips?.72:0},fr:{value:p.freckle},bd:{value:p.beard==='none'?0:1},ln:{value:p.liner==='none'?0:p.liner==='wing'?1:2},ey:{value:new THREE.Vector2(...B.joint(B.BASE,'l-eye').slice(0,2).map(Math.abs))},hc:{value:C(HAIRC[p.hairC])}});
    s.vertexShader='attribute vec4 fz;varying vec4 vF;varying vec3 vRest;attribute vec3 rest;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvF=fz;vRest=rest;');
    s.fragmentShader='uniform vec3 tint,lip,hc;uniform float lipK,fr,bd,ln;uniform vec2 ey;varying vec4 vF;varying vec3 vRest;\n'+NOISE+s.fragmentShader.replace('void main() {',BUMP+'\nvoid main() {').replace('#include <map_fragment>',`#include <map_fragment>
 vec3 sk=diffuseColor.rgb;float gy=dot(sk,vec3(.3,.59,.11));diffuseColor.rgb=clamp(sk*tint,0.,1.);
 diffuseColor.rgb=mix(diffuseColor.rgb,lip*(.55+gy*.8),lipK*smoothstep(1.12,.86,length((vRest.xy-vec2(0.,6.58))/vec2(.275,.092)))*step(.7,vRest.z));
 float fk=smoothstep(.62,.8,vn(vRest.xy*26.+vRest.z*9.))*vF.y*fr;diffuseColor.rgb*=1.-fk*vec3(.25,.42,.5);
 {vec2 q=vec2(abs(vRest.x)-ey.x,vRest.y-ey.y);float e=length(q/vec2(.215,.1)),out_=smoothstep(.0,.3,q.x),up=smoothstep(-.02,.05,q.y+.12*out_);float wing=smoothstep(.024,.008,abs(q.y-(q.x-.18)*.5)+max(0.,q.x-.2)*.14)*step(.17,q.x)*step(q.x,.31);
 float li=max(smoothstep(1.32,1.12,e)*up,wing),sm=smoothstep(2.3,1.1,e)*mix(.45,1.,up)*step(.55,vRest.z);if(ln>.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.012,.014),li*.88*step(.55,vRest.z));if(ln>1.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.06,.03,.045),sm*.6);}
 diffuseColor.rgb=mix(diffuseColor.rgb,hc*.5+diffuseColor.rgb*.18,bd*smoothstep(.15,.6,vF.z)*.62);`).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=lift(normal,fb(vRest.xy*17.+vRest.z*5.)*.0022,1.);').replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 // light softens where it turns away, the way skin does
 float rim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.);reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.13,.05,.03)*(.6+rim);`)};return m}
const mesh=(pos,nor,uv,t,m,extra)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));if(uv)g.setAttribute('uv',new THREE.BufferAttribute(uv,2));for(const k in extra||{})g.setAttribute(k,extra[k]);if(t)g.setIndex(new THREE.BufferAttribute(t,1));const o=new THREE.Mesh(g,m);o.frustumCulled=false;return o};
const welds={};
function made(name,P,ps,mat){const t=B.arr(name+'.t'),pos=B.fit(name,P,ps),n=pos.length/3,[id,c]=welds[name]??=B.weld(B.arr(name+'.b'),B.arr(name+'.w'),n);return mesh(pos,B.normals(pos,t,id,c),B.arr(name+'.uv'),t,mat)}
let faceMasks;
function masks(){const n=B.N,f=new Float32Array(n*4),mo=B.joint(B.BASE,'mouth'),B3=B.BASE;for(let v=0;v<n;v++){const x=B3[v*3],y=B3[v*3+1],z=B3[v*3+2],h=B.M.head[v]/255;if(y<5.7||h<.05&&y>6.6)continue;const ax=Math.abs(x);
    // cheeks and nose for freckles; jaw, chin and lip for beards. Heights found on the resting face (see mouthAt)
    f[v*4+1]=ss(1.05,.55,ax)*ss(F.eye-.62,F.eye-.36,y)*ss(F.eye+.05,F.eye-.1,y)*ss(.6,1,z);
    const lip=F.lip,up=lip+.05+.19*ss(.38,.24,ax)+.62*ss(.52,.78,ax),jaw=ss(up+.09,up-.05,y)*ss(F.chin-.3,F.chin-.02,y)*ss(.05,.32,z),gap=ss(.0,.09,Math.hypot(ax/.36,(y-lip)/.135)-1),side=ss(.86,.74,ax)*0+1;f[v*4+2]=jaw*gap*side;
    f[v*4+3]=ss(.4,.26,ax)*ss(lip+.33-.35*ax,lip+.25-.35*ax,y)*ss(lip+.05-.2*ax,lip+.12-.2*ax,y)*ss(.9,1.1,z)}
  return f}
const F={lip:6.58,eye:7.28,chin:6.12};
function build(p){
  if(root){scene.remove(root);root.traverse(o=>{o.geometry?.dispose()})}root=new THREE.Group();scene.add(root);cur=p;
  const P=B.shape(p),ps=B.poser(P,.58),Q=B.pose(P,.58);P0=Q;
  const top=TOPS[p.top],low=LOWS[p.low],mi=p.sex>.5?1:0,hidden=new Uint8Array(B.N);
  const veil=(suit,lo,hi)=>{const h=B.arr('hide.'+suit);for(let v=0;v<B.N;v++)if(h[v>>3]>>(7-(v&7))&1&&B.BASE[v*3+1]>lo&&B.BASE[v*3+1]<hi)hidden[v]=1};
  const cover=(f,y0,y1,xm)=>{for(let v=0;v<13380;v++){const x=B.BASE[v*3],y=B.BASE[v*3+1],z=B.BASE[v*3+2];if(y>y0&&y<y1&&Math.abs(x)<xm&&!(xm===9&&(B.M.foreL[v]>90||B.M.foreR[v]>90)))hidden[v]=1}};
  const dress=(g,c1,c2,glow)=>{for(const [d,k,role] of g.cut){const o=B.cut(P,ps,d),m=cloth(k,role==='belt'?'#4a2f1d':role==='sash'?c2:c1,c2,glow);root.add(mesh(o.pos,o.nor,o.uv,null,m,{zo:new THREE.BufferAttribute(o.zo,1)}))}};
  const wear=(name,suit,dye)=>{const m=new THREE.MeshStandardMaterial({map:tx('c-'+suit),roughness:.88,side:/male_elegantsuit/.test(suit)&&!/female/.test(suit)?THREE.FrontSide:THREE.DoubleSide,alphaTest:.4,color:dye?C(dye).multiplyScalar(1.25):C('#fff')});if(!/male_casualsuit04$|worksuit/.test(suit)){m.normalMap=tx('n-'+suit,0);m.normalScale.set(.8,.8)}root.add(made(name,P,ps,m))};
  const c1=DYE[p.topC],c2=DYE[p.top2],gl=['#ffffff','#ff4d3a','#ff9a3a','#ffd35a','#6bff8a','#5ae0ff','#5a86ff','#c06bff'][p.glow];
  // nobody is ever undressed: a top and a bottom are always worn, and the skin under them is painted plain
  if(low.made){const n=low.made[mi],s=n.slice(4);wear(n,s,p.low==='trousers'||p.low==='skirt'?null:null);veil(s,-9,1);if(p.low==='skirt')cover(0,-2.3,1,9)}else{dress(p.low==='shalvar'&&/gown|robe|kaftan/.test(p.top)?LOWS.hose:low,p.low==='suit'?c1:DYE[p.lowC],c2,gl);cover(0,low.short?-1.2:-7,1.8,9)}
  if(top.made){const n=top.made[mi],s=n.slice(4);wear(n,s,top.dye?c1:null);veil(s,1.2,9)}else{dress(top,c1,c2,gl);if(top.bare)cover(0,.8,4.7,1.35);else cover(0,.6,5.35,3.5);if(p.top==='gown'||p.top==='robe'||p.top==='kaftan')cover(0,-7,1,9)}
  if(OUT[p.out].cut)dress(OUT[p.out],DYE[p.outC],p.out==='coat'?DYE[p.outC]:DYE[p.top2],gl);
  if(p.shoes==='boots'){dress({cut:[[{from:[T],test:(x,y,z,v)=>y<-3.9&&!near(x,y,z,v),off:(x,y)=>.14+.1*ss(-4.6,-3.9,y),zone:(x,y)=>ln(y+4.3)},'leather','belt']]},'#3a271b','#5b3c26',gl);cover(0,-7,-4.1,9)}
  {const s=p.shoes==='boots'?'shoes04':p.shoes;const m=new THREE.MeshStandardMaterial({map:tx('c-'+s),roughness:.6,alphaTest:.3});if(p.shoes==='boots')m.color.set('#5a4030');const o=made(s,P,ps,m);root.add(o);for(let v=0;v<13380;v++)if(B.M.foot[v]>130&&B.BASE[v*3+1]<-7.2)hidden[v]=1}
  // skin
  faceMasks??=masks();const v=B.arr('body.v'),n=v.length,pos=new Float32Array(n*3),rest=new Float32Array(n*3),fz=new Float32Array(n*4),all=B.arr('body.t');for(let i=0;i<n;i++){for(let a=0;a<3;a++){pos[i*3+a]=Q[v[i]*3+a];rest[i*3+a]=B.BASE[v[i]*3+a]}for(let a=0;a<4;a++)fz[i*4+a]=faceMasks[v[i]*4+a];
    if(p.beard==='moustache')fz[i*4+2]=fz[i*4+3]}
  if(p.hat==='scarf')for(let q=0;q<13380;q++){const x=B.BASE[q*3],y=B.BASE[q*3+1],z=B.BASE[q*3+2];if(y>6&&B.M.head[q]>150&&!(z>.3&&y<7.8&&X(x)<.78))hidden[q]=1}
  const nor=B.normals(pos,all,v,B.N),t=[];for(let i=0;i<all.length;i+=3)if(!(hidden[v[all[i]]]&&hidden[v[all[i+1]]]&&hidden[v[all[i+2]]]))t.push(all[i],all[i+1],all[i+2]);
  const skin=mesh(pos,nor,B.arr('body.uv'),new Uint16Array(t),skinMat(p),{fz:new THREE.BufferAttribute(fz,4),rest:new THREE.BufferAttribute(rest,3)});root.add(skin);
  // eyes, brows, lashes
  root.add(made('eyes',P,ps,new THREE.MeshStandardMaterial({map:tx('e-'+p.eyes),roughness:.12,alphaTest:.5})));
  root.add(made(p.brow,P,ps,new THREE.MeshStandardMaterial({map:tx('b-'+p.brow),transparent:true,color:C(HAIRC[p.hairC]).multiplyScalar(1.1),roughness:.9,side:2,polygonOffset:true,polygonOffsetFactor:-2})));
  root.add(made('eyelashes',P,ps,new THREE.MeshStandardMaterial({map:tx('lash'),transparent:true,color:'#0c0908',side:2,depthWrite:false})));
  // beard: fine shells of hair over the jaw
  if(p.beard==='short'||p.beard==='full'||p.beard==='moustache'){const L={stubble:.035,moustache:.09,short:.12,full:.3}[p.beard],kn=p.beard==='stubble'?3:18,bt=[];for(let i=0;i<all.length;i+=3)if([0,1,2].some(k=>fz[all[i+k]*4+2]>.05))bt.push(all[i],all[i+1],all[i+2]);const ti=new Uint16Array(bt);
    for(let k=1;k<=kn;k++){const h=k/kn,q=new Float32Array(pos);for(let i=0;i<n;i++){const m=fz[i*4+2];if(!m)continue;const d=L*h*(.35+.65*m)*(p.beard==='full'?1+ss(F.lip-.1,F.chin,rest[i*3+1])*.9:1);q[i*3]+=nor[i*3]*d*.8;q[i*3+1]+=nor[i*3+1]*d*.6-d*h*.55;q[i*3+2]+=nor[i*3+2]*d}
      const m=new THREE.MeshStandardMaterial({roughness:.85,side:2,color:C(HAIRC[p.hairC]).multiplyScalar(.36+.78*h)});m.onBeforeCompile=s=>{s.uniforms.hh={value:h};s.vertexShader='attribute vec4 fz;attribute vec3 rest;varying vec4 vF;varying vec3 vR;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvF=fz;vR=rest;');s.fragmentShader='uniform float hh;varying vec4 vF;varying vec3 vR;\n'+NOISE+s.fragmentShader.replace('#include <map_fragment>','vec2 q=vec2(vR.x*1.+vR.z*.8,vR.y*.42)*46.;float st=vn(q)*.65+vn(q*2.3)*.35;if(st*smoothstep(.02,.5,vF.z)<.12+hh*.46)discard;')};m.customProgramCacheKey=()=>'beard';root.add(mesh(q,nor,null,ti,m,{fz:new THREE.BufferAttribute(fz,4),rest:new THREE.BufferAttribute(rest,3)}))}}
  if(p.hair!=='none'&&p.hat!=='scarf'&&!(p.hat==='hood'&&!/^short/.test(p.hair))){const h=tx('h-'+p.hair),c=C(HAIRC[p.hairC]).multiplyScalar(1.9);root.add(made(p.hair,P,ps,new THREE.MeshStandardMaterial({map:h,alphaTest:p.hair==='afro01'?.22:.42,side:2,color:c,roughness:.62,clippingPlanes:clipH(p,Q)})));const o=made(p.hair,P,ps,new THREE.MeshStandardMaterial({map:h,transparent:true,depthWrite:false,side:2,color:c,roughness:.62,clippingPlanes:clipH(p,Q)}));o.renderOrder=5;root.add(o)}
  hat(p,P,Q,ps,nor,pos,rest,all,v,c1,c2,gl);need=3}
const clipH=(p,Q)=>/^(cap|beanie|fez)$/.test(p.hat)?[new THREE.Plane(new THREE.Vector3(0,-1,0),(B.joint(Q,'l-eye')[1]+(p.hat==='fez'?.8:.55)))]:[];
function hat(p,P,Q,ps,nor,pos,rest,all,v,c1,c2,gl){const e=B.joint(Q,'l-eye'),e2=B.joint(Q,'r-eye'),mid=[0,(e[1]+e2[1])/2,(e[2]+e2[2])/2],top=B.joint(Q,'head-2'),gold=new THREE.MeshStandardMaterial({color:'#d9a441',metalness:.5,roughness:.3,side:2});
  if(p.hat==='fedora01')return root.add(made('fedora01',P,ps,new THREE.MeshStandardMaterial({map:tx('c-fedora01'),roughness:.9,side:2,alphaTest:.3})));
  // the head's own outline at the height of a band, so that crowns fit every head
  const ring=(y,grow)=>{const R=new Float32Array(48),cz=top[2]+.02;for(let i=0;i<v.length;i++){if(B.M.head[v[i]]<200||rest[i*3+1]<6.6||Math.abs(pos[i*3+1]-y)>.12)continue;const x=pos[i*3],z=pos[i*3+2]-cz,a=(Math.atan2(x,z)/Math.PI/2+1)%1*48|0;for(const k of [a-1,a,a+1])R[(k+48)%48]=Math.max(R[(k+48)%48],Math.hypot(x,z))}const S=R.map((_,i)=>[-2,-1,0,1,2].reduce((s,k)=>s+R[(i+k+48)%48],0)/5+grow);return a=>{const u=((a/Math.PI/2)%1+1)%1*48,i=u|0,f=u-i;const r=lerp(S[i],S[(i+1)%48],f);return[Math.sin(a)*r,Math.cos(a)*r+cz]}};
  const band=(y,h,grow,pts,mat,tiltb=0)=>{const r=ring(y,grow),n=192,V=[],I=[];for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,[x,z]=r(a),pk=pts?Math.pow(Math.abs(Math.cos(a*pts/2)),3):0,dy=-tiltb*Math.cos(a)*1;V.push(x,y+dy,z,x*(1+.05*(h+pk*.5)),y+h+pk*(pts?.5:0)+dy,z*(1)+(z-top[2])*.05);if(i<n){const k=i*2;I.push(k,k+1,k+2,k+1,k+3,k+2)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setIndex(I);g.computeVertexNormals();const m=new THREE.Mesh(g,mat);root.add(m);return r};
  const hy=mid[1]+.62,hg=p.hair==='none'?.05:.13;
  if(p.hat==='crown'){const r=band(hy,.26,hg,8,gold,.06);for(const o of [0,.26])for(let i=0;i<96;i++){}for(let i=0;i<8;i++){const a=i/8*Math.PI*2,[x,z]=r(a);const s=new THREE.Mesh(new THREE.SphereGeometry(.075,16,12),gold);s.position.set(x*1.05,hy+.8-.06*Math.cos(a),z+(z-top[2])*.05);root.add(s);const [x2,z2]=r(a+.39);const j=new THREE.Mesh(new THREE.SphereGeometry(.07,14,10),new THREE.MeshStandardMaterial({color:i%2?'#8f1f2c':'#1f4a8f',roughness:.1}));j.position.set(x2*1.03,hy+.13-.06*Math.cos(a+.39),z2*1.02);root.add(j)}}
  if(p.hat==='circlet'){const r=band(hy-.02,.09,hg,0,gold,.04),[x,z]=r(0);const j=new THREE.Mesh(new THREE.OctahedronGeometry(.1),new THREE.MeshStandardMaterial({color:'#2c7a5a',roughness:.05}));j.position.set(x,hy,z+.03);root.add(j)}
  if(p.hat==='visor'){const r=ring(mid[1],.16),V=[],I=[],n=40;for(let i=0;i<=n;i++){const a=(i/n-.5)*2.5,[x,z]=r(a),w=.2-.07*Math.abs(i/n-.5)*2;V.push(x,mid[1]-w,z+.05,x,mid[1]+w,z+.05);if(i<n){const k=i*2;I.push(k,k+2,k+1,k+1,k+2,k+3)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setIndex(I);g.computeVertexNormals();root.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:'#0a1016',metalness:.4,roughness:.08,side:2,emissive:C(gl),emissiveIntensity:.35,transparent:true,opacity:.82})))}
  if(p.hat==='glasses'){const m=new THREE.MeshStandardMaterial({color:'#16181b',roughness:.35});for(const q of [e,e2]){const s=Math.sign(q[0]),t=new THREE.Mesh(new THREE.TorusGeometry(.245,.022,10,40),m);t.position.set(q[0]*1.06,q[1]-.02,q[2]+.3);t.rotation.y=s*.12;root.add(t);const a=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,1.15,8),m);a.position.set(s*(Math.abs(q[0])*1.06+.36),q[1]+.03,q[2]-.28);a.rotation.set(Math.PI/2,0,s*-.13);root.add(a)}const b=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,Math.abs(e[0]-e2[0])-.4,8),m);b.rotation.z=Math.PI/2;b.position.set(0,mid[1]+.03,e[2]+.35);root.add(b)}
  extras(p,Q,pos,rest,v,e);const hc=DYE[p.hatC];
  // a cap or knitted hat: rings of the head's own outline, closing over the crown
  const dome=(y,h,grow,m,rows=14)=>{const r=ring(y,grow),n=96,V=[],I=[],W=[],Z=[],cz=top[2]+.02;for(let k=0;k<=rows;k++){const t=k/rows,a=t*Math.PI/2,s=Math.pow(Math.cos(a),.62),yy=y+h*Math.sin(a);for(let i=0;i<=n;i++){const an=i/n*Math.PI*2,[x,z]=r(an);V.push(x*s,yy+(1-t)*-.07*Math.cos(an),(z-cz)*s+cz);W.push(an*1.4,yy);Z.push(0);if(i<n&&k<rows){const o=k*(n+1)+i;I.push(o,o+1,o+n+1,o+1,o+n+2,o+n+1)}}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(W,2));g.setAttribute('zo',new THREE.Float32BufferAttribute(Z,1));g.setIndex(I);g.computeVertexNormals();const q=new THREE.Mesh(g,m);root.add(q);return r};
  let hi=-1e9;for(let i=0;i<v.length;i++)if(B.M.head[v[i]]>200)hi=Math.max(hi,pos[i*3+1]);
  if(p.hat==='cap'){const y=mid[1]+.58,m=cloth('weave',hc,hc,gl),r=dome(y,hi-y+.16,.12,m),V=[],I=[],W=[],Z=[],n=40;for(let i=0;i<=n;i++){const u=i/n*2-1,a=u*1.12,[x,z]=r(a),o=1.02*Math.sqrt(Math.max(0,1-u*u*.98));for(let k=0;k<=6;k++){const t=k/6;V.push(x*(1+.02*t),y-.07*Math.cos(a)+.02-(.16*t*t+.1*u*u*t)*o,z+o*t);W.push(u,t);Z.push(0);if(i<n&&k<6){const q=i*7+k;I.push(q,q+1,q+7,q+1,q+8,q+7)}}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(W,2));g.setAttribute('zo',new THREE.Float32BufferAttribute(Z,1));g.setIndex(I);g.computeVertexNormals();root.add(new THREE.Mesh(g,m));const b=new THREE.Mesh(new THREE.SphereGeometry(.07,12,8),m);b.position.set(0,hi+.17,top[2]+.02);root.add(b)}
  if(p.hat==='beanie'){const y=mid[1]+.6,m=cloth('quilt',hc,hc,gl);dome(y,hi-y+.3,.15,m);dome(y-.02,.5,.2,m,1)}
  if(p.hat==='fez'){const y=mid[1]+.84,r=ring(y-.06,.17),cz=top[2]+.02,m=new THREE.MeshStandardMaterial({color:C(hc),roughness:.92,side:2}),V=[],I=[],n=64,h=.84;for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,[x,z]=r(a);for(const [s,yy] of [[1,0],[.82,h],[0,h+.02]])V.push(x*s,y+yy-.1*Math.cos(a)*(1-yy/h*.6),(z-cz)*s+cz-yy*.06);if(i<n){const q=i*3;I.push(q,q+3,q+1,q+3,q+4,q+1,q+1,q+4,q+2,q+4,q+5,q+2)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setIndex(I);const f=g.toNonIndexed();f.computeVertexNormals();const sm=g;sm.computeVertexNormals();root.add(new THREE.Mesh(sm,m));const tm=new THREE.MeshStandardMaterial({color:'#17161a',roughness:.8}),tc=new THREE.CatmullRomCurve3([[0,h+.04,-.06],[.35,h+.07,.0],[.74,h-.02,.05],[.83,h-.35,.06],[.85,h-.75,.06]].map(q=>new THREE.Vector3(q[0],y+q[1],cz+q[2])));root.add(new THREE.Mesh(new THREE.TubeGeometry(tc,24,.03,6),tm));const ta=new THREE.Mesh(new THREE.ConeGeometry(.09,.34,10),tm);ta.position.set(.85,y+h-.86,cz+.06);root.add(ta)}
  if(p.hat==='shades'){const g=C(['#d8b04a','#c9ccd2','#26262a'][p.metal]),m=new THREE.MeshStandardMaterial({color:g,metalness:.5,roughness:.3}),lens=new THREE.MeshStandardMaterial({color:'#e08a1c',emissive:'#7a3c00',emissiveIntensity:.35,transparent:true,opacity:.72,roughness:.06,metalness:.2,side:2});for(const q of [e,e2]){const s=Math.sign(q[0]),sh=new THREE.Shape();for(let i=0;i<=40;i++){const a=i/40*Math.PI*2,c=Math.cos(a),d=Math.sin(a);const x=c*.31+(d<0?-s*.05*-d:0),y=d>0?d*.18:d*.3;i?sh.lineTo(x,y):sh.moveTo(x,y)}const gr=new THREE.Group(),le=new THREE.Mesh(new THREE.ShapeGeometry(sh),lens);gr.add(le);const cu=new THREE.CatmullRomCurve3(sh.getPoints(40).slice(0,-1).map(t=>new THREE.Vector3(t.x,t.y,0)),true);gr.add(new THREE.Mesh(new THREE.TubeGeometry(cu,60,.017,6,true),m));gr.position.set(q[0]*1.08,q[1]+.0,q[2]+.32);gr.rotation.y=s*.16;root.add(gr);const a=new THREE.Mesh(new THREE.CylinderGeometry(.016,.016,1.2,8),m);a.position.set(s*(Math.abs(q[0])*1.08+.34),q[1]+.08,q[2]-.3);a.rotation.set(Math.PI/2,0,s*-.1);root.add(a)}const b=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,Math.abs(e[0]-e2[0])*1.08-.5,8),m);b.rotation.z=Math.PI/2;b.position.set(0,mid[1]+.1,e[2]+.36);root.add(b)}
  if(p.hat==='hood'||p.hat==='scarf'){const sc=p.hat==='scarf';const t=[],n=v.length,q=new Float32Array(pos),uv=new Float32Array(n*2),zo=new Float32Array(n);const open=(x,y,z)=>Math.min(z-.42,7.68-.3*x*x-y,y-6+-.2*x,.66-x),op=new Float32Array(n);if(sc)for(let i=0;i<n;i++)op[i]=open(Math.abs(rest[i*3]),rest[i*3+1],rest[i*3+2]);const inn=i=>{const x=Math.abs(rest[i*3]),y=rest[i*3+1],z=rest[i*3+2];return y>5.5&&!(sc?open(x,y,z)>.14:z>.62&&y<8.05&&x<.95)&&B.M.head[v[i]]+(y<6.8?255:0)>100};for(let i=0;i<n;i++){const y=rest[i*3+1],z=rest[i*3+2],d=sc?.2+.12*ss(6.6,5.6,y):.24+.12*ss(.2,.8,z)+.2*ss(6.6,5.6,y);const k=[pos[i*3]*1,pos[i*3+1],pos[i*3+2]-top[2]],l=Math.hypot(k[0],(k[1]-mid[1])*.8,k[2])||1;const R=Math.max(l,y>6.6&&!sc?.93:0);q[i*3]=k[0]/l*(R+d);q[i*3+1]=pos[i*3+1]+(k[1]-mid[1])/l*d;q[i*3+2]=top[2]+k[2]/l*(R+d);uv[i*2]=rest[i*3]*1.2+z;uv[i*2+1]=y;zo[i]=z>.45?1:0}
    for(let i=0;i<all.length;i+=3)if(inn(all[i])&&inn(all[i+1])&&inn(all[i+2]))t.push(all[i],all[i+1],all[i+2]);const T2=new Uint16Array(t);for(let r=0;r<(sc?3:6);r++){const s=new Float32Array(B.N*3),c=new Uint16Array(B.N);for(let i=0;i<t.length;i+=3)for(let a=0;a<3;a++)for(let b=0;b<3;b++)if(a!==b){const A=v[t[i+a]],Bq=t[i+b];s[A*3]+=q[Bq*3];s[A*3+1]+=q[Bq*3+1];s[A*3+2]+=q[Bq*3+2];c[A]++}for(let i=0;i<n;i++){const A=v[i];if(c[A])for(let a=0;a<3;a++)q[i*3+a]=q[i*3+a]*.35+s[A*3+a]/c[A]*.65}}
    const m=cloth('weave',DYE[sc?p.hatC:p.outC],sc?hc:c2,gl);if(sc){const f=m.onBeforeCompile;m.onBeforeCompile=(s,g)=>{f(s,g);s.vertexShader='attribute float op;varying float vOp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvOp=op;');s.fragmentShader='varying float vOp;\n'+s.fragmentShader.replace('void main() {','void main() {\nif(vOp>0.)discard;')};m.customProgramCacheKey=()=>'scarf'}
    root.add(mesh(q,B.normals(q,T2,v,B.N),uv,T2,m,{zo:new THREE.BufferAttribute(zo,1),op:new THREE.BufferAttribute(op,1)}))}}
// earrings and what is worn at the neck
function extras(p,Q,pos,rest,v,e){const g=new THREE.MeshStandardMaterial({color:['#d8b04a','#c9ccd2','#4a4a52'][p.metal],metalness:.55,roughness:.28});
  if(p.ears!=='none')for(const s of [-1,1]){let bx=0,b=0;for(let i=0;i<v.length;i++){const x=rest[i*3]*s,y=rest[i*3+1];if(B.M.head[v[i]]>200&&y>F.eye-.62&&y<F.eye-.4&&rest[i*3+2]<.45&&x>bx){bx=x;b=i}}const o=[pos[b*3],pos[b*3+1],pos[b*3+2]];const m=p.ears==='hoops'?new THREE.Mesh(new THREE.TorusGeometry(.25,.022,8,40),g):new THREE.Mesh(new THREE.SphereGeometry(.045,12,10),g);m.position.set(o[0]+s*.02,o[1]-(p.ears==='hoops'?.27:.02),o[2]+.03);m.rotation.y=.35*s;root.add(m)}
  if(p.neck!=='none'){const ch=p.neck==='choker',nk=B.joint(Q,'neck'),y0=nk[1]+(ch?.34:-.02),n=72,R=new Float32Array(n),tilt=ch?.32:.5;const cz=nk[2];for(let i=0;i<v.length;i++){if(Math.abs(rest[i*3])>1.05||rest[i*3+1]>6.5||rest[i*3+1]<5)continue;const x=pos[i*3],z=pos[i*3+2]-cz,y=pos[i*3+1]+z*tilt;if(Math.abs(y-y0)>(ch?.1:.13)||ch&&Math.hypot(x,z)>.78)continue;const a=(Math.atan2(x,z)/Math.PI/2+1)%1*n|0;for(let k=-4;k<=4;k++){const j=(a+k+n)%n;R[j]=Math.max(R[j],Math.hypot(x,z))}}const pt=(i,dy,gr)=>{const j=(i+n)%n;let r=0,c=0;for(let k=-4;k<=4;k++){const q=R[(j+k+n)%n];if(q){r+=q;c++}}r=(c?r/c:.7)+gr;const a=(j+.5)/n*Math.PI*2,x=Math.sin(a)*r,z=Math.cos(a)*r;return new THREE.Vector3(x,y0-z*tilt+dy,z+cz)};
    if(ch){const V=[],I=[];for(let i=0;i<=n;i++){V.push(...pt(i%n,-.06,.035),...pt(i%n,.06,.035));if(i<n){const k=i*2;I.push(k,k+2,k+1,k+1,k+2,k+3)}}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(V,3));G.setIndex(I);G.computeVertexNormals();root.add(new THREE.Mesh(G,new THREE.MeshStandardMaterial({color:'#141216',roughness:.6,side:2})));const o=pt(0,-.12,.06),t=new THREE.Mesh(new THREE.TorusGeometry(.085,.02,8,28),g);t.position.copy(o);root.add(t)}
    else{const c=new THREE.CatmullRomCurve3([...Array(24)].map((_,i)=>pt(i*3,0,.045)),true),N=110,im=new THREE.InstancedMesh(new THREE.TorusGeometry(.05,.019,6,12),g,N),d=new THREE.Object3D();for(let i=0;i<N;i++){const a=c.getPointAt(i/N),b=c.getTangentAt(i/N);d.position.copy(a);d.lookAt(a.clone().add(b));d.rotateY(Math.PI/2);d.rotateX(i%2?1.1:-.4);d.updateMatrix();im.setMatrixAt(i,d.matrix)}im.frustumCulled=false;root.add(im)}}}
// ---- the four ways of drawing
const FRAG=`varying vec2 vU;uniform sampler2D t,dp;uniform vec2 px;uniform vec3 bgA,bgB,nA,nB;uniform float head,cut;`+NOISE+`
float lin(vec2 u){float z=textureLod(dp,u,0.).x*2.-1.;return 2.*1.*200./(200.+1.-z*199.);}
vec4 S(vec2 u){vec4 c=textureLod(t,u,0.);return c;}float L(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec3 kuw(vec2 u,float r){vec3 best=vec3(0.);float bv=1e9;for(int k=0;k<8;k++){float a=float(k)*.7854;vec2 d=vec2(cos(a),sin(a)),e=vec2(-d.y,d.x);vec3 m=vec3(0.),q=vec3(0.);float n=0.;for(int i=0;i<4;i++)for(int j=-1;j<2;j++){vec3 c=S(u+(d*float(i)+e*float(j)*(.35+float(i)*.28))*px*r).rgb;m+=c;q+=c*c;n+=1.;}m/=n;q=q/n-m*m;float v=q.r+q.g+q.b;if(v<bv){bv=v;best=m;}}return best;}
void main(){vec2 u=vU;float a=S(u).a;vec2 w=u/px;float pap=fb(w*.035)+.35*vn(w*.4);vec3 bg=mix(bgB,bgA,smoothstep(.05,.95,1.-distance(u,vec2(.5,.58))*1.25));vec3 c;

#if MODE==0
{c=mix(bg,S(u).rgb,a);}

#elif MODE==1
{vec2 j=(vec2(vn(w*.05),vn(w*.05+9.))-.5)*px*3.;vec3 k=kuw(u+j,head>.5?2.1:1.5);float ka=S(u+j).a;vec3 b2=bg*(.8+.5*fb(w*vec2(.012,.03)));c=mix(b2,k,ka);c=mix(vec3(L(c)),c,1.12);c*=.94+.1*vn(w*vec2(.9,.12)+fb(w*.02)*6.);}

#elif MODE==4
{vec3 k=S(u).rgb;float g=.2;vec3 wall=mix(vec3(.74,.62,.5),vec3(.56,.68,.76),smoothstep(.25,.95,u.y+.06*vn(vec2(u.x*3.,1.))));vec3 b=wall;if(head<.5){vec2 f=vec2((u.x-.5)*px.y/px.x/max(.25,(.42-u.y)*3.),1./(.42-u.y));float joint=min(abs(fract(f.x*2.)-.5),abs(fract(f.y*.9)-.5));vec3 pv=vec3(.62,.56,.49)*(.9+.12*vn(w*.3))*mix(.82,1.,smoothstep(.0,.05,joint));b=u.y<.2?pv:wall;float sh=length((u-vec2(.53,.055))*vec2(px.y/px.x*2.6,13.));b*=mix(.55,1.,smoothstep(.1,.75,sh));}c=mix(b,k,a);c=mix(vec3(L(c)),c,1.18);}

#elif MODE==5
{vec3 k=S(u).rgb*1.62;float x=min(k.r,min(k.g,k.b)),o=x<.08?x-6.25*x*x:.04;k-=o;float pk=max(k.r,max(k.g,k.b)),sc=.8-.04;if(pk>=sc){float d=1.-sc;float np=1.-d*d/(pk+d-sc);k*=np/pk;float gg=1.-1./(.15*(pk-np)+1.);k=mix(k,vec3(np),gg);}
 vec3 b=mix(vec3(.55,.87,.83),vec3(.36,.63,.98),smoothstep(0.,.75,u.x*.8+(1.-u.y)*.25));if(head<.5){float sh=length((u-vec2(.5,.045))*vec2(px.y/px.x*2.4,16.));b*=mix(.72,1.,smoothstep(.0,.8,sh));}c=mix(b,k,a);}

#else
 {float z0=lin(u),e=0.,ln=0.;float r=head>.5?1.5:1.1;float l0=L(kuw(u,1.6));for(int k=0;k<8;k++){float t1=float(k)*.7854;vec2 d=vec2(cos(t1),sin(t1))*px*r;e=max(e,abs(lin(u+d)-z0));ln+=L(S(u+d*1.5).rgb);}ln/=8.;float edge=smoothstep(.1,.4,e/(1.+z0*.02));float fine=smoothstep(.018,.075,ln-L(S(u).rgb));float line=max(edge,fine*.8*a);

#if MODE==2
{vec3 k=kuw(u,2.2);float l=L(k);float q=l<.1?.34:l<.24?.62:l<.46?.86:1.02;vec3 h=k/max(l,.03);vec3 pc=vec3(.93,.89,.8);c=mix(vec3(1.),h,.68)*q;c=pc*c*(.93+.12*pap);float ha=step(.62,fract((w.x+w.y*.8)*.13+vn(w*.02)))*step(l,.13);c*=1.-.28*ha;c=mix(pc*(.95+.09*pap),c,a);c=mix(c,vec3(.13,.1,.1),line*(.75+.3*vn(w*.3)));}

#elif MODE==6
{vec2 as=vec2(px.y/px.x,1.);vec3 k=kuw(u,2.);float l=L(k);vec3 h=k/max(l,.012);line=max(edge,smoothstep(.045,.13,ln-L(S(u).rgb))*.9*a);
 // four steps of light with soft joins, the shadows pulled into blue black
 float q=mix(.035,.13,smoothstep(.028,.042,l));q=mix(q,.36,smoothstep(.115,.14,l));q=mix(q,.68,smoothstep(.34,.38,l));q=mix(q,1.05,smoothstep(.74,.8,l));q=mix(q,l,.32);
 vec3 kc=mix(vec3(1.),h,1.12);c=max(kc,0.)*q;c=mix(c,c*vec3(.7,.8,1.35)+vec3(.0015,.003,.011),smoothstep(.16,.02,l));
 // the street behind: near black, with long out of focus bands of lamp light
 vec2 s=(u-vec2(.5,.0))*as;vec3 bg2=mix(vec3(.004,.005,.012),mix(nA,nB,smoothstep(-.35,.35,s.x))*.16,smoothstep(.15,1.05,u.y)*.8);
 for(int i=0;i<4;i++){float f=float(i);float R0=.72+f*.21;float d=length((s-vec2(-.35+.34*f,.02-f*.05))*vec2(1.,1.08))-R0*(.95);float bw=.012+.014*f;bg2+=mix(nA,nB,mod(f,2.))*(smoothstep(bw,.0,abs(d))*.75+smoothstep(.13,.0,abs(d))*.13)*smoothstep(.35,.8,u.y+.12*f)*(.55+.45*vn(vec2(s.x*3.+f*5.,f)));}
 c=mix(bg2,c,a);c=mix(c,vec3(.004,.003,.008),clamp(line*1.05,0.,1.)*a);float bl=0.;vec3 gb=vec3(0.);for(int i=0;i<8;i++){float t2=float(i)*.785;vec4 g=S(u+vec2(cos(t2),sin(t2))*px*7.);gb+=max(g.rgb-.75,0.)*g.a;}c+=gb*.05;c*=mix(1.,.35,smoothstep(.55,.0,u.y)*.85*head);}

#else
{vec3 k=kuw(u,2.4);float l=L(k);vec3 wall=mix(vec3(.62,.5,.3),mix(vec3(.2,.32,.4),bg*2.,.4),smoothstep(.0,.03,abs(distance(u*vec2(1.,px.x/px.y),vec2(.5,.56*px.x/px.y))-(head>.5?.43:.6))-.0)*.0+step(distance(u*vec2(1.,px.x/px.y),vec2(.5,.56*px.x/px.y)),head>.5?.4:.0));c=mix(wall,k*1.25,a);c=mix(vec3(L(c)),c,.86);c=c*.78+vec3(.13,.1,.065);c=mix(c,vec3(.27,.13,.08),line*.62);float cr=abs(fb(w*.022+3.)-.42);float ck=smoothstep(.006,.0,cr)*.35*step(.45,vn(w*.01));float fl=smoothstep(.72,.77,fb(w*.03+40.));c=mix(c*(1.-ck),vec3(.79,.72,.6),fl*.35);c*=.9+.16*pap;}
#endif
}
#endif
 float o=mix(1.,smoothstep(.25,.8,a),cut);gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))*o,o);}`;
function setup(){R=new THREE.WebGLRenderer({canvas:$('stage'),antialias:true,alpha:true,preserveDrawingBuffer:true});R.outputColorSpace=THREE.LinearSRGBColorSpace;scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(24,1,1,200);
  const l=()=>{const d=new THREE.DirectionalLight();scene.add(d);return d};LI=[l(),l(),l()];HE=new THREE.HemisphereLight();scene.add(HE);R.localClippingEnabled=true;
  const e=new THREE.TextureLoader().load('t/soft-light.png',t=>{const g=new THREE.PMREMGenerator(R);t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.SRGBColorSpace;const T=R.getRenderTarget();scene.environment=g.fromEquirectangular(t).texture;R.setRenderTarget(T);need=3;envOk?.()},undefined,()=>envOk?.());
  quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:{t:{},dp:{},px:{value:new THREE.Vector2()},head:{value:1},cut:{value:0},bgA:{value:C('#4a5a60')},bgB:{value:C('#101b23')},nA:{value:C('#ff9a2a')},nB:{value:C('#3f66ff')}},vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',defines:{MODE:1},fragmentShader:FRAG}));post=new THREE.Scene();post.add(quad);pcam=new THREE.Camera()}
// each game's own light. Only numbers change, so switching never waits for a new shader
let LI,HE,envOk;const env=new Promise(r=>envOk=r);
const NEON=[['#ffb04a','#3a6bff'],['#ffc23a','#8a4dff'],['#ff7a3c','#28b8ff'],['#ffd35a','#ff3d7a']];
const RIG={room:[[['#ffe9cf',2.5,-5,8,9],['#a9c6ff',.9,8,3,4],['#ffd9a8',1.5,3,7,-9]],['#dfe8f2','#5a4636',1.15],0],street:[[['#fff1dc',1.7,-5,9,8],['#ffffff',.5,7,4,6],['#ffffff',.3,0,6,-9]],['#ffffff','#c9b49c',2.3],0],third:[[['#ffffff',.25,-3,6,9],['#ffffff',0,8,3,4],['#fff2e0',.5,4,7,-9]],['#ffffff','#ffffff',0],1]};
const mixC=(a,b,t)=>'#'+C(a).lerp(C(b),t).getHexString();
function rig(k,p){let q=RIG[k]||RIG.room;if(k==='neon'){const [a,b]=NEON[p?.neon??0];q=[[[mixC('#fff3e2',a,.42),4.3,-7,6,6],[b,3.2,8,3,-4.5],[mixC('#ffffff',a,.7),3.2,-5,8,-9]],['#7f86a8','#1a1216',.5],0];quad.material.uniforms.nA.value.set(a);quad.material.uniforms.nB.value.set(b)}q[0].forEach(([c,i,x,y,z],n)=>{LI[n].color.set(c);LI[n].intensity=i;LI[n].position.set(x,y,z)});HE.color.set(q[1][0]);HE.groundColor.set(q[1][1]);HE.intensity=q[1][2];scene.environmentIntensity=q[2]}
const looks={};
const ready=async()=>{if(!root)return;const T=R.getRenderTarget();try{if(!rt)rt=new THREE.WebGLRenderTarget(64,64,{samples:4,type:THREE.HalfFloatType,depthTexture:new THREE.DepthTexture(64,64)});R.setRenderTarget(rt);const c=R.compileAsync(scene,cam);R.setRenderTarget(T);await Promise.race([c,new Promise(r=>setTimeout(r,25000))])}catch(e){console.error(e)}};
const BG={old:['#7a6238','#2a2013'],now:['#5d7078','#18242c'],next:['#3d5a78','#0a121d'],east:['#2f6d73','#13262b']};
function frame(w,h,v,o={}){const dpr=o.scale||1,W=Math.round(w*dpr),H=Math.round(h*dpr);if(!rt||rt.width!==W||rt.height!==H){rt?.dispose();rt=new THREE.WebGLRenderTarget(W,H,{samples:4,type:THREE.HalfFloatType,depthTexture:new THREE.DepthTexture(W,H)})}
  const t=own||root;cam.aspect=w/h;let c,d;if(own){c=own.userData.c[v];d=own.userData.d[v]}else{const e=B.joint(P0,'l-eye'),hd=B.joint(P0,'head-2'),nk=B.joint(P0,'neck');c=v==='head'?[0,(hd[1]+nk[1])/2-.02,.35]:[0,.25,0];d=v==='head'?8.7:46}
  if(v!=='head'&&w/h<.42)d*=.42/(w/h);if(v==='head'&&w/h<.8)d*=.8/(w/h);d/=zoom;const s=o.spin??spin,tl=o.tilt??tilt;cam.position.set(c[0]+Math.sin(s)*Math.cos(tl)*d,c[1]+Math.sin(tl)*d,c[2]+Math.cos(s)*Math.cos(tl)*d);cam.lookAt(...c);cam.updateProjectionMatrix();
  const u=quad.material.uniforms,b=BG[cur?.era||'old'];u.t.value=rt.texture;u.dp.value=rt.depthTexture;u.px.value.set(1/W,1/H);{const m=Object.keys(LOOK).indexOf(o.look||look);quad.material=(looks[m]??=Object.assign(quad.material.clone(),{uniforms:u,defines:{MODE:m}}))}u.head.value=v==='head'?1:0;u.cut.value=o.cut?1:0;u.bgA.value.set(b[0]);u.bgB.value.set(b[1]);
  rig(o.look||look,cur);R.setClearColor(0,0);R.setRenderTarget(rt);R.clear();R.render(scene,cam);R.setRenderTarget(null);R.setSize(w,h,false);if(R.getPixelRatio()!==dpr)R.setPixelRatio(dpr),R.setSize(w,h,false);R.render(post,pcam)}
export const api={env,EARS,NECK,LINER,NEON,B,THREE,GLTFLoader,TOPS,LOWS,OUT,SHOES,HAIR,HATS,BEARDS,LOOK,SKINS,HAIRC,DYE,EYES,PAT,blank,dice,dress,build,frame,ready,setup,tex,esc,$,F,get cur(){return cur},get root(){return root},scene:()=>scene,R:()=>R,
  set:o=>{if('view'in o)view=o.view;if('look'in o)look=o.look;if('spin'in o)spin=o.spin;if('tilt'in o)tilt=o.tilt;if('zoom'in o)zoom=o.zoom;if('own'in o)own=o.own;need=Math.max(need,2)},get:()=>({view,look,spin,tilt,zoom,own}),need:v=>v===undefined?need:(need=v)};
