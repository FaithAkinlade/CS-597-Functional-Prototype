// Campus Directions — walking directions between Stevens academic buildings.
// Prototype only: building positions are approximate (simplified map), and
// directions are generated from those positions. To adjust a building, edit
// its x/y in BUILDINGS below (x: 0 = Hudson St side → 100 = river side,
// y: 0 = 5th St side → 100 = north end of campus).
// Saved locally: saved routes, recent routes, last selection.

/* ---------- Data ---------- */
const BUILDINGS = [
  { id: "eas",      name: "Edwin A. Stevens Hall",       short: "EAS",       x: 28, y: 10, note: "Home of DeBaun Auditorium" },
  { id: "carnegie", name: "Carnegie Laboratory",         short: "Carnegie",  x: 40, y: 15 },
  { id: "burchard", name: "Burchard Hall",               short: "Burchard",  x: 54, y: 19 },
  { id: "babbio",   name: "Babbio Center",               short: "Babbio",    x: 78, y: 12, note: "School of Business" },
  { id: "gateway",  name: "Gateway Academic Center",     short: "Gateway",   x: 16, y: 27 },
  { id: "mpk",      name: "Morton-Peirce-Kidde Complex", short: "Kidde",     x: 40, y: 38 },
  { id: "library",  name: "Samuel C. Williams Library",  short: "Library",   x: 54, y: 50, hill: true },
  { id: "howe",     name: "Wesley J. Howe Center",       short: "Howe",      x: 68, y: 52, hill: true, note: "14-story building on Castle Point" },
  { id: "mclean",   name: "McLean Hall",                 short: "McLean",    x: 34, y: 58 },
  { id: "north",    name: "North Building",              short: "North",     x: 24, y: 74 },
  { id: "abs",      name: "ABS Engineering Center",      short: "ABS",       x: 46, y: 80 },
  { id: "schaefer", name: "Schaefer Athletic Center",    short: "Schaefer",  x: 72, y: 84 }
];
const METERS_PER_UNIT = 6;   // whole campus ≈ 600 m across
const WALK_M_PER_MIN = 75;

const KEYS = { saved: "chip_dir_saved", recent: "chip_dir_recent", last: "chip_dir_last" };
const load = (k, fb) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch (e) { return fb; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

/* ---------- Helpers ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const byId = id => BUILDINGS.find(b => b.id === id);

function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove("show"), 1800);
}

function floorText(room) {
  const digits = (room || "").match(/\d+/);
  if (!digits) return "";
  const n = digits[0];
  const floor = n.length >= 3 ? parseInt(n.slice(0, n.length - 2), 10) : 1;
  if (floor <= 1) return "on the 1st floor";
  const suf = floor === 2 ? "nd" : floor === 3 ? "rd" : "th";
  return `on the ${floor}${suf} floor`;
}

/* ---------- Route generation ---------- */
const DIRS = { north: [0, 1], south: [0, -1], east: [1, 0], west: [-1, 0] };
const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
const meters = units => Math.max(20, Math.round(units * METERS_PER_UNIT / 10) * 10);
// Show distances in feet plus walking time, e.g. "230 ft (~1 min)"
const feet = m => Math.round(m * 3.281 / 10) * 10;
const walkMins = m => Math.max(1, Math.round(m / WALK_M_PER_MIN));
const distText = m => `${feet(m)} ft (~${walkMins(m)} min)`;

function buildRoute(from, to, room) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const steps = [];

  // Walk the longer direction first, then turn for the shorter one.
  const firstIsNS = Math.abs(dy) >= Math.abs(dx);
  const legs = firstIsNS
    ? [{ dir: dy >= 0 ? "north" : "south", len: Math.abs(dy) }, { dir: dx >= 0 ? "east" : "west", len: Math.abs(dx) }]
    : [{ dir: dx >= 0 ? "east" : "west", len: Math.abs(dx) }, { dir: dy >= 0 ? "north" : "south", len: Math.abs(dy) }];
  const hasTurn = legs[1].len > 6;
  const corner = hasTurn ? (firstIsNS ? { x: from.x, y: to.y } : { x: to.x, y: from.y }) : { x: to.x, y: to.y };

  // Step 1: leave the building and walk the first leg
  const landmark = passedBuilding(from, corner, [from.id, to.id]);
  let firstText = `Leave ${from.short} and head ${legs[0].dir} for about ${distText(meters(legs[0].len))}`;
  if (landmark) firstText += `, passing ${landmark.b.short} on your ${landmark.side}`;
  firstText += ".";
  if (to.hill && !from.hill && legs[0].dir === "north") firstText += " The path goes uphill toward Castle Point.";
  steps.push({ kind: "walk", text: firstText, m: meters(legs[0].len) });

  // Step 2: turn (only if needed)
  let turn = null;
  if (hasTurn) {
    turn = cross(DIRS[legs[0].dir], DIRS[legs[1].dir]) > 0 ? "left" : "right";
    let t = `Turn ${turn} and walk ${legs[1].dir} for about ${distText(meters(legs[1].len))}.`;
    if (to.hill && !from.hill && legs[0].dir !== "north") t += " Take the steps up Castle Point.";
    steps.push({ kind: "walk", text: t, m: meters(legs[1].len) });
  }

  // Last step: arrive
  const lastDir = hasTurn ? legs[1].dir : legs[0].dir;
  const lastStart = hasTurn ? corner : from;
  const c = cross(DIRS[lastDir], [to.x - lastStart.x, to.y - lastStart.y]);
  const side = Math.abs(c) < 3 ? "ahead of you" : c > 0 ? "on your left" : "on your right";
  let arrive = `${to.name} is ${side}.`;
  if (room) arrive += ` Room ${room} is ${floorText(room) || "inside"}.`;
  steps.push({ kind: "arrive", text: arrive, m: 0 });

  // One plain-language sentence for the summary card
  const hint = hasTurn
    ? `Walk ${legs[0].dir}, then turn ${turn} toward ${to.short}.`
    : `Walk straight ${legs[0].dir} to ${to.short}.`;

  const totalM = steps.reduce((s, st) => s + st.m, 0);
  return { from, to, room, steps, corner, hasTurn, hint, totalM, mins: walkMins(totalM) };
}

