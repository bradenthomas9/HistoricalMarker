# Texas statewide source audit — December 30, 2026

Attribution: Texas Historical Commission, Texas Historic Sites Atlas. The official GIS shapefile's metadata requests credit to the Commission when the data is used.

## Official sources inspected

- [Atlas tabular download](https://atlas.thc.texas.gov/Data/DataDownload): selected all 254 counties and Historical Markers, CSV. The response was a ZIP with one historical marker CSV.
- [GIS Data Downloads](https://atlas.thc.texas.gov/Data/GISData): HistoricalMarkers_shp.zip. Original projected coordinates were converted to WGS84 (EPSG:4326) using GDAL. The DBF reports a last-update date of December 27, 2026.
- [THC county geometry layer](https://gis.thc.texas.gov/arcgis/rest/services/Historical/MapServer/7): 254 county polygons, with county names and FIPS.
- [THC live open marker layer](https://gis.thc.texas.gov/arcgis/rest/services/atlas-open/historical_markers/MapServer/0): returned 16,161 object IDs and a matching count. The independently downloaded shapefile contains 16,162 point rows; these are separate source snapshots and should not be treated as identical inventories.

## Snapshot reconciliation

| Measure | Count |
|---|---:|
| Official Atlas catalog rows | 17,380 |
| Distinct Atlas IDs | 17,380 |
| Texas counties in catalog | 254 |
| GIS shapefile point rows | 16,162 |
| Valid distinct GIS Atlas IDs | 16,156 |
| GIS rows with invalid Atlas ID | 3 |
| GIS-only valid IDs excluded from catalog | 3 |
| Atlas records without corresponding GIS ID | 1,227 |
| Atlas records with conflicting GIS locations | 2 |
| Atlas records with a county/geography disagreement | 24 |
| Atlas records spatially indexed after reconciliation | 16,127 |
| Catalog records retained without route-eligible coordinates | 1,253 |
| Counties with indexed markers | 254 |
| Catalog rows with official subject codes | 15,928 |
| Distinct case-normalized, semicolon-separated subject tags | 1,009 |

The county-checked GIS layer contained exactly one polygon intersection per point. Exact duplicate GIS locations were collapsed, while conflicting positions were withheld. County attribution comes from the Atlas catalog; a disagreeing point is not assigned a different county or used for route matching. All catalog rows were retained. GIS-only rows are recorded in the audit and remain pending review. A marker appearing on the map does not establish its current physical condition, public access, or road safety.

The source contains metadata inconsistencies and the publisher disclaims accuracy and completeness. This assessment establishes coverage of the downloaded catalog snapshot, not a guarantee every historical marker exists or can be located.

## Content and privacy

The fetched tabular export includes marker text; descriptions and photographs are **not** copied into the application, checkpoint or public repository. The local metadata checkpoint contains factual source fields, location, official subjects and source links. Public redistribution of the tabular dataset/inscriptions and historical imagery remains subject to confirmed permissions. The raw files, joined metadata and private SQLite database stay out of Git. No generated narratives or per-marker model calls.

## Filter direction

The official subject field uses semicolon-separated labels, some with comma punctuation. The application supports inclusive OR filters and exclusions; exclusions take priority. Family Discovery is an optional deterministic topic preference (e.g. railroads, parks, geology, education) with explicit military/cemetery-related exclusions. It is **not** an age-suitability or safety rating. Users can disable the preset and choose other official subjects.
