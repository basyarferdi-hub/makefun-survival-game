// Castaway — Stranded Isle Survival: all tuning in one place.
// Every number the rest of the game reads lives here, so a balance pass
// touches one file and nothing else.
export const CFG = {
  viewW: 1280,
  viewH: 720,
  worldW: 2600,
  worldH: 1700,
  // A full day lasts 75 seconds of play: 45 s of warm daylight, 30 s of
  // cold night. The rhythm is the game: gather by day, survive by night.
  dayLength: 75,
  dayFraction: 0.6,
  playerSpeed: 260,
  playerRadius: 20,
  gatherRange: 78,
  gatherTime: 0.55,
  // Meters drain per second. Hunger is the slow clock, warmth the night
  // clock, energy the work clock.
  drain: { hunger: 0.55, warmthDay: 0.25, warmthNight: 1.6, energy: 0.35, energyWork: 0.9 },
  regen: { health: 1.2 },
  // Eating a coconut restores hunger; a campfire restores warmth; sleeping
  // in a shelter restores energy. Each cure costs a different resource.
  eatCoconut: 26,
  fireWarmth: 3.2,
  shelterSleep: 6,
  beastDamage: 14,
  beastSpeed: 118,
  axeDamage: 34,
  axeRange: 96,
  axeCooldown: 0.45,
  // Sunset palette: warm orange sky, purple dusk, teal sea, sand island.
  palette: {
    skyDayTop: '#ffb347', skyDayBot: '#ff8a5c',
    skyNightTop: '#1b1e4b', skyNightBot: '#4a2a6e',
    seaDay: '#2e8fa8', seaNight: '#12233d',
    sandDay: '#e8c37a', sandNight: '#6b5a52',
    grassDay: '#7fae56', grassNight: '#3c4a3a',
    palmTrunk: '#7a5230', palmLeaf: '#3f7d44', palmLeafNight: '#274a2e',
    wood: '#8a5a2b', stone: '#8d8d94', coconut: '#6b4a2f',
  },
};

// Crafting recipes. Each recipe spends resources to buy safety: the axe
// speeds gathering, the campfire holds the night off, the shelter heals.
export const RECIPES = [
  { id: 'axe', name: 'Kapak', icon: '🪓', wood: 3, stone: 2, coconut: 0,
    desc: 'Tebang 2x lebih cepat. Usir binatang dengan Spasi/klik.' },
  { id: 'fire', name: 'Api Unggun', icon: '🔥', wood: 4, stone: 3, coconut: 0,
    desc: 'Hangat di malam hari. Binatang takut mendekat.' },
  { id: 'shelter', name: 'Shelter', icon: '⛺', wood: 6, stone: 0, coconut: 4,
    desc: 'Tidur di sini: energi pulih cepat. Perlu api di dekatnya.' },
  { id: 'torch', name: 'Obor', icon: '🕯️', wood: 1, stone: 0, coconut: 1,
    desc: 'Cahaya kecil + hangat sedikit. Bisa dibawa ke mana-mana.' },
];

// Missions: the campaign spine. Each has live progress and pays stars.
export const MISSIONS = [
  { id: 'gather10', name: 'Kumpulkan 10 kayu', target: 10, stars: 1,
    hint: 'Tebang pohon palem dengan E' },
  { id: 'fire1', name: 'Nyalakan api unggun', target: 1, stars: 2,
    hint: 'Craft api unggun sebelum malam pertama' },
  { id: 'shelter1', name: 'Bangun shelter sebelum malam pertama', target: 1, stars: 2,
    hint: 'Shelter butuh 6 kayu + 4 kelapa' },
  { id: 'survive3', name: 'Bertahan sampai Hari 3', target: 3, stars: 3,
    hint: 'Jaga lapar, hangat, dan energi di atas nol' },
  { id: 'repel3', name: 'Usir 3 binatang buas', target: 3, stars: 2,
    hint: 'Pakai kapak atau api unggun' },
  { id: 'feast', name: 'Makan 5 kelapa', target: 5, stars: 1,
    hint: 'Kelapa memulihkan lapar' },
  { id: 'chop20', name: 'Kumpulkan 20 resource', target: 20, stars: 1,
    hint: 'Kayu, kelapa, dan batu dihitung semua' },
];

export const DAY_NAMES = ['Hari 1', 'Hari 2', 'Hari 3', 'Hari 4', 'Hari 5'];
