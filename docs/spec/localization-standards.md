# Localization and translation provenance standards (S230)

- **Task:** S230, "Define translation review and provenance standards for translated content" (`docs/spec/swarm/platform-tasks.json`; `docs/spec/swarm/platform.md` section S230). Related: G04 (provenance and permission record for all imported content), C04 (source, license and attribution validation).
- **Baseline:** `ff33eff`. Unrelated uncommitted changes were left alone.
- **Researched:** 2026-11-29.
- **Status:** proposal. Nothing here is implemented. **This is not legal advice.** Each rights point below is stated only as far as the cited text goes. Jurisdiction-specific questions are listed under Limits.

## Scope

Covers translated card, essay, story and check text, and any imported or adapted third-party text in a foreign language. UI string translation is a separate track (`platform.md` S-tasks on the translation catalog and fallback).

## Repo constraints that apply

- **`LICENSE`:** MIT for "Noodlepip original code and content". That grant covers material the project authored. It does not license third-party text.
- **`AGENTS.md`:** "Use original or compatible licensed content. Record provenance in `docs/content.md`; a code license does not establish rights to bundled content."
- **`src/domain/content-pack-types.ts:6`:** `ContentPackLicense = "MIT" | "CC0-1.0"`. A translation of CC BY-SA text cannot be represented by this type today. Any locale pack that includes such text needs a type change, which this research does not make.
- **`src/domain/content-provenance.ts:2-13`:** the existing `ProvenanceRecord` has `author`, `editorialAuthor`, `sourceUrl`, `retrievedAt`, `license`, `attribution`, `changes` and `jurisdictionNote`. The proposal below extends it.
- **`docs/spec/swarm/platform.md` (locale tasks):** English fallback must be labeled as fallback (line ~1291). Translation-quality claims wait for the first supported language and a qualified reviewer (line ~1299).

## Legal basis (primary texts, retrieved 2026-11-29)

These are the points the standard relies on. They do not settle any particular translation.

1. **Berne Convention, Article 2(3):** "Translations, adaptations, arrangements of music and other alterations of a literary or artistic work shall be protected as original works without prejudice to the copyright in the original work." Source: WIPO Lex, <https://www.wipo.int/wipolex/en/text/283698>.
2. **Berne Convention, Article 8:** authors "shall enjoy the exclusive right of making and of authorizing the translation of their works". Same source.
3. **CC BY-SA 4.0, legal code:** "Adapted Material" means material "in which the Licensed Material is translated, altered, arranged, transformed, or otherwise modified". A translation of CC BY-SA text is therefore Adapted Material. Its ShareAlike condition requires the Adapter's License to be the same license, a later version, or a "BY-SA Compatible License". Source: <https://creativecommons.org/licenses/by-sa/4.0/legalcode>.
4. **CC BY-SA 4.0, attribution:** the Licensee must indicate "if You modified the Licensed Material" and keep an indication of prior modifications.
5. **Creative Commons FAQ:** "The CC license only applies to the rights you have in the work." A licensor must own the rights or be authorized to license them. Third-party material should be marked so reusers do not think the CC license covers it. Source: <https://creativecommons.org/faq/>.
6. **Unicode License V3** (relevant only if CLDR-derived locale data is bundled): permission is granted "provided that either (a) this copyright and permission notice appear with all copies ... or (b) this copyright and permission notice appear in associated Documentation". Source: <https://www.unicode.org/license.txt>.

### What follows from these texts

- A **code license does not grant rights to a translation of someone else's text.** MIT in `LICENSE` covers code and text the project wrote. It cannot relicense a third-party translation, and it cannot relicense CC BY-SA material. That follows from items 1, 2 and 5 above.
- A **translation is itself a protected work** (Berne Art. 2(3)). Translating a copyrighted text needs authority from the rights holder under Art. 8, unless some license or exception applies. Which exceptions apply depends on jurisdiction, which this research did not examine.
- A **CC BY-SA translation** must carry the BY-SA license forward and meet its attribution and change-indication conditions (items 3 and 4 above). Relicensing it under MIT is not supported by the license text.
- Whether **AI-generated text** carries copyright, and who owns it, is **not settled by any source read here**. The standard does not assume either answer.

## Translation provenance record (proposal)

Extends `ProvenanceRecord`. One record per translated item and locale. Stored as structured data, in the same way as other provenance records. Nothing is added to the schema by this document.

| Field                                      | Meaning                                                                                                                                             |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `itemId`                                   | Stable ID of the source item (for example, an Idea ID)                                                                                              |
| `sourceRevision`                           | SHA-256 of the exact source text this translation was made from                                                                                     |
| `sourceLocale`                             | BCP 47 tag, for example `en` (RFC 5646)                                                                                                             |
| `targetLocale`                             | BCP 47 tag, for example `es`                                                                                                                        |
| `sourceAuthor`, `sourceUrl`, `retrievedAt` | Existing provenance fields, for the source work                                                                                                     |
| `sourceLicense`                            | Exact license identifier or permission reference for the source text                                                                                |
| `translationMethod`                        | `human`, `machine-then-human-post-edit`, or `ai-drafted-human-reviewed`. `ai-only` is not permitted for published text                              |
| `translator`                               | Name or agreed pseudonym, role, date, and consent to credit                                                                                         |
| `aiDisclosure`                             | `used` (boolean); tool name and version; date; whether a human reviewed each item                                                                   |
| `reviewer`                                 | Name or pseudonym, qualifications, date, decision (`approved`, `changed`, `rejected`)                                                               |
| `changes`                                  | Any adaptation, with reasons. Cultural adaptation must be marked, never silent                                                                      |
| `rightsBasis`                              | The evidence for the right to publish, with a reference; `verificationStatus` is `unverified` or `verified-by-named-reviewer`                       |
| `attribution`                              | The exact text displayed to users                                                                                                                   |
| `licenseOfOutput`                          | The license applied to the translation. It must be compatible with `sourceLicense`; for CC BY-SA source text, that means a BY-SA-compatible license |
| `jurisdictionNote`                         | Free text. Not a legal conclusion                                                                                                                   |

