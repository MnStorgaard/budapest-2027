// Turns everyone's answers into one shared plan. Pure logic, no DOM and no network.
// Favourite / "Med" = 2 points, second priority / "Måske" = 1 point, "Nej" or no answer = 0.
const ONE_OF = [["rnat", "rdag"], ["boat", "cruz"]]; // alternatives to each other: only the highest ranked goes in
const SLOT = /^(wed|thu|fri|sat|sun)-[mae]$/;
const text = (v, n) => String(v == null ? "" : v).slice(0, n);

// Other people's data is never trusted: keep only known ids and values
function cleanPlan(p) {
  const s = blank(), o = p && typeof p === "object" ? p : {}, has = (l, id) => l.some(x => x.id === id) ? id : null;
  if (o.trip === "thu") s.trip = "thu";
  s.flight = has(FLIGHTS, o.flight); s.flight2 = has(FLIGHTS, o.flight2); s.hotel = has(HOTELS, o.hotel); s.hotel2 = has(HOTELS, o.hotel2);
  if (s.flight2 === s.flight) s.flight2 = null; if (s.hotel2 === s.hotel) s.hotel2 = null;
  s.food = Math.min(2000, Math.max(0, Number(o.food) || 400)); s.pre = o.pre === true;
  for (const k in s.act) if (o.act && [0, 1, 2, 3].includes(o.act[k])) s.act[k] = o.act[k];
  s.own = cleanOwn(o.own).map(({ id, t, n }) => ({ id, t, n }));
  s.pins = cleanPins(o.pins, s.own);
  s.props = {}; for (const [k, v] of Object.entries(o.props || {}).slice(0, 200)) if (/^[0-9a-f]{8}x\d{1,4}$/.test(k) && [0, 1, 2].includes(v)) s.props[k] = v;
  return s;
}
const cleanOwn = list => (Array.isArray(list) ? list : []).slice(0, 40).filter(o => o && /^x\d{1,4}$/.test(o.id) && o.t).map(o => ({ id: o.id, t: text(o.t, 60), n: text(o.n, 160), s: SLOT.test(o.s) ? o.s : "" }));
function cleanPins(pins, extra) {
  const out = {};
  for (const [k, v] of Object.entries(pins && typeof pins === "object" ? pins : {})) {
    const a = ACTS.find(x => x.id === k), f = FOOD.find(x => x.id === k), o = extra.some(x => x.id === k);
    if (v === "bench" && (a || o) || SLOT.test(v) && (a && a.slots.includes(v) || f && v[4] === "e" && f.nights.includes(v.slice(0, 3)) || o)) out[k] = v;
  }
  return out;
}
const planOf = (st, props) => ({ trip: st.trip, flight: st.flight, flight2: st.flight2, hotel: st.hotel, hotel2: st.hotel2, food: st.food, pre: st.pre, act: st.act, pins: st.pins, props, own: st.own.map(o => ({ ...o, s: SLOT.test(st.pins[o.id]) ? st.pins[o.id] : "" })) });

