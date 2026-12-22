// Player focus and team playbook: both draw from one clip's tracking data (data/<clip>.json) and one hidden video.
{
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
// `area` is the part of the video that shows the match, as shares of its width and height.
const CLIPS = {
  tv: { name: "TV camera", src: "data/board.mp4", poster: "data/board.jpg", area: [24 / 1920, 78 / 1080, 1240 / 1920, 698 / 1080], zoom: 9 },
  fixed: { name: "Fixed camera", src: "data/fixed.mp4", area: [0, 0, 1, 1], zoom: 7 },
  pano: { name: "Panorama", src: "data/pano.mp4", area: [0, 0, 1, 1], zoom: 8 },
};
const INK = { White: "#f4f6f8", Green: "#58d36c", Blue: "#4d8dff", Red: "#ff5b52", Yellow: "#ffd60a", Black: "#30343a", Grey: "#aab0b8", Orange: "#ff9f0a", Cyan: "#40c8e0", Purple: "#bf5af2" };
const GOLD = "#ffb800";
const v = $("#sv"), close = $("#fClose"), board = $("#fBoard"), trace = $("#fTrace"), wide = $("#pWide"), shape = $("#pBoard");
let key = "", D = null, me = null, team = 0, stopAt = null, ballTime = null, mark = null, shapeOf = null, cam = [], token = 0;
const cache = {};

const load = k => cache[k] ??= fetch(`data/${k}.json`).then(r => { if (!r.ok) throw 0; return r.json(); }).catch(e => { delete cache[k]; throw e; });
const at = (a, t) => {                       // value of a sampled series at time t, or null where the track is missing
  const i = t * D.hz, a0 = a[Math.floor(i)], a1 = a[Math.min(a.length - 1, Math.ceil(i))];
  return a0 == null ? null : a1 == null ? a0 : a0 + (a1 - a0) * (i % 1);
};
const col = n => INK[D.teams[n].name] || (n ? "#4d8dff" : "#f4f6f8");
const now = () => Math.min(v.currentTime || 0, D.seconds - .05);

function fit(c) {                            // match the canvas to its size on screen
  const r = Math.min(devicePixelRatio || 1, 2), w = Math.round(c.clientWidth * r), h = Math.round(c.clientHeight * r);
  if (w && (c.width !== w || c.height !== h)) { c.width = w; c.height = h; }
  return c.getContext("2d");
}
function pitch(g, w, h) {
  const s = Math.min((w - 12) / 105, (h - 12) / 68), ox = (w - 105 * s) / 2, oy = (h - 68 * s) / 2, P = (x, y) => [ox + x * s, oy + y * s];
  g.fillStyle = "#1c4a22"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#21552a"; for (let i = 0; i < 12; i += 2) g.fillRect(ox + i * 8.75 * s, oy, 8.75 * s, 68 * s);
  g.strokeStyle = "rgba(235,245,235,.6)"; g.lineWidth = Math.max(1, s / 7);
  const box = (x, y, a, b) => g.strokeRect(ox + x * s, oy + y * s, a * s, b * s);
  box(0, 0, 105, 68); box(0, 13.84, 16.5, 40.32); box(88.5, 13.84, 16.5, 40.32); box(0, 24.84, 5.5, 18.32); box(99.5, 24.84, 5.5, 18.32);
  g.beginPath(); g.moveTo(...P(52.5, 0)); g.lineTo(...P(52.5, 68)); g.stroke();
  g.beginPath(); g.arc(...P(52.5, 34), 9.15 * s, 0, 7); g.stroke();
  return { s, P };
}
const dot = (g, [x, y], r, fill, ring) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); if (ring) { g.strokeStyle = ring; g.lineWidth = r / 3; g.stroke(); } };
function path(g, P, p, t0, t1) {
  g.beginPath(); let on = false;
  for (let t = t0; ; t = Math.min(t1, t + 1 / D.hz)) {
    const x = at(p.x, t), y = at(p.y, t);
    if (x == null) on = false; else { const q = P(x / 10, y / 10); on ? g.lineTo(...q) : g.moveTo(...q); on = true; }
    if (t >= t1) break;
  }
  g.stroke();
}
function picture(g, w, h, sx, sy, sw, sh) {
  g.fillStyle = "#0b1f4b"; g.fillRect(0, 0, w, h);
  if (v.readyState >= 2) g.drawImage(v, sx, sy, sw, sh, 0, 0, w, h);
}

