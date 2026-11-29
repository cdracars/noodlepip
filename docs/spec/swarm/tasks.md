# Remaining-work task index

Generated with `node scripts/swarm-backlog.mjs render` from the three task files and progress.json. The authoritative details are available through `brief Snnn`. Ready means no recorded prerequisite; it does not grant permission or prove design quality.

Baseline: 74d965e5620d80c63e348171134fe988e0f0e01f. Total: 240. States: {"complete":118,"gated:decision":47,"dependency":39,"ready":13,"gated:device":15,"gated:rights":3,"claimed":1,"gated:hosting":1,"gated:signing":3}.

| ID                       | Area                | Outcome                                                                     | State          | Depends on       | Batch                         |
| ------------------------ | ------------------- | --------------------------------------------------------------------------- | -------------- | ---------------- | ----------------------------- |
| [S001](product.md#s001)  | feed                | Inspect why this recommendation appeared                                    | complete       | —                | discovery                     |
| [S002](product.md#s002)  | feed                | Choose an exploration preset                                                | gated:decision | —                | discovery                     |
| [S003](product.md#s003)  | feed                | Choose source-kind discovery mix                                            | complete       | —                | discovery                     |
| [S004](product.md#s004)  | feed                | Recover when every topic is hidden                                          | complete       | —                | discovery                     |
| [S005](product.md#s005)  | feed                | Hide an entire source                                                       | gated:decision | —                | discovery                     |
| [S006](product.md#s006)  | feed                | Restore a hidden source                                                     | dependency     | S005             | discovery                     |
| [S007](product.md#s007)  | feed                | Choose unseen-only discovery                                                | complete       | —                | discovery                     |
| [S008](product.md#s008)  | feed                | Bound adjacent cards from one source                                        | gated:decision | —                | discovery                     |
| [S009](product.md#s009)  | feed                | Preview the next session mix                                                | complete       | —                | discovery                     |
| [S010](product.md#s010)  | feed                | Continue source from discovery at first unlearned card                      | complete       | —                | discovery                     |
| [S011](product.md#s011)  | home                | Show every in-progress story                                                | complete       | —                | today                         |
| [S012](product.md#s012)  | home                | Order continuation by real reading recency                                  | gated:decision | —                | today                         |
| [S013](product.md#s013)  | home                | Browse dated learning by month                                              | complete       | —                | today                         |
| [S014](product.md#s014)  | home                | Search ideas inside a history day                                           | complete       | —                | today                         |
| [S015](product.md#s015)  | home                | Explain timezone regrouping beside history                                  | complete       | —                | today                         |
| [S016](product.md#s016)  | home                | Export a selected learning-history date range                               | gated:decision | —                | today                         |
| [S017](product.md#s017)  | home                | Show a calm seven-day total                                                 | complete       | —                | today                         |
| [S018](product.md#s018)  | home                | Browse completed sources                                                    | complete       | —                | today                         |
| [S019](product.md#s019)  | home                | Recover a continuation whose source has changed                             | complete       | —                | today                         |
| [S020](product.md#s020)  | home                | Choose a reading-time budget instead of an idea count                       | gated:decision | —                | today                         |
| [S021](product.md#s021)  | reader              | Choose a reader-only surface theme                                          | gated:decision | —                | reader                        |
| [S022](product.md#s022)  | reader              | Jump to the next unlearned card from contents                               | complete       | —                | reader                        |
| [S023](product.md#s023)  | reader              | Find text within the current story                                          | complete       | —                | reader                        |
| [S024](product.md#s024)  | reader              | Open the exact card citation                                                | complete       | —                | reader                        |
| [S025](product.md#s025)  | reader              | Use an optional reading ruler                                               | gated:decision | —                | reader                        |
| [S026](product.md#s026)  | reader              | Keep the screen awake during explicit reading                               | gated:decision | —                | reader                        |
| [S027](product.md#s027)  | reader              | Explain related source recommendations                                      | complete       | —                | reader                        |
| [S028](product.md#s028)  | reader              | Copy a selected public card locally                                         | complete       | S066             | reader                        |
| [S029](product.md#s029)  | reader              | Show scroll position within a long card                                     | complete       | —                | reader                        |
| [S030](product.md#s030)  | reader              | Return to the originating context                                           | complete       | —                | reader                        |
| [S031](product.md#s031)  | search              | Support an exact quoted phrase query                                        | complete       | —                | search                        |
| [S032](product.md#s032)  | search              | Exclude a term from results                                                 | complete       | S031             | search                        |
| [S033](product.md#s033)  | search              | Search a named field                                                        | complete       | S031             | search                        |
| [S034](product.md#s034)  | search              | Highlight the matching passage accessibly                                   | complete       | —                | search                        |
| [S035](product.md#s035)  | search              | Group idea results by source                                                | complete       | —                | search                        |
| [S036](product.md#s036)  | search              | Sort sources by verified publication year                                   | gated:decision | —                | search                        |
| [S037](product.md#s037)  | search              | Filter by measured card length                                              | complete       | —                | search                        |
| [S038](product.md#s038)  | search              | Save a local search preset                                                  | gated:decision | —                | search                        |
| [S039](product.md#s039)  | search              | Page large idea-result lists                                                | complete       | —                | search                        |
| [S040](product.md#s040)  | search              | Suggest a nearby catalog spelling for no results                            | complete       | —                | search                        |
| [S041](product.md#s041)  | collections         | Add a private collection description                                        | gated:decision | —                | collections                   |
| [S042](product.md#s042)  | collections         | Pin preferred collections                                                   | gated:decision | —                | collections                   |
| [S043](product.md#s043)  | collections         | Temporarily sort a collection by title                                      | complete       | —                | collections                   |
| [S044](product.md#s044)  | collections         | Filter a collection by source                                               | complete       | —                | collections                   |
| [S045](product.md#s045)  | collections         | Show explicit learning progress per collection                              | complete       | —                | collections                   |
| [S046](product.md#s046)  | collections         | Read the next unlearned saved idea                                          | complete       | S045             | collections                   |
| [S047](product.md#s047)  | collections         | Filter saved cards by learned state                                         | complete       | S045             | collections                   |
| [S048](product.md#s048)  | collections         | Undo the last successful saved-card removal                                 | gated:decision | —                | collections                   |
| [S049](product.md#s049)  | collections         | Inspect other collection memberships                                        | complete       | —                | collections                   |
| [S050](product.md#s050)  | collections         | Create a collection from the current selection                              | complete       | —                | collections                   |
| [S051](product.md#s051)  | private             | Delete personal writing with an explicit consequence preview                | complete       | —                | private                       |
| [S052](product.md#s052)  | private             | Search the private-writing list                                             | complete       | —                | private                       |
| [S053](product.md#s053)  | private             | Sort private writing by title or last edit                                  | complete       | S052             | private                       |
| [S054](product.md#s054)  | private             | Filter private writing by topic                                             | complete       | S052             | private                       |
| [S055](product.md#s055)  | private             | Duplicate a personal idea as new writing                                    | complete       | —                | private                       |
| [S056](product.md#s056)  | private             | Export a selected personal deck                                             | gated:decision | —                | private                       |
| [S057](product.md#s057)  | private             | Attach a source URL to personal writing                                     | gated:decision | —                | private                       |
| [S058](product.md#s058)  | private             | Preview plain-text import as one personal idea                              | gated:decision | —                | private                       |
| [S059](product.md#s059)  | private             | Show live authoring word and size counts                                    | complete       | —                | private                       |
| [S060](product.md#s060)  | private             | Read a local authored collection as an ordered deck                         | gated:decision | —                | private                       |
| [S061](product.md#s061)  | sharing             | Share a stable public source-reading link                                   | gated:decision | S234             | sharing                       |
| [S062](product.md#s062)  | sharing             | Open a validated incoming public card link                                  | dependency     | S061             | sharing                       |
| [S063](product.md#s063)  | sharing             | Explain unavailable incoming source revisions                               | dependency     | S062             | sharing                       |
| [S064](product.md#s064)  | sharing             | Share a whole public source summary                                         | complete       | —                | sharing                       |
| [S065](product.md#s065)  | sharing             | Choose title-only versus full-card sharing                                  | complete       | —                | sharing                       |
| [S066](product.md#s066)  | sharing             | Copy the exact share preview with one action                                | complete       | —                | sharing                       |
| [S067](product.md#s067)  | sharing             | Export an original public card image                                        | gated:decision | —                | sharing                       |
| [S068](product.md#s068)  | sharing             | Redact personal source URLs from a private share                            | dependency     | S057             | sharing                       |
| [S069](product.md#s069)  | sharing             | Review rights before exporting a personal deck                              | gated:decision | S056             | sharing                       |
| [S070](product.md#s070)  | sharing             | Remove tracking parameters from displayed public share URLs                 | gated:decision | —                | sharing                       |
| [S071](product.md#s071)  | recall              | Preserve oversized recall drafts                                            | complete       | —                | recall                        |
| [S072](product.md#s072)  | recall              | Limit one recall session deliberately                                       | gated:decision | —                | recall                        |
| [S073](product.md#s073)  | recall              | Filter due recall by collection                                             | complete       | —                | recall                        |
| [S074](product.md#s074)  | recall              | Preview the next recall date before grading                                 | complete       | —                | recall                        |
| [S075](product.md#s075)  | recall              | Skip a due item for this session                                            | complete       | —                | recall                        |
| [S076](product.md#s076)  | recall              | Copy a stale recall draft before reload                                     | complete       | S066             | recall                        |
| [S077](product.md#s077)  | recall              | Review an explicit session recap                                            | complete       | S075             | recall                        |
| [S078](product.md#s078)  | recall              | Edit a saved reflection without changing its schedule                       | gated:decision | —                | recall                        |
| [S079](product.md#s079)  | recall              | Pause an idea from future recall                                            | gated:decision | —                | recall                        |
| [S080](product.md#s080)  | recall              | Resume a suspended recall item                                              | dependency     | S079             | recall                        |
| [S081](content.md#s081)  | provenance-pipeline | Typed provenance record and validator                                       | complete       | —                | pipe-validation               |
| [S082](content.md#s082)  | provenance-pipeline | Pack validation for duplicate, dangling and misordered records              | complete       | S081             | pipe-validation               |
| [S083](content.md#s083)  | provenance-pipeline | Provenance gate wired into the check script                                 | complete       | S081, S082       | pipe-validation               |
| [S084](content.md#s084)  | provenance-pipeline | Source link checker with a dated report                                     | complete       | —                | pipe-tools                    |
| [S085](content.md#s085)  | provenance-pipeline | Content report against the preview and launch bars                          | complete       | S082             | pipe-validation               |
| [S086](content.md#s086)  | provenance-pipeline | Subject-expert review protocol and sign-off fields                          | gated:decision | S081             | pipe-review                   |
| [S087](content.md#s087)  | corrections         | Correction register and review-invalidation rule                            | complete       | S081             | corrections-rules             |
| [S088](content.md#s088)  | corrections         | Retired-card tombstones in the library                                      | gated:decision | S087             | corrections-store             |
| [S089](content.md#s089)  | corrections         | Revision IDs for bundled cards                                              | gated:decision | S088, S146       | corrections-store             |
| [S090](content.md#s090)  | corrections         | Stale-revision reflection journey                                           | dependency     | S089             | corrections-ui                |
| [S091](content.md#s091)  | editorial-release-c | Research: philosophy and creativity source candidates                       | ready          | S084             | rel-c-sources                 |
| [S092](content.md#s092)  | editorial-release-c | Decision: approve the Release C source mix                                  | gated:decision | S091             | rel-c-sources                 |
| [S093](content.md#s093)  | editorial-release-c | Release C sample story with a fact map                                      | dependency     | S092             | rel-c-content                 |
| [S094](content.md#s094)  | editorial-release-c | Release C philosophy stories                                                | gated:decision | S093, S082       | rel-c-content                 |
| [S095](content.md#s095)  | editorial-release-c | Release C creativity stories                                                | dependency     | S094, S082       | rel-c-content                 |
| [S096](content.md#s096)  | editorial-release-c | Release C factual second pass                                               | dependency     | S094, S095       | rel-c-review                  |
| [S097](content.md#s097)  | editorial-release-c | Release C subject-expert review                                             | gated:decision | S096, S086       | rel-c-review                  |
| [S098](content.md#s098)  | editorial-release-c | Release C integration into the catalog                                      | dependency     | S096, S082       | rel-c-integration             |
| [S099](content.md#s099)  | editorial-release-c | Release C reader journey                                                    | dependency     | S098             | rel-c-integration             |
| [S100](content.md#s100)  | editorial-release-d | Research: technology, learning and attention source candidates              | ready          | S084             | rel-d-sources                 |
| [S101](content.md#s101)  | editorial-release-d | Decision: approve the Release D source mix                                  | gated:decision | S100             | rel-d-sources                 |
| [S102](content.md#s102)  | editorial-release-d | Release D sample story with a fact map                                      | dependency     | S101             | rel-d-content                 |
| [S103](content.md#s103)  | editorial-release-d | Remaining approved Release D stories                                        | gated:decision | S102, S082       | rel-d-content                 |
| [S104](content.md#s104)  | editorial-release-d | Release D factual second pass                                               | dependency     | S103             | rel-d-review                  |
| [S105](content.md#s105)  | editorial-release-d | Release D integration and provenance record                                 | dependency     | S104, S098       | rel-d-integration             |
| [S106](content.md#s106)  | launch-bar          | Decision: interim editorial target and cadence                              | gated:decision | S085             | launch-bar                    |
| [S107](content.md#s107)  | launch-bar          | Research: book-based story candidates                                       | dependency     | S106             | launch-bar                    |
| [S108](content.md#s108)  | launch-bar          | Decision: jurisdiction for public-domain claims                             | gated:decision | S107             | launch-bar                    |
| [S109](content.md#s109)  | visuals             | Distinct art for the practical-essay topics                                 | complete       | —                | visuals-art                   |
| [S110](content.md#s110)  | visuals             | Text equivalents and contrast for story art                                 | complete       | S109             | visuals-art                   |
| [S111](content.md#s111)  | visuals             | Prepare a subject illustration design brief                                 | complete       | S109             | visuals-review                |
| [S112](content.md#s112)  | visuals             | Research: quantitative facts for subject diagrams                           | complete       | S084             | visuals-subject               |
| [S113](content.md#s113)  | visuals             | Original Snow case-distribution schematic                                   | complete       | S112, S111       | visuals-snow                  |
| [S114](content.md#s114)  | visuals             | Original Webb wavelength-band diagram                                       | complete       | S112, S111       | visuals-webb                  |
| [S115](content.md#s115)  | visuals             | Art coverage invariant for every story                                      | complete       | S109             | visuals-coverage              |
| [S116](content.md#s116)  | original-video      | Draft the fourth original explainer brief                                   | complete       | —                | video-explainer               |
| [S117](content.md#s117)  | original-video      | Research: sources for the fourth explainer                                  | complete       | S116, S084       | video-explainer               |
| [S118](content.md#s118)  | original-video      | Storyboard and original captions for the fourth explainer                   | complete       | S117             | video-explainer               |
| [S119](content.md#s119)  | original-video      | Caption rules: timing, overlap and transcript parity                        | complete       | S118, S126       | video-tests                   |
| [S120](content.md#s120)  | original-video      | Generator scene for the fourth explainer                                    | complete       | S118, S119       | video-generator               |
| [S121](content.md#s121)  | original-video      | Render the fourth explainer and record its provenance                       | complete       | S120             | video-generator               |
| [S122](content.md#s122)  | original-video      | Lesson media byte budget                                                    | gated:decision | S121             | video-tests                   |
| [S123](content.md#s123)  | original-video      | Native playback of the original clips on iPhone                             | gated:device   | S121, S151       | device-acceptance             |
| [S124](content.md#s124)  | original-video      | Decision: narration for lesson videos                                       | gated:decision | —                | video-explainer               |
| [S125](content.md#s125)  | original-video      | Caption legibility journey at 320 px and 200 percent text                   | complete       | S121             | video-journeys                |
| [S126](content.md#s126)  | original-video      | Cross-record invariants for lesson and source videos                        | complete       | —                | video-tests                   |
| [S127](content.md#s127)  | curated-video       | Research: publisher-video candidates and embed terms                        | complete       | S084             | src-candidates                |
| [S128](content.md#s128)  | curated-video       | Rights gate: verified embed terms before listing                            | gated:rights   | S127             | src-candidates                |
| [S129](content.md#s129)  | curated-video       | Source-video health check script                                            | complete       | S084, S126       | src-tools                     |
| [S130](content.md#s130)  | curated-video       | Verify consent resets across source-video navigation                        | complete       | —                | video-journeys                |
| [S131](content.md#s131)  | curated-video       | Failure journey for publisher embeds                                        | complete       | S130             | video-journeys                |
| [S132](content.md#s132)  | curated-video       | Original viewing guides for approved publisher videos                       | dependency     | S128             | src-entries                   |
| [S133](content.md#s133)  | curated-video       | List approved publisher videos in the catalog                               | dependency     | S132, S129, S126 | src-entries                   |
| [S134](content.md#s134)  | curated-video       | Device playback of listed publisher embeds                                  | gated:device   | S133, S151       | device-acceptance             |
| [S135](content.md#s135)  | labs                | Generalize the learning-activity registry                                   | complete       | —                | labs-registry                 |
| [S136](content.md#s136)  | labs                | Invariants for every registered lab                                         | complete       | S135             | labs-registry                 |
| [S137](content.md#s137)  | labs                | Seasons model: tilt, latitude and day                                       | complete       | S136             | labs-seasons                  |
| [S138](content.md#s138)  | labs                | Seasons lab screen and authored check                                       | complete       | S137, S136       | labs-seasons                  |
| [S139](content.md#s139)  | labs                | Decision: which lab comes next and how it is reviewed                       | gated:decision | S138             | labs-decision                 |
| [S140](content.md#s140)  | labs                | Tide model: Sun and Moon alignment                                          | gated:decision | S139             | labs-tides                    |
| [S141](content.md#s141)  | labs                | Tide lab screen and journey                                                 | dependency     | S140, S136       | labs-tides                    |
| [S142](content.md#s142)  | labs                | Groundwater pumping-cone model                                              | gated:decision | S139, S135       | labs-groundwater              |
| [S143](content.md#s143)  | labs                | Large-text option in the contrast lab                                       | complete       | —                | labs-contrast                 |
| [S144](content.md#s144)  | comprehension       | Answer-leak audit rule for checks                                           | complete       | —                | comprehension-rules           |
| [S145](content.md#s145)  | comprehension       | Report check cue distributions per deck                                     | complete       | S144             | comprehension-rules           |
| [S146](content.md#s146)  | corrections         | Specify a bounded immutable revision archive                                | claimed        | S087             | revision-contract             |
| [S147](content.md#s147)  | comprehension       | Distractor plausibility review by subject reviewers                         | gated:decision | S146, S086       | comprehension-review          |
| [S148](content.md#s148)  | comprehension       | Voluntary reader comprehension protocol                                     | gated:decision | S147             | comprehension-review          |
| [S149](content.md#s149)  | comprehension       | Explain a wrong choice with authored rationale                              | complete       | —                | comprehension-journey         |
| [S150](content.md#s150)  | corrections         | Preview a local content correction report                                   | dependency     | S089             | reader-feedback               |
| [S151](content.md#s151)  | device-acceptance   | Prepare lesson-specific device acceptance fixture                           | complete       | —                | device-acceptance             |
| [S152](content.md#s152)  | device-acceptance   | Airplane-mode lesson playback on iPhone                                     | gated:device   | S151             | device-acceptance             |
| [S153](content.md#s153)  | device-acceptance   | Background and interruption behavior for lesson media                       | gated:device   | S151             | device-acceptance             |
| [S154](content.md#s154)  | device-acceptance   | VoiceOver on lesson media controls                                          | gated:device   | S151             | device-acceptance             |
| [S155](content.md#s155)  | device-acceptance   | Largest Dynamic Type on lab and lesson text                                 | gated:device   | S151, S138       | device-acceptance             |
| [S156](content.md#s156)  | rights-assets       | Asset inventory and reference audit                                         | complete       | —                | rights-assets                 |
| [S157](content.md#s157)  | rights-assets       | Remove unreferenced starter images                                          | complete       | S156             | rights-assets                 |
| [S158](content.md#s158)  | rights-assets       | Rights gate for any third-party image or font                               | gated:rights   | S156             | rights-assets                 |
| [S159](content.md#s159)  | rights-assets       | Generator tool licenses for reproducibility                                 | complete       | —                | rights-assets                 |
| [S160](content.md#s160)  | rights-assets       | Decision: hosting for downloadable content packs                            | gated:hosting  | S085             | hosting-decision              |
| [S161](platform.md#s161) | listening           | Research Expo Speech and Web Speech pause and resume capabilities           | complete       | —                | platform-listening-core       |
| [S162](platform.md#s162) | listening           | Define pause and resume interfaces in platform narration adapters           | complete       | S161             | platform-listening-core       |
| [S163](platform.md#s163) | listening           | Implement narration state machine with paused and playing statuses          | complete       | S162             | platform-listening-core       |
| [S164](platform.md#s164) | listening           | Update ListenButton with explicit Play, Pause, and Resume controls          | complete       | S163             | platform-listening-core       |
| [S165](platform.md#s165) | listening           | Implement speech boundary tracking for word and sentence offsets            | complete       | S162             | platform-listening-core       |
| [S166](platform.md#s166) | listening           | Implement missing voice auto-fallback to device default                     | gated:decision | S162             | platform-listening-core       |
| [S167](platform.md#s167) | listening           | Design audio queue domain model for multi-card continuous narration         | complete       | —                | platform-listening-queue      |
| [S168](platform.md#s168) | listening           | Manage continuous playback across cards                                     | complete       | S167, S163       | platform-listening-queue      |
| [S169](platform.md#s169) | listening           | Build persistent MiniPlayer component for continuous listening              | complete       | S168             | platform-listening-queue      |
| [S170](platform.md#s170) | listening           | Integrate continuous story listening into StoryReader                       | complete       | S169             | platform-listening-queue      |
| [S171](platform.md#s171) | listening           | Handle route blur and screen dismissal during queued playback               | complete       | S169             | platform-listening-queue      |
| [S172](platform.md#s172) | listening           | Build text segmenter dividing card body into highlightable sentence chunks  | complete       | —                | platform-listening-follow     |
| [S173](platform.md#s173) | listening           | Create FollowAlongText component with active word and sentence highlighting | complete       | S172, S165       | platform-listening-follow     |
| [S174](platform.md#s174) | listening           | Add auto-scroll tracking for long card prose during narration               | complete       | S173             | platform-listening-follow     |
| [S175](platform.md#s175) | listening           | Add toggle setting for follow-along reading highlight                       | complete       | S173             | platform-listening-follow     |
| [S176](platform.md#s176) | listening           | Research iOS audio session category and hardware silent switch behavior     | complete       | —                | platform-listening-native     |
| [S177](platform.md#s177) | listening           | Configure iOS background audio mode and audio session in app.json           | gated:decision | S176             | platform-listening-native     |
| [S178](platform.md#s178) | listening           | Design lock-screen and Control Center media command integration             | complete       | S168, S176       | platform-listening-native     |
| [S179](platform.md#s179) | listening           | Model foreground audio interruption transitions                             | ready          | S162             | platform-listening-native     |
| [S180](platform.md#s180) | listening           | Physical iPhone test of audio playback under silent switch and lock screen  | gated:device   | S177, S179       | platform-listening-native     |
| [S181](platform.md#s181) | offline-packs       | Define ContentPack schema and manifest validation rules                     | complete       | —                | platform-pack-manifest        |
| [S182](platform.md#s182) | offline-packs       | Implement checksum and payload integrity verification for content packs     | ready          | S181             | platform-pack-manifest        |
| [S183](platform.md#s183) | offline-packs       | Define pack item reference structure and tombstone specification            | gated:decision | S181, S089       | platform-pack-manifest        |
| [S184](platform.md#s184) | offline-packs       | Build static starter pack generator bundling default catalog                | dependency     | S181, S182       | platform-pack-manifest        |
| [S185](platform.md#s185) | offline-packs       | Create ContentPackRegistry tracking installed pack manifests                | ready          | S181             | platform-pack-manifest        |
| [S186](platform.md#s186) | offline-packs       | Design filesystem storage layout for downloaded packs across platforms      | complete       | —                | platform-pack-storage         |
| [S187](platform.md#s187) | offline-packs       | Implement atomic pack downloader with progress reporting                    | dependency     | S186, S182       | platform-pack-storage         |
| [S188](platform.md#s188) | offline-packs       | Implement cancellation and rollback for interrupted pack downloads          | dependency     | S187             | platform-pack-storage         |
| [S189](platform.md#s189) | offline-packs       | Report pack storage estimates and handle unknown quota                      | ready          | S186             | platform-pack-storage         |
| [S190](platform.md#s190) | offline-packs       | Test physical airplane-mode pack verification and execution                 | gated:device   | S187             | platform-pack-storage         |
| [S191](platform.md#s191) | offline-packs       | Implement safe pack removal rules protecting user collections and notes     | dependency     | S185, S183, S196 | platform-pack-lifecycle       |
| [S192](platform.md#s192) | offline-packs       | Implement 'Content not installed' placeholder reader for uninstalled cards  | dependency     | S191             | platform-pack-lifecycle       |
| [S193](platform.md#s193) | offline-packs       | Pause spaced reviews for cards belonging to uninstalled packs               | dependency     | S191             | platform-pack-lifecycle       |
| [S194](platform.md#s194) | offline-packs       | Add Pack Management interface in Settings                                   | dependency     | S191, S192       | platform-pack-lifecycle       |
| [S195](platform.md#s195) | offline-packs       | Handle missing pack reconnection upon backup restore on a new device        | dependency     | S192, S193       | platform-pack-lifecycle       |
| [S196](platform.md#s196) | offline-packs       | Implement DynamicCatalog aggregator combining starter and installed packs   | dependency     | S185, S183       | platform-pack-catalog         |
| [S197](platform.md#s197) | offline-packs       | Integrate DynamicCatalog with catalog search index                          | dependency     | S196             | platform-pack-catalog         |
| [S198](platform.md#s198) | offline-packs       | Implement pack update detection and non-destructive version upgrade         | dependency     | S183, S196       | platform-pack-catalog         |
| [S199](platform.md#s199) | offline-packs       | Implement pack licensing boundary and attribution display                   | dependency     | S181, S194       | platform-pack-catalog         |
| [S200](platform.md#s200) | offline-packs       | Verify content pack distribution rights before publishing                   | gated:rights   | S184             | platform-pack-catalog         |
| [S201](platform.md#s201) | native              | Audit the rendered accessible tree of feed and readers                      | complete       | —                | platform-native-accessibility |
| [S202](platform.md#s202) | native              | Fill announcement gaps found in the accessible-tree audit                   | complete       | S201             | platform-native-accessibility |
| [S203](platform.md#s203) | native              | Verify high contrast ratios across all theme color tokens                   | complete       | —                | platform-native-contrast      |
| [S204](platform.md#s204) | native              | Close evidenced reduced-motion gaps in learning transitions                 | ready          | S201             | platform-native-accessibility |
| [S205](platform.md#s205) | native              | Physical device VoiceOver and TalkBack walkthrough validation               | gated:device   | S202, S204       | platform-native-accessibility |
| [S206](platform.md#s206) | native              | Audit Dynamic Type scaling up to 200% without text clipping                 | gated:device   | —                | platform-native-display       |
| [S207](platform.md#s207) | native              | Verify physical safe-area layouts in portrait and landscape                 | gated:device   | —                | platform-native-display       |
| [S208](platform.md#s208) | native              | Verify 320px viewport layout responsiveness                                 | dependency     | S206             | platform-native-display       |
| [S209](platform.md#s209) | native              | Audit landscape orientation reading and video layout                        | gated:device   | S207             | platform-native-display       |
| [S210](platform.md#s210) | native              | Verify native edge-back and feed gestures coexist                           | gated:device   | —                | platform-native-display       |
| [S211](platform.md#s211) | native              | Build 100-card navigation benchmark harness                                 | complete       | —                | platform-native-perf          |
| [S212](platform.md#s212) | native              | Implement memory leak detection and windowed card cleanup                   | ready          | S211             | platform-native-perf          |
| [S213](platform.md#s213) | native              | Implement image and asset cache size bounding                               | dependency     | S212             | platform-native-perf          |
| [S214](platform.md#s214) | native              | Measure warm and cold launch benchmarks against product targets             | gated:device   | S211             | platform-native-perf          |
| [S215](platform.md#s215) | native              | Profile memory and backgrounding recovery on physical iPhone                | gated:device   | S212, S214       | platform-native-perf          |
| [S216](platform.md#s216) | native              | Verify EAS configuration and build profiles in eas.json                     | complete       | —                | platform-native-distribution  |
| [S217](platform.md#s217) | native              | Review the iOS encryption declaration against the actual build              | gated:decision | S216             | platform-native-distribution  |
| [S218](platform.md#s218) | native              | Check Apple bundle identifier registration and ownership                    | gated:signing  | S217             | platform-native-distribution  |
| [S219](platform.md#s219) | native              | Configure EAS remote signing credentials and ad hoc provisioning profile    | gated:signing  | S218             | platform-native-distribution  |
| [S220](platform.md#s220) | native              | Produce and install signed iOS internal preview build on physical iPhone    | gated:signing  | S219             | platform-native-distribution  |
| [S221](platform.md#s221) | localization        | Design lightweight i18n architecture and string catalog schema              | complete       | —                | platform-i18n-foundation      |
| [S222](platform.md#s222) | localization        | Extract main-navigation strings into the translation catalog                | complete       | S221             | platform-i18n-foundation      |
| [S223](platform.md#s223) | localization        | Implement device locale detection with manual language override             | ready          | S221             | platform-i18n-foundation      |
| [S224](platform.md#s224) | localization        | Implement fallback mechanism for missing locale translations                | dependency     | S222, S223       | platform-i18n-foundation      |
| [S225](platform.md#s225) | localization        | Prepare a reviewed Spanish navigation sample                                | gated:decision | S224             | platform-i18n-foundation      |
| [S226](platform.md#s226) | localization        | Implement locale-aware pluralization rules                                  | complete       | S221             | platform-i18n-formatting      |
| [S227](platform.md#s227) | localization        | Audit Right-to-Left layout safety for Arabic and Hebrew support             | ready          | S221             | platform-i18n-formatting      |
| [S228](platform.md#s228) | localization        | Localize date and relative time formatting in learning history              | dependency     | S223             | platform-i18n-formatting      |
| [S229](platform.md#s229) | localization        | Support content pack language filtering and multi-language discovery        | dependency     | S223, S181, S196 | platform-i18n-formatting      |
| [S230](platform.md#s230) | localization        | Define translation review and provenance standards for translated content   | complete       | —                | platform-i18n-formatting      |
| [S231](platform.md#s231) | sync-prerequisites  | Compare opt-in sync encryption and recovery designs                         | complete       | —                | platform-sync-crypto          |
| [S232](platform.md#s232) | sync-prerequisites  | Compare device identity and pairing models                                  | ready          | S231             | platform-sync-crypto          |
| [S233](platform.md#s233) | sync-prerequisites  | Specify right-to-be-forgotten remote deletion and export protocol           | dependency     | S232             | platform-sync-crypto          |
| [S234](platform.md#s234) | sync-prerequisites  | Propose a privacy-preserving public-deck link format                        | complete       | —                | platform-sync-crypto          |
| [S235](platform.md#s235) | sync-prerequisites  | Specify multi-device conflict resolution model for collections and history  | ready          | S231             | platform-sync-protocol        |
| [S236](platform.md#s236) | sync-prerequisites  | Define OpenAPI specification for self-hostable sync server                  | dependency     | S235             | platform-sync-protocol        |
| [S237](platform.md#s237) | sync-prerequisites  | Design offline change queue and background sync manager                     | dependency     | S235             | platform-sync-protocol        |
| [S238](platform.md#s238) | sync-prerequisites  | Design content reporting and moderation workflow for community decks        | complete       | —                | platform-community-governance |
| [S239](platform.md#s239) | sync-prerequisites  | Design abuse prevention and rate-limiting framework for community sharing   | ready          | S238             | platform-community-governance |
| [S240](platform.md#s240) | sync-prerequisites  | Formulate hosting cost and infrastructure evaluation framework              | complete       | —                | platform-community-governance |
