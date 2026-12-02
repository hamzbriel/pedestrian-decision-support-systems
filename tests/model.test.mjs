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
