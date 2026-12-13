// Golden Hour Harbor — game state, cast / bite / reel-tension fight,
// day clock with dawn-noon-dusk-night, weather, logbook, shop, quests.
'use strict';

const $ = (id) => document.getElementById(id);
const canvas = $('scene'), ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const DEMO = params.get('demo'); // hero | log | shop | dusk — deterministic showcase states
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rand = (a, b) => a + Math.random() * (b - a);
const fmt = (n) => Math.round(n).toLocaleString('en-US');

let W = 1280, H = 800;
function resize() {
  const r = $('stage').getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  W = Math.max(640, r.width); H = Math.max(480, r.height);
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);

// ---------------- persistent state ----------------
function freshState() {
  return {
    coins: 120, catchCount: 0, day: 1, clock: 5 * 60 + 40, // 05:40, first light
    zone: 0, baitIdx: 0, rodIdx: 0,
    baits: { 0: 10, 3: 5 }, rodsOwned: [0],
    basket: [], recent: [], logbook: {},
    dayEarned: 0, questsDone: [], achDone: [],
    stats: { rare: 0, epic: 0, legend: 0, mythic: 0, bigkg: 0, dawn: 0, dusk: 0, night: 0, perfect: 0 },
    zonesVisited: [0],
  };
}
let S = freshState();
if (!DEMO) {
  try {
    const saved = JSON.parse(localStorage.getItem('golden-hour-harbor-v1') || 'null');
    if (saved && saved.stats) S = Object.assign(freshState(), saved);
  } catch (e) { /* fresh start */ }
}
function save() {
  if (DEMO) return;
  try { localStorage.setItem('golden-hour-harbor-v1', JSON.stringify(S)); } catch (e) { /* private mode */ }
}

// ---------------- live (non-saved) state ----------------
const G = {
  mode: 'idle',            // idle | charging | casting | waiting | bite | fight | caught
  t: 0, aimAngle: -0.72, power: 0, powerDir: 1,
  bobber: null, projectile: null, castX: 0, distFactor: 0,
  biteIn: 0, biteWindow: 0, nibbleIn: 0,
  fish: null, tension: 42, progress: 0, stamina: 100, surge: 0, surgeIn: 2,
  touchedRed: false, holding: false, cardUntil: 0,
  weatherIdx: 0, weatherIn: 120, tab: 'log', toastUntil: 0,
  particles: [], rodBend: 0.08, leapT: 0,
};
const bait = () => BAITS[S.baitIdx];
const rod = () => RODS[S.rodIdx];
const basketValue = () => S.basket.reduce((a, f) => a + f.value, 0);
const dayWorth = () => S.dayEarned + basketValue();
const speciesLogged = () => Object.keys(S.logbook).length;

function phaseAt(clockMin) {
  const h = clockMin / 60;
  if (h >= 5 && h < 8) return 'dawn';
  if (h >= 8 && h < 16.5) return 'noon';
  if (h >= 16.5 && h < 19.25) return 'dusk';
  return 'night';
}
const PHASE_NEXT = { dawn: ['noon', 8 * 60], noon: ['dusk', 16.5 * 60], dusk: ['night', 19.25 * 60], night: ['dawn', 29 * 60] };
function currentPalette() {
  const phase = phaseAt(S.clock);
  const [next, boundary] = PHASE_NEXT[phase];
  const clock = S.clock < 5 * 60 ? S.clock + 1440 : S.clock;
  const blend = clamp(1 - (boundary - clock) / 50, 0, 1); // melt over the last 50 minutes
  return { phase, pal: blendPalette(PALETTES[phase], PALETTES[next], blend * 0.85) };
}

function toast(msg, secs) {
  const el = $('toast'); el.innerHTML = msg; el.classList.add('show');
  G.toastUntil = G.t + (secs || 4);
}
function prompt(html) { $('prompt').innerHTML = html; }

function unlockAch(idx) {
  if (S.achDone.includes(idx)) return;
  S.achDone.push(idx);
  toast('🏆 Achievement: <b>' + ACHIEVEMENTS[idx][0] + '</b> — ' + ACHIEVEMENTS[idx][1]);
  Sound.quest(); save();
}
function questStat(kind) {
  if (kind === 'catch') return S.catchCount;
  if (kind === 'species') return speciesLogged();
  if (kind === 'dayworth') return dayWorth();
  return S.stats[kind] || 0;
}
function checkQuests() {
  QUESTS.forEach((q) => {
    if (S.questsDone.includes(q.id)) return;
    if (questStat(q.kind) >= q.target) {
      S.questsDone.push(q.id); S.coins += q.reward; S.dayEarned += q.reward;
      toast('📜 Quest complete: <b>' + q.text + '</b><br>+' + fmt(q.reward) + ' coins');
      Sound.quest();
    }
  });
  if (S.coins >= 2500) unlockAch(7);
  save();
}

