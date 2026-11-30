# Tide lab review (S139 decision, S140 model, S141 gate)

Status: **AI-assisted source and instructional review, one reviewer.** Not published. Not integrated: no tide screen, diagram, or check exists yet. Not human expert review. No learners and no measured comprehension. This review does not show that the lab teaches anything.

## Sources read

Read directly by this review, 2026-11-29:

- NOAA NOS "What Causes Tides?": https://oceanservice.noaa.gov/education/tutorial_tides/tides02_cause.html
- NOAA NOS "Tidal Variations": https://oceanservice.noaa.gov/education/tutorial_tides/tides06_variations.html
- NOAA NOS "Tidal Cycles": https://oceanservice.noaa.gov/education/tutorial_tides/tides07_cycles.html
- NOAA NOS "Other Effects": https://oceanservice.noaa.gov/education/tutorial_tides/tides08_othereffects.html
- NASA NSSDC Moon fact sheet: https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html

The NOAA manual is about 20 MB and was not needed. Claims are paraphrased; no quotations are used.

Scope: the tracked model and test files (`src/domain/tide-model.ts`, `src/domain/tide-model.test.ts`) and the S139 section of `docs/interactive-content.md` were read only. Nothing was edited except this file. This review ran no typecheck, suite, export, server or UI.

## Verification of claims

| Claim                                                                                                                                          | Source                       | Result                                                                                                                |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Tide-generating force falls with the cube of distance                                                                                          | tides02, "Tidal forces"      | Verified. Model uses `(1/d)^3`.                                                                                       |
| Sun's mass is about 27 million times the Moon's                                                                                                | tides02, "Our sun"           | Verified. That paragraph also says "larger" where it means mass; lab copy should say mass.                            |
| Sun is about 390 times farther; its tidal force is about half the Moon's                                                                       | tides02, "Our sun", "Thus"   | Verified.                                                                                                             |
| Sun's gravitational attraction on Earth is over 177 times the Moon's                                                                           | tides02, "Our sun"           | Verified. Must appear in lab copy (R1).                                                                               |
| Aligned Sun and Moon add (spring); right angles partly cancel (neap)                                                                           | tides06, first paragraphs    | Verified. "Partly" supports a reduced quarter index, not zero.                                                        |
| Solar tide is about half the lunar one and is a variation of it                                                                                | tides06, first paragraph     | Verified.                                                                                                             |
| Perigee raises and apogee lowers the Moon's tidal force                                                                                        | tides06, distance paragraphs | Verified qualitatively. NOAA gives no numeric ratio.                                                                  |
| Moon mean perigee about 363,300 km, mean apogee about 405,500 km, about 357,000–407,000 km over the year                                       | NASA fact sheet              | Verified. The derived realistic band (about 0.93–1.06 of the mean of perigee and apogee) is this review's arithmetic. |
| Gulf of Mexico shores often have one high and one low a day; the U.S. West Coast has mixed tides; the East Coast is more typically semidiurnal | tides07                      | Verified.                                                                                                             |
| Funnel bays magnify tides; Bay of Fundy tides are over 15 m; some inland bays with inlets are non-tidal                                        | tides08                      | Verified.                                                                                                             |
| Strong offshore wind lowers water and onshore wind piles it up; pressure also changes sea level                                                | tides08                      | Verified.                                                                                                             |

Story source: the Release A tides story is in the tracked file `src/domain/release-a.ts`, with its provenance row in `docs/release-a-provenance.md`. The NOS pages it cites (tides07 and tides08) now check out.

## Corrections to the earlier review

- The current limit text already includes orbital inclination. The earlier claim that it was omitted was wrong. The missing condition was the equatorial, zero-declination idealization. Root has now added it.
- The Release A story is a tracked source file, not a git-ignored generated cache. The earlier statement was wrong.
- The earlier note that the tides07/08 claims were unchecked is resolved; see the table.

## Model conditions resolved