/* ---------- player focus ---------- */
function drawClose(t) {
  const g = fit(close), w = close.width, h = close.height, A = CLIPS[key].area, VW = v.videoWidth || 1280, VH = v.videoHeight || 720;
  const ax = A[0] * VW, ay = A[1] * VH, aw = A[2] * VW, ah = A[3] * VH;
  let near = null;                           // hold the last known spot where the track has a gap
  for (let i = Math.round(t * D.hz), k = 0; k < me.bx.length && near == null; k++) near = me.bx[i - k] != null ? i - k : me.bx[i + k] != null ? i + k : null;
  const here = at(me.bx, t), T = here == null ? near / D.hz : t;
  // steady the view: average the box over a second
  let X = 0, Y = 0, B = 0, n = 0;
  for (let u = T - .5; u <= T + .5; u += .125) { const i = Math.round(u * D.hz); if (me.bx[i] != null) { X += me.bx[i]; Y += me.by[i] - me.bh[i] / 2; B += me.bh[i]; n++; } }
  if (!n) { picture(g, w, h, ax, ay, aw, ah); return; }
  X = ax + X / n / 1e4 * aw; Y = ay + Y / n / 1e4 * ah; B = B / n / 1e4 * ah;
  let sh = Math.min(ah, Math.max(B * CLIPS[key].zoom, h / 5)), sw = sh * w / h; if (sw > aw) { sw = aw; sh = sw * h / w; }
  const sx = Math.min(ax + aw - sw, Math.max(ax, X - sw / 2)), sy = Math.min(ay + ah - sh, Math.max(ay, Y - sh / 2)), z = w / sw;
  picture(g, w, h, sx, sy, sw, sh);
  if (here == null) return;
  const fx = (ax + here / 1e4 * aw - sx) * z, fy = (ay + at(me.by, t) / 1e4 * ah - sy) * z, bh = at(me.bh, t) / 1e4 * ah * z;
  const s = g.createRadialGradient(fx, fy - bh / 2, bh * .55, fx, fy - bh / 2, bh * 1.5);
  s.addColorStop(0, "rgba(0,8,30,0)"); s.addColorStop(1, "rgba(0,8,30,.36)");
  g.fillStyle = s; g.fillRect(0, 0, w, h);
  g.strokeStyle = GOLD; g.lineWidth = Math.max(2, w / 260); g.beginPath(); g.ellipse(fx, fy, bh * .34, bh * .12, 0, 0, 7); g.stroke();
}
let hit = [];
function drawBoard(t) {
  const g = fit(board), { s, P } = pitch(g, board.width, board.height), r = Math.max(5, s * 1.15);
  g.lineCap = g.lineJoin = "round";
  g.strokeStyle = GOLD; g.lineWidth = s * .9;
  for (const q of me.runs) if (q.t < t) path(g, P, me, q.t, Math.min(t, q.end_t));
  g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = s * .35; path(g, P, me, Math.max(0, t - 4), t);
  hit = [];
  for (const p of D.players) {
    const x = at(p.x, t), y = at(p.y, t); if (x == null) continue;
    const q = P(x / 10, y / 10); hit.push([p, ...q]);
    if (p !== me) { g.globalAlpha = .38; dot(g, q, r, col(p.team)); g.globalAlpha = 1; }
  }
  const bx = at(D.ball.x, t); if (bx != null) dot(g, P(bx / 10, at(D.ball.y, t) / 10), r * .5, "#fff", "#000");
  const x = at(me.x, t); if (x != null) dot(g, P(x / 10, at(me.y, t) / 10), r * 1.35, col(me.team), GOLD);
}
function drawTrace(t) {
  const g = fit(trace), w = trace.width, h = trace.height, k = Math.min(devicePixelRatio || 1, 2), L = 26 * k, R = 6 * k, top = 8 * k, bot = h - 18 * k;
  const X = u => L + (w - L - R) * u / D.seconds, Y = q => bot - (bot - top) * q / 32, css = getComputedStyle(document.body);
  g.clearRect(0, 0, w, h); g.font = `${11 * k}px ${css.fontFamily}`; g.textBaseline = "middle"; g.fillStyle = css.getPropertyValue("--text2");
  g.lineWidth = k;
  for (const q of [0, 10, 20, 30]) { g.strokeStyle = "rgba(120,120,128,.3)"; g.beginPath(); g.moveTo(L, Y(q)); g.lineTo(w - R, Y(q)); g.stroke(); g.textAlign = "right"; g.fillText(q, L - 6 * k, Y(q)); }
  g.textAlign = "center"; for (const u of [0, 10, 20, 30]) g.fillText(u + " s", Math.min(w - 14 * k, Math.max(L + 6 * k, X(u))), h - 7 * k);
  g.fillStyle = "rgba(255,184,0,.26)"; for (const q of me.runs) g.fillRect(X(q.t), top, Math.max(2, X(q.end_t) - X(q.t)), bot - top);
  g.strokeStyle = css.getPropertyValue("--accent"); g.lineWidth = 2.2 * k; g.lineJoin = "round"; g.beginPath(); let on = false;
  me.v.forEach((q, i) => { if (q == null) on = false; else { on ? g.lineTo(X(i / D.hz), Y(q / 10)) : g.moveTo(X(i / D.hz), Y(q / 10)); on = true; } }); g.stroke();
  g.strokeStyle = css.getPropertyValue("--red"); g.lineWidth = 1.5 * k; g.beginPath(); g.moveTo(X(t), top); g.lineTo(X(t), bot); g.stroke();
}
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const GOING = { forward: "Towards goal", back: "Back towards own goal", across: "Across the pitch" };
function pick(p, jump) {
  me = p;
  $("#fWho").value = p.id;
  $("#fName").textContent = `${D.teams[p.team].name} player ${p.id}`;
  $("#fFacts").innerHTML = `<div><b>${p.top_km_h == null ? "–" : p.top_km_h.toFixed(0)}</b><span>km/h top speed</span></div><div><b>${p.metres}</b><span>m covered</span></div><div><b>${p.runs.length}</b><span>${p.runs.length === 1 ? "run" : "runs"}</span></div><div><b>${p.seen_s.toFixed(0)}</b><span>of ${D.seconds.toFixed(0)} s tracked</span></div>`;
  $("#fRuns").innerHTML = p.runs.length ? p.runs.map((r, i) => `<button class="run" type="button" data-i="${i}"><span class="spread"><b>${r.t.toFixed(1)} s · ${GOING[r.kind]}</b><span class="pill ${r.check.length ? "o" : "g"}">${r.check.length ? "check by eye" : "clean track"}</span></span><span>${esc(r.text)}</span>${r.check.length ? `<span class="faint">Why: ${esc(r.check.join("; "))}.</span>` : ""}</button>`).join("")
    : `<div class="muted">No run in this clip. A run is 15 km/h or more for at least a second, over 8 m or more.</div>`;
  $$("#fRuns .run").forEach((b, i) => { b.onclick = () => playFrom(p.runs[i].t - .8, p.runs[i].end_t + .8); });
  if (jump) seek(p.runs.length ? Math.max(0, p.runs[0].t - .8) : p.from_t);
  draw();
}