// ---------------- species picker ----------------
function pickSpecies() {
  const phase = phaseAt(S.clock);
  const pool = SPECIES.filter((sp) => sp.zone === S.zone);
  let total = 0;
  const weights = pool.map((sp) => {
    let w = RARITIES[sp.rarity].weight;
    w *= 1 + bait().rarityBoost * sp.rarity * 1.6;          // better bait, rarer fish
    if (bait().zone === S.zone) w *= 1 + sp.rarity * 0.18;  // bait matched to the zone
    if (sp.phase === phase) w *= 2.3;                        // fish feed at their hour
    w *= 1 + G.distFactor * sp.rarity * 0.22;                // long casts reach bigger water
    total += w; return w;
  });
  let roll = Math.random() * total, sp = pool[0];
  for (let i = 0; i < pool.length; i++) { roll -= weights[i]; if (roll <= 0) { sp = pool[i]; break; } }
  const kg = sp.kgMin * Math.pow(sp.kgMax / sp.kgMin, Math.pow(Math.random(), 1.6));
  const value = Math.max(3, Math.round(kg * sp.perKg * (1 + sp.rarity * 0.16)));
  return { sp, kg, value };
}

// ---------------- particles ----------------
function splash(x, y, n, color, spread) {
  for (let i = 0; i < n; i++) {
    G.particles.push({
      x, y, vx: rand(-1, 1) * (spread || 130), vy: rand(-260, -60),
      r: rand(1.6, 4.4), life: rand(0.5, 1), color: color || 'rgba(230,250,255,0.95)',
    });
  }
}
function sparkle(x, y, n) {
  for (let i = 0; i < n; i++) {
    G.particles.push({
      x: x + rand(-70, 70), y: y + rand(-40, 30), vx: rand(-24, 24), vy: rand(-70, -18),
      r: rand(2, 4.6), life: rand(0.7, 1.3), color: 'rgba(255,215,110,0.95)',
    });
  }
}

