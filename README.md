# HistoricalMarker

*HistoryRoute · Texas field atlas*

Discover the people, places and events along your Texas travels.

HistoryRoute is a portfolio project exploring geospatial queries, thoughtful interface design, and responsible public historical data integration.

## Status

Version 0.4 adds opt-in road routing for 29 Texas reference cities, a three-stop short list, Google Maps waypoint handoff and stable saved-marker IDs. The regional release also adds a seven-landscape botanical field atlas, original illustrated plant plates, region-responsive colors, sourced plant and cultural context, curated official marker connections, and a local field journal. Statewide exploration, topic preferences, independent cemetery and difficult-history filters, local saved places, and a user-initiated nearby search are retained. The private hosted preview uses 16,127 mapped official records. No official marker dataset is bundled in this public repository. City-to-city routes begin with straight-line planning corridors. An explicit road-route calculation requests OSRM road geometry, with visible provider attribution and graceful approximate fallback. The public demo provider logs selected city-center requests and has no availability guarantee; GPS data is never sent to it. Route distance and ETA are estimates before stops, not traffic-aware or detour times. Imported route GeoJSON is supported. Navigation links hand off to Google Maps. Live navigation integration and background alerts are not implemented.

## Quick start

Requires Python 3 and Node.js 22 or newer. No npm installation or API keys needed.

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://localhost:8000. Place an authorized app-ready GeoJSON export at `data/local/texas_markers_app.geojson`, or import it using the data options. The data is excluded from Git. Near me requires permission and a secure context; location is not uploaded or persisted. Preferences, saved marker IDs, and saved field notes live in browser-local storage.

Run tests:

```bash
npm test
python3 -m unittest discover -s tests -p 'test_*.py'
```

## Architecture

```
src/geo.js      Route proximity and ranking
src/imports.js  GeoJSON validation and normalization
src/demo.js     Clearly labeled fictional test data
src/discovery.js Interest matching, avoidance and discovery ordering
src/fieldguide.js Sourced regional plant notes and visual lenses
src/routing.js  Opt-in OSRM road geometry and indexed proximity search
src/trip.js     Stable saved IDs and waypoint handoff
assets/         Original botanical print atlas
src/app.js      Application behavior and route preview
src/style.css  Responsive visual design
tests/         Automated unit tests
docs/          Project decisions, sources and workflow
```

All coordinates use WGS84 longitude, latitude. The regional segment projection is not intended for polar or antimeridian-crossing routes. Imported files remain in browser memory; no backend or analytics are configured.

## Data sources and roadmap

See [data sources](docs/data-sources.md), [regional design](docs/regional-design.md), [product identity](docs/product-identity.md), and [roadmap](docs/roadmap.md). Official marker reuse terms and production routing services must be confirmed before release.

## Statewide Texas data pipeline

See the [statewide import guide](docs/texas-import.md). The metadata-only importer validates complete authorized statewide snapshots, reports missing and conflicting records, and creates an SQLite RTree index for geographic queries. It exports app-ready GeoJSON with direct Atlas record links. The private December 30, 2026 source audit reconciles 17,380 official Atlas catalog records across 254 counties, with 16,127 locations indexed. See [source audit](docs/data-audit-2026-12-30.md). Raw data and the private database are not bundled. Interest categories map to official source topics. Family outing enables independent cemetery and difficult-history filters, which are best-effort and not age ratings.

## Development

Use feature branches, small descriptive commits, and pull requests with verification. See [contributing](CONTRIBUTING.md).

The repository is public, but the code license has not yet been selected by the project owner. Third-party maps and historical data need their own independent permissions.
