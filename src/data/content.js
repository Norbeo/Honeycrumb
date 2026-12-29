// Contenu et équilibrage de Honeycrumb. Tout ce qui est "chiffre" est ici.
// Les textes affichés sont dans src/i18n (clés : product.<id>, room.<id>, equip.<room>.<n>, staff.<id>).

export const CFG = {
  startCoins: 6,
  starBonus: 0.20,        // +20 % de revenus par étoile
  starDivisor: 3e8,       // étoiles totales = floor(cbrt(gains cumulés / starDivisor))
  achBonus: 0.01,         // +1 % par succès
  tipRatio: 0.35,         // pourboire = 35 % du paiement d'un client
  goldenEvery: [90, 180], // secondes entre deux clients dorés
  goldenSeconds: 60,      // récompense = 60 s de revenus
  offlineBaseCap: 7200,   // 2 h
  offlineEff: 0.5,        // 50 % des revenus en ligne
  rushMult: 2,
  rushAdSeconds: 300,     // +5 min par pub
  rushHoneySeconds: 900,  // +15 min pour du miel
  rushCapSeconds: 3600,
  rushHoneyCost: 25,
  warpHoneyCost: 40,
  warpSeconds: 7200,      // 2 h de revenus
  goldenWhiskMult: 2,
  starterMult: 1.25,
  vipDailyHoney: 5,
  styleBonus: 0.02,       // +2 % par tenue ou compagnon obtenu
  comboWindow: 3,         // secondes entre deux clients touchés pour garder l'enchaînement
  comboStep: 0.125, comboMax: 2, // pourboire +12,5 % par cran, au plus x2
  petCooldown: 180, petSeconds: 30, // câlin : 30 s de revenus toutes les 3 min
  specialMult: 2, specialMin: 3,    // recette du jour : x2, dès 3 recettes connues
  guestBonus: 0.01,       // carnet des clients : +1 % par client rencontré, +1 % de plus quand il devient habitué
  guestRegular: 10,       // pourboires reçus d'un même client pour en faire un habitué
};

// Paliers de niveau : x2 à chaque palier atteint.
export const MILESTONES = [25, 50, 100, 150, 200, 250, 300, 400, 500, 600, 800, 1000];

// 12 produits, 3 par salle. Le coût suit 5 * 12.5^i, le revenu = coût / retour sur investissement (s).
const PAYBACK = Array.from({ length: 12 }, (_, i) => 5 * Math.pow(4.5, i));
// Ratio de coût entre produits successifs, par groupe de 3 : 60x, 40x, 15x, 15x.
const COST_RATIO = [60, 40, 15, 15];
const PRODUCT_IDS = ['roll', 'croissant', 'swirl', 'cupcake', 'macaron', 'scone', 'tart', 'eclair', 'waffle', 'layer', 'wedding', 'dream'];
const PRODUCT_ICONS = ['🥖', '🥐', '🍥', '🧁', '🍪', '🫖', '🥧', '🍫', '🧇', '🍰', '🎂', '🍯'];

export const ROOM_DEFS = [
  { id: 'counter', seats: 0, wall: '#F9DDB8', wall2: '#F3C894', floor: '#C98F5B', accent: '#E58E5C', emoji: '🏠' },
  { id: 'tea', seats: 4, wall: '#F7D4D9', wall2: '#EFB8C2', floor: '#B98A66', accent: '#D96F8B', emoji: '🫖' },
  { id: 'terrace', seats: 6, wall: '#CDEBD9', wall2: '#A9D9BE', floor: '#D9B78A', accent: '#59B07B', emoji: '🌿' },
  { id: 'hall', seats: 8, wall: '#E3D3F2', wall2: '#CDB6E8', floor: '#A77C5A', accent: '#9A6BCB', emoji: '👑' },
];

let _c = 5;
export const PRODUCTS = PRODUCT_IDS.map((id, i) => {
  if (i > 0) _c *= COST_RATIO[Math.floor((i - 1) / 3)];
  const cost = _c;
  return {
    id, index: i, room: ROOM_DEFS[Math.floor(i / 3)].id, slot: i % 3,
    cost, income: cost / PAYBACK[i], growth: 1.12 + 0.012 * i, emoji: PRODUCT_ICONS[i],
  };
});

