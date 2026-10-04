import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeGoal,
  nextLessons,
  questProgress,
  weakestSkill,
  adventureProgress,
  leagueSummary,
} from "./todayModel.js";
test("daily-goal counters accept the actual home-summary API contract and legacy fields", () => {
  assert.deepEqual(normalizeGoal({ lessonsToday: 2, targetLessons: 3 }), {
    done: 2,
    target: 3,
    completed: false,
  });
  assert.deepEqual(normalizeGoal({ done: 1, target: 5 }), {
    done: 1,
    target: 5,
    completed: false,
  });
});
test("in-progress language wins; otherwise enrolled school is primary", () => {
  const l = { lesson_id: "eng-1", progress: 20 },
    s = { lesson_id: "school-1", kind: "in_progress" };
  assert.equal(nextLessons(l, s)[0].kind, "language");
  assert.equal(nextLessons({ ...l, progress: 0 }, s)[0].kind, "school");
  assert.equal(nextLessons(l, { kind: "not_enrolled" }).length, 1);
  assert.equal(nextLessons(null, { kind: "all_complete" }).length, 0);
});
test("quests use camel-case API values and clamp over-completion", () => {
  assert.deepEqual(questProgress({ currentValue: 7, targetValue: 3 }), {
    done: 7,
    target: 3,
    percent: 100,
    completed: true,
  });
  assert.equal(questProgress({ target: 0 }).completed, false);
});
test("exam focus excludes skills without evidence and does not mutate API rows", () => {
  const rows = [
    { id: 1, score: 90, evidence: 2 },
    { id: 2, score: 10, evidence: 0 },
    { id: 3, score: 20, evidence: 3 },
    { id: 4, score: 5, evidence: 5, state: "mastered" },
  ];
  assert.equal(weakestSkill(rows).id, 3);
  assert.equal(rows[0].id, 1);
});
test("adventure chooses the same balance-target book as Flutter", () => {
  assert.deepEqual(
    adventureProgress({
      books: [
        { gates: [{}] },
        {
          is_balance_target: true,
          gates: [{ passed: true }, { passed: false }],
        },
      ],
    }),
    { total: 2, passed: 1 },
  );
  assert.deepEqual(adventureProgress(null), { total: 0, passed: 0 });
});

test("mastery reads raw API evidence_count and fractional mastery_score", () => {
  const result = weakestSkill([
    {
      skill_id: "math",
      title: "Fractions",
      evidence_count: 4,
      mastery_score: 0.35,
      state: "learning",
    },
  ]);
  assert.equal(result.score, 0.35);
  assert.equal(result.evidence, 4);
});
test("league status and XP gap match Flutter standings", () => {
  assert.deepEqual(
    leagueSummary({
      myRank: 4,
      promotionCutoff: 3,
      demotionCutoff: 10,
      weeklyXp: 240,
      standings: [{ rank: 3, weeklyXp: 260, username: "Learner" }],
    }),
    { status: "safe", gap: 21, above: "Learner" },
  );
  assert.equal(
    leagueSummary({ myRank: 2, promotionCutoff: 3 }).status,
    "promotion",
  );
  assert.equal(
    leagueSummary({ myRank: 11, demotionCutoff: 10 }).status,
    "demotion",
  );
});
