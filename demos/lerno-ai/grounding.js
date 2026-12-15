// Port of lerno/grounding.py check_sentences and the /api/check response, for the preview.
const LernoCheck = (() => {
  const STOP = new Set("a an and are as at be by for from how in is it of on or that the this to was what when where which who why with does do can you explain".split(" "));
  const CONN = new Set("let us see look now next first then so here example examples step steps closer more detail details summary summarise summarize recap together start begin note".split(" "));
  const tokenize = t => (String(t).toLowerCase().match(/[a-z0-9]+/g) || []).filter(x => !STOP.has(x));
  const stem = t => { for (const s of ["ies", "es", "s", "ing", "ed"]) if (t.length > s.length + 3 && t.endsWith(s)) return t.slice(0, -s.length); return t; };
  const numRe = () => /\b\d[\d,.]*\b/g;
  const pyList = a => "[" + a.join(", ") + "]";
  const pct0 = x => { const v = x * 100, f = Math.floor(v); return (v - f === 0.5 ? (f % 2 ? f + 1 : f) : Math.round(v)) + "%"; };
  const r3 = x => Math.round(x * 1000) / 1000;
  return function check(req) {
    const sources = req.sources, minSup = req.min_support ?? 0.6;
    const byId = new Map(sources.map(s => [s.id, s]));
    const checks = req.sentences.map(s => {
      const words = new Set(tokenize(s.text).filter(t => !/^[0-9]+$/.test(t) && !CONN.has(t)).map(stem));
      const problems = [];
      const unknown = s.citations.filter(i => !byId.has(i));
      if (unknown.length) problems.push(`cites sources that were not provided: ${pyList(unknown)}`);
      const cited = s.citations.filter(i => byId.has(i)).map(i => byId.get(i).text).join(" ");
      if (!words.size && !numRe().test(s.text)) return {text: s.text, citations: s.citations, support: 1.0, ok: !problems.length, problems};
      if (!s.citations.length) problems.push("states content but cites no source");
      const src = new Set(tokenize(cited).map(stem));
      let hit = 0; words.forEach(w => { if (src.has(w)) hit++; });
      const support = words.size ? hit / words.size : 1.0;
      if (s.citations.length && support < minSup) problems.push(`low support in cited text (${pct0(support)} of content words found)`);
      const missing = (s.text.match(numRe()) || []).filter(n => !cited.includes(n.replace(/[.,]+$/, "")));
      if (missing.length) problems.push(`numbers not found in cited text: ${pyList(missing.map(n => "'" + n + "'"))}`);
      return {text: s.text, citations: s.citations, support, ok: !problems.length, problems};
    });
    const srcWords = new Map(sources.map(s => [s.id, new Set(tokenize(s.text))]));
    const out = checks.map(c => {
      const cited = new Set(); c.citations.forEach(i => (srcWords.get(i) || []).forEach(w => cited.add(w)));
      const words = c.text.split(/\s+/).filter(Boolean).map(w => ({w, found: cited.has(w.toLowerCase()) || tokenize(w).some(t => cited.has(t))}));
      return {text: c.text, citations: c.citations, support: r3(c.support), ok: c.ok, problems: c.problems, words};
    });
    const ratio = checks.length ? checks.filter(c => c.ok).length / checks.length : 1.0;
    return {checks: out, grounded_ratio: r3(ratio), min_support: minSup};
  };
})();
if (typeof module !== "undefined") module.exports = LernoCheck;
