"""Statewide Texas historical-marker snapshot pipeline; no external ML."""
import argparse
import datetime as dt
import hashlib
import json
import math
import os
from pathlib import Path
import sqlite3
import tempfile
from collections import Counter, defaultdict
from urllib.parse import urlencode
from urllib.request import Request, urlopen

LAYER = "https://gis.thc.texas.gov/arcgis/rest/services/atlas-open/historical_markers/MapServer/0"
ATLAS = "https://atlas.thc.texas.gov/"
EXPECTED_COUNTIES = 254
FIELDS = ("source_id", "title", "county", "subject", "marker_year", "condition", "access")
REQUIRED = ("source_id", "title", "county")

def read_mapping(path, required=REQUIRED):
    mapping = json.loads(Path(path).read_text(encoding="utf-8"))
    if not isinstance(mapping, dict) or set(mapping) - set(FIELDS):
        raise ValueError("Mapping must use the documented factual field names only.")
    if any(not isinstance(mapping.get(k), str) or not mapping[k].strip() for k in required):
        raise ValueError("Mapping must specify: "+", ".join(required))
    if any(not isinstance(v, str) or not v.strip() for v in mapping.values()):
        raise ValueError("Field mappings must be nonempty strings.")
    if len(set(mapping.values())) != len(mapping):
        raise ValueError("Each normalized field must map to a different input column.")
    return mapping

def text(value):
    if isinstance(value, bool) or value is None:
        return None
    if isinstance(value, float):
        if not math.isfinite(value): return None
        if value.is_integer(): return str(int(value))
    if isinstance(value, (str, int, float)):
        return str(value).strip() or None
    return None

def county_key(value):
    return (text(value) or "").strip().removesuffix(" County").casefold().removesuffix(" county").strip()

def source_link(id_):
    # The CLI contract requires the official Atlas Number, not a transient OBJECTID.
    return ATLAS + "Details/" + id_

def point(geom):
    if not isinstance(geom, dict) or geom.get("type") != "Point":
        return None, None, "missing_or_non_point"
    coords = geom.get("coordinates")
    if not isinstance(coords, list) or len(coords) < 2:
        return None, None, "invalid_coordinates"
    lon, lat = coords[:2]
    if any(isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v) for v in (lon, lat)):
        return None, None, "invalid_coordinates"
    # Broad sanity envelope, not an administrative boundary. Outliers retained as unlocated.
    if not (-107.0 <= lon <= -93.0 and 25.7 <= lat <= 36.6):
        return None, None, "outside_texas_envelope"
    return float(lon), float(lat), "mapped"

def normalize(feature, mapping):
    if not isinstance(feature, dict):
        return None, "invalid_feature"
    props = feature.get("properties")
    if not isinstance(props, dict):
        return None, "invalid_properties"
    vals = {k:text(props.get(v)) for k,v in mapping.items()}
    sid = vals.get("source_id")
    if not sid or len(sid) != 10 or not sid.isascii() or not sid.isdigit():
        return None, "invalid_atlas_number"
    if not vals.get("title"):
        return None, "missing_title"
    lon, lat, status = point(feature.get("geometry"))
    return {
        "source_id":sid, "title":vals["title"], "county":vals.get("county"),
        "county_key":county_key(vals.get("county")) or None,
        "subject":vals.get("subject"), "marker_year":vals.get("marker_year"),
        "condition":vals.get("condition"), "access":vals.get("access"),
        "source_url":source_link(sid), "longitude":lon, "latitude":lat,
        "geometry_status":status,
    }, None

def load_geojson(path):
    doc = json.loads(Path(path).read_text(encoding="utf-8-sig"))
    if not isinstance(doc, dict) or doc.get("type") != "FeatureCollection" or not isinstance(doc.get("features"), list):
        raise ValueError("Expected a WGS84 GeoJSON FeatureCollection.")
    if "crs" in doc:
        value = json.dumps(doc["crs"]).lower()
        if "4326" not in value and "crs84" not in value:
            raise ValueError("Export GeoJSON in WGS84 / EPSG:4326 before importing.")
    return doc