/* ---------- playbook ---------- */
function drawWide(t) {
  const g = fit(wide), w = wide.width, h = wide.height, A = CLIPS[key].area, VW = v.videoWidth || 1280, VH = v.videoHeight || 720;
  const ax = A[0] * VW, ay = A[1] * VH, aw = A[2] * VW, ah = A[3] * VH;
  let sh = ah, sw = sh * w / h; if (sw > aw) { sw = aw; sh = sw * h / w; }
  const c = cam.length ? at(cam, t) / 1e4 : .5;      // follow the play on the very wide pictures
  picture(g, w, h, Math.min(ax + aw - sw, Math.max(ax, ax + c * aw - sw / 2)), ay + (ah - sh) / 2, sw, sh);
}
function drawShape(t) {
  const g = fit(shape), { s, P } = pitch(g, shape.width, shape.height), T = D.playbook.teams[D.teams[team].name], S = shapeOf && T.shape[shapeOf], r = Math.max(5, s * 1.15);
  const own = D.teams[team].attacks === "right", U = (x, y) => own ? P(x, y) : P(105 - x, 68 - y);
  if (S && v.paused) {                       // the average block, one spot per player
    const q = S.spots.map(o => U(o.x, o.y)), hull = convex(q);
    g.beginPath(); hull.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fillStyle = "rgba(255,184,0,.2)"; g.fill(); g.strokeStyle = GOLD; g.lineWidth = s * .3; g.stroke();
    q.forEach(p => dot(g, p, r * 1.2, col(team), "#111"));
    $("#pCap").textContent = `Average spots ${{ with_ball: "with the ball", without_ball: "without the ball", whole_clip: "through the clip" }[shapeOf]}. ${D.teams[team].name} attack to the ${D.teams[team].attacks}.`;
    return;
  }
  for (const p of D.players) { const x = at(p.x, t), y = at(p.y, t); if (x == null) continue; g.globalAlpha = p.team === team ? 1 : .4; dot(g, P(x / 10, y / 10), p.id === mark ? r * 1.4 : r, col(p.team), p.id === mark ? GOLD : null); g.globalAlpha = 1; }
  const bx = at(D.ball.x, t); if (bx != null) dot(g, P(bx / 10, at(D.ball.y, t) / 10), r * .5, "#fff", "#000");
  $("#pCap").textContent = `${t.toFixed(1)} s, live. ${D.teams[team].name} attack to the ${D.teams[team].attacks}.`;
}
function convex(p) {
  p = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p;
  const X = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = q => { const h = []; for (const x of q) { while (h.length > 1 && X(h.at(-2), h.at(-1), x) <= 0) h.pop(); h.push(x); } h.pop(); return h; };
  return [...half(p), ...half([...p].reverse())];
}
const first = () => Object.keys(D.playbook.teams[D.teams[team].name].shape)[0];
function showBook() {
  $("#pTeams").innerHTML = D.teams.map((x, i) => `<button type="button" class="${i === team ? "on" : ""}" aria-pressed="${i === team}">${esc(x.name)}</button>`).join("");
  $$("#pTeams button").forEach((b, i) => { b.onclick = () => { team = i; mark = null; shapeOf = first(); v.pause(); showBook(); draw(); }; });
  const E = D.playbook.teams[D.teams[team].name].entries; let ch = "";
  $("#pBook").innerHTML = E.map((e, i) => {
    const head = e.chapter !== ch ? `<h4>${esc(ch = e.chapter)}</h4>` : "";
    const cls = e.evidence.startsWith("measured") ? "b" : e.n >= 3 ? "g" : e.n ? "o" : "b", sh = e.chapter === "Shape" ? `<button type="button" class="chip" data-shape="${e.title.startsWith("Without") ? "without_ball" : e.title.startsWith("With") ? "with_ball" : "whole_clip"}">Show the shape</button>` : "";
    return `${head}<div class="play"><div class="spread"><b>${esc(e.title)}</b><span class="pill ${cls}">${e.n >= 3 && cls !== "b" ? plural(e.n, "example") : esc(e.evidence)}</span></div><p>${esc(e.text)}</p><div class="chips">${sh}${e.moments.map((m, j) => `<button type="button" class="chip" data-e="${i}" data-m="${j}" title="${esc(m.label)}" aria-label="Watch ${m.t.toFixed(1)} seconds: ${esc(m.label)}">▶ ${m.t.toFixed(1)} s</button>`).join("")}</div></div>`;
  }).join("");
  $("#pNote").textContent = D.playbook.note;
}
$("#pBook").onclick = e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.shape) { v.pause(); shapeOf = b.dataset.shape; mark = null; draw(); return; }
  const m = D.playbook.teams[D.teams[team].name].entries[b.dataset.e].moments[b.dataset.m];
  mark = m.player ?? null; shapeOf = null; playFrom(m.t - 1, m.t + 3.5);
};

