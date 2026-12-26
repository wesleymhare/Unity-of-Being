// The shared library: every piece once, and for each game whether it is in the game itself, in one of its packs, or not there.
import {api as A} from './main.js';
export const GAMES={
 uob:{n:'Unity of Being',looks:{painted:'Painted',plain:'Plain',ink:'Ink and wash',fresco:'Fresco',street:'Street'},packs:{east:'Eastern Mediterranean pack',scifi:'Sci-fi pack'}},
 tp:{n:'Third Place',looks:{third:'Third Place'},packs:{costume:'Costume pack'}},
 ah:{n:'After Hours',looks:{neon:'Neon',plain:'No filter'},packs:{old:'Antiquity edition',next:'Future edition'}}};
const ALL={uob:'base',tp:'base',ah:'base'},old={uob:'base',tp:'costume',ah:'old'},next={uob:'scifi',tp:'costume',ah:'next'},east={uob:'east'},street={tp:'base',ah:'base',uob:'base'};
/** slot: name, the choices, and what differs from "in every game" */
const SLOTS={hair:['Hair',A.HAIR],beard:['Beard',A.BEARDS],liner:['Eyes',A.LINER],top:['Top',A.TOPS],low:['Legs',A.LOWS],out:['Over it',A.OUT],shoes:['Shoes',A.SHOES],hat:['On the head',A.HATS],ears:['Ears',A.EARS],neck:['Neck',A.NECK]};
const IN={'top.tunic':old,'top.gown':old,'top.robe':old,'top.mail':old,'top.plate':old,'low.hose':old,'out.cloak':old,'hat.crown':old,'hat.circlet':old,'hat.hood':old,'shoes.boots':ALL,
 'top.bodysuit':next,'top.armor':next,'top.wrap':next,'low.suit':next,'hat.visor':next,'top.kaftan':east,'top.linen':east,'low.shalvar':east,'out.yelek':east,'hat.fez':east,'hat.scarf':east};
export const PIECES={};
for(const [slot,[,o]] of Object.entries(SLOTS))for(const [id,x] of Object.entries(o)){if(id==='none')continue;PIECES[slot+'.'+id]={slot,id,n:x.n||x,in:{...(IN[slot+'.'+id]||street)}}}
export const SLOT=Object.fromEntries(Object.entries(SLOTS).map(([k,[n]])=>[k,n]));
/** What a game's editor offers in a slot. `on` lists the packs a player owns. */
export const offer=(game,slot,on)=>Object.values(PIECES).filter(p=>p.slot===slot&&(p.in[game]==='base'||p.in[game]&&on[game+'.'+p.in[game]]));
export const FREE=new Set(['hair','beard','liner','out','hat','ears','neck']);
/** The packs whose pieces are open now in each game. */
export const OPEN={uob:{'uob.east':1,'uob.scifi':1},tp:{},ah:{}};
