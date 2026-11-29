/** Original comparison of the two company rows in Snow's 1855 Table IX.
 * Verified inputs and arithmetic caveat: docs/subject-diagram-facts.md.
 * Printed rates, not recomputed quotients, determine the bars.
 */
export interface SnowCompanyRow {
  readonly id: string;
  readonly company: string;
  readonly houses: number;
  readonly choleraDeaths: number;
  readonly publishedDeathsPerTenThousandHouses: number;
}

export interface SnowDiagramData {
  readonly title: string;
  readonly period: string;
  readonly measure: string;
  readonly sourceUrl: string;
  readonly sourceLabel: string;
  readonly checkedAt: string;
  /** Drawing scale only; not another observation from Snow's table. */
  readonly axisMaximum: number;
  readonly rows: readonly SnowCompanyRow[];
  readonly arithmeticNote: string;
  readonly interpretationLimit: string;
}

export const snowDiagram = {
  title: "Two water suppliers, one comparison",
  period: "First seven weeks of the 1854 epidemic",
  measure: "Published cholera deaths per 10,000 houses",
  sourceUrl: "https://archive.org/details/b28985266",
  sourceLabel:
    "John Snow, On the Mode of Communication of Cholera, second edition (1855), Table IX, printed page 86.",
  checkedAt: "2026-11-29",
  axisMaximum: 350,
  rows: [
    {
      id: "southwark-vauxhall",
      company: "Southwark and Vauxhall Company",
      houses: 40046,
      choleraDeaths: 1263,
      publishedDeathsPerTenThousandHouses: 315,
    },
    {
      id: "lambeth",
      company: "Lambeth Company",
      houses: 26107,
      choleraDeaths: 98,
      publishedDeathsPerTenThousandHouses: 37,
    },
  ],
  arithmeticNote:
    "The table prints 37 for Lambeth; its counts give about 37.5 when divided by houses and multiplied by 10,000. The bars retain the printed rates. The reason for the difference is not established here.",
  interpretationLimit:
    "Recorded association alone does not establish causation or remove confounding. These are deaths per house count, not cases per person or full-epidemic totals. This original comparison is not a Broad Street pump-handle map.",
} as const satisfies SnowDiagramData;
