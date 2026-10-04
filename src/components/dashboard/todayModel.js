export const list = (value, key) =>
  Array.isArray(value) ? value : Array.isArray(value?.[key]) ? value[key] : [];
export const count = (value) => Math.max(0, Number(value) || 0);
export function normalizeGoal(goal = {}) {
  goal ||= {};
  return {
    done: count(goal.lessonsToday ?? goal.done),
    target: count(goal.targetLessons ?? goal.target),
    completed: Boolean(goal.completed),
  };
}
export function nextLessons(language, school) {
  const lang = language?.lesson_id
    ? {
        ...language,
        kind: "language",
        to: `/lesson/${encodeURIComponent(language.lesson_id)}`,
      }
    : null;
  const enrolled =
    school?.lesson_id &&
    !["not_enrolled", "all_complete"].includes(school.kind);
  const student = enrolled
    ? {
        ...school,
        kind: "school",
        to: `/school/lessons/${encodeURIComponent(school.lesson_id)}`,
      }
    : null;
  const inProgress =
    count(language?.progress ?? language?.progress_percent) > 0 ||
    language?.kind === "in_progress";
  return inProgress
    ? [lang, student].filter(Boolean)
    : [student, lang].filter(Boolean);
}
export function questProgress(q) {
  const target = count(q.targetValue ?? q.target_value ?? q.target);
  const done = count(q.currentValue ?? q.current_value ?? q.progress);
  return {
    target,
    done,
    percent: target ? Math.min(100, (100 * done) / target) : 0,
    completed: Boolean(q.completed) || (target > 0 && done >= target),
  };
}
export function weakestSkill(rows) {
  return (
    list(rows)
      .map((m) => ({
        ...m,
        evidence: count(m.evidence_count ?? m.evidence),
        score: count(m.mastery_score ?? m.score),
      }))
      .filter((m) => m.evidence > 0 && m.state !== "mastered")
      .sort((a, b) => a.score - b.score)[0] || null
  );
}
export function leagueSummary(value = {}) {
  const rank = count(value.myRank);
  const above = list(value.standings).find((s) => count(s.rank) === rank - 1);
  return {
    status:
      rank > 0 && rank <= count(value.promotionCutoff)
        ? "promotion"
        : rank > count(value.demotionCutoff ?? 9999)
          ? "demotion"
          : "safe",
    gap: above
      ? Math.max(0, count(above.weeklyXp) - count(value.weeklyXp) + 1)
      : 0,
    above: above?.username || null,
  };
}
export function adventureProgress(world) {
  const books = list(world, "books");
  const book =
    books.find((b) => b.is_balance_target === true) ||
    books.find((b) => list(b.gates).length) ||
    books[0];
  const gates = list(book?.gates);
  return {
    total: gates.length,
    passed: gates.filter((g) => g.passed === true).length,
  };
}