export const ROOMS = ROOM_DEFS.map((r, ri) => {
  const products = PRODUCTS.filter((p) => p.room === r.id);
  // Le premier produit d'une salle est offert au déblocage ; le prix de la salle = son coût.
  const refCost = products[2].cost;
  return {
    ...r, index: ri, products: products.map((p) => p.id),
    cost: ri === 0 ? 0 : products[0].cost,
    refCost,
  };
});

// 4 équipements par salle (achat unique) : multiplicateur de revenus de la salle.
const EQUIP_COST_K = [1e3, 3e4, 1e6, 3e7];
const EQUIP_MULT = [2, 2, 3, 5];
const EQUIP_EMOJI = [['🔥', '🍰', '✨', '💰'], ['🫖', '🧵', '☕', '🎹'], ['🌷', '⛱️', '🥞', '⛲'], ['💡', '🎭', '🎂', '👑']];
export const EQUIPMENT = [];
ROOMS.forEach((r) => {
  for (let n = 0; n < 4; n++) {
    EQUIPMENT.push({ id: `${r.id}.${n}`, room: r.id, n, cost: r.refCost * EQUIP_COST_K[n], mult: EQUIP_MULT[n], emoji: EQUIP_EMOJI[r.index][n] });
  }
});

// 3 employés par salle, niveau max 10, +25 % de revenus de la salle par niveau (multiplicatif entre employés).
export const STAFF_MAX = 10;
export const STAFF_BONUS = 0.25;
const STAFF_COST_K = [50, 1500, 5e4];
const STAFF_IDS = [
  ['pip', 'maple', 'tobi'], ['lila', 'gus', 'mina'], ['rosa', 'theo', 'juno'], ['auguste', 'celeste', 'bram'],
];
const STAFF_EMOJI = [['🧑‍🍳', '💁', '🛵'], ['☕', '👨‍🍳', '🙋'], ['🌷', '🥞', '🍦'], ['👨‍🍳', '🎨', '🤵']];
export const STAFF = [];
ROOMS.forEach((r, ri) => {
  for (let s = 0; s < 3; s++) {
    STAFF.push({ id: STAFF_IDS[ri][s], room: r.id, slot: s, baseCost: r.refCost * STAFF_COST_K[s], growth: 2.2, emoji: STAFF_EMOJI[ri][s] });
  }
});

// Héritage : paliers d'étoiles totales qui débloquent des avantages permanents.
export const HERITAGE = [
  { id: 'offline1', stars: 5 },    // +1 h de plafond hors ligne
  { id: 'head', stars: 20 },       // démarre chaque rénovation avec des pièces
  { id: 'tips', stars: 60 },       // pourboires x2
  { id: 'cheap', stars: 150 },     // coûts des recettes -10 %
  { id: 'offline2', stars: 400 },  // efficacité hors ligne +25 pts
];

export const SHOP_ITEMS = [
  { id: 'honey_s', kind: 'honey', honey: 60 },
  { id: 'honey_m', kind: 'honey', honey: 360 },
  { id: 'honey_l', kind: 'honey', honey: 1200 },
  { id: 'starter', kind: 'perm' },
  { id: 'golden_whisk', kind: 'perm' },
  { id: 'vip_weekly', kind: 'sub' },
  { id: 'vip_monthly', kind: 'sub' },
];

// Carnet des clients : les 7 derniers, en tenue de fête, ne viennent que dans la salle des fêtes.
export const GUESTS = Array.from({ length: 43 }, (_, i) => ({ id: `cust_${String(i + 1).padStart(2, '0')}`, room: i >= 36 ? 'hall' : null }));

