// Turns collected profile data into a green / yellow / red verdict using rules.json.
// Plain script (no imports) so Chrome can load it as a content script and node --test can require it.
(() => {
  const RANK = {red: 0, yellow: 1, green: 2};
  const POINTS = {red: 0, yellow: 0.5, green: 1};
  // What LinkedIn writes when a member has none, alone or in a sentence: "No verifications",
  // "Ada doesn't have any verifications yet." (straight or curly apostrophe), "não tem verificações".
  const NEGATIVE = /(?:\bno verifications?\b|\bnot verified\b|\b(?:doesn[’']t|does not) have any verifications?\b|\bhas no verifications?\b|nenhuma verificaç|não verificad|não (?:tem|possui) (?:nenhuma )?verificaç)/i;
  const year = s => { const m = String(s || '').match(/\b(?:19|20)\d{2}\b/); return m ? Number(m[0]) : null; };
  // "500+" -> 500, "1,234" and "1.234" -> 1234.
  const number = s => { const m = String(s || '').match(/\d[\d.,]*/); return m ? Number(m[0].replace(/[.,]/g, '')) : null; };

  function check(rule, data) {
    const raw = data?.[rule.field];
    switch (rule.type) {
      case 'year': {
        const y = year(raw);
        if (y == null) return {color: null, reason: 'Not available'};
        if (rule.redAfter != null && y > rule.redAfter) return {color: 'red', reason: `${y}, after ${rule.redAfter}`};
        if (rule.greenBefore != null && y < rule.greenBefore) return {color: 'green', reason: `${y}, before ${rule.greenBefore}`};
        return {color: 'yellow', reason: `${y}, from ${rule.greenBefore} to ${rule.redAfter}`};
      }
      case 'number': {
        const n = number(raw);
        if (n == null) return {color: null, reason: 'Not available'};
        if (rule.redBelow != null && n < rule.redBelow) return {color: 'red', reason: `${raw}, below ${rule.redBelow}`};
        if (rule.greenAtLeast == null || n >= rule.greenAtLeast) return {color: 'green', reason: `${raw}`};
        return {color: 'yellow', reason: `${raw}, below ${rule.greenAtLeast}`};
      }
      case 'present':
        return raw && !NEGATIVE.test(raw) ? {color: 'green', reason: raw} : {color: rule.ifMissing || 'yellow', reason: raw || 'None shown'};
      default:
        return {color: null, reason: `Unknown rule type "${rule.type}"`};
    }
  }

  function evaluate(config, data) {
    const results = (config?.rules || []).filter(r => r.enabled !== false).map(r => ({
      id: r.id, label: r.label || r.id, weight: Number(r.weight) || 0, hardGate: !!r.hardGate, ...check(r, data)
    }));
    const known = results.filter(r => r.color);
    const total = known.reduce((s, r) => s + r.weight, 0);
    const score = total ? known.reduce((s, r) => s + r.weight * POINTS[r.color], 0) / total : null;
    const v = config?.verdict || {};
    let rank = score == null ? null : score >= (v.greenAtLeast ?? 0.8) ? RANK.green : score >= (v.yellowAtLeast ?? 0.5) ? RANK.yellow : RANK.red;
    let reason = score == null ? 'No rule could be checked' : `Weighted score ${Math.round(score * 100)}%`;
    // Green only when every rule that could be checked is green (ADR-013): a good score made of one strong
    // signal and a weak one is yellow. Below green, the score still separates yellow from red.
    const weak = results.find(r => r.color && r.color !== 'green');
    if (v.greenOnlyIfAllGreen && rank === RANK.green && weak) { rank = RANK.yellow; reason = `Not every rule is green: ${weak.label}, ${weak.reason}`; }
    // A hard gate caps the result at its own color; an unchecked gate caps it at yellow. A gate only ever
    // lowers: a passed gate never makes a profile green when no scored rule could be checked (ADR-013).
    for (const r of results.filter(r => r.hardGate)) {
      const cap = r.color ? RANK[r.color] : RANK.yellow;
      if (rank == null && cap === RANK.green) continue;
      // On a tie below green the gate is still named, since it alone would give this color.
      if (rank == null || cap < rank || (cap === rank && cap < RANK.green)) { rank = cap; reason = r.color ? `Hard gate, ${r.label}: ${r.reason}` : `Hard gate not checked: ${r.label}`; }
    }
    // A rule with weight 0 that passes counts for nothing: the panel shows it as neutral, not as a good sign.
    for (const r of results) if (r.weight === 0 && r.color === 'green') r.neutral = true;
    const color = rank == null ? null : Object.keys(RANK).find(k => RANK[k] === rank);
    return {color, score, reason, results};
  }

  globalThis.ProfileSignalsVerdict = {evaluate, check};
})();