// ---------------- panels (day log / shop / quests) ----------------
function fishRow(f) {
  const sp = SPECIES[f.id];
  return '<div class="row"><span>' + sp.name + ' <small>(' + f.kg.toFixed(1) + ' kg)</small></span>' +
    '<span class="r">' + fmt(f.value) + ' 🪙</span></div>';
}
function renderPanel() {
  const el = $('panel');
  document.querySelectorAll('.tabbtn').forEach((b) => b.classList.toggle('on', b.dataset.tab === G.tab));
  $('zoneName').textContent = ZONES[S.zone].name;
  $('zoneSub').textContent = 'Zone ' + (S.zone + 1) + ' of 6 · ' + ZONES[S.zone].depth + ' · ' + ZONES[S.zone].note;
  $('gearline').innerHTML = '🎣 ' + rod().name + ' &nbsp;·&nbsp; 🪱 <span>' + bait().name +
    ' ×' + (S.baits[S.baitIdx] || 0) + '</span>';
  document.querySelectorAll('#zonebtns button').forEach((b, i) => b.classList.toggle('on', i === S.zone));

  if (G.tab === 'log') {
    let html = '<div class="worthlab">WHAT TODAY WAS WORTH</div>' +
      '<div class="bigworth">' + fmt(dayWorth()) + ' coins</div>' +
      '<div class="row"><span>🪙 Earned &amp; sold today</span><span class="r">' + fmt(S.dayEarned) + '</span></div>' +
      '<div class="row"><span>🧺 In the basket (' + S.basket.length + ' fish)</span><span class="r">' + fmt(basketValue()) + '</span></div>' +
      '<div class="row"><span>🐟 Catch count today</span><span class="r">' + S.catchCount + '</span></div>';
    html += '<h3>Latest catches</h3>';
    html += S.recent.length ? S.recent.slice(0, 5).map(fishRow).join('') : '<div class="row"><span>No fish yet — cast!</span></div>';
    html += '<h3>Logbook — ' + speciesLogged() + ' / 48 species</h3><div class="grid">';
    SPECIES.forEach((sp) => {
      const got = S.logbook[sp.id];
      html += '<div class="cell' + (got ? '' : ' locked') + '" title="' + sp.name + '">' +
        '<div class="dot" style="background:linear-gradient(180deg,' + sp.body + ',' + sp.belly + ')"></div>' +
        (got ? sp.name + '<br>×' + got.count + ' · ' + got.best.toFixed(1) + 'kg' : '???') + '</div>';
    });
    html += '</div>';
    el.innerHTML = html;
  } else if (G.tab === 'shop') {
    let html = '<div class="worthlab">HARBOR SHOP — DAY WORTH</div>' +
      '<div class="bigworth">' + fmt(dayWorth()) + ' coins</div>' +
      '<div class="row"><span>🧺 Basket (' + S.basket.length + ' fish)</span><span class="r">' + fmt(basketValue()) + ' 🪙</span></div>';
    html += S.basket.length ? S.basket.map(fishRow).join('') : '<div class="row"><span>Basket is empty</span></div>';
    html += '<button class="sellbtn" data-act="sell"' + (S.basket.length ? '' : ' disabled') +
      '>SELL ALL — ' + fmt(basketValue()) + ' COINS</button>';
    html += '<h3>Baits (pack of 5) — you hold ' + fmt(S.coins) + ' 🪙</h3>';
    BAITS.forEach((b, i) => {
      const own = S.baits[i] || 0;
      html += '<div class="row"><span>' + (i === S.baitIdx ? '▶ ' : '') + b.name +
        ' <small>×' + own + (b.zone >= 0 ? ' · ' + ZONES[b.zone].short : '') + '</small></span>' +
        '<span class="r">' + b.price + ' 🪙 <button class="buybtn" data-act="bait" data-i="' + i + '"' +
        (S.coins < b.price ? ' disabled' : '') + '>BUY</button></span></div>';
    });
    html += '<h3>Rods &amp; reels</h3>';
    RODS.forEach((r, i) => {
      const owned = S.rodsOwned.includes(i);
      html += '<div class="row"><span>' + (i === S.rodIdx ? '▶ ' : '') + r.name +
        ' <small>grip ×' + r.grip.toFixed(2) + '</small></span><span class="r">' +
        (owned ? (i === S.rodIdx ? 'EQUIPPED' : '<button class="buybtn" data-act="equip" data-i="' + i + '">EQUIP</button>')
               : r.price + ' 🪙 <button class="buybtn" data-act="rod" data-i="' + i + '"' +
                 (S.coins < r.price ? ' disabled' : '') + '>BUY</button>') + '</span></div>';
    });
    el.innerHTML = html;
  } else {
    let html = '<h3>Quests — ' + S.questsDone.length + ' / 20 done</h3>';
    QUESTS.forEach((q) => {
      const v = Math.min(questStat(q.kind), q.target), done = S.questsDone.includes(q.id);
      html += '<div class="quest' + (done ? ' done' : '') + '">' + (done ? '✅ ' : '• ') + q.text +
        ' — <b>' + fmt(v) + '/' + fmt(q.target) + '</b> · +' + fmt(q.reward) + ' 🪙' +
        '<div class="bar"><i style="width:' + Math.round(v / q.target * 100) + '%"></i></div></div>';
    });
    html += '<h3>Achievements — ' + S.achDone.length + ' / 12</h3>';
    ACHIEVEMENTS.forEach((a, i) => {
      html += '<div class="quest' + (S.achDone.includes(i) ? ' done' : '') + '">' +
        (S.achDone.includes(i) ? '🏆 ' : '☆ ') + '<b>' + a[0] + '</b> — ' + a[1] + '</div>';
    });
    el.innerHTML = html;
  }
}
$('panel').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn || btn.disabled) return;
  Sound.unlock();
  const i = Number(btn.dataset.i);
  if (btn.dataset.act === 'sell' && S.basket.length) {
    S.coins += basketValue(); S.dayEarned += basketValue(); S.basket = [];
    Sound.coin(); toast('🧺 Sold the whole basket. Day worth: <b>' + fmt(dayWorth()) + ' coins</b>');
  } else if (btn.dataset.act === 'bait' && S.coins >= BAITS[i].price) {
    S.coins -= BAITS[i].price; S.baits[i] = (S.baits[i] || 0) + 5; S.baitIdx = i; Sound.buy();
    if (Object.keys(S.baits).filter((k) => S.baits[k] > 0).length >= 6) unlockAch(5);
  } else if (btn.dataset.act === 'rod' && S.coins >= RODS[i].price) {
    S.coins -= RODS[i].price; S.rodsOwned.push(i); S.rodIdx = i; Sound.buy();
    toast('🎣 New rod: <b>' + RODS[i].name + '</b> — wider green zone, faster reel');
    if (S.rodsOwned.length >= 4) unlockAch(6);
  } else if (btn.dataset.act === 'equip') { S.rodIdx = i; Sound.ui(); }
  checkQuests(); renderPanel(); save();
});
document.querySelectorAll('.tabbtn').forEach((b) =>
  b.addEventListener('click', () => { G.tab = b.dataset.tab; Sound.unlock(); Sound.ui(); renderPanel(); }));
ZONES.forEach((z, i) => {
  const b = document.createElement('button');
  b.textContent = (i + 1) + ' ' + z.short;
  b.addEventListener('click', () => travelTo(i));
  $('zonebtns').appendChild(b);
});
function travelTo(i) {
  if (G.mode === 'fight' || G.mode === 'bite') { toast('🎣 Land this fish first!'); return; }
  S.zone = i; G.mode = 'idle'; G.bobber = null; G.fish = null;
  if (!S.zonesVisited.includes(i)) S.zonesVisited.push(i);
  if (S.zonesVisited.length >= 6) unlockAch(4);
  Sound.unlock(); Sound.ui();
  toast('⛵ <b>' + ZONES[i].name + '</b> — ' + ZONES[i].note);
  prompt('Hold <b>mouse / SPACE</b> to charge your cast');
  renderPanel(); save();
}

