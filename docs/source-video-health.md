# Source video health

Checked **2026-11-29** at baseline `59a9089`. This is a manual, metadata-only check of the three curated publisher videos in [videos.ts](../src/domain/videos.ts). It is not part of `npm run check`, CI, or the app runtime.

## What the check does

[check-source-videos.mjs](../scripts/check-source-videos.mjs) requests only the YouTube oEmbed JSON document for each `kind: "source"` entry:

- Live endpoint: `https://www.youtube.com/oembed`, fixed in the script. There is no option to change it.
- Request: the canonical watch URL built from the entry's `youtubeId`, with `format=json`.
- Not requested: video, thumbnails, transcripts or caption resources. The oEmbed response may contain an `html` field; that field is ignored, never followed, executed or saved. Redirects are not followed; any 3xx is recorded as `unavailable`.
- Limits: 10-second timeout and a 64 KiB body bound. The response body is parsed for `title` and `author_url` only.
- Output: a candidate JSON file at `.expo/source-video-health/candidate.json`. The `.expo/` folder is gitignored. The default output is ignored; an explicit `--output` chooses a different report path. Nothing adopts a candidate automatically.

The check compares two things against a recorded snapshot:

- **Title:** the YouTube title. Noodlepip's editorial `VideoLesson.title` is a different field and is not compared. Typographic quote variants are folded to ASCII before comparison; all other characters must match.
- **Author:** the `@handle` path of `author_url`, compared case-insensitively. `author_name` is recorded for reference only.

The expected values are copied from the 2026-11-29 snapshot in the "Curated publisher videos" table of [media-provenance.md](media-provenance.md). They were not invented. The check does not establish playback, rights, or factual accuracy.

## Statuses

| Status             | Meaning                                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------------------------- |
| `ok`               | HTTP 200, valid body, and both title and handle match the snapshot.                                     |
| `drift`            | HTTP 200 and valid body, but the title or handle differs from the snapshot. The note names which field. |
| `unknown`          | HTTP 200 and valid body, but no recorded snapshot exists to compare. Observed values are still written. |
| `unavailable`      | Non-2xx response, or a redirect that was refused.                                                       |
| `network-error`    | Request failed or timed out, or the body exceeded 64 KiB.                                               |
| `invalid-response` | HTTP 200 but the body is not JSON, or `title` / a YouTube `@handle` `author_url` is missing.            |

The script exits 0 only when every live entry is `ok`. A `drift`, `unavailable`, or other non-`ok` result exits 1 and still writes the candidate file.

## Commands

```sh
# Fixture mode: credential-free, local HTTP only, no network to YouTube.
node scripts/check-source-videos.mjs --fixture --output <scratch-path>.json

# Live manual check: three oEmbed requests, metadata only.
node scripts/check-source-videos.mjs
```

Fixture mode starts a loopback server with seven synthetic entries (`FIXTUREOK01`, `FIXTURENET1`, `FIXTUREDRF1`, `FIXTUREAUT1`, `FIXTUREBAD1`, `FIXTUREUNV1`, `FIXTUREREDR1`). It covers `ok`, a socket drop (`network-error`), a changed title (`drift`), a changed author with an unchanged title (`drift`), an invalid author URL (`invalid-response`), a 404 (`unavailable`), and a 302 that must not be followed (`unavailable`). The fixture asserts that later entries still run after network and malformed-response errors, that only `/oembed` is requested, and that no iframe HTML reaches the output.

## Verification on 2026-11-29

Red first: before the checker existed, `node scripts/check-source-videos.mjs --fixture` exited 1 at the unimplemented `checkEntry` seam. After implementation, fixture mode exited 0. Root added independent author-only drift and malformed author-URL fixtures: the malformed URL first crashed the command before later entries ran, then returned invalid-response after safe parsing, with all seven entries processed. Unknown or repeated command options are rejected before any request. Scoped ESLint (`--max-warnings 0`) and Prettier `--check` pass on the script.

Live run, one oEmbed request per entry:

| Entry ID                     | YouTube ID    | HTTP | Status | Observed `author_name`                   | Observed handle        |
| ---------------------------- | ------------- | ---- | ------ | ---------------------------------------- | ---------------------- |
| `source-natural-selection`   | `sjeSEngKGrg` | 200  | `ok`   | `biointeractive`                         | `@biointeractive`      |
| `source-webb-infrared`       | `s-RfPJjPM5Y` | 200  | `ok`   | `European Space Agency, ESA`             | `@EuropeanSpaceAgency` |
| `source-accessible-contrast` | `Hui87z2Vx8o` | 200  | `ok`   | `W3C Web Accessibility Initiative (WAI)` | `@w3c-wai`             |

All three observed YouTube titles matched the snapshot exactly, with no quote folding needed. For reference, the observed titles were "Natural Selection and the Rock Pocket Mouse — HHMI BioInteractive Video", "Webb's infrared universe", and "Web Accessibility Perspectives: Colors with Good Contrast". The natural-selection editorial title in `videos.ts` omits the " — HHMI BioInteractive Video" suffix. That difference is expected and is not a drift result.

Only the three oEmbed requests above were made. No video, thumbnail, transcript, or Deepstash request was made.

## Unknowns and limits

- A green oEmbed response proves that YouTube returned metadata for the video on this date. It does not prove that the embed plays on any device, network, account, or region. Those remain with the player and publisher terms, as stated in [media-provenance.md](media-provenance.md).
- The snapshot and the live check are from the same day, so this run confirms agreement with the recorded metadata. It does not show that the snapshot was stable over time. Rerunning the script later is the only way to detect drift.
- The check is not wired into `npm run check` or CI. The task did not ask for that, and it would make CI depend on a live third-party endpoint.
- There is no reviewed-baseline file. An explicit baseline mechanism was not added. Expectations live in the script, copied from the media-provenance snapshot.
- The `Fixture ... ` entries are synthetic. They exercise the named status logic, continuation, refused redirects and oEmbed-only requests. Timeout and body-size limits are implemented but are not fault-injected by this fixture. They do not prove anything about real YouTube behavior beyond the live run above.
- Not run: the app, Expo export, Playwright, the full test suite, or any device check.
