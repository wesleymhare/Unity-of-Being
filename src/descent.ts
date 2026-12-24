/**
 * Descent: which peoples each people stems from, and so which stem from it.
 *
 * Owner, 24 Dec 2026: "each peoples should also have haplogroups and descent (what peoples did they stem from)".
 * Written from general knowledge of the standard accounts, in one pass, and NOT checked against sources one
 * by one (docs/CIVILIZATIONS.md, "Descent"). Where scholars disagree (Dravidian origins, Etruscans, Tocharians,
 * Brahui, the Sea Peoples and so on) the line given is one common reading, and the panel says "not source-checked".
 *
 * One line a people: `Name < Parent ; Parent`. A parent that is a people on the map is a link; one starting with ~
 * is an ancestral population the map has no shape for (shown as plain text). Keyed by the exact people name in
 * public/data/civilizations.geojson. data/test-descent.mjs checks every name, every line, and that no one is
 * their own ancestor.
 */
export interface Descent { from: string[]; offmap: string[] }

const TABLE = `
Proto-Afro-Asiatic speakers < ~Natufian and Levantine Neolithic foragers ; ~Horn of Africa foragers
Ancient Egyptians < Saharan pastoralists ; Proto-Afro-Asiatic speakers ; ~Nile Valley Neolithic farmers
Cushitic peoples < Proto-Afro-Asiatic speakers ; ~Horn of Africa foragers
Berbers < Proto-Afro-Asiatic speakers ; Saharan pastoralists ; ~Iberomaurusian foragers of the Maghreb
Canaanites and Phoenicians < ~Natufian and Levantine Neolithic farmers ; Proto-Afro-Asiatic speakers
Assyrians < Akkadians and Babylonians ; Hurrians
Akkadians and Babylonians < Sumerians ; ~Semitic-speaking pastoralists of the Syrian steppe
Beja < Cushitic peoples ; Nubians
Israelites < Canaanites and Phoenicians
Arameans < Canaanites and Phoenicians ; ~Amorite pastoralists of the Syrian steppe
South Arabian kingdoms < Proto-Afro-Asiatic speakers ; ~Neolithic Arabian peoples
Pre-Islamic Arabians < South Arabian kingdoms ; ~Neolithic Arabian peoples
Nomadic Arabs (Aʿrāb) < Pre-Islamic Arabians
Carthaginians (Punic civilization) < Canaanites and Phoenicians ; Berbers
Samaritans and Judeans < Israelites
Habesha (Ethiopian Semitic) peoples < South Arabian kingdoms ; Cushitic peoples
Garamantes < Berbers ; Saharan pastoralists
Guanches < Berbers
Romanised North Africans < Berbers ; Carthaginians (Punic civilization) ; Latins and Romans
Aksumites < Cushitic peoples ; South Arabian kingdoms
Syriac Christians and Mesopotamian Arameans < Arameans ; Assyrians
Copts < Ancient Egyptians ; Alexandrian Greeks and Hellenised Egyptians
Yemenis and Hadhramis < South Arabian kingdoms ; Pre-Islamic Arabians
Early Arab-Islamic civilization < Pre-Islamic Arabians ; Nomadic Arabs (Aʿrāb)
Medieval Bedouin < Nomadic Arabs (Aʿrāb) ; Early Arab-Islamic civilization
Egyptians < Ancient Egyptians ; Copts ; Early Arab-Islamic civilization
Chleuh and Rif Amazigh < Berbers
Kabyles < Berbers
Tuareg < Berbers ; Garamantes
Mizrahi and Sephardic Jews of the Islamic world < Samaritans and Judeans ; ~local converts of the Islamic world
Andalusis (Muslim Iberia) < Hispano-Romans and Visigoths ; Berbers ; Early Arab-Islamic civilization
Hausa < Saharan pastoralists ; ~Sahel farmers
Siculo-Arabs < Early Arab-Islamic civilization ; Berbers ; Greeks and Romans of Sicily
Somalis < Cushitic peoples ; Yemenis and Hadhramis
Ashkenazi Jews < Samaritans and Judeans ; Italians ; Germans
Tigrayans < Habesha (Ethiopian Semitic) peoples ; Aksumites
Arabs and the Arabic-speaking world < Early Arab-Islamic civilization ; Medieval Bedouin ; Egyptians ; Berbers
Maltese < Siculo-Arabs ; Sicilians ; Carthaginians (Punic civilization)
Sahrawis < Berbers ; Medieval Bedouin
Amhara < Habesha (Ethiopian Semitic) peoples ; Aksumites
Sudanese Arabs < Nubians ; Medieval Bedouin
Oromo < Cushitic peoples
Bedouin of the Ottoman and modern era < Medieval Bedouin
Amazonian peoples < ~First Americans of South America
Caral–Supe civilization < ~Archaic coastal Andean peoples
Tehuelche and Patagonian peoples < ~First Americans of South America
Tupi–Guarani peoples < Amazonian peoples
Chavín < Caral–Supe civilization
Taíno and Caribbean peoples < Amazonian peoples
Moche and Nazca < Chavín
Tiwanaku < Chavín ; ~Lake Titicaca farmers and herders
Wari < Moche and Nazca ; Tiwanaku
Muisca < ~Chibchan-speaking peoples of the Isthmo-Colombian area
Chimú < Moche and Nazca
Quechua and Aymara < Wari ; Tiwanaku
Mapuche < ~Archaic peoples of Chile
Guaraní < Tupi–Guarani peoples
Yanomami < Amazonian peoples
Aymara < Tiwanaku
Inca (Tawantinsuyu) < Quechua and Aymara ; Wari
Garifuna < Taíno and Caribbean peoples ; Afro-Caribbean peoples
Taiwanese indigenous peoples < Liangzhu and Yangtze Neolithic
Austronesian peoples < Taiwanese indigenous peoples
Lapita peoples < Austronesian peoples ; Papuan peoples
Micronesians < Austronesian peoples ; Lapita peoples
Chamorro < Austronesian peoples
Samoans and Tongans < Lapita peoples
Samoans < Samoans and Tongans
Tongans < Samoans and Tongans
Malays and Indonesians < Austronesian peoples ; ~Hoabinhian foragers of Sundaland
Cham < Austronesian peoples
Madagascar Malagasy < Malays and Indonesians ; Bantu peoples
Eastern Polynesians < Samoans and Tongans
Javanese < Malays and Indonesians
Sundanese < Malays and Indonesians
Society Islands and Marquesas < Eastern Polynesians
Tagalog and Luzon Filipinos < Austronesian peoples
Visayans < Austronesian peoples
Balinese < Javanese ; Malays and Indonesians
Hawaiians < Society Islands and Marquesas
Minangkabau < Malays and Indonesians
Bugis and Makassar seafarers < Malays and Indonesians
Rapa Nui < Eastern Polynesians
Māori < Eastern Polynesians
Moros of Mindanao and Sulu < Austronesian peoples
Merina < Madagascar Malagasy
Fijians < Lapita peoples ; Melanesians
Proto-Dravidian speakers < Indus Valley peoples ; ~Ancestral South Indian foragers
Dravidian peoples < Proto-Dravidian speakers
Munda peoples < ~Austroasiatic-speaking migrants from Southeast Asia
Iron Age megalithic South India < Proto-Dravidian speakers
Brahui < Proto-Dravidian speakers ; Indus Valley peoples
Gond and other Central Indian tribal peoples < Dravidian peoples
Sangam Tamils < Iron Age megalithic South India
Pallava-Chola Tamils < Sangam Tamils
Early Kannadigas (Kadamba and Chalukya) < Iron Age megalithic South India ; Dravidian peoples
Telugus < Dravidian peoples
Malayalis < Sangam Tamils ; Dravidian peoples
Kannadigas < Early Kannadigas (Kadamba and Chalukya)
Sri Lankan Tamils < Pallava-Chola Tamils
Tamils < Pallava-Chola Tamils
Yamnaya steppe peoples < ~Eastern European hunter-gatherers ; ~Caucasus hunter-gatherers
Corded Ware and Bell Beaker peoples < Yamnaya steppe peoples ; Megalith builders ; Cucuteni and Danubian farmers
Hittites and Luwians < ~Anatolian Neolithic farmers ; ~Caucasus hunter-gatherers
Tocharians < Yamnaya steppe peoples ; ~Bronze Age peoples of the Tarim Basin
Mycenaean Greeks < Minoans ; Yamnaya steppe peoples
Indo-Aryan peoples < Corded Ware and Bell Beaker peoples ; Indus Valley peoples
Vedic peoples < Indo-Aryan peoples ; Indus Valley peoples
Thracians < Yamnaya steppe peoples ; Cucuteni and Danubian farmers
Sicans, Sicels and Elymians < ~Neolithic Sicilian farmers ; ~Late Bronze Age Italian peoples
Illyrians < Yamnaya steppe peoples ; Cucuteni and Danubian farmers
Phrygians and Lydians < Hittites and Luwians ; Thracians
Ancient Greeks < Mycenaean Greeks
Medes and early Persians < Elamites ; Scythians
Balts < Corded Ware and Bell Beaker peoples ; ~Baltic hunter-gatherers
Latins and Romans < Corded Ware and Bell Beaker peoples ; Etruscans
Bactrians < ~Bactria–Margiana farmers ; Scythians
Scythians < Yamnaya steppe peoples
Celts < Corded Ware and Bell Beaker peoples
Greeks of Magna Graecia and Anatolia < Ancient Greeks
Pontic Greeks < Ancient Greeks
Britons and Gaels < Celts ; Corded Ware and Bell Beaker peoples ; Megalith builders
Early Zagros highlanders (Kurdish ancestors) < ~Zagros Neolithic farmers ; Medes and early Persians
Armenians < Hurrians ; Phrygians and Lydians
Khwarazmians < Scythians ; Bactrians
Germanic peoples < Corded Ware and Bell Beaker peoples ; ~Nordic Bronze Age peoples
Pashtuns < Bactrians ; Scythians
Gangetic Buddhist-Hindu civilization < Vedic peoples
Sogdians and Tajiks < Bactrians ; Scythians
Sinhalese < Gangetic Buddhist-Hindu civilization ; ~Sri Lankan forest foragers
Dacians < Thracians
Frisians < Germanic peoples
Alexandrian Greeks and Hellenised Egyptians < Ancient Greeks ; Ancient Egyptians
Hellenistic and Parthian Iranians < Medes and early Persians ; Scythians ; Ancient Greeks
Sarmatians < Scythians
Greeks and Romans of Sicily < Greeks of Magna Graecia and Anatolia ; Latins and Romans ; Sicans, Sicels and Elymians
Sardinians < Nuragic Sardinians
Ossetians and Alans < Sarmatians ; Scythians
Greeks < Ancient Greeks
Romano-Britons < Britons and Gaels ; Latins and Romans
Gallo-Romans of the south < Celts ; Latins and Romans
Daco-Romans and Vlachs < Dacians ; Latins and Romans
Sasanian Persians (Zoroastrian Iran) < Hellenistic and Parthian Iranians ; Medes and early Persians
Alemanni and Swabians < Germanic peoples
Classical Hindu civilization < Gangetic Buddhist-Hindu civilization ; Vedic peoples
Germans < Germanic peoples ; Celts
Old Saxons < Germanic peoples
Byzantine Greeks of Anatolia < Ancient Greeks ; Phrygians and Lydians
Thuringians < Germanic peoples
Hispano-Romans and Visigoths < Iberians ; Latins and Romans ; Germanic peoples ; Celts
Celtic fringe < Britons and Gaels
English < Anglo-Saxons and Danelaw ; Romano-Britons ; Normans
Anglo-Saxons and Danelaw < Germanic peoples ; Romano-Britons ; Norse of the Viking Age
Irish < Britons and Gaels ; Celts ; Norse of the Viking Age
Scottish Highlanders and Gaels < Britons and Gaels ; Irish
Welsh < Romano-Britons ; Britons and Gaels
Bretons < Romano-Britons ; Celts
Cornish < Romano-Britons ; English
Spanish and Portuguese < Hispano-Romans and Visigoths ; Andalusis (Muslim Iberia) ; Iberians
French < Franks and Gallo-Romans ; Gallo-Romans of the south ; Celts
Italians < Latins and Romans ; Etruscans ; Germanic peoples
Franks and Gallo-Romans < Germanic peoples ; Gallo-Romans of the south ; Celts
Early Slavs < Corded Ware and Bell Beaker peoples ; Balts ; Sarmatians
Lurs and Bakhtiari < Medes and early Persians ; Elamites
Old Prussians < Balts
Bavarians and Austrians < Germanic peoples ; Celts
Lombards and Piedmontese < Germanic peoples ; Latins and Romans ; Celts
South Slavs < Early Slavs ; Illyrians ; Thracians
Romanians < Daco-Romans and Vlachs ; Early Slavs ; Dacians
Odia and Bengal delta cultures < Gangetic Buddhist-Hindu civilization ; Munda peoples
Galicians and Portuguese < Hispano-Romans and Visigoths ; Celts
Kashmiris < Classical Hindu civilization ; Indo-Aryan peoples
Northumbrians and Geordies < Anglo-Saxons and Danelaw ; Britons and Gaels ; Norse of the Viking Age
Sorbs < Early Slavs
Vlachs and Aromanians < Daco-Romans and Vlachs ; Thracians
Islamic Persianate civilization < Sasanian Persians (Zoroastrian Iran) ; Early Arab-Islamic civilization ; Sogdians and Tajiks ; Turkic peoples
Bulgarians < Early Slavs ; Thracians ; Turkic peoples
Medieval Kurds < Early Zagros highlanders (Kurdish ancestors) ; Medes and early Persians
Rajputs and medieval Hindu kingdoms < Classical Hindu civilization
Gujaratis < Classical Hindu civilization
Sindhis < Classical Hindu civilization
Venetians < Latins and Romans ; Lombards and Piedmontese
West Country folk < Romano-Britons ; Anglo-Saxons and Danelaw ; Britons and Gaels
Asturians < Hispano-Romans and Visigoths ; Iberians ; Celts
Norse of the Viking Age < Germanic peoples ; ~Bronze Age Scandinavians
Scandinavians < Norse of the Viking Age
Bengalis < Gangetic Buddhist-Hindu civilization ; Munda peoples
Swedes < Norse of the Viking Age
Norwegians < Norse of the Viking Age
Croats < Early Slavs ; Illyrians
Serbs < Early Slavs ; Illyrians ; Thracians
Danes < Norse of the Viking Age
Catalans and Valencians < Hispano-Romans and Visigoths ; Franks and Gallo-Romans
Moravians < Early Slavs ; Celts
Czechs < Early Slavs ; Moravians ; Celts
Icelanders < Norse of the Viking Age ; Irish ; Scottish Highlanders and Gaels
Yorkshire folk < Anglo-Saxons and Danelaw ; Norse of the Viking Age ; Britons and Gaels
East Slavs < Early Slavs ; Balts ; Uralic peoples
West Slavs < Early Slavs
Medieval Occitans (the troubadour world) < Gallo-Romans of the south
Castilians < Hispano-Romans and Visigoths ; Asturians ; Basques
Burgundians < Franks and Gallo-Romans ; Germanic peoples
Franconians < Franks and Gallo-Romans ; Thuringians
Gascons < Gallo-Romans of the south ; Basques
Hessians < Germanic peoples ; Franks and Gallo-Romans
Alsatians and Lorrainers < Alemanni and Swabians ; Franks and Gallo-Romans
Rhinelanders < Franks and Gallo-Romans ; Celts
Picards < Franks and Gallo-Romans
Auvergnats < Gallo-Romans of the south
Provençals < Gallo-Romans of the south
Parsis < Sasanian Persians (Zoroastrian Iran) ; Gujaratis
Faroese < Norse of the Viking Age ; Irish ; Scottish Highlanders and Gaels
Normans < Norse of the Viking Age ; Franks and Gallo-Romans
Poles < West Slavs
Luxembourgers < Franks and Gallo-Romans ; Germans
Ukrainians < East Slavs
Dutch and Flemings < Franks and Gallo-Romans ; Frisians ; Old Saxons
Albanians < Illyrians ; Thracians
Baloch < Medes and early Persians ; Indo-Aryan peoples
Belarusians < East Slavs ; Balts
Armenians of Anatolia < Armenians
Neapolitans and southern Italians < Italians ; Greeks of Magna Graecia and Anatolia
Walloons < Franks and Gallo-Romans ; Celts
Emilians and Romagnols < Etruscans ; Celts ; Latins and Romans
Rusyns < East Slavs ; West Slavs
Tuscans < Etruscans ; Latins and Romans
Ghegs < Albanians
Tosks < Albanians
Friulians < Celts ; Latins and Romans ; Venetians
Cretans < Minoans ; Ancient Greeks
Ligurians and Genoese < Latins and Romans ; Celts
Aragonese < Hispano-Romans and Visigoths ; Basques
Anglo-Norman England < Normans ; English
Anatolian Greeks and Armenians under Turkish rule < Byzantine Greeks of Anatolia ; Armenians of Anatolia ; Anatolian Turks
Upper Saxons < Thuringians ; Sorbs
Norman-Arab-Byzantine Sicilians < Siculo-Arabs ; Greeks and Romans of Sicily ; Normans
Holsteiners and Mecklenburgers < Old Saxons ; Sorbs
Pomeranians < West Slavs ; Germans
Lowland Scots < Britons and Gaels ; Anglo-Saxons and Danelaw
Yazidis < Medieval Kurds
Kashubians < West Slavs
Palatines < Germans
Corsicans < Latins and Romans ; Ligurians and Genoese
Tyroleans < Bavarians and Austrians ; Celts
Transylvanian Saxons < Germans
Brandenburgers and Berliners < Sorbs ; Germans
Lower Saxons < Old Saxons
Westphalians < Old Saxons
Hindustani-speaking Indo-Muslim civilization < Classical Hindu civilization ; Islamic Persianate civilization ; Turkic peoples
Assamese < Gangetic Buddhist-Hindu civilization ; Tai peoples ; Naga, Mizo and hill peoples of the Northeast
Pomors < East Slavs ; Finns
Baltic Germans < Germans ; Balts
Hazaras < Mongols ; Sogdians and Tajiks ; Turkic peoples
Sudeten Germans < Germans ; Czechs
Silesians (German Silesia) < Germans ; West Slavs
East Prussians < Old Prussians ; Germans
Swiss < Alemanni and Swabians ; Celts
Marathas < Classical Hindu civilization ; Gond and other Central Indian tribal peoples
Occitans under the French crown < Medieval Occitans (the troubadour world)
Bosniaks < South Slavs
Zaza and Alevi Kurds of Dersim < Medieval Kurds
Sicilians < Greeks and Romans of Sicily ; Siculo-Arabs ; Norman-Arab-Byzantine Sicilians
Gorals < West Slavs ; Vlachs and Aromanians
Arvanites < Albanians
Arbëreshë of southern Italy and Sicily < Albanians
Andalusians < Andalusis (Muslim Iberia) ; Spanish and Portuguese
Canarians < Guanches ; Spanish and Portuguese
Russians and East Slavs < East Slavs ; Finns ; Turkic peoples
Brazilians < Spanish and Portuguese ; Tupi–Guarani peoples ; Bantu peoples ; Yoruba
Kurds under Ottoman and Safavid rule < Medieval Kurds
Cossacks < East Slavs ; Turkic peoples
Punjabis < Rajputs and medieval Hindu kingdoms ; Hindustani-speaking Indo-Muslim civilization
Kurds of Iran (Rojhelat) < Medieval Kurds
Kurmanji Kurds of Diyarbakır and Turkish Kurdistan < Medieval Kurds
Cubans < Spanish and Portuguese ; Afro-Caribbean peoples ; Taíno and Caribbean peoples
Masurians < Old Prussians ; Poles ; Germans
Hutsuls < Rusyns ; Vlachs and Aromanians
Persians and Iranians < Sasanian Persians (Zoroastrian Iran) ; Islamic Persianate civilization
Spanish-speaking Americans < Spanish and Portuguese ; Nahua peoples ; Quechua and Aymara
New Spain: Mestizo and Indigenous Mexico < Spanish and Portuguese ; Nahua peoples ; Maya
Chileans < Spanish and Portuguese ; Mapuche
Hispano New Mexicans < Spanish and Portuguese ; Pueblo peoples
Sibiryaks (Russian Siberians) < Russians and East Slavs ; Yakuts ; Evenks
Acadians < French ; Algonquian peoples
Anglo-Americans < English ; Germans ; Irish
French Canadians < French ; Algonquian peoples
Ulster Scots and Ulster Irish < Lowland Scots ; English ; Irish
New England Yankees < English
Afrikaners < Dutch and Flemings ; Germans ; French
Cape Coloureds < Khoisan ; Dutch and Flemings ; Malays and Indonesians ; Bantu peoples
Pennsylvania Germans < Palatines ; Germans
Louisiana Creoles and Cajuns < Acadians ; French ; Afro-Caribbean peoples
Gauchos and Pampas < Spanish-speaking Americans ; Guaraní
Danube Swabians < Germans ; Alemanni and Swabians
Kosovo Albanians < Albanians
Appalachian Scots-Irish < Ulster Scots and Ulster Irish ; English ; Germans
Métis < French Canadians ; Algonquian peoples
Sorani Kurds of Iraqi Kurdistan < Medieval Kurds
Volga Germans < Germans
Californios (Spanish and Mexican Alta California) < New Spain: Mestizo and Indigenous Mexico ; Tongva, Chumash and Luiseño peoples
Australians < English ; Irish ; Aboriginal Australians
Mexicans < New Spain: Mestizo and Indigenous Mexico ; Nahua peoples
Indian diaspora of the Indian Ocean < Gujaratis ; Tamils ; Hindi-Urdu belt of India and Pakistan
New Zealanders (Pākehā and Māori civilization) < English ; Māori ; Irish
Latter-day Saints of Utah < Anglo-Americans ; Scandinavians
Gold Rush and citrus-belt Southern California < Anglo-Americans ; Californios (Spanish and Mexican Alta California)
Chicano and Mexican-American Southern California < Mexicans ; Californios (Spanish and Mexican Alta California)
Californians < Anglo-Americans ; Mexicans ; Californios (Spanish and Mexican Alta California)
Midwestern German and Scandinavian Americans < Germans ; Scandinavians
Hindi-Urdu belt of India and Pakistan < Hindustani-speaking Indo-Muslim civilization
Italian-Americans < Italians ; Sicilians ; Neapolitans and southern Italians
Kurds < Medieval Kurds ; Kurds under Ottoman and Safavid rule
Occitan speakers and the Midi today < Occitans under the French crown
Kurds of Syria (Rojava) < Kurmanji Kurds of Diyarbakır and Turkish Kurdistan
Modern Southern California < Californians ; Chicano and Mexican-American Southern California
Silesians (Upper Silesia) < Silesians (German Silesia) ; Poles
Cuban Americans of Miami < Cubans
Megalith builders < ~Anatolian Neolithic farmers ; ~Western hunter-gatherers
Cucuteni and Danubian farmers < ~Anatolian Neolithic farmers ; ~Eastern European hunter-gatherers
Jōmon peoples < ~Upper Palaeolithic East Asians
Sumerians < ~Ubaid peoples of southern Mesopotamia
Indus Valley peoples < ~Iranian Plateau Neolithic farmers ; ~Ancestral South Indian foragers
Elamites < ~Iranian Plateau Neolithic farmers
Minoans < ~Anatolian Neolithic farmers
Hurrians < ~Caucasus and Zagros highland peoples ; ~Anatolian Neolithic farmers
Nuragic Sardinians < Megalith builders ; ~Neolithic Sardinians
Basques < Megalith builders ; Corded Ware and Bell Beaker peoples
Etruscans < ~Iron Age peoples of Tuscany ; Corded Ware and Bell Beaker peoples
Iberians < Megalith builders ; Corded Ware and Bell Beaker peoples
Georgians < ~Caucasus hunter-gatherers ; ~Kura–Araxes farmers
Ainu < Jōmon peoples ; Emishi
Dagestani peoples < ~Caucasus hunter-gatherers ; Hurrians
Circassians (Adyghe) < ~Caucasus hunter-gatherers ; ~Maykop and Kuban peoples
Chechens and Nakh peoples < Hurrians ; ~Caucasus hunter-gatherers
Emishi < Jōmon peoples
Laz and Black Sea peoples < Georgians
Romani people < Rajputs and medieval Hindu kingdoms ; Classical Hindu civilization
Purépecha < ~Western Mexican Formative peoples
Koreans < ~Neolithic peoples of the Amur and Liao basins ; Yellow River Neolithic cultures
Yayoi peoples < Koreans ; Jōmon peoples
Japanese < Jōmon peoples ; Yayoi peoples
Ryukyuans < Jōmon peoples ; Japanese
Koreans of Manchuria < Koreans
Koreatown, Los Angeles < Koreans
Liangzhu and Yangtze Neolithic < ~Early rice farmers of the Yangtze
Baiyue peoples < Liangzhu and Yangtze Neolithic
Vietnamese < Baiyue peoples ; Khmer ; Han Chinese
Hmong–Mien peoples < Liangzhu and Yangtze Neolithic
Khmer < ~Austroasiatic-speaking farmers of mainland Southeast Asia ; Mon
Zhuang < Baiyue peoples
Tai peoples < Zhuang ; Baiyue peoples
Mon < ~Austroasiatic-speaking farmers of mainland Southeast Asia ; Pyu
Angkorian Khmer < Khmer
Thai and Lao < Tai peoples ; Khmer ; Mon
Shan < Tai peoples
Vietnamese Americans of Little Saigon < Vietnamese
Maya < Olmecs ; ~Archaic Mesoamerican peoples
Olmecs < ~Archaic Mesoamerican peoples
Zapotecs and Mixtecs < Olmecs
Mixtec and Zapotec of Oaxaca < Zapotecs and Mixtecs
Teotihuacan < Olmecs ; Zapotecs and Mixtecs
Classic Maya < Maya
Nahua peoples < Teotihuacan ; ~Uto-Aztecan migrants from the north
Postclassic Maya < Classic Maya
Toltec < Teotihuacan ; Nahua peoples
Mexica (Aztecs) and the Triple Alliance < Toltec ; Nahua peoples
Maya today < Postclassic Maya
Californian peoples < ~First Americans
Tongva, Chumash and Luiseño peoples < Californian peoples
Pacific Northwest peoples < ~First Americans
Inuit < ~Arctic Small Tool tradition peoples
Eastern Woodlands peoples < ~First Americans
Dene (Athabaskan) peoples < ~First Americans ; ~Palaeo-Siberian migrants
Algonquian peoples < Eastern Woodlands peoples
Hopewell culture < Eastern Woodlands peoples
Ancestral Puebloans < ~Archaic peoples of the Southwest
Hohokam < ~Archaic peoples of the Sonoran Desert
Mississippian peoples < Hopewell culture ; Eastern Woodlands peoples
Plains peoples < Eastern Woodlands peoples ; ~First Americans
Iroquois < Eastern Woodlands peoples
Alaska Natives < Inuit ; Dene (Athabaskan) peoples
Cherokee and Muskogean peoples < Mississippian peoples ; Eastern Woodlands peoples
Pueblo peoples < Ancestral Puebloans
Navajo and Apache < Dene (Athabaskan) peoples ; Pueblo peoples
Lakota and Dakota < Plains peoples ; Eastern Woodlands peoples
Comanche < Plains peoples ; ~Shoshone of the Great Basin
Nok culture < ~West African farmers
Proto-Bantu peoples < Nok culture ; ~Niger-Congo ancestors in the Cameroon highlands
Bantu peoples < Proto-Bantu peoples
Yoruba < Nok culture ; ~West African farmers
Mandé peoples < ~West African farmers
Swahili < Bantu peoples ; Early Arab-Islamic civilization
Igbo < Nok culture
Great Zimbabwe and early Shona < Bantu peoples
Fula < Mandé peoples ; Berbers ; Saharan pastoralists
Akan < ~West African farmers
Mossi < ~Voltaic-speaking farmers ; Mandé peoples
Edo (Benin) < Nok culture ; Yoruba
Mandinka < Mandé peoples
Kongo < Bantu peoples
Baganda and Great Lakes kingdoms < Bantu peoples ; Nilotic peoples
Wolof < Mandinka ; ~Senegambian peoples
Sotho and Tswana < Bantu peoples ; Khoisan
Luba and Lunda < Bantu peoples
Ovambo and Herero < Bantu peoples
Shona < Great Zimbabwe and early Shona
Afro-Caribbean peoples < Akan ; Yoruba ; Igbo ; Kongo
Kikuyu < Bantu peoples
Afro-Brazilians of Bahia < Yoruba ; Kongo ; Fon and Dahomey ; Brazilians
Zulu and Nguni < Bantu peoples ; Khoisan
Fon and Dahomey < Yoruba ; ~Gbe-speaking peoples
African Americans of the Deep South < Akan ; Yoruba ; Igbo ; Kongo ; Anglo-Americans
Gullah Geechee < African Americans of the Deep South ; Kongo
Great Migration communities < African Americans of the Deep South
Saharan pastoralists < ~Early Holocene Saharan peoples
Khoisan < ~Ancient southern African foragers
Forest peoples of the Congo basin < ~Ancient central African foragers
Nubians < Saharan pastoralists ; ~Nile Valley foragers
Nilotic peoples < Saharan pastoralists
Kushites (Napata and Meroë) < Nubians
Christian Nubians (Makuria and Alodia) < Kushites (Napata and Meroë)
Songhai < Saharan pastoralists ; Mandé peoples
Kanuri < Saharan pastoralists
Nubians of the Nile < Christian Nubians (Makuria and Alodia)
Maasai < Nilotic peoples
Aboriginal Australians < ~First settlers of Sahul
Papuan peoples < ~First settlers of Sahul
Noongar < Aboriginal Australians
Kulin nation < Aboriginal Australians
Highlands peoples of New Guinea < Papuan peoples
Yolngu (Arnhem Land) < Aboriginal Australians
Melanesians < Papuan peoples ; Lapita peoples
Yellow River Neolithic cultures < ~Early millet farmers of northern China
Huaxia < Yellow River Neolithic cultures
Chu culture < Huaxia ; Baiyue peoples
Sichuanese (Ba and Shu) < Huaxia ; ~Early peoples of the Sichuan basin
Tibetans < Yellow River Neolithic cultures ; ~Palaeolithic foragers of the Tibetan Plateau
Yi peoples < Tibetans
Naga, Mizo and hill peoples of the Northeast < ~Tibeto-Burman migrants from the east
Han Chinese < Huaxia ; Chu culture ; Baiyue peoples
Pyu < ~Tibeto-Burman migrants from the east ; ~Austroasiatic-speaking farmers of mainland Southeast Asia
Newars and Nepali hill peoples < Tibetans ; Gangetic Buddhist-Hindu civilization
Hui Muslims < Han Chinese ; Sogdians and Tajiks ; Arabs and the Arabic-speaking world
Hokkien and Min Chinese < Han Chinese ; Baiyue peoples
Wu Chinese (Jiangnan) < Han Chinese ; Baiyue peoples
Karen peoples < ~Tibeto-Burman migrants from the east
Burmans < Pyu
Cantonese (Lingnan) < Han Chinese ; Baiyue peoples
Hakka < Han Chinese
Overseas Chinese of Nanyang < Hokkien and Min Chinese ; Cantonese (Lingnan) ; Hakka
Taiwanese Hokkien and Hakka < Hokkien and Min Chinese ; Hakka ; Taiwanese indigenous peoples
Chinese Americans of the Bay Area < Cantonese (Lingnan)
Tungusic peoples < ~Neolithic peoples of the Amur basin
Evenks < Tungusic peoples
Xiongnu < ~Bronze Age pastoralists of Mongolia ; Scythians
Xianbei and early Mongols < Xiongnu
Turkic peoples < Xiongnu ; Xianbei and early Mongols
Uyghurs < Turkic peoples ; Tocharians
Mongols < Xianbei and early Mongols
Jurchen and Manchus < Tungusic peoples
Azerbaijanis < Turkic peoples ; Medes and early Persians
Turkmen < Turkic peoples
Kyrgyz < Turkic peoples
Volga Tatars < Turkic peoples ; Uralic peoples
Anatolian Turks < Turkic peoples ; Byzantine Greeks of Anatolia ; Hittites and Luwians
Yakuts < Turkic peoples ; Evenks
Buryats < Mongols
Tuvans < Turkic peoples
Crimean Tatars < Turkic peoples ; Scythians
Kalmyks and Oirats < Mongols
Kazakhs < Turkic peoples ; Mongols
Uzbeks < Turkic peoples ; Sogdians and Tajiks
Uralic peoples < ~Siberian hunter-gatherers
Chukchi and Kamchatkans < ~Beringian peoples
Samoyedic and Ob-Ugric peoples < Uralic peoples
Sámi < Uralic peoples
Finns < Uralic peoples
Hungarians < Uralic peoples ; Turkic peoples
Nenets < Samoyedic and Ob-Ugric peoples
`;

const from = new Map<string, string[]>();
for (const line of TABLE.split('\n')) {
  const cut = line.indexOf(' < ');
  if (cut > 0) from.set(line.slice(0, cut).trim(), line.slice(cut + 3).split(' ; ').map((s) => s.trim()).filter(Boolean));
}
const led = new Map<string, string[]>();
for (const [child, parents] of from) for (const p of parents) if (!p.startsWith('~')) (led.get(p) ?? led.set(p, []).get(p)!).push(child);

/** The peoples (and off-map ancestral populations) a people stems from, or undefined where none is recorded. */
export function descentOf(name: string): Descent | undefined {
  const all = from.get(name);
  return all ? { from: all.filter((p) => !p.startsWith('~')), offmap: all.filter((p) => p.startsWith('~')).map((p) => p.slice(1)) } : undefined;
}
/** The peoples that stem (in part) from this one, in the order they appear. */
export function ledTo(name: string): string[] { return led.get(name) ?? []; }
/** Every line, for the checks. */
export function allDescent(): Map<string, string[]> { return from; }
