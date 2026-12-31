# Roadmap

## 0.1 — Route corridor prototype (implemented)

- Display a clearly labeled demo route and marker collection.
- Rank markers by progress along the trip and filter by distance/category.
- Import validated GeoJSON and support responsive layouts.
- Test core geometry and attach continuous integration.

## 0.2 — Statewide official Texas data (private snapshot reconciled)

- Confirm public redistribution permissions with the Texas Historical Commission, including tabular data and inscription text (pending; GIS metadata requests provider credit).
- Reconciled all 17,380 Atlas catalog records across all 254 counties, indexing 16,127 verified candidate locations in a private snapshot. No source files or full data are committed.
- Build a reproducible import pipeline, coverage report, and data dictionary.
- Store source ID, title, exact available location, official category, county, attribution, marker installation year, source URL, retrieval date, and validation status.
- Preserve the authorized original inscription or source link; no generated stories or per-marker LLM calls.
- Validate, deduplicate, identify missing coordinates and record refresh cadence.

## 0.3 — Real journeys

- Geocode origin/destination and retrieve real road geometry.
- Display a map and query a spatially indexed statewide source near the route.
- Calculate route progress and proximity; distinguish actual detour time from straight-line distance.
- Support compact results and grouping when markers are dense. Topic include/exclude and an optional Family Discovery preference based on official source subjects are implemented; validate on mobile.
- Exercise representative routes across Texas and verify mobile usability.

## 0.4 — Regional identity

- Piney Woods-inspired foundational design with consistent shared components.
- Add lightweight, source-informed regional themes covering Texas.
- Bind region selection to real geographic boundaries, and select theme based on the viewed marker / route location.
- Display authorized historical imagery and source-backed context where available; no invented historical narrative or generic cultural stereotypes.

## 1.0 — Public portfolio release

- Publish a responsive demo, technical write-up, architecture diagram and real screenshots.
- Verify accessibility, source attribution, error states, coverage and cost controls.
- Consider offline route cache, saved markers, and safe hands-free device text-to-speech after the main experience is verified.

See [product vision](product-vision.md) for product decisions.
