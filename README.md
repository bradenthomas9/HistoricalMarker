# HistoricalMarker

*HistoryRoute prototype*

**Take the scenic past.** Discover historical markers near a travel route.

HistoryRoute is a portfolio project exploring geospatial queries, thoughtful interface design, and responsible public historical data integration.

## Status

Version 0.1.0 is an offline-first technical prototype, not a navigation app. The included Dallas–Austin line is illustrative and all bundled marker records are fictional. No official marker dataset is bundled. Route proximity is straight-line distance, not additional driving time.

## Quick start

Requires Python 3 and Node.js 22 or newer. No npm installation or API keys needed.

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://localhost:8000. Use the distance slider and category selector to explore the demo, choose a marker to highlight it, or import your own authorized route and marker GeoJSON.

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
src/app.js      Application behavior and route preview
src/style.css  Responsive visual design
tests/         Automated unit tests
docs/          Project decisions, sources and workflow
```

All coordinates use WGS84 longitude, latitude. The regional segment projection is not intended for polar or antimeridian-crossing routes. Imported files remain in browser memory; no backend or analytics are configured.

## Data sources and roadmap

See [data sources](docs/data-sources.md) and [roadmap](docs/roadmap.md). Official marker reuse terms and production routing services must be confirmed before release.

## Statewide Texas data pipeline

See the [statewide import guide](docs/texas-import.md). The metadata-only importer validates complete authorized statewide snapshots, reports missing and conflicting records, and creates an SQLite RTree index for geographic queries. It exports app-ready GeoJSON with direct Atlas record links. The private December 30, 2026 source audit reconciles 17,380 official Atlas catalog records across 254 counties, with 16,127 locations indexed. See [source audit](docs/data-audit-2026-12-30.md). Raw data and the private database are not bundled. Topic inclusion/exclusion and the Family Discovery preset use existing official subject labels, not AI inference or age ratings.

## Development

Use feature branches, small descriptive commits, and pull requests with verification. See [contributing](CONTRIBUTING.md).

The repository is public, but the code license has not yet been selected by the project owner. Third-party maps and historical data need their own independent permissions.
