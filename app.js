// Rendering and interaction
const $ = id => document.getElementById(id);
const kr = n => Math.round(n).toLocaleString("da-DK") + " kr.";
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const link = (url, label) => `<a href="${url}" target="_blank" rel="noopener">${label}</a>`;
const fromLink = decode(location.hash.slice(1));
let more = false;
let st = fromLink || openSaved(store.get("plan")) || blank(), filter = "all";
$("shared").hidden = !fromLink;

const pressed = b => `aria-pressed="${!!b}"`;
// 1 = favourite, 2 = second priority
const prio = (kind, id, name, one, two) => [1, 2].map(n => `<button class="prio" data-prio="${kind}" data-id="${id}" data-n="${n}" aria-label="${n === 1 ? "Favorit" : "2. prioritet"}: ${name}" ${pressed(st[kind + (n === 2 ? "2" : "")] === id)}>${n === 1 ? one : two}</button>`).join("");

function renderTrip() {
  const hotel = HOTELS.find(h => h.id === st.hotel) || HOTELS.reduce((a, b) => a.price.wed <= b.price.wed ? a : b);
  const from = t => (cheapest(t.id).total + hotel.price[t.id]) / 4, has = (id, t) => (FLIGHTS.find(f => f.id === id) || {}).trip === t;
  $("trips").innerHTML = TRIPS.map(t => `<button class="trip" data-trip="${t.id}" ${pressed(t.id === st.trip)}><img src="${t.img}" alt=""><span class="body"><span><span class="tag">${t.tag}</span>${has(st.flight, t.id) ? ` <span class="tag mine">Din favorit</span>` : ""}${has(st.flight2, t.id) ? ` <span class="tag mine">Din 2. prioritet</span>` : ""}</span><span class="t">${t.title}</span><span>${t.date} · ${t.nights} nætter</span><span>${t.text}</span><span class="price">fra ${kr(from(t))}</span><small>pr. person for fly og ${hotel.name}</small></span></button>`).join("");
  const diff = from(TRIPS[1]) - from(TRIPS[0]);
  $("compare").textContent = diff > 0 ? `Onsdag giver en nat mere og er alligevel ${kr(diff)} billigere pr. person, fordi morgenflyet på helligdagen er dyrt.` : `Onsdag giver en nat mere og koster ${kr(-diff)} ekstra pr. person.`;
  $("flighthead").textContent = "Fly " + (st.trip === "wed" ? "onsdag" : "torsdag") + " til søndag";
  const leg = (day, [airline, dep, arr]) => `<span class="leg"><b>${day} ${dep}–${arr}</b> ${airline}</span>`;
  $("flights").innerHTML = FLIGHTS.filter(f => f.trip === st.trip).map(f => { const d = f.trip === "wed" ? "Ons" : "Tor"; return `<div class="flight" data-rank="${st.flight === f.id ? 1 : st.flight2 === f.id ? 2 : 0}">${leg(d, f.out)}${leg("Søn", f.back)}<i>${f.note || ""}</i><b class="fp">${kr(f.total / 4)}</b><span class="prios" role="group">${prio("flight", f.id, `${d} ${f.out[1]} ${f.out[0]}, hjem ${f.back[1]} ${f.back[0]}`, "1", "2")}</span></div>`; }).join("");
  const iso = TRIPS.find(t => t.id === st.trip).iso;
  $("momondo").href = `https://www.momondo.dk/flight-search/CPH-BUD/${iso}/2027-05-09/4adults?sort=price_a&fs=stops%3D0%3Bcfc%3D1`;
}

