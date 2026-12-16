// "Planlæg sammen": optional group planning. Everything else on the page works without it.
// The key below is a publishable key. It is meant to be public; the database only answers with the group code and a personal token.
const API = "https://zaqdtwxinralwcdzeicc.supabase.co/rest/v1/rpc/", KEY = "sb_publishable_b2nyWHTVmMsg7gNT7rXZUA_HozoKWtU";
let grp = null, gstate = null, shared = null, view = "mine", saveTimer = null, toastTimer = null;
try { grp = JSON.parse(store.get("group")); } catch {}
if (!grp || !grp.code || !grp.token) grp = null; else grp.props = grp.props || {};
const keepGroup = () => store.set("group", JSON.stringify(grp));
const myself = () => gstate && gstate.members.find(m => m.id === gstate.me);
const isReady = () => !!(myself() && myself().ready), isHost = () => !!(myself() && myself().host);
const shown = () => view === "ours" && shared ? shared.st : st;
const niceCode = c => c.slice(0, 4) + "-" + c.slice(4);
const names = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " og " + l[l.length - 1];
const pageUrl = () => location.href.split("#")[0].split("?")[0];

function toast(t) { $("toast").textContent = t; $("toast").hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $("toast").hidden = true; }, 6000); }
async function api(fn, args) {
  try {
    const r = await fetch(API + fn, { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify(args) });
    if (!r.ok) throw 0; return await r.json();
  } catch { return { error: "offline" }; }
}
const ERR = { offline: "Der er ikke forbindelse til gruppen lige nu. Dine valg er stadig gemt på denne enhed.", code: "Koden findes ikke. Tjek, at alle otte tegn er rigtige.", name: "Skriv et fornavn på højst 24 tegn.", taken: "Navnet er allerede brugt i gruppen. Er det dig, så åbn dit personlige link. Ellers vælg et andet navn.", full: "Gruppen er fuld. Der er plads til 12.", busy: "Der er oprettet mange grupper lige nu. Prøv igen om en time.", access: "Du er ikke længere med i gruppen.", plan: "Planen kunne ikke gemmes. Prøv at korte dine noter.", choice: "Valget kunne ikke gemmes. Prøv igen." };
const me = x => ({ p_code: grp.code, p_token: grp.token, ...x });

async function refresh(quiet, force) {
  if (!grp) return;
  const r = await api("group_state", me());
  if (r.error === "access") { grp = null; gstate = shared = null; store.set("group", ""); setView("mine"); renderGroup(); renderActs(); toast(ERR.access); return; }
  if (r.error) { if (!quiet) toast(ERR.offline); return; }
  const before = JSON.stringify(gstate), now = JSON.stringify(r); if (before === now && !force || drag) return;
  gstate = r; shared = isReady() ? combine(r) : null;
  renderGroup(); renderProps(); if (view === "ours") renderOurs();
}
// Drafts follow along while you are still choosing, so you can continue on another device
function queueSave() {
  if (!grp || !gstate || isReady()) return; clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { if (grp && !isReady()) api("save_plan", me({ p_plan: planOf(st, grp.props), p_ready: false })); }, 1500);
}
async function act(fn, args, done) {
  const r = await api(fn, me(args)); if (r.error) { toast(ERR[r.error] || ERR.offline); return false; }
  await refresh(); if (done) toast(done); return true;
}
async function setReady(v) {
  if (v && (!st.flight || !st.hotel)) { toast("Vælg først en favorit til " + [st.flight ? "" : "fly", st.hotel ? "" : "overnatning"].filter(Boolean).join(" og ") + "."); document.getElementById(st.flight ? "hotel" : "rejse").scrollIntoView(); return; }
  clearTimeout(saveTimer);
  if (await act("save_plan", { p_plan: planOf(st, grp.props), p_ready: v }, v ? "Din plan er sendt til gruppen." : "Du kan rette dine valg igen.")) setView(v ? "ours" : "mine");
}
// Your answers are locked once sent, so the shared plan does not shift without anyone noticing
function locked(d, b) {
  if (view === "ours" || !isReady() || !(d.prio || d.act || d.prop || d.preset !== undefined || d.drop || d.edit || b.id === "add" || d.undo !== undefined || b.id === "mine")) return false;
  toast("Dine valg er sendt. Tryk på Ret mine valg, hvis du vil ændre dem."); return true;
}
function setView(v) {
  if (v === "ours" && !grp) v = "mine";
  view = v; document.body.classList.toggle("ours", v === "ours"); $("undo").hidden = true; $("say").textContent = "";
  document.querySelectorAll("[data-view]").forEach(b => b.setAttribute("aria-pressed", b.dataset.view === v));
  if (v === "ours") renderOurs(); else renderPlan();
}

