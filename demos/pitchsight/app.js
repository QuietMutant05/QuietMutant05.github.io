{
const COLAB = "https://colab.research.google.com/github/QuietMutant05/pitchsight/blob/main/notebooks/try_your_clip.ipynb";
const EXAMPLES = ["When did Green's press break?", "Did any press win the ball back?", "Who was the fastest player?",
  "How high was White's defensive line?", "Who controlled the space?", "When did White lose the ball?", "Who scored?"];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
startClock($("#clock"));
$("#tryTop").href = $("#tryBtn").href = COLAB;

// The board plays while it's on screen, unless the visitor paused it or prefers less motion.
const board = $("#board"), clip = $("#moment");
let paused = calm, auto = false;
board.addEventListener("pause", () => { if (!auto) paused = true; auto = false; });
board.addEventListener("play", () => { paused = false; });
new IntersectionObserver(([e]) => {
  if (e.isIntersecting && !paused) board.play().catch(() => {});
  else if (!e.isIntersecting && !board.paused) { auto = true; board.pause(); }
}, { threshold: .35 }).observe(board);

// Moment player: 2 s before to 3 s after, the same window the Python app cuts.
let stopAt = null, current = null;
function seek(t, play) {
  const go = () => { clip.currentTime = play ? Math.max(0, t - 2) : t; if (play) clip.play().catch(() => {}); };
  clip.readyState ? go() : clip.addEventListener("loadedmetadata", go, { once: true });
}
function showMoment(m, play) {
  current = m; stopAt = m.t + 3;
  clip.pause();
  seek(m.t, play);
  $("#mLabel").innerHTML = `<b>${m.t.toFixed(1)} s</b> ${esc(m.label)}`;
  $("#replay").hidden = false;
  $$("#moments button").forEach(b => b.classList.toggle("on", +b.dataset.t === m.t));
}
clip.addEventListener("timeupdate", () => {
  if (stopAt != null && clip.currentTime >= stopAt) clip.pause();
  $$(".lane i").forEach(i => { i.style.left = 100 * clip.currentTime / 30 + "%"; });
});
$("#replay").onclick = () => current && showMoment(current, true);

fetch("data/index.json").then(r => { if (!r.ok) throw 0; return r.json(); }).then(index => {
  function run(question, play = true) {
    const r = PitchAsk(question, index);
    $("#answer").textContent = r.answer;
    $("#moments").innerHTML = r.moments.map(m => `<button data-t="${m.t}"><b>${m.t.toFixed(1)} s</b><span>${esc(m.label)}</span></button>`).join("");
    $$("#moments button").forEach((b, i) => { b.onclick = () => showMoment(r.moments[i], true); });
    if (r.moments.length) return showMoment(r.moments[0], play);
    clip.pause(); current = null;
    $("#mLabel").textContent = "This answer has no single moment to show."; $("#replay").hidden = true;
  }
  $("#askForm").onsubmit = e => { e.preventDefault(); run($("#q").value); };
  $("#chips").innerHTML = EXAMPLES.map(x => `<button class="chip" type="button">${esc(x)}</button>`).join("");
  $$("#chips .chip").forEach((b, i) => { b.onclick = () => { $("#q").value = EXAMPLES[i]; run(EXAMPLES[i]); }; });

  // Timeline of the clip: every press, pass and clear turnover, each one tappable.
  const T = index.summary.clip_seconds, ev = index.events;
  const lanes = [
    ["Presses", ev.filter(e => e.type === "press").map(e => ({ t: e.t, end: e.end_t, team: e.pressing_team, label: `${e.pressing_team} press, up to ${e.max_players} player${e.max_players > 1 ? "s" : ""}` }))],
    ["Passes", ev.filter(e => e.type === "pass").map(e => ({ t: e.t, team: e.team, label: `${e.team} pass` }))],
    ["Ball won", ev.filter(e => e.type === "possession_won" && e.kept_s >= 1).map(e => ({ t: e.t, team: e.team, label: `${e.team} win the ball` }))],
  ];
  $("#lanes").innerHTML = lanes.map(([n, items], l) => `<span>${n}</span><div class="lane">${items.map((m, i) =>
    `<button class="${esc(m.team)}" data-l="${l}" data-i="${i}" style="left:${100 * m.t / T}%;width:${100 * ((m.end ?? m.t) - m.t) / T}%" aria-label="${m.t.toFixed(1)} seconds: ${esc(m.label)}" title="${m.t.toFixed(1)} s: ${esc(m.label)}"></button>`).join("")}<i></i></div>`).join("") +
    `<span></span><div class="axis"><span>0 s</span><span>10 s</span><span>20 s</span><span>30 s</span></div><div class="key"><span>White</span><span>Green</span></div>`;
  $("#lanes").onclick = e => { const b = e.target.closest("button"); if (b) showMoment(lanes[b.dataset.l][1][b.dataset.i], true); };

  $("#goAsk").onclick = () => { $("#w-ask").scrollIntoView({ behavior: calm ? "auto" : "smooth" }); $("#q").focus({ preventScroll: true }); };
  $("#q").value = EXAMPLES[0];
  run(EXAMPLES[0], false);
}).catch(() => { $("#answer").textContent = "The match data didn't load. Refresh the page to try again."; });
}
