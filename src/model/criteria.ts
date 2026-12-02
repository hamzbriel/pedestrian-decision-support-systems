export const groups = [
  "Paparan lalu lintas",
  "Kondisi fasilitas",
  "Fasilitas keselamatan",
  "Kebutuhan pedestrian",
  "Akses & konektivitas",
];

export interface Criterion {
  id: string;
  name: string;
  unit: string;
  higherUrgency: boolean;
}

function indicator(
  id: string,
  name: string,
  unit: string,
  higherUrgency = false,
): Criterion {
  return { id, name, unit, higherUrgency };
}

// Urgency is the outcome: a smaller sidewalk width gives a higher priority.
export const criteria = [
  indicator("C1.1", "Kecepatan operasi V85", "km/jam", true),
  indicator("C1.2", "Volume kendaraan jam puncak", "kend/jam", true),
  indicator("C1.3", "Konflik lalu lintas", "per 100 pedestrian", true),
  indicator("C2.1", "Ketersediaan fasilitas", "proporsi"),
  indicator("C2.2", "Lebar geometris trotoar", "m"),
  indicator("C2.3", "Kontinuitas fasilitas", "proporsi"),
  indicator("C2.4", "Permukaan rusak", "proporsi", true),
  indicator("C2.5", "Ruang terhambat", "proporsi", true),
  indicator("C3.1", "Pemisahan dari kendaraan", "proporsi"),
  indicator("C3.2", "Titik penyeberangan memadai", "proporsi"),
  indicator("C3.3", "Penerangan berfungsi", "proporsi"),
  indicator("C4.1", "Arus pedestrian jam puncak", "orang/jam", true),
  indicator("C4.2", "Kepadatan generator", "generator/ha", true),
  indicator("C5.1", "Tujuan terhubung jalur layak", "proporsi"),
  indicator("C5.2", "Konektivitas ujung segmen", "rasio"),
  indicator("C5.3", "Jarak berjalan ke halte", "m"),
  indicator("C5.4", "Transisi yang aksesibel", "proporsi"),
];

export const hierarchy = [
  groups,
  ...groups.map((_, i) =>
    criteria
      .filter((c) => c.id.startsWith("C" + (i + 1) + "."))
      .map((c) => c.name),
  ),
];

export function validValues(values: unknown): values is number[] {
  return (
    Array.isArray(values) &&
    values.length === criteria.length &&
    criteria.every((c, i) => {
      const v = values[i];
      return (
        Number.isFinite(v) &&
        v >= 0 &&
        (c.unit !== "proporsi" || v <= 1) &&
        (c.unit !== "rasio" || [0, 0.5, 1].includes(v))
      );
    })
  );
}