let stay = "flat"; // which kind of accommodation is on screen: "flat" (Airbnb) or "hotel"
function renderHotels() {
  const t = planTrip(st), flats = stay === "flat", pic = (src, alt) => `<div class="photo"><img src="${src}" alt="${alt}" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()"></div>`;
  const dates = `${t.iso}`, map = h => link("https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(h.q), "Kort");
  const price = h => `<p class="price">${kr(h.price[t.id] / 4)}</p><p class="fine">pr. person for ${t.nights} nætter · ${kr(h.price[t.id] / 4 / t.nights)} pr. nat</p><div class="prios" role="group">${prio("hotel", h.id, h.name, "Favorit", "2. prioritet")}</div>`;
  const flat = h => `${pic(h.img, h.title)}<div class="hh"><h3>${h.title}</h3>${h.tag ? `<span class="tag">${h.tag}</span>` : ""}</div><p class="fine">${h.dist} fra Deák tér · hele lejligheden</p><p>${h.text}</p>
    <ul class="facts"><li><span role="img" aria-label="${h.score} ud af 5 stjerner"><span class="star">★</span> <b>${h.score}/5</b></span> · ${h.reviews} omtaler</li><li class="yes">4 soveværelser, ${h.baths} bade</li><li class="${h.until ? "yes" : "no"}">${h.until ? "Gratis afbestilling til " + h.until : "Kun delvis refusion efter 24 timer"}</li></ul>
    ${price(h)}<p class="links">${link(`https://www.airbnb.dk/rooms/${h.room}?check_in=${dates}&check_out=2027-05-09&adults=4`, "Airbnb")} ${map(h)}</p>`;
  const hotel = h => `${pic(h.img, h.name + ": " + h.alt)}<div class="hh"><h3>${h.name}</h3>${h.tag ? `<span class="tag">${h.tag}</span>` : ""}</div><p class="fine">${h.area}</p><p>${h.text}</p>
    <ul class="facts"><li><span role="img" aria-label="${h.stars} ud af 5 stjerner"><span class="star">★</span> <b>${h.stars}/5</b></span> · <b>${h.score}</b> på Booking</li><li class="${h.food ? "yes" : "no"}">${h.food ? "Morgenmad med" : "Uden morgenmad"}</li><li class="${h.cancel ? "yes" : "no"}">${h.cancel ? "Gratis afbestilling" : "Kan ikke refunderes"}</li></ul>
    ${price(h)}<p class="links">${link(`https://www.booking.com/hotel/hu/${h.slug}.da.html?checkin=${dates}&checkout=2027-05-09&group_adults=4&no_rooms=4&selected_currency=DKK`, "Booking")} ${map(h)} ${link(h.web, "Web")}</p>`;
  $("hotels").innerHTML = HOTELS.filter(h => !!h.flat === flats).map(h => `<article class="hotelcard" data-rank="${st.hotel === h.id ? 1 : st.hotel2 === h.id ? 2 : 0}">${flats ? flat(h) : hotel(h)}</article>`).join("");
  document.querySelectorAll("[data-stay]").forEach(b => b.setAttribute("aria-pressed", b.dataset.stay === stay));
  $("stayintro").textContent = flats ? "En hel lejlighed med et soveværelse til hver. Alle ligger højst 900 meter fra Deák tér. Set på Airbnb 16. december 2026." : "Et værelse til hver. Priserne gælder jeres datoer og er set på Booking 16. december 2026.";
  $("staynote").textContent = flats ? "Prisen er for hele lejligheden delt med fire. I 7. distrikt skal boligforeningen godkende udlejningen senest 30. juni 2027, altså efter jeres tur. Spørg alligevel værten om registreringsnummer og godkendelse, før I betaler." : "Nogle priser kræver gratis login på Booking. Danubius er også set til 14.918 kr. for fire nætter, hvis I betaler på forhånd og kun kan få en del af pengene tilbage.";
  // A choice on the other tab should not be forgotten
  const away = [["hotel", "Din favorit"], ["hotel2", "Din 2. prioritet"]].map(([k, l]) => [HOTELS.find(h => h.id === st[k]), l]).filter(([h]) => h && !!h.flat !== flats);
  $("stayaway").hidden = !away.length; $("stayaway").textContent = away.map(([h, l]) => `${l} er ${h.name}`).join(", ") + ` (under ${flats ? "Hotel" : "Airbnb"}).`;
}

const choice = a => `<div class="choice" role="group" aria-label="${a.name}">${[[2, "Med"], [1, "Måske"], [0, "Nej"]].map(([v, l]) => `<button data-act="${a.id}" data-v="${v}" ${pressed(st.act[a.id] === v)}>${l}</button>`).join("")}</div>`;
function renderActs() {
  const fs = [["all", "Alle"], ...Object.entries(CATS), ["rain", "Regnvejr"], ["free", "Gratis"], ["in", "Valgt"]];
  $("filters").innerHTML = fs.map(([k, l]) => `<button data-filter="${k}" ${pressed(filter === k)}>${l}</button>`).join("");
  const show = a => filter === "all" || a.cat === filter || filter === "rain" && a.rain || filter === "free" && a.price === 0 || filter === "in" && on(st, a.id);
  const extra = a => filter === "all" && !more && a.s === 0 && !on(st, a.id);
  const hidden = ACTS.filter(extra).length, list = ACTS.filter(a => show(a) && !extra(a));
  $("more").hidden = !hidden; $("more").textContent = `Vis ${hidden} flere forslag`;
  $("acts").innerHTML = list.map(a => `<article class="card" data-s="${st.act[a.id]}" id="a-${a.id}"><p class="meta"><span class="cat ${a.cat}">${CATS[a.cat]}</span><span>${a.price === null ? "Pris ukendt" : a.price ? "ca. " + a.price + " kr." : "Gratis"} · ${String(a.h).replace(".", ",")} t.</span></p><h3>${a.name}</h3><p>${a.text}</p><p class="fine">${a.fact}${a.url ? " " + link(a.url, "Kilde") : ""}</p>${choice(a)}</article>`).join("") || "<p>Ingen oplevelser passer på filteret. Vælg Alle for at se dem igen.</p>";
}
const renderFood = () => $("food").innerHTML = FOOD.map(f => `<article class="card" data-s="${st.act[f.id]}" id="a-${f.id}"><h3>${f.name}</h3><p>${f.text}</p><p class="fine">${f.fact} ${link("https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(f.name + " Budapest"), "Kort")}</p>${choice(f)}</article>`).join("");

const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
// One draggable box. Own activities contain user text, so everything is escaped.
const box = a => {
  const s = shown(), ours = view === "ours", v = ours && s.votes[a.id], can = !ours || isHost();
  const about = v ? `<small>${v.pts} point · ${esc(names([...v.yes, ...v.maybe]))}</small>${a.note ? `<i>${esc(a.note)}</i>` : ""}${v.no.length ? `<small class="nay">Nej fra ${esc(names(v.no))}</small>` : ""}`
    : a.own ? (a.note ? `<i>${esc(a.note)}</i>` : "") : `<small>${a.nights ? "Aftensmad" : a.id === "rnat" ? "Fra kl. 22" : CATS[a.cat]}${s.act[a.id] === 1 ? " · måske" : ""}</small>`;
  return `<div class="box ${a.nights ? "dinner" : a.cat} ${can ? "" : "fixed"}" data-box="${a.id}" ${can ? `tabindex="0" aria-describedby="draghelp"` : ""} role="group" aria-label="${esc(a.name)}"><span class="grip" aria-hidden="true"></span><span class="bt"><b>${esc(a.name)}</b>${about}</span>${!ours && a.own ? `<button class="mini" data-edit="${a.id}" aria-label="Ret ${esc(a.name)}">Ret</button>` : ""}${ours ? "" : `<button class="mini x" data-drop="${a.id}" aria-label="Fjern ${esc(a.name)} fra planen">×</button>`}</div>`;
};
function renderPlan() {
  const st = shown(), ours = view === "ours"; if (ours && !shared) return;
  const p = makePlan(st), b = budget(st, p), hotel = HOTELS.find(h => h.id === st.hotel), acts = Object.values(p.slots).flatMap(s => s.acts);
  const leave = clock(hrs(p.fl.back[1]) - 2.67);
  const n = acts.length === 1 ? "1 aktivitet" : acts.length + " aktiviteter", empty = !Object.values(p.slots).some(s => s.items.length);
  $("planintro").textContent = [p.trip.date, hotel ? hotel.name : "", n].filter(Boolean).join(" · ");
  $("emptyplan").hidden = !empty || ours;
  $("plantitle").innerHTML = ours ? "Vores <em>plan</em>" : grp ? "Min <em>plan</em>" : "Jeres <em>plan</em>";
  $("draghelp").hidden = ours && !isHost();
  if (!ours) { $("presetbtn").textContent = st.pre ? "Fjern forvalgte" : "Vis forvalgte"; $("presetbtn").setAttribute("aria-pressed", st.pre);
  $("presettext").textContent = st.pre ? "Du ser vores forslag. Ret det, du er uenig i." : "Du starter på en frisk. Vil du hellere rette i et færdigt forslag, så vis vores forvalgte."; }
  $("warn").innerHTML = p.missed.length && !ours ? `<div class="warn"><b>Det her er der ikke plads til:</b><ul>${p.missed.map(m => `<li><b>${m.a.name}.</b> ${m.why}.</li>`).join("")}</ul></div>` : "";
  const zones = (d, part) => {
    const k = d + "-" + part, s = p.slots[k]; if (!s) return "";
    return `<div class="zone" data-slot="${k}"><h4>${PARTN[part]}${s.tight ? ` <em>Tæt program</em>` : ""}</h4>${s.items.map(box).join("") || `<p class="empty">Fri tid</p>`}</div>`;
  };
  $("days").innerHTML = p.trip.days.map((d, i) => {
    const land = i ? "" : !p.chosen ? `<p class="travel"><b>Ankomst</b>Vælg et fly for at se tiderne.</p>` : `<p class="travel"><b>Land kl. ${p.fl.out[2]}</b>Ved hotellet ca. kl. ${clock(hrs(p.fl.out[2]) + 1.5)} med bus 100E.</p>`;
    const home = d !== "sun" ? "" : !p.chosen ? `<p class="travel"><b>Hjemrejse</b>Vælg et fly for at se tiderne.</p>` : `<p class="travel"><b>Tag til lufthavnen ca. kl. ${leave}</b>Flyet går kl. ${p.fl.back[1]}, hjemme kl. ${p.fl.back[2]}.</p>`;
    const closed = k => p.slots[k] && p.slots[k].closed, html = { m: zones(d, "m"), a: zones(d, "a"), e: zones(d, "e") };
    // Arrival and departure sit between what happens before and after them
    const body = !i ? "mae".split("").filter(x => closed(d + "-" + x)).map(x => html[x]).join("") + land + "mae".split("").filter(x => !closed(d + "-" + x)).map(x => html[x]).join("")
      : home ? html.m + (closed(d + "-a") ? "" : html.a) + home + (closed(d + "-a") ? html.a : "") + html.e : html.m + html.a + html.e;
    return `<article class="day"><h3>${DAYN[d]} maj</h3>${body}</article>`;
  }).join("");
  const bench = [...p.missed.filter(m => ours || !m.a.nights).map(m => m.a), ...p.reserve];
  $("bench").innerHTML = `<h3>Reservebænk</h3>${bench.map(box).join("") || `<p class="empty">Træk noget herned, hvis I er i tvivl.</p>`}`;
  $("auto").hidden = !p.manual || ours && !isHost(); $("foodrate").disabled = ours;
  $("foodrate").value = st.food; $("foodout").textContent = kr(st.food);
  const row = (l, v, n) => `<div class="line"><span>${l}${n ? `<small>${n}</small>` : ""}</span><b>${kr(v)}</b></div>`;
  const pick = (l, id) => `<div class="line"><span>${l}</span><a href="#${id}">Vælg ${l.toLowerCase()}</a></div>`;
  const lacks = [p.chosen ? "" : "fly", hotel ? "" : "overnatning"].filter(Boolean).join(" og ");
  $("ticket").innerHTML = `<p class="route">CPH → BUD</p>${p.chosen ? row("Fly", b.flight, p.fl.out[0] + (p.fl.back[0] !== p.fl.out[0] ? " / " + p.fl.back[0] : "")) : pick("Fly", "rejse")}${hotel ? row("Overnatning", b.hotel, hotel.name + ", " + p.trip.nights + " nætter") : pick("Overnatning", "hotel")}${row("Oplevelser i planen", b.acts, b.unknown.length ? "Uden " + b.unknown.map(a => a.name).join(", ") : "")}${row("Mad og drikke", b.food, "Skøn")}${row("Lufthavnsbus", b.bus, "Tur/retur")}<div class="total"><span>Pr. person${lacks ? `<small>Uden ${lacks}</small>` : ""}</span><b>${kr(b.total)}</b></div><p class="fine">${ours ? "Maden er gennemsnittet af jeres budgetter. " : ""}For alle fire: ${kr(b.total * 4)} Uden bybilletter, indtjekket bagage og sædevalg.</p>`;
  $("barprice").textContent = lacks === "fly og overnatning" && !acts.length ? (grp ? "Min plan er tom" : "Din plan er tom") : kr(b.total); $("barinfo").textContent = lacks === "fly og overnatning" && !acts.length ? "" : ` pr. person${lacks ? " uden " + lacks : ""} · ${n}`;
  // To-do list
  const todo = [...(p.chosen ? [["Nu", "fly", `Fly: ${p.fl.out[0]}${p.fl.back[0] !== p.fl.out[0] ? " ud og " + p.fl.back[0] + " hjem" : " begge veje"}, ${kr(p.fl.total)} for fire`]] : []), ...(hotel ? [["Nu", "hotel-" + hotel.id, hotel.flat ? `${hotel.name}: hele lejligheden, ${kr(hotel.price[p.trip.id])} for fire${hotel.until ? ` (gratis afbestilling til ${hotel.until})` : " (kun delvis refusion)"}` : `Hotel: fire værelser på ${hotel.name}${hotel.cancel ? " (gratis afbestilling)" : " (kan ikke refunderes)"}`]] : []),
    ...acts.filter(a => a.book).map(a => [a.book[0], a.id, a.book[1]]), ...Object.entries(p.dinners).filter(([, f]) => f.book).map(([d, f]) => ["3–4 uger før", f.id, `Bord til fire: ${f.name}, ${DAYN[d].toLowerCase()} maj`]), ["April", "hours", "Tjek åbningstider igen for alt i planen"]];
  const order = ["Nu", "Start af april", "April", "4–6 uger før", "3–4 uger før", "2–3 uger før", "2 uger før", "1 uge før"];
  const done = new Set((store.get("done") || "").split(","));
  $("todo").innerHTML = todo.sort((x, y) => order.indexOf(x[0]) - order.indexOf(y[0])).map(([w, id, t]) => `<li><label><input type="checkbox" data-done="${id}" ${done.has(id) ? "checked" : ""}><span><small>${w}</small>${t}</span></label></li>`).join("");
  $("sharelink").hidden = true; $("sharemsg").textContent = "";
  if (!ours) { store.set("plan", encode(st)); queueSave(); }
}
function all() { renderTrip(); renderHotels(); renderActs(); renderFood(); renderPlan(); }

// Keep keyboard focus on the same control after a re-render
function refocus(sel) { const el = document.querySelector(sel); if (el) el.focus({ preventScroll: true }); }
document.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if (locked(d, b)) return; if (isGroupButton(d)) { groupClick(b, d); return; }
  if (d.trip) { st.trip = d.trip; renderTrip(); renderHotels(); renderPlan(); refocus(`[data-trip=${d.trip}]`); }
  else if (d.prio) { prioritise(st, d.prio, d.id, +d.n); renderTrip(); renderHotels(); renderPlan(); refocus(`[data-prio=${d.prio}][data-id=${d.id}][data-n="${d.n}"]`); }
  else if (d.preset !== undefined) { if (edited(st)) { $("confirmtext").textContent = st.pre ? "Du har ændret i forslaget. Fjerner du det nu, forsvinder dine ændringer også." : "Du har allerede valgt noget selv. Vores forslag overskriver dine valg af fly, overnatning, oplevelser og mad."; $("overwrite").textContent = st.pre ? "Fjern alt" : "Overskriv mine valg"; $("confirm").showModal(); } else togglePreset(); }
  else if (b.id === "overwrite") { $("confirm").close(); togglePreset(); }
  else if (b.id === "keepmine") $("confirm").close();
  else if (d.stay) { stay = d.stay; renderHotels(); }
  else if (d.filter) { filter = d.filter; renderActs(); refocus(`[data-filter=${d.filter}]`); }
  else if (d.act) {
    const v = st.act[d.act] === +d.v ? 3 : +d.v; st.act[d.act] = v; // pressing the same answer again clears it
    if (!on(st, d.act) || v === 2 && st.pins[d.act] === "bench") delete st.pins[d.act];
    const c = $("a-" + d.act); c.dataset.s = v; c.querySelectorAll("[data-act]").forEach(x => x.setAttribute("aria-pressed", +x.dataset.v === v)); renderPlan();
  }
  else if (b.id === "more") { more = true; renderActs(); }
  else if (b.id === "share") share();
  else if (b.id === "auto" && view === "ours") saveLayout({});
  else if (b.id === "auto") { keepUndo(); for (const k in st.pins) if (k[0] !== "x") delete st.pins[k]; renderPlan(); say("Planen er lagt automatisk igen.", true); }
  else if (d.undo !== undefined) { st = decode(undo); all(); say("Fortrudt."); }
  else if (d.drop) {
    keepUndo(); const own = st.own.find(o => o.id === d.drop), name = own ? own.t : [...ACTS, ...FOOD].find(x => x.id === d.drop).name;
    // Lock the rest first, so removing one box does not reshuffle the others
    const p = makePlan(st), where = Object.values(p.slots).find(s => s.items.some(x => x.id === d.drop));
    if (where) moveItem(st, d.drop, where.key, where.items.findIndex(x => x.id === d.drop));
    if (own) st.own = st.own.filter(o => o !== own); else st.act[d.drop] = 0;
    delete st.pins[d.drop]; renderActs(); renderFood(); renderPlan(); say(name + " er fjernet fra planen.", true);
  }
  else if (b.id === "add") openDialog();
  else if (d.edit) openDialog(d.edit);
  else if (b.id === "cancel") $("dialog").close();
  else if (b.id === "mine") { st = blank(); $("shared").hidden = true; history.replaceState(null, "", location.pathname); all(); }
});
document.addEventListener("change", e => {
  const d = e.target.dataset;
  if (d.done) store.set("done", [...document.querySelectorAll("[data-done]:checked")].map(x => x.dataset.done).join(","));
});
$("foodrate").addEventListener("input", e => { if (view === "ours") return; st.food = +e.target.value; renderPlan(); });
let undo = "";
const keepUndo = () => { undo = encode(st); };
const say = (text, canUndo) => { $("say").textContent = text; $("undo").hidden = !canUndo; $("presetmsg").hidden = true; };
function togglePreset() {
  keepUndo(); st = withPreset(st, !st.pre); all(); say(st.pre ? "Forvalgte er vist." : "Forvalgte er fjernet.", true);
  $("presetmsg").hidden = false; $("presetsay").textContent = st.pre ? "Forslaget er lagt ind." : "Forslaget er fjernet.";
}

