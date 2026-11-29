## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)

## Photo file names (SEO/AEO)

Every photo file is named `gary-crossey-<subject>-<location>-<story-title>.jpg` (the large version adds `-full`).
- subject: up to six key words from the photo's alt text
- location: the place, when known (e.g. `chicago`, `asheville-nc`, `sandy-mush-nc`); left out when the story title already names it
- story-title: short story slug (e.g. `chicago-architecture`, `patterns`)
Never use hashes or camera names. `scripts/rename-photos.py` plans names from each story's alt text (edit its TITLE/LOC maps for new stories). Votes in D1 key photos by path, so update `votes.photo` and `votes.src` when renaming.
