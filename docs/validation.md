# Validation — 2026-11-29

## Storage estimates and first-release rights scope

The S189 reporting/rules module and platform quota readers are locally verified, and Cody explicitly selected United States only for first-release rights checks under S108/D4. The record is now **146/240**, including that owner decision, not 146 user-facing features. The proposed Release C mix is still awaiting a separate choice; no source or edition is cleared and no new card is drafted. `docs/content.md` records the existing verified-compatible/link-only inclusion rule, review territory limits and the absence of geographic enforcement. S107 research no longer artificially blocks the owner's earlier territory choice; candidate and publication gates remain.

Fresh coordinated verification passes **545 Node tests**, strict typecheck, zero-warning lint, content/backlog checks, fresh web/iOS/Android JavaScript exports and **347 Playwright cases**: 330 app journeys, seven browser API cases and ten pure Webb checks. Logs: `.expo/swarm16-check.log`, `.expo/swarm16-{web,ios,android}.log`, `.expo/swarm16-full-browser.log`. Five focused registry/quota Chromium API cases pass in `.expo/swarm16-quota-browser.log`. App version0.18, Library schema6, dependency set and catalog/media counts are unchanged from the preceding registry checkpoint. The exported web cache and frozen phone preview remain unchanged.

Quota reports retain exact bytes plus rounded MiB, declare their coexistence/copy assumption, require explicit margin and freshness inputs, and never call a fit a guarantee. Invalid/stale/future quota becomes unknown; unknown expansion is not zero. Native reads SDK58 availableDiskSpace; web uses origin quota minus usage. A fitting-estimate/ENOSPC integration fixture preserved a verified prior pack/registry and retried. These tests inject external SDK failures and do not establish real device quota behavior. The report has no visible installer screen or storage reservation.

Root's quota test sequence had an error: a trailing PowerShell Get-Content masked the failing native test exit status. After two completed rule cycles, more cases were added while stale raw bytes were still exposed in one result field. Root fixed that field, ran the complete rule suite directly to seven passes and then the full 545-test check. The intermediate log names are not GREEN evidence. Later reader cycles used direct native test status. The [quota contract](spec/pack-storage-estimates.md) preserves this accounting and platform limits.

