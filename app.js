// Rendering and interaction
const $ = id => document.getElementById(id);
const kr = n => Math.round(n).toLocaleString("da-DK") + " kr.";
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const link = (url, label) => `<a href="${url}" target="_blank" rel="noopener">${label}</a>`;
const fromLink = decode(location.hash.slice(1));
let more = false;
let st = fromLink || decode(store.get("plan")) || defaults(), filter = "all";
$("shared").hidden = !fromLink;

const pressed = b => `aria-pressed="${!!b}"`;
const cheapest = trip => FLIGHTS.filter(f => f.trip === trip).filter(f => trip !== "thu" || hrs(f.out[1]) < 9).reduce((a, b) => a.total <= b.total ? a : b);

function renderTrip() {
  const hotel = HOTELS.find(h => h.id === st.hotel);
  const from = t => (cheapest(t.id).total + hotel.price[t.id]) / 4;
  $("trips").innerHTML = TRIPS.map(t => `<button class="trip" data-trip="${t.id}" ${pressed(t.id === st.trip)}><img src="${t.img}" alt=""><span class="body"><span class="tag">${t.tag}</span><span class="t">${t.title}</span><span>${t.date} · ${t.nights} nætter</span><span>${t.text}</span><span class="price">fra ${kr(from(t))}</span><small>pr. person for fly og ${hotel.name}</small></span></button>`).join("");
  const diff = from(TRIPS[1]) - from(TRIPS[0]);
  $("compare").textContent = diff > 0 ? `Onsdag giver en nat mere og er alligevel ${kr(diff)} billigere pr. person, fordi morgenflyet på helligdagen er dyrt.` : `Onsdag giver en nat mere og koster ${kr(-diff)} ekstra pr. person.`;
  const leg = (day, [airline, dep, arr]) => `<span class="leg"><b>${day} ${dep}–${arr}</b> ${airline}</span>`;
  $("flights").innerHTML = FLIGHTS.filter(f => f.trip === st.trip).map(f => `<button class="flight" data-flight="${f.id}" ${pressed(f.id === st.flight)}>${leg(f.trip === "wed" ? "Ons" : "Tor", f.out)}${leg("Søn", f.back)}<i>${f.note || ""}</i><b class="fp">${kr(f.total / 4)}</b></button>`).join("");
  const iso = TRIPS.find(t => t.id === st.trip).iso;
  $("momondo").href = `https://www.momondo.dk/flight-search/CPH-BUD/${iso}/2027-05-09/4adults?sort=price_a&fs=stops%3D0%3Bcfc%3D1`;
}

