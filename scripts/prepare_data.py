"""Build the offline demo from the project's OSM and BIG snapshots (stdlib only)."""
import json
import math
import random
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data" / "source"
OUTPUT = ROOT / "public" / "data"
SEED = 42


def features(filename):
    return json.loads((SOURCE / filename).read_text(encoding="utf-8"))["features"]


def point_key(point):
    return tuple(round(value, 7) for value in point[:2])


def length_m(points):
    # Local equirectangular distances for this small area.
    total = 0
    for (lon, lat), (lon2, lat2) in zip(points, points[1:]):
        dx = (lon2 - lon) * math.cos(math.radians((lat + lat2) / 2))
        total += 111195 * math.hypot(dx, lat2 - lat)
    return round(total)


def split_at_junctions(points, usage):
    start = 0
    for end in range(1, len(points)):
        if end == len(points) - 1 or usage[points[end]] > 1:
            yield points[start:end + 1]
            start = end


def synthetic_conditions(rng, arterial):
    """Simulated operational indicators in Table VII order (C1.1 to C5.4)."""
    facility = rng.uniform(.35, .95) if arterial else rng.uniform(.05, .85)
    proportion = lambda: round(rng.random(), 2)
    return [
        rng.randint(32, 62) if arterial else rng.randint(15, 42),
        rng.randint(1200, 3300) if arterial else rng.randint(60, 1100),
        rng.randint(4, 28) if arterial else rng.randint(0, 16),
        round(facility, 2), round(rng.uniform(.5, 2.4), 2),
        round(facility * rng.random(), 2), proportion(), proportion(),
        proportion(), proportion(), proportion(),
        rng.randint(80, 700) if arterial else rng.randint(10, 320),
        round(rng.uniform(.1, 3.5), 2), proportion(),
        rng.choice([0, .5, 1]), rng.randint(30, 1700), proportion()
    ]


def main():
    roads = features("jatinangor_roads.geojson")
    boundary, = features("jatinangor_boundary.geojson")
    lines = [[point_key(p) for p in r["geometry"]["coordinates"]] for r in roads]
    usage = Counter(p for line in lines for p in set(line))
    segments, context = [], []
    for row, points in zip(roads, lines):
        props = row["properties"]
        if not props["name"]:
            context.append(points)
            continue
        for part, line in enumerate(split_at_junctions(points, usage)):
            length = length_m(line)
            if length < 1:
                continue
            sid = f"{props['osm_id']}-{row['id']}-{part}"
            rng = random.Random(f"{SEED}/{sid}")
            arterial = props["highway"] in {"trunk", "primary", "secondary"}
            pedestrian = props["highway"] != "motorway"
            # Synthetic frontage at a segment endpoint, reproducible per segment.
            generator = rng.choice(["kampus", "permukiman", "pertokoan", "halte", "fasilitas publik"]) if rng.random() < .78 else None
            segments.append(dict(id=sid, osm=str(props["osm_id"]), name=props["name"],
                                 roadClass=props["highway"], length=length, points=line,
                                 pedestrian=pedestrian, generator=generator,
                                 values=synthetic_conditions(rng, arterial)))
    assert len({s["id"] for s in segments}) == len(segments)
    OUTPUT.mkdir(parents=True, exist_ok=True)
    data = dict(version="jatinangor-20261005-demo1", seed=SEED,
                boundary=boundary["geometry"], context=context, segments=segments)
    (OUTPUT / "study.json").write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")
    print(len(segments), "kandidat;", sum(bool(s["generator"] and s["pedestrian"]) for s in segments), "lolos")


if __name__ == "__main__":
    main()
