import type { Polygon } from "geojson";
import { ahp, initialJudgments, saaty, type Matrix } from "./decision.ts";
import { hierarchy, validValues } from "./criteria.ts";

export type Point = [number, number];
export interface Segment {
  id: string;
  osm: string;
  name: string;
  roadClass: string;
  length: number;
  points: Point[];
  pedestrian: boolean;
  generator: string | null;
  values: number[];
}
export interface Study {
  version: string;
  boundary: Polygon;
  seed: number;
  context: Point[][];
  segments: Segment[];
}
export interface Scenario {
  version: string;
  name: string;
  matrices: Matrix[];
  edits: Record<string, number[]>;
  excluded: string[];
}
export const eligible = (s: Segment) => s.pedestrian && Boolean(s.generator);
export const baseline = (study: Study): Scenario => ({
  version: study.version,
  name: "Skenario kerja",
  matrices: initialJudgments(),
  edits: {},
  excluded: [],
});

export function validateScenario(raw: Scenario, study: Study) {
  const ids = new Set(study.segments.filter(eligible).map((s) => s.id));
  if (
    !raw ||
    raw.version !== study.version ||
    typeof raw.name !== "string" ||
    !raw.name.trim()
  )
    throw Error("Nama atau versi dataset skenario tidak sesuai.");
  if (!Array.isArray(raw.matrices) || raw.matrices.length !== hierarchy.length)
    throw Error("Enam matriks AHP diperlukan.");
  raw.matrices.forEach((matrix, g) => {
    const size = hierarchy[g].length;
    if (
      !Array.isArray(matrix) ||
      matrix.length !== size ||
      matrix.some((row) => !Array.isArray(row) || row.length !== size)
    )
      throw Error("Ukuran matriks AHP tidak sesuai.");
    for (let i = 0; i < size; i++)
      for (let j = 0; j < size; j++) {
        const v = matrix[i][j];
        if (
          !saaty.includes(v) ||
          (i === j && v !== 1) ||
          Math.abs(v * matrix[j][i] - 1) > 1e-9
        )
          throw Error("Penilaian AHP harus resiprokal pada skala Saaty.");
      }
    if (ahp(matrix).cr >= 0.1)
      throw Error("Rasio konsistensi AHP harus di bawah 0,10.");
  });
  if (
    !raw.edits ||
    typeof raw.edits !== "object" ||
    Array.isArray(raw.edits) ||
    Object.entries(raw.edits).some(
      ([id, values]) => !ids.has(id) || !validValues(values),
    )
  )
    throw Error("ID atau nilai indikator tidak valid.");
  if (
    !Array.isArray(raw.excluded) ||
    raw.excluded.some((id) => !ids.has(id)) ||
    new Set(raw.excluded).size !== raw.excluded.length ||
    raw.excluded.length >= ids.size
  )
    throw Error("Cakupan analisis perlu sedikitnya satu segmen layak.");
  if (Object.values(raw.edits).some((values) => values[5] > values[3])) {
    throw Error("Kontinuitas melebihi proporsi fasilitas yang tersedia.");
  }
  return raw;
}

export function importCsv(
  text: string,
  study: Study,
  scenario: Scenario,
): Scenario {
  const lines = text.trim().split(/\r?\n/);
  const header = [
    "segment_id",
    ...hierarchy
      .slice(1)
      .flatMap((g, i) => g.map((_, j) => "C" + (i + 1) + "." + (j + 1))),
  ];
  if (
    lines
      .shift()
      ?.replace(/^\uFEFF/, "")
      .trim() !== header.join(",") ||
    !lines.length
  )
    throw Error("Gunakan header dan urutan kolom dari ekspor indikator.");
  const edits = { ...scenario.edits };
  const seen = new Set<string>();
  lines.forEach((line, i) => {
    const [id, ...cells] = line.trim().split(",");
    if (seen.has(id) || cells.some((cell) => !cell.trim()))
      throw Error("Data ganda atau kosong pada baris " + (i + 2));
    seen.add(id);
    edits[id] = cells.map(Number);
  });
  return validateScenario({ ...scenario, edits }, study);
}
