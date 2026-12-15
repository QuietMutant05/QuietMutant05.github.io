// Preview: every screen comes from the real ForgetMe system, recorded along one walkthrough plus every single
// other step you could take from each point on it. The full site runs it live for each visitor.
{
  try { window.localStorage.getItem("x"); } catch (e) {
    const m = new Map();
    try { Object.defineProperty(window, "localStorage", {configurable: true, value: {getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k)}}); } catch (e2) {}
  }
  const G = fetch("data/graph.json").then(r => { if (!r.ok) throw new Error("Couldn't load the recorded demo"); return r.json(); });
  let cur = null;
  const norm = t => String(t || "").replace(/\s+/g, " ").trim().toLowerCase();
  const HINTS = ["Tap Load sample files to start.", "", "", "Search your files for “wooden bed frame”.",
    "Tap Run tonight's AI jobs to train the model on your listings.", "Jump ahead 10 days. Model training only had 7.",
    "Turn off Search in Permissions.", "Search for “wooden bed frame” again. It's blocked now.",
    "Tap Forget me to delete everything, with proof.",
    "Open the certificate and tap Change one number and check. Tap Start over to replay."];
  const bar = document.createElement("div");
  bar.id = "tourBar";
  bar.style.cssText = "position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:50;max-width:min(560px,calc(100% - 24px));padding:9px 14px;border-radius:14px;background:rgba(10,132,255,.92);color:#fff;font:14px/1.35 -apple-system,system-ui,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.25)";
  const tour = g => {
    const pos = g.main.indexOf(cur);
    bar.textContent = pos >= 0 ? (HINTS[pos] ? "Next: " + HINTS[pos] : "") : "You tried a step off the walkthrough. Tap Start over to replay it.";
    bar.hidden = !bar.textContent;
    if (!bar.isConnected && document.body) { document.body.append(bar); document.body.style.paddingBottom = "64px"; }
  };
  const go = async (g, key, miss) => {
    const e = (g.edges[cur] || {})[key];
    if (!e) {
      const pos = g.main.indexOf(cur);
      throw new Error(miss || (pos >= 0 && HINTS[pos] ? "This preview follows one walkthrough. Next: " + HINTS[pos] : "This preview covers one step off the walkthrough. Tap Start over to try more."));
    }
    if (e[0] === null) throw new Error(e[1].error);
    cur = e[0]; tour(g);
    return {...e[1], state: g.nodes[cur]};
  };
  window.api = async (path, body, opts = {}) => {
    const g = await G;
    if (cur === null) { cur = g.main[0]; tour(g); const q = document.getElementById("askQ"); if (q && !q.value) q.value = g.query; }
    const route = String(path).split("?")[0], b = body || {};
    switch (route) {
      case "/api/state": return g.nodes[cur];
      case "/api/session": cur = g.main[0]; tour(g); return {wiped: true};
      case "/api/reset": cur = g.main[0]; tour(g); return {message: "Started fresh.", state: g.nodes[cur]};
      case "/api/samples":
        if (!(g.edges[cur] || {}).samples && !g.nodes[cur].started) cur = g.main[0];
        return go(g, "samples");
      case "/api/permission": return go(g, b.on ? `perm:${b.purpose}:1:${b.days}` : `perm:${b.purpose}:0`);
      case "/api/ask": return go(g, "ask:" + norm(b.q), norm(b.q) === g.query ? null : "In this preview, search for “" + g.query + "”. The full site searches anything.");
      case "/api/jobs": return go(g, "jobs");
      case "/api/time": return go(g, "time:" + b.days, +b.days === 10 ? null : "In this preview, jump ahead 10 days (where the slider starts).");
      case "/api/ledger/tamper": return go(g, "tamper");
      case "/api/forget": return go(g, "forget");
      case "/api/certificate/verify": return {valid: JSON.stringify(b.cert) === JSON.stringify(g.nodes[cur].certificate)};
      case "/api/upload": throw new Error("Uploading your own files needs the full site. This preview uses the sample files.");
    }
    throw new Error("Not available in this preview");
  };
}
