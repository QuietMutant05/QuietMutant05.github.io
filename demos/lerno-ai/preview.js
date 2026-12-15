// Preview: the fact checker runs right in your browser (a port that matched the real one on 415 test cases).
// Source search and the safety scanner show the real system's recorded results for the examples.
{
  const rec = fetch("data/recorded.json").then(r => { if (!r.ok) throw new Error("Couldn't load the recorded results"); return r.json(); });
  const norm = t => String(t || "").replace(/\s+/g, " ").trim();
  window.api = async (path, body) => {
    const R = await rec;
    switch (String(path).split("?")[0]) {
      case "/api/status": return R.status;
      case "/api/check": return LernoCheck(body);
      case "/api/sources": {
        if (body?.source !== "notes") throw new Error("Wikipedia search needs the full site. In this preview, switch to Sample notes and tap one of the example questions.");
        const q = norm(body?.query).toLowerCase();
        const hit = Object.entries(R.sources).find(([k]) => norm(k).toLowerCase() === q);
        if (!hit) throw new Error("This preview has search results for the example questions only. Tap one of them above.");
        return hit[1];
      }
      case "/api/safety": {
        const code = String(body?.code || "").replace(/\r\n/g, "\n");
        const hit = Object.entries(R.status.examples.safety).find(([, v]) => v.code === code);
        if (!hit) throw new Error("This preview scans the three example scenes only. The full site scans any code you paste.");
        return R.safety[hit[0]];
      }
    }
    throw new Error("Not available in this preview");
  };
}