// state = what the database returned. Returns the shared plan plus how every decision was made.
function combine(state) {
  const voters = state.members.filter(m => m.ready && m.plan).map(m => ({ id: m.id, name: text(m.name, 24), plan: cleanPlan(m.plan), ballots: m.ballots || {} }));
  const waiting = state.members.filter(m => !m.ready).map(m => text(m.name, 24)), everyone = !waiting.length;

  // votes: voter -> [[option, points]]
  const decide = (topic, options, votes, price) => {
    const list = options.map(id => ({ id, pts: 0, favs: 0, who: [] }));
    for (const v of voters) for (const [id, p] of votes(v)) { const o = list.find(x => x.id === id); if (o) { o.pts += p; if (p === 2) o.favs++; o.who.push({ name: v.name, p }); } }
    list.sort((a, b) => b.pts - a.pts || b.favs - a.favs || price(a.id) - price(b.id));
    const top = list[0], tied = top.pts ? list.filter(o => o.pts === top.pts && o.favs === top.favs) : [];
    const r = { topic, list, winner: top.id, status: "none", tied: [] };
    if (!top.pts) return r;
    if (tied.length === 1) { r.status = top.favs === voters.length ? "agreed" : "majority"; return r; }
    const ids = tied.map(o => o.id), key = topic + ":" + [...ids].sort().join("|"), host = (state.decisions || {})[key];
    r.tied = ids; r.key = key; r.count = Object.fromEntries(ids.map(id => [id, voters.filter(v => v.ballots[key] === id).map(v => v.name)]));
    r.missing = voters.filter(v => !ids.includes(v.ballots[key])).map(v => v.name);
    if (ids.includes(host)) { r.winner = host; r.status = "host"; return r; }
    const c = [...ids].sort((a, b) => r.count[b].length - r.count[a].length);
    if (r.count[c[0]].length > r.count[c[1]].length + r.missing.length) { r.winner = c[0]; r.status = "runoff"; return r; }
    r.status = everyone ? "tie" : "early"; r.open = !r.missing.length; return r;
  };
  const tripOf = id => (FLIGHTS.find(f => f.id === id) || {}).trip, two = k => v => [[v.plan[k], 2], [v.plan[k + "2"], 1]];
  const trip = decide("days", TRIPS.map(t => t.id), v => { const s = {}; for (const [id, p] of two("flight")(v)) if (tripOf(id)) s[tripOf(id)] = Math.max(s[tripOf(id)] || 0, p); return Object.entries(s); }, id => cheapest(id).total);
  const flight = decide("flight", FLIGHTS.filter(f => f.trip === trip.winner).map(f => f.id), two("flight"), id => FLIGHTS.find(f => f.id === id).total);
  const hotel = decide("hotel", HOTELS.map(h => h.id), two("hotel"), id => HOTELS.find(h => h.id === id).price[trip.winner]);

  // Own activities become proposals that everybody can vote on. The person behind it counts as "Med".
  const extra = proposals(state).filter(x => state.members.find(m => m.id === x.by).ready);
  const st = { ...blank(), trip: trip.winner, flight: flight.winner, hotel: hotel.winner, extra, rank: {}, votes: {} };
  st.food = voters.length ? Math.round(voters.reduce((n, v) => n + v.plan.food, 0) / voters.length / 50) * 50 : 400;
  for (const a of [...ACTS, ...FOOD, ...extra]) {
    const r = { pts: 0, yes: [], maybe: [], no: [] };
    for (const v of voters) { const x = a.by ? (a.by === v.id ? 2 : v.plan.props[a.id]) : v.plan.act[a.id]; if (x === 2) { r.pts += 2; r.yes.push(v.name); } else if (x === 1) { r.pts++; r.maybe.push(v.name); } else if (x === 0) r.no.push(v.name); }
    st.votes[a.id] = r; st.rank[a.id] = r.pts * 100 + r.yes.length * 10 - r.no.length;
    const against = r.no.length > r.yes.length + r.maybe.length;
    st.act[a.id] = against || !r.pts ? 3 : r.pts >= 2 ? 2 : 1;
  }
  st.pins = cleanPins(state.layout, extra);
  for (const [a, b] of ONE_OF) if (on(st, a) && on(st, b)) { const lose = st.rank[a] >= st.rank[b] ? b : a; if (!st.pins[lose]) st.pins[lose] = "bench"; }
  return { st, trip, flight, hotel, voters, waiting, everyone };
}
function proposals(state) {
  return state.members.flatMap(m => cleanOwn(m.own).map(o => ({ id: text(m.id, 8) + o.id, by: m.id, byName: text(m.name, 24), name: o.t, note: o.n, cat: "own", area: "own", h: 1, price: 0, late: 1, slots: ["wed", "thu", "fri", "sat", "sun"].flatMap(d => [..."mae"].map(p => d + "-" + p)), pref: o.s ? [o.s] : [] })));
}