// Add or edit an own activity
let editing = null;
function openDialog(id) {
  editing = st.own.find(o => o.id === id) || null;
  const trip = planTrip(st), at = editing && st.pins[id] !== "bench" && st.pins[id] || "fri-a", f = $("ownform");
  f.day.innerHTML = trip.days.map(d => `<option value="${d}">${DAYN[d]} maj</option>`).join("");
  f.day.value = trip.days.includes(at.slice(0, 3)) ? at.slice(0, 3) : "fri"; f.part.value = at[4];
  f.title.value = editing ? editing.t : ""; f.note.value = editing ? editing.n : "";
  $("dialogtitle").textContent = editing ? "Ret aktivitet" : "Ny aktivitet"; $("save").textContent = editing ? "Gem" : "Tilføj";
  $("dialog").showModal(); f.title.focus();
}
$("ownform").addEventListener("submit", e => {
  e.preventDefault(); const f = e.target, t = f.title.value.trim(), n = f.note.value.trim(), slot = f.day.value + "-" + f.part.value;
  if (!t) { f.title.value = ""; f.title.reportValidity(); return; }
  keepUndo(); let o = editing;
  if (o) { o.t = t; o.n = n; } else { o = { id: "x" + (Math.max(0, ...st.own.map(x => +x.id.slice(1))) + 1), t, n }; st.own.push(o); }
  if (st.pins[o.id] !== slot) { delete st.pins[o.id]; st.pins[o.id] = slot; }
  $("dialog").close(); renderPlan(); refocus(`[data-box=${o.id}]`); say(`${t} ligger nu ${slotName(slot)}.`, true);
});
$("dialog").addEventListener("click", e => { if (e.target === $("dialog")) $("dialog").close(); });

