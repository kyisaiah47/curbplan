# CurbPlan

A move-out checklist for New York City renters. List what you are leaving behind, and CurbPlan says what to bag, recycle, schedule or look up, with a link to the NYC311 rule.

- Live site: https://curbplan.vercel.app
- Agent network and public files: https://curbplan.vercel.app/network.html

## Two ways to use it

1. **The checklist.** Type items or tap the pictures. It runs in the browser and needs no account or key. Items that match no rule are marked for manual lookup instead of guessed.
2. **The assistant.** Describe things your way, like "old gaming tower". A small team of agents works out the plain name, looks up the rule, and can add it to your list. It runs in the browser on your own AI provider key or sign-in. Your messages and your list go to the provider you pick. The page asks before the assistant changes your list or contacts another site.

## How the agents work

| Agent | Job | Can call |
| --- | --- | --- |
| planner | Talks to the visitor | sorter, `get_checklist`, `change_list`, the move-out order partner |
| sorter | Turns descriptions into plain names and finds the rule | `look_up_items` |
| Move-out order (partner) | Suggests what to arrange first, from categories only | Its own network, published in `peer/` |

The page buttons and the assistant use the same functions in `site/app.js` and the same rules in `site/rules.js`.

## Open files

- `site/curbplan.hocon`: the network source. Edit this one.
- `site/curbplan.network.json`, `site/agent-manifest.json`, `site/agent-mcp.json`, `site/.well-known/`, `site/bridge/`: built from it. The bridge shares no page actions with other sites.
- `site/site-actions.js`: the three page actions. `change_list` always asks first.
- `site/runtime/`: the official browser runtime, unchanged.
- `peer/`: the partner network, read from this repository.

## Run and test

```sh
python3 -m http.server 8093 --directory site   # then open http://localhost:8093
node --test tests/curbplan.test.mjs
```

To rebuild after a change to `site/curbplan.hocon`, use the `agentify-website` skill from the official Open Agentic Web repository:

```sh
node <skill>/scripts/build_network.mjs site/curbplan.hocon --manifest site/agent-manifest.json
```

## Sources

- [NYC311 Bulk Item Disposal](https://portal.311.nyc.gov/article/?kanumber=KA-01969)
- [NYC311 Mattress or Box Spring Disposal](https://portal.311.nyc.gov/article/?kanumber=KA-02378)
- [NYC311 Electronics Disposal](https://portal.311.nyc.gov/article/?kanumber=KA-02385)
- [NYC311 CFC and Freon Removal](https://portal.311.nyc.gov/article/?kanumber=KA-01792)

CurbPlan is an independent guide, not a city service. Check the NYC311 page for collection days and requirements.

## Credits and licenses

- CurbPlan's code is under the MIT license. It was built with AI help.
- `site/runtime/` and parts of the page and test templates come from the official `agentify-website` skill, under [Apache 2.0](licenses/agentify-website-Apache-2.0.txt).
- The Overpass fonts are under the [SIL Open Font License](licenses/Overpass-OFL.txt).
- The pictures in `site/images/` are AI-made with Codex ImageGen. They are illustrations, not photos of real items or places.
