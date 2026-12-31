# HistoryRoute — product identity and portfolio scope

## Product definition

**HistoryRoute** is a Texas historical navigation companion. It helps travelers find places worth learning about along a journey, understand the landscape they are crossing, and decide whether to stop.

**Audience:** Texans, road-trippers, families, and curious travelers who want more context without turning a drive into a research task.

**Primary experience:** choose a route, select interests, and discover a small set of relevant historical markers in travel order. Each result should answer three questions: What is it? Why might I care? How can I reach it? Source and access information remain available without crowding the result.

HistoryRoute is not a replacement for a turn-by-turn navigator. It is the discovery layer around a journey. It should eventually work with safe navigation handoffs and sparse, hands-free prompts, subject to platform permissions.

## Identity

- **Brand:** HistoryRoute. Retain HistoricalMarker as the existing GitHub repository name. Texas is the initial geographic edition, not a constraint on future expansion.
- **Visual language:** a contemporary Texas field atlas. Regional palettes take their cues from native vegetation, rock, soils, water, and flowers; original botanical illustrations anchor the visual system. Typography and information hierarchy should feel like a thoughtfully edited field guide, not a marketing landing page.
- **Cultural approach:** connect place, ecology, and documented human history. Native nations and communities are distinct, not interchangeable; Mexican, Mesoamerican, and Texas Indigenous traditions should be attributed where relevant. Decorative elements do not imply tribal endorsement or reproduce ceremonial designs.
- **Editorial approach:** official historical records first. Use concise sourced context, never invented anecdotes. Acknowledge disputed histories, uncertain locations, and missing information rather than giving them artificial certainty.
- **Interaction approach:** route tools and marker results come first; the field atlas is an optional layer of curiosity. Controls should be useful, accessible, and economical on a phone.

The core identity should be recognizable across all seven artistic landscape lenses, without every region looking identical. These design lenses are not official ecological or cultural boundaries.

## Product boundaries

| Core release | Secondary discovery | Outside this product |
| --- | --- | --- |
| Real road-route planning and proximity; topic and independent avoidance filters; official marker records; nearby search; directions handoff; saved places | Regional botanical notes, cultural context, and a saved field journal | Building a full navigation engine, remote-sensing analysis, plant identification, social feeds, invented historical narratives, and speculative site locations |

A route map must distinguish actual road geometry from an approximate planning line. Marker distance to a route is not automatically a driving detour; estimates of added time require separate routing calculations. Marker proximity alone does not confirm safe stopping or site access.

## Release criteria

The first portfolio-ready web release has a focused, repeatable demonstration, not just a visual concept.

1. **Data integrity:** documented statewide source snapshot, record counts and unresolved coordinates; stable official marker identifiers and intact source citations. Confirm dataset reuse terms before distributing data publicly.
2. **Working journey:** choose origin and destination, obtain road geometry when a supported routing service is available, show relevant markers in travel order, apply filters, save a place, and hand off navigation. Clearly communicate routing failures and approximate fallback geometry.
3. **Mobile usability:** keyboard navigation, responsive layout, legible contrast, useful empty/loading/error states, location requested only on demand, and no distracting interaction expected while driving. Test representative iPhone and laptop layouts.
4. **Verification:** automated data and geometry tests pass, supported route integrations and representative journeys are manually checked, CI passes, and known limitations are documented. Use a reproducible setup, versioned releases, clear screenshots, and a concise demonstration in the public repository.
5. **Honest availability:** the hosted preview is private while source-data permissions are unresolved. A production release additionally requires a supported routing service and verified access/distribution policies. Native background location, voice alerts, and live navigation synchronization require separate platform-specific implementation and testing.

The release does not need every historical inscription embedded, social accounts, push notifications, or conversational AI. Add these only if they provide evidence of genuine value without compromising the primary workflow.

## Separate portfolio project: East Texas land-change observatory

Develop a separate project focused on how East Texas landscapes change through time. It should answer measurable questions such as how forest, developed land, agriculture, and water coverage differ between defined years and areas.

An initial analytical scope could use the documented USGS Annual National Land Cover Database, a Landsat-based annual classification dataset covering the contiguous United States from 1985 through 2025 in Collection 1.2 ([USGS release information](https://www.usgs.gov/centers/eros/news/annual-nlcd-collection-12-now-available)). Use appropriately licensed and versioned data, published class definitions, and reproducible area calculations. Distinguish mapped land-cover change from direct evidence of causes; report uncertainty and classification limitations.

Its deliverable is an interactive time-based map, a quantified change report for a defined East Texas study area, and documented spatial data processing. It belongs in its own GitHub repository with its own release criteria and methods. The projects can share a visual approach, geospatial conventions, and a consistent portfolio structure without depending on each other.

**Portfolio principle:** one clear problem per project; a dependable user workflow; verifiable data, implementation, and decisions. Build quality before accumulating features.