// ---------------- geometry ----------------
const horizonY = () => H * 0.60;
const deckTopY = () => horizonY() + H * 0.017;
function handPos() {
  const s = H / 640;
  return { x: W * 0.165 + 44 * s, y: deckTopY() - 92 * s, s };
}
function rodTipPos() {
  const { x, y, s } = handPos();
  let angle = G.aimAngle;
  if (G.mode === 'charging') angle = G.aimAngle - G.power * 0.35;
  if (G.mode === 'fight' || G.mode === 'bite') angle = -0.74 + G.rodBend * 0.26;
  const len = 242 * s * (1 - G.rodBend * 0.16);
  return { x: x + Math.cos(angle) * len, y: y + Math.sin(angle) * len };
}
function castVelocity() {
  const u = W / 1280;
  const speed = (430 + G.power * 620) * rod().power * u;
  return { vx: Math.cos(G.aimAngle) * speed, vy: Math.sin(G.aimAngle) * speed };
}
function aimPoint(frac) {
  const tip = rodTipPos(), v = castVelocity(), u = W / 1280;
  const tFly = frac * 1.9;
  return { x: tip.x + v.vx * tFly, y: tip.y + v.vy * tFly + 0.5 * 980 * u * tFly * tFly };
}

// ---------------- cast / bite / fight ----------------
function startCharge() {
  if ((S.baits[S.baitIdx] || 0) <= 0) {
    toast('🪱 Out of <b>' + bait().name + '</b> — buy bait in the SHOP (S), or press B for another bait.');
    G.tab = 'shop'; renderPanel(); return;
  }
  G.mode = 'charging'; G.power = 0; G.powerDir = 1;
  $('powerwrap').style.display = 'block';
  prompt('Release to cast — <b>A/D</b> or mouse aims');
}
function releaseCast() {
  $('powerwrap').style.display = 'none';
  const tip = rodTipPos(), v = castVelocity();
  G.projectile = { x: tip.x, y: tip.y, vx: v.vx, vy: v.vy };
  G.mode = 'casting'; Sound.cast(); unlockAch(0);
  prompt('…');
}
function landBobber(x) {
  const y = horizonY() + 26 + clamp((x / W - 0.25) / 0.7, 0, 1) * H * 0.17;
  G.bobber = { x: clamp(x, W * 0.34, W * 0.96), y, baseY: y };
  G.castX = G.bobber.x;
  G.distFactor = clamp((G.bobber.x / W - 0.34) / 0.6, 0, 1);
  const phaseBonus = phaseAt(S.clock) === 'dawn' || phaseAt(S.clock) === 'dusk' ? 1.25 : 1;
  const rate = bait().bite * WEATHERS[G.weatherIdx].bite * phaseBonus * (bait().zone === S.zone ? 1.2 : 1);
  G.biteIn = rand(2.2, 6.5) / rate;
  G.nibbleIn = rand(0.8, 1.8);
  G.mode = 'waiting'; Sound.splash(false); splash(G.bobber.x, y, 16);
  prompt('Waiting… watch the bobber. <b>Click / SPACE</b> the instant it dives!');
}
function startBite() {
  G.mode = 'bite'; G.biteWindow = 0.95; G.biteAge = 0;
  Sound.bite(); splash(G.bobber.x, G.bobber.y, 22);
  prompt('<b>STRIKE!</b> Click / SPACE — NOW!');
}
function missBite() {
  G.mode = 'idle'; G.bobber = null;
  if (Math.random() < 0.5) { S.baits[S.baitIdx]--; toast('💨 It stole your ' + bait().name + '…'); }
  else toast('💨 Too slow — it spat the hook.');
  Sound.escape();
  prompt('Hold <b>mouse / SPACE</b> to charge your cast');
  renderPanel(); save();
}
function hookFish() {
  const perfect = G.biteAge <= 0.30;
  S.baits[S.baitIdx] = Math.max(0, (S.baits[S.baitIdx] || 0) - 1);
  const caught = pickSpecies();
  G.fish = { ...caught, x: G.bobber.x, y: G.bobber.y, angle: 0, flip: false, perfect };
  G.mode = 'fight'; G.tension = perfect ? 38 : 48;
  G.progress = perfect ? 14 : 6;
  G.stamina = 55 + caught.sp.fight * 26;
  G.surge = 0; G.surgeIn = rand(1.2, 2.4); G.touchedRed = false; G.leapT = 0;
  G.bobber = null;
  Sound.hook(); splash(G.fish.x, G.fish.y, 30);
  if (perfect) { S.stats.perfect++; unlockAch(2); toast('⚡ <b>Perfect hook!</b> Head start on the fight.'); }
  $('meterwrap').style.display = 'block';
  prompt('<b>Hold</b> to reel, <b>release</b> when it surges — keep tension in the green!');
  renderPanel(); save();
}
function landFish() {
  const { sp, kg, value } = G.fish;
  const entry = { id: sp.id, kg, value };
  S.basket.push(entry); S.recent.unshift(entry); S.recent = S.recent.slice(0, 8);
  S.catchCount++;
  const phase = phaseAt(S.clock);
  if (phase === 'dawn') S.stats.dawn++;
  if (phase === 'dusk') S.stats.dusk++;
  if (phase === 'night') S.stats.night++;
  if (sp.rarity >= 2) S.stats.rare++;
  if (sp.rarity >= 3) S.stats.epic++;
  if (sp.rarity >= 4) S.stats.legend++;
  if (sp.rarity >= 5) S.stats.mythic++;
  S.stats.bigkg = Math.max(S.stats.bigkg, kg);
  const isNew = !S.logbook[sp.id];
  const rec = S.logbook[sp.id] || { count: 0, best: 0 };
  rec.count++; rec.best = Math.max(rec.best, kg); S.logbook[sp.id] = rec;
  // catch card
  $('ccKick').textContent = isNew ? '★ NEW SPECIES! ★' : 'CAUGHT! #' + S.catchCount;
  $('ccName').textContent = sp.name;
  const rar = $('ccRarity');
  rar.textContent = RARITIES[sp.rarity].name; rar.style.background = RARITIES[sp.rarity].color;
  $('ccNums').textContent = kg.toFixed(1) + ' kg · ' + fmt(value) + ' coins';
  $('ccSub').textContent = ZONES[sp.zone].name + ' · catch count ' + S.catchCount +
    ' · day worth ' + fmt(dayWorth()) + ' coins';
  $('catchcard').classList.add('show');
  G.cardUntil = G.t + 3.0; G.mode = 'caught';
  $('meterwrap').style.display = 'none';
  Sound.caught(sp.rarity);
  sparkle(G.fish.x, G.fish.y - 30, 26);
  unlockAch(1);
  if (G.touchedRed) unlockAch(3);
  if (sp.name === 'Golden Arowana') unlockAch(9);
  if (WEATHERS[G.weatherIdx].name === 'Rain') unlockAch(8);
  if (S.basket.length >= 8) unlockAch(10);
  G.fish = null; G.rodBend = 0.08;
  prompt('Hold <b>mouse / SPACE</b> to cast again · <b>S</b> sell in the shop');
  checkQuests(); renderPanel(); save();
}
function loseFish(reason) {
  $('meterwrap').style.display = 'none';
  if (G.fish) splash(G.fish.x, horizonY() + 40, 34);
  G.fish = null; G.mode = 'idle'; G.rodBend = 0.08;
  if (reason === 'snap') { Sound.snap(); toast('💥 <b>Line snapped!</b> Ease off when the needle hits red.'); }
  else { Sound.escape(); toast('🌊 It slipped the hook and is gone…'); }
  prompt('Hold <b>mouse / SPACE</b> to charge your cast');
  renderPanel(); save();
}

