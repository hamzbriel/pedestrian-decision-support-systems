import { criteria, hierarchy } from "./criteria.ts";

export type Matrix = number[][];
export const saaty = [
  1 / 9,
  1 / 8,
  1 / 7,
  1 / 6,
  1 / 5,
  1 / 4,
  1 / 3,
  1 / 2,
  1,
  2,
  3,
  4,
  5,
  6,
  7,
  8,
  9,
];
const total = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0);

export function initialJudgments(): Matrix[] {
  // A synthetic stakeholder gives traffic exposure twice the other parent weights.
  return hierarchy.map((labels, group) =>
    labels.map((_, i) =>
      labels.map((_, j) => {
        if (group !== 0 || i === j) return 1;
        if (i === 0) return 2;
        return j === 0 ? 0.5 : 1;
      }),
    ),
  );
}

export function ahp(matrix: Matrix) {
  const n = matrix.length;
  let weights = Array(n).fill(1 / n) as number[];
  const multiply = (vector: number[]) =>
    matrix.map((row) => total(row.map((x, i) => x * vector[i])));
  // Power iteration estimates the principal eigenvector of a positive matrix.
  for (let step = 0; step < 200; step++) {
    const product = multiply(weights);
    const sum = total(product);
    const next = product.map((x) => x / sum);
    const converged = next.every((x, i) => Math.abs(x - weights[i]) < 1e-12);
    weights = next;
    if (converged) break;
  }
  const lambda =
    total(multiply(weights).map((value, i) => value / weights[i])) / n;
  const randomIndex = [0, 0, 0, 0.58, 0.9, 1.12];
  const cr =
    n <= 2 ? 0 : Math.max(0, (lambda - n) / ((n - 1) * randomIndex[n]));
  return { weights, cr };
}

export function globalWeights(matrices: Matrix[]) {
  const [parent, ...children] = matrices.map(ahp);
  return children.flatMap((group, i) =>
    group.weights.map((weight) => parent.weights[i] * weight),
  );
}

export function topsis(
  rows: { id: string; values: number[] }[],
  weights: number[],
) {
  if (!rows.length) return [];
  const norm = criteria.map((_, j) =>
    Math.sqrt(total(rows.map((row) => row.values[j] ** 2))),
  );
  const weighted = rows.map((row) =>
    row.values.map((value, j) =>
      norm[j] ? (value / norm[j]) * weights[j] : 0,
    ),
  );
  const best: number[] = [],
    worst: number[] = [];
  criteria.forEach((c, j) => {
    const column = weighted.map((row) => row[j]);
    const low = Math.min(...column),
      high = Math.max(...column);
    best.push(c.higherUrgency ? high : low);
    worst.push(c.higherUrgency ? low : high);
  });
  const distance = (a: number[], b: number[]) =>
    Math.hypot(...a.map((x, i) => x - b[i]));
  const scores = weighted
    .map((row, i) => {
      const positive = distance(row, best),
        negative = distance(row, worst);
      const score =
        positive + negative ? negative / (positive + negative) : 0.5;
      return { id: rows[i].id, score, positive, negative, rank: 0 };
    })
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  scores.forEach((row, i) => {
    row.rank =
      i && Math.abs(row.score - scores[i - 1].score) < 1e-12
        ? scores[i - 1].rank
        : i + 1;
  });
  return scores;
}