function renderGroup() {
  $("switch").hidden = !grp; $("seeplan").hidden = !!grp;
  const n = gstate ? gstate.members.length : 0, r = gstate ? gstate.members.filter(m => m.ready).length : 0;
  $("group").innerHTML = !grp ? `<div><p><b>Er I flere om at vælge?</b> Så kan hver lave sin egen plan, og siden samler dem til én fælles.</p></div><button class="pick" data-group="start">Planlæg sammen</button>`
    : `<div><p><b>Gruppe ${niceCode(grp.code)}</b> ${gstate ? `· ${r} af ${n} er klar` : "· henter …"}</p><ul class="people">${gstate ? gstate.members.map(m => `<li class="${m.ready ? "yes" : ""}">${esc(text(m.name, 24))}${m.id === gstate.me ? " (dig)" : ""}</li>`).join("") : ""}</ul></div><div class="row">${gstate ? `<button class="${isReady() ? "pick" : "cta"}" data-group="${isReady() ? "reopen" : "ready"}">${isReady() ? "Ret mine valg" : "Jeg er klar"}</button>` : ""}<button class="pick" data-group="manage">Inviter og gruppe</button></div>`;
  $("sendbox").hidden = !grp || !gstate || isReady();
}
// Other people's own activities, shown among the experiences
function renderProps() {
  const l = grp && gstate ? proposals(gstate).filter(x => x.by !== gstate.me) : []; $("props").hidden = !l.length;
  $("propcards").innerHTML = l.map(a => { const v = grp.props[a.id]; return `<article class="card" data-s="${v === undefined ? 3 : v}"><p class="meta"><span class="cat own">Forslag fra ${esc(a.byName)}</span></p><h3>${esc(a.name)}</h3><p>${esc(a.note)}</p><div class="choice" role="group" aria-label="${esc(a.name)}">${[[2, "Med"], [1, "Måske"], [0, "Nej"]].map(([n, t]) => `<button data-prop="${a.id}" data-v="${n}" ${pressed(v === n)}>${t}</button>`).join("")}</div></article>`; }).join("");
}

