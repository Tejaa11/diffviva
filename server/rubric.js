// Exact evidence complements MiniLM. A prediction and a reason are separate claims.
export function feeEvidence(answer) {
  const a = answer
    .toLowerCase()
    .replaceAll("≥", ">=")
    .replaceAll("₹", "")
    .replace(/\bforty\b/g, "40")
    .replace(/\bzero\b|\bfree\b|\bno (?:fee|charge)\b/g, "0");
  const has40 = /\b40\b/.test(a),
    has0 = /\b0\b/.test(a);
  const old = a.match(
    /\b(?:old|previous|previously|original|before)\b[^.,;\n]{0,36}?\b(40|0)\b/,
  )?.[1];
  const now = a.match(
    /\b(?:new|now|updated|after)\b[^.,;\n]{0,36}?\b(40|0)\b/,
  )?.[1];
  const reversed =
    old === "0" || now === "40" || /\b0\s*(?:to|→|->)\s*40\b/.test(a);
  const contrary =
    /(?:\b(?:new|now|updated)\b|>=)(?:(?!\bold\b)[^.;]){0,42}(?:excludes?|rejects?|ignores?|does(?:n't| not) (?:count|allow|include|accept))\s+(?:the |an )?(?:equal|exact|500|threshold)|>= (?:is )?strict|(?:^|because |since |as )(?:it |the comparison |the new condition )?(?:excludes? equality|does not include equality)|both [\w ]{0,14}\b0\b|same fee/.test(
      a,
    );
  const explains =
    />=|greater than or equal|inclusive|includes? (?:the |an )?(?:exact|equal|boundary|threshold|500|limit)|counts? (?:at )?(?:exactly )?500|(?:500|equality) (?:now )?(?:counts|qualifies|passes)|allows? (?:an )?equal|at least|equal(?:s)? (?:sign|to)|accepts? (?:the )?(?:threshold|equal|500)/.test(
      a,
    );
  return { has40, has0, reversed, contrary, explains };
}
export function gradeCheckout(kind, answer) {
  const a = answer.toLowerCase(),
    { has40, has0, reversed, contrary, explains } = feeEvidence(a);
  const has = (n) => new RegExp("\\b" + n + "\\b").test(a);
  switch (kind) {
    case "fee":
      if (contrary || reversed || !(has40 && has0)) return "revise";
      return explains ? "strong" : "partial";
    case "equality":
      if (contrary || has40 || /not free/.test(a)) return "revise";
      return explains && has0
        ? "strong"
        : explains || has0
          ? "partial"
          : "revise";
    case "why":
      return explains && !contrary ? "strong" : "revise";
    case "boundary": {
      const fees =
        a
          .replace(/\b(?:499|500|501)\b/g, "")
          .replace(/zero|free/g, "0")
          .match(/\d+/g) || [];
      if (
        has(499) &&
        has(500) &&
        has(501) &&
        (fees.join(",") === "40,0,0" ||
          (fees.join(",") === "40,0" && /both|last two/.test(a)))
      )
        return "strong";
      return has(499) || has(501) || has40 ? "partial" : "revise";
    }
    case "total":
      return has(460) ? (has(420) && has40 ? "strong" : "partial") : "revise";
  }
}