def parse_counties(path):
    if path is None:
        return None
    rows = Path(path).read_text(encoding="utf-8-sig").splitlines()
    names = {county_key(row) for row in rows if county_key(row)}
    if len(names)!=EXPECTED_COUNTIES:
        raise ValueError("County reference must contain 254 distinct Texas county names, one per line.")
    return names

def build_snapshot(doc, mapping, counties=None):
    records, conflicts, rejected = {}, set(), Counter()
    duplicate_exact = 0
    for feature in doc["features"]:
        record, problem = normalize(feature, mapping)
        if problem:
            rejected[problem] += 1
            continue
        sid = record["source_id"]
        if sid in conflicts:
            rejected["conflicting_atlas_number"] += 1
            continue
        if sid in records:
            if record == records[sid]:
                duplicate_exact += 1
            else:
                # Quarantine both records: do not choose between conflicting source values.
                conflicts.add(sid)
                records.pop(sid)
                rejected["conflicting_atlas_number"] += 2
            continue
        records[sid] = record
    rows = sorted(records.values(), key=lambda r:r["source_id"])
    distribution = Counter(r["county_key"] for r in rows if r["county_key"])
    geometry = Counter(r["geometry_status"] for r in rows)
    report = {
        "input_records":len(doc["features"]), "retained_markers":len(rows),
        "exact_duplicate_rows":duplicate_exact, "conflicting_atlas_ids":len(conflicts),
        "rejected_rows_by_reason":dict(sorted(rejected.items())),
        "geometry_status_counts":dict(sorted(geometry.items())),
        "counties_with_records":len(distribution),
        "expected_texas_counties":EXPECTED_COUNTIES,
        "records_without_county":sum(not r["county_key"] for r in rows),
        "county_counts":dict(sorted(distribution.items())),
        "county_reference_verified":counties is not None,
        "missing_reference_counties":sorted(counties-set(distribution)) if counties is not None else None,
        "unrecognized_counties":sorted(set(distribution)-counties) if counties is not None else None,
        "note":"Coverage reports the supplied snapshot, not proof that every official marker is present."
    }
    return rows, report

SCHEMA = """
CREATE TABLE snapshot (
  source_name TEXT NOT NULL, source_url TEXT NOT NULL, retrieved_date TEXT NOT NULL,
  source_sha256 TEXT NOT NULL, report_json TEXT NOT NULL
);
CREATE TABLE marker (
  id INTEGER PRIMARY KEY, source_id TEXT NOT NULL UNIQUE, title TEXT NOT NULL,
  county TEXT, county_key TEXT, subject TEXT, marker_year TEXT, condition TEXT,
  access TEXT, source_url TEXT NOT NULL, longitude REAL, latitude REAL,
  geometry_status TEXT NOT NULL,
  CHECK ((longitude IS NULL) = (latitude IS NULL))
);
CREATE INDEX marker_county ON marker(county_key);
CREATE INDEX marker_subject ON marker(subject);
CREATE VIRTUAL TABLE marker_rtree USING rtree(id, min_lon, max_lon, min_lat, max_lat);
"""

def write_database(path, rows, report, retrieved_date, sha256, source_url):
    # A snapshot is immutable. No accidental replacement of earlier source snapshots.
    path = Path(path)
    if path.exists(): raise FileExistsError(f"Output already exists: {path}")
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(prefix=".marker-", suffix=".sqlite", dir=path.parent)
    os.close(fd)
    try:
        with sqlite3.connect(tmp) as conn:
            conn.executescript(SCHEMA)
            conn.execute("INSERT INTO snapshot VALUES (?,?,?,?,?)", ("Texas Historical Commission",source_url,retrieved_date,sha256,json.dumps(report)))
            cols = ("source_id","title","county","county_key","subject","marker_year","condition","access","source_url","longitude","latitude","geometry_status")
            q = "INSERT INTO marker (" + ",".join(cols) + ") VALUES (" + ",".join("?" for _ in cols) + ")"
            conn.executemany(q, ([r[k] for k in cols] for r in rows))
            conn.execute("""INSERT INTO marker_rtree SELECT id,longitude,longitude,latitude,latitude
                           FROM marker WHERE longitude IS NOT NULL AND latitude IS NOT NULL""")
            indexed = conn.execute("SELECT count(*) FROM marker_rtree").fetchone()[0]
            if indexed != report["geometry_status_counts"].get("mapped",0):
                raise RuntimeError("Spatial index count does not match mapped records.")
        # Hard link fails if the destination appeared after the initial existence check.
        os.link(tmp,path)
    finally:
        Path(tmp).unlink(missing_ok=True)

