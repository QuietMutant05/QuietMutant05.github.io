// FinVader in the browser: a line-by-line port of vaderSentiment 3.3.2 (Hutto & Gilbert, 2014)
// plus the finance words this project adds. Lexicon and rules are exported from the Python package.
const FinVader = (D => {
  const PUNCT = "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~";
  const lex = D.lex, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const isUpper = w => { let cased = false; for (const ch of w) { const u = ch.toUpperCase(), l = ch.toLowerCase();
    if (u !== l) { if (ch !== u) return false; cased = true; } } return cased; };
  const strip = w => { let a = 0, b = w.length; while (a < b && PUNCT.includes(w[a])) a++; while (b > a && PUNCT.includes(w[b - 1])) b--; return w.slice(a, b); };
  const stripIfWord = t => { const s = strip(t); return [...s].length <= 2 ? t : s; };
  const negated = words => { words = words.map(w => String(w).toLowerCase());
    if (D.negate.some(n => words.includes(n))) return true; return words.some(w => w.includes("n't")); };
  const normalize = (s, a = 15) => Math.max(-1, Math.min(1, s / Math.sqrt(s * s + a)));
  const scalar = (word, valence, capDiff) => { let s = 0; const wl = word.toLowerCase();
    if (has(D.booster, wl)) { s = D.booster[wl]; if (valence < 0) s *= -1;
      if (isUpper(word) && capDiff) s += valence > 0 ? D.C_INCR : -D.C_INCR; } return s; };

  function negationCheck(v, w, st, i) {
    const L = w.map(x => String(x).toLowerCase()); const at = k => L[k < 0 ? L.length + k : k];
    if (st === 0 && negated([at(i - 1)])) v *= D.N_SCALAR;
    if (st === 1) {
      if (at(i - 2) === "never" && (at(i - 1) === "so" || at(i - 1) === "this")) v *= 1.25;
      else if (at(i - 2) === "without" && at(i - 1) === "doubt") {}
      else if (negated([at(i - 2)])) v *= D.N_SCALAR;
    }
    if (st === 2) {
      if (at(i - 3) === "never" && (at(i - 2) === "so" || at(i - 2) === "this") || (at(i - 1) === "so" || at(i - 1) === "this")) v *= 1.25;
      else if (at(i - 3) === "without" && (at(i - 2) === "doubt" || at(i - 1) === "doubt")) {}
      else if (negated([at(i - 3)])) v *= D.N_SCALAR;
    }
    return v;
  }
  function idioms(v, w, i) {
    const L = w.map(x => String(x).toLowerCase()); const at = k => L[k < 0 ? L.length + k : k];
    const onezero = `${at(i - 1)} ${at(i)}`, twoonezero = `${at(i - 2)} ${at(i - 1)} ${at(i)}`, twoone = `${at(i - 2)} ${at(i - 1)}`,
      threetwoone = `${at(i - 3)} ${at(i - 2)} ${at(i - 1)}`, threetwo = `${at(i - 3)} ${at(i - 2)}`;
    for (const s of [onezero, twoonezero, twoone, threetwoone, threetwo]) if (has(D.special, s)) { v = D.special[s]; break; }
    if (L.length - 1 > i) { const s = `${L[i]} ${L[i + 1]}`; if (has(D.special, s)) v = D.special[s]; }
    if (L.length - 1 > i + 1) { const s = `${L[i]} ${L[i + 1]} ${L[i + 2]}`; if (has(D.special, s)) v = D.special[s]; }
    for (const g of [threetwoone, threetwo, twoone]) if (has(D.booster, g)) v += D.booster[g];
    return v;
  }
  function leastCheck(v, w, i) {
    if (i > 1 && !has(lex, w[i - 1].toLowerCase()) && w[i - 1].toLowerCase() === "least") {
      if (w[i - 2].toLowerCase() !== "at" && w[i - 2].toLowerCase() !== "very") v *= D.N_SCALAR;
    } else if (i > 0 && !has(lex, w[i - 1].toLowerCase()) && w[i - 1].toLowerCase() === "least") v *= D.N_SCALAR;
    return v;
  }
  function valenceOf(w, capDiff, item, i) {
    const il = item.toLowerCase(); if (!has(lex, il)) return 0;
    let v = lex[il];
    if (il === "no" && i !== w.length - 1 && has(lex, w[i + 1].toLowerCase())) v = 0;
    if ((i > 0 && w[i - 1].toLowerCase() === "no") || (i > 1 && w[i - 2].toLowerCase() === "no")
        || (i > 2 && w[i - 3].toLowerCase() === "no" && ["or", "nor"].includes(w[i - 1].toLowerCase()))) v = lex[il] * D.N_SCALAR;
    if (isUpper(item) && capDiff) v += v > 0 ? D.C_INCR : -D.C_INCR;
    for (let st = 0; st < 3; st++) {
      if (i > st && !has(lex, w[i - (st + 1)].toLowerCase())) {
        let s = scalar(w[i - (st + 1)], v, capDiff);
        if (st === 1 && s !== 0) s *= 0.95;
        if (st === 2 && s !== 0) s *= 0.9;
        v += s; v = negationCheck(v, w, st, i);
        if (st === 2) v = idioms(v, w, i);
      }
    }
    return leastCheck(v, w, i);
  }
  function butCheck(w, s) {
    const L = w.map(x => String(x).toLowerCase()); const bi = L.indexOf("but"); if (bi < 0) return s;
    // Same as the Python: each value is looked up by its first occurrence.
    for (const x of [...s]) { const si = s.indexOf(x); if (si < 0) continue;
      if (si < bi) s[si] = x * 0.5; else if (si > bi) s[si] = x * 1.5; }
    return s;
  }
  function compound(text) {
    let t = "", prev = true;
    for (const ch of text) { if (has(D.emoji, ch)) { if (!prev) t += " "; t += D.emoji[ch]; prev = false; } else { t += ch; prev = ch === " "; } }
    t = t.trim();
    const w = t.split(/\s+/).filter(Boolean).map(stripIfWord);
    const capDiff = (() => { const n = w.filter(isUpper).length, d = w.length - n; return d > 0 && d < w.length; })();
    let s = [];
    w.forEach((item, i) => {
      if (has(D.booster, item.toLowerCase())) { s.push(0); return; }
      if (i < w.length - 1 && item.toLowerCase() === "kind" && w[i + 1].toLowerCase() === "of") { s.push(0); return; }
      s.push(valenceOf(w, capDiff, item, i));
    });
    s = butCheck(w, s);
    if (!s.length) return 0;
    let sum = s.reduce((a, b) => a + b, 0);
    const ep = Math.min((t.match(/!/g) || []).length, 4) * 0.292, qn = (t.match(/\?/g) || []).length;
    const amp = ep + (qn > 1 ? (qn <= 3 ? qn * 0.18 : 0.96) : 0);
    if (sum > 0) sum += amp; else if (sum < 0) sum -= amp;
    return normalize(sum);
  }
  const URL_RE = /https?:\/\/\S+/g, MENTION = /@\w+/g, CASHTAG = /\$[A-Za-z][A-Za-z.\-]{0,5}/g;
  const clean = x => x.replace(URL_RE, " ").replace(MENTION, " ").replace(/^RT\s+:?/, " ").replace(CASHTAG, " ").trim();
  const label = c => c >= 0.05 ? "Bullish" : c <= -0.05 ? "Bearish" : "Neutral";
  const r = (x, d) => Number(x.toFixed(d));
  // Same output as the full site's /api/score.
  function score(text) {
    const lines = text.split(/\r\n|\r|\n/).map(l => l.trim()).filter(Boolean).slice(0, 25);
    if (!lines.length) throw new Error("Type or paste some text first.");
    const items = lines.map(line => {
      const c = clean(line), comp = Math.fround(r(compound(c), 4));
      const words = new Set((c.toLowerCase().match(/[a-z]+/g) || []));
      const tokens = (c.match(/[A-Za-z']+|[^A-Za-z']+/g) || []).map(tok => {
        const v = /^[A-Za-z]/.test(tok) && has(lex, tok.toLowerCase()) ? lex[tok.toLowerCase()] : null;
        return [tok, v == null ? null : r(v, 2)];
      });
      return {text: line, compound: r(comp, 3), label: label(comp), bullish_words: D.bull.some(x => words.has(x)),
              bearish_words: D.bear.some(x => words.has(x)), tokens};
    });
    const mean = items.reduce((a, b) => a + b.compound, 0) / items.length;
    return {items, mean: r(mean, 3), label: label(mean)};
  }
  return {compound, score, clean};
});
if (typeof module !== "undefined") module.exports = FinVader;
