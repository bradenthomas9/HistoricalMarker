import json
import sqlite3
import tempfile
import unittest
from pathlib import Path
from scripts.texas_markers import build_snapshot, download_snapshot, query_bbox, write_database, read_mapping

MAPPING={"source_id":"ID","title":"NAME","county":"COUNTY","subject":"SUBJECT"}
def feature(id_, name="Example", county="Test", coords=(-97.0,31.0)):
    return {"type":"Feature","properties":{"ID":id_,"NAME":name,"COUNTY":county,"SUBJECT":"Demo","INSCRIPTION":"Do not import"},
            "geometry":{"type":"Point","coordinates":list(coords)} if coords else None}
def collection(*f):
    return {"type":"FeatureCollection","features":list(f)}

class TestSnapshot(unittest.TestCase):
    def test_metadata_and_no_inscriptions(self):
        r,report=build_snapshot(collection(feature("5000000001")),MAPPING)
        self.assertEqual(r[0]["source_url"],"https://atlas.thc.texas.gov/Details/5000000001")
        self.assertNotIn("INSCRIPTION",json.dumps(r))
        self.assertEqual(report["geometry_status_counts"],{"mapped":1})

    def test_missing_geometry_kept_and_bad_ids_rejected(self):
        r,report=build_snapshot(collection(feature("5000000001",coords=None),feature("bad"),feature("5000000002",coords=(99,31))),MAPPING)
        self.assertEqual(len(r),2)
        self.assertEqual(report["rejected_rows_by_reason"],{"invalid_atlas_number":1})
        self.assertEqual(report["geometry_status_counts"],{"missing_or_non_point":1,"outside_texas_envelope":1})

    def test_conflicts_quarantined_and_exact_duplicates_counted(self):
        f=feature("5000000001")
        r,report=build_snapshot(collection(f,f,feature("5000000001","conflict"),feature("5000000002")),MAPPING)
        self.assertEqual(len(r),1)
        self.assertEqual(report["exact_duplicate_rows"],1)
        self.assertEqual(report["conflicting_atlas_ids"],1)
        self.assertEqual(report["rejected_rows_by_reason"]["conflicting_atlas_number"],2)

    def test_county_reference_report(self):
        _,report=build_snapshot(collection(feature("5000000001",county="Travis County"),feature("5000000002",county="Other County")),MAPPING,{"travis","harris"})
        self.assertEqual(report["missing_reference_counties"],["harris"])
        self.assertEqual(report["unrecognized_counties"],["other"])

    def test_database_and_bbox(self):
        r,report=build_snapshot(collection(feature("5000000001",coords=(-97,31)),feature("5000000002",coords=(-100,34)),feature("5000000003",coords=None)),MAPPING)
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"markers.sqlite"
            write_database(p,r,report,"2026-12-30","demo","https://atlas.thc.texas.gov/")
            self.assertEqual(query_bbox(p,(-98,30,-96,32))["features"][0]["id"],"5000000001")
            with sqlite3.connect(p) as c:
                self.assertEqual(c.execute("SELECT count(*) FROM marker").fetchone()[0],3)
                self.assertEqual(c.execute("SELECT count(*) FROM marker_rtree").fetchone()[0],2)
            with self.assertRaises(FileExistsError): write_database(p,r,report,"2026-12-30","demo","source")

    def test_download_mapping_does_not_require_county(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"map.json";p.write_text(json.dumps({"source_id":"ID","title":"NAME"}))
            self.assertEqual(read_mapping(p,required=("source_id","title"))["title"],"NAME")
            with self.assertRaises(ValueError):read_mapping(p)

    def test_mapping_rejects_inscription(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"map.json";p.write_text(json.dumps({**MAPPING,"inscription":"TEXT"}))
            with self.assertRaises(ValueError):read_mapping(p)

class TestDownload(unittest.TestCase):
    def mock(self, truncate=False, change=False):
        queries=[]
        def request(path="",**p):
            if not path:return {"fields":[{"name":k} for k in [*MAPPING.values(),"OBJECTID"]]}
            if p.get("returnCountOnly"):return {"count":3}
            if p.get("returnIdsOnly"):
                queries.append("ids")
                return {"objectIdFieldName":"OBJECTID","objectIds":[1,2,3,4] if change and len(queries)>1 else [1,2,3]}
            ids=list(map(int,p["objectIds"].split(",")))
            if truncate:ids=ids[:1]
            return {"features":[{"attributes":{"OBJECTID":i,"ID":f"500000000{i}","NAME":"Demo","COUNTY":"Test","SUBJECT":"Test","TEXT":"Ignored"},"geometry":{"x":-97,"y":31}} for i in ids]}
        return request
    def test_all_ids_in_multiple_batches(self):
        doc=download_snapshot(MAPPING,request=self.mock(),batch_size=2)
        self.assertEqual(len(doc["features"]),3)
        self.assertEqual(doc["snapshot"]["provider_id_count"],3)
        self.assertNotIn('"TEXT"',json.dumps(doc))
    def test_truncation_and_change_fail_closed(self):
        for request in [self.mock(truncate=True),self.mock(change=True)]:
            with self.assertRaises(RuntimeError):download_snapshot(MAPPING,request=request,batch_size=2)

if __name__=="__main__":unittest.main()