def query_bbox(path, bbox):
    west,south,east,north = bbox
    if not all(math.isfinite(v) for v in bbox) or not (-180<=west<=east<=180 and -90<=south<=north<=90):
        raise ValueError("Bounding box must be west south east north in WGS84.")
    with sqlite3.connect(Path(path).resolve().as_uri()+"?mode=ro", uri=True) as conn:
        conn.row_factory = sqlite3.Row
        data = conn.execute("""SELECT m.* FROM marker_rtree r JOIN marker m ON m.id=r.id
        WHERE r.max_lon>=? AND r.min_lon<=? AND r.max_lat>=? AND r.min_lat<=?
        AND m.longitude>=? AND m.longitude<=? AND m.latitude>=? AND m.latitude<=?
        ORDER BY m.source_id""",(west,east,south,north,west,east,south,north)).fetchall()
        return {"type":"FeatureCollection","features":[{"type":"Feature","id":r["source_id"],
            "geometry":{"type":"Point","coordinates":[r["longitude"],r["latitude"]]},
            "properties":{"id":r["source_id"],"name":r["title"],"category":r["subject"] or "Uncategorized",
                          "county":r["county"],"marker_year":r["marker_year"],"condition":r["condition"],
                          "access":r["access"],"source_url":r["source_url"]}} for r in data]}

def service_request(path="", **params):
    url=LAYER+path+"?"+urlencode(params)
    req=Request(url,headers={"User-Agent":"HistoricalMarker-development/0.2 (public GIS metadata)"})
    with urlopen(req, timeout=45) as response:
        data=json.load(response)
    if "error" in data:
        raise RuntimeError(f"ArcGIS service returned error: {data['error']}")
    return data

def download_snapshot(mapping, request=service_request, batch_size=200):
    meta=request(f="json")
    available={f["name"] for f in meta.get("fields",[]) if "name" in f}
    if not set(mapping.values()).issubset(available):
        raise ValueError("Mapping does not match live field names. Run inspect and check Atlas Number mapping.")
    ids_result=request("/query",f="json",where="1=1",returnIdsOnly="true")
    oid_field=ids_result.get("objectIdFieldName")
    ids=ids_result.get("objectIds")
    if not oid_field or not isinstance(ids,list) or not ids or len(set(ids))!=len(ids):
        raise RuntimeError("Unable to establish unique statewide object ID inventory.")
    count=request("/query",f="json",where="1=1",returnCountOnly="true").get("count")
    if count!=len(ids):
        raise RuntimeError("Provider count differs from ID inventory. Retry after checking service.")
    if not 1<=batch_size<=200: raise ValueError("Batch size must be between 1 and 200.")
    fields=",".join(sorted(set(mapping.values())|{oid_field}))
    features=[]
    for i in range(0,len(ids),batch_size):
        chunk=ids[i:i+batch_size]
        page=request("/query",f="json",objectIds=",".join(map(str,chunk)),outFields=fields,
                     returnGeometry="true",outSR="4326",returnZ="false",returnM="false")
        page_features=page.get("features")
        if not isinstance(page_features,list) or page.get("exceededTransferLimit"):
            raise RuntimeError("Unexpected or truncated service response; no snapshot saved.")
        returned=[x.get("attributes",{}).get(oid_field) for x in page_features]
        if len(returned)!=len(chunk) or set(returned)!=set(chunk):
            raise RuntimeError("Batch did not return exactly the requested object IDs.")
        for raw in page_features:
            attrs=raw["attributes"]
            geom=raw.get("geometry")
            coords=[geom.get("x"),geom.get("y")] if isinstance(geom,dict) else None
            features.append({"type":"Feature","properties":{k:attrs.get(k) for k in mapping.values()},
                             "geometry":{"type":"Point","coordinates":coords} if coords is not None else None})
    final=request("/query",f="json",where="1=1",returnIdsOnly="true").get("objectIds")
    if not isinstance(final,list) or set(final)!=set(ids) or len(final)!=len(ids):
        raise RuntimeError("Provider ID inventory changed during retrieval. Retry for a coherent snapshot.")
    return {"type":"FeatureCollection","features":features,
            "snapshot":{"source_url":LAYER,"retrieved_date":dt.date.today().isoformat(),
                        "provider_id_count":len(ids),"note":"ID coverage verified; not a transactional snapshot."}}