// Closest building to the first leg (not the start or end), if it is near the path.
function passedBuilding(a, b, exclude) {
  let best = null;
  BUILDINGS.forEach(bd => {
    if (exclude.includes(bd.id)) return;
    const vx = b.x - a.x, vy = b.y - a.y, len2 = vx * vx + vy * vy;
    if (len2 === 0) return;
    const t = ((bd.x - a.x) * vx + (bd.y - a.y) * vy) / len2;
    if (t < 0.15 || t > 0.95) return;
    const px = a.x + t * vx, py = a.y + t * vy;
    const dist = Math.hypot(bd.x - px, bd.y - py);
    if (dist < 16 && (!best || dist < best.dist)) {
      best = { b: bd, dist, side: cross([vx, vy], [bd.x - a.x, bd.y - a.y]) > 0 ? "left" : "right" };
    }
  });
  return best;
}

/* ---------- Map (SVG) ---------- */
const MX = x => 30 + x * 2.8;            // map x
const MY = y => 300 - y * 2.6;           // map y (north is up)
const pt = p => ({ x: MX(p.x), y: MY(p.y) });

function routePoints(route) {
  const pts = [pt(route.from)];
  if (route.hasTurn) pts.push(pt(route.corner));
  pts.push(pt(route.to));
  return pts;
}

function arrowAt(a, b, t) {
  const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
  const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
  return `<path d="M-5,-5 L5,0 L-5,5 Z" class="map-arrow" transform="translate(${x},${y}) rotate(${ang})"/>`;
}

function pinLabel(b, text, cls) {
  const p = pt(b);
  const w = text.length * 6.4 + 14;
  const x = Math.min(Math.max(p.x - w / 2, 6), 334 - w);
  const above = p.y > 60;
  const y = above ? p.y - 32 : p.y + 12;
  return `<rect x="${x}" y="${y}" width="${w}" height="18" rx="9" class="map-pin-bg"/>
          <text x="${x + w / 2}" y="${y + 13}" text-anchor="middle" class="map-pin-label ${cls}">${esc(text)}</text>`;
}

