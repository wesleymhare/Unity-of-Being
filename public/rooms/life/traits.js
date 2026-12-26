// The basic properties of every group. A group has whatever its ancestors have, unless it says otherwise.
const TRAITS=[
 ['body','Body plan',['No fixed shape','Rod or ball','Threads','Rooted and branching','Round, no front','Two matching sides','In segments','Two sides, with a backbone','Colony of many']],
 ['frame','Held up by',['Nothing','Water inside','Cell walls','Wood','Outer shell','Cartilage','Bone','Crystal']],
 ['skin','Covering',['Bare membrane','Wall or slime','Leaves and bark','Soft skin','Shell or plates','Scales','Feathers','Fur']],
 ['size','Typical size','size'],['life','Lives for','life'],
 ['eats','Eats',['Sunlight','Rock and gas','Dead things','Plants','Meat','Plants and meat','Whatever drifts by','Its host']],
 ['air','Breathes',['Nothing','Oxygen','Carbon dioxide by day, oxygen by night','Methane','Sulfur','Hydrogen']],
 ['moves','Moves by',['Staying put','Drifting','Swimming','Crawling','Walking','Running','Climbing','Flying','Digging']],
 ['young','Reproduces by',['Splitting in two','Budding','Spores','Seeds','Eggs in water','Shelled eggs','Live young, left alone','Live young, cared for']],
 ['mind','Mind',['None','Reflexes','Learns','Lives in groups','Uses tools','Speaks']],
 ['heat','Body heat',['From outside','Makes its own']],
 ['temp','Can live between','temp'],
 ['stuff','Made of',['Carbon in water','Carbon in ammonia','Carbon in methane','Silicon','Metal and salt','Something else']]];
