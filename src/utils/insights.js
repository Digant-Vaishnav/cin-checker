/**
 * Counts for the insights strip. Invalid numbers and repeats are left out,
 * because they would distort the picture.
 */
const MAX_GROUPS = 4; // more colours than this are hard to tell apart

/** [{ label, count, percent }], biggest first, small groups folded together. */
export function groupByShare(labels) {
  const counts = new Map();
  labels.forEach((label) => counts.set(label, (counts.get(label) ?? 0) + 1));

  const sorted = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  // Everything after the top four shares one grey part of the bar.
  const top = sorted.slice(0, MAX_GROUPS);
  const rest = sorted.slice(MAX_GROUPS);
  const groups = top.map(([label, count]) => ({ label, count }));
  if (rest.length > 0) {
    groups.push({
      label: rest.length === 1 ? rest[0][0] : `${rest.length} others`,
      count: rest.reduce((sum, [, count]) => sum + count, 0),
      isRest: true,
    });
  }
  return addPercentages(groups, labels.length);
}

/** Rounds so that the percentages always add up to exactly 100. */
function addPercentages(groups, total) {
  const exact = groups.map((g) => (g.count / total) * 100);
  const percents = exact.map(Math.floor);
  let missing = 100 - percents.reduce((a, b) => a + b, 0);
  exact
    .map((value, i) => ({ i, lost: value - percents[i] }))
    .sort((a, b) => b.lost - a.lost)
    .forEach(({ i }) => {
      if (missing > 0) {
        percents[i] += 1;
        missing -= 1;
      }
    });
  return groups.map((g, i) => ({ ...g, percent: percents[i] }));
}

/** Null when there are fewer than two usable numbers to compare. */
export function getInsights(results) {
  const usable = results.filter((r) => r.valid && r.duplicateOf === null);
  if (usable.length < 2) return null;

  const states = usable.map((r) => r.details.state).filter(Boolean);
  return {
    total: usable.length,
    types: groupByShare(usable.map((r) => r.details.companyType)),
    companies: states.length, // LLPINs do not contain a state
    states: states.length > 0 ? groupByShare(states) : null,
  };
}