def write_new_json(path,obj):
    path=Path(path);path.parent.mkdir(parents=True,exist_ok=True)
    with path.open("x",encoding="utf-8") as f:
        json.dump(obj,f,ensure_ascii=False,indent=2,allow_nan=False)
        f.write("\n")

def main(argv=None):
    parser=argparse.ArgumentParser(description=__doc__)
    sp=parser.add_subparsers(dest="command",required=True)
    sp.add_parser("inspect",help="Read official layer field metadata only")
    d=sp.add_parser("download",help="Retrieve a complete authorized metadata-only snapshot")
    d.add_argument("--mapping",required=True); d.add_argument("--output",required=True)
    d.add_argument("--confirm-authorized-use",action="store_true",required=True)
    i=sp.add_parser("import",help="Validate authorized GeoJSON into local indexed SQLite")
    i.add_argument("--mapping",required=True);i.add_argument("--input",required=True);i.add_argument("--database",required=True)
    i.add_argument("--retrieved-date",required=True,help="ISO date when source was obtained")
    i.add_argument("--county-reference",help="Optional authoritative 254-county list")
    i.add_argument("--confirm-authorized-use",action="store_true",required=True)
    q=sp.add_parser("query",help="Export markers in a WGS84 bounding box as app-ready GeoJSON")
    q.add_argument("--database",required=True);q.add_argument("--bbox",type=float,nargs=4,required=True)
    q.add_argument("--output",required=True)
    args=parser.parse_args(argv)
    if args.command=="inspect":
        meta=service_request(f="json")
        print(json.dumps({"name":meta.get("name"),"fields":meta.get("fields"),"maxRecordCount":meta.get("maxRecordCount")},indent=2))
    elif args.command=="download":
        if Path(args.output).exists(): raise FileExistsError(args.output)
        doc=download_snapshot(read_mapping(args.mapping, required=("source_id","title")))
        write_new_json(args.output,doc);print(f"Downloaded {len(doc['features'])} source records.")
    elif args.command=="import":
        date=dt.date.fromisoformat(args.retrieved_date)
        if date>dt.date.today(): raise ValueError("Retrieved date cannot be in the future.")
        doc=load_geojson(args.input)
        mapping=read_mapping(args.mapping)
        rows,report=build_snapshot(doc,mapping,parse_counties(args.county_reference))
        if not rows: raise ValueError("No valid records retained; verify field mapping.")
        provider_count=doc.get("snapshot",{}).get("provider_id_count")
        report["provider_id_count"]=provider_count
        if provider_count is not None and provider_count!=report["input_records"]:
            raise ValueError("Snapshot feature count differs from provider inventory.")
        sha=hashlib.sha256(Path(args.input).read_bytes()).hexdigest()
        write_database(args.database,rows,report,date.isoformat(),sha,LAYER if provider_count is not None else ATLAS)
        print(json.dumps(report,indent=2))
    elif args.command=="query":
        write_new_json(args.output,query_bbox(args.database,args.bbox))

if __name__=="__main__":
    try: main()
    except (ValueError,RuntimeError,OSError,sqlite3.Error) as error:
        raise SystemExit(str(error)) from error