const SETS={ // only what changes at each group; everything else comes from above
proto:{body:0,frame:0,skin:0,size:-7,life:-3,eats:1,air:0,moves:1,young:0,mind:0,heat:0,temp:[20,100],stuff:0},luca:{body:1,skin:1,size:-6,temp:[20,95]},
bact:{temp:[-5,75]},arch:{temp:[0,121]},cyano:{eats:0,air:2},prot:{eats:2,air:1},euk:{size:-4.7,air:1,eats:6,mind:1,temp:[-2,50]},algae:{eats:0,air:2,frame:2,size:-1,young:2},
fungi:{body:2,frame:2,size:-1.2,eats:2,moves:0,young:2,life:0},anim:{body:4,frame:1,skin:3,size:-1.3,eats:5,moves:3,young:4,life:.3},land:{body:3,skin:2,moves:0,size:-1,life:1,temp:[-20,45],mind:0},moss:{size:-1.5},fern:{size:-.3},lyco:{size:-1},seed:{young:3,frame:3,size:.5,life:1.5,temp:[-50,48]},conif:{size:1.4,life:2.5,temp:[-60,38]},cycad:{size:.6,temp:[-5,45]},grass:{size:0,life:.5,temp:[-40,48]},flower:{size:.3},broad:{size:1},mono:{size:.2,frame:2},
sponge:{body:0,eats:6,moves:0,mind:0},cnid:{eats:4,moves:1},edia:{moves:0,eats:6,body:8},arth:{body:6,frame:4,skin:4,size:-2,mind:2},moll:{body:5,skin:4,eats:3},chord:{body:7,frame:6,size:-.3,moves:2,mind:2,life:1},trilo:{size:-1.3},spider:{eats:4,moves:4},crust:{size:-1.5,moves:2},insect:{moves:7,size:-2.2,temp:[-25,50],life:-.5},
jaw:{eats:4,skin:5,size:0},shark:{frame:5,size:.3,life:1.5},placo:{skin:4,size:.5},limb:{moves:4,temp:[-5,42],size:-.4},amph:{skin:3,size:-1},egg:{young:5,skin:5,temp:[-5,48]},rept:{size:-.2},liz:{size:-.5},turt:{skin:4,life:1.9,eats:5},croc:{size:.6,life:1.8},ptero:{moves:7,skin:7,size:.2},ichth:{moves:2,size:.8,young:6},dino:{size:.6,heat:1,moves:5},bigd:{size:1},bird:{skin:6,moves:7,size:-.6,temp:[-60,50],mind:3},
syn:{heat:1,skin:7,temp:[-40,48],young:5},dime:{heat:0,skin:5,size:.4},mars:{young:7,eats:3},plac:{young:7,mind:3,size:-.2},bat:{moves:7,size:-1.2,eats:4},rod:{eats:3,size:-.9,life:.4},hoof:{eats:3,moves:5,size:.3},carn:{eats:4,moves:5,size:0},eleph:{eats:3,size:.6,life:1.8},prim:{moves:6,mind:3,eats:5},ape:{mind:4,size:.2,life:1.6},hum:{mind:4,moves:4},homo:{mind:5,temp:[-50,50]},sapi:{size:.23,life:1.9},nean:{size:.2,temp:[-55,35]}};
const RANKS=['Beginning','Domain','Kingdom','Phylum','Class','Order','Family','Genus','Species'];
const RANK={proto:0,luca:0,bact:1,arch:1,euk:1,cyano:3,prot:3,algae:2,fungi:2,anim:2,land:2,moss:3,lyco:3,fern:4,seed:3,conif:4,cycad:4,flower:4,magno:5,mono:4,grass:6,broad:4,sponge:3,cnid:3,edia:3,arth:3,moll:3,ammon:4,chord:3,trilo:4,spider:4,crust:4,insect:4,jaw:3,placo:4,shark:4,ray:4,limb:3,amph:4,egg:3,rept:4,liz:5,turt:5,ichth:5,croc:5,ptero:5,dino:5,bigd:5,bird:4,syn:4,dime:6,monot:5,mars:5,plac:5,bat:5,rod:5,hoof:5,carn:5,eleph:5,prim:5,monk:6,ape:6,hum:6,homo:7,sapi:8,nean:8};
const sizeWords=v=>{const m=Math.pow(10,v);return m>=1?(m<10?m.toFixed(1):Math.round(m))+' m':m>=.01?Math.round(m*100)+' cm':m>=.001?(m*1000).toFixed(m<.003?1:0)+' mm':m>=1e-6?Math.max(1,Math.round(m*1e6))+' thousandths of a mm':'too small to see'};
const lifeWords=v=>{const y=Math.pow(10,v);return y>=1?Math.round(y)+(Math.round(y)===1?' year':' years'):y>=1/12?Math.round(y*12)+' months':y>=1/365?Math.round(y*365)+' days':Math.max(1,Math.round(y*8760))+' hours'};
const traitWords=(k,v)=>{const t=TRAITS.find(t=>t[0]===k)[2];return k==='size'?sizeWords(v):k==='life'?lifeWords(v):k==='temp'?`${v[0]} and ${v[1]} °C`:t[v]};
// the usual coldest and warmest months of each place
const CLIME={Sea:[-1,30],Reefs:[20,31],Lakes:[0,30],Wetland:[-5,34],Rainforest:[20,33],'Broadleaf forest':[-10,30],Taiga:[-35,22],Tundra:[-40,12],Savanna:[14,38],Steppe:[-20,33],Desert:[0,46],'Hot springs':[50,95]};
// plain consequences, so that a strange mix says what it asks of the world
function sense(t){const o=[],m=Math.pow(10,t.size),fit=Object.entries(CLIME).filter(([p,[a,b]])=>t.temp[0]<=a&&t.temp[1]>=b).map(x=>x[0]);const wet=['Sea','Reefs','Lakes'];const water=t.moves===2||t.moves===1||t.young===4&&t.body<7;
 const ok=fit.filter(p=>t.moves===2?wet.includes(p)||p==='Wetland':t.body>=7&&t.moves>=4||t.body===3&&t.frame>=2?!wet.includes(p)&&p!=='Hot springs':1);o.push(ok.length?['good','The heat suits it in: '+ok.slice(0,6).join(', ').toLowerCase()]:['bad','Nowhere on this earth stays inside that range of heat']);
 if(t.moves===7&&m>4)o.push(['bad','Too heavy to fly in this air. It needs thicker air or a lighter world']);if(t.frame<=1&&m>.6&&t.moves>=4&&t.moves!==8)o.push(['bad','Too big to walk with nothing to hold it up']);if(t.frame===4&&m>.7&&t.moves!==2)o.push(['bad','A shell this big would crush it on land']);
 if(t.eats===0&&t.moves>=4)o.push(['bad','Sunlight alone cannot feed something that moves this much']);if(t.air===0&&m>.05)o.push(['bad','Without a gas to breathe it stays small']);if(t.heat===1&&m<.03)o.push(['bad','So small that it must eat all day to stay warm']);if(t.stuff===2&&t.temp[1]>-80||t.stuff===1&&t.temp[1]>-30)o.push(['bad',(t.stuff===2?'Methane':'Ammonia')+' boils away at this heat. Set it far colder']);
 if(t.stuff===0&&t.temp[1]>122)o.push(['bad','Hotter than any known carbon life can stand']);if(t.mind===5)o.push(['good','It can found peoples, languages and polities']);if(t.mind===4)o.push(['good','It can shape its own surroundings']);if(t.eats===4&&m>.8)o.push(['good','A hunter this size keeps grazing herds down']);return o}
