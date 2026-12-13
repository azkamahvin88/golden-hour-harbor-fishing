// Golden Hour Harbor — catalogue data.
// 48 species in 6 zones, 12 baits, 8 rods, 20 quests, 12 achievements.
// Species row: [name, rarity, kgMin, kgMax, coinsPerKg, fight, bestPhase, body, belly, pattern]
// pattern: 0 plain, 1 stripes, 2 spots, 3 band, 4 glow dots
'use strict';

const RARITIES = [
  { name: 'COMMON',    color: '#7d8a8f', weight: 100 },
  { name: 'UNCOMMON',  color: '#2e9e5b', weight: 52 },
  { name: 'RARE',      color: '#2470c9', weight: 24 },
  { name: 'EPIC',      color: '#8b3fc9', weight: 10 },
  { name: 'LEGENDARY', color: '#e08a00', weight: 3.6 },
  { name: 'MYTHIC',    color: '#d63a6a', weight: 1.1 },
];

const ZONES = [
  { name: 'Mangrove Shallows', short: 'Mangrove', depth: '0–3 m', note: 'Roots, shade and ambush fish at first light.' },
  { name: 'River Mouth',       short: 'River',    depth: '2–6 m', note: 'Fresh meets salt; silver runs on the tide.' },
  { name: 'Reef Edge',         short: 'Reef',     depth: '4–12 m', note: 'Colour and teeth where the coral drops away.' },
  { name: 'Deep Channel',      short: 'Channel',  depth: '12–30 m', note: 'Big pelagic hunters ride the dark current.' },
  { name: 'Dusk Lagoon',       short: 'Lagoon',   depth: '1–5 m', note: 'Still water that wakes as the light dies.' },
  { name: 'Golden Shoal',      short: 'Shoal',    depth: '3–9 m', note: 'A sunlit bank where everything shines.' },
];

