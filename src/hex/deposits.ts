/**
 * Resources on the tiles of Tile mode (owner, 24 Dec 2026: "start calculating resource and pop and troop values").
 * What each resource is, what it is worth, and where and from when it was worked (docs/YIELDS.md, "Resources").
 *
 * The places are real mining, growing and herding districts, written from general knowledge with rounded positions
 * and dates. They are game data: approximate, not cited research, and never shown in Learn. No DOM; erasable
 * TypeScript, so data/test-yields.mjs runs it under Node.
 */
import { hexAt, neighbours, centerLngLat } from './grid.ts';
import { LAKE, type Board } from './board-data.ts';

export type DepositClass = 'food' | 'strategic' | 'luxury';
export interface Deposit {
  id: string; name: string; kind: DepositClass; colour: string;
  /** Added to the tile's own yields before era and influence. */
  food?: number; production?: number;
  /** Years it counts at all (a metal nobody could smelt yet is not a resource). */
  from: number; to?: number;
  /** "name lat lng reach from to; ...": reach in tiles; dates are optional and narrow the ones above. */
  places: string;
  /** Also found by rule on suitable land: how many tiles in a hundred, and which. */
  wild?: { share: number; from?: number; where: (t: Land) => boolean };
}
export interface Land { base: number; feature: number; relief: number; river: boolean; coastal: boolean; lat: number; lng: number }

const oldWorld = (t: Land): boolean => t.lng > -28;
const americas = (t: Land): boolean => t.lng < -30;
const flat = (t: Land): boolean => t.relief === 0;

