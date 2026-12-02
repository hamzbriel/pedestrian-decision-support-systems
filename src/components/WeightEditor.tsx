import React, { useState } from "react";
import { criteria, groups, hierarchy } from "../model/criteria";
import { ahp, globalWeights, saaty, type Matrix } from "../model/decision";

export function WeightEditor({
  initial,
  onSave,
}: {
  initial: Matrix[];
  onSave: (m: Matrix[]) => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [group, setGroup] = useState(0);
  const labels = hierarchy[group];
  const consistent = draft.every((m) => ahp(m).cr < 0.1);
  const weights = globalWeights(draft);
  function change(i: number, j: number, value: number) {
    const next = structuredClone(draft);
    next[group][i][j] = value;
    next[group][j][i] = 1 / value;
    setDraft(next);
  }
  return (
    <div className="weight-layout">
      <section className="card">
        <small>PENILAIAN BERPASANGAN</small>
        <h2>Bobot AHP</h2>
        <p>
          Nilai 3 berarti unsur kiri tiga kali lebih penting. Nilai 1/3
          mengutamakan unsur kanan.
        </p>
        <label>
          Matriks{" "}
          <select
            value={group}
            onChange={(e) => setGroup(Number(e.target.value))}
          >
            {["Kriteria utama", ...groups].map((s, i) => (
              <option key={s} value={i}>
                {s}
              </option>
            ))}
          </select>
        </label>
        {labels.flatMap((left, i) =>
          labels.slice(i + 1).map((right, k) => {
            const j = i + k + 1;
            return (
              <label className="pair" key={i + "-" + j}>
                <span>{left}</span>
                <select
                  aria-label={left + " dibanding " + right}
                  value={draft[group][i][j]}
                  onChange={(e) => change(i, j, Number(e.target.value))}
                >
                  {saaty.map((v) => (
                    <option key={v} value={v}>
                      {v < 1 ? "1/" + Math.round(1 / v) : v}
                    </option>
                  ))}
                </select>
                <span>{right}</span>
              </label>
            );
          }),
        )}
        <p>
          Rasio konsistensi (CR) <b>{ahp(draft[group]).cr.toFixed(3)}</b> ·
          Syarat &lt; 0,10
        </p>
        {!consistent && (
          <p role="alert">
            Revisi matriks dengan CR ≥ 0,10 sebelum menerapkan bobot.
          </p>
        )}
        <button
          className="primary"
          disabled={!consistent}
          onClick={() => onSave(draft)}
        >
          Terapkan bobot & hitung ulang
        </button>
      </section>
      <section className="card">
        <small>PRATINJAU BOBOT</small>
        <h2>Bobot global</h2>
        {criteria.map((c, i) => (
          <div className="weight" key={c.id}>
            <span>
              {c.id} · {c.name}
            </span>
            <b>{(100 * weights[i]).toFixed(1)}%</b>
          </div>
        ))}
      </section>
    </div>
  );
}