/* ---------- shared player ---------- */
function seek(t) { stopAt = null; t = Math.max(0, Math.min(D.seconds - .1, t)); v.readyState ? v.currentTime = t : v.addEventListener("loadedmetadata", () => { v.currentTime = t; }, { once: true }); }
function playFrom(t, end) { seek(t); stopAt = Math.min(D.seconds, end); v.play().catch(() => {}); }
function draw() {
  if (!D || !me) return;
  const t = now(); drawClose(t); drawBoard(t); drawTrace(t); drawWide(t); drawShape(t);
  $$(".sScrub").forEach(s => { if (document.activeElement !== s || !v.paused) s.value = t; });
  $$(".sTime").forEach(s => { s.textContent = `${t.toFixed(1)} s`; });
  $$(".sPlay").forEach(b => { b.textContent = v.paused ? "Play" : "Pause"; });
}
function loop() { if (v.paused || v.ended) return draw(); if (stopAt != null && v.currentTime >= stopAt) { v.pause(); stopAt = null; } draw(); requestAnimationFrame(loop); }
v.addEventListener("play", () => { document.querySelectorAll("video").forEach(o => { if (o !== v && !o.paused) o.pause(); }); loop(); });
["pause", "seeked", "loadeddata"].forEach(e => v.addEventListener(e, draw));
new ResizeObserver(draw).observe($("#w-focus"));
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", draw);
$$(".sPlay").forEach(b => { b.onclick = () => { stopAt = null; shapeOf = null; v.paused ? v.play().catch(() => {}) : v.pause(); }; });
$$(".sScrub").forEach(s => { s.oninput = () => { v.pause(); shapeOf = null; seek(+s.value); }; });
trace.onclick = e => { const r = trace.getBoundingClientRect(); v.pause(); seek((e.clientX - r.left - 26) / (r.width - 32) * D.seconds); };
board.onclick = e => {
  const r = board.getBoundingClientRect(), k = board.width / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k;
  const b = hit.map(q => [Math.hypot(q[1] - x, q[2] - y), q[0]]).sort((a, b) => a[0] - b[0])[0];
  if (b && b[0] < 26 * k) pick(b[1], false);
};
$("#fWho").onchange = e => { const p = D.players.find(p => p.id === +e.target.value); v.pause(); pick(p, true); };