const SPECIES = [
  // Zone 0 — Mangrove Shallows
  ['Mudskipper',      0, 0.05, 0.3,  18, 0.4, 'dawn',  '#8a7a52', '#d8c9a0', 2],
  ['Glass Perchlet',  0, 0.05, 0.4,  22, 0.4, 'noon',  '#bcd8d2', '#f2fbf6', 0],
  ['Halfbeak',        0, 0.1,  0.6,  26, 0.6, 'dawn',  '#5f8f7a', '#e6f2df', 3],
  ['Spotted Scat',    1, 0.2,  1.1,  40, 0.8, 'noon',  '#c9b458', '#f4e9bd', 2],
  ['Archerfish',      1, 0.2,  0.9,  55, 0.9, 'dawn',  '#a8a29a', '#f0ece2', 3],
  ['Milkfish',        1, 0.5,  3.2,  48, 1.2, 'noon',  '#9fb8bd', '#eef6f4', 0],
  ['Mangrove Snapper',2, 0.6,  4.5,  85, 1.6, 'dusk',  '#b0563a', '#f0c9a8', 1],
  ['Golden Arowana',  4, 1.2,  6.5, 190, 2.6, 'dawn',  '#f2a81c', '#ffe9a8', 1],
  // Zone 1 — River Mouth
  ['Ponyfish',        0, 0.05, 0.35, 20, 0.4, 'noon',  '#c4cdd1', '#f6f9f7', 0],
  ['Mullet',          0, 0.3,  2.0,  30, 0.8, 'dawn',  '#7e97a0', '#e2edec', 1],
  ['Ladyfish',        1, 0.4,  2.6,  52, 1.3, 'dawn',  '#a9c6c9', '#f4fbf9', 0],
  ['Silver Croaker',  1, 0.5,  3.0,  58, 1.2, 'dusk',  '#b9b3a4', '#f2eee0', 2],
  ['Eeltail Catfish', 1, 0.6,  4.0,  50, 1.4, 'night', '#5d5a52', '#cfc9b8', 0],
  ['Threadfin Salmon',2, 1.0,  7.0,  95, 1.9, 'dawn',  '#c9a24d', '#f6e3ae', 1],
  ['Tarpon',          3, 2.0, 14.0, 120, 2.7, 'dusk',  '#8fb4bd', '#eef7f2', 1],
  ['Barramundi',      3, 1.5, 12.0, 135, 2.5, 'dusk',  '#7d9b8a', '#e8f0d8', 2],
  // Zone 2 — Reef Edge
  ['Fusilier',        0, 0.1,  0.7,  34, 0.6, 'noon',  '#4d7fc9', '#cfe4ff', 3],
  ['Surgeonfish',     1, 0.2,  1.2,  62, 0.9, 'noon',  '#2b4fa8', '#ffd94d', 0],
  ['Parrotfish',      1, 0.4,  2.8,  70, 1.1, 'noon',  '#1fa88a', '#b8f2dd', 2],
  ['Moon Wrasse',     2, 0.3,  1.8,  96, 1.2, 'dawn',  '#37b8a8', '#ffe08a', 1],
  ['Emperor Snapper', 2, 0.8,  5.5, 105, 1.8, 'dusk',  '#c95f7a', '#ffd9c9', 3],
  ['Moray Eel',       2, 1.0,  6.0,  90, 2.0, 'night', '#4d7a3a', '#cfe0a8', 2],
  ['Coral Trout',     3, 1.2,  8.0, 150, 2.2, 'noon',  '#d94f3a', '#ffc9a8', 4],
  ['Reef Grouper',    3, 2.0, 16.0, 140, 2.6, 'dusk',  '#6b5a8a', '#d8cdea', 2],
  // Zone 3 — Deep Channel
  ['Queenfish',       1, 0.8,  5.0,  78, 1.7, 'dawn',  '#9db8c4', '#eef6f2', 2],
  ['Spanish Mackerel',2, 1.0,  8.0, 115, 2.2, 'noon',  '#5d7f96', '#e6f0f2', 1],
  ['Barracuda',       2, 1.0,  9.0, 108, 2.3, 'dusk',  '#6e8a8f', '#e0ecea', 3],
  ['Mahi-Mahi',       3, 2.0, 12.0, 145, 2.6, 'noon',  '#2fa86b', '#ffe94d', 2],
  ['Cobia',           3, 2.5, 18.0, 138, 2.8, 'dawn',  '#5a4a3a', '#d8c9b0', 3],
  ['Giant Trevally',  4, 3.0, 25.0, 175, 3.4, 'dusk',  '#7a8f96', '#e8f2ee', 0],
  ['Dogtooth Tuna',   4, 4.0, 30.0, 185, 3.6, 'night', '#3a5a7a', '#cfe0ee', 1],
  ['Sailfish',        5, 6.0, 45.0, 260, 4.2, 'noon',  '#2b3a9e', '#a8c8ff', 1],
  // Zone 4 — Dusk Lagoon
  ['Needlefish',      0, 0.1,  0.8,  36, 0.7, 'dusk',  '#7aa8a0', '#e8f4ec', 3],
  ['Moonfish',        1, 0.2,  1.4,  66, 0.9, 'night', '#d8dde2', '#ffffff', 0],
  ['Lookdown',        1, 0.3,  1.6,  72, 1.0, 'dusk',  '#c9d4d8', '#ffffff', 3],
  ['Pompano',         2, 0.5,  3.0, 102, 1.5, 'dawn',  '#c9b86b', '#f6ecc9', 0],
  ['Bonefish',        2, 0.6,  4.0, 118, 1.9, 'dawn',  '#aabfc4', '#f2f8f6', 1],
  ['Permit',          3, 1.0,  7.0, 142, 2.3, 'noon',  '#8a9aa8', '#eef2f4', 0],
  ['Snook',           3, 1.2,  9.0, 148, 2.4, 'night', '#7d8f6b', '#e6eeda', 3],
  ['Twilight Koi',    4, 1.0,  6.0, 210, 2.5, 'dusk',  '#e86a9e', '#ffe3ee', 2],
  // Zone 5 — Golden Shoal
  ['Golden Snapper',  1, 0.5,  3.5,  88, 1.4, 'noon',  '#e8b84d', '#fff0c9', 1],
  ['Yellowtail',      2, 1.0,  7.0, 122, 2.1, 'dawn',  '#8a9e5d', '#ffe94d', 3],
  ['Golden Trevally', 2, 1.0,  8.0, 130, 2.2, 'noon',  '#e8c832', '#fff6c9', 3],
  ['Amberjack',       3, 2.0, 15.0, 152, 2.9, 'dusk',  '#8a7a5d', '#f0e3c9', 3],
  ['Sunfish',         3, 3.0, 22.0, 128, 2.4, 'noon',  '#a89a8a', '#ece2d2', 2],
  ['Opah',            4, 3.0, 20.0, 205, 3.1, 'night', '#c94f5d', '#ffd9c9', 4],
  ['Solar Arowana',   5, 1.5,  8.0, 300, 3.8, 'dawn',  '#ff9e1c', '#fff3b0', 1],
  ['Golden Marlin',   5, 5.0, 40.0, 320, 4.4, 'dusk',  '#e8a81c', '#ffeeb0', 1],
].map((r, i) => ({
  id: i, zone: Math.floor(i / 8), name: r[0], rarity: r[1],
  kgMin: r[2], kgMax: r[3], perKg: r[4], fight: r[5], phase: r[6],
  body: r[7], belly: r[8], pattern: r[9],
}));