// ---------------- per-frame update ----------------
let lastHud = '';
function update(dt) {
  G.t += dt;
  // day clock: 1 game minute per 1.15 real seconds; new day at 05:00
  if (!DEMO) {
    const before = S.clock;
    S.clock += dt / 1.15;
    if (before < 5 * 60 && S.clock >= 5 * 60 || S.clock >= 1440) {
      if (S.clock >= 1440) S.clock -= 1440;
      if (dayWorth() >= 1500) unlockAch(11);
      S.day++; S.dayEarned = 0;
      toast('🌅 <b>Day ' + S.day + '</b> — a fresh golden hour. Yesterday\'s basket still counts.');
      checkQuests(); renderPanel();
    }
    G.weatherIn -= dt;
    if (G.weatherIn <= 0) {
      G.weatherIdx = Math.floor(Math.random() * WEATHERS.length);
      G.weatherIn = rand(100, 170);
      toast('🌦 Weather: <b>' + WEATHERS[G.weatherIdx].name + '</b>' +
        (WEATHERS[G.weatherIdx].name === 'Rain' ? ' — fish bite faster in the rain!' : ''));
    }
  }
  if ((phaseAt(S.clock) === 'dawn' || phaseAt(S.clock) === 'dusk') && Math.random() < dt * 0.14) Sound.bird();
  if (G.toastUntil && G.t > G.toastUntil) { $('toast').classList.remove('show'); G.toastUntil = 0; }
  if (G.mode === 'caught' && G.t > G.cardUntil) { $('catchcard').classList.remove('show'); G.mode = 'idle'; }

  // particles
  G.particles = G.particles.filter((p) => p.life > 0);
  G.particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; p.life -= dt * 1.15; });

  if (G.mode === 'charging') {
    G.power += G.powerDir * dt / 1.05;
    if (G.power >= 1) { G.power = 1; G.powerDir = -1; }
    if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
    $('powerfill').style.width = Math.round(G.power * 100) + '%';
    G.rodBend = 0.1 + G.power * 0.35;
  } else if (G.mode === 'casting' && G.projectile) {
    const p = G.projectile, u = W / 1280;
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 980 * u * dt;
    const waterAt = horizonY() + 26 + clamp((p.x / W - 0.25) / 0.7, 0, 1) * H * 0.17;
    if (p.vy > 0 && p.y >= waterAt) { landBobber(p.x); G.projectile = null; }
    if (p.x > W * 1.02) { landBobber(W * 0.96); G.projectile = null; }
  } else if (G.mode === 'waiting' && G.bobber && !DEMO) {
    G.bobber.y = G.bobber.baseY + Math.sin(G.t * 2.6) * 3.5;
    G.nibbleIn -= dt; G.biteIn -= dt;
    if (G.nibbleIn <= 0 && G.biteIn > 0.6) { G.nibbleIn = rand(0.9, 2.0); Sound.plip(); splash(G.bobber.x, G.bobber.y, 5); }
    if (G.biteIn <= 0) startBite();
  } else if (G.mode === 'bite' && G.bobber) {
    G.biteAge += dt; G.biteWindow -= dt;
    G.bobber.y = G.bobber.baseY + 13 + Math.sin(G.t * 22) * 3;
    if (G.biteWindow <= 0 && !DEMO) missBite();
  } else if (G.mode === 'fight' && G.fish) {
    updateFight(dt);
  }
  if (G.mode === 'idle') G.rodBend += (0.08 - G.rodBend) * dt * 4;

  // HUD (only touch DOM when something changed)
  const hh = String(Math.floor(S.clock / 60) % 24).padStart(2, '0');
  const mm = String(Math.floor(S.clock % 60)).padStart(2, '0');
  const hudKey = [S.catchCount, S.coins, dayWorth(), hh, mm, phaseAt(S.clock), G.weatherIdx].join('|');
  if (hudKey !== lastHud) {
    lastHud = hudKey;
    $('hCatch').textContent = S.catchCount;
    $('hCoins').textContent = fmt(S.coins);
    $('hWorth').textContent = fmt(dayWorth());
    $('hClock').textContent = hh + ':' + mm;
    $('hPhase').textContent = phaseAt(S.clock).toUpperCase() + ' · ' + WEATHERS[G.weatherIdx].name.toUpperCase();
  }
  if (G.mode === 'fight') {
    $('needle').style.left = clamp(G.tension, 0, 100) + '%';
    $('progressfill').style.width = clamp(G.progress, 0, 100) + '%';
  }
}

