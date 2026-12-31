import unittest
from scripts.atlas_join import merge_catalog

def catalog(id_,county="Travis",loc="True",code="railroads; parks"):
    return {"Atlas_Number":id_,"Title":"Synthetic","County":county,"Code":code,"Year":"1970",
            "ConditionText":"In Situ","PrivateProperty":"False","HasMapLocation":loc,"MarkerText":"Not included"}
def gis(id_,county="Travis",lon=-97.7,lat=30.3):
    return {"type":"Feature","properties":{"ATLAS_NUM":float(id_),"COUNTY":county},
            "geometry":{"type":"Point","coordinates":[lon,lat]}}

class AtlasJoinTests(unittest.TestCase):
    def test_keep_catalog_and_subjects(self):
        a=[catalog("5000000001"),catalog("5000000002",loc="False")]
        d,r=merge_catalog(a,[gis("5000000001")])
        self.assertEqual(len(d["features"]),2)
        self.assertEqual(r["location_review_counts"],{"mapped":1,"no_gis_record":1})
        self.assertIsNone(d["features"][1]["geometry"])
        self.assertEqual(d["features"][0]["properties"]["Code"],"railroads; parks")
        self.assertNotIn("MarkerText",d["features"][0]["properties"])
    def test_conflicts_mismatches_and_orphans(self):
        a=[catalog("5000000001"),catalog("5000000002"),catalog("5000000003"),catalog("5000000004",loc="False")]
        g=[gis("5000000001"),gis("5000000001",lon=-98),gis("5000000002",county="Harris"),
           gis("5000000003"),gis("5000000003"),gis("5000000004"),gis("5000000005")]
        d,r=merge_catalog(a,g)
        self.assertEqual(r["location_review_counts"],{"atlas_map_status_not_confirmed":1,"conflicting_gis_locations":1,"county_disagreement":1,"mapped":1})
        self.assertEqual(r["gis_only_ids"],1)
        self.assertEqual(r["gis_exact_duplicate_rows"],1)
    def test_duplicate_catalog_id_rejected(self):
        with self.assertRaises(ValueError):merge_catalog([catalog("5000000001"),catalog("5000000001")],[])

if __name__=="__main__":unittest.main()
