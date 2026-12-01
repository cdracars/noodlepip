# S142: evidence for an illustrative confined-aquifer drawdown model

Research date: **2026-11-30, America/Chicago**; retrieval and independent arithmetic crossed into **2026-12-01 UTC**. Assignment context: `work/final-40`, comparison baseline `2794f37` (supplied by coordinator; no Git operations performed). Evidence only; no task credit, publication approval, field calibration or actual-well forecast. The existing tides lesson is retained by the assignment; no tidal coupling is proposed here.

## Finding and source access

A pure, steady-state confined-aquifer Thiem model is supportable for illustrating how pumping rate, transmissivity and radial distance affect a **relative hydraulic-head reduction**. The model needs an explicit outer reference condition. It cannot derive that boundary from the three other inputs.

The primary equation text directly read was Woessner, Stringer and Poeter's _An Introduction to Hydraulic Testing in Hydrogeology_, published **September 18, 2023** by The Groundwater Project ([publisher metadata](https://books.gw-project.org/an-introduction-to-hydraulic-testing-in-hydrogeology/)). Its authors develop the equations themselves. The following links identify actual sections and equation numbers, rather than search summaries:

- [Section 7.1, equations (16) and (17), Figure 19](https://books.gw-project.org/an-introduction-to-hydraulic-testing-in-hydrogeology/chapter/steady%E2%80%91state-conditions-in-a-confined-groundwater-system/): confined Thiem relation, dimensions and steady-state storage distinction.
- [Section 6.3, assumptions 1-12](https://books.gw-project.org/an-introduction-to-hydraulic-testing-in-hydrogeology/chapter/general-assumptions-used-to-develop-analytical-well-hydraulic-equations/): analytical idealizations.
- [Section 3.2, opening three paragraphs and Figures 7-9](https://books.gw-project.org/an-introduction-to-hydraulic-testing-in-hydrogeology/chapter/the-cone-of-depression-under-steady%E2%80%91state-conditions/): steady state requires external inflow balancing withdrawal.
- [Section 12.1, equations (85)-(92)](https://books.gw-project.org/an-introduction-to-hydraulic-testing-in-hydrogeology/chapter/special-considerations-when-using-drawdown-data-from-a-pumping-well/): formation drawdown versus additional well losses; dependence on an assumed zero-drawdown radius.

All four sections were retrieved and read in full at the relevant passages on this research date. This report paraphrases the science and derives its own example; it supplies no permission to copy the book's prose, figures or example.

**USGS preference and limitation.** The specifically relevant USGS locator is Franke, Reilly, Haefner and Simmons, **1990**, _Study guide for a beginning course in ground-water hydrology: Part I_, Open-File Report 90-183, Note (4-3), printed **pp. 137-139**, “Derivation of the Thiem Equation for Confined Radial Flow.” The [USGS report landing page](https://pubs.usgs.gov/of/1990/ofr90-183/) and [table of contents](https://pubs.usgs.gov/of/1990/ofr90-183/html/toc.html) were directly retrieved with ordinary HTTP GETs (200). The [chapter PDF](https://pubs.usgs.gov/of/1990/ofr90-183/pdf/ofr_90-183_e.pdf#page=9) places the start of printed p. 137 at PDF page 9, with the final equation on printed p. 139 / PDF page 11. These page locations were exposed by search-index extraction, **not independently verified by opening the PDF**: web-reader PDF requests returned 403. Lohman's **1972** [USGS Professional Paper 708](https://pubs.usgs.gov/publication/pp708), printed p. 11, is another locator; its PDF was likewise inaccessible to the reader. Neither inaccessible PDF is treated as directly inspected evidence here. No dependency was installed to overcome the access limitation. The directly inspected authored derivation above is sufficient for the illustrative equation; a requirement for directly inspected USGS PDF evidence specifically would remain open.

## Equation, sign and units

Use positive **withdrawal magnitude** `Q >= 0`, with `r1 < r2`. Section 7.1 equation (17) gives:

```text
T = Q * ln(r2 / r1) / [2*pi*(h2 - h1)]
T = K*b
```

`h1` and `h2` are hydraulic heads relative to the same datum; the more distant head `h2` is higher for withdrawal. `T` is transmissivity, `K` hydraulic conductivity, and `b` constant confined-aquifer thickness. Use one consistent unit system:

| Quantity                   | Suggested unit | Dimension     |
| -------------------------- | -------------- | ------------- |
| Q                          | m^3/day        | length^3/time |
| T                          | m^2/day        | length^2/time |
| K, if exposed              | m/day          | length/time   |
| b, r1, r2, head difference | m              | length        |

`ln` means the natural logarithm, and its radius ratio is dimensionless. Section 7.1 explains why storativity is absent: head does not change with time at steady state and no water is released from aquifer storage.

**Source caveats.** Section 7.1 labels Q “negative for withdrawal” beside differential equation (16), while its final equation (17) and positive-pumping example use the positive withdrawal magnitude convention above. Its example also says 55 m in the narrative but substitutes 50 m. Do not copy either inconsistency into the app. The worked example below is newly chosen and independently calculated.

## Explicit reference boundary and mathematical domain

Rearranging the two-radius relation ourselves gives:

```text
h(R) - h(r) = Q/(2*pi*T) * ln(R/r)
```

Define the app's output `s(r)` as **model drawdown relative to an assumed fixed outer head**, setting `h(R) = h0` and `s(R) = 0`:

```text
s(r) = h0 - h(r) = Q/(2*pi*T) * ln(R/r)
     = Q/(2*pi*K*b) * ln(R/r)     [only when T is derived from K and b]
```

This is an explicit finite circular boundary condition, chosen for the illustration. `R` is an **assumed outer reference distance**, not an estimated radius of influence, a detected boundary, a reach of damage or a distance beyond which a real well has no effect. Relative to the outer reference, the formula gives a head difference even without knowing an absolute head. Calling it a reduction from an original head additionally assumes the original head was uniform and equal to `h0`.

In this proposed annular model use `0 < r_min <= r <= R`, `R > r_min`, finite `T > 0` and finite `Q >= 0`. The lower cutoff is a display/model exclusion, not a measured well radius. Do not evaluate at the center or inside a well. At `r=R` the result is exactly zero; at zero withdrawal the relative reduction is zero everywhere in the domain. At `r>R` the logarithm becomes negative, which is outside this model's domain rather than a predicted rise. At `r -> 0` it diverges, so a center pixel cannot stand for a finite pumping-well level.

Section 3.2 establishes that sustained steady-state withdrawal requires balancing inflow from outside aquifer storage. For this finite illustration, maintaining `h(R)` supplies that inflow mathematically. It does not identify a lake, river, recharge rate or actual source of water. A nonzero withdrawal with a finite unchanged head imposed at infinity is not this solution: for fixed Q and T, `ln(R/r)` grows without bound as `R -> infinity`. Do not present the chosen finite-boundary model as an infinite confined aquifer reaching permanent equilibrium without replenishment.

## Assumptions and interpretation limits

The model adopts the relevant idealizations in Section 6.3: constant withdrawal; homogeneous, isotropic properties; horizontal radial Darcy flow; fixed thickness; constant fluid properties; a fully penetrating ideal well; negligible wellbore storage, skin and well-entry losses; no other wells or varying background head. Add nonleaky upper and lower confinement with the aquifer remaining saturated. Its finite outer head condition is explicitly specified above rather than silently inheriting that section's generic infinite-extent idealization.

Confinement must remain valid throughout the modeled domain. A drawdown number alone cannot establish this: the app has no initial pressure head or aquifer-top elevation. In particular, `s < b` is not proof of confinement or hydraulic safety. The output is a conceptual pressure-head reduction, not movement of the ground, a mapped water table or predicted depth below land.

Section 12.1 distinguishes formation drawdown from additional losses inside a pumping well. This illustration excludes those losses and makes no claim to predict a real pumped-well water level. Its assumed outer reference must be disclosed; choosing a large number does not measure it. No output describes time to equilibrium, recovery, ground deformation, contamination, water quality, sustainable yield, safe pumping, permissions or real-well operation. Retaining the tides lesson does not mean including tides in this steady-state groundwater calculation.

## Illustrative defaults and bounded controls

The following are **editorial/model-design proposals**, not measured aquifer properties, source-recommended operating values, calibrated values or a geological range. They are deliberately round to make arithmetic inspectable. Root may adopt these bounds or document other bounded illustrative choices.

| Input                | Proposed default | Proposed supported app domain  |
| -------------------- | ---------------- | ------------------------------ |
| Withdrawal Q         | 1,000 m^3/day    | 0 to 2,000 m^3/day             |
| Transmissivity T     | 500 m^2/day      | 100 to 2,000 m^2/day           |
| Observation radius r | 10 m             | 1 to 1,000 m                   |
| Outer reference R    | 1,000 m          | fixed; visibly labeled assumed |

Prefer one transmissivity input. An optional explanation can show `K=25 m/day`, `b=20 m`, hence `T=500 m^2/day`; those two factors are invented for arithmetic, too. If separate K and b controls are chosen, validate each as finite and strictly positive and validate their product. Do not expose an independent T control at the same time without making the relationship unambiguous.

The most extreme combination in the proposed rectangle, `Q=2000`, `T=100`, `r=1`, `R=1000`, produces about **21.9881 m**. That is only a numerical envelope for rendering; it is not a tolerable or physically validated drawdown. Any graphic should say it depicts hydraulic head, disclose vertical exaggeration if used, and leave the center excluded.

## Independent numerical example

Using the proposed default values, independently evaluated with PowerShell's .NET `System.Math` functions on the research date:

```text
Q/(2*pi*T) = 1000/(2*pi*500) = 1/pi metres
R/r = 1000/10 = 100
ln(100) = 4.605170185988092
s(10) = ln(100)/pi = 1.4658711977588557 m
```

An independent log-base rearrangement gave the same double-precision result:

```text
[1000*ln(10)/(2*pi*500)] * log10(1000/10)
= 1.4658711977588557 m
```

Additional directly calculated checkpoints with Q=1000, T=500 and R=1000:

| r (m) | s(r) (m), rounded for inspection |
| ----- | -------------------------------- |
| 1     | 2.1988067966382832               |
| 10    | 1.4658711977588557               |
| 100   | 0.7329355988794278               |
| 500   | 0.2206356001526516               |
| 1,000 | 0                                |

Algebraic consequences useful to the implementer: at fixed geometry doubling Q doubles s; doubling T halves s; increasing r lowers s until it reaches zero at R. These are properties of this formula, not empirical findings about a site. No application code or application tests were run to obtain these figures.

## Numerical implementation boundaries for root

These are engineering deductions from the expression, not additional hydrogeological claims:

1. Validate all inputs before arithmetic, including zero-withdrawal handling. Reject nonnumbers, NaN, infinities, negative Q, nonpositive T/K/b/r/R and radii outside the chosen supported domain. A zero Q must not conceal an invalid T or radius.
2. Use natural logs. Replacing `ln` with `log10` without multiplying by `ln(10)` changes the answer by a factor of approximately 2.302585. All lengths must share a unit, and Q and T must share their time unit.
3. For unrestricted positive finite inputs, `R/r` can overflow even though its logarithm is representable; `ln(R)-ln(r)` avoids the intermediate ratio overflow. That difference can lose relative accuracy when R and r are almost equal. The proposed bounded domain avoids overflow; a close-boundary implementation may use `log1p((R-r)/r)` with validated bounds. Neither numerical rearrangement extends the physical model.
4. Finite inputs alone do not guarantee finite intermediate or final values. A very small positive T can make Q/T overflow; `K*b` can overflow or underflow to zero, and `2*pi*T` can overflow. Bound inputs, validate derived T and the final result, and reject unrepresentable results rather than displaying Infinity/NaN or silently substituting zero.
5. Treat r=R and Q=0 explicitly after validation for an exact zero. Never silently clamp invalid radius, T or an excessive result into a plausible value. Rounding belongs in display formatting; keep the finite internal value for comparisons.

No scientific blocker was found for this explicitly bounded, illustrative model. The **direct-USGS-PDF inspection gap** is retained above. Implementation, acceptance testing, provenance integration, any branch backup and all task accounting remain the coordinator's work. Only this report was written; no source, runtime, tests, Git state, server, exports, dependencies, contacts or data collection were changed.
