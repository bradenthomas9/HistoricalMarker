"""Join the authorized Atlas CSV catalog to official, county-checked GIS points.

Metadata only. Never copies MarkerText or image contents.
"""
import argparse
from collections import Counter, defaultdict
import csv
import hashlib
import io
import json
from pathlib import Path
import zipfile

from scripts.texas_markers import county_key, point, text, write_new_json

ATLAS_FIELDS = ("Atlas_Number","Title","County","Code","Year","ConditionText","PrivateProperty","HasMapLocation")

def atlas_id(value):
    value = text(value)
    return value if value and len(value)==10 and value.isascii() and value.isdigit() else None

def read_catalog(path):
    path=Path(path)
    if zipfile.is_zipfile(path):
        with zipfile.ZipFile(path) as archive:
            files=[n for n in archive.namelist() if n.lower().endswith(".csv") and not n.endswith("/")]
            if len(files)!=1: raise ValueError("Expected one historical marker CSV in the Atlas ZIP.")
            with archive.open(files[0]) as f:
                reader=csv.DictReader(io.TextIOWrapper(f,encoding="utf-8-sig",newline=""))
                return select_fields(reader)
    with path.open(encoding="utf-8-sig",newline="") as f:
        return select_fields(csv.DictReader(f))

def select_fields(reader):
    if not set(ATLAS_FIELDS).issubset(reader.fieldnames or []):
        raise ValueError("CSV does not match verified Atlas historical marker schema.")
    return [{k:r[k] for k in ATLAS_FIELDS} for r in reader]

def access_label(value):
    if (text(value) or "").casefold()=="true":
        return "Private property (Atlas)."
    if (text(value) or "").casefold()=="false":
        return "Not designated private in Atlas; verify access."
    return None

def merge_catalog(rows,gis_features):
    catalog={}
    for r in rows:
        sid=atlas_id(r.get("Atlas_Number"))
        if not sid or sid in catalog:
            raise ValueError("Catalog contains an invalid or duplicate official Atlas Number.")
        catalog[sid]=r
    location_groups=defaultdict(list)
    invalid_gis=0
    for f in gis_features:
        p=f.get("properties") or {}
        sid=atlas_id(p.get("ATLAS_NUM"))
        if not sid:
            invalid_gis+=1;continue
        lon,lat,status=point(f.get("geometry"))
        location_groups[sid].append((lon,lat,status,county_key(p.get("COUNTY"))))
    audit=Counter()
    result=[]
    for sid,r in catalog.items():
        ckey=county_key(r.get("County"))
        candidates=location_groups.get(sid,[])
        distinct=set(candidates)
        geom=None
        if not candidates:
            reason="no_gis_record"
        elif len(distinct)>1:
            reason="conflicting_gis_locations"
        else:
            lon,lat,status,gis_county=next(iter(distinct))
            if (text(r.get("HasMapLocation")) or "").casefold()!="true":
                reason="atlas_map_status_not_confirmed"
            elif status!="mapped":
                reason="invalid_gis_geometry"
            elif not gis_county or not ckey or gis_county!=ckey:
                reason="county_disagreement"
            else:
                geom={"type":"Point","coordinates":[lon,lat]}
                reason="mapped"
        audit[reason]+=1
        result.append({"type":"Feature","id":sid,"geometry":geom,"properties":{
            "Atlas_Number":sid,"Title":r.get("Title"),"County":r.get("County"),
            "Code":r.get("Code"),"Year":r.get("Year"),"ConditionText":r.get("ConditionText"),
            "Access":access_label(r.get("PrivateProperty")),"LocationReview":reason
        }})
    facts={
        "atlas_catalog_records":len(catalog),
        "atlas_counties":len({county_key(r.get("County")) for r in rows if county_key(r.get("County"))}),
        "gis_point_rows":len(gis_features),"gis_unique_ids":len(location_groups),
        "gis_invalid_id_rows":invalid_gis,
        "gis_only_ids":len(set(location_groups)-set(catalog)),
        "gis_duplicate_id_groups":sum(len(x)>1 for x in location_groups.values()),
        "gis_exact_duplicate_rows":sum(len(x)-len(set(x)) for x in location_groups.values()),
        "atlas_only_ids":len(set(catalog)-set(location_groups)),
        "location_review_counts":dict(sorted(audit.items())),
        "official_subject_records":sum(bool(text(r.get("Code"))) for r in rows),
        "distinct_subject_tags_casefold":len({t.strip().casefold() for r in rows for t in (r.get("Code") or "").split(";") if t.strip()}),
        "attribution":"Texas Historical Commission — Texas Historic Sites Atlas (catalog, locations and county data).",
        "note":"GIS-only records and unresolved locations stay out of route recommendations. All Atlas catalog rows are preserved. No inscriptions or photographs copied."
    }
    return {"type":"FeatureCollection","features":result},facts

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--catalog",required=True)
    p.add_argument("--gis",required=True,help="WGS84 point GeoJSON with verified COUNTY from boundary join")
    p.add_argument("--output",required=True)
    p.add_argument("--audit",required=True)
    p.add_argument("--confirm-authorized-use",action="store_true",required=True)
    args=p.parse_args()
    rows=read_catalog(args.catalog)
    doc=json.loads(Path(args.gis).read_text(encoding="utf-8"))
    if doc.get("type")!="FeatureCollection":raise ValueError("GIS input must be a FeatureCollection.")
    joined,audit=merge_catalog(rows,doc["features"])
    audit["catalog_sha256"]=hashlib.sha256(Path(args.catalog).read_bytes()).hexdigest()
    audit["gis_join_sha256"]=hashlib.sha256(Path(args.gis).read_bytes()).hexdigest()
    write_new_json(args.output,joined)
    write_new_json(args.audit,audit)
    print(json.dumps(audit,indent=2))

if __name__=="__main__":
    try: main()
    except (ValueError,OSError) as err:raise SystemExit(str(err)) from err