function updateFight(dt) {
  const f = G.fish, fight = f.sp.fight;
  if (DEMO) {
    // showcase loop: needle breathing in the green, fish leaping on the line
    G.tension = 54 + Math.sin(G.t * 1.5) * 11;
    G.progress = 63;
    G.leapT = (G.t * 0.42) % 1;
    placeFish();
    G.rodBend = 0.72 + Math.sin(G.t * 3) * 0.06;
    if (Math.random() < dt * 2.2) splash(f.x, horizonY() + 46, 7);
    return;
  }
  // fish behaviour: calm spells broken by surges (telegraphed by a leap)
  G.surgeIn -= dt;
  if (G.surgeIn <= 0) {
    G.surge = G.surge > 0 ? 0 : rand(0.9, 1.7);
    G.surgeIn = G.surge > 0 ? G.surge : rand(1.4, 3.2) / (0.7 + fight * 0.22);
    if (G.surge > 0) { G.leapT = 0.0001; Sound.splash(true); }
  }
  if (G.surge > 0) G.surge -= dt;
  if (G.leapT > 0) { G.leapT += dt * 1.15; if (G.leapT >= 1) { G.leapT = 0; splash(f.x, horizonY() + 46, 20); Sound.splash(false); } }

  const staminaFactor = clamp(G.stamina / 90, 0.35, 1);
  if (G.holding) {
    const rise = (30 + fight * 8.5) * staminaFactor * (G.surge > 0 ? 1.75 : 1) / rod().grip;
    G.tension += rise * dt;
    const inGreen = G.tension >= 26 && G.tension <= 74;
    G.progress += (inGreen ? 13.5 : 5.5) * rod().reel * dt * (G.surge > 0 ? 0.45 : 1);
    G.stamina -= (inGreen ? 15 : 6) * dt;
    if (Math.random() < dt * 22) Sound.reelTick();
    if (G.tension > 80 && Math.random() < dt * 3) Sound.strain();
  } else {
    G.tension -= 38 * dt;
    G.progress -= (G.surge > 0 ? 4.6 : 1.8) * dt;
    G.stamina = Math.min(55 + fight * 26, G.stamina + 2.4 * dt);
  }
  G.tension += Math.sin(G.t * 6.3) * 3.2 * dt * fight; // thrashing wobble
  if (G.tension >= 82) G.touchedRed = true;
  G.rodBend = clamp(0.25 + G.tension / 130, 0.25, 1);
  placeFish();
  if (Math.random() < dt * (G.surge > 0 ? 9 : 2.5)) splash(f.x, horizonY() + 46, 6);
  if (G.tension >= 100) return loseFish('snap');
  if (G.progress <= -6) return loseFish('slip');
  if (G.progress >= 100 || G.stamina <= 0 && G.progress >= 82) return landFish();
  G.tension = clamp(G.tension, 0, 100);
  G.progress = clamp(G.progress, -6, 100);
}

// Fish position from fight progress; leaps arc out of the water on surges.
function placeFish() {
  const f = G.fish;
  const nearX = W * 0.40, farX = Math.max(G.castX || W * 0.78, W * 0.62);
  const baseX = lerp(farX, nearX, clamp(G.progress, 0, 100) / 100);
  const waterY = horizonY() + 40 + clamp((baseX / W - 0.3), 0, 0.7) * H * 0.10;
  if (G.leapT > 0) {
    const k = G.leapT;
    f.x = baseX + Math.sin(k * Math.PI) * W * 0.035;
    f.y = waterY - Math.sin(k * Math.PI) * H * 0.30;
    f.angle = lerp(-0.85, 0.75, k);
    f.flip = false;
  } else {
    f.x = baseX + Math.sin(G.t * 2.1) * 14;
    f.y = waterY + Math.sin(G.t * 3.4) * 6;
    f.angle = Math.sin(G.t * 3.4) * 0.14;
    f.flip = Math.sin(G.t * 0.9) > 0.55;
  }
  const u = W / 1280;
  f.len = clamp((112 + Math.sqrt(f.kg) * 72) * u, 90 * u, 385 * u);
}