// Draws the campus map. withYou = true adds the moving "you" dot.
function drawMap(svgId, route, withYou = false) {
  const p = [];
  p.push(`<rect x="4" y="4" width="332" height="322" rx="14" class="map-bg"/>`);
  // walkways (decorative grid) + Castle Point hill
  [MY(30), MY(65)].forEach(y => p.push(`<line x1="20" y1="${y}" x2="320" y2="${y}" class="map-path"/>`));
  [MX(30), MX(60)].forEach(x => p.push(`<line x1="${x}" y1="24" x2="${x}" y2="310" class="map-path"/>`));
  p.push(`<ellipse cx="${MX(61)}" cy="${MY(51)}" rx="46" ry="27" class="map-hill"/>`);
  // edges of campus
  p.push(`<text x="16" y="165" class="map-label" text-anchor="middle" transform="rotate(-90 16 165)">Hudson St (west)</text>`);
  p.push(`<text x="326" y="165" class="map-label" text-anchor="middle" transform="rotate(90 326 165)">Hudson River (east)</text>`);
  p.push(`<text x="170" y="320" class="map-label" text-anchor="middle">5th St (south)</text>`);
  // compass
  p.push(`<g class="map-compass" transform="translate(304,30)"><circle r="13"/><text y="4" text-anchor="middle">N↑</text></g>`);

  // other buildings (grey)
  const onRoute = route ? [route.from.id, route.to.id] : [];
  BUILDINGS.filter(b => !onRoute.includes(b.id)).forEach(b => {
    p.push(`<g class="map-bldg"><rect x="${MX(b.x) - 9}" y="${MY(b.y) - 7}" width="18" height="14" rx="3"/>
      <text x="${MX(b.x)}" y="${MY(b.y) + 19}" text-anchor="middle">${esc(b.short)}</text></g>`);
  });

  if (route) {
    const pts = routePoints(route);
    const poly = pts.map(q => `${q.x},${q.y}`).join(" ");
    p.push(`<polyline points="${poly}" class="map-route-bg"/>`);
    p.push(`<polyline points="${poly}" class="map-route"/>`);
    if (withYou) p.push(`<polyline id="${svgId}-done" points="" class="map-route-done"/>`);

    // direction arrows + numbered step markers on each leg
    for (let i = 0; i < pts.length - 1; i++) {
      p.push(arrowAt(pts[i], pts[i + 1], 0.78));
      const mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2;
      p.push(`<g class="map-step"><circle cx="${mx}" cy="${my}" r="9"/><text x="${mx}" y="${my + 3.5}" text-anchor="middle">${i + 1}</text></g>`);
    }

    // start + destination
    const s = pt(route.from), e = pt(route.to);
    p.push(`<circle cx="${s.x}" cy="${s.y}" r="9" fill="var(--dir-green)" stroke="white" stroke-width="3"/>`);
    p.push(`<circle cx="${e.x}" cy="${e.y}" r="9" fill="var(--primary-color)" stroke="white" stroke-width="3"/>`);
    p.push(pinLabel(route.from, "Start · " + route.from.short, "start"));
    p.push(pinLabel(route.to, "Destination · " + route.to.short, "end"));

    if (withYou) {
      p.push(`<circle id="${svgId}-pulse" cx="${s.x}" cy="${s.y}" r="14" class="map-you-pulse"/>`);
      p.push(`<circle id="${svgId}-you" cx="${s.x}" cy="${s.y}" r="7" class="map-you"/>`);
    }
  }
  $(svgId).innerHTML = p.join("");
}

/* ---------- Screens ---------- */
const state = { route: null, anim: null };
function show(name) {
  if (name !== "trip") stopWalk();
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  $("screen-" + name).classList.add("active");
  window.scrollTo(0, 0);
}

/* ---------- Screen 1: choose buildings ---------- */
function fillSelects() {
  const opts = BUILDINGS.map(b => `<option value="${b.id}">${esc(b.name)}</option>`).join("");
  $("fromSelect").innerHTML = `<option value="" data-translate="ui132">Choose a starting building</option>` + opts;
  $("toSelect").innerHTML = `<option value="" data-translate="ui133">Choose a destination</option>` + opts;
  const last = load(KEYS.last, null);
  if (last) { $("fromSelect").value = last.from; $("toSelect").value = last.to; }
}

