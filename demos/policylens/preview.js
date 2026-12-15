// Preview: answers come from the real PolicyLens model, recorded for the three sample policies
// and the five suggested questions. The full site reads any policy you paste.
{
  const rec = fetch("data/recorded.json").then(r => { if (!r.ok) throw new Error("Couldn't load the recorded answers"); return r.json(); });
  const norm = t => String(t || "").replace(/\s+/g, " ").trim();
  const ONLY = "This preview only has the three sample policies. Pick one of the sample buttons.";
  const keyOf = (R, text) => { const t = norm(text); const s = R.status.samples.find(s => norm(s.text) === t); if (!s) throw new Error(ONLY); return s.key; };
  window.api = async (path, body) => {
    const R = await rec;
    switch (String(path).split("?")[0]) {
      case "/api/status": return R.status;
      case "/api/label": return R.labels[keyOf(R, body?.text)];
      case "/api/ask": {
        const k = keyOf(R, body?.text), q = norm(body?.question).toLowerCase();
        const hit = Object.entries(R.asks[k]).find(([qq]) => norm(qq).toLowerCase() === q);
        if (!hit) throw new Error("This preview only answers the five suggested questions. Tap one of them above.");
        return hit[1];
      }
    }
    throw new Error("Not available in this preview");
  };
}