// ---------------- render ----------------
function render() {
  const { phase, pal } = currentPalette();
  const tip = rodTipPos();
  let lineTo = null, bobber = null, fish = null, aim = null;
  if (G.mode === 'charging') aim = { point: aimPoint };
  if (G.mode === 'casting' && G.projectile) lineTo = { x: G.projectile.x, y: G.projectile.y };
  if ((G.mode === 'waiting' || G.mode === 'bite') && G.bobber) {
    lineTo = { x: G.bobber.x, y: G.bobber.y - 8 };
    bobber = { x: G.bobber.x, y: G.bobber.y, bite: G.mode === 'bite' };
  }
  if (G.mode === 'fight' && G.fish) {
    const f = G.fish;
    const mouthX = f.x + Math.cos(f.angle) * f.len * 0.5 * (f.flip ? -1 : 1);
    const mouthY = f.y + Math.sin(f.angle) * f.len * 0.5;
    lineTo = { x: mouthX, y: mouthY };
    fish = f;
  }
  if (G.mode === 'idle') lineTo = { x: tip.x + 26, y: tip.y + 64 }; // lure dangling
  Scene.draw(ctx, W, H, {
    pal, phase, weather: WEATHERS[G.weatherIdx].name, zone: S.zone,
    rodTip: tip, bend: G.rodBend, reeling: G.mode === 'fight' && G.holding,
    lineTo, bobber, fish, aim, particles: G.particles, t: G.t,
    taut: G.mode === 'fight',
  });
  // dangling lure
  if (G.mode === 'idle') {
    ctx.fillStyle = '#e83a2a';
    ctx.beginPath(); ctx.arc(tip.x + 26, tip.y + 70, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(tip.x + 26, tip.y + 70, 3, 0, Math.PI * 2); ctx.fill();
  }
  if (G.mode === 'casting' && G.projectile) {
    ctx.fillStyle = '#e83a2a';
    ctx.beginPath(); ctx.arc(G.projectile.x, G.projectile.y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(G.projectile.x, G.projectile.y + 3, 8, 0, Math.PI); ctx.fill();
  }
}

let lastTs = performance.now();
function frame(ts) {
  const dt = clamp((ts - lastTs) / 1000, 0, 0.05);
  lastTs = ts;
  update(dt); render();
  requestAnimationFrame(frame);
}

// ---------------- input ----------------
function press() {
  Sound.unlock();
  if (DEMO) return;
  if (G.mode === 'idle' || G.mode === 'caught') { $('catchcard').classList.remove('show'); startCharge(); }
  else if (G.mode === 'bite') hookFish();
  else if (G.mode === 'fight') G.holding = true;
}
function release() {
  if (DEMO) return;
  if (G.mode === 'charging') releaseCast();
  G.holding = false;
}
canvas.addEventListener('mousedown', press);
window.addEventListener('mouseup', release);
canvas.addEventListener('mousemove', (e) => {
  if (G.mode !== 'idle' && G.mode !== 'charging') return;
  const r = canvas.getBoundingClientRect(), hand = handPos();
  const ang = Math.atan2(e.clientY - r.top - hand.y, e.clientX - r.left - hand.x);
  G.aimAngle = clamp(ang, -1.25, -0.28);
});
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); press(); }
  else if (k >= '1' && k <= '6') travelTo(Number(k) - 1);
  else if (k === 'a' || k === 'arrowleft') G.aimAngle = clamp(G.aimAngle - 0.07, -1.25, -0.28);
  else if (k === 'd' || k === 'arrowright') G.aimAngle = clamp(G.aimAngle + 0.07, -1.25, -0.28);
  else if (k === 'b') {
    for (let n = 1; n <= BAITS.length; n++) {
      const i = (S.baitIdx + n) % BAITS.length;
      if ((S.baits[i] || 0) > 0) { S.baitIdx = i; break; }
    }
    Sound.unlock(); Sound.ui(); toast('🪱 Bait: <b>' + bait().name + '</b> ×' + (S.baits[S.baitIdx] || 0));
    renderPanel(); save();
  }
  else if (k === 'r') {
    const owned = S.rodsOwned.slice().sort((a, b) => a - b);
    S.rodIdx = owned[(owned.indexOf(S.rodIdx) + 1) % owned.length];
    Sound.unlock(); Sound.ui(); toast('🎣 Rod: <b>' + rod().name + '</b>');
    renderPanel(); save();
  }
  else if (k === 'l') { G.tab = 'log'; renderPanel(); }
  else if (k === 's') { G.tab = 'shop'; renderPanel(); }
  else if (k === 'q') { G.tab = 'quests'; renderPanel(); }
  else if (k === 'm') { Sound.unlock(); toast(Sound.toggleMute() ? '🔇 Sound off' : '🔊 Sound on'); }
  else if (k === 'escape' && (G.mode === 'waiting' || G.mode === 'charging')) {
    G.mode = 'idle'; G.bobber = null; $('powerwrap').style.display = 'none';
    prompt('Hold <b>mouse / SPACE</b> to charge your cast');
  }
});
window.addEventListener('keyup', (e) => { if (e.key === ' ') release(); });