// Baits: price for a pack of 5; rarityBoost shifts odds toward rare fish;
// zone -1 = works everywhere, otherwise extra pull in that zone.
const BAITS = [
  { name: 'Bread Crumb',   price: 10,  rarityBoost: 0.00, zone: -1, bite: 1.00 },
  { name: 'Earthworm',     price: 18,  rarityBoost: 0.04, zone: 0,  bite: 1.05 },
  { name: 'Mangrove Berry',price: 26,  rarityBoost: 0.07, zone: 0,  bite: 1.08 },
  { name: 'Shrimp',        price: 34,  rarityBoost: 0.09, zone: 1,  bite: 1.10 },
  { name: 'Squid Strip',   price: 46,  rarityBoost: 0.12, zone: 2,  bite: 1.12 },
  { name: 'Crab Chunk',    price: 58,  rarityBoost: 0.15, zone: 4,  bite: 1.14 },
  { name: 'Sardine',       price: 72,  rarityBoost: 0.18, zone: 3,  bite: 1.16 },
  { name: 'Glow Grub',     price: 90,  rarityBoost: 0.22, zone: 4,  bite: 1.18 },
  { name: 'Golden Fly',    price: 120, rarityBoost: 0.27, zone: 5,  bite: 1.20 },
  { name: 'Pearl Lure',    price: 160, rarityBoost: 0.33, zone: -1, bite: 1.22 },
  { name: 'Storm Minnow',  price: 220, rarityBoost: 0.40, zone: 3,  bite: 1.25 },
  { name: 'Moon Moth',     price: 300, rarityBoost: 0.50, zone: -1, bite: 1.30 },
];

// Rods: power = cast reach, grip = tension forgiveness, reel = progress speed.
const RODS = [
  { name: 'Bamboo Pole',    price: 0,    power: 1.00, grip: 1.00, reel: 1.00 },
  { name: 'Mangrove Rod',   price: 150,  power: 1.08, grip: 1.10, reel: 1.08 },
  { name: 'Rivercaster',    price: 320,  power: 1.16, grip: 1.18, reel: 1.16 },
  { name: 'Reef Runner',    price: 560,  power: 1.24, grip: 1.28, reel: 1.25 },
  { name: 'Channel Pro',    price: 920,  power: 1.33, grip: 1.40, reel: 1.35 },
  { name: 'Duskwood Rod',   price: 1400, power: 1.42, grip: 1.52, reel: 1.46 },
  { name: 'Golden Reel X',  price: 2100, power: 1.52, grip: 1.66, reel: 1.58 },
  { name: 'Harbor Legend',  price: 3200, power: 1.65, grip: 1.85, reel: 1.75 },
];

// Quests: kind counts a stat; target reached -> reward coins, once.
const QUESTS = [
  ['First Light — catch 3 fish',        'catch',   3,    60],
  ['Basket Filler — catch 10 fish',     'catch',   10,   150],
  ['Harbor Regular — catch 25 fish',    'catch',   25,   350],
  ['Fifty on the Line — catch 50',      'catch',   50,   700],
  ['Century Angler — catch 100',        'catch',   100,  1500],
  ['Species Hunter — log 6 species',    'species', 6,    200],
  ['Logbook Keeper — log 14 species',   'species', 14,   500],
  ['Half the Harbor — log 24 species',  'species', 24,   1000],
  ['Nearly All — log 38 species',       'species', 38,   2000],
  ['Full Atlas — log all 48 species',   'species', 48,   4000],
  ['Rare Touch — catch 3 Rare+',        'rare',    3,    300],
  ['Epic Day — catch 3 Epic+',          'epic',    3,    800],
  ['Legend Teller — catch a Legendary', 'legend',  1,    1200],
  ['Myth Maker — catch a Mythic',       'mythic',  1,    3000],
  ['Heavy Hands — land a 5 kg fish',    'bigkg',   5,    250],
  ['Monster Pull — land a 15 kg fish',  'bigkg',   15,   900],
  ['Dawn Patrol — catch 5 at dawn',     'dawn',    5,    300],
  ['Dusk Watch — catch 5 at dusk',      'dusk',    5,    300],
  ['Night Lines — catch 5 at night',    'night',   5,    400],
  ['Golden Day — earn 1,000 in a day',  'dayworth',1000, 600],
].map((r, i) => ({ id: i, text: r[0], kind: r[1], target: r[2], reward: r[3] }));

const ACHIEVEMENTS = [
  ['First Cast', 'Cast for the first time'],
  ['First Catch', 'Land your first fish'],
  ['Perfect Hook', 'Hook within the golden instant'],
  ['Line Survivor', 'Win a fight after touching the red'],
  ['Zone Hopper', 'Fish in all 6 zones'],
  ['Bait Master', 'Own 6 kinds of bait'],
  ['Rod Collector', 'Own 4 rods'],
  ['Rich Harbor', 'Hold 2,500 coins at once'],
  ['Storm Fisher', 'Catch a fish in the rain'],
  ['Golden Touch', 'Catch a Golden Arowana'],
  ['Full Basket', 'Hold 8 fish in the basket'],
  ['Day Well Spent', 'Finish a day worth 1,500+'],
];

const WEATHERS = [
  { name: 'Clear', bite: 1.00 },
  { name: 'Breeze', bite: 1.12 },
  { name: 'Rain', bite: 1.25 },
  { name: 'Mist', bite: 0.90 },
];