Rules:

- A record with `rightsBasis` unverified is not bundled. Missing evidence stays visible as missing.
- A translation may not be bundled under a license that the source does not allow, and it may not be described as MIT or CC0 unless that is the actual output license.
- A third-party published translation with no license or permission found is excluded. Rewriting it is not accepted as clearance here. Any independent translation needs its own record with its own authorship, review and rights basis.

## Attribution requirements

### Human translators

- Credit the translator by name or agreed pseudonym, with role ("translation") and date, in the item's `attribution` and in a locale credits list.
- Record consent to the credit. A translator may decline a name and use a pseudonym, but the record must still show that a human made the translation.
- Credit a reviewer separately from the translator.

### AI translation disclosure

- Disclose AI involvement on each translated item, or on a single locale notice that names every item. The disclosure must state the tool name and version and whether a human reviewed each item.
- Do not present AI output as human-authored. Do not claim "human-reviewed" unless a named reviewer recorded a decision.
- The disclosure is a **product and editorial policy proposed here**. It is not presented as a legal requirement. Whether any law requires it is not established by sources read here.
- Standards to consider for workflow roles (not fetched; verify before adopting): **ISO 17100:2015**, translation services; **ISO 18587:2017**, post-editing of machine translation output.

## Quality checklist (preserving exact conceptual meaning)

A translated item passes only when every line below is checked and initialed by a reviewer who is not the translator. Record a fail with the reason, and do not publish.

1. **Source revision matches.** The translation's `sourceRevision` equals the current source hash.
2. **Facts are preserved.** Numbers, units, dates, names, places, and quoted sources match the source.
3. **Logic is preserved.** Negations, conditions ("if", "unless"), modal strength ("may", "must", "should") and quantifiers ("all", "some") match.
4. **No added or removed claims.** Each source sentence maps to a target sentence. Caveats stay caveats.
5. **Glossary terms are fixed.** Key terms follow the locale glossary. Each glossary decision is recorded.
6. **Ambiguity is recorded.** When the source admits two readings, the chosen reading and its reason are written down.
7. **Adaptations are marked.** Any idiom, example or cultural substitution is labeled in `changes`.
8. **Independent meaning check.** A second reviewer reads source and target side by side, or the target is back-translated and compared. Method is recorded.
9. **Locale formatting is used,** not hard-coded: plurals, dates, numbers, and direction. The formatting tasks in `platform.md` own this.
10. **Accessible labels are translated.** Alt text, captions and transcripts are included in scope for media.
11. **Sign-off** is recorded with name or pseudonym, date and decision.

A candidate error taxonomy for the checklist is the MQM framework (<https://themqm.org/>). It was **not fetched** in this research. Verify its current text before adopting its categories.

## Locale standards

- **Language tags:** BCP 47, as specified in RFC 5646 (<https://datatracker.ietf.org/doc/html/rfc5646>). Use tags such as `en` and `es`. Store the tag, not a display name.
- **Locale data:** if CLDR-derived data is bundled, keep the Unicode License V3 notice as item 6 above requires. Platform `Intl` and ICU are not researched here.
- **Fallback:** a missing translation shows the English text with a visible fallback label, as `platform.md` requires.
- **Publication gate:** no translation-quality claim is published until the first supported language and a qualified reviewer are recorded, as `platform.md` requires.

## Acceptance mapping (S230)

- **"Specify attribution requirements for human translators and AI translation disclosure":** met in the attribution section and the provenance record. The AI disclosure is marked as a proposed product policy.
- **"Define quality checklist verifying that translated cards retain exact conceptual meaning without distortion":** met in the checklist (items 1 to 11).
- **"Document that code license does not automatically grant rights to copyrighted foreign translations":** met in the legal basis section, from Berne Art. 2(3) and 8, CC BY-SA 4.0 and the CC FAQ.

## Limits

- **Not legal advice.** No jurisdiction was analyzed. Open questions include: exceptions to the translation right; moral rights; the copyright status of AI output; whether a particular country treats an AI-assisted translation as authored by a person; and how collecting societies apply to any given work.
- ISO 17100, ISO 18587 and MQM were cited by title and were **not fetched**.
- The CC BY-SA "BY-SA Compatible License" list (creativecommons.org/compatiblelicenses) was **not fetched**.
- No translated content exists in the repo yet to check against this standard. The checklist is untested.

## Sources

- Berne Convention (WIPO Lex, text 283698): <https://www.wipo.int/wipolex/en/text/283698>
- CC BY-SA 4.0 legal code: <https://creativecommons.org/licenses/by-sa/4.0/legalcode>
- Creative Commons FAQ: <https://creativecommons.org/faq/>
- Unicode License V3: <https://www.unicode.org/license.txt>
- RFC 5646 (BCP 47 language tags): <https://datatracker.ietf.org/doc/html/rfc5646>
- W3C PROV-O, for provenance vocabulary (Recommendation, 30 April 2013; fetched, not yet mapped into the record): <https://www.w3.org/TR/prov-o/>
- Repo: `LICENSE`, `AGENTS.md`, `docs/content.md`, `src/domain/content-pack-types.ts`, `src/domain/content-provenance.ts`, `docs/spec/swarm/platform.md`
- Retrieved: 2026-11-29