function renderLists() {
  const saved = load(KEYS.saved, []).filter(s => byId(s.from) && byId(s.to));
  $("savedList").innerHTML = saved.length ? saved.map((s, i) => `
    <div class="mini">
      <button class="mini-main" data-i="${i}" type="button">
        <span class="mini-icon">★</span>
        <span><strong>${esc(byId(s.from).short)} → ${esc(byId(s.to).short)}</strong>${s.room ? " · Room " + esc(s.room) : ""}<br>
        <span class="muted small">${esc(byId(s.to).name)}</span></span>
      </button>
      <button class="mini-x" data-i="${i}" type="button" aria-label="Remove saved route">✕</button>
    </div>`).join("") : `<p class="muted empty">Save routes you walk often, like your way to class.</p>`;
  $("savedList").querySelectorAll(".mini-main").forEach(b => b.onclick = () => {
    const s = saved[b.dataset.i]; openRoute(s.from, s.to, s.room);
  });
  $("savedList").querySelectorAll(".mini-x").forEach(b => b.onclick = () => {
    saved.splice(b.dataset.i, 1); store(KEYS.saved, saved); renderLists(); toast("Route removed");
  });

  const recent = load(KEYS.recent, []).filter(r => byId(r.from) && byId(r.to));
  $("recentList").innerHTML = recent.length ? recent.slice(0, 5).map((r, i) => `
    <button class="mini" data-i="${i}" type="button">
      <span class="mini-icon">↺</span>
      <span><strong>${esc(byId(r.from).short)} → ${esc(byId(r.to).short)}</strong>${r.room ? " · Room " + esc(r.room) : ""}<br>
      <span class="muted small">${esc(r.when)}</span></span>
    </button>`).join("") : `<p class="muted empty">Routes you look up will appear here.</p>`;
  $("recentList").querySelectorAll(".mini").forEach(b => b.onclick = () => {
    const r = recent[b.dataset.i]; openRoute(r.from, r.to, r.room);
  });
}

$("swapBtn").onclick = () => {
  const f = $("fromSelect").value;
  $("fromSelect").value = $("toSelect").value;
  $("toSelect").value = f;
};

function showError(msg) { $("formError").textContent = msg; }
["fromSelect", "toSelect", "roomInput"].forEach(id => $(id).addEventListener("input", () => showError("")));

$("goBtn").onclick = () => {
  const from = $("fromSelect").value, to = $("toSelect").value;
  const room = $("roomInput").value.trim();
  if (!from || !to) return showError("Please choose both a starting building and a destination.");
  if (from === to) return showError("You're already there! Choose a different destination.");
  if (room && !/^[A-Za-z]?\d{1,4}[A-Za-z]?$/.test(room)) return showError("Room numbers look like 204 or B12.");
  showError("");
  openRoute(from, to, room);
};

/* ---------- Screen 2: route overview ---------- */
function stepsHtml(steps) {
  return steps.map((s, i) => `
    <li data-i="${i}"><span class="step-num">${s.kind === "arrive" ? "★" : i + 1}</span><div>${esc(s.text)}</div></li>`).join("");
}

function openRoute(fromId, toId, room = "") {
  state.route = buildRoute(byId(fromId), byId(toId), room);
  store(KEYS.last, { from: fromId, to: toId });

  const recent = load(KEYS.recent, []).filter(r => !(r.from === fromId && r.to === toId && (r.room || "") === room));
  recent.unshift({ from: fromId, to: toId, room,
    when: new Date().toLocaleString("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" }) });
  store(KEYS.recent, recent.slice(0, 8));

  const r = state.route;
  const arrive = new Date(Date.now() + r.mins * 60000).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  $("summary").innerHTML = `
    <div class="summary-top"><span class="summary-mins">${r.mins} min walk</span><span class="muted">${feet(r.totalM)} ft · arrive ~${arrive}</span></div>
    <div class="summary-route"><span class="dot dot-start"></span>${esc(r.from.name)}</div>
    <div class="summary-route"><span class="dot dot-end"></span>${esc(r.to.name)}${r.room ? " · Room " + esc(r.room) : ""}</div>
    <p class="summary-hint">${esc(r.hint)}</p>`;
  $("steps").innerHTML = stepsHtml(r.steps);
  drawMap("map", r);
  updateSave();
  show("detail");
}

const sameRoute = s => s.from === state.route.from.id && s.to === state.route.to.id && (s.room || "") === (state.route.room || "");
function updateSave() {
  const on = load(KEYS.saved, []).some(sameRoute);
  $("saveBtn").textContent = on ? CHIPTranslation.t("ui134") : CHIPTranslation.t("ui69");
}
$("saveBtn").onclick = () => {
  let saved = load(KEYS.saved, []);
  if (saved.some(sameRoute)) { saved = saved.filter(s => !sameRoute(s)); toast("Removed from saved routes"); }
  else { saved.unshift({ from: state.route.from.id, to: state.route.to.id, room: state.route.room }); toast("Route saved"); }
  store(KEYS.saved, saved);
  updateSave();
};
$("backToSearch").onclick = () => { renderLists(); show("start"); };

