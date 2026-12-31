# Statewide Texas marker pipeline

The goal is the entire available official Texas marker inventory — not an East Texas sample. The Texas Historical Commission's GIS downloads identify official marker locations; the Historic Sites Atlas provides individual marker records. Source access and permission are separate. Confirm reuse terms before downloading or processing material for a public application.

## Source options

- Official statewide GIS downloads: https://atlas.thc.texas.gov/Data/GISData
- Atlas tabular downloads: https://atlas.thc.texas.gov/Data/DataDownload
- Official open historical marker map service: https://gis.thc.texas.gov/arcgis/rest/services/atlas-open/historical_markers/MapServer/0
- Source contact: https://atlas.thc.texas.gov/about

The optional downloader discovers the official service schema, requests the complete statewide object-ID inventory, verifies its count, batches requests for explicitly selected factual fields, and checks that every requested object ID is returned. It checks the ID inventory again at the end. This is **not** a transactionally consistent server snapshot.

The live service schema and permissions have not yet been verified. The example mapping has placeholders on purpose. Do not use a temporary ArcGIS OBJECTID as an Atlas Number; verify against individual Atlas records. The local GeoJSON importer and mock service download tests pass independently of network availability.

## 1. Inspect and map fields

Python 3.12+ with SQLite RTree support. No extra dependencies.

    python -m scripts.texas_markers inspect

Copy data/mapping.example.json into data/local/fields.json. Replace each placeholder using the actual field name returned by inspect. Map source_id to the confirmed 10-digit **Atlas Number**. Title and county are also required. Remove optional mappings if they do not exist, and never map inscription text to a factual field. If stable Atlas Number or county is not in the layer, join the authorized Atlas tabular export to the GIS file using a separately verified identifier before import; do not guess.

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

The tests use synthetic records and mocked service pages only. They check metadata normalization, rejection and deduplication, county reporting, spatial indexing, export, and incomplete downloads. Production source permissions, source field mappings, live statewide counts and device behavior remain open verification tasks.
