// A small language builder. A language is a handful of choices; every word, name and sentence is worked out from them.
const Lang=(()=>{
// ---- sounds. Consonants by place (columns) and manner (rows), the way a phonetic chart lays them out.
const PLACES=['Lips','Teeth','Ridge','Palate','Back','Throat'],MANNERS=['Stop','Nasal','Hiss','Affricate','Flowing'];
const CONS={p:['Lips','Stop',0,9],b:['Lips','Stop',1,6],t:['Ridge','Stop',0,10],d:['Ridge','Stop',1,6],k:['Back','Stop',0,10],g:['Back','Stop',1,5],q:['Back','Stop',0,3],'ʔ':['Throat','Stop',0,3],
 m:['Lips','Nasal',1,8],n:['Ridge','Nasal',1,10],'ɲ':['Palate','Nasal',1,3],'ŋ':['Back','Nasal',1,3],
 f:['Lips','Hiss',0,5],v:['Lips','Hiss',1,5],'θ':['Teeth','Hiss',0,3],'ð':['Teeth','Hiss',1,3],s:['Ridge','Hiss',0,9],z:['Ridge','Hiss',1,4],'ʃ':['Palate','Hiss',0,5],'ʒ':['Palate','Hiss',1,3],x:['Back','Hiss',0,4],'ɣ':['Back','Hiss',1,3],h:['Throat','Hiss',0,5],
 ts:['Ridge','Affricate',0,3],dz:['Ridge','Affricate',1,2],'tʃ':['Palate','Affricate',0,4],'dʒ':['Palate','Affricate',1,3],
 w:['Lips','Flowing',1,4],l:['Ridge','Flowing',1,8],r:['Ridge','Flowing',1,9],'ɬ':['Ridge','Flowing',0,2],j:['Palate','Flowing',1,5],'ʎ':['Palate','Flowing',1,2]};
const VOW={i:['Front','High',9],y:['Front','High',2,1],'ɨ':['Middle','High',2],u:['Back','High',8],e:['Front','Mid',9],'ø':['Front','Mid',2,1],'ə':['Middle','Mid',4],o:['Back','Mid',8],'ɛ':['Front','Low mid',4],'ɔ':['Back','Low mid',4],'æ':['Front','Low',3],a:['Middle','Low',12],'ɑ':['Back','Low',3]};
const EXAMPLE={p:'spin',b:'bed',t:'stop',d:'dog',k:'sky',g:'go',q:'a k far back',"ʔ":'the catch in uh-oh',m:'man',n:'no','ɲ':'canyon','ŋ':'sing',f:'fan',v:'van','θ':'thin','ð':'this',s:'sun',z:'zoo','ʃ':'ship','ʒ':'vision',x:'Scottish loch','ɣ':'a soft g',h:'hat',ts:'cats',dz:'adze','tʃ':'chip','dʒ':'jam',w:'wet',l:'let',r:'a rolled r','ɬ':'Welsh ll',j:'yes','ʎ':'million',i:'machine',y:'French tu','ɨ':'roses',u:'moon',e:'café','ø':'French feu','ə':'about',o:'more','ɛ':'bed','ɔ':'thought','æ':'cat',a:'father, short','ɑ':'father'};
const isV=s=>s in VOW,isC=s=>s in CONS,stop=s=>CONS[s]?.[1]==='Stop',liq=s=>s==='l'||s==='r'||s==='j'||s==='w';
const son=s=>isV(s)?5:({Stop:0,Affricate:1,Hiss:1,Nasal:2,Flowing:3})[CONS[s][1]];
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}h^=h>>>15;h=Math.imul(h,2246822507);h^=h>>>13;return ((h>>>0)%1000003+1)/1000005};
// Each choice is a contest between the sounds, so taking one sound away only changes the words that used it.
const best=(key,l,w)=>{let b=l[0],m=-1;for(const x of l){const s=Math.pow(hash(key+'|'+x),1/Math.max(.05,w(x)));if(s>m){m=s;b=x}}return b};
// ---- word building
function syllable(L,k,i,n){const w=c=>CONS[c][3]*(.6+.8*hash(L.seed+'w'+c)),o=[],S=L.syl,on=L.C.filter(c=>c!=='ŋ'||S.ng);
  if(hash(k+'on'+i)<(i?.97:S.bare?.72:.95)){const c=best(k+'c'+i,on,w);if(S.cluster&&hash(k+'cl'+i)<S.cluster*.36){const f=L.C.filter(x=>liq(x)&&!(x==='l'&&/[td]/.test(c))&&x!==c);if((stop(c)||c==='f'||c==='s'||c==='θ')&&c!=='ʔ'&&c!=='q'&&f.length)o.push(c,best(k+'l'+i,f,w));else if(L.C.includes('s')&&/^[ptkmnl]$/.test(c))o.push('s',c);else o.push(c)}else o.push(c)}
  const v=best(k+'v'+i,L.V,x=>VOW[x][2]*(.6+.8*hash(L.seed+'w'+x)));o.push(v);if(S.double&&hash(k+'dv'+i)<S.double*.2){const g=L.V.filter(x=>x!==v&&(x==='i'||x==='u'));if(g.length)o.push(best(k+'d'+i,g,()=>1))}
  const co={none:[],nasal:L.C.filter(c=>CONS[c][1]==='Nasal'),soft:L.C.filter(c=>son(c)>=2||c==='s'),any:L.C.filter(c=>c!=='h'&&c!=='j'&&c!=='w')}[S.coda];if(co.length&&hash(k+'co'+i)<(i===n-1?.55:.3))o.push(best(k+'e'+i,co,w));return o}
