# CurbPlan

A browser-based checklist for NYC renters who need to get rid of bulky household items during a move. Enter one item per line. The front agent routes items to disposal specialists, and the specialists read an NYC311-backed rule. Unfamiliar items are returned for manual review.

## Run locally

From the repository root, run `python3 -m http.server 8093 --directory site` and open http://localhost:8093. Choose **Try an example** for a mattress, desk, TV, cooling appliance and unknown item.

## Open agent artifacts

- `site/agent-manifest.json` indexes the browser agent network.
- `site/networks/curbplan.network.json` is the resolved, data-only agent graph.
- `site/runtime.js` exposes `planDisposal(items, {onEvent})`. Results include the item, route, next step and source.
- `site/links.json` binds a separate handoff network published in `peer/`. The browser explicitly requests permission for each public fetch. The peer gets no request body or private context, and the runtime only executes registered local read actions.

The demo uses a deterministic browser router and needs no account or hosted model. The runtime is scoped to CurbPlan and does not implement a general MCP client, hosted LLM streaming, or arbitrary third-party agent execution.

## Sources

- [NYC311 Bulk Item Disposal](https://portal.311.nyc.gov/article/?kanumber=KA-01969)
- [NYC311 Mattress or Box Spring Disposal](https://portal.311.nyc.gov/article/?kanumber=KA-02378)
- [NYC311 Electronics Disposal](https://portal.311.nyc.gov/article/?kanumber=KA-02385)
- [NYC311 CFC and Freon Removal](https://portal.311.nyc.gov/article/?kanumber=KA-01792)

CurbPlan is an independent guide. Check the relevant NYC311 page for collection days and requirements. AI-assisted development and research. The pictures in `site/images/` are AI-made with Codex ImageGen; they are illustrations, not photos of real items or places.

The code is under the MIT license. The bundled Overpass fonts are under the [SIL Open Font License](licenses/Overpass-OFL.txt).
