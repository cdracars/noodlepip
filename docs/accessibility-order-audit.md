# Reading-surface accessibility audit - S201

Audit date: 2026-11-29. Baseline `59a9089` plus the current swarm changes. [accessibility-order.spec.ts](../tests/accessibility-order.spec.ts) samples the real feed, story, legacy idea and private-writing readers at 390 by 844, with external requests blocked. It inspects DOM order, browser role queries, accessibility attributes and keyboard focus. These checks do **not** prove VoiceOver/TalkBack spoken traversal or whole-app accessibility.

## Observed browser evidence

Root's initial `.expo/swarm5-audits.log` run passed four S201 journeys and failed two on incorrect test selectors: the current Save control says `Save idea +`, and the private reader uses `Attention / Your own words` and `Edit this idea`. Correcting those selectors preserves the intended order assertions.

Root's corrected `.expo/swarm5-a11y-final.log` run passes **six of six S201 journeys**. The first isolation assertion had been vacuous; the stricter revision initially selected the wrong ScrollView snap-wrapper parent. The final test locates the pager and asserts actual neighboring headings are inside hidden/inert ancestors and absent from normal role queries.

| Journey                   | Observed scope and current result                                                                                                                                                                    |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Feed isolation            | Pass: one active card; actual neighboring headings have hidden/inert ancestors and are absent from normal role queries. This is not a complete accessibility-tree dump.                              |
| Feed order and disclosure | Pass: topic, title, prose, citation, in-card Share and dock actions occur in the asserted DOM sequence. The disclosure exposes collapsed/expanded state through its round trip.                      |
| Story order               | Pass: position precedes card heading and prose; citation precedes save/share/learn actions and Next. A decorative hidden element exists; this does not independently classify every visual ornament. |
| Story focus               | Pass: Next focuses the new card heading; contents opens on its heading; Close restores opener focus; a contents jump focuses the selected card. Existing behavior is regression evidence.            |
| Legacy reader             | Pass: topic, title, prose, prompt, actions, then editorial citation/footer.                                                                                                                          |
| Private reader            | Pass after authoring a local fixture: topic, title, prose, prompt, save/duplicate/delete/read actions, then Edit.                                                                                    |

The feed disclosure initially lacked the expected web `aria-expanded` mapping even though its React Native `accessibilityState` declared expansion. Root added an explicit `aria-expanded` prop while preserving that native state. The integrated disclosure journey now passes. This establishes the DOM property and interaction result, not whether a physical screen reader announces it as intended.

## Source inspection and remaining questions

Feed page wrappers declare iOS `accessibilityElementsHidden` and Android `importantForAccessibility` alongside web hiding/inertness. Those source declarations are not device acceptance. The feed source announces a card title on iOS, while its polite counter contains position numbers. Whether web/Android readers adequately identify the arriving card remains a follow-up; no spoken output was captured.

Feed paging focus, announcements after flipping a card, and heading-level hierarchy deserve targeted review. Source structure suggests gaps, but this audit does not establish their severity or prescribe moving focus on every transition. Multiple `header` roles alone do not prove an unusable reading experience.

Citation placement differs: feed/story citations precede actions, while the legacy reader's editorial footer follows them. The DOM-order journeys observe this difference; they do not make it an automatic defect.

Physical VoiceOver/TalkBack, touch exploration, Dynamic Type, rotor navigation, interruptions and actual announcement timing remain separate device work under S205. No platform, signing or release gate is cleared by this report.
