# HistoryRoute

**A Texas road companion by Braden Thomas** · [Run the demo](#run-the-demo) · [Data audit](docs/data-audit-2026-12-30.md) · [Test runs](https://github.com/bradenthomas9/HistoricalMarker/actions)

I’ve driven Dallas to Waco enough times to know the exits. I wanted to know what I was passing.

HistoryRoute finds historical markers along a drive and reads a short passage when you get close. Pick a subject, let the app surprise you, or open the original Texas Historical Commission record when you stop.

![Seven regional botanical illustrations and a pinecone and cactus plate in the HistoryRoute field atlas](assets/texas-botanical-atlas.webp)

*The landscape changes with the route. The regional artwork follows the selected marker while browsing and the GPS position during a drive.*

## Run the demo

[Download the project ZIP](https://github.com/bradenthomas9/HistoricalMarker/archive/refs/heads/main.zip), extract it, and run this command in the folder containing `index.html` with Python 3 installed.

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://localhost:8000). The public build includes eight original summaries with links to their Atlas records. No API key or package installation is required.

| Drive | Try it |
| --- | --- |
| Dallas → Waco | Choose **Railroads & industry** to see how a depot or a river crossing shaped a town. |
| Waco → Nacogdoches | Select **Frankston Railroad Depot** to learn why a letter and a train ticket once used different names for the same place. |

Tap a dot for a short preview. Zoom to separate nearby markers or use the list to reach every match, including records that share coordinates. Illustrations represent subjects and landscapes. They are not photographs of specific sites.

**Listen** reads the preview and pronounces historical dates in year form. Expand the card for the original inscription or full demo summary. **Surprise me** favors places you haven’t heard. On the first listen, Piper or Kokoro downloads voice files from Hugging Face and jsDelivr. Choose **Device voice** to skip those downloads.

## Engineering

| Component | Approach |
| --- | --- |
| [Texas data pipeline](docs/texas-import.md) | Python joins catalog records to GIS points by Atlas ID. County checks and a SQLite RTree index support the statewide audit. |
| [Route search](src/routing.js) | A spatial index reduces nearby segment comparisons. Each result has a distance along the route and a straight-line distance from it. |
| [Interactive map](src/atlas-map.js) | Canvas plots the route and selectable markers. The private installation adds county outlines. |
| [Drive mode](src/reader.js) | Browser GPS checks for unheard matches within 1.5 miles. Automatic readings are spaced at least three minutes apart. |
| [Narration](src/narrator-worker.js) | A worker runs [Piper](https://huggingface.co/rhasspy/piper-voices) or [Kokoro](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) locally. Saved places, preferences and heard IDs stay in the browser. |

## Coverage and sources

The [December 2026 audit](docs/data-audit-2026-12-30.md) reconciled 17,380 catalog entries across all 254 Texas counties. The private installation includes **16,127 mapped markers** and **14,965 readings**. The statewide files and inscriptions stay out of this repository. The public demo uses approximate sample points and summaries based on individual [Texas Historic Sites Atlas](https://atlas.thc.texas.gov/) records.

The two example drives include road geometry in both directions from OSRM, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL. Other routes between the 29 supported cities require an explicit [OSRM request](https://routing.openstreetmap.de/about.html) or imported GeoJSON. Estimates exclude traffic and stops.

## Location and limits

Set up while parked. GPS requires permission and a secure context such as localhost or HTTPS. **Near me** and drive tracking calculate distances locally. **Route from my location** sends the starting coordinates and destination to OSRM, which logs requests. Apple Maps receives the chosen route and can include up to three stops on supported devices. Waze opens one destination at a time from your current location. Switching apps ends the foreground drive session.

Check directions and access before visiting. Route proximity does not measure driving detour time. The regional themes are approximate. Physical iPhone road testing remains open.

## Verification

Run with Node.js 22 or newer and Python 3.

```bash
npm test
python3 -m unittest discover -s tests -p 'test_*.py'
```

[Release notes](CHANGELOG.md) · [Regional design](docs/regional-design.md) · [Data setup](docs/texas-import.md) · [Contributing](CONTRIBUTING.md)
