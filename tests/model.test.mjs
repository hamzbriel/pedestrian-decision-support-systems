import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ahp,
  globalWeights,
  initialJudgments,
  topsis,
} from "../src/model/decision.ts";
import {
  baseline,
  eligible,
  validateScenario,
  importCsv,
} from "../src/model/study.ts";
import { criteria } from "../src/model/criteria.ts";
const study = JSON.parse(
  readFileSync(new URL("../public/data/study.json", import.meta.url)),
);
const close = (x, y) => assert.ok(Math.abs(x - y) < 1e-9);

test("AHP reproduces a consistent ratio matrix and flags a contradictory cycle", () => {
  const { weights, cr } = ahp([
    [1, 2, 4],
    [0.5, 1, 2],
    [0.25, 0.5, 1],
  ]);
  close(weights[0], 4 / 7);
  close(cr, 0);
  assert.ok(
    ahp([
      [1, 9, 1 / 9],
      [1 / 9, 1, 9],
      [9, 1 / 9, 1],
    ]).cr > 0.1,
  );
  close(
    globalWeights(initialJudgments()).reduce((a, b) => a + b),
    1,
  );
});
// Reference values come from numpy.linalg.eig, computed independently of the app.
test("AHP matches independent eigenvector results for n = 3, 4 and 5 (RI 0.58, 0.90, 1.12)", () => {
  const references = [
    {
      matrix: [
        [1, 3, 5],
        [1 / 3, 1, 3],
        [1 / 5, 1 / 3, 1],
      ],
      weights: [0.636986, 0.258285, 0.104729],
      cr: 0.033199,
    },
    {
      matrix: [
        [1, 3, 5, 7],
        [1 / 3, 1, 3, 5],
        [1 / 5, 1 / 3, 1, 3],
        [1 / 7, 1 / 5, 1 / 3, 1],
      ],
      weights: [0.565009, 0.262201, 0.117504, 0.055285],
      cr: 0.043327,
    },
    {
      matrix: [
        [1, 2, 3, 4, 5],
        [1 / 2, 1, 2, 3, 4],
        [1 / 3, 1 / 2, 1, 2, 3],
        [1 / 4, 1 / 3, 1 / 2, 1, 2],
        [1 / 5, 1 / 4, 1 / 3, 1 / 2, 1],
      ],
      weights: [0.418539, 0.262518, 0.159923, 0.097254, 0.061767],
      cr: 0.015196,
    },
  ];
  for (const { matrix, weights, cr } of references) {
    const result = ahp(matrix);
    weights.forEach((w, i) => assert.ok(Math.abs(result.weights[i] - w) < 1e-5));
    assert.ok(Math.abs(result.cr - cr) < 1e-5);
  }
});
test("scenario validation rejects inconsistent, non-reciprocal and non-Saaty AHP judgments", () => {
  const withMatrix = (change) => {
    const scenario = structuredClone(baseline(study));
    change(scenario.matrices[1]);
    return scenario;
  };
  assert.doesNotThrow(() => validateScenario(withMatrix(() => {}), study));
  // A contradictory cycle on Saaty's scale has CR above 0.10.
  const cycle = [
    [1, 9, 1 / 9],
    [1 / 9, 1, 9],
    [9, 1 / 9, 1],
  ];
  assert.throws(
    () =>
      validateScenario(
        withMatrix((m) => cycle.forEach((row, i) => (m[i] = row.slice()))),
        study,
      ),
    /Rasio konsistensi/,
  );
  // 3 above the diagonal without 1/3 below it.
  assert.throws(
    () => validateScenario(withMatrix((m) => (m[0][1] = 3)), study),
    /resiprokal/,
  );
  // 2.5 and 0.4 are reciprocal but not on the Saaty scale.
  assert.throws(
    () =>
      validateScenario(
        withMatrix((m) => {
          m[0][1] = 2.5;
          m[1][0] = 0.4;
        }),
        study,
      ),
    /resiprokal/,
  );
});
test("TOPSIS on the dataset gives bounded, sorted scores and competition ranks consistent with D+ and D-", () => {
  const rows = study.segments
    .filter(eligible)
    .map((s) => ({ id: s.id, values: s.values }));
  const weights = globalWeights(initialJudgments());
  assert.ok(weights.every((w) => w > 0));
  close(weights.reduce((a, b) => a + b), 1);
  const results = topsis(rows, weights);
  assert.equal(results.length, rows.length);
  assert.equal(new Set(results.map((r) => r.id)).size, rows.length);
  results.forEach((r, i) => {
    assert.ok(r.score >= 0 && r.score <= 1);
    close(r.score, r.negative / (r.positive + r.negative));
    if (i) assert.ok(results[i - 1].score >= r.score);
    assert.equal(
      r.rank,
      1 + results.filter((x) => x.score - r.score > 1e-12).length,
    );
  });
});
test("TOPSIS matches hand calculation including opposing benefit and cost", () => {
  const values = (n) => criteria.map(() => n);
  const a = values(0),
    b = values(0);
  a[0] = 3;
  b[0] = 4;
  a[4] = 3;
  b[4] = 4;
  const weights = values(0);
  weights[0] = 0.75;
  weights[4] = 0.25;
  const rows = topsis(
    [
      { id: "a", values: a },
      { id: "b", values: b },
    ],
    weights,
  );
  assert.equal(rows[0].id, "b");
  close(rows[0].score, 0.75);
  close(rows[1].score, 0.25);
  const tied = topsis(
    [
      { id: "a", values: a },
      { id: "b", values: a },
    ],
    weights,
  );
  assert.ok(tied.every((r) => r.score === 0.5 && r.rank === 1));
});
test("scenario round trip, CSV edit and invalid inputs", () => {
  const initial = baseline(study);
  assert.deepEqual(
    validateScenario(JSON.parse(JSON.stringify(initial)), study),
    initial,
  );
  const s = study.segments.find(eligible);
  const csv =
    ["segment_id", ...criteria.map((c) => c.id)].join(",") +
    "\n" +
    [s.id, ...s.values].join(",");
  assert.deepEqual(importCsv(csv, study, initial).edits[s.id], s.values);
  assert.throws(() => importCsv(csv.replace(s.id, "unknown"), study, initial));
  assert.throws(() =>
    validateScenario({ ...initial, edits: { [s.id]: [0] } }, study),
  );
  assert.throws(() =>
    validateScenario(
      {
        ...initial,
        excluded: study.segments.filter(eligible).map((s) => s.id),
      },
      study,
    ),
  );
  assert.ok(study.segments.filter(eligible).length > 0);
});
