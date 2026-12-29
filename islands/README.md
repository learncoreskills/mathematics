# Islands

```text
islands/<island>/island.json                     id, order, names, colour, creature, story
islands/<island>/activities/<id>/activity.json   one activity, with its generator, strings and tests
```

Every folder with a manifest is found by itself; no code lists it. A folder starting with `_` is a template.

- New activity: `npm run new:activity -- <island> <id>`, then one line in the right `catalogue/<grade>.json`.
- New island: `npm run new:island -- <folder> <short-id>`.
- After changing an `island.json`: `npm run sea`. It writes `sea.json`, from which the app draws the sea.

An activity may use `shared/`, never another activity, even on the same island. `npm run lint` checks it.