function renderHotels() {
  const t = TRIPS.find(x => x.id === st.trip);
  $("hotels").innerHTML = HOTELS.map(h => `<article class="hotelcard" data-on="${h.id === st.hotel}"><div class="photo"><img src="${h.img}" alt="${h.name}: ${h.alt}" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()"></div><div class="hh"><h3>${h.name}</h3>${h.tag ? `<span class="tag">${h.tag}</span>` : ""}</div><p class="fine">${h.area}</p><p>${h.text}</p>
    <ul class="facts"><li><span role="img" aria-label="${h.stars} ud af 5 stjerner"><span class="star">★</span> <b>${h.stars}/5</b></span> · <b>${h.score}</b> på Booking</li><li class="${h.food ? "yes" : "no"}">${h.food ? "Morgenmad med" : "Uden morgenmad"}</li><li class="${h.cancel ? "yes" : "no"}">${h.cancel ? "Gratis afbestilling" : "Kan ikke refunderes"}</li></ul>
    <p class="price">${kr(h.price[st.trip] / 4)}</p><p class="fine">pr. person for ${t.nights} nætter · ${kr(h.price[st.trip] / 4 / t.nights)} pr. nat</p>
    <button class="pick" data-hotel="${h.id}" ${pressed(h.id === st.hotel)}>${h.id === st.hotel ? "Valgt" : "Vælg hotel"}</button>
    <p class="links">${link(`https://www.booking.com/hotel/hu/${h.slug}.da.html?checkin=${t.iso}&checkout=2027-05-09&group_adults=4&no_rooms=4&selected_currency=DKK`, "Booking")} ${link("https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(h.q), "Kort")} ${link(h.web, "Web")}</p></article>`).join("");
}

const choice = a => `<div class="choice" role="group" aria-label="${a.name}">${[[2, "Med"], [1, "Måske"], [0, "Nej"]].map(([v, l]) => `<button data-act="${a.id}" data-v="${v}" ${pressed(st.act[a.id] === v)}>${l}</button>`).join("")}</div>`;
function renderActs() {
  const fs = [["all", "Alle"], ...Object.entries(CATS), ["rain", "Regnvejr"], ["free", "Gratis"], ["in", "Valgt"]];
  $("filters").innerHTML = fs.map(([k, l]) => `<button data-filter="${k}" ${pressed(filter === k)}>${l}</button>`).join("");
  const show = a => filter === "all" || a.cat === filter || filter === "rain" && a.rain || filter === "free" && a.price === 0 || filter === "in" && st.act[a.id] > 0;
  const extra = a => filter === "all" && !more && a.s === 0 && st.act[a.id] === 0;
  const hidden = ACTS.filter(extra).length, list = ACTS.filter(a => show(a) && !extra(a));
  $("more").hidden = !hidden; $("more").textContent = `Vis ${hidden} flere forslag`;
  $("acts").innerHTML = list.map(a => `<article class="card" data-s="${st.act[a.id]}" id="a-${a.id}"><p class="meta"><span class="cat ${a.cat}">${CATS[a.cat]}</span><span>${a.price === null ? "Pris ukendt" : a.price ? "ca. " + a.price + " kr." : "Gratis"} · ${String(a.h).replace(".", ",")} t.</span></p><h3>${a.name}</h3><p>${a.text}</p><p class="fine">${a.fact}${a.url ? " " + link(a.url, "Kilde") : ""}</p>${choice(a)}</article>`).join("") || "<p>Ingen oplevelser passer på filteret. Vælg Alle for at se dem igen.</p>";
}
const renderFood = () => $("food").innerHTML = FOOD.map(f => `<article class="card" data-s="${st.act[f.id]}" id="a-${f.id}"><h3>${f.name}</h3><p>${f.text}</p><p class="fine">${f.fact} ${link("https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(f.name + " Budapest"), "Kort")}</p>${choice(f)}</article>`).join("");

function renderPlan() {
  const p = makePlan(st), b = budget(st, p), hotel = HOTELS.find(h => h.id === st.hotel), acts = Object.values(p.slots).flatMap(s => s.acts);
  const leave = clock(hrs(p.fl.back[1]) - 2.67);
  $("planintro").textContent = `${p.trip.date} · ${hotel.name} · ${acts.length} oplevelser`;
  $("warn").innerHTML = p.missed.length ? `<div class="warn"><b>Det her er der ikke plads til:</b><ul>${p.missed.map(m => `<li><b>${m.a.name}.</b> ${m.why}.</li>`).join("")}</ul></div>` : "";
  $("days").innerHTML = p.trip.days.map((d, i) => {
    const rows = [];
    if (!i) rows.push(`<li class="travel"><b>Land kl. ${p.fl.out[2]}</b><span>Bus 100E til byen. I er ved hotellet ca. kl. ${clock(hrs(p.fl.out[2]) + 1.5)}.</span></li>`);
    for (const part of "mae") {
      const s = p.slots[d + "-" + part], dinner = part === "e" && p.dinners[d];
      if (!s && !dinner) continue;
      const din = dinner ? `<li class="dinner"><small>Aftensmad</small><b>${dinner.name}</b></li>` : part === "e" && d !== "sun" ? `<li class="dinner free"><small>Aftensmad</small><span>Find noget på vejen</span></li>` : "";
      const list = s ? s.acts.map(a => `<li><small>${a.id === "rnat" ? "Fra kl. 22" : PARTN[part]}${st.act[a.id] === 1 ? " · måske" : ""}</small><b>${a.name}</b>${p.valid(a).length > 1 ? `<select data-pin="${a.id}" aria-label="Flyt ${a.name}"><option value="">Flyt …</option>${p.valid(a).map(k => `<option value="${k}" ${st.pins[a.id] === k ? "selected" : ""}>${DAYN[k.slice(0, 3)]} ${PARTN[k[4]].toLowerCase()}</option>`).join("")}${st.pins[a.id] ? `<option value="auto">Lad siden vælge</option>` : ""}</select>` : ""}</li>`) : [];
      if (part === "e") { const before = s && s.acts[0] && ["boat", "cruz", "dusk"].includes(s.acts[0].id) && !s.lateOnly ? list.shift() : ""; rows.push(before, din, ...list); }
      else rows.push(...(list.length ? list : [`<li class="free"><small>${PARTN[part]}</small><span>Fri tid</span></li>`]));
    }
    if (d === "sun") rows.push(`<li class="travel"><b>Tag til lufthavnen ca. kl. ${leave}</b><span>Flyet går kl. ${p.fl.back[1]}, hjemme kl. ${p.fl.back[2]}.</span></li>`);
    return `<article class="day"><h3>${DAYN[d]} maj</h3><ol>${rows.join("")}</ol></article>`;
  }).join("");
  $("reserve").textContent = p.reserve.length ? "På reservebænken: " + p.reserve.map(a => a.name).join(", ") + "." : "";
  $("foodrate").value = st.food; $("foodout").textContent = kr(st.food);
  const row = (l, v, n) => `<div class="line"><span>${l}${n ? `<small>${n}</small>` : ""}</span><b>${kr(v)}</b></div>`;
  $("ticket").innerHTML = `<p class="route">CPH → BUD</p>${row("Fly", b.flight, p.fl.out[0] + (p.fl.back[0] !== p.fl.out[0] ? " / " + p.fl.back[0] : ""))}${row("Hotel", b.hotel, hotel.name + ", " + p.trip.nights + " nætter")}${row("Oplevelser i planen", b.acts, b.unknown.length ? "Uden " + b.unknown.map(a => a.name).join(", ") : "")}${row("Mad og drikke", b.food, "Skøn")}${row("Lufthavnsbus", b.bus, "Tur/retur")}<div class="total"><span>Pr. person</span><b>${kr(b.total)}</b></div><p class="fine">For alle fire: ${kr(b.total * 4)} Uden bybilletter, indtjekket bagage og sædevalg.</p>`;
  $("barprice").textContent = kr(b.total); $("barinfo").textContent = ` pr. person · ${acts.length} oplevelser`;
  // To-do list
  const todo = [["Nu", "fly", `Fly: ${p.fl.out[0]}${p.fl.back[0] !== p.fl.out[0] ? " ud og " + p.fl.back[0] + " hjem" : " begge veje"}, ${kr(p.fl.total)} for fire`], ["Nu", "hotel-" + hotel.id, `Hotel: fire værelser på ${hotel.name}${hotel.cancel ? " (gratis afbestilling)" : " (kan ikke refunderes)"}`],
    ...acts.filter(a => a.book).map(a => [a.book[0], a.id, a.book[1]]), ...Object.entries(p.dinners).filter(([, f]) => f.book).map(([d, f]) => ["3–4 uger før", f.id, `Bord til fire: ${f.name}, ${DAYN[d].toLowerCase()} maj`]), ["April", "hours", "Tjek åbningstider igen for alt i planen"]];
  const order = ["Nu", "Start af april", "April", "4–6 uger før", "3–4 uger før", "2–3 uger før", "2 uger før", "1 uge før"];
  const done = new Set((store.get("done") || "").split(","));
  $("todo").innerHTML = todo.sort((x, y) => order.indexOf(x[0]) - order.indexOf(y[0])).map(([w, id, t]) => `<li><label><input type="checkbox" data-done="${id}" ${done.has(id) ? "checked" : ""}><span><small>${w}</small>${t}</span></label></li>`).join("");
  $("sharelink").hidden = true; $("sharemsg").textContent = "";
  store.set("plan", encode(st));
}
function all() { renderTrip(); renderHotels(); renderActs(); renderFood(); renderPlan(); }

// Keep keyboard focus on the same control after a re-render
function refocus(sel) { const el = document.querySelector(sel); if (el) el.focus({ preventScroll: true }); }
document.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if (d.trip) { if (d.trip !== st.trip) { st.trip = d.trip; st.flight = cheapest(d.trip).id; } renderTrip(); renderHotels(); renderPlan(); refocus(`[data-trip=${d.trip}]`); }
  else if (d.flight) { st.flight = d.flight; renderTrip(); renderPlan(); refocus(`[data-flight=${d.flight}]`); }
  else if (d.hotel) { st.hotel = d.hotel; renderTrip(); renderHotels(); renderPlan(); refocus(`[data-hotel=${d.hotel}]`); }
  else if (d.filter) { filter = d.filter; renderActs(); refocus(`[data-filter=${d.filter}]`); }
  else if (d.act) {
    st.act[d.act] = +d.v; if (d.v === "0") delete st.pins[d.act];
    const c = $("a-" + d.act); c.dataset.s = d.v; c.querySelectorAll("[data-act]").forEach(x => x.setAttribute("aria-pressed", x === b)); renderPlan();
  }
  else if (b.id === "more") { more = true; renderActs(); }
  else if (b.id === "share") share();
  else if (b.id === "mine") { st = defaults(); $("shared").hidden = true; history.replaceState(null, "", location.pathname); all(); }
});
document.addEventListener("change", e => {
  const d = e.target.dataset;
  if (d.pin) { if (e.target.value === "auto") delete st.pins[d.pin]; else if (e.target.value) st.pins[d.pin] = e.target.value; renderPlan(); refocus(`[data-pin=${d.pin}]`); }
  if (d.done) store.set("done", [...document.querySelectorAll("[data-done]:checked")].map(x => x.dataset.done).join(","));
});
$("foodrate").addEventListener("input", e => { st.food = +e.target.value; renderPlan(); });
async function share() {
  const url = location.href.split("#")[0] + "#" + encode(st);
  $("sharelink").value = url; $("sharelink").hidden = false;
  try { await navigator.clipboard.writeText(url); $("sharemsg").textContent = "Linket er kopieret. Send det til de andre, så ser de præcis jeres version."; }
  catch { $("sharelink").select(); $("sharemsg").textContent = "Kopiér linket herunder, og send det til de andre."; }
}
addEventListener("hashchange", () => { const s = decode(location.hash.slice(1)); if (s) { st = s; $("shared").hidden = false; all(); } });
all();
