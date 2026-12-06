# Source Video Candidates (S127)

**Current status (December 6, 2026):** Cody approved only the exact USGS groundwater upload `3rSnf-u0bzc` for a credited, unchanged, tap-to-load embed in the U.S. app catalog, without download or rehosting. The other candidates remain unlisted.

Checked 2026-11-29 at baseline `0846add`.

**December 1 follow-up:** the exact USGS upload now exposes a Creative Commons
Attribution license declaration and `playableInEmbed: true`. The dated
[exact-upload follow-up](spec/usgs-video-rights-followup.md) supersedes the
earlier absence-of-license finding for that candidate. The other candidates'
records are unchanged.

**December 6 follow-up:** the [USGS monitoring study](https://ne.water.usgs.gov/ogw/hpwlms/) embeds the exact upload. The [dated terms and publisher evidence](spec/usgs-video-rights-followup.md#december-6-publisher-side-verification) support a credited, unchanged U.S. embed loaded after a tap. Cody approved this exact entry on December 6.

## Scope and Method

- Writes only this file. No video, thumbnail or transcript was downloaded. No runtime code, catalog data, tests, builds, exports, servers, dependencies or git operations were used.
- oEmbed: the root agent independently checked all six endpoints on 2026-11-29; each returned HTTP 200. Filtered metadata is in `.expo/swarm6-candidate-oembed.json` (local, not part of this document).
- Terms: ordinary GET requests only. Blocked responses are recorded as unverified. No challenge was solved or bypassed.
- oEmbed confirms endpoint metadata availability only. It does not establish playback, embedding availability or a license.

## Candidates

| Candidate           | Catalog story                     | YouTube ID    | Exact title                                                                | Exact author        | authorUrl                                   | Fit    |
| :------------------ | :-------------------------------- | :------------ | :------------------------------------------------------------------------- | :------------------ | :------------------------------------------ | :----- |
| Seasons             | `story-release-a-seasons`         | `fhCJKre_POs` | NASA Now Minute: Reasons for the Seasons                                   | NASA Video          | https://www.youtube.com/@NASAgovVideo       | Useful |
| Groundwater         | `story-release-a-groundwater`     | `3rSnf-u0bzc` | Water-level Change in the High Plains Aquifer System                       | USGS                | https://www.youtube.com/@usgs               | Useful |
| Weather vs. climate | `story-release-a-weather-climate` | `k0X6gWrzfIc` | Climate Science 101: What is the Difference Between Weather and Climate?   | NOAAClimate         | https://www.youtube.com/@NOAAClimate        | Useful |
| Cholera / map       | `story-snow-cholera-1854`         | `Pq32LB8j2K8` | John Snow and the cholera outbreak of 1854 with Mike Jay \| Medical London | Wellcome Collection | https://www.youtube.com/@WellcomeCollection | Useful |

The story IDs appear in `src/domain/release-a.ts` or `src/domain/discovery-content.ts`. Metadata fit is provisional; the videos were not viewed.

**Excluded:** `kRxmqAfNZOA` (usoceangov, "Sea Level Rise Report Release"). The title points to a sea-level-rise report rather than tidal mechanics. This is a weak fit for the tides lesson. The video was not viewed; this judgment rests on the title.

**Held:** `KF9s4EIBN6A` (Smithsonian National Air and Space Museum, `@airandspace`, exact title `"Wright Brothers & the Invention of the Aerial Age" Exhibition | National Air and Space Museum in DC`). The publisher terms page returned HTTP 403 on this check. No terms were read, so the status is unverified.

## Terms Evidence by Candidate

**YouTube embed terms (verified as text; re-read December 1).** The [YouTube Terms of Service](https://www.youtube.com/t/terms), effective December 15, 2023, permit the embeddable player. Their **License to Other Users** also provides an uploader's grant for uses enabled through service features, including embeds. That conditional platform grant is relevant to an unchanged player embed; it does not establish uploader ownership of every component or permit independent use outside the service. Downloading, separate redistribution and certain commercial uses have separate restrictions. The exact upload's declaration and publisher identity still need their own evidence and approval.

**Seasons (NASA Video).** The NASA images-and-media page (`https://www.nasa.gov/nasa-brand-center/images-and-media/`, HTTP 200) gives general guidance: NASA media is generally not copyright-protected in the United States, usable with acknowledgment and without endorsement. It also says NASA sometimes uses third-party copyrighted material, which is marked, and that such material needs permission from its holder. The page does not establish rights for this specific video or for any audio or images inside it. **Status: unverified for this video.**

**Groundwater (USGS).** The USGS copyrights page (`https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits`) returned **HTTP 403 "Request blocked"** on this check. The earlier draft recorded HTTP 200; that result was not reproduced here. Root independently read the same page in an earlier HTTP 200 response: it distinguishes USGS-authored material from third-party content and publicity rights. The later blocked response does not erase that observation, but neither response clears this video. The block was not bypassed. **Status: unverified for this video.**

**Weather vs. climate (NOAAClimate).** The NOAA copyright page at sos.noaa.gov (`https://sos.noaa.gov/copyright/`, HTTP 200) sets general digital-media conditions. Its video section says recordings may be reproduced without further NOAA permission, but copyrighted music or footage incorporated into a production needs the owner's permission. Recognizable people in commercial use may raise publicity issues. This is a general NOAA page. It is not established as the terms for the NOAAClimate channel or this video. The NOAA disclaimer (`https://www.noaa.gov/disclaimer`, HTTP 200) contained no video-specific term in a text search. **Status: unverified for this video.**

**Cholera / map (Wellcome Collection).** The Wellcome privacy-and-terms page (`https://wellcome.org/about-us/our-people/governance/privacy-and-terms`, HTTP 200) states that website content is under a Creative Commons Attribution 4.0 licence unless stated otherwise. It is website governance, and it does not establish terms for Collection videos on YouTube. **Status: unverified for this video.**

## Unresolved Rights Evidence

1. The November 29 pass found no video-level licence statement. The December 1 follow-up found the exact USGS upload's CC Attribution declaration; its historical version and component-credit conditions remain unverified. No equivalent new finding is recorded for the other three candidates.
2. Third-party audio, images and music inside each video were not checked. No download or transcript was used.
3. USGS terms were blocked (HTTP 403) on this check. The earlier successful root read is general policy evidence, not video-specific clearance.
4. Smithsonian terms were blocked (HTTP 403). `KF9s4EIBN6A` stays held.
5. It is unresolved whether NOAA SOS terms cover NOAAClimate-channel video.
6. It is unresolved whether Wellcome website terms differ from Wellcome Collection video terms.
7. Required attribution and non-endorsement wording has not been drafted or checked against each publisher's text.

## Existing Curated Entries

The earlier draft reported that none of the four candidates duplicates the three curated entries in `docs/media-provenance.md`. Not re-checked here.

## Gate

The December 6 per-entry approval supersedes this historical status only for USGS `3rSnf-u0bzc`. The application's MIT license does not extend to publisher videos.
