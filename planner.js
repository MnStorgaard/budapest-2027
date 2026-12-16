// Pure planning logic: puts chosen activities and dinners into the trip. No DOM here, so it can be tested on its own.
const hrs = t => { const [h, m] = t.split(".").map(Number); return h + m / 60; };
const DAYN = { wed: "Onsdag 5.", thu: "Torsdag 6.", fri: "Fredag 7.", sat: "Lørdag 8.", sun: "Søndag 9." };
const PARTN = { m: "Morgen", a: "Middag", e: "Aften" };
const slotName = k => DAYN[k.slice(0, 3)].split(" ")[0].toLowerCase() + " " + PARTN[k[4]].toLowerCase();
const clock = h => { const q = Math.round(h * 4) / 4; return Math.floor(q) + "." + String(Math.round(q % 1 * 60)).padStart(2, "0"); };
const lastDay = t => t.days[t.days.length - 1];

// Hours available in each part of each day, given the flight times
function slotsFor(trip, fl) {
  const ready = hrs(fl.out[2]) + 1.5, leave = hrs(fl.back[1]) - 2.67, out = {};
  for (const d of trip.days) for (const p of "mae") {
    let [a, b] = { m: [9, 13], a: [13.5, 18], e: [19, 23] }[p], lateOnly = false;
    if (d === trip.days[0]) {
      if (p === "e" && ready > 19.5) { lateOnly = true; a = ready; } else a = Math.max(a, ready);
    }
    if (d === "sun") b = Math.min(b, leave);
    const cap = Math.min(b - a, p === "e" ? 3 : 4);
    if (cap >= 1) out[d + "-" + p] = { key: d + "-" + p, day: d, part: p, cap, full: cap, lateOnly, acts: [] };
  }
  return out;
}

// Activities the user has written themselves. They may sit in any slot.
const ownActs = st => st.own.map(o => ({ id: o.id, name: o.t, note: o.n, own: true, cat: "own", area: "own", h: 1, price: 0, late: 1, slots: [], pref: [] }));

// The plan follows the favourite flight. Until one is chosen it uses the days being viewed and the cheapest flight's times.
const cheapest = trip => FLIGHTS.filter(f => f.trip === trip).filter(f => trip !== "thu" || hrs(f.out[1]) < 9).reduce((a, b) => a.total <= b.total ? a : b);
const planTrip = st => { const f = FLIGHTS.find(x => x.id === st.flight); return TRIPS.find(t => t.id === (f ? f.trip : st.trip)); };
const on = (st, id) => st.act[id] === 1 || st.act[id] === 2; // 3 = no answer, 0 = no

