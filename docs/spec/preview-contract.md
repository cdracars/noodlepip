# Testable learning preview contract

On 2026-11-28 Cody authorized a swarm through a testable preview and confirmed TDD at discovery/learning rules, LibraryStore save/restore, and real app journeys. This advances the approved specification defaults into S1/S2 work. It does not authorize hosted services, publication of upstream issues or paid signing.

## Shared interfaces

Parent owns `catalog.ts`, `stories.ts`, `feed.ts`, integration and docs. Preserve all original 36 idea objects and IDs. New editorial content is added to the catalog. Topics are exported from catalog as `ideaTopics`, with the original three plus Science, History, Technology, Philosophy and Creativity.

`Story` from `domain/stories.ts`: `{ id, title, subtitle, author, kind: 'book'|'article'|'original', sourceUrl, topic: Idea['topic'], accent, ideaIds: readonly string[], summary }`. Exports `stories`, `findStory(id)`, `storyForIdea(id)`.

`FeedEntry` from `domain/feed.ts`: `{idea: Idea, hook, takeaway, series, position, total, accent, reason, source?: {label,url}, storyId?: string}`. Exports `feedTopics` and `buildFeed(library, {topic?:string,seed?:number} = {})`. Returns deterministic entries ranked for interests, unseen cards and topic/source diversity. Personal ideas excluded. Freeze a session queue in UI; refresh explicitly.

`DiscoveryState` in Library schema 4: `{onboardingDone:boolean, interests:Idea['topic'][], dismissedIds:string[], seenIds:string[], resumeId:string|null, storyPositions:Record<string,string>}`. Legacy v1/v2/v3 migrate to this empty state. Export/import includes it; semantic no-op migration preserves recovery. Parent catalog expands allowed topics; domain agent uses `ideaTopics`.

`domain/discovery.ts` exports `setInterests(library, topics: readonly string[])`, `dismissIdea(library,id)`, `undoDismissIdea(library,id)`, `recordExposure(library,id)` (seen/resume only), `setStoryPosition(library,storyId,ideaId)`, `resetDiscovery(library)`, and `learnIdea(library,id,now)`. All return Library and run inside store.update. Newly learned ideas become due after 24 hours; existing schedules are untouched. Exposure/save never marks learned. IDs and data are validated before persistence. State is bounded by catalog and story count; invalid imports preserve bytes.

Routes: `/` swipe feed; `/explore` catalog/source search (old home copied here); `/story?id=...` static ordered source reader; existing `/pocket`, `/review`, `/personal`, `/write`, `/backups`, `/idea/[id]` stay compatible. Source cards link to story, private writing uses `/personal?id=`.

Reading-continuation slice: an optional `idea` query on `/story?id=...&idea=...` selects a card belonging to that story ahead of its saved place. Invalid or unrelated IDs fall back to the saved place or first card. Successful entry persists the position through the existing store; failures retain the retry/read-without-saving behavior. Without an explicit card, ordinary story links resume. Explore text matches and feed links pass the exact card; saved book/article cards use the same route. Pocket derives its reading shelf from valid existing story positions and searches only the selected collection. Feed listening mounts only for the active card and stops on card change or screen blur. This slice adds no library fields or new external services; it advances C02/C03/F05 and foreground A01 behavior without claiming background or native voice acceptance.

Feed accessible labels: `Choose interests`, `Start exploring`, `Skip for now`, `Next idea`, `Previous idea`, `Mark learned`, `Less like this`, `Read story`, `Refresh feed`. Feed displays `For you` and a visible active card title. Prefer explicit actions and honest session completion/exhaustion.

Content agent owns only `domain/discovery-content.ts` exporting `discoveryIdeas` with existing Idea fields and `discoveryStories` with Story fields. Six five-card stories, 30 cards, at least five topics, at least two identifiable books and one article. No import of parent catalog/stories to avoid a cycle. Public-domain or independently authored source-backed text; no unlicensed upstream assets. Source titles and author identities remain discoverable.

## Ownership

UI feed agent: index route and new swipe-feed UI only. Source-reader agent: explore and new story route only. Domain agent: library/backup/discovery and domain tests, excluding parent feed/story tests and catalog. Parent owns all remaining existing files. New tests at agreed seams follow one failing behavior, minimal implementation, then the next behavior. Do not batch imaginary tests or test private helpers.