const tidy=w=>w.filter((s,i)=>s!==w[i-1]);
function make(L,m,short=0){const k=L.seed+'/'+m,h=hash(k+'len'),n=Math.max(1,Math.min(4,Math.round(L.syl.len+(h-.5)*1.7-short*.75))),o=[];for(let i=0;i<n;i++)o.push(...syllable(L,k,i,n));const r=tidy(o);return r.length<2&&!short?tidy([...r,...syllable(L,k,9,1)]):r}
// ---- sound changes: each takes a word (a list of sounds) and gives back the later word
const btw=(w,i)=>isV(w[i-1])&&isV(w[i+1]),sub=(w,f)=>w.map((s,i)=>f(s,i,w)??s),vs=w=>w.filter(isV).length;
const RULES={
 soften:['Hard stops soften between vowels','p t k become b d g','apa → aba',w=>sub(w,(s,i)=>btw(w,i)?{p:'b',t:'d',k:'g',q:'g'}[s]:0||s)],
 breathe:['Soft stops turn to breath between vowels','b d g become v ð ɣ','aba → ava',w=>sub(w,(s,i)=>btw(w,i)?{b:'v',d:'ð',g:'ɣ'}[s]||s:s)],
 endv:['Last vowels fall silent','a vowel at the end drops','tala → tal',w=>vs(w)>1&&isV(w[w.length-1])&&!(isC(w[w.length-2])&&isC(w[w.length-3]))?w.slice(0,-1):w],
 palate:['k and g move forward before e and i','k g become tʃ dʒ','kera → tʃera',w=>sub(w,(s,i)=>/^[ieɛy]$/.test(w[i+1]||'')?{k:'tʃ',g:'dʒ',x:'ʃ'}[s]||s:s)],
 grimm:['Hard stops at the start turn to breath','p t k become f θ x','tar → θar',w=>[{p:'f',t:'θ',k:'x'}[w[0]]&&!isC(w[1]||'')||{p:1,t:1,k:1}[w[0]]?({p:'f',t:'θ',k:'x'})[w[0]]:w[0],...w.slice(1)]],
 aitch:['h is lost','h drops everywhere','hana → ana',w=>{const r=w.filter(s=>s!=='h');return r.length?r:w}],
 umlaut:['Vowels lean forward before i','a o u become e ø y','mani → meni',w=>{const v=w.map((s,i)=>isV(s)?i:-1).filter(i=>i>=0);return sub(w,(s,i)=>{const n=v[v.indexOf(i)+1];return isV(s)&&w[n]==='i'?{a:'e',o:'ø',u:'y','ɑ':'æ'}[s]||s:s})}],
 raise:['Weak vowels close up','e o become i u after the first syllable','tale → tali',w=>{let n=0;return sub(w,s=>isV(s)&&n++?{e:'i',o:'u','ɛ':'e','ɔ':'o'}[s]||s:s)}],
 glide:['Strong e and o break in two','e o become ie uo in the first syllable','tena → tiena',w=>{const i=w.findIndex(isV);return i<0||isV(w[i+1]||'')||!{e:1,o:1}[w[i]]?w:[...w.slice(0,i),...(w[i]==='e'?['i','e']:['u','o']),...w.slice(i+1)]}],
 harden:['Soft stops harden at the end','b d g z v become p t k s f','tab → tap',w=>[...w.slice(0,-1),({b:'p',d:'t',g:'k',z:'s',v:'f','ð':'θ','ɣ':'x'})[w[w.length-1]]||w[w.length-1]]],
 squeeze:['Middle vowels fall out','the second vowel of three drops','talana → talna',w=>{const v=w.map((s,i)=>isV(s)?i:-1).filter(i=>i>=0);if(v.length<3)return w;const i=v[1];if(!isC(w[i-1])||!isC(w[i+1])||isC(w[i-2]||'')||isC(w[i+2]||''))return w;return tidy([...w.slice(0,i),...w.slice(i+1)])}],
 lwow:['l at the end of a syllable turns to u','l becomes u','tal → tau',w=>sub(w,(s,i)=>s==='l'&&isV(w[i-1])&&!isV(w[i+1]||'')&&w[i-1]!=='u'?'u':s)],
 wv:['w turns to v','w becomes v','wara → vara',w=>sub(w,s=>s==='w'?'v':s)],
 rhot:['s turns to r between vowels','s z become r','asa → ara',w=>sub(w,(s,i)=>(s==='s'||s==='z')&&btw(w,i)?'r':s)],
 prop:['A vowel props up s at the start','st sp sk become est esp esk','stal → estal',w=>w[0]==='s'&&isC(w[1]||'')?['e',...w]:w],
 nas:['Nasals melt at the end','n m ŋ drop after a vowel at the end','tan → ta',w=>vs(w)>0&&CONS[w[w.length-1]]?.[1]==='Nasal'&&w.length>2?w.slice(0,-1):w]};