// Drag and drop with pointer events, so it works with mouse, finger and pen
const planEl = $("plan"), item = id => [...ACTS, ...FOOD, ...(shown().extra || []), ...ownActs(shown())].find(a => a.id === id);
let drag = null;
function move(id, to, index) {
  const ours = view === "ours"; if (!ours) keepUndo(); const err = moveItem(shown(), id, to, index);
  if (!err) { renderPlan(); if (ours) saveLayout(shared.st.pins); }
  say(err ? err + "." : `${item(id).name} ligger nu ${to === "bench" ? "på reservebænken" : slotName(to)}.`, !err && !ours);
  return !err;
}
planEl.addEventListener("pointerdown", e => {
  const el = e.target.closest(".box"); if (!el || el.matches(".fixed") || e.button || e.target.closest("button")) return;
  if (e.pointerType === "touch" && !e.target.closest(".grip")) return; // a finger on the text scrolls the page
  e.preventDefault(); el.focus({ preventScroll: true });
  drag = { id: el.dataset.box, el, x: e.clientX, y: e.clientY, pid: e.pointerId };
});
function startDrag() {
  const r = drag.el.getBoundingClientRect(), g = drag.ghost = drag.el.cloneNode(true);
  g.classList.add("ghost-box"); g.removeAttribute("data-box"); g.style.width = r.width + "px"; drag.dx = drag.x - r.left; drag.dy = drag.y - r.top;
  document.body.append(g); drag.el.classList.add("lifted"); planEl.classList.add("dragging");
  const p = makePlan(shown()), a = item(drag.id);
  planEl.querySelectorAll("[data-slot]").forEach(z => z.classList.toggle("no", z.dataset.slot === "bench" ? !!a.nights : !!p.blocked(a, z.dataset.slot)));
  drag.line = document.createElement("div"); drag.line.className = "line-in"; requestAnimationFrame(autoScroll);
}
function track() {
  drag.ghost.style.transform = `translate(${drag.cx - drag.dx}px,${drag.cy - drag.dy}px) rotate(1.5deg)`;
  const under = document.elementFromPoint(drag.cx, drag.cy), z = under && under.closest("[data-slot]");
  planEl.querySelectorAll(".over").forEach(x => x !== z && x.classList.remove("over"));
  drag.zone = z; if (!z) { drag.line.remove(); return; }
  z.classList.add("over"); if (z.classList.contains("no")) { drag.line.remove(); return; }
  const boxes = [...z.querySelectorAll(".box")], next = boxes.find(b => { const r = b.getBoundingClientRect(); return drag.cy < r.top + r.height / 2; });
  drag.index = next ? boxes.indexOf(next) : boxes.length;
  if (next) z.insertBefore(drag.line, next); else z.append(drag.line);
}
function autoScroll() {
  if (!drag || !drag.ghost) return; const edge = 90, bottom = innerHeight - 70;
  const v = drag.cy < edge ? (drag.cy - edge) / 6 : drag.cy > bottom - edge ? (drag.cy - bottom + edge) / 6 : 0;
  if (v) { scrollBy({ top: v, behavior: "instant" }); track(); } requestAnimationFrame(autoScroll);
}
addEventListener("pointermove", e => {
  if (!drag || e.pointerId !== drag.pid) return; drag.cx = e.clientX; drag.cy = e.clientY;
  if (!drag.ghost) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return; startDrag(); } track();
});
function endDrag(drop) {
  if (!drag) return; const d = drag; drag = null; if (!d.ghost) return;
  d.ghost.remove(); d.line.remove(); d.el.classList.remove("lifted"); planEl.classList.remove("dragging"); planEl.querySelectorAll(".over,.no").forEach(x => x.classList.remove("over", "no"));
  if (drop && d.zone) { move(d.id, d.zone.dataset.slot, d.index); refocus(`[data-box=${d.id}]`); }
}
addEventListener("pointerup", e => drag && e.pointerId === drag.pid && endDrag(true));
addEventListener("pointercancel", () => endDrag(false));
// Keyboard: arrow keys move the focused box, Escape cancels a drag
planEl.addEventListener("keydown", e => {
  if (!e.target.matches(".box") || !e.key.startsWith("Arrow")) return; e.preventDefault();
  const id = e.target.dataset.box, p = makePlan(shown()), a = item(id), z = e.target.closest("[data-slot]").dataset.slot;
  const ks = p.trip.days.flatMap(d => [..."mae"].map(x => d + "-" + x)).filter(k => k === z || !p.blocked(a, k)), back = ["ArrowLeft", "ArrowUp"].includes(e.key);
  const list = ["ArrowLeft", "ArrowRight"].includes(e.key) && z !== "bench" ? ks.filter(k => k[4] === z[4]) : ks, i = list.indexOf(z), to = z === "bench" ? list[0] : list[i + (back ? -1 : 1)];
  if (to) { move(id, to); refocus(`[data-box=${id}]`); }
});
addEventListener("keydown", e => { if (e.key === "Escape") endDrag(false); });
async function share() {
  const url = location.href.split("#")[0] + "#" + encode(st);
  $("sharelink").value = url; $("sharelink").hidden = false;
  try { await navigator.clipboard.writeText(url); $("sharemsg").textContent = "Linket er kopieret. Send det til de andre, så ser de præcis jeres version."; }
  catch { $("sharelink").select(); $("sharemsg").textContent = "Kopiér linket herunder, og send det til de andre."; }
}
addEventListener("hashchange", () => { const s = decode(location.hash.slice(1)); if (s) { st = s; $("shared").hidden = false; all(); } });
