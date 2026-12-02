import React, { useState } from "react";
import { criteria, groups, validValues } from "../model/criteria";
import { eligible, type Segment } from "../model/study";

interface Props {
  segment: Segment;
  values: number[];
  included: boolean;
  canExclude: boolean;
  onSave: (values: number[]) => void;
  toggle: () => void;
}
export function SegmentEditor({
  segment,
  values,
  included,
  canExclude,
  onSave,
  toggle,
}: Props) {
  const [draft, setDraft] = useState(values.map(String));
  const [error, setError] = useState("");
  function submit(event: React.FormEvent) {
    event.preventDefault();
    const numbers = draft.map(Number);
    if (draft.some((x) => !x.trim()) || !validValues(numbers)) {
      setError("Periksa isian. Proporsi 0–1 dan konektivitas 0, 0,5, atau 1.");
      return;
    }
    if (numbers[5] > numbers[3]) {
      setError("Kontinuitas melebihi proporsi fasilitas yang tersedia.");
      return;
    }
    onSave(numbers);
    setError("");
  }
  return (
    <section className="card editor">
      <small>DETAIL SEGMEN</small>
      <h2>{segment.name}</h2>
      <p>
        {segment.length} m · {segment.roadClass} ·{" "}
        <a
          href={"https://www.openstreetmap.org/way/" + segment.osm}
          target="_blank"
          rel="noreferrer"
        >
          OSM {segment.osm}
        </a>
      </p>
      <details>
        <summary>Kelayakan segmen</summary>
        <p>CR1 · Dalam batas BIG Jatinangor.</p>
        <p>
          CR2 ·{" "}
          {segment.pedestrian
            ? "Berpotensi dilalui pedestrian."
            : "Akses motorway dikecualikan."}
        </p>
        <p>
          CR3 ·{" "}
          {segment.generator
            ? "Terhubung di ujung segmen ke " +
              segment.generator +
              " (simulasi)."
            : "Tanpa koneksi generator pada simulasi."}
        </p>
      </details>
      {eligible(segment) && (
        <>
          <label className="check">
            <input
              type="checkbox"
              checked={included}
              disabled={included && !canExclude}
              onChange={toggle}
            />
            Sertakan dalam analisis
          </label>
          <form onSubmit={submit}>
            <h3>Kondisi sintetis</h3>
            <p>Proporsi 0–1. Nilai 0,75 berarti 75%.</p>
            {groups.map((group, g) => (
              <details key={group} open={g === 0 || undefined}>
                <summary>{group}</summary>
                {criteria.map(
                  (c, i) =>
                    c.id.startsWith("C" + (g + 1) + ".") && (
                      <label className="field" key={c.id}>
                        <span>
                          {c.id} · {c.name}
                          <em>{c.unit}</em>
                        </span>
                        <input
                          aria-label={c.name}
                          type="number"
                          required
                          min="0"
                          max={
                            ["rasio", "proporsi"].includes(c.unit)
                              ? 1
                              : undefined
                          }
                          step={c.unit === "rasio" ? 0.5 : "any"}
                          value={draft[i]}
                          onChange={(e) =>
                            setDraft(
                              draft.map((x, j) =>
                                j === i ? e.target.value : x,
                              ),
                            )
                          }
                        />
                      </label>
                    ),
                )}
              </details>
            ))}
            {error && <p role="alert">{error}</p>}
            <button className="primary">Terapkan & hitung ulang</button>
          </form>
        </>
      )}
    </section>
  );
}
