# Instructions for AI agents: mathematics (the maths sea)

- Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [documentation](https://github.com/learncoreskills/specs/blob/main/docs/contributing/getting-started.md) first.
- One game per folder under `islands/<island>/activities/`; a game never imports another game.
- Every game has English and French text and is listed in `catalogue/`.
- Questions are deterministic: use the given `rng`, never `Math.random()`.
- Run `npm run lint && npm run typecheck && npm test` and report what failed.
- Never give a content tool any data about a child
  ([content pipeline](https://github.com/learncoreskills/specs/blob/main/docs/contributing/content-pipeline.md)).
- Never add secrets, personal data, advertising, tracking or a new third-party service.
