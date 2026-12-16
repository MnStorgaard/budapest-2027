// Pure planning logic: puts chosen activities and dinners into the trip. No DOM here, so it can be tested on its own.
const hrs = t => { const [h, m] = t.split(".").map(Number); return h + m / 60; };
const DAYN = { wed: "Onsdag 5.", thu: "Torsdag 6.", fri: "Fredag 7.", sat: "Lørdag 8.", sun: "Søndag 9." };
const PARTN = { m: "Formiddag", a: "Eftermiddag", e: "Aften" };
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

function makePlan(st) {
  const trip = TRIPS.find(t => t.id === st.trip), fl = FLIGHTS.find(f => f.id === st.flight);
  const slots = slotsFor(trip, fl), missed = [], reserve = [];
  const used = s => s.acts.reduce((n, a) => n + a.h, 0);
  const valid = a => a.slots.filter(k => slots[k] && slots[k].full + .01 >= a.h && (!slots[k].lateOnly || a.late));
  const pinned = a => st.pins[a.id] && valid(a).includes(st.pins[a.id]) ? st.pins[a.id] : null;
  const fits = (a, k) => used(slots[k]) + a.h <= (pinned(a) ? slots[k].full : slots[k].cap) + .01;
  const cost = (a, k) => {
    const s = slots[k], i = a.pref.indexOf(k), day = Object.values(slots).filter(x => x.day === s.day).flatMap(x => x.acts);
    return (i < 0 ? 3 : i) + (s.acts.length ? (s.acts.every(x => x.area === a.area || x.area === "river") ? 1.5 : 5) : 0)
      + day.filter(x => x.cat === a.cat).length * 1.5 - day.filter(x => x.area === a.area).length * .5;
  };
  const want = ACTS.filter(a => st.act[a.id] === 2), maybe = ACTS.filter(a => st.act[a.id] === 1);
  const rank = (a, b) => (pinned(b) ? 1 : 0) - (pinned(a) ? 1 : 0) || valid(a).length - valid(b).length || b.h - a.h;
  // "Maybe" items fill empty slots first, then short gaps next to something nearby
  const near = (a, k) => used(slots[k]) + a.h <= 3 && slots[k].part !== "e" && slots[k].acts.every(x => x.area === a.area || a.area === "river");
  const place = (a, mode) => {
    const p = pinned(a);
    const ks = (p ? [p] : valid(a)).filter(k => fits(a, k) && (p || !mode || !slots[k].acts.length || mode === "near" && near(a, k)));
    if (!ks.length) return false;
    ks.sort((x, y) => cost(a, x) - cost(a, y));
    slots[ks[0]].acts.push(a);
    if (a.id === "rnat") { // sleep in after the night bath
      const next = slots[trip.days[trip.days.indexOf(slots[ks[0]].day) + 1] + "-m"];
      if (next) next.cap = Math.min(next.cap, Math.max(2.5, used(next)));
    }
    return true;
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
  for (const a of [...want].sort(rank)) if (!place(a) && !bump(a)) missed.push({ a, why: why(a, valid(a), fl) });
  const big = (a, b) => (pinned(b) ? 1 : 0) - (pinned(a) ? 1 : 0) || b.h - a.h;
  const left = [...maybe].sort(big).filter(a => !place(a, "empty"));
  for (const a of left) if (!place(a, "near")) reserve.push(a);
  // Evening order: the night bath is always last
  for (const s of Object.values(slots)) s.acts.sort((x, y) => (x.id === "rnat") - (y.id === "rnat") || (y.area === "river") - (x.area === "river"));
  // Dinners
  const nights = trip.days.filter(d => d !== "sun"), dinners = {}, taken = new Set();
  const pool = [...FOOD.filter(f => st.act[f.id] === 2), ...FOOD.filter(f => st.act[f.id] === 1)];
  for (const n of nights) {
    const late = slots[n + "-e"] && slots[n + "-e"].lateOnly;
    const f = pool.find(f => !taken.has(f.id) && f.nights.includes(n) && (!late || f.late));
    if (f) { dinners[n] = f; taken.add(f.id); }
  }
  for (const f of FOOD) if (st.act[f.id] === 2 && !taken.has(f.id)) missed.push({ a: f, why: "Der er ikke flere aftener" });
  return { trip, fl, slots, missed, reserve, dinners, valid };
}

function why(a, v, fl) {
  if (v.length) return "Dagene er fulde. Sæt noget andet til Nej";
  if (a.slots.every(k => k.startsWith("sun"))) return "Kræver et senere fly hjem end kl. " + fl.back[1];
  return "Passer ikke med jeres flytider";
}

function budget(st, plan) {
  const hotel = HOTELS.find(h => h.id === st.hotel), acts = Object.values(plan.slots).flatMap(s => s.acts);
  const b = { flight: plan.fl.total / 4, hotel: hotel.price[st.trip] / 4, acts: acts.reduce((n, a) => n + (a.price || 0), 0),
    food: st.food * (plan.trip.nights + (hrs(plan.fl.back[1]) > 15 ? .5 : 0)), bus: 100, unknown: acts.filter(a => a.price === null) };
  b.base = b.flight + b.hotel; b.total = b.base + b.acts + b.food + b.bus; return b;
}

const defaults = () => ({ trip: "wed", flight: "w1", hotel: "d5", food: 400, pins: {}, act: Object.fromEntries([...ACTS, ...FOOD].map(a => [a.id, a.s])) });
// Share link, e.g. #p=wed.w1.d5.400.slot2parl2...~slot@fri-m
const encode = s => "p=" + [s.trip, s.flight, s.hotel, s.food].join(".") + "." + Object.entries(s.act).map(([k, v]) => k.length === 3 ? k + "_" + v : k + v).join("")
  + (Object.keys(s.pins).length ? "~" + Object.entries(s.pins).map(([k, v]) => k + "@" + v).join("~") : "");
function decode(str) {
  const m = /^p=(wed|thu)\.(\w+)\.(\w+)\.(\d+)\.([\w]+)(~.*)?$/.exec(str || ""); if (!m) return null;
  const s = defaults();
  s.trip = m[1];
  s.flight = FLIGHTS.some(f => f.id === m[2] && f.trip === m[1]) ? m[2] : FLIGHTS.find(f => f.trip === m[1]).id;
  if (HOTELS.some(h => h.id === m[3])) s.hotel = m[3];
  s.food = Math.min(2000, +m[4]);
  for (const c of m[5].match(/.{5}/g) || []) { const k = c.slice(0, 4).replace("_", ""), v = +c[4]; if (k in s.act && v >= 0 && v <= 2) s.act[k] = v; }
  for (const p of (m[6] || "").split("~")) { const [k, v] = p.split("@"), a = ACTS.find(x => x.id === k); if (a && a.slots.includes(v)) s.pins[k] = v; }
  return s;
}
if (typeof module !== "undefined") module.exports = { makePlan, budget, defaults, encode, decode };
