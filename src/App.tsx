import React, { useMemo, useState } from "react";
import { StudyMap } from "./components/StudyMap";
import { SegmentEditor } from "./components/SegmentEditor";
import { WeightEditor } from "./components/WeightEditor";
import { criteria } from "./model/criteria";
import { globalWeights, topsis } from "./model/decision";
import {
  baseline,
  eligible,
  importCsv,
  validateScenario,
  type Scenario,
  type Study,
} from "./model/study";

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function calculate(study: Study, scenario: Scenario) {
  const rows = study.segments.filter(
    (s) => eligible(s) && !scenario.excluded.includes(s.id),
  );
  return topsis(
    rows.map((s) => ({ id: s.id, values: scenario.edits[s.id] ?? s.values })),
    globalWeights(scenario.matrices),
  );
}

const tabs = ["Peta prioritas", "Bobot AHP", "Skenario"] as const;
const formatScore = (score: number) =>
  score.toLocaleString("id-ID", {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  });

export default function App({ study }: { study: Study }) {
  const storageKey = "lintas/" + study.version;
  const [message, setMessage] = useState("");
  const [scenario, setScenario] = useState<Scenario>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) return validateScenario(JSON.parse(saved), study);
    } catch {
      /* A damaged or old local draft can be recovered by importing JSON. */
    }
    return baseline(study);
  });
  const [tab, setTab] = useState<(typeof tabs)[number]>("Peta prioritas");
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [limit, setLimit] = useState(10);
  const [revision, setRevision] = useState(0);
  const base = useMemo(() => calculate(study, baseline(study)), [study]);
  const results = useMemo(() => calculate(study, scenario), [study, scenario]);
  const original = useMemo(() => new Map(base.map((r) => [r.id, r])), [base]);
  const ranks = useMemo(
    () => new Map(results.map((r) => [r.id, r.rank])),
    [results],
  );
  const byId = useMemo(
    () => new Map(study.segments.map((s) => [s.id, s])),
    [study],
  );
  const segment = selected ? byId.get(selected) : undefined;
  const filtered = results.filter((r) =>
    (byId.get(r.id)!.name + " " + r.id)
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  const currentPage = Math.min(
    page,
    Math.max(0, Math.ceil(filtered.length / 8) - 1),
  );
  const selection = results.find((r) => r.id === selected);
  function apply(next: Scenario, feedback: string) {
    try {
      validateScenario(next, study);
      setScenario(next);
      setRevision((v) => v + 1);
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
        setMessage(feedback);
      } catch {
        setMessage(
          feedback + " Penyimpanan browser gagal. Ekspor JSON untuk menyimpan.",
        );
      }
    } catch (error) {
      setMessage((error as Error).message);
    }
  }
  function exportIndicators() {
    const header = ["segment_id", ...criteria.map((c) => c.id)].join(",");
    const rows = study.segments
      .filter(eligible)
      .map((s) => [s.id, ...(scenario.edits[s.id] ?? s.values)].join(","));
    download("indikator.csv", [header, ...rows].join("\n"), "text/csv");
  }
  async function readFile(file: File, format: "json" | "csv") {
    try {
      const text = await file.text();
      const next =
        format === "csv"
          ? importCsv(text, study, scenario)
          : validateScenario(JSON.parse(text), study);
      apply(next, "Impor berhasil. Peringkat telah dihitung ulang.");
    } catch (error) {
      setMessage("Impor gagal. " + (error as Error).message);
    }
  }

  return (
    <>
      <header>
        <div className="brand">
          <b className="logo" aria-hidden="true">
            ≋
          </b>{" "}
          PeDSStriaN
        </div>
        <nav>
          {tabs.map((t) => (
            <button
              key={t}
              aria-current={tab === t ? "page" : undefined}
              onClick={() => {
                setTab(t);
                setMessage("");
              }}
            >
              {t}
            </button>
          ))}
        </nav>
        <span className="place">Jatinangor · Sumedang</span>
      </header>
      <main>
        <div className="intro">
          <div>
            <small>LABORATORIUM KEPUTUSAN PEDESTRIAN</small>
            <h1>
              {tab === "Peta prioritas"
                ? "Prioritas intervensi"
                : tab === "Bobot AHP"
                  ? "Pembobotan kriteria"
                  : "Perbandingan skenario"}
            </h1>
            <p>
              Jaringan jalan Jatinangor · Geometri OSM dan BIG · Kondisi
              simulasi
            </p>
          </div>
          <div className="stat">
            <strong>{results.length}</strong>
            <span>segmen dinilai</span>
          </div>
        </div>
        {message && (
          <p className="notice" role="status">
            {message}
          </p>
        )}
        {tab === "Peta prioritas" && (
          <>
            <div className="dashboard">
              <section className="card map-card">
                <div className="card-head">
                  <div>
                    <small>PETA WILAYAH STUDI</small>
                    <h2>Kecamatan Jatinangor</h2>
                  </div>
                  <label>
                    Prioritas{" "}
                    <select
                      aria-label="Jumlah prioritas"
                      value={limit}
                      onChange={(e) => setLimit(Number(e.target.value))}
                    >
                      {[5, 10, 20, 50].map((n) => (
                        <option key={n} value={n}>
                          Top {n}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <StudyMap
                  study={study}
                  ranks={ranks}
                  limit={limit}
                  selected={selected}
                  select={setSelected}
                />
                <p className="foot">
                  {study.segments.length} kandidat pada koridor bernama · Klik
                  garis untuk memeriksa segmen.
                </p>
              </section>
              <section className="card list-card">
                <small>HASIL TOPSIS</small>
                <h2>Peringkat segmen</h2>
                <input
                  className="search"
                  aria-label="Cari jalan atau ID"
                  placeholder="Cari jalan atau ID…"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(0);
                  }}
                />
                <div className="list">
                  {filtered
                    .slice(currentPage * 8, currentPage * 8 + 8)
                    .map((r) => (
                      <button
                        key={r.id}
                        className={
                          "rank-row " + (r.id === selected ? "active" : "")
                        }
                        onClick={() => setSelected(r.id)}
                      >
                        <b className="rank">{r.rank}</b>
                        <span>
                          <strong>{byId.get(r.id)!.name}</strong>
                          <em>
                            {byId.get(r.id)!.length} m · {r.id}
                          </em>
                        </span>
                        <b>{formatScore(r.score)}</b>
                      </button>
                    ))}
                  {!filtered.length && <p>Tidak ada segmen yang cocok.</p>}
                </div>
                <div className="pager">
                  <button
                    disabled={!currentPage}
                    onClick={() => setPage(currentPage - 1)}
                  >
                    ‹
                  </button>
                  <span>
                    {filtered.length ? currentPage + 1 : 0} /{" "}
                    {Math.ceil(filtered.length / 8)}
                  </span>
                  <button
                    disabled={(currentPage + 1) * 8 >= filtered.length}
                    onClick={() => setPage(currentPage + 1)}
                  >
                    ›
                  </button>
                </div>
              </section>
            </div>
            {segment && (
              <div className="detail-layout">
                <SegmentEditor
                  key={segment.id + "-" + revision}
                  segment={segment}
                  values={scenario.edits[segment.id] ?? segment.values}
                  included={!scenario.excluded.includes(segment.id)}
                  canExclude={results.length > 1}
                  onSave={(values) =>
                    apply(
                      {
                        ...scenario,
                        edits: { ...scenario.edits, [segment.id]: values },
                      },
                      "Kondisi diterapkan. Skor dan peringkat diperbarui.",
                    )
                  }
                  toggle={() =>
                    apply(
                      {
                        ...scenario,
                        excluded: scenario.excluded.includes(segment.id)
                          ? scenario.excluded.filter((id) => id !== segment.id)
                          : [...scenario.excluded, segment.id],
                      },
                      "Cakupan analisis diperbarui.",
                    )
                  }
                />
                <section className="card">
                  <small>HASIL SEGMEN TERPILIH</small>
                  <h2>{segment.name}</h2>
                  {selection ? (
                    <>
                      <p>
                        Skor awal{" "}
                        <b>{formatScore(original.get(segment.id)!.score)}</b> →
                        skenario <b>{formatScore(selection.score)}</b>
                      </p>
                      <p>
                        Peringkat awal <b>{original.get(segment.id)!.rank}</b> →
                        skenario <b>{selection.rank}</b>
                      </p>
                      <p>
                        Jarak ke ideal positif {selection.positive.toFixed(5)} ·
                        negatif {selection.negative.toFixed(5)}
                      </p>
                    </>
                  ) : (
                    <p>Segmen berada di luar analisis aktif.</p>
                  )}
                </section>
              </div>
            )}
          </>
        )}
        {tab === "Bobot AHP" && (
          <WeightEditor
            key={revision}
            initial={scenario.matrices}
            onSave={(matrices) =>
              apply(
                { ...scenario, matrices },
                "Bobot diterapkan. Peringkat telah dihitung ulang.",
              )
            }
          />
        )}
        {tab === "Skenario" && (
          <div className="weight-layout">
            <section className="card">
              <small>PENYIMPANAN LOKAL</small>
              <h2>Skenario kerja</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  apply(
                    {
                      ...scenario,
                      name: String(
                        new FormData(e.currentTarget).get("name"),
                      ).trim(),
                    },
                    "Nama skenario disimpan.",
                  );
                }}
              >
                <label>
                  Nama skenario{" "}
                  <input
                    name="name"
                    key={scenario.name}
                    defaultValue={scenario.name}
                    required
                  />
                </label>{" "}
                <button>Simpan nama</button>
              </form>
              <p>
                {Object.keys(scenario.edits).length} segmen memiliki input
                skenario · {scenario.excluded.length} dikeluarkan dari analisis.
              </p>
              <div className="actions">
                <button
                  onClick={() =>
                    download(
                      "skenario.json",
                      JSON.stringify(scenario, null, 2),
                      "application/json",
                    )
                  }
                >
                  Ekspor skenario JSON
                </button>
                <button onClick={exportIndicators}>Ekspor indikator CSV</button>
              </div>
              {(["json", "csv"] as const).map((format) => (
                <label className="upload" key={format}>
                  Impor {format === "json" ? "skenario JSON" : "indikator CSV"}
                  <input
                    type="file"
                    accept={"." + format}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void readFile(file, format);
                      e.target.value = "";
                    }}
                  />
                </label>
              ))}
              <p>
                Untuk impor CSV, gunakan kolom dari ekspor indikator. Baris
                segmen lain boleh dihapus. Gunakan titik untuk desimal.
              </p>
              <button
                onClick={() => {
                  if (confirm("Kembalikan skenario kerja ke kondisi awal?"))
                    apply(baseline(study), "Kondisi awal dipulihkan.");
                }}
              >
                Pulihkan kondisi awal
              </button>
            </section>
            <section className="card">
              <small>AWAL DAN SKENARIO</small>
              <h2>Perubahan prioritas</h2>
              <p>Sepuluh peringkat teratas pada skenario aktif.</p>
              <table>
                <thead>
                  <tr>
                    <th>Segmen</th>
                    <th>Awal</th>
                    <th>Kini</th>
                  </tr>
                </thead>
                <tbody>
                  {results.slice(0, 10).map((r) => (
                    <tr key={r.id}>
                      <td>
                        <button
                          className="link"
                          onClick={() => {
                            setSelected(r.id);
                            setTab("Peta prioritas");
                          }}
                        >
                          {byId.get(r.id)!.name}
                        </button>
                        <em>{r.id}</em>
                      </td>
                      <td>{original.get(r.id)?.rank}</td>
                      <td>{r.rank}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
        )}
      </main>
    </>
  );
}
