/** Made-up place names for the Worldbuild tools, with sounds that suit a town's look. No real place is meant. */
import type { StyleName } from './variety.ts';

const SOUNDS: Record<string, [string[], string[]]> = {
  west: [['Ash', 'Thorn', 'Kings', 'Raven', 'Mill', 'Stone', 'Elder', 'Wester', 'Hollow', 'Bram', 'Fair', 'Grey'], ['ford', 'wick', 'bury', 'haven', 'mere', 'gate', 'holm', 'stead', 'bridge', 'ton', 'march']],
  hanse: [['Lind', 'Ros', 'Stral', 'Wis', 'Greif', 'Alt', 'Oster', 'Hol', 'Brand'], ['berg', 'burg', 'wald', 'hafen', 'stedt', 'brück', 'au', 'feld']],
  italian: [['Monte', 'Castel', 'Val', 'Porto', 'San ', 'Torre'], ['verano', 'lucente', 'rosso', 'dorato', 'marino', 'fiore', 'alba', 'grana']],
  classical: [['Ther', 'Nikop', 'Kall', 'Phil', 'Ant', 'Myr', 'Lyk', 'Hel'], ['ossos', 'olis', 'andria', 'ionia', 'inthos', 'aea', 'ippos']],
  islamic: [['Qas', 'Dar ', 'Mad', 'Bab ', 'Raf', 'Sab', 'Zah', 'Nah'], ['abad', 'ira', 'anur', 'awiya', 'iqa', 'ahar', 'ala', 'una']],
  eastasia: [['Lin', 'Yong', 'Chang', 'Bai', 'He', 'Qing', 'Xi', 'Nan'], ['zhou', 'jiang', 'an', 'shan', 'hai', 'ping', 'yang', 'he']],
  japan: [['Kita', 'Mina', 'Haru', 'Yama', 'Kawa', 'Matsu', 'Aki', 'Shira'], ['zaki', 'mura', 'hama', 'kawa', 'moto', 'saka', 'shima', 'no']],
  southasia: [['Raj', 'Surya', 'Chandra', 'Indra', 'Vija', 'Kala', 'Deva', 'Maha'], ['pur', 'nagar', 'giri', 'garh', 'kot', 'vati', 'pattan']],
  meso: [['Xo', 'Tla', 'Chi', 'Yax', 'Cua', 'Tepo', 'Ix', 'Coa'], ['calco', 'tlan', 'tepec', 'chel', 'mal', 'nango', 'pan', 'huac']],
  andes: [['Paca', 'Willka', 'Apu', 'Inti', 'Quilla', 'Sumaq', 'Hatun'], ['marca', 'bamba', 'pampa', 'tambo', 'cocha', 'rumi', 'llaqta']],
  african: [['Zan', 'Kili', 'Mba', 'Nya', 'Ouro', 'Ga', 'Dje', 'Bama'], ['guru', 'nde', 'kala', 'zima', 'dou', 'mbo', 'ko', 'reko']],
  nordic: [['Thors', 'Hrafn', 'Ulf', 'Sno', 'Skag', 'Eld', 'Bjorn'], ['vik', 'heim', 'gard', 'fjord', 'ness', 'dal', 'holt']],
  rus: [['Volk', 'Bel', 'Nov', 'Zlat', 'Yar', 'Sever', 'Mir'], ['ograd', 'orsk', 'ovo', 'opol', 'insk', 'ova']],
  steppe: [['Kara', 'Altan', 'Bayan', 'Temur', 'Khar', 'Ulaan'], ['tal', 'gol', 'khot', 'balik', 'ord', 'su']],
  pacific: [['Mana', 'Rua', 'Tika', 'Hono', 'Vai', 'Moana', 'Ao'], ['roa', 'lani', 'motu', 'tea', 'pahu', 'kai', 'nui']],
  nile: [['Per', 'Men', 'Hut', 'Ak', 'Neb', 'Ta'], ['-Anu', 'nefer', 'hotep', 'amun', 'khet', 'sut']],
  mud: [['Ur', 'Esh', 'Nip', 'Lag', 'Kut', 'Ad'], ['uk', 'nunna', 'pur', 'ash', 'ha', 'ab']],
  elven: [['Ael', 'Lith', 'Syl', 'Caer', 'Nim', 'Ili', 'Thal'], ['arien', 'ondel', 'veris', 'alas', 'uviel', 'imar', 'enor']],
  dwarven: [['Kaz', 'Bar', 'Dur', 'Thog', 'Grim', 'Kor', 'Und'], ['andur', 'ak-Dum', 'grund', 'hold', 'barak', 'eld', 'deep']],
  orcish: [['Gor', 'Ur', 'Skar', 'Mog', 'Dra', 'Zug'], ['gash', 'nak', 'thul', 'mok', 'zog', 'rak']],
  shadow: [['Mor', 'Nyx', 'Vel', 'Dread', 'Umbr', 'Noct'], ['ath', 'moor', 'spire', 'ghast', 'oth', 'wane']],
  arcane: [['Aster', 'Lumen', 'Cael', 'Rune', 'Star', 'Myst'], ['ium', 'hold', 'aris', 'spire', 'fall', 'wyn']],
};
const LIKE: Record<string, string> = { gothic: 'west', alpine: 'hanse', baroque: 'hanse', byzantine: 'classical', minoan: 'classical', ottoman: 'islamic', moorish: 'islamic', persian: 'islamic', achaemenid: 'mud', swahili: 'african', ethiopian: 'african', zimbabwe: 'african', dravidian: 'southasia', seasia: 'southasia', java: 'southasia', tibet: 'steppe', maya: 'meso', colonial: 'italian', totem: 'pacific' };
const LANDS = ['The Grey Hills', 'The Whispering Sea', 'Amber Plains', 'The Long Marsh', 'Sunken Coast', 'The Old Forest', 'Silver Reach', 'Stormwater Bay', 'The Red Waste', 'Lantern Isles', 'The Quiet Vale', 'Crown Peaks', 'The Salt Road', 'Wolf Country', 'The Far Shore', 'Honey Downs', 'The Glass Desert', 'Winterlands'];
const from = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)];
export function inventName(look: StyleName, land = false): string {
  if (land) return from(LANDS);
  const [a, b] = SOUNDS[look] ?? SOUNDS[LIKE[look]] ?? SOUNDS.west;
  return from(a) + from(b);
}