// Personnalisation. need = gagné en jouant, honey = prix en miel. Rien ici ne s'achète avec de l'argent réel.
const need = (stat, n, key) => ({ stat, n, key });
export const SKINS = [
  { id: 'baker', free: true }, { id: 'strawberry', honey: 25 }, { id: 'sailor', honey: 40 }, { id: 'witch', honey: 60 },
  { id: 'bee', need: need('guests', 20, 'achd.guests') }, { id: 'winter', need: need('daysPlayed', 4, 'achd.days') },
  { id: 'princess', need: need('roomsMax', 4, 'achd.rooms') }, { id: 'star', need: need('stars', 10, 'achd.stars') },
];
export const PETS = [
  { id: 'cat', need: need('taps', 60, 'achd.taps') }, { id: 'bunny', honey: 30 }, { id: 'dog', honey: 45 }, { id: 'hedgehog', honey: 60 },
  { id: 'hamster', need: need('delivDone', 10, 'need.deliv') }, { id: 'duck', need: need('comboMax', 12, 'achd.combo') }, { id: 'panda', need: need('stars', 40, 'achd.stars') },
];
export const AMBIENCES = [
  { id: 'petals', free: true }, { id: 'snow', honey: 10 }, { id: 'leaves', honey: 10 }, { id: 'bubbles', honey: 15 }, { id: 'hearts', honey: 20 },
  { id: 'fireflies', need: need('goldenTaps', 10, 'achd.golden') },
];
// Livraisons : l'employé part, tu récupères la récompense à son retour (en secondes de revenus).
export const DELIVERIES = [
  { id: 'short', sec: 900, coinsSec: 360, honey: 0 }, { id: 'mid', sec: 3600, coinsSec: 1200, honey: 1 },
  { id: 'long', sec: 14400, coinsSec: 3600, honey: 2 }, { id: 'night', sec: 28800, coinsSec: 6300, honey: 3 },
];
export const COURIERS = ['tobi', 'mina', 'bram'];

// Objectifs guidés (suite linéaire, sert aussi de tutoriel).
export const GOALS = [
  { id: 'g01', type: 'taps', target: 5, reward: { coinsSec: 30, min: 20 } },
  { id: 'g02', type: 'level', product: 'roll', target: 10, reward: { coinsSec: 60, min: 30 } },
  { id: 'g03', type: 'level', product: 'croissant', target: 1, reward: { coinsSec: 60, min: 60 } },
  { id: 'g04', type: 'level', product: 'roll', target: 25, reward: { honey: 3 } },
  { id: 'g08', type: 'income', target: 100, reward: { honey: 3 } },
  { id: 'g07', type: 'level', product: 'swirl', target: 1, reward: { coinsSec: 180, min: 200 } },
  { id: 'g25', type: 'guests', target: 10, reward: { honey: 3 } },
  { id: 'g06', type: 'staff', target: 1, reward: { coinsSec: 120, min: 100 } },
  { id: 'g09', type: 'room', target: 2, reward: { honey: 10 } },
  { id: 'g26', type: 'style', target: 1, reward: { honey: 5 } },
  { id: 'g27', type: 'deliv', target: 1, reward: { honey: 3 } },
  { id: 'g05', type: 'equip', target: 1, reward: { coinsSec: 120, min: 100 } },
  { id: 'g10', type: 'golden', target: 1, reward: { honey: 3 } },
  { id: 'g11', type: 'served', target: 200, reward: { coinsSec: 300, min: 500 } },
  { id: 'g12', type: 'level', product: 'cupcake', target: 10, reward: { honey: 4 } },
  { id: 'g13', type: 'daily', target: 1, reward: { coinsSec: 300, min: 500 } },
  { id: 'g14', type: 'life', target: 1e7, reward: { honey: 5 } },
  { id: 'g15', type: 'stars', target: 1, reward: { honey: 20 } },
  { id: 'g16', type: 'staffLv', target: 15, reward: { coinsSec: 600, min: 1000 } },
  { id: 'g17', type: 'room', target: 3, reward: { honey: 15 } },
  { id: 'g18', type: 'equipAll', room: 'counter', target: 4, reward: { honey: 5 } },
  { id: 'g19', type: 'ach', target: 20, reward: { honey: 10 } },
  { id: 'g20', type: 'stars', target: 25, reward: { honey: 25 } },
  { id: 'g21', type: 'room', target: 4, reward: { honey: 20 } },
  { id: 'g22', type: 'stars', target: 100, reward: { honey: 25 } },
  { id: 'g23', type: 'life', target: 1e15, reward: { honey: 15 } },
  { id: 'g24', type: 'golden', target: 25, reward: { honey: 20 } },
];

