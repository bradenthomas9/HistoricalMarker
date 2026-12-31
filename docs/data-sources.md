# Data sources and permissions

## Texas Historical Commission

Candidate official sources:

- Texas Historic Sites Atlas: https://atlas.thc.texas.gov/
- Raw data download (select historical markers and counties): https://atlas.thc.texas.gov/Data/DataDownload
- Historical GIS service (historical marker layer 2): https://gis.thc.texas.gov/arcgis/rest/services/Historical/MapServer
- Atlas contact: https://atlas.thc.texas.gov/about

The Atlas offers marker records and downloadable datasets. It disclaims accuracy and completeness. Public access does not by itself establish rights to republish descriptions, marker photographs, or full datasets under an app license. Confirm terms with the Texas Historical Commission before integrating or redistributing official material.

## Prototype

All bundled demo marker names and descriptions are invented. The sample line is approximate and must not be used for navigation. The prototype can read user-supplied, authorized GeoJSON. Route imports must be a LineString (or Feature with that geometry). Marker imports must be a FeatureCollection of Points, with properties `name`, `category`, and optional `description`.

## Future integrations

Select a routing provider and an appropriately attributed map provider. Document quotas, permitted use, retention, costs and production availability before integration. Keep API keys out of Git and use a server-side proxy when appropriate.
