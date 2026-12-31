# Product vision — Texas

HistoricalMarker will be a Texas-wide historical discovery platform, not an East Texas-only pilot or an AI-generated story feed. East Texas Piney Woods inform the initial visual identity; the app adapts its visual language as the user explores distinct Texas regions. Preserve recognizability and usability across themes.

## Core experience

1. Enter a destination or explore a map of Texas.
2. Discover official markers near a driving route, ordered by trip progress, not arbitrary popularity.
3. See a compact list with title, official subject, distance from the route, and historical period when explicitly supported by the source.
4. Open a marker to read the authorized inscription or source record, see credited historical imagery if available, and understand its location.
5. In a future driving mode, hear authorized marker text using device text-to-speech when safely approaching a marker. Keep phone interactions for passengers or parked users.

No fabricated timelines, reenactments, historical anecdotes, invented atmosphere, or per-marker LLM calls. Use source text and metadata; distinguish installation year from the period commemorated. Missing history should remain missing, with a link to the source.

## Statewide data

Start with all available official Texas Historical Commission historical marker records, across all Texas counties. Statewide coverage is a requirement, not a later expansion. Validate inventory against the source, expose data freshness, identify records without usable coordinates, and retain source identifiers for reproducible refreshes. Do not claim exhaustive coverage beyond the official source snapshot.

Prefer the official statewide GIS download and the Atlas tabular download or approved API. Confirm permissions before redistributing text, photographs, or datasets. Until confirmed, use authorized metadata and direct links, and do not bundle third-party material.

A normal marker record should preserve source ID, title, official category/subject codes, coordinate pair, county, source URL, marker installation year, source retrieval date, condition/access status when available, and authorized inscription text. Historical event period is optional and must be explicitly supported. The source is authoritative; a deterministic excerpt can be offered only where reuse is permitted, with a full-source link and clear truncation.

Avoid per-marker AI inference. Batch/cache authorized source material; use inexpensive indexed spatial queries against a route corridor. SQL Server Geography or PostgreSQL/PostGIS are candidate spatial databases. Select based on hosting cost, local workflow and query requirements.

## Regional presentation

Build a compact theme system with shared layouts, spacing, contrast and interaction. Initial visual references: Piney Woods (pine forest, timber, warm soil); Hill Country (oak, limestone, hillside); Gulf Coast (marshes, water, maritime environment); West Texas (arid landscapes, adobe and earth tones). Later regional definitions must cover the whole state without treating culture as a rigid geographic category. Include North Texas, South Texas and the Panhandle, and accommodate transitions or overlapping cultural histories.

Choose a verified region boundary source before implementing theme changes. Apply a theme according to the selected map area or marker location; driving mode may use the current region if location permission is granted. Smooth visual transitions, never frequent flashing or changes that interfere with wayfinding. Keep media lightweight: one reusable, appropriately licensed landscape asset per region, plus optional credited documentary images for individual sites. No generic Indigenous motifs or borrowed sacred imagery; represent specific nations and communities using their own published sources when available. Culture changes the imagery and editorial context, not the underlying historical facts.

## Route experience and scalability

- Prioritize an ordered mobile-first route list and a real map.
- Filter by official category, route distance and optional actual detour time; clearly differentiate those measurements.
- Group dense clusters, collapse repeated nearby records, and make reading/listening optional.
- Start with nearby discovery and route search; add saved markers, offline route caches, accessibility checks, and hands-free controls after the core works.
- Do not request protected historical site locations beyond authorized public marker records. Respect access restrictions and avoid encouraging stops in unsafe locations.

## Success criteria

A user can select a route anywhere in Texas, find compatible official markers from the latest approved source snapshot, see each result with traceable source metadata, and move between regions without learning a different interface. The reader can use authorized original content and source links without incurring per-marker language-model costs.