function makePlan(st) {
  const trip = planTrip(st), chosen = FLIGHTS.find(f => f.id === st.flight), fl = chosen || cheapest(trip.id);
  const slots = slotsFor(trip, fl), missed = [], reserve = [], own = ownActs(st);
  for (const o of own) {
    const k = st.pins[o.id];
    if (k && trip.days.includes(k.slice(0, 3)) && !slots[k]) slots[k] = { key: k, day: k.slice(0, 3), part: k[4], cap: 0, full: 0, closed: true, acts: [] };
  }
  // Why something cannot go in a slot, or "" when it can. A full slot is allowed when the user drags there.
  const blocked = (a, k) => {
    const s = slots[k];
    if (!s) return "I er ikke i Budapest " + slotName(k);
    if (a.own) return "";
    if (s.closed) return "I er ikke i Budapest " + slotName(k);
    if (a.nights) return k[4] !== "e" || !a.nights.includes(s.day) ? a.name + " er et sted til aftensmad" : s.lateOnly && !a.late ? "I lander for sent til " + a.name : "";
    if (!a.slots.includes(k)) return a.name + " er lukket eller passer ikke " + slotName(k);
    return s.lateOnly && !a.late ? "I lander for sent til " + a.name : "";
  };
  const used = s => s.acts.reduce((n, a) => n + a.h, 0);
  const valid = a => a.slots.filter(k => !blocked(a, k) && slots[k].full + .01 >= a.h);
  const pinned = a => st.pins[a.id] && st.pins[a.id] !== "bench" && !blocked(a, st.pins[a.id]) ? st.pins[a.id] : null;
  const manual = Object.keys(st.pins).some(id => id[0] !== "x" && st.pins[id] !== "bench"); // the user has moved something: stop auto-filling gaps
  const fits = (a, k) => used(slots[k]) + a.h <= slots[k].cap + .01;
  const cost = (a, k) => {
    const s = slots[k], i = a.pref.indexOf(k), day = Object.values(slots).filter(x => x.day === s.day).flatMap(x => x.acts);
    return (i < 0 ? 3 : i) + (s.acts.length ? (s.acts.every(x => x.area === a.area || x.area === "river") ? 1.5 : 5) : 0)
      + day.filter(x => x.cat === a.cat).length * 1.5 - day.filter(x => x.area === a.area).length * .5;
  };
  const put = (a, k) => {
    slots[k].acts.push(a);
    if (a.id === "rnat") { // sleep in after the night bath
      const next = slots[trip.days[trip.days.indexOf(slots[k].day) + 1] + "-m"];
      if (next) next.cap = Math.min(next.cap, Math.max(2.5, used(next)));
    }
    return true;
  };
  // "Maybe" items fill empty slots first, then short gaps next to something nearby
  const near = (a, k) => used(slots[k]) + a.h <= 3 && slots[k].part !== "e" && slots[k].acts.every(x => x.area === a.area || a.area === "river");
  const place = (a, mode) => {
    const ks = valid(a).filter(k => fits(a, k) && (!mode || !slots[k].acts.length || mode === "near" && near(a, k)));
    if (!ks.length) return false;
    ks.sort((x, y) => cost(a, x) - cost(a, y));
    return put(a, ks[0]);
  };
  // A chosen item may push an unpinned chosen item to another slot before we give up on it
  const bump = a => {
    for (const k of valid(a)) for (const b of [...slots[k].acts]) {
      if (pinned(b) || used(slots[k]) - b.h + a.h > slots[k].cap + .01) continue;
      const alt = valid(b).filter(x => x !== k && fits(b, x)).sort((x, y) => cost(b, x) - cost(b, y))[0];
      if (!alt) continue;
      slots[k].acts = slots[k].acts.filter(x => x !== b); slots[alt].acts.push(b); slots[k].acts.push(a); return true;
    }
    return false;
  };
  const active = [...own, ...[...ACTS, ...(st.extra || [])].filter(a => on(st, a.id))], rest = active.filter(a => !pinned(a));
  for (const a of active) if (pinned(a)) put(a, pinned(a));
  const benched = a => a.own || st.pins[a.id] === "bench";
  const want = rest.filter(a => st.act[a.id] === 2 && !benched(a)).sort((a, b) => (st.rank ? st.rank[b.id] - st.rank[a.id] : 0) || valid(a).length - valid(b).length || b.h - a.h);
  for (const a of want) if (!place(a) && !bump(a)) missed.push({ a, why: why(a, valid(a), fl) });
  reserve.push(...rest.filter(benched));
  const left = rest.filter(a => st.act[a.id] === 1 && !benched(a)).sort((a, b) => b.h - a.h).filter(a => manual || !place(a, "empty"));
  for (const a of left) if (manual || !place(a, "near")) reserve.push(a);
  // Dinners: dragged ones first, then the chosen ones in order
  const nights = trip.days.filter(d => d !== "sun"), dinners = {}, taken = new Set();
  for (const f of FOOD) if (on(st, f.id) && pinned(f) && !dinners[pinned(f).slice(0, 3)]) { dinners[pinned(f).slice(0, 3)] = f; taken.add(f.id); }
  const byRank = (a, b) => st.rank ? st.rank[b.id] - st.rank[a.id] : 0;
  const pool = [...FOOD.filter(f => st.act[f.id] === 2).sort(byRank), ...(manual ? [] : FOOD.filter(f => st.act[f.id] === 1))];
  for (const n of nights) {
    if (dinners[n]) continue;
    const f = pool.find(f => !taken.has(f.id) && !blocked(f, n + "-e"));
    if (f) { dinners[n] = f; taken.add(f.id); }
  }
  for (const f of FOOD) if (st.act[f.id] === 2 && !taken.has(f.id)) missed.push({ a: f, why: "Der er ikke flere aftener" });
  // Order inside each slot: the user's own order when dragged, otherwise sunset, dinner, night
  const order = Object.keys(st.pins), auto = a => a.nights ? 1 : a.id === "rnat" ? 3 : ["boat", "cruz", "dusk"].includes(a.id) ? 0 : 2;
  for (const s of Object.values(slots)) {
    s.items = [...s.acts]; if (s.part === "e" && dinners[s.day]) s.items.push(dinners[s.day]);
    const pos = a => manual && pinned(a) ? order.indexOf(a.id) : 999;
    s.items.sort((x, y) => pos(x) - pos(y) || (s.part === "e" ? (s.lateOnly ? (y.nights ? 1 : 0) - (x.nights ? 1 : 0) : auto(x) - auto(y)) : (y.area === "river") - (x.area === "river")));
    const night = s.items.findIndex(x => x.id === "rnat"), din = s.items.findIndex(x => x.nights);
    if (night >= 0 && din > night) s.items.splice(din, 0, ...s.items.splice(night, 1)); // the night bath opens at 22, after dinner
    s.tight = used(s) > s.full + .5 && !s.closed;
  }
  return { trip, fl, chosen, slots, missed, reserve, dinners, blocked, manual };
}

