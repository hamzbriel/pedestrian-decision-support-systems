import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Study, Point } from "../model/study";
import { eligible } from "../model/study";

const toLatLng = ([lon, lat]: Point): L.LatLngTuple => [lat, lon];
export const roadColor = (rank: number | undefined, limit: number) =>
  !rank ? "#9da8a1" : rank <= limit ? "#c14b2d" : "#548373";

interface Props {
  study: Study;
  ranks: Map<string, number>;
  limit: number;
  selected: string | null;
  select: (id: string) => void;
}

export function StudyMap({ study, ranks, limit, selected, select }: Props) {
  const element = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const paths = useRef(new Map<string, L.Polyline>());
  const bounds = useRef<L.LatLngBounds | null>(null);
  useEffect(() => {
    const view = L.map(element.current!, {
      preferCanvas: true,
      zoomControl: false,
      zoomSnap: 0.25,
    });
    view.setView([-6.93, 107.77], 14);
    map.current = view;
    const region = L.geoJSON(study.boundary, {
      interactive: false,
      style: {
        color: "#778778",
        dashArray: "4 5",
        weight: 1.5,
        fillColor: "#f2f2e7",
        fillOpacity: 1,
      },
    }).addTo(view);
    bounds.current = region.getBounds();
    L.polyline(
      study.context.map((line) => line.map(toLatLng)),
      {
        interactive: false,
        color: "#cad0c5",
        weight: 1.7,
      },
    ).addTo(view);
    for (const s of study.segments) {
      const label = document.createElement("span");
      label.textContent = s.name;
      const path = L.polyline(s.points.map(toLatLng), { weight: 4 }).addTo(
        view,
      );
      path.on("click", () => select(s.id)).bindTooltip(label, { sticky: true });
      paths.current.set(s.id, path);
    }
    view.attributionControl.addAttribution(
      '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · Batas BIG',
    );
    L.control.zoom({ position: "topright" }).addTo(view);
    L.control.scale({ imperial: false }).addTo(view);
    view.fitBounds(region.getBounds(), { padding: [12, 12] });
    const observer = new ResizeObserver(() => view.invalidateSize());
    observer.observe(element.current!);
    return () => {
      observer.disconnect();
      view.remove();
      paths.current.clear();
    };
  }, [study, select]);

  useEffect(() => {
    for (const segment of study.segments) {
      const rank = ranks.get(segment.id);
      const active = selected === segment.id;
      const path = paths.current.get(segment.id);
      path?.setStyle({
        color: active ? "#184e81" : roadColor(rank, limit),
        weight: active ? 8 : rank && rank <= limit ? 5 : 3,
        opacity: eligible(segment) ? 1 : 0.65,
      });
      if (active) path?.bringToFront();
    }
  }, [study, ranks, limit, selected]);
  useEffect(() => {
    const line = selected && paths.current.get(selected);
    if (line)
      map.current?.fitBounds(line.getBounds(), {
        padding: [50, 50],
        maxZoom: 17,
      });
  }, [selected]);

  return (
    <div className="map-wrap">
      <div ref={element} className="map" aria-label="Peta segmen Jatinangor" />
      <button
        className="extent"
        onClick={() =>
          bounds.current &&
          map.current?.fitBounds(bounds.current, { padding: [12, 12] })
        }
      >
        Seluruh wilayah
      </button>
      <div className="legend">
        <span>
          <i className="urgent" />
          Prioritas
        </span>
        <span>
          <i />
          Dinilai
        </span>
        <span>
          <i className="muted" />
          Di luar analisis
        </span>
      </div>
    </div>
  );
}
