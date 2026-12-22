// Ask the match, in the browser: a line-by-line port of rule_answer() in pitchsight/ask.py.
// It reads only data/index.json (the sample clip's tracking data). No server, no API key.
function PitchAsk(question, index) {
  question = String(question || "").trim();
  if (!question) return { answer: 'Ask me something about the clip, like "When did the press break?"', moments: [], source: "rules" };
  const q = question.toLowerCase(), has = re => re.test(q);
  const ev = index.events, sm = index.summary, teams = sm.teams;
  const f1 = x => Number(x).toFixed(1), sec = t => f1(t) + " s";
  const outcome = e => e.outcome.split(": ").slice(1).join(": ") || e.outcome;
  const named = teams.filter(t => q.includes(t.toLowerCase()));
  const team = named.length === 1 ? named[0] : null;
  const res = (answer, moments) => {
    const seen = new Set();
    return { answer, source: "rules", moments: moments.filter(m => !seen.has(m.t) && seen.add(m.t)) };
  };
  // First item with the largest key, like Python's max(); keys may be arrays.
  const maxBy = (a, key) => a.reduce((b, x) => {
    const p = [].concat(key(x)), r = [].concat(key(b));
    for (let i = 0; i < p.length; i++) if (p[i] !== r[i]) return p[i] > r[i] ? x : b;
    return b;
  });

  if (has(/\b(score|scored|goals?|shots?|fouls?|cards?|penalt|corner|free kick|referee|assist)/))
    return res("Goals, shots, fouls and set pieces aren't in the tracking data, so I can't answer that. " +
      "I can answer about pressing, passes, possession, turnovers, speed, distance, the defensive line and space controlled.", []);

  let presses = ev.filter(e => e.type === "press");
  const size = e => [e.max_players, e.seconds];
  if (has(/\bpress/)) {
    if (team) {
      const against = has(/against|under|beat|escape/);
      presses = presses.filter(e => (against ? e.pressed_team : e.pressing_team) === team);
    }
    if (!presses.length)
      return res("I didn't measure any pressing spell" + (team ? ` involving ${team}` : "") +
        " (opponents within 5 m of the ball carrier for at least 0.6 s).", []);
    const won = presses.filter(e => e.outcome.includes("won the ball"));
    if (has(/break|broke|broken|beat|escape|play(ed)? through|bypass/)) {
      const broken = presses.filter(e => e.outcome.startsWith("press broken"));
      if (!broken.length)
        return res("No press was broken" + (team && won.length ? `: every ${team} press ended with them winning the ball.` : "."),
          won.slice(0, 3).map(e => ({ t: e.outcome_t, label: outcome(e) })));
      const e = maxBy(broken, size), m = broken.length - 1;
      const extra = m ? ` ${m} other press${m > 1 ? "es were" : " was"} broken too.` : "";
      return res(`At ${sec(e.outcome_t)}: ${outcome(e)} after a ${sec(e.seconds)} ${e.pressing_team} press with up to ` +
        `${e.max_players} player${e.max_players > 1 ? "s" : ""}${e.zone ? " in the " + e.zone : ""}.${extra}`,
        [{ t: e.t, label: `${e.pressing_team} press starts` }, { t: e.outcome_t, label: outcome(e) }]);
    }
    if (has(/won|win|regain|turnover|work/)) {
      if (!won.length) return res("None of the measured presses won the ball back.", []);
      return res(`${won.length} of ${presses.length} presses won the ball back, first at ${sec(won[0].outcome_t)}.`,
        won.slice(0, 4).map(e => ({ t: e.outcome_t, label: outcome(e) })));
    }
    const e = maxBy(presses, size), tot = sm.pressing_seconds;
    return res(`The biggest press was ${e.pressing_team} at ${sec(e.t)}: up to ${e.max_players} players for ${sec(e.seconds)}` +
      `${e.zone ? " in the " + e.zone : ""}, and ${outcome(e)}. ` +
      `Pressing time overall: ${teams[0]} ${sec(tot[teams[0]])}, ${teams[1]} ${sec(tot[teams[1]])}.`,
      [{ t: e.t, label: `${e.pressing_team} press, ${e.max_players} players` }, { t: e.outcome_t, label: outcome(e) }]);
  }

  if (has(/\b(fast|fastest|sprint\w*|quick\w*|speed|pace|km)\b/)) {
    const p = sm.fastest_players.find(p => !team || p.team === team);
    if (!p) return res("I have no speed readings for that team.", []);
    return res(`The fastest reading was ${f1(p.km_h)} km/h by a ${p.team} player (track ${p.track}) at ${sec(p.t)}.`,
      [{ t: p.t, label: `${f1(p.km_h)} km/h` }]);
  }

  if (has(/distance|ran (the )?most|work ?rate|covered/)) {
    const d = sm.most_distance.find(p => !team || p.team === team);
    if (!d) return res("I have no distance readings for that team.", []);
    return res(`A ${d.team} player (track ${d.track}) covered the most ground: ${d.m} m in ${sec(sm.clip_seconds)}.`, []);
  }

  if (has(/offside|defensive line|back line|high line|line (was|is)|deep/)) {
    const deep = has(/deep|low|drop/), type = deep ? "deepest_defensive_line" : "highest_defensive_line";
    const c = ev.filter(e => e.type === type && (!team || e.team === team));
    if (!c.length) return res("The offside line wasn't measured for that team.", []);
    const e = maxBy(c, e => deep ? -e.m_from_own_goal : e.m_from_own_goal), word = deep ? "deepest" : "highest";
    const avg = sm.average_defensive_line_m_from_own_goal[e.team];
    return res(`${e.team}'s line was ${word} at ${sec(e.t)}, ${f1(e.m_from_own_goal)} m from their own goal` +
      `${avg != null ? ` (average ${f1(avg)} m)` : ""}.`, [{ t: e.t, label: `${word} ${e.team} line` }]);
  }

  if (has(/space|control|dominat|territory/)) {
    const key = index.timeline.length ? Object.keys(index.timeline[0]).find(k => k.startsWith("space_")) : null;
    const rows = key ? index.timeline.filter(r => key in r) : [];
    if (!rows.length) return res("Pitch control wasn't measured on this clip.", []);
    const a = teams[0], avgA = sm[`average_space_controlled_${a}_%`];
    const best = maxBy(rows, r => team !== teams[1] ? r[key] : -r[key]);
    const lead = team || (avgA >= 50 ? a : teams[1]);
    const avg = lead === a ? avgA : 100 - avgA, peak = lead === a ? best[key] : 100 - best[key];
    return res(`${lead} controlled ${avg}% of the visible space on average, peaking at ${peak}% around ${sec(best.t)}.`,
      [{ t: best.t, label: `${lead} ${peak}% of the space` }]);
  }

  if (has(/pass/)) {
    const ps = ev.filter(e => e.type === "pass" && (!team || e.team === team));
    if (!ps.length) return res("I didn't detect a completed pass" + (team ? ` by ${team}.` : "."), []);
    const fwd = ps.filter(e => "forward_m" in e);
    let best = fwd.length ? maxBy(fwd, e => e.forward_m) : ps[0];
    let txt = `Completed passes: ${teams.map(t => `${t} ${sm.passes[t]}`).join(", ")}.`;
    if (fwd.length && best.forward_m > 0)
      txt += ` The most progressive was ${best.team} at ${sec(best.t)}, ${f1(best.forward_m)} m forward.`;
    else if (fwd.length) {
      best = maxBy(fwd, e => e.length_m);
      txt += ` None of the measured passes went forward; the longest was ${best.team} at ${sec(best.t)}, ${f1(best.length_m)} m.`;
    }
    return res(txt, [best, ...ps.filter(e => e !== best)].slice(0, 4)
      .map(e => ({ t: e.t, label: `${e.team} pass` + ("length_m" in e ? `, ${f1(e.length_m)} m` : "") })));
  }

  if (has(/lose|lost|turn ?over|give away|gave away|won the ball|win the ball|regain|counter/)) {
    let w = ev.filter(e => e.type === "possession_won" && e.kept_s >= 1);
    if (team) w = w.filter(e => has(/lose|lost|give|gave/) ? e.team !== team : e.team === team);
    if (!w.length) return res("I didn't see the ball change hands" + (team ? " that way." : "."), []);
    w = w.slice(0, 4);
    return res((team ? "The clean turnovers were" : "The ball clearly changed hands") + " at " +
      w.map(e => `${sec(e.t)} (${e.team} won it${e.zone ? " in the " + e.zone : ""})`).join(", ") + ".",
      w.map(e => ({ t: e.t, label: `${e.team} win the ball` })));
  }

  const p = sm["possession_%"];
  if (has(/possession|ball more|had the ball|who (had|has)/)) {
    const both = `${teams[0]} ${p[teams[0]]}%, ${teams[1]} ${p[teams[1]]}% of the time`;
    if (p[teams[0]] === p[teams[1]]) return res(`Possession was level: ${both} someone had the ball.`, []);
    return res(`${maxBy(teams, t => p[t] || 0)} had more of the ball: ${both} someone had it.`, []);
  }

  const big = presses.length ? maxBy(presses, size) : null;
  let txt = `In ${sec(sm.clip_seconds)}: possession ${teams[0]} ${p[teams[0]]}% / ${teams[1]} ${p[teams[1]]}%, ` +
    `passes ${sm.passes[teams[0]]} / ${sm.passes[teams[1]]}.`;
  if (big) txt += ` The biggest press was ${big.pressing_team} at ${sec(big.t)}: ${outcome(big)}.`;
  txt += " I can answer about pressing, passes, possession, turnovers, speed, distance, the defensive line and space.";
  return res(txt, big ? [{ t: big.t, label: "biggest press" }] : []);
}
if (typeof module !== "undefined") module.exports = PitchAsk;
