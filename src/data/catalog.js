// CATALOG — crew, charms, power-ups and holo cards.
// Crew looks are read by render/characters.js; change a colour here and the 3D runner changes too.
export const CREW = [
  { id: 'haru', name: 'Haru', jp: 'ハル', price: 0, line: 'Carries the lantern. Never checks the map.',
    look: { skin: '#EFC7A8', hair: 'tufts', hairC: '#4A322C', hat: 'bucket', hatC: '#2B2829', hatBand: '#E8899A', top: 'hoodie', topC: '#F6EDE2', topTrim: '#E8899A', badge: true, legs: '#2B2829', cargo: true, shoe: '#E8899A', sole: '#FBF7F3', eye: '#5B3A2C' } },
  { id: 'kiko', name: 'Kiko', jp: 'キコ', price: 0, line: 'Knows every short cut. Keeps the cards safe.',
    look: { skin: '#F4D6C2', hair: 'pony', hairC: '#A84F62', hat: null, hatBand: '#FBF7F3', top: 'bomber', topC: '#2B2829', topTrim: '#E8899A', legs: '#F2E8DC', satchel: '#A8703F', shoe: '#FBF7F3', sole: '#C9677A', eye: '#7A3E50' } },
  { id: 'tomo', name: 'Tomo', jp: 'トモ', price: 6000, line: 'Bakes melon pan at four. Runs at five.',
    look: { skin: '#B97A52', hair: 'puff', hairC: '#1F1A1A', hat: 'headband', hatC: '#FBF7F3', hatBand: '#B83A32', top: 'hoodie', topC: '#6F7F5C', topTrim: '#F7CDD3', badge: true, legs: '#3D3D3D', shoe: '#C6A15B', sole: '#FBF7F3', eye: '#3A241A' } },
  { id: 'yuzu', name: 'Yuzu', jp: 'ユズ', price: 9000, line: 'Fixes scooters. Races them, too.',
    look: { skin: '#F2D3BC', hair: 'bob', hairC: '#E2C48C', hat: 'cap', hatC: '#C9677A', hatBand: '#FBF7F3', top: 'bomber', topC: '#F7CDD3', topTrim: '#2B2829', legs: '#2B2829', cargo: true, satchel: '#3D3D3D', shoe: '#2B2829', sole: '#E8899A', eye: '#4F5E3E' } },
];
export const POWERS = [
  { id: 'koi',    name: 'Koi Glider',  jp: '鯉のぼり', text: 'Ride the wind above the rooftops.' },
  { id: 'geta',   name: 'Spring Geta', jp: 'ばね下駄', text: 'Jump high enough to reach the roofs.' },
  { id: 'paw',    name: 'Lucky Paw',   jp: '招き猫',   text: 'Beckons every coin nearby.' },
  { id: 'foil',   name: 'Foil Rush',   jp: '箔押し',   text: 'The street turns to foil. Score doubles.' },
  { id: 'daruma', name: 'Daruma',      jp: '達磨',     text: 'Rolls beside you and takes one crash.' },
];
export const UPGRADE_COST = [300, 700, 1400, 2600, 4500];
export const DARUMA_REFILL = 300;
export const DARUMAS = [
  { id: 'classic', name: 'Classic Red', jp: '赤',   price: 0,    body: '#B83A32', trim: '#C6A15B' },
  { id: 'sakura',  name: 'Sakura',      jp: '桜',   price: 1200, body: '#E8899A', trim: '#FBF7F3' },
  { id: 'ink',     name: 'Ink',         jp: '墨',   price: 2400, body: '#2B2829', trim: '#E8899A' },
  { id: 'gold',    name: 'Gold Leaf',   jp: '金箔', price: 8000, body: '#C6A15B', trim: '#1A1A1A' },
];
// rarity: 1 paper · 2 foil · 3 full holo.  `art` names a drawing in ui/cardart.js
export const CARDS = [
  { id: 1,  name: 'Lantern Street',     jp: '提灯通り',     kind: 'Place',  r: 1, art: 'street',   text: 'The lamps are lit an hour before anyone needs them.' },
  { id: 2,  name: 'Moss Bridge',        jp: '苔の橋',       kind: 'Place',  r: 1, art: 'bridge',   text: 'Cross it slowly or not at all.' },
  { id: 3,  name: 'Midnight Hairpin',   jp: '夜の峠',       kind: 'Place',  r: 1, art: 'hairpin',  text: 'Eleven bends. The locals say twelve.' },
  { id: 4,  name: 'Thousand Steps',     jp: '千段',         kind: 'Place',  r: 1, art: 'steps',    text: 'Nobody has counted the same number twice.' },
  { id: 5,  name: 'Shrine Moon',        jp: '社の月',       kind: 'Place',  r: 3, art: 'moon',     text: 'It hangs lower here, to hear better.' },
  { id: 6,  name: 'Vending Corner',     jp: '自販機の角',   kind: 'Place',  r: 1, art: 'vending',  text: 'Two warm cans, one coin short.' },
  { id: 7,  name: 'Festival Lantern',   jp: '祭り提灯',     kind: 'Object', r: 2, art: 'lantern',  text: 'It has never gone out. Keep it that way.' },
  { id: 8,  name: 'Spring Geta',        jp: 'ばね下駄',     kind: 'Object', r: 1, art: 'geta',     text: 'Worn once, then chased over three roofs.' },
  { id: 9,  name: 'Koi Streamer',       jp: '鯉のぼり',     kind: 'Object', r: 2, art: 'koi',      text: 'Hold the string. It knows the way up.' },
  { id: 10, name: 'Sakura Mon',         jp: '桜の文銭',     kind: 'Object', r: 1, art: 'coin',     text: 'You can see the season through it.' },
  { id: 11, name: 'Spare Omamori',      jp: 'お守り',       kind: 'Object', r: 1, art: 'omamori',  text: 'For the friend who says they are fine.' },
  { id: 12, name: 'Tofu Truck',         jp: '豆腐の軽トラ', kind: 'Object', r: 1, art: 'truck',    text: 'Never late. Never washed.' },
  { id: 13, name: 'Orange-Crate Cat',   jp: '蜜柑箱の猫',   kind: 'Spirit', r: 2, art: 'cat',      text: 'Asleep since spring. Do not take it personally.' },
  { id: 14, name: 'The Sumi',           jp: '墨',           kind: 'Spirit', r: 3, art: 'sumi',     text: 'Every drawing begins with it. Every street ends.' },
  { id: 15, name: 'Ninth-Step Fox',     jp: '九段の狐',     kind: 'Spirit', r: 2, art: 'fox',      text: 'Lights the way for two. Never for one.' },
  { id: 16, name: 'Rolling Daruma',     jp: '七転び八起き', kind: 'Spirit', r: 2, art: 'daruma',   text: 'Seven falls. Eight rises.' },
  { id: 17, name: 'Elder of the Pond',  jp: '池の主',       kind: 'Spirit', r: 2, art: 'pond',     text: 'Older than the garden built around it.' },
  { id: 18, name: 'Petal Wind',         jp: '花風',         kind: 'Spirit', r: 3, art: 'wind',     text: 'What your friend sounds like, running just ahead.' },
];
