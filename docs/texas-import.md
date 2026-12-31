# Statewide Texas marker pipeline

The goal is the entire available official Texas marker inventory — not an East Texas sample. The Texas Historical Commission's GIS downloads identify official marker locations; the Historic Sites Atlas provides individual marker records. Source access and permission are separate. Confirm reuse terms before downloading or processing material for a public application.

## Source options

- Official statewide GIS downloads: https://atlas.thc.texas.gov/Data/GISData
- Atlas tabular downloads: https://atlas.thc.texas.gov/Data/DataDownload
- Official open historical marker map service: https://gis.thc.texas.gov/arcgis/rest/services/atlas-open/historical_markers/MapServer/0
- Source contact: https://atlas.thc.texas.gov/about

The optional downloader discovers the official service schema, requests the complete statewide object-ID inventory, verifies its count, batches requests for explicitly selected factual fields, and checks that every requested object ID is returned. It checks the ID inventory again at the end. This is **not** a transactionally consistent server snapshot.

The live service schema was inspected on December 30, 2026: NAME, ATLAS_NUM and AtlasNum are available, but a county field is not. The shapefile + county geometry + tabular join documented below is the preferred initial ingestion path. Tabular redistribution and inscription permissions still require review. The generic example mapping has placeholders on purpose. Do not use a temporary ArcGIS OBJECTID as an Atlas Number; verify against individual Atlas records. The local GeoJSON importer and mock service download tests pass independently of network availability.

## 1. Inspect and map fields

Python 3.12+ with SQLite RTree support. No extra dependencies.

    python -m scripts.texas_markers inspect

Copy data/mapping.example.json into data/local/fields.json. Replace each placeholder using the actual field name returned by inspect. Map source_id to the confirmed 10-digit **Atlas Number**. Title is required; county is required for the database import but not the metadata-only downloader. Remove optional mappings if they do not exist, and never map inscription text to a factual field. The official live layer does not contain county. Use a GIS-only mapping with confirmed Atlas Number and title, then follow the county/Atlas join below before database import; do not guess.

## 2. Obtain approved statewide geometry and metadata

Once terms for the metadata are confirmed, the optional downloader can retrieve approved fields without limiting geography:

    python -m scripts.texas_markers download --mapping data/local/fields.json --output data/raw/texas.geojson --confirm-authorized-use

If using the official statewide shapefile/geodatabase export instead, use QGIS or GDAL to export point features as WGS84 / EPSG:4326 GeoJSON, preserving field values. Use an explicit mapping for the exported columns.

Raw files and local databases are ignored by Git. Only authorized factual fields are copied into downloader output; the database never stores inscriptions or photographs. The per-marker record page is linked via the confirmed Atlas Number.

## 3. Import the source snapshot and audit coverage

Use the date on which the snapshot was retrieved. Optionally include a verified official county-name reference, one name per line, containing 254 distinct Texas county names.

    python -m scripts.texas_markers import --mapping data/local/fields.json --input data/raw/texas.geojson --database data/local/texas.sqlite --retrieved-date YYYY-MM-DD --confirm-authorized-use

The JSON report counts input records, deduplicated marker IDs, conflicts, missing/invalid coordinates, mapped markers, county distribution, and missing/unrecognized county names if a complete county reference was supplied. The broad Texas coordinate envelope is a sanity check, not an official boundary. Unlocated but otherwise valid records remain in the database and are excluded from spatial queries. The original source hash and retrieval date are stored with the snapshot. The importer never overwrites an existing database.

Do not treat county count alone as proof that every marker is available. Compare record counts and provenance with the publisher.

## 4. Query a region for route exploration

    python -m scripts.texas_markers query --database data/local/texas.sqlite --bbox -99 29 -96 33 --output data/local/corridor-candidates.geojson

