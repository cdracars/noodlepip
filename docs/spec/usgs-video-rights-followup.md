# USGS groundwater video: exact-upload rights follow-up

Research read date: **December 1, 2026, America/Chicago** (approximately 00:21–00:26 CST / 06:21–06:26 UTC). Scope: `candidate-groundwater`, YouTube **`3rSnf-u0bzc`**, proposed first-release review **United States only**. This is evidence for the parent agent, not owner approval, legal clearance, publication authorization or S128 task credit.

## December 6 publisher-side verification

On December 6, 2026 (America/Chicago), ordinary HTTPS GETs returned HTTP 200 for the [USGS High Plains Aquifer Water-Level Monitoring Study](https://ne.water.usgs.gov/ogw/hpwlms/) and the [USGS media record](https://www.usgs.gov/media/videos/water-level-change-high-plains-aquifer-system). Under the matching animation heading, the study page embeds the exact candidate with iframe source `//www.youtube-nocookie.com/embed/3rSnf-u0bzc?rel=0`. This is a USGS-operated page independently identifying and using the exact upload in an embedded player. The media record identifies the same animation by title, credits the Office of Communications, reports a 97-second runtime and labels its own media Public Domain. The media record's direct player points to a USGS-hosted MP4. A fresh GET of the exact YouTube watch page returned HTTP 200 and again exposed `playableInEmbed: true`, the CC Attribution row and the same USGS channel ID. The USGS pages establish an exact publisher-side embed and a matching publisher-described animation. Byte equality across the two hosted versions remains untested. [YouTube oEmbed](https://www.youtube.com/oembed?url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3D3rSnf-u0bzc&format=json) returned HTTP 200 on December 6 with the matching title, author USGS, author URL `https://www.youtube.com/@usgs`, video type and exact embed ID. This confirms the metadata used by the catalog check. Physical playback remains untested.

The proposed app use is the unchanged, credited, tap-to-load privacy-enhanced YouTube embed for the U.S. release under the [YouTube Terms of Service](https://www.youtube.com/t/terms) (read December 6, displayed date December 15, 2023). Those terms permit playback using the embeddable player. The [YouTube explanation of license types](https://support.google.com/youtube/answer/2797468) was also read December 6. The upload's observed CC Attribution label is corroborating evidence. This scope does not depend on asserting a historical CC version, and it includes no separate distribution of publisher media, captions or thumbnails. On December 6, 2026, Cody approved this exact scope for YouTube ID `3rSnf-u0bzc`.

## Draft viewing guide

**S132 guide, December 6, 2026.** The approved catalog entry uses this original viewing guide. It uses original editorial wording and does not quote the publisher. The timestamps were checked against sampled frames from the public-domain MP4 linked by the [USGS media record](https://www.usgs.gov/media/videos/water-level-change-high-plains-aquifer-system). The source file reports 97.94 seconds. On December 6, the [exact YouTube upload](https://www.youtube.com/watch?v=3rSnf-u0bzc) reported 98 seconds and exposed timestamped preview frames at one-second intervals. The frames corroborate the comparison setup at 0:14, the Texas Panhandle flyover at 0:56 and the northward comparison from 1:10 to 1:25. The preview frames establish timing for this guide. Actual embedded playback, consent and navigation still require their separate checks.

| Approximate time | What to look for |
| --- | --- |
| 0:14 | Watch how the animation introduces two measurements of groundwater levels. Ask what a comparison can tell you that a single measurement cannot. |
| 0:56 | Find the Texas Panhandle on the flyover. Read the color legend before interpreting the deepest-looking parts of the animation. The shapes represent changes below ground. |
| 1:10–1:25 | As the view moves north through Kansas and toward Nebraska, compare the sizes and locations of the colored areas. Look for places that changed by different amounts. |

After watching, ask the reader to explain why this map shows uneven groundwater change across the aquifer. The guide uses the candidate only for the unchanged, credited, tap-to-load embed described above.

## December 1 result

**New exact-upload evidence:** ordinary GET of the [exact watch page](https://www.youtube.com/watch?v=3rSnf-u0bzc) returned HTTP 200. Its embedded text metadata identifies the exact ID, names USGS as author, links to the legacy USGS gallery item **732**, exposes a **Creative Commons Attribution** license row and reports embedding enabled. This improves on the prior [rights evidence](final-40-rights-evidence.md) and [candidate inventory](../source-video-candidates.md), which had not found a usable upload-level license field.

**The complete authoritative chain to the current USGS Public Domain item remains unverified.** The legacy gallery hostname did not resolve. No successful redirect from item 732 to the current animation page, or current USGS page explicitly naming `3rSnf-u0bzc`, was observed. Matching title and description support a relationship but do not establish identical editions or components. The exact upload's license declaration is separate evidence; it must not be rewritten as a proven USGS-page-to-YouTube identity chain.

## Exact watch-page observations

Direct PowerShell `Invoke-WebRequest` GETs succeeded at **00:22:16 CST**, during the following extraction, and again at **00:23:11 CST**. Only returned HTML/JSON text was inspected; no script from the page was executed. The following fields were parsed from `ytInitialPlayerResponse` and `ytInitialData`:

| Observed field                                | Exact value / significance                             |
| --------------------------------------------- | ------------------------------------------------------ |
| `videoDetails.videoId`                        | `3rSnf-u0bzc`                                          |
| `videoDetails.title`                          | `Water-level Change in the High Plains Aquifer System` |
| `videoDetails.author`; `ownerChannelName`     | `USGS`                                                 |
| `videoDetails.channelId`; `externalChannelId` | `UCeXH8GZyV3sVqAr45AvupOA`                             |
| `videoDetails.lengthSeconds`                  | `98`                                                   |
| `publishDate`; `uploadDate`                   | `2013-09-18T07:38:31-07:00`                            |
| `shortDescription` opening                    | `http://gallery.usgs.gov/videos/732`                   |
| Metadata row title                            | `License`                                              |
| Row text                                      | `Creative Commons Attribution license (reuse allowed)` |
| Row navigation URL                            | `https://www.youtube.com/t/creative_commons`           |
| `playabilityStatus.status`                    | `OK`                                                   |
| `playabilityStatus.playableInEmbed`           | `true`                                                 |

Source for every row: [exact YouTube watch URL](https://www.youtube.com/watch?v=3rSnf-u0bzc), directly retrieved December 1. Channel name and channel ID are observed publisher fields; this pass did not independently authenticate the channel through an official USGS link to that channel ID. `playableInEmbed` is response metadata, not a playback test or a rights warranty. No embed player was loaded.

The full `shortDescription` describes Congress's 1986 reporting directive, the groundwater-change animation, a flyover from Texas through Oklahoma/Kansas to western Nebraska, and a warning that the illustrated depressions represent groundwater removal below the water table rather than visible land-surface depressions. No individual creator, music/footage credit list, exception statement or explicit license version appeared in that inspected description. That does **not** establish that the video itself has no credits or third-party components.

## License link and terms actually read

The upload's [license navigation URL](https://www.youtube.com/t/creative_commons) was readable through the web reader and redirected to [YouTube Help: License types on YouTube](https://support.google.com/youtube/answer/2797468). That current help page describes CC Attribution uploads as reusable subject to CC BY, lists original, CC BY and public-domain material as eligible, and requests title, author, source URL and license information for attribution. It also says YouTube cannot grant another party's rights.

The help page's CC BY link currently points to the [CC BY 4.0 deed](https://creativecommons.org/licenses/by/4.0/). The [4.0 legal code](https://creativecommons.org/licenses/by/4.0/legalcode.en) was also read: sections 2–3 limit the grant to rights the licensor can license, require retention of supplied attribution/notices/source and a license link, require modification indications, prohibit restrictive downstream terms/measures and confer no endorsement. Publicity/privacy and trademark rights remain separate; section 5 disclaims warranties.

**Version limit:** the exact upload's row says CC Attribution without a version. The observed current link chain reaches 4.0; it does not establish which terms were attached when this 2013 upload was first licensed, when its setting changed, or a video-specific historical grant of 4.0. Do not invent an upload-level `CC BY 3.0` or `CC BY 4.0` field. If relying on a particular version for clearance, record the owner's/reviewer's acceptance of this current chain or obtain stronger version evidence.

[YouTube Terms of Service](https://www.youtube.com/t/terms) were freshly readable through the web reader (displayed date December 15, 2023). They permit showing videos through the embeddable player; the other-user license is limited to uses enabled through service features. Restrictions address downloading/circumvention, automated access and certain commercial uses. These are platform conditions, separate from the upload's CC declaration. Neither the CC label nor general embedding language proves component ownership or authorizes a different acquisition method.

## USGS item, credits and policy: evidence strength

The [current USGS animation page](https://www.usgs.gov/media/videos/water-level-change-high-plains-aquifer-system) initially returned readable web-reader text (60 lines; indexed as crawled today). It identified the matching title, August 27, 2013 and Office of Communications. A later **search-result representation**, crawled two months earlier, supplied duration `00:01:37`, **Sources/Usage: Public Domain**, Communications and Publishing byline and contact Brian Clark. The description tracks the watch-page description. **The detailed rights/duration/contact fields in this follow-up were obtained from search results, not a successful fresh direct GET.** The prior report separately records its own earlier readable observation of Public Domain. Contact is not an authorship credit.

The different dates (USGS August 27; YouTube September 18) and lengths (97 versus 98 seconds) must be retained. They could reflect metadata conventions or different versions; no media comparison was authorized or performed. No exact YouTube ID, legacy-item redirect or component-credit ledger was established from the current USGS page.

[USGS Copyrights and Credits](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits) appeared in search results crawled today: USGS-produced information is in the **U.S.** public domain; third-party protected material may need separate permission, personnel likeness/voice can involve publicity rights, proper credit is requested and USGS identifiers have trademark rules. The direct GET and web-reader open timed out; these are **search-only policy observations** in this pass.

[Acknowledging or Crediting USGS](https://www.usgs.gov/information-policies-and-instructions/acknowledging-or-crediting-usgs) was freshly readable through the web reader. It requests source credit, retains the third-party-material exception and offers text-credit forms for different uses. These general pages do not independently identify the exact upload or inspect its contents.

## Access failures and boundaries

- Direct current-animation GET: HTTP **504** at 00:22:10 CST; later direct attempt timed out at 00:23:43 CST. Subsequent web-reader opens also timed out after the initial readable response. No challenge response was bypassed.
- Legacy `http://gallery.usgs.gov/videos/732`: direct request failed because `gallery.usgs.gov` could not resolve. An ordinary HTTPS request had the same DNS failure at 00:23:43 CST; both web-reader forms were inaccessible. No redirect destination was observed.
- Direct copyrights-policy request timed out at 00:22:51 CST; web-reader opens timed out. Search text is recorded separately above.
- The web reader could not fetch the exact watch page, while direct GET succeeded. Direct HTML observations therefore supply the upload-specific evidence.
- Exact-ID and legacy-URL searches produced no inspected official USGS exact-ID cross-reference. This bounded search cannot prove none exists. Third-party citations were not treated as rights evidence.

No video/audio, thumbnail, caption or transcript was downloaded; no playback, sign-in, contact, bot/challenge bypass, catalog activation, asset acquisition, runtime/test/build/export/server/dependency or Git action occurred. The sole intended repository write is this file. Raw HTML was inspected in memory, not saved as an additional artifact.

## Remaining layers and smallest owner decision

1. **Identity:** establish official channel ownership and, if relying on the USGS Public Domain item, item 732's migration/current-page relationship and the exact edition represented by `3rSnf-u0bzc`.
2. **Actual contents:** the exact-upload CC declaration is now observed, but the authority to license every component and any end-credit exceptions, third-party music/images or likeness/voice conditions remain unchecked. No absence-of-credits finding is justified without inspecting authorized evidence.
3. **Exact use:** any review should name an unchanged, explicit-load YouTube embed of this ID in Noodlepip for the US-only first release; downloads, republishing, thumbnails, edits, promotional use and other territories require separate decisions/evidence. Proposed credit below is text for review, not implemented UI.
4. **Approval:** Cody's dated per-entry decision is still absent. Publication approval and task acceptance remain separate.

Proposed review credit: **“Water-level Change in the High Plains Aquifer System — U.S. Geological Survey (USGS).”** Link the title to the exact watch URL; link a separate **“Publisher's Creative Commons Attribution license declaration”** label to its observed license link. Record the current 4.0 help-link destination and version limitation in the review record. Add **“Shown through YouTube; video unmodified”** only after implementation verifies that use. This draft avoids naming Brian Clark as creator or asserting an unobserved upload-specific version.

**Smallest supported owner decision now:** keep this candidate held while accepting the new exact-upload CC/embedding metadata as evidence for the next review. The evidence does not yet support a statement that the complete USGS exact-work/component chain is verified. An owner may separately decide whether the exact upload's current CC declaration and remaining risk are sufficient for the specified embed, but this research neither makes that judgment nor supplies the missing facts. No S128 completion or asset approval is recorded.

## Parent reconciliation — December 1

The parent re-read [YouTube's current terms](https://www.youtube.com/t/terms),
especially **License to Other Users**. That is an uploader's feature-limited
grant covering player embeds, not merely YouTube's permission to display a
player. Review the proposed unchanged, explicit-load embed on that basis
alongside publisher identity and the upload's observed declaration. A proven
public-domain edition chain would be needed to rely on the USGS item's public
domain label; it is not automatically a prerequisite for every platform-only
embed. No independent download, adaptation or redistribution is proposed.

A bounded channel check added these observations:

- The official [USGS educational videos page](https://www.usgs.gov/educational-resources/usgs-educational-videos-and-animations)
  was read through the web reader. Its **Science for a Changing World** link
  leads to `https://www.youtube.com/watch?v=uswlU-mwoZQ`. Ordinary GET of that
  watch page returned 200, but its owner is **USGS Presentations**, channel
  `UCCGXfDFhYDIL8N1ERy7kyfA`. This is a different channel and must not be used as
  proof of the candidate's channel ownership.
- Ordinary GET of `https://www.youtube.com/user/usgs` returned 200 and exposed
  `externalId: UCeXH8GZyV3sVqAr45AvupOA`, matching the candidate upload's channel.
  This connects the legacy channel URL to the upload, but remains YouTube-side
  evidence until the official USGS-to-channel link is directly checked.
- Search results for [USGS Circular 1462](https://pubs.usgs.gov/circ/1462/circ1462.pdf)
  identify that legacy URL as the USGS channel. The PDF fetch returned 403;
  those passages were not read directly. No challenge was bypassed.
- Direct GETs of the official educational, mission-area social and search
  pages timed out. The web reader could read the educational and mission-area
  pages; the latter named official social accounts but exposed no channel link.
  The main social page timed out. These failures do not authenticate a link.

The [candidate inventory](../source-video-candidates.md) now preserves the new
upload-level evidence and corrects its description of the feature-limited
grant. All four candidates remain unlisted. No player or media asset was loaded,
no owner approval was inferred, and S128 remains open.
