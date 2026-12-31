# Roadmap

## 0.1 — Route corridor prototype (implemented)

- Display a clearly labeled demo route and marker collection.
- Rank markers by progress along the trip and filter by distance/category.
- Import validated GeoJSON and support responsive layouts.
- Test the core geometry and attach continuous integration.

## 0.2 — Verified Texas data

- Confirm reuse permissions with the Texas Historical Commission.
- Build a reproducible import pipeline and data dictionary.
- Store source identifiers, marker title, location, category, attribution, date retrieved and validation status.
- Test the source dataset and deduplicate records.

## 0.3 — Real journeys

- Geocode origin and destination, retrieve real road geometry, and display a map.
- Use a spatial index or database (PostGIS or SQL Server Geography) for scalable queries.
- Compute actual extra road travel time for optional detours; distinguish from straight-line radius.
- Test several Texas routes and mobile interactions.

## 1.0 — Public portfolio release

- Publish a responsive demo, technical write-up, architecture diagram and screenshots.
- Verify accessibility, attribution, error states and cost controls.
- Consider audio guidance only after safe, hands-free behavior and historical source verification.