const optionName = (topic, id) => { if (topic === "days") { const t = TRIPS.find(x => x.id === id); return t.title; } if (topic === "hotel") return HOTELS.find(h => h.id === id).name; const f = FLIGHTS.find(x => x.id === id); return `${f.trip === "wed" ? "Ons" : "Tor"} ${f.out[1]} ${f.out[0]}, hjem ${f.back[1]} ${f.back[0]}`; };
const STATUS = { agreed: ["Enige", "good"], majority: ["Flest point", "good"], runoff: ["Afgjort ved omvalg", "good"], host: ["Afgjort af opretteren", "good"], tie: ["Lige", "bad"], early: ["Lige indtil videre", "wait"], none: ["Ingen har stemt", "wait"] };
function renderOurs() {
  const box = $("oursbody");
  if (!gstate) { box.innerHTML = `<p>Henter gruppen …</p>`; document.body.classList.add("noplan"); return; }
  document.body.classList.toggle("noplan", !shared);
  if (!shared) { box.innerHTML = `<p class="intro">Du ser den fælles plan, når du selv er klar. Så bliver ingen påvirket af, hvad de andre har valgt.</p><div class="row"><button class="cta" data-group="ready">Jeg er klar</button><button class="pick" data-view="mine">Tilbage til min plan</button></div>`; return; }
  const c = shared, mine = myself().ballots || {}, parts = [["days", "Rejsedage", c.trip], ["flight", "Fly", c.flight], ["hotel", "Overnatning", c.hotel]], ties = parts.filter(p => p[2].status === "tie");
  const myName = text(myself().name, 24);
  // Settle one thing at a time: the flights depend on the days
  const todo = ties.slice(0, ties[0] && ties[0][0] === "days" ? 1 : 3).map(([topic, label, r]) => {
    const wait = r.missing.filter(n => n !== myName);
    return `<div class="tie"><h3>${label}: I står lige</h3><p>${r.open ? (isHost() ? "Omvalget endte også lige. Du har oprettet gruppen, så du afgør det." : "Omvalget endte også lige. Den, der oprettede gruppen, afgør det.") : "Alle vælger én af disse. Det ændrer ikke din egen plan."}</p><div class="row">${r.tied.map(id => `<button class="pick" data-tie="${r.key}" data-choice="${id}" ${pressed(mine[r.key] === id)}>${optionName(topic, id)} · ${r.count[id].length}</button>`).join("")}</div>${!r.open && wait.length ? `<p class="fine">Mangler svar fra ${esc(names(wait))}.</p>` : ""}${isHost() ? `<p class="fine">Afgør det selv: ${r.tied.map(id => `<button class="textbtn" data-decide="${r.key}" data-choice="${id}">${optionName(topic, id)}</button>`).join("")}</p>` : ""}</div>`;
  }).join("");
  box.innerHTML = `<p class="intro">${c.everyone ? (ties.length ? "Alle er klar. Der mangler kun jeres omvalg." : "Alle er klar, og planen går op.") : `Foreløbig plan. Vi mangler ${esc(names(c.waiting))}.`}</p>${todo}
    <div class="decisions">${parts.map(([topic, label, r]) => { const [t, k] = STATUS[r.status]; return `<article class="decision"><p class="meta"><b>${label}</b><span class="state ${k}">${t}</span></p><h3>${optionName(topic, r.winner)}</h3>${["tie", "early", "none"].includes(r.status) ? `<p class="fine">Vist foreløbig, fordi det er billigst.</p>` : ""}<ul>${r.list.filter(o => o.pts).map(o => `<li><span>${optionName(topic, o.id)}<small>${o.who.map(w => esc(w.name) + (w.p === 1 ? " (2. prioritet)" : "")).join(", ")}</small></span><b>${o.pts}</b></li>`).join("")}</ul>${r.status === "host" && isHost() ? `<button class="textbtn" data-decide="${r.key}" data-choice="">Fortryd afgørelsen</button>` : ""}</article>`; }).join("")}</div>`;
  renderPlan();
}