async function open(k) {
  if (k === key) return;
  const mine = ++token; v.pause();
  $$(".sClips button").forEach(b => { const on = b.dataset.k === k; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
  let d; try { d = await load(k); } catch { if (mine === token) $("#fRuns").innerHTML = `<div class="muted">This clip's data didn't load. Pick the clip again to retry.</div>`, key = ""; return; }
  if (mine !== token) return;
  key = k; D = d; team = 0; mark = null; shapeOf = first(); stopAt = null;
  v.src = CLIPS[k].src; v.load();
  $$(".sScrub").forEach(s => { s.max = D.seconds.toFixed(1); });
  $("#fWho").innerHTML = D.teams.map((x, i) => `<optgroup label="${esc(x.name)}">${D.players.filter(p => p.team === i).map(p => `<option value="${p.id}">Player ${p.id}, ${plural(p.runs.length, "run")}</option>`).join("")}</optgroup>`).join("");
  // where the play is on the picture: the middle of all players, smoothed over about 2 seconds
  const m = D.ball.x.map((_, i) => { const q = D.players.map(p => p.bx[i]).filter(q => q != null).sort((a, b) => a - b); return q.length ? q[q.length >> 1] : 5000; }), W = Math.round(D.hz);
  cam = m.map((_, i) => { const q = m.slice(Math.max(0, i - W), i + W + 1); return q.reduce((a, b) => a + b, 0) / q.length; });
  showBook(); pick(D.players.find(p => p.id === D.pick) || D.players[0], true);
}
$$(".sClips").forEach(el => { el.innerHTML = Object.entries(CLIPS).map(([k, c]) => `<button type="button" data-k="${k}">${c.name}</button>`).join(""); el.onclick = e => { const b = e.target.closest("button"); if (b) open(b.dataset.k); }; });
document.addEventListener("click", e => { const b = e.target.closest("[data-clip]"); if (b) { open(b.dataset.clip); $("#w-focus").scrollIntoView({ behavior: calm ? "auto" : "smooth" }); } });
open("fixed");
}