// Moves one item. Everything else is locked where it is, so nothing jumps around. Returns an error text or "".
function moveItem(st, id, to, index) {
  const p = makePlan(st), all = [...ACTS, ...FOOD, ...(st.extra || []), ...ownActs(st)], a = all.find(x => x.id === id);
  if (to === "bench") { if (a.nights) return "Sæt stedet til Nej for at fjerne det fra planen"; }
  else { const no = p.blocked(a, to); if (no) return no; }
  const lay = {}; for (const s of Object.values(p.slots)) lay[s.key] = s.items.map(x => x.id);
  const from = Object.keys(lay).find(k => lay[k].includes(id)), fromAt = from ? lay[from].indexOf(id) : -1;
  if (from) lay[from].splice(fromAt, 1);
  if (to !== "bench") {
    const list = lay[to] = lay[to] || [], other = a.nights && from !== to && list.find(x => FOOD.some(f => f.id === x));
    if (other) { // one dinner per evening: swap
      const o = FOOD.find(f => f.id === other);
      if (from && p.blocked(o, from)) return p.blocked(o, from);
      list.splice(list.indexOf(other), 1); if (from) lay[from].splice(fromAt, 0, other);
    }
    const at = index == null ? list.length : Math.min(index - (from === to && fromAt < index ? 1 : 0), list.length);
    list.splice(at, 0, id);
  }
  const pins = {};
  for (const [k, ids] of Object.entries(lay)) for (const x of ids) pins[x] = k;
  for (const [x, k] of Object.entries(st.pins)) if (!pins[x] && (k === "bench" || x[0] === "x")) pins[x] = k;
  if (to === "bench") pins[id] = "bench";
  st.pins = pins; return "";
}

function why(a, v, fl) {
  if (v.length) return "Dagene er fulde. Sæt noget andet til Nej";
  if (a.slots.every(k => k.startsWith("sun"))) return "Kræver et senere fly hjem end kl. " + fl.back[1];
  return "Passer ikke med jeres flytider";
}

function budget(st, plan) {
  const hotel = HOTELS.find(h => h.id === st.hotel), acts = Object.values(plan.slots).flatMap(s => s.acts);
  const b = { flight: plan.chosen ? plan.fl.total / 4 : 0, hotel: hotel ? hotel.price[plan.trip.id] / 4 : 0, acts: acts.reduce((n, a) => n + (a.price || 0), 0),
    food: st.food * (plan.trip.nights + (hrs(plan.fl.back[1]) > 15 ? .5 : 0)), bus: 100, unknown: acts.filter(a => a.price === null) };
  b.base = b.flight + b.hotel; b.total = b.base + b.acts + b.food + b.bus; return b;
}

const blank = () => ({ trip: "wed", flight: null, flight2: null, hotel: null, hotel2: null, food: 400, pre: false, pins: {}, own: [], act: Object.fromEntries([...ACTS, ...FOOD].map(a => [a.id, 3])) });
// Our suggested answers. Things we do not suggest stay unanswered.
const preset = () => ({ ...blank(), pre: true, flight: "w1", flight2: "w4", hotel: "d5", hotel2: "me", act: Object.fromEntries([...ACTS, ...FOOD].map(a => [a.id, a.s || 3])) });
// Has the user changed anything that switching suggestions on or off would overwrite? Own activities are always kept.
function edited(st) {
  const base = st.pre ? preset() : blank();
  return ["flight", "flight2", "hotel", "hotel2"].some(k => st[k] !== base[k]) || Object.keys(base.act).some(k => st.act[k] !== base.act[k]) || Object.keys(st.pins).some(k => k[0] !== "x");
}
function withPreset(st, turnOn) {
  return { ...(turnOn ? preset() : blank()), food: st.food, trip: turnOn ? "wed" : st.trip, own: st.own, pins: Object.fromEntries(Object.entries(st.pins).filter(([k]) => k[0] === "x")) };
}
// Sets first or second priority. Pressing the same one again clears it.
function prioritise(st, kind, id, n) {
  const one = kind, two = kind + "2", me = n === 1 ? one : two, other = n === 1 ? two : one;
  if (st[me] === id) st[me] = null; else { if (st[other] === id) st[other] = null; st[me] = id; }
}