const run=(w,ch,y)=>{for(const c of [...ch].sort((a,b)=>a.y-b.y))if(c.y<=y)w=tidy(RULES[c.r][3](w));return w};
// ---- the language itself. A daughter keeps its mother's words up to the split, then goes its own way.
let ALL={};const use=o=>ALL=o,get=id=>ALL[id],root=L=>{while(L.mother&&get(L.mother))L=get(L.mother);return L};
function word(L,m,y=9999,short=0){if(L.fix?.[m])return run(L.fix[m].w,L.changes.filter(c=>c.y>L.fix[m].y),y);
  if(L.loan&&get(L.loan.from)&&hash(L.id+'loan'+m)<L.loan.share&&!short&&L.loan.y<=y)return run(adapt(L,word(get(L.loan.from),m,L.loan.y)),L.changes.filter(c=>c.y>L.loan.y),y);
  const M=L.mother&&get(L.mother),b=M?word(M,m,Math.min(y,L.born),short):make(L,m,short);return run(b,L.changes,y)}
const borrowed=(L,m,y)=>!!(L.loan&&get(L.loan.from)&&hash(L.id+'loan'+m)<L.loan.share&&L.loan.y<=y);
// a borrowed word is said with the nearest sounds the borrower has
const adapt=(L,w)=>{const R=root(L);return tidy(w.map(s=>{const set=isV(s)?R.V:R.C;if(set.includes(s))return s;const d=x=>isV(s)?(VOW[s][0]!==VOW[x][0]?2:0)+(VOW[s][1]!==VOW[x][1]?1.5:0):(CONS[s][0]!==CONS[x][0]?2:0)+(CONS[s][1]!==CONS[x][1]?2:0)+(CONS[s][2]!==CONS[x][2]?1:0);return [...set].sort((a,b)=>d(a)-d(b))[0]}))};
// ---- writing it with our letters
const SPELL={Simple:{'ʔ':"'",'ɲ':'ny','ŋ':'ng','θ':'th','ð':'dh','ʃ':'sh','ʒ':'zh',x:'kh','ɣ':'gh','tʃ':'ch','dʒ':'j','ɬ':'lh',j:'y','ʎ':'ly',y:'ü','ɨ':'y','ø':'ö','ə':'e','ɛ':'e','ɔ':'o','æ':'ae','ɑ':'a'},Marks:{'ʔ':"'",'ɲ':'ň','ŋ':'ŋ','θ':'þ','ð':'ð','ʃ':'š','ʒ':'ž',x:'ch','ɣ':'ğ',ts:'c','tʃ':'č','dʒ':'dž','ɬ':'ł','ʎ':'ľ',y:'ü','ɨ':'y','ø':'ö','ə':'ë','ɛ':'è','ɔ':'ò','æ':'ä','ɑ':'á'},Southern:{k:'c',"ʔ":'h','ɲ':'gn','ŋ':'ng','θ':'z','ð':'d','ʃ':'sc','ʒ':'g',x:'j','ɣ':'gu',h:'h',ts:'z',dz:'z','tʃ':'ci','dʒ':'gi','ɬ':'ll',j:'i','ʎ':'gli',w:'u',y:'u','ɨ':'i','ø':'eu','ə':'e','ɛ':'è','ɔ':'ò','æ':'a','ɑ':'a'}};
const write=(L,w)=>{const S=SPELL[L.spell]||SPELL.Simple;let o='';w.forEach((s,i)=>{let t=S[s]??s;if(L.spell==='Southern'){if(s==='k'&&/^[ieɛyø]$/.test(w[i+1]||''))t='qu';if(/^(tʃ|dʒ)$/.test(s)&&/^[ieɛ]$/.test(w[i+1]||''))t=t[0]}o+=t});return o.replace(/ii/g,'i')},cap=s=>s.replace(/^'?./,c=>c.toUpperCase());
// ---- meanings
const NOUN='sun moon star sky earth water river sea lake rain snow wind fire stone mountain hill valley forest tree leaf root grass field road island shore ford bridge gate house wall tower town market door ship cart sword shield bow wheel rope cloth salt iron gold silver bread grain milk honey meat wine wolf bear horse cow sheep goat dog bird eagle crow fish snake bee deer boar hand eye head heart blood bone foot mouth ear person woman man friend guest king queen elder smith farmer hunter singer priest name word song story law war peace god spirit death life night day morning winter summer spring harvest year dream truth debt gift'.split(' '),
 VERB='be have see hear know say give take make go come eat drink sleep build hold sing love fear fight win die live grow burn cut ride sail trade remember swear'.split(' '),
 ADJ='big small old new long high deep dark bright white black red green gold-coloured cold warm strong wise swift holy good bad many far quiet'.split(' '),
 SMALL='I you we they this that not and in of to with from who what'.split(' ');
const DER={sailor:['sea','person'],lighthouse:['fire','tower'],homeland:['house','earth'],library:['word','house'],orphanage:null,honeycomb:['bee','house'],dawn:['new','day'],'mother tongue':['house','word'],armoury:['sword','house'],pirate:['sea','wolf'],poet:['song','smith'],harbour:['ship','gate'],lawgiver:['law','elder'],frost:['white','water'],courage:['strong','heart'],embassy:['word','bridge'],traitor:['bad','friend'],midwinter:['deep','winter'],comet:['fire','star'],merchant:['trade','person'],treaty:['peace','word'],graveyard:['quiet','field']};delete DER.orphanage;
const NUM=['one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','twenty'];
const SEMI=['','','','','',''];
const compound=(L,a,b,y,join=1)=>{const A=word(L,a,y),B=word(L,b,y),r=root(L).gram.head==='last'?[A,B]:[B,A];let w=[...r[0],...r[1]];const link=root(L).syl.coda==='none'||(isC(r[0].at(-1))&&isC(r[1][0]))&&join;if(link&&isC(r[0].at(-1))&&isC(r[1][0])){const v=affix(L,'link',y).find(isV)||'a';w=[...r[0],v,...r[1]]}return tidy(w)};
const mean=(L,m,y)=>DER[m]?compound(L,...DER[m],y):word(L,m,y);
function affix(L,k,y=9999){const w=word(L,'~'+k,y,1);const i=w.findIndex(isV);return w.length>3?w.slice(Math.max(0,i-1),i+2):w}
const glue=(w,a,where)=>{if(!a.length)return w;if(where==='before'){return tidy(isC(a.at(-1))&&isC(w[0])?[...a.slice(0,-1),...w]:[...a,...w])}return tidy(isC(w.at(-1))&&isC(a[0])&&w.length>1&&isC(w.at(-2))?[...w,...a.slice(a.findIndex(isV))]:isV(w.at(-1))&&isV(a[0])?[...w.slice(0,-1),...a]:[...w,...a])};
// ---- grammar. A sentence is a list of parts; each part carries its own word and what was done to it.
function phrase(L,o,role,y){const G=root(L).gram;let w=mean(L,o.n,y),g=o.n;const out=[];
  if(o.pl){if(G.plural==='after'){w=glue(w,affix(L,'plural',y),'after');g+=' + many'}else if(G.plural==='before'){w=glue(w,affix(L,'plural',y),'before');g='many + '+g}else if(G.plural==='twice'){const i=w.findIndex(isV);w=tidy([...w.slice(0,i+1),...w]);g+=' twice'}}
  if(G.cases!=='none'&&role&&(G.cases==='full'||role==='object')){w=glue(w,affix(L,'case-'+role,y),'after');g+=` + ${role}`}
  if(o.def&&G.the==='after'){w=glue(w,affix(L,'the',y),'after');g+=' + the'}out.push([w,g]);
  if(o.adj){const a=[word(L,o.adj,y),o.adj];G.adj==='before'?out.unshift(a):out.push(a)}
  if(o.of){const p=phrase(L,{n:o.of,def:o.ofdef},G.cases==='full'?'owner':'',y);if(G.cases!=='full')G.adj==='before'?p.push([word(L,'of',y,1),'of']):p.unshift([word(L,'of',y,1),'of']);G.adj==='before'?out.unshift(...p):out.push(...p)}
  if(o.def&&G.the==='before')out.unshift([word(L,'~the',y,1),'the']);
  if(role==='place'&&G.cases!=='full')G.order[0]==='V'||G.order==='SVO'?out.unshift([word(L,'in',y,1),'in']):out.push([word(L,'in',y,1),'in']);return out}
function sentence(L,s,y=9999){const G=root(L).gram,P={};P.S=s.S.pro?[[word(L,s.S.pro,y,1),s.S.pro]]:phrase(L,s.S,G.cases==='full'?'doer':'',y);if(s.O)P.O=phrase(L,s.O,'object',y);let v=word(L,s.V,y),g=s.V;const V=[];
  if(s.t&&s.t!=='now'){if(G.tense==='after'){v=glue(v,affix(L,s.t,y),'after');g+=' + '+s.t}else if(G.tense==='before'){v=glue(v,affix(L,s.t,y),'before');g=s.t+' + '+g}else V.push([word(L,'~'+s.t,y,1),s.t])}
  V.push([v,g]);if(s.not)V.unshift([word(L,'not',y,1),'not']);P.V=V;const out=[...G.order].flatMap(k=>P[k]||[]);if(s.at){const a=phrase(L,s.at,'place',y);G.order==='SOV'?out.splice(P.S.length,0,...a):out.push(...a)}return out}
// ---- numbers
function number(L,n,y){const B=root(L).gram.base,o=[];const one=k=>word(L,NUM[k-1]||'#'+k,y,1);if(n>=B){const q=Math.floor(n/B);if(q>1)o.push(...one(q));o.push(...word(L,'#base',y,1))}if(n%B)o.push(...one(n%B));return tidy(o)}
// ---- names of people and places, and what they mean
const FIRST=['bright','wolf','gift','star','strong','bear','peace','song','eagle','honey','sun','stone','swift','moon','wise','deer','iron','holy','rain','sword','law','fire'],LAST=['heart','friend','hand','light','king','god','shield','day','word','gold','spirit','horse','war','life'];
function person(L,k,g,y){const h=x=>hash(L.id.slice(0,0)+root(L).seed+k+x),a=FIRST[h('a')*FIRST.length|0],two=h('t')<.45,b=LAST[h('b')*LAST.length|0];let w=two&&b!==a?compound(L,a,b==='light'?'bright':b,y):word(L,a,y);if(w.length>9)w=word(L,a,y);w=glue(w,affix(L,g==='f'?'she':'he',y),'after');return{w,m:two?`${a} ${b}`:`${a} one`}}
const PLACE={river:[['ford','big'],['bridge','old'],['river','town'],['water','gate']],hill:[['hill','high'],['tower','white'],['wall','stone']],port:[['ship','gate'],['shore','bright'],['sea','gate'],['island','fish']],plain:[['field','grain'],['market','new'],['town','horse'],['road','far']],wood:[['forest','deer'],['tree','old'],['forest','wolf']]};
function place(L,k,kind,y){const l=PLACE[kind]||PLACE.plain,[a,b]=l[hash(root(L).seed+k+'p')*l.length|0];let w=compound(L,b,a,y),m=`${b} ${a}`;if(w.length>10||hash(root(L).seed+k+'s')<.25){w=glue(word(L,a,y),affix(L,'town',y),'after');m=`${a} town`}return{w,m}}
// ---- how close two languages are, by the words they share
function apart(a,b){const n=a.length,m=b.length,d=Array.from({length:n+1},(_,i)=>[i]);for(let j=1;j<=m;j++)d[0][j]=j;for(let i=1;i<=n;i++)for(let j=1;j<=m;j++){const s=a[i-1],t=b[j-1],c=s===t?0:isV(s)&&isV(t)?.5:isC(s)&&isC(t)&&(CONS[s][0]===CONS[t][0]||CONS[s][1]===CONS[t][1])?.6:1;d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+c)}return d[n][m]/Math.max(n,m)}
const close=(A,B,y)=>{const l=NOUN.slice(0,60);let s=0;for(const m of l)s+=Math.max(0,1-apart(word(A,m,y),word(B,m,y))*1.7);return Math.round(s/l.length*100)};
// ---- starting points and dice
const FEEL={Flowing:{C:'p t k m n s l r v j h',V:'a e i o u',syl:{cluster:0,coda:'none',double:1,len:2.4,bare:1},gram:{adj:'after',order:'VSO'}},Mountain:{C:'p b t d k g q ʔ m n s z ʃ x ɣ h ts tʃ dʒ l r j w',V:'a e i o u',syl:{cluster:.4,coda:'any',double:0,len:1.8,bare:0},gram:{adj:'before',order:'SOV',cases:'full'}},Northern:{C:'p b t d k g m n ŋ f v θ ð s h l r j',V:'a e i o u y ø æ',syl:{cluster:.9,coda:'any',double:.5,len:1.5,bare:.4},gram:{adj:'before',order:'SVO',the:'after'}},Desert:{C:'b t d k g q ʔ m n f θ ð s z ʃ x ɣ h dʒ l r j w',V:'a i u',syl:{cluster:0,coda:'soft',double:.4,len:2.2,bare:0},gram:{adj:'after',order:'VSO',the:'before'}},Island:{C:'p t k ʔ m n ŋ f h l w',V:'a e i o u',syl:{cluster:0,coda:'none',double:1.4,len:2.7,bare:1},gram:{adj:'after',order:'VSO',plural:'twice',the:'before'}},Steppe:{C:'p b t d k g q m n ŋ s z ʃ tʃ dʒ l r j',V:'a e ɨ i o ø u y',syl:{cluster:0,coda:'soft',double:0,len:2.1,bare:.5},gram:{adj:'before',order:'SOV',cases:'full',the:'none'}},'River plain':{C:'p b t d k g m n ɲ ŋ s h tʃ dʒ l r j w',V:'a e i o u ə',syl:{cluster:.2,coda:'nasal',double:.3,len:2.2,bare:.5},gram:{adj:'after',order:'SVO',plural:'twice',the:'none'}}};
const blank=(id,seed,feel='Flowing')=>{const f=FEEL[feel];return{id,seed,feel,mother:null,born:-9999,changes:[],C:f.C.split(' '),V:f.V.split(' '),syl:{ng:0,...f.syl},gram:{order:'SVO',adj:'before',head:f.gram.adj==='before'?'last':'first',the:'before',plural:'after',cases:'none',tense:'after',base:10,...f.gram},spell:'Simple',script:{style:'Cut',kind:'alphabet',way:'right',seed,fix:{}},fix:{}}};
// ---- a script: every sound gets a sign, and sounds made alike get signs that look alike
const INKS=['Cut','Runes','Round','Brush','Wedge'];
function sign(L,s){const R=root(L).script,f=L.script&&L.script.own?L.script:R;if(f.fix?.[s])return f.fix[s];const st=f.style,seed=f.seed+st,V=isV(s),key=V?'v'+VOW[s][1]+VOW[s][0]:'c'+CONS[s][0]+CONS[s][1],r=k=>hash(seed+key+k),x=[4,10,16],yy=[3,9,15,21],o=[],pt=k=>[x[r(k+'x')*3|0],yy[r(k+'y')*4|0]],voiced=!V&&CONS[s][2]&&/Stop|Hiss|Affricate/.test(CONS[s][1]);
  if(st==='Runes'){o.push('M7 2V22');const n=1+(r('n')*3|0);for(let i=0;i<n;i++){const a=yy[r('a'+i)*4|0],up=r('u'+i)<.5?-1:1;o.push(`M7 ${a}L15 ${Math.max(2,Math.min(22,a+up*6))}`)}if(V)o.push('M3 12L7 8')}
  else if(st==='Round'){const a=5+r('r')*3;o.push(`M${10-a} 12A${a} ${a} 0 ${r('l')<.6?1:0} 1 ${10+a*.9} ${11}`);if(r('b')<.6)o.push(`M${10+a*.9} 11Q${18} ${r('q')<.5?22:2} ${8} ${r('q')<.5?22:3}`);if(r('i')<.5)o.push(`M10 ${8+r('j')*3}A2.4 2.4 0 1 1 9.900 ${8+r('j')*3}`);if(V)o.push('M10 5V19')}
  else if(st==='Brush'){const p=[pt('a'),pt('b'),pt('c')];o.push(`M${p[0]}Q${p[1]} ${p[2]}`);const q=[pt('d'),pt('e'),pt('f')];o.push(`M${q[0]}C${q[1]} ${p[1]} ${q[2]}`);if(r('t')<.5)o.push(`M4 ${yy[r('h')*4|0]}H16`)}
  else if(st==='Wedge'){const n=2+(r('n')*3|0);for(let i=0;i<n;i++){const [a,b]=pt('w'+i),h=r('o'+i)<.5;o.push(h?`M${a-3} ${b-2.6}L${a-3} ${b+2.6}L${a} ${b}ZM${a} ${b}H${a+6}`:`M${a-2.6} ${b-3}H${a+2.6}L${a} ${b}ZM${a} ${b}V${Math.min(22,b+7)}`)}}
  else{let p=pt('a');const n=2+(r('n')*2|0);let d=`M${p}`;for(let i=0;i<n;i++){let q=pt('p'+i);if(q[0]===p[0]&&q[1]===p[1])q=[20-p[0],24-p[1]];d+=`L${q}`;p=q}o.push(d);if(r('s')<.6){const a=pt('m'),b=[20-a[0],a[1]];o.push(a[0]===10?`M4 ${a[1]}H16`:`M${a}L${b}`)}}
  if(voiced)o.push('M17 21.500h.1');return o.join('')}
