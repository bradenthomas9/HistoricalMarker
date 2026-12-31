# HistoricalMarker

*HistoryRoute · Texas field atlas*

Discover the people, places and events along your Texas travels.

HistoryRoute is a portfolio project exploring geospatial queries, thoughtful interface design, and responsible public historical data integration.

## Status

### 0.6 · Texas on the road

Choose **Waco to Nacogdoches**. Tap a point on the county map, or use **Surprise me** for an unheard excerpt. **Listen** plays the opening. **Tell me more** reveals the rest of the inscription, the Atlas link and directions.

**Use my location** requests one GPS fix. Calculating a route from it sends that starting point and the destination to the public OSRM service, which logs requests. Opening Google Maps shares the selected trip with Google. **Near me** and drive tracking use local distances. No location history is written to browser storage.

**Start drive** monitors the foreground page for filtered markers within 1.5 miles. Automatic readings are spaced at least three minutes apart. Set up while parked and keep the page visible. The app requests a screen wake lock when supported. Switching apps ends the session. Filters for cemeteries and fatal events use keywords and can miss records.

**Narration** runs in a worker with [Piper](https://huggingface.co/rhasspy/piper-voices) or [Kokoro](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX). First use downloads model and runtime files from Hugging Face and jsDelivr. Use Wi-Fi and allow time for the first reading. Speech synthesis speed depends on your device. Device voice is available without these downloads.

The owner-only site pairs 14,965 readings with 16,127 mapped markers. To prepare readings with authorized data, first complete the metadata import. Put the original single-CSV Atlas ZIP at `data/raw/atlas_historical_marker_export.download` and run `python -m scripts.inscriptions`. Keep both the input and `data/local/inscriptions.json` private.

### Coverage

The planner includes 29 Texas cities, three optional stops, Google Maps handoff and seven illustrated regional themes. The landscape reflects the selected marker or foreground GPS position using approximate boundaries.

Road geometry for Dallas–Waco and Waco–Nacogdoches in both directions comes from simplified OSRM snapshots, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL. Other trips need an explicit request to the [public service](https://routing.openstreetmap.de/about.html) or imported route GeoJSON. Route duration excludes stops and traffic. Map distances are proximity estimates. The browser does not track another navigation app.

## Quick start

Requires Python 3 and Node.js 22 or newer. No npm installation or API keys needed.

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://localhost:8000. Place an authorized app-ready GeoJSON export at `data/local/texas_markers_app.geojson`, or import it using the data options. The data is excluded from Git. Near me requires permission and a secure context; location is not uploaded or persisted. Preferences, last supported city pair, saved places and heard IDs stay in that browser. The optional private county layer is prepared from the Texas Historical Commission boundary file in the [import guide](docs/texas-import.md).

```bash
ogr2ogr -f GeoJSON -select CNTY_NM -lco COORDINATE_PRECISION=4 -simplify 0.004 data/local/counties.json data/raw/texas_counties.geojson
```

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