Bounding box order is west, south, east, north. This example is a geographic candidate search, not a road corridor. SQLite's RTree narrows candidates efficiently. Import the resulting GeoJSON in the existing web prototype alongside your authorized route GeoJSON; the app estimates corridor distance and orders results by route progress. The source record link and marker installation year are displayed when selected. Future road-routing integration should automate candidate selection; do not use this prototype for turn-by-turn driving.

## Validation

    npm test
    python -m unittest discover -s tests -p 'test_*.py'

The automated tests use synthetic records and mocked service pages; the December 30 source audit and local end-to-end checks exercised the actual downloaded metadata. They check metadata normalization, rejection and deduplication, county reporting, spatial indexing, export, and incomplete downloads. Production redistribution permissions and device/browser interaction testing remain open verification tasks.

## Verified December 30, 2026 source route

The actual GIS shapefile has NAME, ATLAS_NUM, MarkerNum and coordinate fields but no county or subject labels. The official Atlas tabular collection includes Atlas_Number, Title, County, Code, Year, ConditionText, PrivateProperty, HasMapLocation and other fields. Do not use the marker year as the historical event date. The official Code field contains semicolon-separated subject labels.

Download the official marker shapefile ZIP from the GIS download page and the historical marker CSV ZIP by selecting all 254 counties on the tabular download page. The ZIP metadata asks users to credit the Texas Historical Commission. Retrieve the 254 county polygons from layer 7 of the Commission's Historical MapServer (request GeoJSON, outSR 4326, returnGeometry true, outFields CNTY_NM,FIPS). Preserve source provenance and verify permissions. For a county audit in GDAL:

    ogr2ogr -f GeoJSON -t_srs EPSG:4326 -select NAME,ATLAS_NUM,MarkerNum data/raw/texas_markers_wgs84.geojson "/vsizip/ABSOLUTE_PATH/HistoricalMarkers_shp.zip/HistoricalMarkers/HistoricalMarkers.shp"
    ogr2ogr -f GPKG data/local/texas_audit.gpkg data/raw/texas_counties.geojson -nln counties -t_srs EPSG:4326
    ogr2ogr -update data/local/texas_audit.gpkg data/raw/texas_markers_wgs84.geojson -nln markers

Use an indexed spatial join (ST_Intersects on the county polygons) to assign COUNTY only when precisely one county intersects each point, retaining all points and any ambiguity. Export the results to data/raw/texas_markers_counties.geojson. Record a county reference list of the 254 distinct official county names, one per line.

    python -m scripts.atlas_join --catalog data/raw/atlas_historical_marker_export.zip --gis data/raw/texas_markers_counties.geojson --output data/local/texas_joined_metadata.geojson --audit data/local/atlas_join_audit.json --confirm-authorized-use
    python -m scripts.texas_markers import --mapping data/atlas-mapping.json --input data/local/texas_joined_metadata.geojson --database data/local/texas_verified.sqlite --retrieved-date YYYY-MM-DD --county-reference data/local/county_reference.txt --confirm-authorized-use

The join keeps every Atlas catalog record, excludes unresolved geometries from map matching without deleting catalog records, and never copies MarkerText or photographs. The normalized mapping is verified against the actual tabular fields. The initial snapshot is documented in [the aggregate source audit](data-audit-2026-12-30.md); the private source files and database must not be committed to the public repository.

## Optional private reading and map layers

After completing the statewide metadata import, place the authorized single-CSV Atlas ZIP at `data/raw/atlas_historical_marker_export.download`. The input files and outputs below belong in the ignored directories. Serve these files only in an authorized private installation.

```bash
python3 -m scripts.inscriptions
ogr2ogr -f GeoJSON -select CNTY_NM -lco COORDINATE_PRECISION=4 -simplify 0.004 data/local/counties.json data/raw/texas_counties.geojson
```

The reader matches inscriptions by verified Atlas ID. The optional county background uses simplified outlines. Without a local marker layer the app displays the eight-stop sample. A manual marker import replaces that sample and clears the paired readings.
