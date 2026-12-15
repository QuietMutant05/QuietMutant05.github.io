// Preview: answers the page's requests in the browser. Results come from files exported from the
// real system; tweet scoring runs a port of the same FinVader code (it matched the Python on 5,924 tweets).
{
  const get = async f => { const r = await fetch(f); if (!r.ok) throw new Error("Couldn't load " + f); return r.json(); };
  const results = get("data/results.json"), byTk = {};
  let fv = null;
  const stock = tk => byTk[tk] || (byTk[tk] = get("data/" + encodeURIComponent(tk) + ".json"));
  window.api = async (path, body) => {
    const [route, qs] = String(path).split("?"), sp = new URLSearchParams(qs || ""), q = k => sp.get(k);
    switch (route) {
      case "/api/summary": return (await results).summary;
      case "/api/backtest": return (await results).backtest;
      case "/api/score": fv = fv || FinVader(await get("data/vader.json")); return fv.score(String(body?.text || "").slice(0, 4000));
      case "/api/days": return (await stock(q("ticker"))).days;
      case "/api/day": { const d = (await stock(q("ticker"))).day[q("date")]; if (!d) throw new Error("No prediction for that stock and day"); return d; }
    }
    throw new Error("Not available in this preview");
  };
}