export const DEPOSITS: Deposit[] = [
  // ---- Food --------------------------------------------------------------------------------------------
  { id: 'wheat', name: 'Wheat', kind: 'food', colour: '#e6c14c', food: 1, from: -8000,
    places: 'Fertile_Crescent 36.5 41 5; Nile_Delta 30.8 31 2; Upper_Egypt 26 32.5 2 -5000; Indus 30 72 5 -6500; Po_Valley 45 10.5 3 -5000; Sicily 37.4 14.2 1 -5500; Black_Earth 49 33 7 -4500; Beauce 48.3 1.6 2 -5000; Castile 41.6 -4.7 3 -5000; North_China_Plain 36.5 115.5 6 -2500; Great_Plains 39 -99 8 1870; Prairies 51 -106 7 1885; Pampas -34.5 -62 6 1860; Murray_Darling -33.5 147 5 1850; Punjab 31 74.5 3 -3000; Anatolian_Plateau 38.5 33 4 -7500; Kazakh_Steppe 52 69 6 1954',
    wild: { share: 7, from: -3000, where: (t) => t.base === 2 && flat(t) && t.feature === 0 && oldWorld(t) && t.lat > 22 && t.lat < 57 } },
  { id: 'rice', name: 'Rice', kind: 'food', colour: '#bfe39a', food: 1, from: -7000,
    places: 'Lower_Yangtze 31 119.5 3; Middle_Yangtze 29.5 112.5 3; Bengal 23.8 90 3 -2500; Red_River 20.8 106 1 -2000; Mekong_Delta 10 105.7 2 -500; Chao_Phraya 14.5 100.4 2 -1500; Irrawaddy 17 95.5 2 -1500; Java -7.3 110.3 3 -500; Kyushu 33 130.5 1 -900; Kinai 34.8 135.6 1 -600; Luzon 15.7 120.9 2 -1000; Ganges 25.8 84 4 -2500; Kerala 10 76.4 1 -500; Niger_Bend 14.5 -4.3 2 -300; Senegambia 13.3 -15.5 1 100; Lombardy 45.2 8.6 1 1475; Carolina 33.3 -79.6 1 1700 1900; Arkansas 34.7 -91.5 2 1905; Sacramento 39.3 -121.9 1 1912; Guangdong 23 113.2 2 -2500',
    wild: { share: 10, from: -1500, where: (t) => (t.base === 1 || t.feature === 4) && t.relief < 2 && t.lng > 74 && t.lng < 142 && t.lat > -10 && t.lat < 33 && (t.river || t.coastal) } },
  { id: 'maize', name: 'Maize', kind: 'food', colour: '#f2b22c', food: 1, from: -5000,
    places: 'Balsas 18.3 -100 2; Oaxaca 17 -96.7 1; Yucatan 20 -89 2 -2000; Valley_of_Mexico 19.4 -99 1 -2500; Peten 17 -89.8 2 -2000; Mississippi 35.5 -90 4 900; Corn_Belt 41.5 -92 6 1830; Peru_Coast -9 -78 2 -2000; Pampas_North -32.5 -61.5 3 1880; Highveld -27 27.5 3 1850; Danube_Plain 44.5 25 3 1700; Angola_Highlands -12.5 16 3 1650; Manchuria 44 125 4 1900',
    wild: { share: 5, from: -1000, where: (t) => americas(t) && (t.base === 1 || t.base === 2) && t.relief < 2 && t.lat > -30 && t.lat < 42 && t.feature !== 2 } },
  { id: 'potato', name: 'Potatoes', kind: 'food', colour: '#c79a63', food: 1, from: -5000,
    places: 'Titicaca -15.8 -69.8 3; Cusco -13.5 -72 2; Chiloe -42.6 -73.9 1; Quito -0.5 -78.5 1 -1000; Ireland 53 -8 3 1750; Prussia 53 15.5 4 1770; Poland 52 20 4 1800; Belarus 53.5 27.5 4 1850; Idaho 43.4 -112.5 2 1890; Netherlands 52.6 6.3 1 1780' },
  { id: 'millet', name: 'Millet and sorghum', kind: 'food', colour: '#d9a55a', food: 1, from: -6000,
    places: 'Wei_Valley 34.6 109 3; Loess_Plateau 37 111 4; Sudan 14 32.5 4 -3000; Hausaland 12.3 8 4 -1500; Deccan 17.5 76.5 4 -2500; Ethiopia 11 38.5 3 -3000; Upper_Niger 12.5 -7 3 -2000',
    wild: { share: 7, from: -2000, where: (t) => t.base === 2 && t.lat > 8 && t.lat < 16 && t.lng > -18 && t.lng < 42 } },
  { id: 'yam', name: 'Yams and bananas', kind: 'food', colour: '#d6d15a', food: 1, from: -5000,
    places: 'New_Guinea_Highlands -5.8 144.3 2; Igboland 6 7.3 2 -3000; Uganda 0.5 32 2 500; Ghana_Forest 6.7 -1.6 2 -2500; Costa_Rica 10 -83.5 1 1880; Ecuador_Coast -2 -79.7 1 1910; Fiji -17.8 178 1 -1000',
    wild: { share: 5, from: -1000, where: (t) => t.feature === 3 && t.relief < 2 && t.lng > -18 && t.lng < 35 && t.lat < 9 && t.lat > -8 } },
  { id: 'cattle', name: 'Cattle', kind: 'food', colour: '#b5724a', food: 1, from: -7500,
    places: 'Serengeti -2.5 35 3 -1500; Fulani_Sahel 14 -3 4 -3000; Transvaal -25 29 3 300; Texas 31 -99.5 5 1750; Pampas -36 -60 4 1600; Uruguay -33 -56 2 1620; Mato_Grosso -20 -55 4 1870; Queensland -22 146 5 1860; Jutland 56 9.3 1 -3500; Normandy 49 0 1 -4000; Madagascar -19 46 3 800; Hungary 47 20 2 -4500; Gujarat 23 71.5 2 -6000; Alps 46.7 8.5 2 -4000',
    wild: { share: 6, from: -3500, where: (t) => t.base === 1 && flat(t) && t.feature === 0 && oldWorld(t) && t.lat > 0 && t.lat < 60 && t.lng < 100 } },
  { id: 'sheep', name: 'Sheep', kind: 'food', colour: '#efe8d8', food: 1, from: -8000,
    places: 'Zagros 33.5 48 4; Cotswolds 51.8 -1.8 1 -500; Wales 52.4 -3.7 1 -2000; Meseta 40.5 -3.5 3 -3000; New_South_Wales -32.5 148.5 4 1810; Canterbury_Plains -43.6 171.8 1 1850; Patagonia -48 -70 5 1880; Mongolia 47 105 7 -2500; Tibet 31.5 91 5 -2500; Atlas 33 -4.5 3 -3500; Highlands 57 -4.5 1 -1500; Falklands -51.8 -59.5 1 1850',
    wild: { share: 7, from: -3000, where: (t) => t.relief === 1 && (t.base === 1 || t.base === 2) && t.feature !== 3 && oldWorld(t) && Math.abs(t.lat) > 22 } },
  { id: 'llama', name: 'Llamas', kind: 'food', colour: '#e0c7a0', food: 1, from: -4000, places: 'Altiplano -18 -68 4; Junin -11 -76 2; Ayacucho -13.5 -74 2; Potosi -20 -66.5 2' },
  { id: 'fish', name: 'Fish', kind: 'food', colour: '#6cc3e0', food: 1, from: -50000,
    places: 'Newfoundland 47.6 -53.5 2 1500; Lofoten 68 14.5 1; Iceland 65 -18.5 2 870; Humboldt_Coast -9.5 -78.4 3; Hokkaido 43.3 144.5 1; Grand_Manan 44.5 -66 1; Senegal_Coast 15 -17 1; Bay_of_Biscay 43.4 -2.5 1; Peru_South -14 -76 1; Cornwall 50.2 -5 1; Tonle_Sap 13 104 1; Volga_Mouth 46 48 1; Pacific_Northwest 50 -127 2',
    wild: { share: 12, where: (t) => t.coastal && t.relief < 2 && t.base !== 5 } },
  { id: 'deer', name: 'Game', kind: 'food', colour: '#a9804f', food: 1, from: -50000, to: 1900, places: '',
    wild: { share: 7, where: (t) => (t.feature === 1 || t.feature === 2 || t.base === 4) && t.relief < 2 } },

  // ---- Strategic ---------------------------------------------------------------------------------------
  { id: 'horses', name: 'Horses', kind: 'strategic', colour: '#8a5a34', production: 1, from: -3000, to: 1945,
    places: 'Botai 53 67.5 4; Pontic_Steppe 47.5 40 5; Mongolia 47.5 102 6 -1500; Ferghana 40.5 71.5 2 -1000; Nisaea 34.4 47.8 2 -1200; Arabia_Nejd 25 44 3 -500; Andalusia 37.4 -5.7 2 -500; Thessaly 39.6 22.3 1 -1500; Cappadocia 38.6 35.2 2 -1800; Hungarian_Plain 47 20.5 2 -1500; Punjab_West 32 72 2 -1500; Ordos 39 108.5 3 -1000; Pampas -35.5 -61 4 1580; Great_Plains 38 -101 6 1690; Kentucky 38 -84.6 1 1780; Yorkshire 54.2 -1.4 1 -500; Barb_Coast 35.5 1 3 -1000; Bornu 12.5 13 2 1100; Marwar 26.3 73 2 -300; Hokkaido 42.8 142.8 1 1870; Yunnan 25.5 101 2 -300',
    wild: { share: 4, from: -1500, where: (t) => t.base === 2 && flat(t) && t.feature === 0 && t.lat > 40 && t.lat < 54 && t.lng > 25 && t.lng < 120 } },
  { id: 'copper', name: 'Copper', kind: 'strategic', colour: '#d07a3f', production: 1, from: -5500,
    places: 'Cyprus 35 32.9 1 -3000; Timna 29.8 35 1 -4500; Sinai 29 33.4 1 -3500; Magan 23.5 57.5 1 -3000; Rudna_Glava 44.3 22 1 -5400; Rio_Tinto 37.7 -6.6 1 -3000; Great_Orme 53.3 -3.6 1 -1800 -900; Falun 60.6 15.6 1 1000 1992; Kargaly 52.3 54.8 2 -3500; Tonglushan 30.1 114.9 1 -1500; Lake_Superior 47.3 -88.2 2 -4000 1968; Butte 46 -112.5 1 1882; Bingham 40.5 -112 1 1906; Arizona 33 -109.5 2 1875; Chuquicamata -22.3 -68.9 1 500; El_Teniente -34.1 -70.4 1 1905; Atacama -26 -69.5 2 1850; Copperbelt -12.7 28 2 800; Katanga -10.8 26.5 2 800; Anatolia_Ergani 38.3 39.8 1 -5500; Tyrol 47.4 11.8 1 -1500 1900; Ashio 36.6 139.4 1 1610 1973; Cornwall 50.2 -5.2 1 -2000 1900; Mount_Isa -20.7 139.5 1 1924; Olympic_Dam -30.4 136.9 1 1988; Cerro_de_Pasco -10.7 -76.3 1 1900; Khetri 28 75.8 1 -2000; Grasberg -4 137.1 1 1972; Oyu_Tolgoi 43 106.9 1 2013; Norilsk 69.3 88.2 1 1940; Swansea_Parys 53.4 -4.3 1 1768 1900' },
  { id: 'tin', name: 'Tin', kind: 'strategic', colour: '#b9c4cc', production: 1, from: -3300,
    places: 'Cornwall 50.4 -4.8 1 -2100 1998; Ore_Mountains 50.6 13.1 1 -2000; Galicia_Tin 42.3 -7.8 1 -1500; Brittany 47.9 -3 1 -1500 1950; Zeravshan 39.5 67.5 1 -2000 -500; Kestel 37.8 34.6 1 -3200 -1800; Badakhshan_Tin 34 64 2 -2500 -500; Kinta_Valley 4.5 101.1 1 700; Bangka -2.3 106 1 1710; Gejiu 23.4 103.1 1 -500; Jos_Plateau 9.9 8.9 1 1000; Llallagua -18.4 -66.6 1 1890; Phuket 8 98.4 1 800 1992; Ban_Chiang 17.4 103.2 1 -1500; Tasmania -41.5 145.4 1 1872' },
  { id: 'iron', name: 'Iron', kind: 'strategic', colour: '#9a6b62', production: 1, from: -1200,
    places: 'Hattusa 40 34.6 2 -1400; Elba 42.8 10.4 1 -800; Noricum 47.5 14.9 1 -600; Lorraine 49.2 6 1 -500; Weald 51 0.3 1 -300 1820; Forest_of_Dean 51.8 -2.6 1 -400 1950; Cleveland_Hills 54.5 -1 1 1850 1964; Kiruna 67.9 20.2 1 1890; Bergslagen 60 15 1 -200; Meroe 16.9 33.7 1 -600 350; Nok 9.5 8 2 -800; Kosala_Magadha 24.5 86 2 -900; Bihar_Singhbhum 22.3 85.5 1 -800; Bilbao 43.3 -3 1 -200 1990; Shanxi 36 112.8 2 -600; Hebei 39.9 118.3 1 -500; Anshan 41 123 1 1915; Mesabi 47.5 -92.6 1 1892; Birmingham_AL 33.5 -86.9 1 1880 1975; Magnitogorsk 53.4 59 1 1750; Kryvyi_Rih 47.9 33.4 1 1881; Urals 58 60 2 1700; Kursk 51.3 37.5 1 1950; Carajas -6 -50.2 1 1985; Itabira -19.7 -43.4 1 1900; Pilbara -22.5 118.5 3 1966; Sishen -27.8 23 1 1953; Deccan_Wootz 17 79 2 -400; Labrador 53 -67 2 1954; Izumo 35.3 132.9 1 600; Thasos_Pangaion 40.9 24.1 1 -700; Sierra_Leone 8.7 -11.8 1 1933; Toledo_Moncayo 41.8 -1.8 1 -300; Buhaya -1.7 31.5 1 -500',
    wild: { share: 3, from: -700, where: (t) => t.relief > 0 && t.base !== 5 && oldWorld(t) } },
  { id: 'saltpetre', name: 'Saltpetre', kind: 'strategic', colour: '#e8e6d4', production: 1, from: 1000, to: 1950,
    places: 'Bihar 25.8 85.2 2 1500; Sichuan 30.5 104.5 2; Atacama_Nitrate -21.5 -69.8 3 1830; Chincha_Guano -13.6 -76.4 1 1840 1880; Bengal_Works 24 88 1 1600; Henan 34.7 114 1; Aragon 41.6 -0.9 1 1300; Loire 47.3 0.7 1 1500' },
  { id: 'coal', name: 'Coal', kind: 'strategic', colour: '#3c3f46', production: 2, from: 1750,
    places: 'Newcastle 55 -1.6 1; South_Wales 51.7 -3.4 1; Yorkshire_Pits 53.6 -1.3 1; Lanarkshire 55.7 -3.9 1; Ruhr 51.5 7.2 1 1800; Saar 49.3 7 1 1810; Wallonia 50.4 4.4 1; Nord 50.4 3.1 1; Silesia 50.3 18.9 1 1790; Donbas 48.2 38.3 1 1820; Kuzbass 54.2 86.5 2 1900; Pennsylvania 40.8 -76 1 1800; Appalachia 38 -81.5 3 1840; Illinois 38.5 -89 2 1860; Powder_River 44 -105.6 2 1970; Shanxi_Coal 37.8 112.5 3 1000; Datong 40.1 113.3 1 1400; Fushun 41.9 123.9 1 1900; Jharia 23.8 86.4 1 1820; Bowen -22.5 148.2 2 1960; Hunter -32.5 151 1 1800; Witbank -26 29.2 1 1890; Kyushu_Chikuho 33.7 130.7 1 1870 1976; Hokkaido_Ishikari 43.2 142 1 1880 2002; Alberta_Coal 51 -114.5 2 1885; Karaganda 49.8 73.1 1 1930; Ekibastuz 51.7 75.3 1 1954; Vorkuta 67.5 64 1 1932; Asturias 43.3 -5.8 1 1830; Zonguldak 41.4 31.8 1 1848; Kalimantan 0 117 2 1990; Cesar 9.6 -73.5 1 1985; Quang_Ninh 21 107.2 1 1888; Tavan_Tolgoi 43.6 105.5 1 2005; Moatize -16.1 33.8 1 2011' },
  { id: 'oil', name: 'Oil', kind: 'strategic', colour: '#22262e', production: 3, from: 1859,
    places: 'Baku 40.4 49.8 1 1873; Titusville 41.6 -79.7 1 1859 1950; Spindletop 30.1 -94 1 1901; East_Texas 32.3 -94.9 1 1930; Permian 31.8 -102.4 2 1923; Oklahoma 35.8 -97 2 1905; Los_Angeles 33.9 -118.2 1 1893; Kern 35.4 -119.2 1 1899; Ploiesti 45 26 1 1861; Galicia_Drohobych 49.3 23.4 1 1861; Masjed_Soleyman 31.9 49.3 1 1908; Kirkuk 35.5 44.4 1 1927; Rumaila 30.2 47.4 1 1953; Burgan 29 48 1 1946; Ghawar 25.2 49.3 2 1951; Abu_Dhabi 23.8 53.7 1 1962; Maracaibo 10 -71.4 1 1914; Orinoco 8.6 -64 2 1980; Tampico 22.3 -98 1 1901; Campeche 19 -91.8 1 1976; Grozny 43.3 45.7 1 1893; Tatarstan 54.9 52.3 1 1948; West_Siberia 61.5 73.5 5 1964; Daqing 46.6 125 1 1960; Shengli 37.5 118.5 1 1964; Hassi_Messaoud 31.7 6 1 1956; Sirte 29 18.5 2 1959; Niger_Delta 5 6.3 1 1958; Cabinda -5.3 12.4 1 1968; Sumatra_Duri 1.3 101.2 1 1885; Brunei 4.6 114.2 1 1929; Alberta 53 -113.5 2 1947; Athabasca 57 -111.5 1 1978; Prudhoe 70.2 -148.6 1 1977; Bakken 48 -103 1 1995; Stavanger 58.9 5.8 1 1971; Aberdeen 57.2 -2.2 1 1975; Tengiz 46 53.5 1 1993; Neuquen -38.5 -69.5 1 1920; Comodoro -45.8 -67.5 1 1907; Rio_Campos -22.3 -41.9 1 1977; Digboi 27.4 95.6 1 1889; Mumbai_High 19 73 1 1976; Yenangyaung 20.5 94.9 1 1886; Muglad 10.5 29 2 1999' },
  { id: 'gas', name: 'Natural gas', kind: 'strategic', colour: '#7fb7d6', production: 2, from: 1945,
    places: 'Groningen 53.3 6.7 1 1963 2023; Urengoy 66 76.5 2 1978; Yamal 70 69 2 2012; Orenburg 51.8 55 1 1970; South_Pars 27.6 52.6 1 1989; Qatar 25.6 51.3 1 1991; Hassi_RMel 32.9 3.3 1 1961; Turkmenistan 38 62 2 1970; Hugoton 37.3 -101.3 1 1945; Marcellus 41.5 -77 2 2008; Haynesville 32.2 -93.7 1 2008; Sui 28.6 69.2 1 1952; Sichuan_Gas 30.3 105.5 1 1960; Arun 5.1 97.2 1 1977; Pilbara_Gas -21.5 115.2 1 1984; Shebelinka 49.4 36.5 1 1956; Bibiyana 24.7 91.6 1 1960; Cabo_Delgado -10.8 40.4 1 2022' },
  { id: 'aluminium', name: 'Bauxite', kind: 'strategic', colour: '#c98a74', production: 1, from: 1890,
    places: 'Les_Baux 43.7 4.8 1 1890 1990; Jamaica 18.1 -77.4 1 1952; Boke 11 -14.3 1 1960; Weipa -12.7 141.9 1 1963; Darling_Range -32.6 116.1 1 1963; Trombetas -1.5 -56.4 1 1979; Guyana 6 -58.3 1 1917; Suriname 5.6 -54.4 1 1916; Arkansas_Saline 34.6 -92.6 1 1899 1982; Hungary_Bakony 47.1 17.8 1 1926; Parnassus 38.6 22.4 1 1935; Shanxi_Bauxite 37.9 111.2 1 1980; Guangxi 23.3 107.5 1 1990; Odisha 19 83 1 1985; Severouralsk 60.2 59.9 1 1934' },
  { id: 'rubber', name: 'Rubber', kind: 'strategic', colour: '#5d6a52', production: 1, from: 1840,
    places: 'Amazon -4 -63 5; Acre -9.5 -69 3 1870; Congo 0.5 20 4 1885; Malaya 3.5 102 2 1900; Sumatra_Rubber 2.5 99.3 2 1907; Cochinchina 11.5 106.8 1 1905; Southern_Siam 7.5 100 1 1910; Ceylon 6.8 80.3 1 1895; Liberia 6.5 -9.5 1 1926; Kerala_Rubber 9.7 76.8 1 1905; Hainan 19.2 109.8 1 1952; Ivory_Coast 5.5 -5.5 1 1960' },
  { id: 'uranium', name: 'Uranium', kind: 'strategic', colour: '#8fd64a', production: 2, from: 1942,
    places: 'Shinkolobwe -11 26.5 1 1942 1960; Jachymov 50.4 12.9 1 1945 1964; Wismut 50.8 12.6 1 1946 1990; Elliot_Lake 46.4 -82.6 1 1955 1996; Athabasca_Basin 58 -105 2 1975; Colorado_Plateau 38 -109 2 1948; Arlit 18.7 7.4 1 1971; Rossing -22.5 15 1 1976; Ranger -12.7 132.9 1 1980 2021; Beverley -30.4 139.6 1 2000; Kazakh_Chu 45 67.5 2 1970; Krasnokamensk 50.1 118 1 1968; Witwatersrand_U -26.5 27.3 1 1952; Limousin 46 1.5 1 1948 2001; Navoi 42 63.5 1 1958' },
  { id: 'rareearth', name: 'Rare earths and lithium', kind: 'strategic', colour: '#a58be0', production: 2, from: 1980,
    places: 'Bayan_Obo 41.8 110 1; Jiangxi 25 115 1 1985; Mountain_Pass 35.5 -115.5 1; Mount_Weld -28.9 122.5 1 2011; Atacama_Lithium -23.5 -68.3 1 1984; Uyuni -20.2 -67.5 1 2013; Hombre_Muerto -25.4 -67 1 1997; Greenbushes -33.9 116.1 1 1985; Qinghai 36.8 95.5 1 2000; Kachin 26 98 1 2015; Kola 67.8 34.5 1' },

  // ---- Luxuries ----------------------------------------------------------------------------------------
  { id: 'gold', name: 'Gold', kind: 'luxury', colour: '#f6c945', from: -4000,
    places: 'Varna 43.2 27.6 1 -4500 -3800; Eastern_Desert 25.5 33.5 2 -3500 400; Nubia 20.5 33.5 2 -2500 1200; Pactolus 38.5 28 1 -700 -300; Dacia 46.2 23 1 -100 1900; Las_Medulas 42.5 -6.8 1 -20 250; Bambuk 13.5 -11.5 1 300; Bure 11.5 -9.5 1 1000; Akan 6.2 -2 1 1400; Zimbabwe -19 30 2 1000; Kolar 12.9 78.3 1 -300 2001; Colchis 42.7 42.5 1 -1500 500; Witwatersrand -26.2 28 1 1886; Sutters_Mill 38.8 -120.9 1 1848; Black_Hills 44.3 -103.8 1 1874; Klondike 64 -139.3 1 1896; Ballarat -37.5 143.9 1 1851; Kalgoorlie -30.8 121.5 1 1893; Carlin 40.7 -116.3 1 1961; Minas_Gerais -20.3 -43.5 1 1693; Choco 5.5 -76.6 1 -500; Cajamarca -7 -78.4 1 -800; Hispaniola 19 -70.6 1 1494 1540; Lena 58 114.5 2 1846; Kolyma 63 151 2 1932; Altai_Gold 50 88 2 -900; Muruntau 41.5 64.6 1 1967; Sado 38 138.4 1 1601 1989; Shandong 37.2 120.3 1 1000; Porgera -5.5 143.1 1 1990; Northern_Ontario 48.5 -81 1 1909; Transylvania_Rosia 46.3 23.1 1 -200 2006; Wicklow 53 -6.3 1 -2200 -500; Mashonaland -17.5 31 1 1100; Tibet_Gold 32 82 1 -500; Oaxaca_Gold 16.9 -96.5 1 900' },
  { id: 'silver', name: 'Silver', kind: 'luxury', colour: '#dfe6ec', from: -3500,
    places: 'Laurion 37.7 24 1 -3000 -100; Taurus 37.5 34.8 1 -3000; Potosi -19.6 -65.7 1 1545; Zacatecas 22.8 -102.6 1 1546; Guanajuato 21 -101.3 1 1548; Taxco 18.6 -99.6 1 1530; Real_del_Monte 20.1 -98.7 1 1552; Freiberg 50.9 13.3 1 1168 1968; Joachimsthal 50.4 12.9 1 1516 1800; Kutna_Hora 49.9 15.3 1 1280 1726; Schwaz 47.3 11.7 1 1420 1800; Iwami 35.1 132.4 1 1526 1923; Kongsberg 59.7 9.6 1 1623 1957; Comstock 39.3 -119.6 1 1859 1920; Sierra_Morena 38.3 -3.7 1 -500 400; Carthago_Nova 37.6 -1 1 -800 300; Panjshir 35.3 69.5 1 850 1100; Coeur_dAlene 47.5 -116 1 1884; Broken_Hill -32 141.5 1 1883; Nerchinsk 51.8 116.5 1 1704 1900; Yunnan_Silver 25 102.5 1 700; Pangaion 40.9 24 1 -600 200; Cerro_Rico_South -20.8 -66 1 1560; Chanarcillo -27.8 -70.4 1 1832 1875' },
  { id: 'gems', name: 'Gems', kind: 'luxury', colour: '#e4487a', from: -3000,
    places: 'Golconda 16.8 80 1 -300 1830; Badakhshan_Lapis 36.2 70.8 1 -3500; Mogok 22.9 96.5 1 600; Ceylon_Gems 6.7 80.4 1 -300; Muzo 5.5 -74.1 1 500; Kimberley -28.7 24.8 1 1869; Cullinan -25.7 28.5 1 1902; Mirny 62.5 114 1 1957; Diamantina -18.2 -43.6 1 1729; Orapa -21.3 25.4 1 1971; Kasai -6 21 1 1907; Sierra_Leone_Gems 8.6 -11 1 1930; Namib_Coast -27 15.3 1 1908; Argyle -16.7 128.4 1 1983 2020; Kashmir_Sapphire 33.4 76.4 1 1881; Nishapur_Turquoise 36.5 58.4 1 -2000; Coober_Pedy -29 134.8 1 1915; Red_Sea_Emerald 24.6 34.8 1 -300 1300; Yakutia_Udachny 66.4 112.3 1 1971' },
  { id: 'jade', name: 'Jade', kind: 'luxury', colour: '#5cb887', from: -5000,
    places: 'Khotan 37.1 79.9 1 -2000; Motagua 15 -89.3 1 -1500; Hpakant 25.6 96.3 1 1700; Liaoning_Xiuyan 40.3 123.3 1; Pounamu -42.7 171 1 1300; Itoigawa 37 137.9 1 -3500 700' },
  { id: 'pearls', name: 'Pearls', kind: 'luxury', colour: '#f3e9f0', from: -2500,
    places: 'Bahrain 26 50.5 1 -2300 1950; Gulf_of_Mannar 9 79 1 -600 1960; Hepu 21.6 109.2 1 -200; Margarita 11 -64 1 1500 1680; Panama_Bay 8.4 -79 1 1515 1940; Broome -18 122.2 1 1880; Ise 34.3 136.8 1 1893; Baja 24.2 -110.3 1 1535 1940; Red_Sea_Dahlak 15.7 39.6 1 -300 1940' },
  { id: 'amber', name: 'Amber', kind: 'luxury', colour: '#f0962e', from: -3000, places: 'Sambia 54.8 20.2 1; Gdansk 54.4 18.9 1; Jutland_West 56.2 8.2 1 -3000 1000; Dominican 19.6 -70.7 1 1960; Chiapas 17 -92.8 1 -800; Kachin_Amber 26.3 96.7 1 1; Courland 56.5 21.1 1' },
  { id: 'ivory', name: 'Ivory', kind: 'luxury', colour: '#f4ecd2', from: -3000, to: 1989,
    places: 'Upper_Nile 8 31 3; East_Africa -4 37 3 -100; Congo_Basin -1 22 5 1400; Ivory_Coast_Tusk 6.5 -6 2 1450 1900; Assam 26.5 92.5 1; Kerala_Ivory 11.5 76.3 1; Siam 15.5 99.5 1 -300; Luangwa -12.5 32 2 800; Kruger -24 31.6 1 800; Chukotka 66 -172 1; Taymyr_Mammoth 73 100 2 1600; Baltistan_Yunnan 22.3 100.8 1 -500; Limpopo -22.2 29.4 1 900; Syria 35.8 37.9 1 -3000 -700' },
  { id: 'silk', name: 'Silk', kind: 'luxury', colour: '#f2a7c3', from: -2700,
    places: 'Lake_Tai 31 120.4 1; Chengdu 30.7 104 1 -1000; Shandong_Silk 36.3 117.8 1 -1500; Khotan_Silk 37.1 80.3 1 400; Sogdia 39.7 66.9 1 500; Gilan 37.2 49.6 1 550; Bursa 40.2 29.1 1 1400; Morea 37.4 22.3 1 560; Calabria 38.9 16.6 1 1050; Lucca_Milan 45.4 9.6 1 1150; Lyon 45.4 4.8 1 1540 1900; Valencia_Silk 39.5 -0.7 1 900; Murshidabad 24.2 88.3 1 1500; Mysore 12.5 76.8 1 1780; Gunma 36.4 139 1 300; Lebanon_Silk 33.9 35.7 1 550 1940; Korat 15 102.5 1 600; Assam_Silk 26.2 91.5 1 -300; Azerbaijan_Sheki 41.2 47.2 1 600' },
  { id: 'spices', name: 'Spices', kind: 'luxury', colour: '#d9552f', from: -2000,
    places: 'Moluccas -0.8 127.5 1; Banda -3.3 129 1; Malabar 11 75.9 1; Ceylon_Cinnamon 6.5 80.2 1; Zanzibar -6 39.2 1 1818; Sumatra_Pepper 0 101.5 2 -200; Banten -6.2 106 1 500; Madagascar_Vanilla -15 50 1 1840; Papantla 20.4 -97.3 1 1300; Kampot 10.8 104.2 1 1200; Kashmir_Saffron 34 74.9 1 -300; Khorasan_Saffron 35.3 59 1 -1000; Hungary_Paprika 46.5 19.6 1 1650; Pemba -5.2 39.7 1 1830; Guizhou_Star 22 107 1 1; Melegueta 6 -9.8 1 800; Hatay 36.3 36.2 1 -1500; Yucatan_Allspice 18 -90.5 1 -500; Guntur 16.3 80.4 1 1600' },
  { id: 'incense', name: 'Incense', kind: 'luxury', colour: '#c9b06a', from: -2500, places: 'Dhofar 17.2 54.2 1; Hadramawt 15.8 48.7 2; Punt 11 49.5 2; Marib 15.5 45.3 1 -1000 600; Eritrea 15 38.8 1; Socotra 12.5 54 1; Timor_Sandalwood -9.3 124.5 1 1000; Mysore_Sandalwood 12.7 76.3 1 -500; Champa_Aloes 13 108.8 1 200; Chios 38.4 26 1 -500' },
  { id: 'dyes', name: 'Dyes', kind: 'luxury', colour: '#5a4fc4', from: -1600,
    places: 'Tyre 33.3 35.3 1 -1500 1450; Mogador 31.5 -9.7 1 -700 400; Oaxaca_Cochineal 17.1 -97 1 -200 1870; Bengal_Indigo 23.2 88.9 1 -500 1914; Gujarat_Indigo 23 72.8 1 -500 1900; Picardy_Woad 49.9 2.3 1 1100 1650; Toulouse_Woad 43.6 1.7 1 1400 1600; Thuringia_Woad 51 11 1 1200 1650; Pernambuco_Brazilwood -8.2 -35.5 1 1500 1850; Bahia_Brazilwood -13.5 -39.2 1 1500 1850; Kano_Indigo 12 8.5 1 1100; Carolina_Indigo 33.4 -80.2 1 1745 1800; Guatemala_Indigo 13.8 -89.2 1 1580 1880; Hatti_Madder 38.8 30 1 -1000 1870; Tokushima_Indigo 34 134.4 1 1600 1910; Canary_Orchil 28.3 -16.5 1 1400 1850; Campeche_Logwood 18.6 -91.8 1 1550 1900' },
  { id: 'wine', name: 'Wine', kind: 'luxury', colour: '#8c2a52', from: -6000,
    places: 'Kakheti 41.8 45.6 1; Bordeaux 44.8 -0.5 1 -50; Burgundy 47 4.9 1 50; Champagne 49.1 4 1 400; Rhine 50 8 1 1; Mosel 49.8 6.8 1 1; Tuscany 43.4 11.3 1 -700; Campania 41 14.3 1 -700; Chios_Wine 38.5 26 1 -700; Thrace 41 25.4 1 -1000; Douro 41.2 -7.6 1 1; Rioja 42.4 -2.5 1 -100; Jerez 36.7 -6.1 1 -800; Shiraz 29.6 52.5 1 -2500 1979; Bekaa 33.9 36 1 -3000; Tokaj 48.1 21.4 1 1100; Napa 38.5 -122.4 1 1860; Mendoza -33 -68.8 1 1560; Maipo -33.7 -70.7 1 1555; Barossa -34.5 139 1 1842; Stellenbosch -33.9 18.9 1 1685; Moldova 47 28.7 1 -500; Marlborough -41.5 173.9 1 1973; Sicily_Wine 37.8 13 1 -800; Crimea_Wine 44.8 34 1 -400; Ningxia 38.4 106.1 1 1997' },
  { id: 'olives', name: 'Olive oil', kind: 'luxury', colour: '#9aa84a', from: -4000,
    places: 'Judea 31.8 35.1 1; Crete 35.2 24.9 1 -3000; Attica 38 23.7 1 -1500; Baetica 37.6 -4.8 2 -200; Apulia 41 16.8 1 -600; Sahel_Tunis 35.3 10.6 1 -400; Tripolitania 32.5 14 1 -200; Galilee 33 35.4 1; Aegean_Coast 38.8 27 1 -2000; Peloponnese 37 22 1 -2500; Liguria 44 8.1 1 600; Idlib 35.9 36.7 1 -2400; Kabylia 36.6 4.5 1 -200; Alentejo 38.4 -7.7 1 -100' },
  { id: 'salt', name: 'Salt', kind: 'luxury', colour: '#eef3f6', from: -6000,
    places: 'Hallstatt 47.6 13.6 1 -1300; Wieliczka 50 20.1 1 1040; Taghaza 23.6 -5 1 700 1590; Taoudenni 22.7 -4 1 1590; Dead_Sea 31.2 35.5 1; Zigong 29.3 104.8 1 -250; Lianghuai 33.4 120.4 1 -500; Ostia 41.7 12.3 1 -600 1870; Lueneburg 53.2 10.4 1 950 1980; Setubal 38.5 -8.9 1 900; Bilma 18.7 12.9 1 900; Danakil 14.2 40.3 1 1; Maras -13.3 -72.2 1 200; Cardona 41.9 1.7 1 -3000; Khewra 32.6 73 1 -300; Sambhar 26.9 75.1 1 1; Kutch 23.6 70.3 1 -500; Uyuni_Salt -20.5 -67.8 1 1000; Droitwich 52.3 -2.1 1 -400 1900; Syracuse_NY 43 -76.2 1 1650 1920; Great_Salt_Lake 41 -112.8 1 1850; Yuncheng 35 111 1 -2000; Guerande 47.3 -2.4 1 900; Trapani 38 12.6 1 -700; Volterra 43.4 10.8 1 -600; Baskunchak 48.2 46.9 1 700' },
  { id: 'furs', name: 'Furs', kind: 'luxury', colour: '#7d6249', from: -1000, to: 1950,
    places: 'Novgorod 58.8 32 2 900; Hudson_Bay 56 -90 5 1670; Great_Lakes 47 -85 4 1610; Yenisei 60 92 5 1600; Yakutsk_Sable 62 130 5 1640; Kamchatka 56 160 2 1700; Rockies 45 -111 3 1807 1850; Permia 60 57 3 1000; Alaska_Otter 57.5 -153.5 1 1745 1911; Manchuria_Sable 47.5 130 2 1; Saint_Lawrence 48.5 -71 2 1580; Athabasca_Fur 58.7 -111.2 3 1788; Lapland 67 26 2 800' ,
    wild: { share: 3, from: 900, where: (t) => t.feature === 2 && t.lat > 52 } },
  { id: 'tea', name: 'Tea', kind: 'luxury', colour: '#6aa84f', from: -200,
    places: 'Yunnan_Puer 22.8 101 1; Wuyi 27.7 118 1 600; Hangzhou 30.2 120 1 600; Sichuan_Mengding 30 103.1 1; Uji 34.9 135.8 1 1191; Shizuoka 35 138.4 1 1870; Assam_Tea 26.8 94.2 1 1839; Darjeeling 27 88.3 1 1841; Ceylon_Tea 7 80.7 1 1867; Nilgiri 11.4 76.7 1 1862; Kericho -0.4 35.3 1 1924; Rize 41 40.6 1 1938; Guria 42 41.9 1 1890; Anxi 25 118 1 1000; Malawi_Tea -16 35.3 1 1891; Java_Tea -7.2 107.5 1 1828; Taiwan 24 120.8 1 1865; Rwanda -2.3 29.3 1 1952' },
  { id: 'coffee', name: 'Coffee', kind: 'luxury', colour: '#6b4226', from: 850,
    places: 'Kaffa 7.3 36.2 1; Yemen 14.5 43.8 1 1450; Java_Coffee -7.8 112.5 1 1711; Saint_Domingue 19.2 -72.3 1 1734; Sao_Paulo -22.3 -47.5 2 1840; Paraiba_Valley -22.6 -44.5 1 1800 1900; Minas_Coffee -21.3 -45.8 1 1850; Antioquia 5.3 -75.6 1 1870; Costa_Rica_Coffee 9.9 -84.1 1 1808; Guatemala_Coffee 14.7 -91.3 1 1860; Coorg 12.4 75.7 1 1700; Dak_Lak 12.7 108.1 1 1900; Kenya_Coffee -0.7 37 1 1893; Uganda_Coffee 0.3 32.3 1 1900; Jamaica_Blue 18.1 -76.7 1 1728; Sumatra_Coffee 2.6 98.8 1 1888; Ceylon_Coffee 7.3 80.6 1 1825 1880; Kivu -2 28.9 1 1920; Oaxaca_Coffee 15.9 -96.4 1 1870; Kona 19.6 -155.9 1 1828' },
  { id: 'cocoa', name: 'Cocoa', kind: 'luxury', colour: '#5a3322', from: -1800,
    places: 'Soconusco 14.9 -92.4 1; Tabasco 18 -93.2 1; Caracas 10.4 -66.4 1 1600; Guayaquil -1.8 -79.6 1 1600; Bahia -14.8 -39.3 1 1746; Ashanti 6.5 -1.7 1 1879; Ivory_Coast_Cocoa 6 -6 2 1920; Ibadan 7.3 4 1 1890; Cameroon 3.5 11.5 1 1890; Sulawesi -3 120.3 1 1980; Trinidad 10.4 -61.3 1 1678; Upper_Amazon -4 -78.8 1 -3000' },
  { id: 'sugar', name: 'Sugar', kind: 'luxury', colour: '#f7f2e2', from: -1000,
    places: 'New_Guinea_Cane -6.5 146 1 -6000; Ganges_Cane 26 83.5 2; Khuzestan 31.5 48.7 1 600 1300; Egypt_Cane 26.5 31.8 1 700; Cyprus_Cane 34.7 33 1 1200 1600; Pernambuco -8 -35.2 1 1535; Bahia_Cane -12.7 -38.6 1 1550; Jamaica_Cane 18.2 -77.5 1 1660; Saint_Domingue_Cane 19.7 -72.2 1 1690 1804; Cuba 22.5 -80 2 1760; Louisiana 30 -91 1 1795; Hawaii 21 -157 1 1835 2016; Mauritius -20.3 57.6 1 1640; Natal -29.3 31 1 1850; Queensland_Cane -20.5 148.6 1 1865; Java_Sugar -7.4 112 1 1640; Fujian_Cane 24.5 118 1 700; Sao_Paulo_Cane -21.2 -48.5 1 1970; Tucuman -26.8 -65.3 1 1850; Magdeburg_Beet 52.1 11.6 1 1801; Ukraine_Beet 49.2 30 2 1830; Negros 10.3 123 1 1850; Canaries_Cane 28.1 -15.5 1 1480 1600; Florida_Cane 26.7 -80.8 1 1930' },
  { id: 'cotton', name: 'Cotton', kind: 'luxury', colour: '#ffffff', from: -4000,
    places: 'Indus_Cotton 27.5 68.5 2; Gujarat 22.5 72.5 2 -2000; Berar 20.7 77.3 2 -500; Coastal_Peru -6.5 -79.8 1 -3000; Yucatan_Cotton 20.5 -89.5 1 -1500; Nile_Cotton 30.9 30.8 1 1821; Mississippi_Delta 33.5 -90.8 2 1800; Black_Belt 32.4 -87 2 1815; Georgia 32.8 -82.5 2 1793 1920; Texas_Cotton 33.5 -101.8 2 1900; Ferghana_Cotton 40.7 71 1 -300; Khorezm 41.5 60.5 1 -300; Xinjiang 41 81.5 2 500; Gezira 14.4 33 1 1925; Bengal_Muslin 23.8 90.6 1 -200 1830; Cukurova 37 35.4 1 1860; Yangtze_Cotton 31.8 121 1 1300; Mali_Cotton 12.5 -5.5 1 1000; Mato_Grosso_Cotton -13.5 -56 1 1998; Coimbatore 11 77 1 1800; Meroe_Cotton 17 33.8 1 1 400' },
  { id: 'marble', name: 'Marble', kind: 'luxury', colour: '#eceae6', production: 1, from: -3000,
    places: 'Carrara 44.1 10.1 1 -100; Paros 37.1 25.2 1 -700 600; Pentelikon 38.1 23.9 1 -550; Makrana 27 74.7 1 1500; Proconnesus 40.6 27.6 1 -400 700; Aswan_Granite 24.1 32.9 1 -2700 400; Rushmore_Vermont 43.7 -73 1 1785; Tennessee 36 -84 1 1838; Estremoz 38.8 -7.6 1 1; Numidia 36.5 8.6 1 -100 500; Dali 25.6 100.2 1 700; Fangshan 39.7 115.9 1 1400; Macael 37.3 -2.3 1 100; Yule 39.4 -107.2 1 1873' },
  { id: 'porcelain', name: 'Porcelain clay', kind: 'luxury', colour: '#cfe2f3', from: 600, places: 'Jingdezhen 29.3 117.2 1 900; Dehua 25.5 118.2 1 1000; Ding 38.5 114.8 1 700 1300; Arita 33.2 129.9 1 1616; Meissen 51.2 13.5 1 1710; Limoges 45.8 1.3 1 1771; Staffordshire 53 -2.2 1 1750; Goryeo 36.5 127 1 950; Bat_Trang 21 105.9 1 1400; Sevres 48.8 2.2 1 1756' },
  { id: 'tobacco', name: 'Tobacco', kind: 'luxury', colour: '#a5803c', from: -1000, places: 'Virginia 37.3 -77 1 1612; Vuelta_Abajo 22.4 -83.7 1 1600; Andes_Tobacco -7 -78.8 1; Bahia_Tobacco -12.6 -39 1 1600; Kentucky_Leaf 37.6 -86 1 1800; Macedonia_Leaf 41 24.6 1 1700; Samsun 41.3 36.2 1 1700; Yunnan_Leaf 24.4 102.6 1 1914; Rhodesia -17.8 31.2 1 1900; Guntur_Leaf 16 80.2 1 1920; Shiraz_Leaf 29 53 1 1650; Carolina_Leaf 35.7 -78.5 1 1840; Sumatra_Deli 3.6 98.7 1 1863 1950' },
  { id: 'whales', name: 'Whales', kind: 'luxury', colour: '#5f7f96', from: 1000, to: 1986, places: 'Nantucket 41.5 -70.4 1 1690 1870; Labrador_Basque 51.8 -56 1 1530 1700; Hull 53.7 -0.3 1 1750 1860; Taiji 33.6 135.9 1 1606; Sandefjord 59.1 10.2 1 1860; Hobart -42.9 147.4 1 1804 1880; Lahaina 20.9 -156.6 1 1819 1870; Point_Hope 68.3 -166.6 1; Bay_of_Islands -35.3 174.1 1 1791 1850; Durban -29.9 31 1 1908 1975; Smeerenburg_Dutch 53 4.8 1 1612 1800; Baffin 66 -65 1' },
  { id: 'timber', name: 'Fine timber', kind: 'luxury', colour: '#8a5b3a', production: 1, from: -3000,
    places: 'Mount_Lebanon 34.2 35.9 1 -3000 1900; Honduras_Mahogany 15.5 -86.5 1 1650; Belize 17 -88.7 1 1650; Burma_Teak 19.8 96 1 1; Malabar_Teak 11.2 76.3 1 -500; Borneo -1 113 3 1900; Baltic_Oak 56 24.5 2 1200 1850; Maine_Masts 45.5 -69 1 1650 1860; Siam_Teak 18.5 99.5 1 1000; Gabon_Okoume 0 11 1 1890; Karri -34.5 116.2 1 1840; Kauri -35.8 174 1 1820 1920; Bukovina 47.6 25.5 1 1700; Redwood 40.5 -123.8 1 1850; Kiso 35.9 137.6 1 1500' },
];

