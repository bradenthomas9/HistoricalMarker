# Data sources and permissions

## Texas Historical Commission

Candidate official sources for statewide coverage:

- Texas Historic Sites Atlas: https://atlas.thc.texas.gov/
- GIS data downloads (official statewide historical marker point layer): https://atlas.thc.texas.gov/Data/GISData
- Raw data download (historical markers, choose counties): https://atlas.thc.texas.gov/Data/DataDownload
- Historical GIS service (historical marker layer 2): https://gis.thc.texas.gov/arcgis/rest/services/Historical/MapServer
- Atlas contact: https://atlas.thc.texas.gov/about

The Atlas offers marker records and downloadable datasets. Its GIS download includes official marker locations. It disclaims accuracy and completeness. Public access does not by itself establish rights to republish full descriptions, photographs, or datasets under an app license. Confirm terms with the Texas Historical Commission before integrating or redistributing official material; use official links if permissions are unresolved.

## Import strategy

Use the whole approved Texas snapshot, with a stable source identifier and reproducible import covering every county. Verify record counts and field names against the source instead of assuming completeness. Join geometry and authorized marker text/metadata via a verified stable marker identifier. Normalize coordinates to WGS84; quarantine invalid geometry, preserve missing fields, track duplicate IDs, and retain source retrieval date and source URLs. Keep raw files and restricted text outside Git. Maintain a coverage report by county and record condition; include only authorized public marker locations.

## Content strategy

Do not invent marker stories, historical events, dates or imagery. Preserve official titles, subject codes, and installation year; never treat marker year as an event year. Present authorized original inscription text and credited historical images where allowed, or link directly to the authoritative source. Use deterministic extraction/truncation only if allowed and clearly distinguish it from full text. No per-marker model calls.

## Prototype

All bundled demo marker names and descriptions are invented. The sample line is approximate and must not be used for navigation. The prototype can read user-supplied, authorized GeoJSON. Route imports must be a LineString (or Feature with that geometry). Marker imports must be a FeatureCollection of Points, with properties name, category and optional description.

## Future integrations

Select a routing provider and an appropriately attributed map provider. Document quotas, allowed use, retention, costs and production availability before integration. Keep API keys out of Git and use a server-side proxy when appropriate.