/* ---------- Screen 3: walking (advances automatically) ---------- */
// The prototype has no real GPS, so walking is simulated: the blue dot moves
// along the route and the current step updates by itself.
$("startBtn").onclick = startWalk;
$("backToRoute").onclick = () => show("detail");
$("endBtn").onclick = () => { show("detail"); toast("Walk ended"); };
$("pauseBtn").onclick = () => {
  const a = state.anim;
  if (!a) return;
  a.paused = !a.paused;
  $("pauseBtn").textContent = a.paused ? CHIPTranslation.t("ui135") : CHIPTranslation.t("ui72");
};

function startWalk() {
  const r = state.route;
  drawMap("tripMap", r, true);
  $("tripSteps").innerHTML = stepsHtml(r.steps);
  $("pauseBtn").textContent = CHIPTranslation.t("ui72");
  show("trip");

  const pts = routePoints(r);
  const segs = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    segs.push({ a: pts[i], b: pts[i + 1], start: total, len });
    total += len;
  }
  // Demo speed: the whole walk plays in 8–14 seconds.
  const duration = Math.min(14000, Math.max(8000, total * 45));
  state.anim = { pts, segs, total, duration, elapsed: 0, last: performance.now(), paused: false, step: -1, raf: 0 };
  state.anim.raf = requestAnimationFrame(tick);
}

function stopWalk() {
  if (state.anim) cancelAnimationFrame(state.anim.raf);
  state.anim = null;
}

function tick(now) {
  const a = state.anim;
  if (!a) return;
  if (!a.paused) a.elapsed += now - a.last;
  a.last = now;
  const prog = Math.min(1, a.elapsed / a.duration);
  const d = prog * a.total;

  // position of the blue dot
  let seg = a.segs[a.segs.length - 1];
  for (const s of a.segs) if (d <= s.start + s.len) { seg = s; break; }
  const t = seg.len ? (d - seg.start) / seg.len : 1;
  const x = seg.a.x + (seg.b.x - seg.a.x) * t, y = seg.a.y + (seg.b.y - seg.a.y) * t;
  ["tripMap-you", "tripMap-pulse"].forEach(id => { $(id).setAttribute("cx", x); $(id).setAttribute("cy", y); });
  const done = a.pts.filter((p, i) => i === 0 || a.segs[i - 1].start + a.segs[i - 1].len <= d);
  $("tripMap-done").setAttribute("points", [...done, { x, y }].map(p => `${p.x},${p.y}`).join(" "));

  // which step we are on (step i = leg i; last step = arrived)
  const steps = state.route.steps;
  const stepIdx = prog >= 1 ? steps.length - 1 : a.segs.indexOf(seg);
  if (stepIdx !== a.step) { a.step = stepIdx; renderTripStep(stepIdx); }

  const left = Math.round(state.route.totalM * (1 - prog));
  $("tripBar").style.width = (prog * 100) + "%";
  $("tripMeta").textContent = prog < 1 ? `${feet(left)} ft · about ${walkMins(left)} min to go` : CHIPTranslation.t("ui136");

  if (prog >= 1) { setTimeout(() => { if (state.anim === a) arrived(); }, 1300); return; }
  a.raf = requestAnimationFrame(tick);
}

function renderTripStep(i) {
  const steps = state.route.steps;
  $("tripCount").textContent = steps[i].kind === "arrive" ? "ARRIVED" : `STEP ${i + 1} OF ${steps.length - 1}`;
  $("tripText").textContent = steps[i].text;
  $("tripSteps").querySelectorAll("li").forEach((li, k) => {
    li.classList.toggle("done", k < i);
    li.classList.toggle("current", k === i);
  });
}

/* ---------- Screen 4: arrived ---------- */
function arrived() {
  const r = state.route;
  $("arrivedTitle").textContent = `You've arrived at ${r.to.short}!`;
  $("arrivedText").textContent = r.room
    ? `Head to Room ${r.room}, ${floorText(r.room) || "inside"}.`
    : `You walked about ${feet(r.totalM)} ft in ${r.mins} min.`;
  show("arrived");
}
$("doneBtn").onclick = () => { renderLists(); show("start"); };

/* ---------- Init ---------- */
// Other pages can link here, e.g. directions/index.html?from=library&to=babbio&room=122
fillSelects();
renderLists();
const q = new URLSearchParams(location.search);
if (byId(q.get("from") || "") && byId(q.get("to") || "") && q.get("from") !== q.get("to")) {
  openRoute(q.get("from"), q.get("to"), q.get("room") || "");
} else if (byId(q.get("to") || "")) {
  $("toSelect").value = q.get("to");
}