// Après la chaîne guidée : objectifs sans fin, de plus en plus longs (4 types en rotation).
export function endlessGoal(i) {
  const k = Math.floor(i / 4); const reward = { honey: 4 };
  switch (i % 4) {
    case 0: return { id: `e${i}`, type: 'served', target: 25000 * (k + 1) ** 2, reward };
    case 1: return { id: `e${i}`, type: 'taps', target: 1500 * (k + 1) ** 1.5 - (1500 * (k + 1) ** 1.5) % 100, reward };
    case 2: return { id: `e${i}`, type: 'stars', target: 250 * 4 ** k, reward };
    default: return { id: `e${i}`, type: 'golden', target: 40 + 25 * k, reward };
  }
}

// Missions quotidiennes : 3 tirées chaque jour. progress = stats[stat] - base du jour.
export const DAILY_POOL = [
  { id: 'd_served', stat: 'served', target: 250 },
  { id: 'd_taps', stat: 'taps', target: 80 },
  { id: 'd_levels', stat: 'levelsBought', target: 40 },
  { id: 'd_golden', stat: 'goldenTaps', target: 2 },
  { id: 'd_staff', stat: 'staffUps', target: 3 },
  { id: 'd_earn', stat: 'earnedMin', target: 20 }, // 20 min de revenus gagnés
];
export const DAILY_REWARD = { honey: 2, coinsSec: 150, min: 500 };
export const DAILY_ALL_HONEY = 5;
export const LOGIN_REWARDS = [
  { coinsSec: 120 }, { coinsSec: 240 }, { honey: 3 }, { coinsSec: 480 }, { honey: 5 }, { coinsSec: 900 }, { honey: 15 },
];

// Succès : paliers générés.
export const ACH_GROUPS = [
  { id: 'coins', stat: 'lifeEarned', tiers: [1e3, 1e5, 1e7, 1e9, 1e12, 1e15, 1e18, 1e21], honey: 3 },
  { id: 'served', stat: 'served', tiers: [100, 1e3, 1e4, 1e5, 1e6], honey: 3 },
  { id: 'taps', stat: 'taps', tiers: [50, 500, 5000, 25000], honey: 3 },
  { id: 'levels', stat: 'levelsBought', tiers: [50, 250, 1000, 5000], honey: 3 },
  { id: 'rooms', stat: 'roomsMax', tiers: [2, 3, 4], honey: 6 },
  { id: 'stars', stat: 'stars', tiers: [1, 10, 50, 250, 1000], honey: 5 },
  { id: 'reno', stat: 'prestiges', tiers: [1, 5, 20], honey: 8 },
  { id: 'golden', stat: 'goldenTaps', tiers: [1, 10, 50, 200], honey: 4 },
  { id: 'staff', stat: 'staffUps', tiers: [5, 30, 100], honey: 4 },
  { id: 'equip', stat: 'equipBought', tiers: [4, 10, 16], honey: 4 },
  { id: 'combo', stat: 'comboMax', tiers: [5, 12, 25], honey: 3 },
  { id: 'deliv', stat: 'delivDone', tiers: [5, 30, 150], honey: 4 },
  { id: 'guests', stat: 'guests', tiers: [10, 25, 43], honey: 4 },
  { id: 'days', stat: 'daysPlayed', tiers: [3, 7, 30], honey: 5 },
];
export const ACHIEVEMENTS = [];
ACH_GROUPS.forEach((g) => g.tiers.forEach((target, i) => ACHIEVEMENTS.push({ id: `${g.id}${i + 1}`, group: g.id, stat: g.stat, target, tier: i + 1, honey: g.honey + i })));

export const byId = (arr) => Object.fromEntries(arr.map((x) => [x.id, x]));
export const PRODUCT_BY_ID = byId(PRODUCTS);
export const ROOM_BY_ID = byId(ROOMS);
export const STAFF_BY_ID = byId(STAFF);
export const EQUIP_BY_ID = byId(EQUIPMENT);