function written(L,w,h=26,cls=''){const R=root(L).script,f=L.script&&L.script.own?L.script:R,g=[];if(f.kind==='marks'){let at=null;for(const s of w){if(isC(s)||!at){at={c:s,v:[]};g.push(at);if(isV(s))at.v0=1}else at.v.push(s)}}else if(f.kind==='blocks'){let at=null;w.forEach((s,i)=>{if(!at||(isC(s)&&at.v)||(isV(s)&&at.v&&at.p.length>2)){at={p:[]};g.push(at)}at.p.push(s);if(isV(s))at.v=1})}else for(const s of w)g.push({c:s});
  const one=(s,x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="${sign(L,s)}"/></g>`,W=23,cells=g.map(c=>c.p?(c.p.length===1?one(c.p[0],0,0,1):c.p.length===2?one(c.p[0],0,0,.58)+one(c.p[1],8.500,9.5,.6):one(c.p[0],0,0,.52)+one(c.p[1],10,0,.52)+c.p.slice(2,4).map((s,i)=>one(s,i*9,12,.52)).join('')):one(c.c,0,c.v?.length?3.5:0,c.v?.length?.86:1)+(c.v||[]).map((s,i)=>one(s,7+i*7,-3,.34)).join('')),n=cells.length||1,down=f.way==='down',fill=f.style==='Wedge';
  if(f.way==='left')cells.reverse();const vw=down?24:n*W,vh=down?n*27:28;return `<svg class="scr ${f.style} ${cls}" style="${down?`width:${h}px;height:${Math.round(h*n*1.05)}px`:`height:${h}px;width:${Math.round(h*vw/vh)}px`}" viewBox="-1 -3 ${vw} ${vh}" aria-hidden="true">${cells.map((c,i)=>`<g transform="translate(${down?1:i*W} ${down?i*27:0})">${c}</g>`).join('')}</svg>`}
return{PLACES,MANNERS,CONS,VOW,EXAMPLE,RULES,NOUN,VERB,ADJ,SMALL,DER,NUM,FEEL,SPELL,INKS,use,get,root,blank,make,word,mean,borrowed,write,cap,sentence,number,person,place,close,sign,written,affix,hash,isV,isC,run,compound}})();