- **Naming.** The field is `rangeIndex`, and the limit text calls it an idealized index. (Earlier naming issue, limit g.)
- **Limits.** The limit names the equatorial, zero-declination idealization, a fixed Sun distance, and no lag or timing, and states it is not a water height, local tide or forecast. (Limits b, c, d.)
- **Out-of-band values.** A code comment marks distances outside the planned 0.95–1.05 UI band as hypothetical comparisons. The domain still accepts any finite positive value. (Limit e, domain part only.)
- **Citations.** The model cites the tides02 lead phrases "Our sun" and "Thus" and the tides06 first paragraphs, not paragraph numbers. (Citation issue, resolved.)
- **Precision.** The planned UI shows about two significant figures. The test pins 1e-12 for arithmetic only. (Limit f, planned.)
- **Tests.** The five tests pass on Node v24.19.0 (re-run by this review). Root reports a strict project typecheck pass; this review did not run it.
- **Numerical check.** A scratch script outside the repo confirmed the index equals two-thirds of the longitudinal range of the equilibrium tidal potential, for distances 1, 0.93, 1.06 and 0.5.

## Derivation status

The sum/difference rule is derived by this review as an authored idealized math check. It is **not** a primary-source proof and not a published derivation. The argument: for a point on the equator with the bodies in the equatorial plane, the tide-raising potential has a constant part and a semidiurnal (cos 2x) part. The two bodies' semidiurnal terms add when aligned and are 180° apart at right angles, so the semidiurnal amplitude is proportional to `L + S` or `|L − S|`, with `L = (1/d)^3` and `S = 27e6/390^3`. NOAA states the qualitative result and the inverse-cube rule; it does not give this equation. No primary equation was found, so the sum/difference step should be cited as the model's own assumption, not as NOAA's.

## Remaining required before UI, copy or check ship

- **R1.** Explained result must state the Sun's total pull is over 177 times the Moon's, while its tidal effect is about half.
- **R2.** Explained result must say the number is an idealized index, not water height, local tide, forecast, or a spring/neap ratio for any coast.
- **R3.** Explain before predicting why a closer Moon widens the quarter index (the lunar term then exceeds the solar term), or make that prediction optional. Keep UI distance inside the planned 0.95–1.05 band.
- **R4.** Diagram rules when built: no two equal bulges; Sun bulge smaller than Moon's, at scale or labeled not to scale; equatorial idealization labeled; original artwork only.
- **R5.** Display about two significant figures. No four-decimal results and no "2.7 times" claim without the R2 caveat.
- **R6.** No day, date, season or timing language in lab copy; no claim that the largest tide falls on the phase day.
- **R7.** Optional inline check: a proposed version has the keyed answer in the middle of three options, with lengths 43 versus 47 and 42 characters, and a mechanism option reading "reinforces lunar contribution". Not run yet. Audit it with `scripts/report-check-cues.mjs` (fixture mode) and review its wording for cues before UI completion. A length-balance audit is a shortcut screen, not a validity test.
- **R8.** S141 journey: keyboard operation, 320 CSS px layout and unchanged learned count, unverified until built.
- **R9.** Link the Release A story only after its wording is consistent with R1–R6.

## Bounded prototype limits (acceptable as approved)

Timeless model; no meters, dates or times; four canonical phases only; equatorial zero-declination idealization; fixed Sun distance; no coastline, depth, friction or weather; nothing saved; no XP; no learned marks.

## Learning claims

The lab may say learners can test a prediction and see an idealized index explained. It may not say it teaches tides, improves understanding, or matches local tide behavior.

## Evidence categories

- **This document:** AI-assisted source, model and planned-copy review. One reviewer; no learners; no measured outcome.
- **Human expert review:** not done. No "expert-reviewed" label applies.
- **Measured comprehension:** not done. No learning gain is claimed.

## Verdict

- **Model (`tide-model.ts`):** core conditions resolved. It is mathematically correct for its stated idealization and sourced to the NOS and NASA facts above. The derivation step is this review's authored check, not a published result.
- **Instructional plan:** conditionally acceptable as a bounded prototype. R1–R9 remain required before the lab ships or is described as complete.
- **Status:** not published; not integrated; no UI, diagram, check or journey built. This review does not establish educational effectiveness.