export const DEPOSIT_INDEX = new Map(DEPOSITS.map((d, i) => [d.id, i]));

interface Placed { s: number; kind: number; from: number; to: number; place?: string }
const YEARS_END = 1e9;
const mix = (n: number): number => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };

/** A resource's written places, parsed. */
export function placesOf(d: Deposit): { name: string; lat: number; lng: number; reach: number; from: number; to: number }[] {
  return d.places.split(';').map((p) => p.trim()).filter(Boolean).map((p) => {
    const [name, lat, lng, reach, from, to] = p.split(/\s+/);
    return { name: name.replace(/_/g, ' '), lat: Number(lat), lng: Number(lng), reach: Number(reach),
      from: Math.max(d.from, from === undefined ? -Infinity : Number(from)), to: Math.min(d.to ?? YEARS_END, to === undefined ? Infinity : Number(to)) };
  });
}

/**
 * Every resource's tiles, once per board. A written place marks its own tile (the nearest land tile within two
 * steps when that is sea) and, when its reach is wider than one, about a third of the land tiles around it. The rest
 * comes by rule from today's land. Two resources may share a tile in different years; `depositsAt` keeps one.
 */
export function layDeposits(b: Board): Placed[] {
  const out: Placed[] = [], land = (s: number): boolean => s >= 0 && (b.terrain[s] & 7) !== LAKE;
  DEPOSITS.forEach((d, kind) => {
    const used = new Set<number>();
    for (const p of placesOf(d)) {
      const h = hexAt(p.lng, p.lat);
      if (h < 0) continue;
      const seen = new Set([h]);
      let ring = [h], home = land(b.slot[h]) ? b.slot[h] : -1;
      const near: number[] = [];
      for (let step = 1; step <= Math.max(2, p.reach); step++) {
        const next: number[] = [];
        for (const g of ring) neighbours(g, (j) => { if (!seen.has(j)) { seen.add(j); next.push(j); } });
        for (const j of next) {
          const s = b.slot[j];
          if (!land(s)) continue;
          if (home < 0 && step <= 2) home = s;
          else if (step <= p.reach && p.reach > 1 && mix(j * 31 + kind) < 0.34) near.push(s);
        }
        ring = next;
      }
      if (home < 0) continue;
      for (const s of [home, ...near]) if (!used.has(s) || s === home) { used.add(s); out.push({ s, kind, from: p.from, to: p.to, place: s === home ? p.name : undefined }); }
    }
    if (d.wild) for (let s = 0; s < b.size; s++) {
      const base = b.terrain[s] & 7;
      if (base === LAKE || used.has(s) || mix(b.hexes[s] * 7 + kind * 7919) * 100 >= d.wild.share) continue;
      const [lng, lat] = centerLngLat(b.hexes[s]);
      if (d.wild.where({ base, feature: (b.terrain[s] >> 3) & 7, relief: b.relief[s], river: b.river(s), coastal: b.coastal[s] === 1, lat, lng })) {
        out.push({ s, kind, from: Math.max(d.from, d.wild.from ?? d.from), to: d.to ?? YEARS_END });
      }
    }
  });
  return out;
}

export interface Found { kind: number; place?: string }
/** The one resource each tile shows in a year: a named place first, then the dearer kind (later in the list). */
export function depositsAt(placed: Placed[], year: number): Map<number, Found> {
  const out = new Map<number, Found>();
  for (const p of placed) {
    if (year < p.from || year > p.to) continue;
    const old = out.get(p.s);
    if (!old || (!!p.place && !old.place) || (!!p.place === !!old.place && p.kind > old.kind)) out.set(p.s, { kind: p.kind, place: p.place });
  }
  return out;
}
