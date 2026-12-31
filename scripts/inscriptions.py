"""Build an owner-only reading file from a locally authorized Atlas export."""
import csv
import io
import json
import zipfile
from pathlib import Path


def collect(rows, mapped):
    result = {}
    for row in rows:
        key = row["Atlas_Number"]
        value = " ".join(row["MarkerText"].split())
        if key in mapped and len(value) >= 90 and not value.lower().startswith(
            ("marker pending", "text pending", "text unavailable", "no text", "medallion only")
        ):
            if key in result and result[key] != value:
                raise ValueError(f"Conflicting Atlas text for {key}")
            result[key] = value
    return result


if __name__ == "__main__":
    local = Path("data/local")
    mapped = {f["id"] for f in json.loads(
        (local / "texas_markers_app.geojson").read_text())["features"]}
    with zipfile.ZipFile("data/raw/atlas_historical_marker_export.download") as archive:
        name, = [n for n in archive.namelist() if n.lower().endswith(".csv")]
        with archive.open(name) as stream:
            rows = csv.DictReader(io.TextIOWrapper(stream, encoding="utf-8-sig"))
            result = collect(rows, mapped)
    if not result:
        raise ValueError("No mapped inscriptions found")
    (local / "inscriptions.json").write_text(json.dumps(result, ensure_ascii=False), encoding="utf-8")
    print(len(result), "inscriptions")