The preceding registry/cancellation commit [c145aaa passed clean-install CI](https://github.com/cdracars/noodlepip/actions/runs/46355371701), including the full 346-case browser inventory and all exports. [Clean-install CI for 58de461 passed](https://github.com/cdracars/noodlepip/actions/runs/46357540800), covering this quota/scope code checkpoint. Later proposal/edition notes change documentation only. No native device, signed build, content-rights clearance or source/sample approval is implied.

## Pack registry and cancellation checkpoint

S185 and S188 add verified metadata storage and pack-scoped cancellation, bringing the record to **144/240**. These are engineering capabilities, not a visible pack installer or a completed offline-pack experience. The source baseline was `332892e`. Claude and Antigravity assignments failed on provider quotas before writing files; Cody explicitly selected Codex for the two implementation tasks. Root collected both, integrated adapters and fixed review findings.

Fresh coordinated checks pass **533 Node tests**, strict typecheck, zero-warning lint, content/backlog checks, web/iOS/Android JavaScript exports and **346 Playwright cases**: 330 app journeys, six browser API cases and ten pure Webb checks. Logs: `.expo/swarm15-first-check.log`, `.expo/swarm15-{web,ios,android}.log`, `.expo/swarm15-full-browser.log`. The web cache remains `d0110351b4722f5d214b`; the frozen phone preview is unchanged. Library schema6, version0.18 and catalog/media quantities stay unchanged.

Registry evidence includes 14 domain tests over a real temporary filesystem/SHA256, native SDK-stand-in integration, and four Chromium cases over real IndexedDB/Blob/WebCrypto/Web Locks. Root observed missing-adapter RED, oversized-pointer pre-read RED, over-cap-payload pre-hash RED and native factory writer race RED. It now bounds reads, shares a native runtime writer and rejects unsafe payload sizes. Missing web writer locks also produced observed RED before mutations were disabled. Two-tab registration/reload and corrupted-pointer preservation are passing characterization. Metadata unregister leaves bytes intact. Degraded state serves only verified metadata and blocks writes, with no silent repair.

The manager has 11 public tests. A fresh read-only Codex review reproduced an abort-listener leak when a mutable caller replaced its signal; root captured the signal, observed RED and fixed it. Managed factories use real adapters. Root verified that cancelling a native fixture transfer preserves an already registered pack and its prior file bytes, and that web Blob staging cleanup settles before reported removal. The native tests substitute only external Expo SDK surfaces and use real Node storage/hash; they are not native execution.

`expo-crypto`58.0.9 is added for native pointer SHA256. Expo's matching SDK installer selected it but its nested npm launcher failed to locate npm-cli.js; ordinary npm install completed that selection, with zero audit vulnerabilities. The [SDK58 Crypto reference](https://docs.expo.dev/versions/v58.0.0/sdk/crypto/) and installed package are recorded in the registry contract. No encryption protocol is selected. JavaScript exports do not prove signed native operation.

The [registry contract](spec/pack-registry-contract.md) and [cancellation contract](spec/pack-cancellation-contract.md) retain limits: no DynamicCatalog activation, installer/recovery UI, approved origin, timeout or orphan sweep. Web Locks coordinate cooperating tabs only; native cross-process writes and power-loss durability are unproven. No physical device acceptance or source-rights clearance is added. S188 criteria now distinguish successful cleanup from explicit failed/unknown cleanup rather than making an impossible unconditional orphan-free claim. [Clean-install CI for c145aaa passed](https://github.com/cdracars/noodlepip/actions/runs/46355371701).

## S187 integrated staging checkpoint

The isolated native adapter and session-only web adapter are integrated behind the shared opaque `createPackDownloader` factory, retaining typed platform factories. The staged-download boundary is complete at its rules seam: **142/240** outcomes recorded. It does not install, register or activate packs, and no approved live origin is configured.

Fresh coordinated validation passes **501 Node tests**, strict typecheck, zero-warning lint, content/backlog checks, all three web/iOS/Android JavaScript exports, and **342 Playwright cases** (330 app journeys, 2 routed browser API cases and 10 pure Webb checks). Receipts: `.expo/swarm14-native-{check,web,ios,android,browser}.log`. Native adapter evidence is eight Node cases with external Expo stand-ins and real filesystem/hash, not native execution. Root observed two cleanup REDs before fixes: a logically closed handle could conceal a failed OS close on retry, and unreadable directory existence could be mistaken for removal. Both now preserve uncertainty rather than report false cleanup success.

The prior web checkpoint's CI run failed one modal-motion tracer (341/342). The tracer read the intermediate modal render before an effect applied CSS animation styles; it now polls for the persistent styles. The full fresh run passes. No animation runtime change was made. The independent domain review remains unavailable because Antigravity exhausted quota; no review approval is implied.

Live-host CORS/cache, native memory/backpressure, native lifecycle/interruption and hardware runs remain unverified. No timeout, orphan sweep or automatic retry is supplied. The frozen v0.18 phone preview is unchanged; exported app cache remains `d0110351b4722f5d214b`.

## S187 web adapter checkpoint (partial)

The session-only Blob adapter passes **10 Node tests** using real Web streams/Blob/WebCrypto and **two Chromium API cases** using the actual adapter with routed HTTP. Root added overlapping failure/success isolation and exact-8-MiB acceptance as characterization. Selected files pass typecheck with project settings and zero-warning lint. Receipts: `.expo/swarm14-web-reviewed.log` and `.expo/swarm14-web-browser.log`. Native files remain in a separate active assignment and are not included in this checkpoint.

The browser fixture originally expected a missing CORS header to reject fetch. Playwright response fulfillment bypassed that policy, so the assertion exposed a harness limitation, not an adapter defect. The retained cases verify browser Blob/digest execution and a routed transport failure. Routing disables HTTP cache too; actual host CORS/cache acceptance remains open. The two cases are browser API checks, not additional app user journeys. The web child reported a batch stub-RED, three mutation checks, and skipped the required skill/learning reads; root does not claim per-case TDD from that handoff.

The proposed independent S187 domain review failed before analysis because Antigravity hit its individual quota. No findings or approval resulted, and no provider replacement was launched. Root's existing review/fixes and automated evidence remain the basis. [Domain commit30ef8e8 passed clean-install CI](https://github.com/cdracars/noodlepip/actions/runs/46343318770). S187 remains partial, total **141/240**, and the frozen phone preview is unchanged.

## S187 domain checkpoint (partial)

The staged-download domain boundary passes **40 tests**, using real Node Web streams, an owned temporary filesystem and S182 integrity. The child reports 31 observed RED/GREEN cycles; five cases were characterization and the original tracer was retained. Root observed three further failures: creation leaving partial bytes while claiming cleanup was unnecessary, a retained response-reader lock on creation failure, and empty URL userinfo being erased before origin validation. Creation now reports `unknown` cleanup, reader resources are released, and raw userinfo/whitespace are refused before URL normalization.

Coordinated checks pass **483 Node tests**, strict typecheck, zero-warning lint, content/backlog checks and fresh web/iOS/Android JavaScript exports. Logs: `.expo/swarm14-domain-reviewed.log`, `.expo/swarm14-domain-check.log`, `.expo/swarm14-domain-web.log`, `.expo/swarm14-domain-ios.log`, `.expo/swarm14-domain-android.log`. S187 remains partial and total stays **141/240**: no platform adapter, approved live origin, installer or catalog activation exists yet. The existing phone preview remains frozen and unchanged.

Progress100 means bytes written; success additionally requires a closed stage passing integrity. Cancellation before the last verification check prevents success; a later abort may lose that completion race, so a future caller must check its own live intent before activation and discard an unwanted result. Storage waits and cleanup can hang; there is no timeout. Typed app-built ports are trusted, not a JavaScript sandbox. Raw adapter cleanup errors must not be displayed or exported. Native memory/HTTP-cache behavior is source evidence only, not a measured quota.

## S184 reviewed generator checkpoint

S184 is now complete, bringing the record to **141 of 240**. The independent AI review found a real blank-`--out` defect; root reproduced it in a disposable working directory, then required nonblank output. Root also adopted consistent shared-directory spelling and tightened pack-only citation syntax after the reviewer identified inherited sharing-helper edges. Each follow-up has observed RED/GREEN; the final focused batch passes **78 tests**. [Review dispositions](spec/starter-pack-review.md) distinguish actual defects from future-installer policies.

Final coordinated verification passes **443 Node tests**, strict typecheck, zero-warning lint, content/backlog checks and fresh web/iOS/Android JavaScript exports. Logs: `.expo/swarm13-reviewed-pack.log`, `.expo/swarm13-reviewed-check.log`, `.expo/swarm13-reviewed-web.log`, `.expo/swarm13-reviewed-ios.log`, `.expo/swarm13-reviewed-android.log`. [Clean-install CI at reviewed baseline fcf0f61](https://github.com/cdracars/noodlepip/actions/runs/46338131424) also passed the full browser suite. No browser behavior changed. [Final S184 commit 1f0ed36 passed clean-install CI](https://github.com/cdracars/noodlepip/actions/runs/46339446667), including 443 Node tests, all 340 Playwright cases and all platform exports.

The generated payload remains exactly **208,832 bytes**, SHA-256 `360b650815d7e999420b9a0697fa72f46e016854baeda02e28d3d7b85d52879b`. The unchanged web cache/index mean the phone can retain its exact verified v0.18 receipt. Pack formatVersion1 does not migrate the personal library. No dependency, catalog/media quantity or app version changed. Generation/validation is complete; installation, atomic publication, source rights and trusted provenance are not established. S185 criteria now follow its existing pointer-backed outcome rather than the stale detached-key requirement; it waits for S184 validation and the S187 staged-byte contract. Corruption fallback must preserve bytes and block writes, matching AGENTS.md.

## Starter payload contract work in progress

S184 now has a shared unknown-input format-version-1 payload parser and manifest/app compatibility check, plus a generator that validates decoded output before creating or overwriting artifact files. The delegated implementation reports sequential RED/GREEN slices; root reproduced an additional accepted file/directory path-prefix collision, then rejected both declaration orders and case variants. The **75 focused pack tests** and full **440 Node tests**, strict typecheck, lint and content/backlog checks pass. Fresh web/iOS/Android JavaScript exports pass; receipts are `.expo/swarm13-pack-green.log`, `.expo/swarm13-check.log`, `.expo/swarm13-web.log`, `.expo/swarm13-ios.log` and `.expo/swarm13-android.log`.

Two default builds are byte-identical: 116 cards, 22 stories, 80 checks, formatVersion1, **208,832 payload bytes**, SHA-256 `360b650815d7e999420b9a0697fa72f46e016854baeda02e28d3d7b85d52879b`. Artifacts remain ignored development output. Identity/version 1.0.0 has not been published as a pack. Validation does not verify media bytes, provenance or publisher rights; a future installer must verify and parse the same immutable bytes. Generator output writes are not an atomic installation protocol.

An independent parser-boundary review is pending. S184 remains claimed/partial; total stays **140/240**. The web cache identity is unchanged (`d0110351b4722f5d214b`), and the phone remains on its exact CI-verified v0.18 source receipt. No new browser journey is added in this rules/CLI slice; the pushed commit's clean-install CI will exercise the whole suite. JavaScript exports do not establish native device behavior.

## Post-0.18 design checkpoint

S239 adds a reviewed community abuse-control proposal, bringing the record to **140 of 240** outcomes. This is documentation, not a fourth runtime feature or an approved service. Root removed the redundant per-card cap, separated authored-text and transport budgets, required bounded metadata/framing, and corrected proof-of-work, token privacy and content-hash claims. Public submission analysis is explicitly separate from private encrypted sync. Rates, staffing, retention and all capacity/effectiveness assumptions remain untested proposals.

The phone preview serves the frozen v0.18 build at `e90113d656b103b6fc5f3f7286c3f2387498667f`, after [clean-install CI success](https://github.com/cdracars/noodlepip/actions/runs/46334962487). Root observed HTTP 200 and index SHA-256 `e1814d7a850c4f2b55f805514df997729e646329a3ffadfa615e9f70f7f95f51` on port 8082. Later documentation work does not mutate that directory. S236 is partial after root review, with every draft operation marked blocked from implementation.

### Partial API contract review

The S236 handoff supplied four paths and YAML with resolved references, but not an implementable protocol. Root corrected duplicated `/v1` prefixes; OpenAPI security alternatives that permitted bearer-only mutations; optional exact preconditions; unqualified idempotency and identity-collision behavior; a skip operation prohibited by S237; unsafe integer/cursor shapes; 3.0-style nullable syntax; and paginated 304 behavior that could omit backlog. The deletion action now uses a defined POST body. Standard quota claims were replaced by application-specific advisory fields. Crypto, membership, receipt expiry, deleted-scope retries and snapshot recovery remain explicit prerequisites, not invented defaults.

Root parsed the final YAML and resolved all **79 local references**, then checked the four paths, protected mutation requirements and known corrected shapes. This is a structural probe, not full OpenAPI conformance, authentication, crash, durability or convergence testing. No runtime code/dependencies changed, so the verified app/export evidence remains the v0.18 commit above. S236 is not counted complete and S237 remains dependent/partial. Total stays **140 of 240**.

## Version 0.18 swarm checkpoint

Five outcomes bring the record to **139 of 240**: S008 source variety, S058 plain-text draft import, S139 the user's tides choice, S140 its pure model and S141 its screen. These represent three runtime features. Baseline `ec81cb9` passed [exact-commit clean-install CI](https://github.com/cdracars/noodlepip/actions/runs/46329907988); the phone stays on that frozen build until this release's pushed commit passes.

Final coordinated verification passes **404 Node tests**, strict typecheck, zero-warning lint, content/backlog checks, a fresh web export, **340 Playwright cases** (330 browser journeys and ten pure Webb checks), and iOS/Android JavaScript exports. Receipts: `.expo/swarm12-final-check.log`, `.expo/swarm12-final-web.log`, `.expo/swarm12-final-playwright.log`, `.expo/swarm12-final-ios.log` and `.expo/swarm12-final-android.log`. The web cache identity is `d0110351b4722f5d214b`. Version is 0.18.0; schema 6 and dependencies are unchanged. The catalog retains 116 cards, 22 stories and 80 scheduled checks; there are now five labs, four original clips and three explicitly online publisher-video entries.

### Source variety and private drafts

Source selection runs inside the existing unlearned, unseen and chosen-interest priority cohort, before mixed-format cadence. A repeat is allowed only when that cohort has no other source, with an explicit explanation. Read/Watch/Try eligibility remains hard. View filters may hide intervening generated picks. Two new public tests observed RED before implementation. A validated two-story Read cohort regression fails a mutation that disables filtering while labelling every repeat relaxed; label-only tests passed that mutant. Adding the fifth lab changed an incidental mixed-media fixture, so the final fixture isolates source eligibility from format registration. There are no shipped standalone cards, limiting coverage of their separate identities.

Four pasted-text journeys pass: literal markup/blank lines, oversized retention, cancellation and failed-save retry. A hidden-editor assertion first falsely passed before Write mounted. Moving readiness after filling Pasted text produced the real RED; the editor now appears only after Preview. Save retains existing trimming and 120/6000/500 UTF-16 field limits. Private bodies are not routed in URLs or stored before Save. The fixture fills a textbox rather than issuing an OS clipboard paste. Mounted draft retention is not crash durability.

### Tides model, review and focus

The user explicitly selected Sun-Moon alignment with independent primary-source review. Five public model cases observed RED/GREEN in sequence. NOAA cause/variation and cycle/coastal pages and NASA's lunar-distance data ground the facts. The equatorial zero-declination sum/difference index is authored idealization, not a NOAA equation or local forecast. The UI offers three plausible relative distances, about two significant figures, the 177-times overall gravity contrast and a quarter-distance explanation. The local open-book question is separate from scheduled checks. A fixture imported from the shipped question reports zero lexical cues; that does not establish semantic validity.

The missing-screen tracer observed RED. Another assertion reproduced keyboard focus disappearing on Reset. Keeping the shell and Reset button mounted while remounting only the model fixes it; existing activity reset regressions also pass. Whole-library raw bytes stay unchanged through exploration, the check and reset. Root inspected 320px screenshots: external 14px labels fit, no ocean bulges are drawn, and visible text accompanies the hidden schematic. AI model/source and screen reviews, including root dispositions, are retained in `docs/spec/tide-lab-review.md` and `docs/spec/tide-lab-ui-review.md`. They do not establish human-expert, device or learner-effectiveness acceptance.

S237 remains **partial**. Its offline-sync queue proposal identifies unresolved sequence/crash, single-writer/atomicity and local-representation contracts. It adds no account, backend, queue runtime or dependencies. Source-selection, native/signing, rights and hosting gates remain open.

## Version 0.17 swarm checkpoint

Four reviewed outcomes bring the record to **134 of 240**: S025 reading ruler, S179 narration interruption contract, S100 source reconciliation and S233 deletion/export proposal. Two change runtime behavior. Baseline `479c780` passed [exact-commit clean-install CI](https://github.com/cdracars/noodlepip/actions/runs/46328021175); its frozen build remains the phone preview until the new pushed commit passes.

Coordinated verification passes **396 Node tests**, strict typecheck, zero-warning lint, content/backlog checks, fresh web export, **334 Playwright cases** (324 browser journeys and ten pure Webb checks), and iOS/Android JavaScript exports. Receipts: `.expo/swarm11-verified-check.log`, `.expo/swarm11-follow-fix-web.log`, `.expo/swarm11-verified-playwright.log`, `.expo/swarm11-verified-ios.log` and `.expo/swarm11-verified-android.log`. Visual inspection at 320px compacted the ruler controls while retaining full accessible names.

### Observed behavior and corrections

- **Ruler:** observed missing-control RED, then five passing journeys for opt-in/move/hide, keyboard operation, actual drag selection beneath the nonintercepting band, reduced motion and reload reset. Session-only; no Library writes or efficacy claim.
- **Audio:** observed paused-end adapter RED (`finished` vs `stopped`), then three passing public adapter tests, now in `npm test`. The real queue interruption journey is characterization: it already retained its card, ignored late completion and required explicit restart. Both reason-classification adapters are updated. No native event or additional global engine-stop command was added; native delivery remains S180.
- **Text following:** the initial combined run passed 32/33 focused cases. Five serial and twelve ordinary parallel repetitions did not reproduce the final word outside the viewport; sixfold CPU throttling did. Captured geometry showed word top -224 vs viewport top 102, ruling out a subpixel assertion. RNW's asynchronous measurement callbacks sampled different animation frames. The web path now reads word, viewport and content rectangles synchronously. Ten throttled repetitions pass, followed by the complete 334-case run. Native measurement fallback is unchanged and unverified on hardware.
- The stress tracer also exposed a separate assumption: completion can shrink Listen controls and trigger browser scroll anchoring. Late callbacks are compared with the settled post-completion layout. In-viewport and pre-completion stability assertions remain, with failure geometry captured for diagnosis.

### Research and partial work

The twelve-candidate Release D survey corrects prior quotations/locators and distinguishes direct, prior and search-only evidence. Helmholtz and Simon support remain unverified. Root spot-read W3C and MIT texts: Licklider's 85% observation is one author's informal self-study. No source is selected or cleared; no cards are added.

The deletion/export proposal distinguishes controlled logs/backups from external copies, conditional version deletion, bounded receipts, membership permissions and decryption versus authorization-key loss. Root checked RFC9110 and the active IETF working-group draft. No remote action, account or backend exists.

S227 stays **partial**: installed RNW source establishes missing locale/direction plumbing, now dependency S223. Its unexecuted proposed journey is outside Playwright discovery, not a passing or skipped test. Version is 0.17.0; schema 6, dependencies and catalog/media counts stay unchanged. Device, signing, rights, hosting, source-selection and new-lab choices remain open.

## Version 0.16 swarm checkpoint

Three more reviewed outcomes bring the recorded total to **130 of 240**: S048 Library removal undo, S078 independent reflection editing and S091 source-evidence reconciliation. Two are user-facing features; the research outcome adds no catalog material. Baseline `8886b71` has [successful clean-install CI](https://github.com/cdracars/noodlepip/actions/runs/46324113076).

Coordinated verification passes **393 Node tests**, strict typecheck, zero-warning lint, content/backlog checks, a fresh web export, **328 Playwright cases** (318 browser journeys and ten pure Webb checks), and iOS/Android JavaScript exports. The final focused collection/editor batch passes 12/12. Receipts: `.expo/swarm10-final-check.log`, `.expo/swarm10-final-web.log`, `.expo/swarm10-final-playwright.log`, `.expo/swarm10-final-focused.log`, `.expo/swarm10-final-ios.log` and `.expo/swarm10-final-android.log`. Phone-size visual inspection checked the Undo offer and editor. The counter's final wording uses characters; developer notes retain its exact UTF-16 limit.

### State and persistence evidence

Ten public tests exercise undo through the real LibraryStore: successful removal/restore, adjacent placement, later saves, write failure/retry, identity deletion and changed baselines. Eight browser journeys pass. Root observed missing Undo after selected removal. The modal tracer initially expected feedback after the removed card had unmounted; the confirmed collection count is the correct precondition. Root then observed missing card-dialog Undo before its optional post-persistence callback. A cross-collection journey verifies the offer names the actual target while the visible collection stays unchanged. Other reader screens do not create Library undo offers. Tokens remain session-only; deleted identities are not restored.

Eleven reflection rules/Store tests and four editor journeys pass. Root observed a mutable-object pin bypass and corrected the pin to copy displayed idea fields. Another observed RED showed Reopen latest using stale memory after an external write; it now awaits an actual reload and preserves the draft if reload fails. A further RED reproduced an unfinished recall answer disappearing when Back to Review replaced the original screen. Returning to that existing screen preserves the answer. Cancelled exit, over-limit drafts, failed writes and retry are covered. Reflection-only edits preserve the latest schedule/history; no revision archive is implemented. Adapter failure does not guarantee unchanged physical bytes.

The new route initially hit stale ignored local typed-route declarations. A web export did not refresh them. Root inspected the installed SDK58 CLI and ran its serverless `setupTypedRoutes` generator, then strict local typecheck passed. No type assertion or hand-edited generated route union hides the route.

### Source research and limits

The reconciled fifteen-work survey locates passages for thirteen and marks two unverified. It corrects prior quotations, editions and a chapter title; direct, prior-report and search-only evidence are distinguished. Root checked official rule text, three archive metadata records and the Poincare co-imprint OCR. There are **zero reuse clearances**. Contributor/edition uncertainties and S092/S108 choices stay open. This is research completion, not source-selection approval, new cards or a claim of human/expert review.

Package/app version is 0.16.0. Portable schema 6, dependencies and quantities remain unchanged: 116 cards, 22 stories, 80 checks, four original clips, three publisher entries and four labs. No physical device, signing, hosting or new-lab approval is inferred. The current verified phone preview is kept frozen while further work proceeds.

## Version 0.15 swarm checkpoint

Four more outcomes bring the verified local total to **127 of 240**: S016 public history reports, S070 optional outgoing UTM omission, S072 session-only recall limits and S204 sheet motion preferences. These are routine preview defaults under the standing swarm authorization: public-only report fields, opt-in cleaning of nine exact keys, and five/ten/all recall choices with All due as the reload default. No public-launch, rights, account, hosting or background-audio approval is inferred.

Coordinated checks pass: **372 Node tests**, strict typecheck, zero-warning lint, content/backlog checks, fresh web export and iOS/Android JavaScript exports. The first full browser run passed **314 of 316** cases. Its two failures were test assumptions: equal due times sort by ID rather than catalog order, and the rendered report already retains its trailing newline. Corrected fixtures and exact-byte comparison pass. After the final notice fix, **all 15 new focused journeys pass**. Receipts: `.expo/swarm9-final-check.log`, `.expo/swarm9-final-web.log`, `.expo/swarm9-final-playwright.log`, `.expo/swarm9-final-focused.log`, `.expo/swarm9-final-ios.log`, `.expo/swarm9-final-android.log`. Clean-install CI will independently run the complete 316-case inventory on the pushed commit.

### Observed implementation cycles

- **History report:** root observed the missing export control RED. An additional public regression proved that reconstructing midnight included the preceding evening on Santiago's 2019-09-08 transition. Comparing each event's local Gregorian date fixes it. The eight rules tests cover valid ranges, DST, private-data exclusions and serialization. Root also corrected an invalid duplicate-review browser fixture before using it as evidence. Preview/save/cancel/date-validation journeys preserve the library. A subsequent close-after-download RED exposed a false "no file created" notice; closing now says only "Export preview closed." Controls disable while a report request is pending. Native and browser messages do not claim a file was saved.
- **Recall limit:** the missing public rule and missing five-idea control were observed RED. Five queue/grade rules and four browser journeys pass. Skips and failed writes do not consume the limit; a pinned draft remains visible. Remaining schedules/history are unchanged. Continue and stop are explicit actions, and the choice is not stored.
- **Sharing:** the source-share rule initially retained encoded/case-folded UTM fields. The exact allowlist removes only those keys while preserving other raw query entries and fragments. The browser tracer caught missing rendered checked metadata; explicit `aria-checked` now exposes the choice correctly. Copy uses the exact visible preview. Existing private-sharing gates and source URL rejection remain.
- **Motion:** the save sheet still slid under reduced motion in the observed RED. The shared reactive hook defaults to reduced motion, catches unavailable APIs and rejects stale initial answers after newer events. Root integrated all sheet callers and the existing pager. Six journeys cover both preferences, static backs and actual computed modal animation. Optional checks intentionally focus their question; the original contrary test assumption was corrected. Native motion delivery remains untested.

Phone-size visual QA found the recall collection/session controls too tall. A follow-up replaces their verbose visible labels with compact choice chips while retaining full accessible names, selected state and actions. All 15 cap/session/recap/draft regressions pass after that layout adjustment (`.expo/swarm9-compact-recall.log`).

### Partial foundations and limits

The deterministic text-only starter generator has seven passing CLI/public-data tests. Root strengthened them to compare complete bundled records rather than fixed counts. This remains **partial S184**: no shared unknown-input payload/compatibility validator or installed-pack activation exists. The cache audit remains **partial S213**: the proposed API names do not exist, current story art uses Views, and no application expo-image consumer exists. No unused configuration or eviction claim was added. Bundled file availability does not prove decoded-memory release.

Package/app version is 0.15.0. Portable schema stays 6; dependencies and catalog/media quantities stay unchanged at 116 cards, 22 stories, 80 checks, four original clips, three publisher entries and four labs. Physical native playback/motion/file sharing, signing, rights and hosting remain separate acceptance work. This checkpoint is progress toward parity, not parity completion.

## Post-0.14 integrity and verification checkpoint

Baseline `fbd1871` has successful [clean-install CI](https://github.com/cdracars/noodlepip/actions/runs/46319438423). Five more outcomes bring the recorded total to **123 of 240**: S146, S182, S212, S232 and S235. These include three design proposals and existing-behavior verification, not five new user-facing features. Package version remains 0.14.0; app entry points, schema and dependencies are unchanged.

Root verification: **350 Node tests**, strict typecheck, zero-warning lint, provenance/backlog checks, **301 Playwright cases** (291 browser journeys and ten pure Webb checks), and web/iOS/Android JavaScript exports pass. Local receipts: `.expo/swarm8-final-check.log`, `.expo/swarm8-final-web.log`, `.expo/swarm8-final-playwright.log`, `.expo/swarm8-final-ios.log`, `.expo/swarm8-final-android.log`.

### Pack integrity foundation

The pure preflight and web/native digest adapters reject wrong sizes before reading or hashing. WebCrypto reproduces standard empty/abc and independently cross-checked binary vectors. The web path caps inputs at 8 MiB; this is neither a quota nor a total-RAM guarantee. The native adapter uses installed expo-file-system SHA-256, whose iOS/Android chunked source was inspected. It has no device/simulator execution. The app does not yet call these helpers; an entry-point JavaScript export is not execution of an unreferenced adapter. No installer, registry activation, authenticity or immutable-file guarantee is claimed.

There are 17 public tests. Root found and observed a manifest-mutation RED: changing the manifest during an asynchronous read returned false success. Both adapters now finish against their parsed manifest snapshot. A second observed RED showed that changing declared size during a read reached hashing instead of refusing the bytes. The web adapter now captures declared size before the read. Both regressions pass. Earlier owner tests include characterization/mutation checks rather than individual RED claims.

### Feed window and proposals

The [window journey](feed-windowing.md) characterizes the existing active-plus-neighbours policy: 100 ordinary advances, 101 distinct titles, 20 recaps, at most three card contents and one video. It also starts a real original clip, then verifies detached/paused retirement. Forced-GC Chromium heap observations establish no native/cache budget or leak freedom. Evidence is written and attached as `windowed-feed.json`.

The [revision archive](spec/revision-archive.md), [device pairing](spec/sync-device-pairing.md) and [conflict proposal](spec/sync-conflict-resolution.md) are reviewed designs only. Root corrected migration/storage claims, passkey/device identity confusion, an unsupported PAKE inference, interval-ladder assumptions and a wall-clock winner that could hide concurrent grades. No schema 7, retained catalog revisions, accounts, keys or sync runtime is implemented or approved by these documents. Existing open choices remain explicit.

The verified phone preview stays frozen at v0.14 `fbd1871`; no preview restart is needed for unreferenced helpers and documents. Native device, signing, rights and hosting acceptance remain separate.

## Version 0.14 swarm checkpoint

Baseline `055c92f` (v0.13) has [successful clean-install CI](https://github.com/cdracars/noodlepip/actions/runs/46316165001). Four further outcomes bring the recorded total to **118 of 240**. Coordinated verification passes: **333 Node tests**, typecheck, zero-warning lint, content/backlog checks, **300 Playwright cases** (290 browser journeys and ten pure Webb checks), plus web/iOS/Android JavaScript exports. Evidence: `.expo/swarm7-final-check.log`, `.expo/swarm7-final-web.log`, `.expo/swarm7-final-playwright.log`, `.expo/swarm7-final-ios.log` and `.expo/swarm7-final-android.log`.

### Reader following

Single-card Story narration follows valid measured spoken text when it lies outside the viewport. Manual wheel/touch/drag suppresses following for five seconds; the next valid boundary can resume it. Reduced-motion and unknown preferences use instant movement, otherwise the browser receives smooth-scroll intent. Highlighting disabled, absent/invalid boundaries and retired speech do not invent progress. Continuous-story highlighting/following is still separate work. Nested native Text geometry and physical touch behavior remain unverified.

Root ran the single below-fold tracer RED before implementation. The first implementation still failed: a throttled offset was 3,163px while actual scroll position was 1,474px. Measuring the inner-content origin corrected the overshoot. Root then observed manual-scroll RED (user's 1,450px position was pulled to 3,148px), implemented the five-second suppression/epoch guard, and observed the missing smooth-scroll intent RED before motion handling. All eight new journeys and seven existing following/preference regressions pass. Independent review also led to observed keyboard PageUp and real-scrollbar RED failures; supported web handlers now preserve both manual positions. The browser fixture explicitly removes Playwright's hide-scrollbars default. Rapid consecutive words/completion and Space activation are additional characterization checks, not implementation-preceding RED claims. Temporary `[DEBUG-follow]` probes were removed. Browser API fixtures establish geometry and requested behavior, not actual voice output or native animation quality.

### Benchmark

The standalone v0.14 benchmark completed **100 advances through 101 distinct titles, 20 recaps, zero refreshes and zero failures**, on Windows/Node 24.19.0/Chromium 159.0.8154.6 at 390×844. Wall-clock interaction latency: median **64.94ms**, p95 **123.49ms**, maximum **136.25ms**. Complete rAF intervals: 352 samples, median 16.7ms and maximum 16.8ms. No long-task or long-animation-frame entries were delivered in that sample. These are observations from this environment, not budgets, GPU timing or native results. Receipts: `.expo/swarm7-perf-final.json` and `.expo/swarm7-perf-final.log`; [methodology](performance-baseline.md).

The first benchmark did not load due to an import-mode error. The next passed but clicked global Refresh feed repeatedly, so root rejected its figures as a sequential baseline. Active-recap scoping, zero-refresh and distinct-title guards corrected that false-positive harness. A partial first rAF interval is now excluded; stalls are not truncated. Long tasks and long animation frames remain distinct. The CLI was checked with independent literal four-sample percentiles and rejects malformed transition rows; no synthetic numbers are published as a baseline.

### Rules and scope

The correction-register foundation has 17 public-rule tests. It validates references/dates/types and derives factual/source review flags without modifying reflections, schedules or learned state. The register is **unpopulated**: three audited candidate notes did not establish exact IDs, change dates and reviewer roles together. This is a rules foundation, not shipped correction history or retired-card/tombstone support. Its original TDD handoff used a coarse batch, not one assertion per cycle; that limitation is retained.

The plural formatter has six tests for English, supplied Polish/Arabic forms, invalid counts and missing Intl. Today, Pocket and Review now use it; one browser journey verifies current English copy. No translated interface or locale picker is added. Missing Intl uses English one-for-1/other fallback for every requested locale and cannot guarantee another language's grammar. Independent Claude review found documentation overclaims about that fallback and permanent correction-ID non-reuse; both were corrected. Duplicate flags from malformed duplicate reflection rows are outside validated Library invariants and were not reported as a reachable data-loss path.

No dependency, schema, catalog or media-count change: schema 6, 116 cards, 22 stories, 80 checks, four original clips, three publisher entries and four labs. Physical device, signing, hosted services and rights gates remain open. The phone preview is served from a frozen tested export rather than current work-in-progress source.

## Version 0.13 swarm checkpoint

Baseline `0846add` (v0.12) has [successful clean-install CI](https://github.com/cdracars/noodlepip/actions/runs/46313583757). This wave completes seven further outcomes, **114 of 240**. Coordinated checks pass: **310/310 Node tests**, strict TypeScript, zero-warning ESLint, content/backlog validation, **290/290 Playwright tests** (280 browser journeys and ten pure Webb-rule checks), and web/iOS/Android JavaScript exports. Logs are `.expo/swarm6-check.log`, `.expo/swarm6-export-web.log`, `.expo/swarm6-playwright.log`, `.expo/swarm6-ios.log` and `.expo/swarm6-android.log`. These do not establish signed builds, physical-device speech or native lifecycle behavior.

### Delivered behavior and evidence

- Recall's recap counts only committed remembered/again assessments, with skipped cards explicitly still due. Four journeys cover mixed outcomes, failed final save/retry, a changed baseline and reset. Old-export RED showed the missing recap; an initial test incorrectly assumed review insertion order and was corrected to identify each visible card before asserting persisted outcomes.
- A saved spoken-word-highlighting choice controls Story's single-card text without restarting speech. Six public Store tests cover schema-6 migration, old raw-size boundaries, failure/retry, reopen, Merge/Replace and no-op recovery preservation. Three browser journeys verify the choice and ordinary speech without spans. An independent read-only review reran the Store tests and exercised near-cap escaped migration and malformed-data preservation; no scoped data-loss defect was found. Existing fixtures were updated to distinguish legacy schema-5 input from current output, retaining old limits and future-field rejection.
- Three announcement journeys verify full current-card identification, actual renamed collection destinations and no success on failed saves. A rendered DOM failure exposed React Native Web 0.21.4 mapping `ariaAtomic` from the wrong variable; using its supported `accessibilityAtomic` compatibility prop supplies the actual attribute. Native announcements remain device-unverified.
- Two source-video journeys count requests and frames across offline fallback/retry and an opaque online unavailable-video page. Offline state and reported iframe errors can be detected; cross-origin internal failure cannot. Manual retry remounts one player while source and guide remain usable. The new manual-retry journey failed before that control was added.
- The per-deck cue CLI reports all 22 stories: 16 fully checked, six without checks, no fragmented story. Five maintained public-CLI tests cover distributions, ties, coverage, orphan checks and malformed inputs. They characterize the completed command; the author's earlier RED/GREEN fixture tests were temporary. The report identifies editorial heuristics, not factual correctness.

### Research and remaining limits

The publisher survey records independently retrieved oEmbed metadata for six candidates, keeps four provisionally relevant subjects, excludes a weak tides match and holds the terms-blocked Smithsonian entry. General publisher policies and HTTP 200 responses do not clear individual video rights. All four useful candidates remain unverified and none is activated; S128 remains gated. Root corrected the original approval and public-domain claims and distinguished an earlier successful USGS policy read from a later blocked request. See [candidate evidence](source-video-candidates.md).

The [lock-screen proposal](spec/lock-screen-audio-design.md) was independently corrected against actual queue behavior: iOS inactivity currently closes narration, so usable Control Center/lock-screen transport cannot be promised. Unknown TTS timing is omitted, native module options remain proposals, and S177 is unresolved. No audio background mode or runtime dependency was added.

The catalog remains 116 cards, 22 stories and 80 checks; media remains four original clips, three publisher entries and four labs. Library schema 6 adds one required boolean with in-memory defaults for older versions. Its 540,736-unit cap retains every legacy raw cap and the existing recovery-journal guard. Older app versions cannot open schema 6, so the phone preview stays on the frozen tested release until a coordinated update. This is further progress toward parity, not final parity or launch acceptance.

## Version 0.12 swarm checkpoint

Baseline `06ff8bb` has [successful clean-install CI](https://github.com/cdracars/noodlepip/actions/runs/46311165688). The next Claude, Antigravity/Gemini and ChatGPT wave records sixteen further outcomes, **107 of 240** in total. This is a checkpoint toward parity, not signed-device or public-launch acceptance. Coordinated verification passes: **299/299 Node domain tests**, TypeScript, zero-warning ESLint, content/backlog checks, **278/278 Playwright tests** (268 browser journeys plus ten pure Webb-rule cases), and iOS/Android JavaScript exports. Logs: `.expo/swarm5-check.log`, `.expo/swarm5-full-web.log`, `.expo/swarm5-ios.log`, `.expo/swarm5-android.log`. Root also inspected phone screenshots of both diagrams; internal-scroll captures are viewport evidence, not full-page layout proof.

The reader now includes two original explanatory diagrams and single-card follow-along narration. Snow's comparison preserves the printed Table IX rates and shows the underlying house/death counts, period, denominator and arithmetic caveat. Webb compares visible light with an explicitly approximate observatory range on a logarithmic scale, with a complete visible text equivalent. At the narrowest width it uses that list rather than shrinking chart labels. No scanned map, telescope image or third-party graphic is bundled.

Narration highlights only validated engine-supplied UTF-16 ranges. Missing/zero-length events or unavailable grapheme support leave ordinary selectable prose. Highlighting changes color, not text metrics; pause, stop, completion, navigation and backgrounding clear it. Continuous story-queue highlighting is outside this slice. Browser speech fixtures establish command and lifecycle behavior, not sound, native boundary delivery or voice quality.

Stale recall drafts have an explicit full-text Copy action, including deleted ideas and over-limit answers. Clipboard rejection preserves selectable text and makes no copied claim. Public-card copying and consent reset across mounted source-video navigation were already implemented; new journeys validate those flows without crediting duplicate UI as new delivery.

### Evidence and corrections

- Observed old-export RED, fresh-export GREEN: two stale-copy journeys, three Snow journeys and four follow-along journeys. Follow-along harness assumptions about an inline video and link names were corrected against the actual companion route and source-overview navigation.
- Webb's eighteen Playwright cases comprise **ten pure public-rule checks and eight browser journeys**. The old export passed the pure checks and failed the missing UI checks. All eighteen now pass; the 320-pixel label check explicitly verifies the complete-list fallback.
- Eight rendered contrast journeys inspect 37 real pairs. Editable borders failed at approximately 1.27:1/1.39:1; the separate control-border token now produces 3.76:1/4.10:1 against the sampled surfaces. Decorative dividers and the intentional low-contrast teaching specimen remain distinct. See [contrast audit](theme-contrast-audit.md).
- Six accessibility-order journeys pass. Root replaced a vacuous offscreen selector with assertions over actual neighboring hidden headings, corrected label assumptions and added missing web expanded-state metadata to card flips. DOM order and browser focus are not proof of physical spoken traversal. See [reading-surface audit](accessibility-order-audit.md).
- A public header-art audit checks the assembled catalog and reports missing/unapproved mappings by story ID. Removing a Science mapping from a copy flags affected non-book stories without mutating global data.
- The manual publisher checker processes seven local fixtures, including author-only drift and malformed author URLs. The malformed URL initially aborted the run; safe parsing now records it and continues. The command requests oEmbed metadata only, remains outside CI and does not establish playback or rights. The owner also reported three live snapshots matching the recorded metadata.
- The device-acceptance fixture produces identical public lesson inventories on repeated captures, identifies clips/captions/transcripts/lab inputs and refuses overwrite/path escape. It never reads or imports personal library state. It prepares device tests rather than passing them.
- The actual cached EAS CLI/schema 27.11.0 validates all three profiles and rejects an invalid distribution. Production explicitly selects Release/store distribution. OTA channels are inapplicable while Expo Updates is unconfigured; no project, credentials, signed build or submission was created.

### Source review and limits

Root rejected an unrelated Gutenberg citation, purported quotations and unsupported rights/scientific claims in the first diagram research report. Root independently extracted and visually inspected Snow's scanned printed page 86, recorded its PDF hash, and directly checked NASA and NOAA references. Only that bounded subset supplies the drawings. See [verified diagram facts](subject-diagram-facts.md). PyMuPDF was installed only under ignored `.expo/pdf-tools` for inspection; it is not an app dependency.

The formatting audit reports 43 warnings across 35 of 80 authored checks. These are lexical/length/punctuation heuristics for editorial attention, not 43 established errors or semantic leak detection. No answers were automatically rewritten.

The catalog remains 116 cards, 22 stories and 80 checks; media remains four original clips, three publisher entries and four labs. No runtime dependency or portable-library schema changed. Source surveys and actual signing/device/hosting/rights gates remain open. Automatic missing-voice substitution is now explicitly decision-gated because it would change the existing selected-voice policy; explicit device-default recovery already exists.

## Version 0.11 swarm checkpoint

Baseline `ff33eff` (0.10.0). Claude, Antigravity/Gemini and native ChatGPT owners supplied bounded product, content, platform and research batches; root integrated and corrected them. This checkpoint records **53 more completed outcomes, 91 of 240 total**. The source surveys S091 and S100 remain partial, and their source-selection gates remain unresolved. This is progress toward the specification, not full feature parity or public-launch acceptance.

The catalog remains **116 cards, 22 stories and 80 checks**. Media now includes **four original clips, three online publisher-video entries and four labs**. New user flows include source-kind discovery, richer local search, calendar/day history, collection source filters and selection creation, previewed source sharing and clipboard copy, scoped recall with schedule previews and skipping, measured reader progress, and one pilot distractor rationale. Practical topics receive distinct original artwork. The seasons clip and lab add a small complete learning slice rather than a new catalog release.

### Coordinated evidence

- `npm run check` passed TypeScript, zero-warning ESLint, **279/279 domain tests**, media-provenance checks and both backlog validators. The content gate inspected 26 explicit targets: seven video records, twelve mapped asset paths and seven citation URLs. It checks presence, shape and binding, not ownership or factual truth. Local log: `.expo/swarm4-final-check.log`.
- A fresh production web export and the full Chromium suite passed **232/232 journeys**. This supersedes the first combined run, which passed 225 and exposed six integration/harness failures. Local final log: `.expo/swarm4-full-web-final.log`. The added settled-feed journey verifies alignment after navigation and resize. It exposed a clipped Unseen only control at 320 pixels; the tools row now wraps within the phone width, with an observed RED then GREEN regression.
- Final iOS and Android JavaScript exports both completed successfully. Logs: `.expo/swarm4-layout-ios.log` and `.expo/swarm4-layout-android.log`. These are exports, not signed installations or physical-device tests.
- The final seasons generator reproduced the recorded MP4, poster and VTT hashes. The MP4 decoded to 240 frames over 20 seconds at 540 by 960, with no audio stream. A valid two-second fixture rendered only to an ignored fixture directory; an invalid timing fixture failed before rendering. All twelve canonical lesson assets were unchanged by those fixture runs. See [media provenance](media-provenance.md) for hashes, tools and limits.
- The seasons poster and a six-frame contact sheet were visually inspected. Four clip journeys use doubled computed text sizes at a 320-pixel viewport, rather than assuming that changing a root font size scales React Native text. Keyboard checks reach the native video controls and Transcript heading; load-failure journeys retain transcript and retry controls. Browser evidence does not establish physical caption legibility or audible quality.

CI on `59a9089` caught a clean-install type difference: the web-only Transcript focus prop was rejected as an excess native Text prop. The web renderer now passes its supported tabIndex through a spread, matching the existing web-focus pattern; this changes typing only. The failed run is [46310951117](https://github.com/cdracars/noodlepip/actions/runs/46310951117). The follow-up CI result must be checked separately.

### Review corrections and test limits

TDD evidence is mixed. Owners observed public-rule tests fail before implementing several slices, and root observed new regressions fail before corrections. Some browser journeys were authored after UI work, then failed against the older export; they do not establish universal implementation-preceding browser TDD. The agreed boundaries remain public rules, LibraryStore save/restore and real app journeys.

Root review and failing regressions corrected Unicode excerpt offsets, unbounded spelling work on a large paste, oversized excerpts, source-video/citation binding, original-source attribution, stale recall scope and schedules, queued restore/reload conflicts, a stale clock assessment, and source-kind/unseen recap positions. Recall keeps a changed review's draft visible while disabling stale grading; unrelated reloads still preserve usable drafts. New citation and sharing checks do not send reflections, collection names or history. Browser clipboard/share engines and speech are controlled boundary fixtures; they prove requested payload and lifecycle behavior, not successful delivery, real voices or operating-system permission behavior.

The first whole-suite failures also exposed obsolete health counts and test selectors. Those were corrected against current user-visible behavior without dropping preservation assertions. The contrast-source selector now distinguishes an external citation from the separate internal source-story link. Existing learning and personal-writing journeys remain passing.

### Foundations, rights and remaining gates

- Provenance validators, structural content reports, media bindings and a manual source-link checker are implemented. Structured gaps are reported explicitly in [provenance-gaps.json](provenance-gaps.json); a URL or successful structural check is not content clearance. Link fixtures exercise success, redirect and failure handling without fetching Deepstash.
- The UTF-16 text segmenter and strict MIT/CC0 pack-manifest parser are isolated foundations. They do not implement speech highlighting, pack installation, integrity verification or eviction recovery. English i18n registers the four tab labels and their accessibility labels only; there is no translated interface or locale picker.
- Source surveys [C](release-c-sources.md) and [D](release-d-sources.md) contain candidate leads. Root removed unsupported worldwide public-domain claims and the inference that CERN's 1993 software release licenses the 1989 proposal. Exact editions, contributors, territories, source mix and representative samples still need verification or approval; no new release content was drafted from those surveys.
- Twenty-three unreferenced starter assets were removed after source/config/script reference checks. The fifteen retained assets comprise twelve original lesson files and three project marks. Historical audit entries do not grant rights to removed files. FFmpeg and resvg remain development tools; no tool binary or font file was bundled. See [asset inventory](asset-inventory.md) and [media provenance](media-provenance.md).
- Audio-session, pack-storage, translation, encrypted-sync, fragment-sharing, moderation and hosting documents are proposals. They do not activate a backend, select an encryption implementation, promise staffing, purchase infrastructure or authorize later gated work. Root corrected unsupported security and capacity claims before accepting the proposals.

`expo-clipboard` 58.0.4 is the only added runtime dependency. There is no portable-library schema change, new account, hosted service, OS background mode or signing change. Physical iPhone/Android audio, interruption behavior, gestures, VoiceOver/TalkBack, Dynamic Type, airplane-mode acceptance and signed distribution remain open. Original clips are silent; publisher players remain deliberate online loads. No real-reader learning-outcome or expert-review claim is made.

Earlier milestone evidence follows.

## Version 0.10 swarm wave

Baseline `9439119` (0.9.0). Claude Haiku implemented discovery S001/S004/S007/S009/S010; Gemini Flash implemented reader S023/S024/S027/S030; native ChatGPT implemented private writing S051/S053/S054/S055/S059. Root implemented/integrated story audio S167-S171. Nineteen more work items bring verified completion to 38 of 240; these are cohesive task outcomes, not a parity or independent-feature count. Catalog and media quantities are unchanged.

- `npm run check`: TypeScript, zero-warning ESLint, 180/180 domain tests and both backlog validators pass.
- `npm run test:web`: fresh production export/offline generation and 179/179 Chromium journeys pass. iOS and Android JavaScript exports both pass. No signed build or physical device was run.
- Focused final run: 57/57 journeys across queue, discovery, reader/context, private writing and existing media/reader controls. Full-suite count is the final authority.
- TDD evidence is mixed and explicit: pure queue rules and several feed rules were observed RED then GREEN. Private delete/count tracers failed on the previous export; other private/reader journeys were authored before browser execution but after some UI work. No full implementation-preceding browser RED is claimed for those batches.
- Independent native reviews exposed: preparation without an audio lease, manual final completion staying paused, a misleading requested-track restart label, stale player navigation, and unseen sessions mutating under their own exposures. Root added failing public-rule/real-journey regressions, corrected these, and reran them GREEN. Mode-off window preservation and all-hidden recovery also have journeys. A malicious return query test initially navigated to an intercepted external target; removing that fallback made it GREEN without external requests.
- Queue journeys cover natural advance, pause/resume, track/end controls, position-write failure/retry with original bytes preserved, competing video during preparation, close/late callbacks, opening the player during advance, OS-background stop/no resume, and manual jumps. Speech is a deterministic browser engine fixture: this proves command/ownership behavior, not sound quality or exact native timing. Library-baseline guards are additionally source-reviewed; this wave adds no library schema.
- Initial Linux CI passed 178/179 browser journeys; a source-continuation helper sampled the unhydrated page and waited for an absent recap. The source-isolated fixture now awaits its expected visible link directly, retaining exact-card and learned-state assertions. The corrected discovery file passes 45/45 runs (nine journeys repeated five times, two workers). This is a harness synchronization correction; no production code changed.
- Existing keyboard contents test now explicitly visits the new search input before card buttons. Existing oversized-private-body journey asserts disabled Save, retaining the paste and discard assertions. No data-loss assertions were loosened.

No dependency, account, permission, OS background mode or hosted service changed. The queue is ephemeral and foreground-only; private text is not added to it. Physical audio/silent mode, interruptions, Dynamic Type, VoiceOver/TalkBack, native gestures and signed distribution remain open. Earlier milestone evidence follows.

Environment: Windows, Node 24.19.0, npm 12.2.2, Expo SDK 58.1.0.

Version 0.9.0 advances foreground listening, search, Today/history and collection study views. The catalog is unchanged: 116 cards, 22 stories, 80 checks, three original clips, three source-video entries and three labs.

## Version 0.9 swarm wave

Baseline `6aff5d8`. Sixteen more outcomes are complete: S011/S015/S017/S018 (Today), S031/S032/S033/S037 (search), S043/S045/S046/S047 (collections), and S161/S162/S163/S164 (audio). The maintained backlog now records 19 complete, 63 ready, 90 dependency-blocked and 68 gated work items. These are work items, not independent feature counts or full parity.

- `npm run check`: TypeScript, zero-warning ESLint, 166/166 domain tests and both backlog validators pass.
- Fresh web export and full Chromium suite: 148/148 journeys pass. iOS and Android JavaScript exports pass; neither is a signed build or physical-device test.
- Collection view tests were observed RED before each new behavior, then GREEN. Pure search-rule owners recorded vertical red/green cycles. The first audio UI journey was observed RED then GREEN; four robustness journeys followed. Today owners authored tests before UI but ran no browser; root's intermediate export showed two failures and three already passing, so a full implementation-preceding browser RED is not claimed for that batch.
- Root added public search regressions after a failing two-word/900-word private-card fixture exposed missing outer length coverage. Open outer bands now include both. Independent search review found that length/exclusion-constrained story shelves could enter a nonmatching card; a second failing public regression drove exact matching-card entry. Combined search rules pass 18/18.
- Today calendar coverage fixes America/New_York at daylight-saving fallback and includes a valid event 168.5 elapsed hours old in the seven-calendar-day window. This verifies calendar grouping rather than merely a nearby date total.
- Independent read-only audio/collection review found no confirmed defect. Additional narration journeys cover paused video replacement, card changes and late callbacks, unavailable pause support, failed commands and explicit restart. A browser synthesis fixture verifies commands/ownership, not audible output or exact native position.

No library schema, dependency, account, permission, background mode or hosted-service change. SDK58 pause/resume support is iOS and web; Android retains honest Stop/Listen. Physical audio, silent mode, real interruptions, VoiceOver/TalkBack, Dynamic Type and signed distribution remain separate gates. Earlier milestone evidence follows.

Version 0.8.0 integrates the [100-outcome push](spec/hundred-item-push.md): Today and first-learning history, configurable goals, richer search/topic visibility, reader size and contents, bulk saved-learning operations, offline/library health and ten source-backed decks. The pilot now contains 116 cards in 22 stories with 80 authored checks. Three original clips, three publisher-video entries and three labs remain unchanged.

## Swarm backlog and first wave - 2026-11-29

Baseline `74d965e`. Claude Haiku, Gemini Flash via Antigravity and native ChatGPT decomposed remaining work into 240 tasks, with root integration and independent product/content plan review. The [task index](spec/swarm/tasks.md), linked criteria and progress record distinguish planned work from implementation evidence. Structural checks validate ID coverage, uniqueness, dependencies/cycles, gate shape, claims and recorded completion; they do not establish factual or product correctness.

First wave: S022 adds next-unlearned contents navigation through the existing persisted jump; S052 adds normalized private-writing search without storage changes; S071 preserves oversized recall drafts and blocks reveal/grade until corrected. Old-export browser runs failed for each missing behavior; the fresh-export coordinated suite passes 128/128. All 154 domain tests, TypeScript, zero-warning ESLint and web/iOS/Android JavaScript exports pass. Native devices remain untested. Recall limits count UTF-16 code units, matching portable validation.

Planning review replaced tasks that recycled existing one-check/citation assertions, separated source selection from sample approval, retained explicit lab branch gates and added missing clipboard/revision-archive dependencies. The platform plan keeps native/signing/rights prerequisites explicit and treats SDK, encryption, export-declaration and performance assumptions as research or proposals. No new dependencies, accounts, paid infrastructure, signing credentials or live hosted service were introduced.

## Version 0.8 coordinated validation

- `npm run check`: TypeScript, zero-warning ESLint, 154/154 domain tests and 100-ID backlog structure pass.
- Fresh web export and full Chromium suite: 124/124 journeys pass. Coverage includes ten new source releases, Today, combined search, reader controls, bulk operations, offline diagnostics, cache removal/repair and baseline regression journeys.
- The initial full run passed 122/124; two offline setup checks exceeded five seconds under parallel load while preparing the larger bundle. Both passed in isolation (10/10 related journeys). A separate bounded 15-second offline setup expectation then passed all 124 together. Ready-worker, offline navigation and payload assertions remain required.
- Independent data review found no blocking loss/migration defect, including a canonical no-op merge with zero writes and unchanged recovery bytes. The schema preserves undated legacy learning and existing schedules.
- Independent editorial reviews corrected Wright distance conversions, historical seismograph purpose, Federalist attribution and unsupported Poe interpretation. Card/check structure and evaluation tests do not prove subject expertise or durable learning.
- Empty-cache retry was fixed after a real browser failure: an owned worker repairs its fixed bundled file list atomically; success requires a verified copy. Health actions now update the global offline banner. Foreign lookalike caches survive activation and removal.
- Detailed per-range evidence and TDD limits: [verification ledger](spec/hundred-item-push.md#verification-ledger).

`npm run export:ios` and `npm run export:android` both pass, producing Hermes bundles for the current source. Physical iPhone, native quota, VoiceOver, Dynamic Type, share sheets, interruptions, signed builds and real-reader outcomes remain unverified for this milestone. No new dependency, account or hosted backend was added. Earlier milestone evidence follows.

## Active comprehension and continuity — 2026-11-29

Baseline `f41bc9f` (0.6). The user authorized implementing the [Antigravity findings](spec/antigravity-v06-findings.md). That review was source-only; the [active-learning contract](spec/active-learning-contract.md) bounded implementation to checks, retry practice, discovery correctness and cross-screen continuity, retaining library schema 4 and existing dependencies.

- Strict TypeScript, zero-warning ESLint and **115/115 domain tests** pass. New rules cover thirty check references and choice evaluation, batch learning with the existing first-day delay, failed writes/retry, interest-first recommendations, learned-card ordering, and runtime baseline invalidation after successful restores/reloads while ordinary saves stay frozen.
- Fresh web, iOS and Android JavaScript exports pass with the existing bundled media. These exports do not sign, install or exercise a native app on a device.
- A fresh production web export passes **82/82 Chromium journeys**. New flows exercise card backs with no body/explanation leakage before submission, answer retry, no automatic learning, missed-item requeue, explicit batch-learning failure/retry, selection/recap exit protection, offline practice, mounted recommendation reset and both fresh and already-onboarded backup replacement. Existing storage/recovery/offline/video/sharing journeys remain green.
- Original catalog cards now open the same exact-card story reader as sourced cards. The first two parent tracers failed on the legacy reader URL and missing video/lab links, then passed after integration. Recall shows its tailored prompt before reveal. Story progress uses explicit learned IDs, and Explore adds continuation and media availability. Feed source/sharing and card-back return behavior have browser coverage.
- The first combined run passed 77/80. Two older journeys expected removed top navigation or the legacy read label; they now use the real bottom tab and learned action. The third caught the authored recall prompt appearing twice after reveal; the duplicate was removed. The next run caught an Escape test acting before the animated modal registered as a dialog; it now waits for the visible dialog, then verifies the actual close confirmation and draft preservation without a sleep.
- Claude's independent static review caught a wrong keyed Snow period, several unlabelled editorial applications, misleading source-work labels, a strong answer-length cue, unguarded failed-save recaps and stale card-back state. The parent corrected these and added regressions for failed-recap exit/retry and returning to an inactive feed card. The revised content was not independently re-reviewed; [check provenance](check-content.md) records the boundaries.

Quiz answers, temporary practice results and card flips do not persist or claim mastery. Only an explicit learning action writes through LibraryStore; new learning waits 24 hours and existing review dates remain intact. No dated learning history or topic-hide schema is added. Native speech now stops on any non-active AppState; physical iOS inactive/interruption behavior still needs device verification.

This pass does not increase the catalog, demonstrate learning outcomes, or establish full parity. Native touch, VoiceOver/Dynamic Type, signed installation, publisher playback and physical offline acceptance remain open. Storefront evidence remains separate from unobserved Deepstash runtime behavior.

## Saved learning and source discovery — 2026-11-29

Baseline `c6d6a76` (0.5). Three independent feature owners implemented collections, source pages and previewed sharing. Claude supplied a read-only cross-check; Antigravity was requested but T3 reported its runtime unavailable and unauthenticated. Parent integrated and fixed the findings; there was no second independent review of the final changes.

Strict TypeScript, zero-warning ESLint and **104/104 domain tests** pass. Fresh iOS and Android JavaScript exports pass. There are no new dependencies or library-schema changes in this milestone; the browser export and all native bundles include the existing mixed-media assets.

- Domain/LibraryStore coverage exercises rename validation, ordered collections and ideas, protected Pocket deletion, preservation of learning state, failed writes/retry, explicit source learning rather than exposure, idempotent source saves, attributed payloads and fresh personal-sharing consent.
- The fresh production Chromium run passed **72/72 journeys**, including all prior multimedia/offline/recovery tests. New flows cover collection deletion/reorder/rename/retry, source details and exact-card entry, resume and explicit progress, offline/corrupt-library source reading, sharing preview/cancellation/retry/fallback, and phone navigation at 320 and 390 pixels with keyboard access.
- Claude identified that simple Stack links could open a second Review and appear to lose its draft. A real browser regression failed on that implementation. The four main routes now use a persistent Tabs group, preserving recall drafts and Explore searches through repeated switching. Public URLs remain unchanged. Route moves required a preview restart to regenerate Expo's typed route declarations.
- A domain regression reproduced a renamed Pocket absorbing an incoming custom collection by name. Pocket now matches only its stable ID. Other custom-name/ID collision semantics remain conservative and documented: older backups may restore old names/deleted collections, and differing names with the same ID are preserved separately.
- Sharing uses only the previewed idea text and source attribution, never reflections, prompts, history or collection names. Altered text under a catalog ID needs personal consent too. Public citation checks reject local/credentialed destinations and obvious secret query parameters. Android reports only that its share sheet opened; iOS/web cancellation is distinct. Browser sharing is a controlled operating-system boundary fixture, not evidence of delivery to a recipient.
- The first combined browser run passed 69/71: an author assertion also matched the hidden previous screen, and a resume test left by a full document load before the asynchronous place save completed. Tests now follow the actual source link and wait for explicit learned success; no arbitrary delay or private storage polling was added. A subsequent navigation test caught the missing web selected state; explicit `aria-selected` fixed it.

Physical iPhone tab layout, Dynamic Type/VoiceOver, native share-sheet cancellation, installed offline behavior and native playback remain unverified. No signed App Store build, hosted sync or public sharing service is claimed. The source overview uses original topic art, not licensed book covers; editorial volume has not increased in this pass.

## Read/Watch/Try — 2026-11-29

Baseline `9ed1776` was a text-first preview with narration refinements. Cody explicitly requested videos and interactives and chose both original explainers and source videos. This milestone implements the [multimedia contract](spec/multimedia-preview-contract.md); the [parity ledger](spec/parity-ledger.md) records the wider product work still missing.

- Strict TypeScript, ESLint and **90 domain tests** pass. New coverage includes deterministic selection/redshift/contrast models, input limits, source/video references, format filtering, mixed variety without replacing interests, exhaustion and stable presentation after exposure/reranking.
- A fresh production web export passes **all 59 Chromium journeys**. New journeys prove direct Watch/Try access, an initially reachable Play button, real bundled MP4 decoding/time advance, video↔speech exclusion, background cancellation without auto-resume, online-source opt-in/unload, all three labs, keyboard prediction focus and offline cold launch/play/seek/lab use.
- Source-player requests use a controlled publisher-frame fixture in browser tests. This proves application privacy/loading behavior, not real YouTube playback or regional/account availability. Live oEmbed and first-party source checks are recorded in [media provenance](media-provenance.md). No third-party video, thumbnail or transcript was copied into the repository.
- The generated originals were fully decoded: H.264/yuv420p, 540×960, 20 seconds, 240 frames and no audio, with faststart. Posters and late frames were inspected; originals include burned captions, VTT and transcripts. The nine shipped media files total **558,386 bytes**. The [generator](../scripts/generate-lesson-videos.mjs) and its source/rights records are maintained with the assets.
- Expo's dependency-version check and **20/20 Doctor checks** pass. `expo-video`, `expo-asset` and `react-native-webview` use SDK58-resolved versions. The SDK installer hit the already-known Windows nested-npm launcher issue; the outer `npm install` completed the resolved manifest and reported zero vulnerabilities. No global npm/tool repair was made.
- Fresh web, iOS and Android JavaScript exports pass, including all nine original media assets. These are not signed builds or physical-device evidence.

Parent-observed red/green cycles covered the ignored Watch filter, missing Watch control, first-card interest regression, stale Play completion, sub-200px source frame, mixed-card format loss after reranking, keyboard focus loss and offline Range returning200 instead of206. The service worker now serves single video ranges and rejects unsatisfiable ranges with416; the offline journey plays and seeks an actual cached original. A phone-viewport assertion caught Play below the fold; compact player context and leading controls fixed it. The first full suite then caught the Transcript heading displacing the idea heading in mixed cards; the main idea remains the first heading, preserving existing save/listen/error journeys.

A read-only integration review found the native source WebView needed Google's application-identity Referer header; it now uses the configured bundle/package identity. That fix is source/type/export-checked, not device-proven. Native sound, source playback, fullscreen, interruptions, VoiceOver, Dynamic Type and real iPhone airplane-mode acceptance remain pending. An old custom development binary needs rebuilding for the newly added native modules; the web preview does not. This milestone is not full Deepstash parity, public-launch catalog readiness or a signed App Store release.

## Audio controls follow-up — 2026-11-29

Against baseline `a2628ba`, the voice picker gains fixed-public-phrase auditions and 0.75×/1×/1.25×/1.5× speed choices. Speed follows the same session lifetime as voice choice; no library, backup or dependency changes are involved. Auditioning preserves the selected reader, and leaving the picker or foreground stops the sample.

Strict TypeScript, ESLint, 79 domain tests and all 48 Chromium journeys pass against a fresh production web export. Three new journeys cover sample selection/closure, background cancellation and speed across cards with a normal-rate reset. Each went red before its implementation: missing speed control, missing Preview voice control and a sample still speaking after backgrounding. The speech engine is replaced only at the browser API boundary; these tests verify options and lifecycle, not real audible quality. An initial stopped-server error was resolved before counting feature red/green evidence.

A read-only source review found no blocking regression in native/web rate mapping, ownership, cancellation, privacy or static-render snapshots. Physical iPhone sound, interruptions and VoiceOver remain unverified. The preview server was restarted with file watching enabled; it remains a development process, not an installed service or uptime guarantee.

Fresh web, iOS and Android JavaScript exports pass for this follow-up. No new native dependency or signing change was introduced. These exports are not a signed build or proof of physical-device audio behavior.

## Voice selection

Against baseline `5d6cd90`, Listen gains a searchable device/browser voice picker. Selection is shared across cards for the current app session, with an explicit device-default reset. Available voices are enumerated at runtime; web playback resolves the real voice object synchronously with the tap, while native playback uses Expo's voice identifier. A removed voice reports an error instead of silently falling back. No dependency, library schema, backup, hosted speech service or account was added.

Strict TypeScript, ESLint and 79 domain tests pass. A fresh production web export passes all 45 Chromium journeys. The first new journey failed on the missing Choose voice control before implementation, then passed with explicit voice selection, the next card and reset to device default. The second covers unavailable selection, empty enumeration and deliberate recovery through device default. Both substitute browser speech APIs at the system boundary; they establish selection and lifecycle behavior, not actual sound or iPhone voice availability. A read-only review checked native Expo identifiers, synchronous web playback, cancellation and server rendering; its screen-reader naming finding was fixed by including the current voice in the control's accessible label.

Physical iPhone voice quality, enumeration and VoiceOver acceptance remain pending. The choice is deliberately session-only and is not described as a portable or permanent preference. API references: [Expo SDK 58 Speech](https://docs.expo.dev/versions/v58.0.0/sdk/speech/) and [Web Speech voice enumeration](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis/getVoices).

Fresh web, iOS and Android JavaScript exports pass for voice selection. These do not establish native audio output; no new native module or rebuild requirement was introduced.

## Reading-continuation follow-up

Against baseline `269909b`, the feed gains deliberate foreground listening, Pocket gains collection-scoped saved search and a valid-story resume shelf, and book/article links open an exact card inside its source story. Unrelated or invalid card queries fall back to the saved place. Explore retains its search when returning from a matching card. No schema, catalog, dependency or review-scheduling changes are involved.

`npm run check` passes with 79 domain tests, strict TypeScript and zero ESLint warnings. `npm run test:web` creates a fresh production export and passes all 43 Chromium journeys at 390 by 844, including eight new journeys. New red/green cycles exercised missing feed listening, the missing resume shelf and saved search, ignored card queries, unsaved linked positions, missing matched-card links and standalone saved-card routing. The speech test substitutes only the browser voice engine, verifies that the current title reaches it and that navigation cancels speech; it does not establish audible output or voice quality. Existing failure/retry, backup and offline journeys still pass.

A read-only cross-check found that placing the full speech disclosure before the explanation could crowd the initial phone card. Listening now follows the body. The reviewer found no blocking data-loss or narration-cleanup issue in the reviewed slice; final saved-card routing was completed after that static review and is covered by the production journey. Native device, large-text and screen-reader acceptance remain pending.

Fresh iOS and Android Hermes JavaScript exports also pass for this follow-up. These are bundling checks on Windows, not signed builds or physical-device tests. No dependency changes required another install.

## Microlearning preview

At the initial preview milestone, strict TypeScript, ESLint, all 79 domain tests and all 35 Chromium journeys passed. Browser tests ran against a fresh static export. They covered interest setup/skip, frozen session order on saves, settled paging, hide/undo, deliberate learning after 24 hours, real file backups across browser contexts, source/story resume, private writing, stale drafts, recovery and failed writes. Added journeys covered optional self-assessed practice with a protected end action, foreground narration cleanup using a fake browser speech engine, and offline cold entry to new query/trailing-slash story routes, settings, Explore and new idea pages. A fake voice does not establish audio quality or actual platform voice availability.

Final web, iOS and Android JavaScript exports pass. Expo Doctor reported 20/20 checks passed with a remote bundled-metadata fetch warning; the separate Expo dependency check reported versions up to date. Installing the SDK-resolved speech dependency reported zero npm vulnerabilities. None of these checks signs a binary or establishes native device acceptance.

The first clean Linux CI run caught a web-only `tabIndex` prop on native Text that local generated Expo types had allowed. The prop now applies only on web. A local typecheck with the generated `expo-env.d.ts` temporarily absent also passes; the file was restored afterwards. This closes a clean-checkout typing gap, not an observed physical-device bug.

The feed and story screenshots were inspected at 390 by 844. Text has its own scrolling area on long cards; desktop/phone browser assertions check horizontal overflow. Physical touch, native screen readers, 200 percent text and landscape acceptance remain incomplete. The browser swipe test settles the pager programmatically; it does not establish natural touch behavior on iPhone or Android.

The team used the user-confirmed public interfaces and Matt's TDD/codebase-design skills. Parent-observed red/green cycles include topic filtering, ranking, rotation, source-story coverage and four data-review regressions. Those regressions preserve recovery on a subset merge, exclude dismissed resume targets, validate new story/card pairs without discarding old references, and keep an edited unreviewed personal idea's first due date. UI work was not uniformly test-first; the first browser test demonstrated the missing learning entry point on v0.3. A full browser run then caught duplicate sibling keys leaving an old narrator mounted, which a namespaced key fixed. Source-only reviews and temporary delegate smoke checks are not counted as device or browser evidence.

Editorial review corrected source embellishments, edition attribution and unsupported claims in the first new-card drafts. See [provenance and corrections](discovery-content.md). Stash contributes only selected retry-queue behavior with the pinned MIT notice in [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md); no upstream learning dataset or unlicensed clone code was copied. This is a testable preview, not completed public-launch parity or proof of superior learning outcomes.

## Personal ideas milestone

Strict TypeScript, ESLint, 50 domain tests, all 18 Chromium journeys, and web/iOS/Android JavaScript exports pass locally. New coverage exercises legacy migrations (including a valid 499,990-character v2 library), authoring, exact no-op edits, stale edits and grades, preserved reflections after editing, one-to-one variant merges, chain collisions, repeated imports, malformed Unicode, large Unicode/escaped backup round trips, recovery-space rejection and retry, and semantic no-op restores over old bytes. A separate agent wrote 12 domain regressions and reviewed the merge and recovery changes; that review caught the near-cap migration regression before completion.

Five new browser journeys exercise create/search/Pocket/recall/edit/reopen/export, failed-write draft retry, stale recall text, a full overlong paste with explicit discard confirmation, and writing plus static query-reader refresh while offline. These are phone-sized Chromium checks, not native device tests. Recovery writes are conservatively bounded below Android's documented per-row limit; a large combination of current, incoming and recovery libraries can be rejected even when each library fits alone. Real native quota, force-close and update acceptance remain untested.

The personal reader screenshot was inspected at 390-pixel width after editing; text, controls and saved reflection fit without horizontal overflow. The journey asserts the overflow bound and captures a fresh screenshot.

## Local evidence

- Strict TypeScript and ESLint checks pass.
- Domain tests cover persistence across reopening, concurrent writes/initialization, collection independence, v1 migration, backup round trips, merge collisions, stale previews, recovery write ordering, corrupt-data recovery, due gates and duplicate review submissions.
- Chromium journeys run against a freshly exported static app at a 390 × 844 viewport: read/save/reopen; corrupt data locked; failed-write retry; actual backup file download/import, cancellation, replacement and recovery; merge; invalid files; protected recall drafts; due-date return; and offline cold launch, reading, saving, recall and backup download.
- The main journey asserts no browser page errors and no horizontal document overflow. Its screenshot was visually inspected. This is a phone-sized browser test, not an iPhone test.
- Backup and recall screenshots were inspected at phone width. Web selection buttons now expose pressed state; the restore journey asserts it. Empty Pocket navigation and corrupt-recovery disabled states are covered in the journeys.
- Web static export and iOS/Android Hermes JavaScript exports pass. These do not build or sign native binaries.
- Expo Doctor: 20/20 checks passed.
- npm audit: zero reported vulnerabilities after the scoped fingerprint/minimatch override. Fingerprint generation was exercised with the override.

The initial browser run caught React hydration errors despite a completed save journey. A fixed initial server snapshot resolved the mismatch; the same page-error assertion passes after rebuilding.

An independent Claude audit reproduced a failed-undo defect that the original forward-restore tests missed: recovery could overwrite the copy it needed before an active write failed. The replacement recovery journal retains prior and pending copies, resolves the committed state against active bytes, and is tested through failure, restart and retry. Additional corrections preserve nonempty reflections during merge, pin active recall drafts during queue refresh, bind recovery confirmation to the displayed copy, and expose in-app reload. Content expansion preserved the original 12 idea objects exactly; the 24 additions have 89–96 words and produce 12 reads per topic.

A focused follow-up verified the original five findings were fixed and found an unreadable-journal save lock and false refresh message. Regression tests now cover confirmed damaged-history reset with raw-byte preservation, recovery-read failure, failed preservation, optional commit-marker failure, later active-key damage, and merging two distinct reflections. Browser tests exercise the reset and failed-refresh status. These final corrections were implemented and tested by the parent agent; they did not receive another independent review pass.

## Still to validate

No physical device or simulator was used. Test installation, cold launch, airplane-mode reading, persistence after force-close/update, VoiceOver, large text, safe areas and native collection sheets on iPhone. Android is also untested on a device. The Expo project is linked; Apple signing, TestFlight and App Store setup remain deferred while development stays local.

The exported web target now has a generated service worker and install manifest. Chromium network-off tests establish offline operation after successful installation; Safari/iPhone Add to Home Screen is still untested. The first cache test exposed an internal `_expo/.routes.json` file returning 404, and a subsequent cold-launch test exposed encoded bracket paths failing cache lookup. Excluding internal dotfiles and normalizing cache paths fixed those reproductions.

Data and recovery copies are device-local and unencrypted. Export a backup before uninstalling or clearing site data. Native Files/share-sheet behavior requires physical iPhone testing. Cloud sync, external AI, arbitrary document imports and narration are not part of this milestone. Review usefulness has not been measured against Deepstash or in a retention study.

GitHub Actions runs the checks, browser journeys and both platform exports on each push. Its current result is visible in the repository's Actions tab.

## Cloud build configuration

EAS CLI 27.11.0's own schema reader and profile resolver accepted all three iOS profiles: internal preview, unsigned simulator and store distribution. Each resolves the tested Node 24.19.0 runtime; the simulator flag is confined to the simulator profile. Checks and iOS JavaScript export pass with the added configuration.

The project is linked to `@cdracars/noodlepip` (ID `28a48170-14b6-4383-8d4a-e9b780acc3d8`), and authenticated `eas config --platform ios --profile preview --json` passed. Physical-device signing still needs an active Apple membership and a registered device. No certificate, provisioning profile, native `.ipa` or successful cloud build is claimed by these checks. Follow [the setup guide](ios-builds.md).
