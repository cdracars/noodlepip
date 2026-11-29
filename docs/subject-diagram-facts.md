# Verified inputs for original subject diagrams

Checked 2026-11-29. S112 covers factual inputs, not rights clearance or a finished drawing.

The delegated report contained useful candidate figures but also an unrelated Gutenberg ID (44888, _The Diary of a Freshman_), unsupported worldwide copyright claims and purported quotations. Root replaced those claims with the independently checked subset below. Exact epidemic start dates, individual instrument ranges, astronomical constants and reasons for historical arithmetic discrepancies remain unverified here.

## Snow: Table IX, printed page 86

Primary work: John Snow, _On the Mode of Communication of Cholera_, second edition, John Churchill, London, 1855. Root downloaded and visually inspected the scanned table from this [edition mirror](https://lru.praxis.dk/Lru/microsites/virksomhederiundervisningen/SSI_materiale/SSI%20ekstramateriale/c2-John%20Snows%20vaerk%20fra%201855%20om%20kolera-epidemien.pdf). The scan is also indexed as [Internet Archive b28985266](https://archive.org/details/b28985266). No scan or map is bundled.

Evidence: ignored `.expo/primary-snow-1855.pdf`, SHA-256 `5654cbaa446fd673e7b6dfd6b773cf85111647dc12dba8d58d7c39e929f77c8e`; PDF page 102 (zero-based 101), printed page 86. Text was extracted and `.expo/primary-snow-table.png` visually inspected. The initial Wikimedia request was refused and the web PDF reader hit its size limit; the named mirror supplied the inspected copy. PyMuPDF is only in ignored `.expo/pdf-tools`, not an app dependency.

The heading identifies the first seven weeks of the 1854 epidemic. Columns count houses, cholera deaths and deaths per 10,000 houses. The following paragraph refers to the subsequent period after August 26. This is not the first seven weeks of the year, all of 1854, cases per person, or a Broad Street pump-handle comparison.

| Group                          | Houses printed | Deaths printed | Rate printed per 10,000 houses | Independently calculated deaths / houses x 10,000 |
| ------------------------------ | -------------: | -------------: | -----------------------------: | ------------------------------------------------: |
| Southwark and Vauxhall Company |         40,046 |          1,263 |                            315 |                                       315.3873046 |
| Lambeth Company                |         26,107 |             98 |                             37 |                                        37.5378251 |
| Rest of London                 |        256,423 |          1,422 |                             59 |                                        55.4552439 |

Draw only the two company rows, using **printed rates** 315 and 37. Show period and denominator visibly. The text equivalent lists both underlying counts and each plotted rate. Explain that the Lambeth quotient is about 37.5 while the table prints 37; do not claim why. The Rest of London row has a larger discrepancy and is not plotted. This is an original data comparison, not a traced map. Recorded association alone does not establish causation or remove confounding.

## Webb: approximate observatory coverage

Primary references checked by root:

- NASA [Fact Sheet](https://science.nasa.gov/mission/webb/fact-sheet/), Key Facts, Wavelength Coverage: 0.6 to 28.5 micrometers.
- NASA [Webb FAQs](https://science.nasa.gov/mission/webb/faqs-full/), What is infrared radiation?: visible reference range 0.4 to 0.7 micrometers. Its overview elsewhere rounds Webb coverage to 0.6 to 28 micrometers.
- NASA [Telescope Overview](https://science.nasa.gov/mission/webb/science-overview/science-explainers/telescope-overview/) was directly read by root: Primary Mirror Basics comparison table and Wavelength Range section give 0.6 to 28.8 micrometers. The reason for the differing endpoints is not established here.

Compare visible **0.4 to 0.7** with **approximately 0.6 to 28.5 micrometers, as reported in NASA's fact sheet**. This is an observatory summary, not one instrument's absolute cutoff. State that NASA summaries use different upper endpoints. Label a logarithmic axis: equal distances mean equal ratios, not equal wavelength differences. State omissions: telescope images, sensitivity, throughput, detector detail and individual instrument coverage. No imported imagery or insignia.

## NOAA ratios cited in Release A

Root directly read NOAA NOS [What Causes Tides?](https://oceanservice.noaa.gov/education/tutorial_tides/tides02_cause.html), paragraphs following the inverse-cube explanation, on 2026-11-29. It gives approximate Sun/Moon mass ratio 27 million, distance ratio 390, direct gravitational attraction greater than 177 times and tide-generating force about half the Moon's.

Independent arithmetic from those rounded teaching inputs: 390 cubed = 59,319,000; 27,000,000 / 390 cubed = 0.4551661; 27,000,000 / 390 squared = 177.5147929. These are approximate comparisons, not exactly 0.500 or exact astronomical constants. No wording or diagram is copied. No tidal diagram is scheduled in S113/S114. Lunar-day timing, Fundy ranges and purported unrounded constants in the first report are outside this verified subset.