// Dialogs: start or join, and managing the group
function openStart(code) {
  $("groupdialog").innerHTML = `<h3 id="grouptitle">Planlæg sammen</h3><form data-form="join"><p><b>Har du fået en kode?</b></p><label>Kode<input name="code" maxlength="12" autocomplete="off" autocapitalize="characters" value="${esc(code || "")}" required></label><label>Dit fornavn<input name="name" maxlength="24" autocomplete="given-name" required></label><button class="cta" type="submit">Deltag</button></form><form data-form="create"><p><b>Er du den første?</b> Opret en gruppe, og send koden til de andre.</p><label>Dit fornavn<input name="name" maxlength="24" autocomplete="given-name" required></label><button class="pick" type="submit">Opret gruppe</button></form><p class="fine">Skriv kun fornavne. Navn og valg kan ses af alle med koden.</p><p class="formerr" role="alert" hidden></p><button class="textbtn" data-group="close">Luk</button>`;
  $("groupdialog").showModal(); $("groupdialog").querySelector(code ? "[name=name]" : "[name=code]").focus();
}
function openManage() {
  if (!gstate) { refresh(); return; }
  $("groupdialog").innerHTML = `<h3 id="grouptitle">Gruppe ${niceCode(grp.code)}</h3><p>Send linket til de andre. De skriver bare deres fornavn.</p><div class="row"><button class="cta" data-copy="invite">Kopiér invitation</button></div><p class="fine">Skal du fortsætte på en anden enhed, så brug dit personlige link. Del det ikke, for det giver adgang som dig.</p><div class="row"><button class="pick" data-copy="personal">Kopiér mit personlige link</button></div><input class="copyfield" readonly hidden aria-label="Link"><h4>Deltagere</h4><ul class="manage">${gstate.members.map(m => `<li><span>${esc(text(m.name, 24))}${m.host ? " · opretter" : ""}${m.ready ? " · klar" : ""}</span>${isHost() && m.id !== gstate.me ? `<button class="textbtn" data-remove="${m.id}">Fjern</button>` : ""}</li>`).join("")}</ul><div class="row"><button class="textbtn" data-remove="${gstate.me}">Forlad gruppen</button>${isHost() ? `<button class="textbtn" data-group="delete">Slet gruppen for alle</button>` : ""}<button class="textbtn" data-group="close">Luk</button></div>`;
  $("groupdialog").showModal();
}
async function copyLink(kind) {
  const url = pageUrl() + (kind === "invite" ? "#g=" + grp.code : "#m=" + grp.code + "." + grp.token), f = $("groupdialog").querySelector(".copyfield"); f.value = url; f.hidden = false;
  try { await navigator.clipboard.writeText(url); toast("Linket er kopieret."); } catch { f.select(); toast("Kopiér linket i feltet."); }
}
$("groupdialog").addEventListener("submit", async e => {
  e.preventDefault(); const f = e.target, kind = f.dataset.form, btn = f.querySelector("[type=submit]"); btn.disabled = true;
  const r = kind === "join" ? await api("join_group", { p_code: f.elements.code.value, p_name: f.elements.name.value }) : await api("create_group", { p_name: f.elements.name.value });
  btn.disabled = false;
  if (r.error) { const p = $("groupdialog").querySelector(".formerr"); p.textContent = ERR[r.error] || ERR.offline; p.hidden = false; return; }
  grp = { code: r.code, token: r.token, props: {} }; keepGroup(); $("groupdialog").close(); gstate = null; renderGroup(); await refresh(); queueSave();
  if (kind === "create") openManage(); else toast("Du er med i gruppen. Lav din egen plan, og tryk Jeg er klar.");
});
async function confirmTwice(b, t) { if (b.dataset.sure) return true; b.dataset.sure = 1; b.textContent = t; return false; }
// Returns true when the click belonged to the group feature
async function groupClick(b, d) {
  if (d.view) { setView(d.view); (d.view === "ours" ? $("ours") : $("plan")).scrollIntoView(); if (d.view === "ours") refresh(true); }
  else if (d.group === "start") openStart();
  else if (d.group === "manage") openManage();
  else if (d.group === "close") $("groupdialog").close();
  else if (d.group === "ready") setReady(true);
  else if (d.group === "reopen") setReady(false);
  else if (d.group === "delete") { if (await confirmTwice(b, "Tryk igen for at slette gruppen og alle svar") && !(await api("delete_group", me())).error) { $("groupdialog").close(); await refresh(); } }
  else if (d.copy) copyLink(d.copy);
  else if (d.remove) { if (await confirmTwice(b, d.remove === gstate.me ? "Tryk igen for at forlade" : "Tryk igen for at fjerne") && !(await api("leave_group", me({ p_member: d.remove }))).error) { $("groupdialog").close(); await refresh(); } }
  else if (d.prop) { const v = +d.v; if (grp.props[d.prop] === v) delete grp.props[d.prop]; else grp.props[d.prop] = v; keepGroup(); renderProps(); queueSave(); refocus(`[data-prop="${d.prop}"][data-v="${d.v}"]`); }
  else if (d.tie) act("cast_ballot", { p_topic: d.tie, p_choice: d.choice }, "Din stemme er gemt.");
  else if (d.decide) act("host_decide", { p_topic: d.decide, p_choice: d.choice || null }, d.choice ? "Afgjort." : "Afgørelsen er fortrudt.");
}
const isGroupButton = d => d.view || d.group || d.copy || d.remove || d.prop || d.tie || d.decide;
const saveLayout = async pins => { const r = await api("host_layout", me({ p_layout: pins })); if (r.error) toast(ERR[r.error] || ERR.offline); await refresh(true, true); };

async function startGroup() {
  const personal = /^#m=([A-Z0-9]{8})\.([A-Z0-9]{32})$/.exec(location.hash), invite = /^#g=([A-Z0-9-]{8,9})$/i.exec(location.hash);
  if (personal || invite) history.replaceState(null, "", location.pathname + location.search); // keep the token out of the address bar
  if (personal) { grp = { code: personal[1], token: personal[2], props: {} }; keepGroup(); }
  renderGroup(); await refresh();
  if (personal && myself() && myself().plan && myself().plan.act) { st = cleanPlan(myself().plan); grp.props = st.props; delete st.props; keepGroup(); all(); renderProps(); toast("Dine valg er hentet."); }
  if (invite && (!grp || grp.code !== invite[1].replace("-", "").toUpperCase())) openStart(invite[1].toUpperCase());
}
setInterval(() => { if (grp && !document.hidden) refresh(true); }, 15000);
document.addEventListener("visibilitychange", () => { if (grp && !document.hidden) refresh(true); });
all(); renderProps(); startGroup();