// ---------------- demo showcase states (for screenshots) ----------------
function seedDemo() {
  const give = (id, kg, value, count) => {
    S.logbook[id] = { count: count || 1, best: kg };
    return { id, kg, value };
  };
  S.coins = 1240; S.catchCount = 17; S.dayEarned = 200;
  S.baits = { 0: 6, 2: 9, 3: 7, 6: 5, 8: 4 }; S.baitIdx = 8;
  S.rodsOwned = [0, 1, 2, 3]; S.rodIdx = 3;
  S.basket = [give(6, 3.1, 78, 3), give(13, 4.4, 96, 2), give(21, 2.2, 54, 2),
              give(4, 0.7, 18, 4), give(40, 1.8, 40, 2)];
  S.recent = [S.basket[1], S.basket[0], S.basket[2], S.basket[4], S.basket[3]];
  [0, 1, 2, 3, 5, 8, 9, 10, 12, 16, 17, 20, 24, 28, 32, 33, 36, 41, 44]
    .forEach((id, i) => { if (!S.logbook[id]) S.logbook[id] = { count: 1 + (i % 3), best: 0.4 + i * 0.37 }; });
  S.stats = { rare: 6, epic: 2, legend: 1, mythic: 0, bigkg: 8.6, dawn: 7, dusk: 3, night: 1, perfect: 4 };
  S.questsDone = [0, 1, 5, 10, 14, 16]; S.achDone = [0, 1, 2, 4, 9];
  S.zonesVisited = [0, 1, 2, 3, 4, 5];
  if (DEMO === 'hero') {
    G.t = 0.43; // leap phase timed so the cover shot catches it mid-air
    S.clock = 6 * 60 + 12; S.zone = 0; G.tab = 'log';
    G.mode = 'fight'; G.castX = W * 0.80; G.tension = 56; G.progress = 63;
    G.fish = { sp: SPECIES[7], kg: 4.8, value: 1045, x: W * 0.58, y: H * 0.4, angle: -0.4, flip: false };
    $('meterwrap').style.display = 'block';
    prompt('<b>GOLDEN AROWANA ON THE LINE!</b> Hold to reel — keep tension in the green!');
  } else if (DEMO === 'log') {
    S.clock = 7 * 60 + 5; S.zone = 2; G.tab = 'log'; S.dayEarned = 700;
    G.mode = 'waiting'; G.bobber = { x: W * 0.74, y: horizonY() + H * 0.13, baseY: horizonY() + H * 0.13 };
    $('ccKick').textContent = '★ NEW SPECIES! ★';
    $('ccName').textContent = 'Coral Trout';
    $('ccRarity').textContent = 'EPIC'; $('ccRarity').style.background = RARITIES[3].color;
    $('ccNums').textContent = '5.6 kg · 972 coins';
    $('ccSub').textContent = 'Reef Edge · catch count 17 · day worth ' + fmt(dayWorth()) + ' coins';
    $('catchcard').classList.add('show');
    prompt('Logbook <b>' + speciesLogged() + ' / 48 species</b> — every zone hides its own legend');
  } else if (DEMO === 'shop') {
    S.clock = 11 * 60 + 40; S.zone = 1; G.tab = 'shop';
    G.mode = 'waiting'; G.bobber = { x: W * 0.72, y: horizonY() + H * 0.12, baseY: horizonY() + H * 0.12 };
    prompt('Sell the basket, upgrade the rod — <b>day worth ' + fmt(dayWorth()) + ' coins</b>');
  } else if (DEMO === 'dusk') {
    G.t = 0.43;
    S.clock = 18 * 60 + 20; S.zone = 4; G.tab = 'log'; G.weatherIdx = 1;
    S.catchCount = 23; S.coins = 1985; S.dayEarned = 640;
    G.mode = 'fight'; G.castX = W * 0.82; G.tension = 61; G.progress = 63;
    G.fish = { sp: SPECIES[39], kg: 3.9, value: 1030, x: W * 0.58, y: H * 0.4, angle: -0.4, flip: false };
    $('meterwrap').style.display = 'block';
    prompt('<b>TWILIGHT KOI AT DUSK!</b> The lagoon wakes as the light dies');
  }
}

resize();
if (DEMO) seedDemo();
renderPanel();
if (!DEMO) {
  toast('🌅 <b>Golden Hour Harbor</b> — dawn is breaking over the mangroves.<br>' +
    'Hold mouse / SPACE to cast. Golden Arowana feed at first light!', 7);
}
requestAnimationFrame(frame);