// Share link, e.g. #q=wed.w1.w4.d5.me.400.1.slot2parl3...~slot@fri-m&o=[["x1","Title","Note"]]. "-" = not chosen. Old links start with p=.
const encode = s => "q=" + [s.trip, s.flight || "-", s.flight2 || "-", s.hotel || "-", s.hotel2 || "-", s.food, s.pre ? 1 : 0].join(".") + "." + Object.entries(s.act).map(([k, v]) => k.length === 3 ? k + "_" + v : k + v).join("")
  + Object.entries(s.pins).map(([k, v]) => "~" + k + "@" + v).join("") + (s.own.length ? "&o=" + encodeURIComponent(JSON.stringify(s.own.map(o => [o.id, o.t, o.n]))).replace(/[()'*!]/g, c => "%" + c.charCodeAt(0).toString(16)) : "");
function decode(str) {
  let [main, extra] = (str || "").split("&o=");
  try { main = decodeURIComponent(main); } catch { return null; }
  const s = blank(), old = /^p=(wed|thu)\.(\w+)\.(\w+)\.(\d+)\.([\w]+)(~.*)?$/.exec(main);
  const now = /^q=(wed|thu)\.([\w-]+)\.([\w-]+)\.([\w-]+)\.([\w-]+)\.(\d+)\.([01])\.([\w]+)(~.*)?$/.exec(main);
  if (!old && !now) return null;
  const flight = id => FLIGHTS.some(f => f.id === id) ? id : null, hotel = id => HOTELS.some(h => h.id === id) ? id : null;
  let acts, pins;
  if (old) { s.trip = old[1]; s.flight = flight(old[2]); s.hotel = hotel(old[3]); s.food = +old[4]; acts = old[5]; pins = old[6]; }
  else { s.trip = now[1]; s.flight = flight(now[2]); s.flight2 = flight(now[3]); s.hotel = hotel(now[4]); s.hotel2 = hotel(now[5]); s.food = +now[6]; s.pre = now[7] === "1"; acts = now[8]; pins = now[9]; }
  if (s.flight2 === s.flight) s.flight2 = null; if (s.hotel2 === s.hotel) s.hotel2 = null;
  s.food = Math.min(2000, s.food);
  for (const c of acts.match(/.{5}/g) || []) { const k = c.slice(0, 4).replace("_", ""), v = +c[4]; if (k in s.act && v >= 0 && v <= 3) s.act[k] = v; }
  try {
    for (const [id, t, n] of JSON.parse(decodeURIComponent(extra || "[]")).slice(0, 40))
      if (/^x\d{1,4}$/.test(id) && t && !s.own.some(o => o.id === id)) s.own.push({ id, t: String(t).slice(0, 60), n: String(n || "").slice(0, 160) });
  } catch {}
  for (const p of (pins || "").split("~")) {
    const [k, v] = p.split("@"), a = ACTS.find(x => x.id === k), f = FOOD.find(x => x.id === k), o = s.own.find(x => x.id === k);
    const real = /^(wed|thu|fri|sat|sun)-[mae]$/.test(v);
    if (a && (a.slots.includes(v) || v === "bench") || f && real && v[4] === "e" && f.nights.includes(v.slice(0, 3)) || o && (real || v === "bench")) s.pins[k] = v;
  }
  return s;
}
// Plans saved by the first version contained our suggestions. If nothing was changed, start blank instead.
function openSaved(str) {
  const s = decode(str); if (!s || !/^p=/.test(str)) return s;
  const same = s.flight === "w1" && s.hotel === "d5" && s.food === 400 && !s.own.length && !Object.keys(s.pins).length && [...ACTS, ...FOOD].every(a => s.act[a.id] === a.s);
  return same ? null : s;
}
if (typeof module !== "undefined") module.exports = { makePlan, moveItem, budget, blank, preset, encode, decode };
