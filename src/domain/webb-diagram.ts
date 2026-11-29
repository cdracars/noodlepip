/**
 * Approximate wavelength-band comparison for the Webb story card.
 *
 * Every number here comes from the verified subset in docs/subject-diagram-facts.md.
 * The visible text list and the drawn bands both read from this one object, so they
 * share factual inputs; rendering and geometry still require verification.
 */

export interface SourceCitation {
  readonly label: string;
  readonly url: string;
  readonly location: string;
  readonly retrievedOn: string;
}

export type WavelengthBandId = "visible-reference" | "webb-observatory";

export interface WavelengthBand {
  readonly id: WavelengthBandId;
  readonly name: string;
  readonly lowerMicrometers: number;
  readonly upperMicrometers: number;
  readonly citation: SourceCitation;
}

export interface UpperEndpointVariant {
  readonly citation: SourceCitation;
  readonly upperMicrometers: number;
}

export interface WebbDiagramData {
  readonly title: string;
  /** Display axis choice. It is not a factual claim about Webb or light. */
  readonly plotDomainMicrometers: readonly [number, number];
  readonly tickMicrometers: readonly number[];
  /** Exactly two bands: the visible reference first, then the Webb observatory. */
  readonly bands: readonly [WavelengthBand, WavelengthBand];
  readonly upperEndpointVariants: readonly UpperEndpointVariant[];
}

export type WebbDiagramParseResult =
  | { readonly ok: true; readonly data: WebbDiagramData }
  | { readonly ok: false; readonly errors: readonly string[] };

export interface BandPlacement {
  readonly start: number;
  readonly width: number;
}

export interface WebbTick {
  readonly micrometers: number;
  readonly label: string;
  readonly fraction: number;
}

const FAQ_URL = "https://science.nasa.gov/mission/webb/faqs-full/";
const FACT_SHEET_URL = "https://science.nasa.gov/mission/webb/fact-sheet/";
const TELESCOPE_OVERVIEW_URL =
  "https://science.nasa.gov/mission/webb/science-overview/science-explainers/telescope-overview/";
const CHECKED_ON = "2026-11-29";

const RAW_WEBB_DIAGRAM = {
  title: "Wavelengths: visible light and Webb's approximate coverage",
  plotDomainMicrometers: [0.4, 30],
  tickMicrometers: [1, 3, 10, 30],
  bands: [
    {
      id: "visible-reference",
      name: "Visible light (reference)",
      lowerMicrometers: 0.4,
      upperMicrometers: 0.7,
      citation: {
        label: "NASA Webb FAQs",
        url: FAQ_URL,
        location: 'Question "What is infrared radiation"',
        retrievedOn: CHECKED_ON,
      },
    },
    {
      id: "webb-observatory",
      name: "Webb observatory (approximate)",
      lowerMicrometers: 0.6,
      upperMicrometers: 28.5,
      citation: {
        label: "NASA Webb fact sheet",
        url: FACT_SHEET_URL,
        location: "Key Facts, Wavelength Coverage",
        retrievedOn: CHECKED_ON,
      },
    },
  ],
  upperEndpointVariants: [
    {
      citation: {
        label: "NASA Webb FAQs",
        url: FAQ_URL,
        location: "Overview, which rounds Webb coverage",
        retrievedOn: CHECKED_ON,
      },
      upperMicrometers: 28,
    },
    {
      citation: {
        label: "NASA Webb Telescope Overview",
        url: TELESCOPE_OVERVIEW_URL,
        location:
          "Primary Mirror Basics: Webb vs. Hubble, Wavelength Range row",
        retrievedOn: CHECKED_ON,
      },
      upperMicrometers: 28.8,
    },
  ],
} satisfies WebbDiagramData;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isNumberArray(value: unknown): value is number[] {
  return Array.isArray(value) && value.every(isFiniteNumber);
}

function isNumberPair(value: unknown): value is [number, number] {
  return isNumberArray(value) && value.length === 2;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isCalendarDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
}

function citationErrors(value: unknown, path: string): string[] {
  if (!isRecord(value)) return [`${path} must be an object`];
  const errors: string[] = [];
  if (!isNonEmptyString(value.label)) errors.push(`${path}.label is missing`);
  if (!isNonEmptyString(value.location)) {
    errors.push(`${path}.location is missing`);
  }
  if (typeof value.url !== "string" || !value.url.startsWith("https://")) {
    errors.push(`${path}.url must be an https link`);
  }
  if (!isCalendarDate(value.retrievedOn)) {
    errors.push(`${path}.retrievedOn must be a YYYY-MM-DD date`);
  }
  return errors;
}

function bandErrors(value: unknown, path: string): string[] {
  if (!isRecord(value)) return [`${path} must be an object`];
  const errors: string[] = [];
  if (!isNonEmptyString(value.name)) errors.push(`${path}.name is missing`);
  if (!isFiniteNumber(value.lowerMicrometers)) {
    errors.push(`${path}.lowerMicrometers must be a number`);
  }
  if (!isFiniteNumber(value.upperMicrometers)) {
    errors.push(`${path}.upperMicrometers must be a number`);
  }
  if (
    isFiniteNumber(value.lowerMicrometers) &&
    isFiniteNumber(value.upperMicrometers) &&
    value.lowerMicrometers >= value.upperMicrometers
  ) {
    errors.push(`${path} lower edge must be below its upper edge`);
  }
  return [...errors, ...citationErrors(value.citation, `${path}.citation`)];
}

/**
 * Validates unknown input. Returns the typed data or every problem found.
 * It never throws, so a bad source record cannot quietly reach the screen.
 */
export function parseWebbDiagramData(input: unknown): WebbDiagramParseResult {
  if (!isRecord(input)) {
    return { ok: false, errors: ["diagram data must be an object"] };
  }
  const errors: string[] = [];
  if (!isNonEmptyString(input.title)) errors.push("title is missing");

  const domain = isNumberPair(input.plotDomainMicrometers)
    ? input.plotDomainMicrometers
    : undefined;
  const domainValid =
    domain !== undefined && domain[0] > 0 && domain[0] < domain[1];
  if (!domainValid) {
    errors.push(
      "plotDomainMicrometers must be two increasing positive numbers",
    );
  }

  const ticks = input.tickMicrometers;
  if (!isNumberArray(ticks)) {
    errors.push("tickMicrometers must be a list of numbers");
  } else if (
    domainValid &&
    ticks.some((tick) => tick < domain[0] || tick > domain[1])
  ) {
    errors.push("every tick must lie inside plotDomainMicrometers");
  }

  const bands = input.bands;
  if (!Array.isArray(bands) || bands.length !== 2) {
    errors.push("bands must contain exactly two entries");
  } else {
    const [visible, webb] = bands as unknown[];
    errors.push(...bandErrors(visible, "bands[0]"));
    errors.push(...bandErrors(webb, "bands[1]"));
    if (isRecord(visible) && visible.id !== "visible-reference") {
      errors.push("bands[0] must be the visible reference");
    }
    if (isRecord(webb) && webb.id !== "webb-observatory") {
      errors.push("bands[1] must be the Webb observatory");
    }
    if (domainValid) {
      for (const [index, band] of [visible, webb].entries()) {
        if (
          isRecord(band) &&
          isFiniteNumber(band.lowerMicrometers) &&
          isFiniteNumber(band.upperMicrometers) &&
          (band.lowerMicrometers < domain[0] ||
            band.upperMicrometers > domain[1])
        ) {
          errors.push(`bands[${index}] must lie inside plotDomainMicrometers`);
        }
      }
    }
  }

  const variants = input.upperEndpointVariants;
  if (!Array.isArray(variants) || variants.length === 0) {
    errors.push("upperEndpointVariants must list at least one source");
  } else {
    variants.forEach((variant, index) => {
      if (!isRecord(variant) || !isFiniteNumber(variant.upperMicrometers)) {
        errors.push(
          `upperEndpointVariants[${index}].upperMicrometers must be a number`,
        );
      }
      errors.push(
        ...citationErrors(
          isRecord(variant) ? variant.citation : undefined,
          `upperEndpointVariants[${index}].citation`,
        ),
      );
    });
  }

  if (errors.length > 0) return { ok: false, errors };
  // The checks above establish the shape; the cast records that they did.
  return { ok: true, data: input as unknown as WebbDiagramData };
}

const parsedDiagram = parseWebbDiagramData(RAW_WEBB_DIAGRAM);
if (!parsedDiagram.ok) {
  throw new Error(
    `Invalid Webb diagram data: ${parsedDiagram.errors.join("; ")}`,
  );
}

export const webbDiagramData: WebbDiagramData = parsedDiagram.data;

/** Position from 0 to 1 on a logarithmic axis: equal ratios give equal distances. */
export function logFraction(
  micrometers: number,
  domain: readonly [number, number],
): number {
  const low = Math.log10(domain[0]);
  const high = Math.log10(domain[1]);
  return (Math.log10(micrometers) - low) / (high - low);
}

export function bandPlacement(
  band: WavelengthBand,
  domain: readonly [number, number],
): BandPlacement {
  const start = logFraction(band.lowerMicrometers, domain);
  const end = logFraction(band.upperMicrometers, domain);
  return { start, width: end - start };
}

export function webbDiagramTicks(data: WebbDiagramData): readonly WebbTick[] {
  return data.tickMicrometers.map((micrometers) => ({
    micrometers,
    label: String(micrometers),
    fraction: logFraction(micrometers, data.plotDomainMicrometers),
  }));
}

/** The visible list. It is the primary text equivalent of the drawing. */
export function webbDiagramTextEquivalent(
  data: WebbDiagramData,
): readonly string[] {
  const [visible, webb] = data.bands;
  const plotLow = data.plotDomainMicrometers[0];
  const plotHigh = data.plotDomainMicrometers[1];
  const variantText = data.upperEndpointVariants
    .map(
      (variant) =>
        `${variant.citation.label} gives ${webb.lowerMicrometers} to ${variant.upperMicrometers} micrometers`,
    )
    .join("; ");
  return [
    `Visible reference light: ${visible.lowerMicrometers} to ${visible.upperMicrometers} micrometers, from ${visible.citation.label}, ${visible.citation.location}.`,
    `Webb observatory coverage: approximately ${webb.lowerMicrometers} to ${webb.upperMicrometers} micrometers, as reported in NASA's fact sheet, ${webb.citation.location}.`,
    "This is an observatory summary, not one instrument's absolute cutoff.",
    `NASA summaries use different upper endpoints: ${variantText}. Treat the upper edge as approximate.`,
    "Scale: logarithmic. Equal distances mean equal ratios, not equal wavelength differences.",
    `Plot axis from ${plotLow} to ${plotHigh} micrometers is a plot axis choice, not a factual claim.`,
    "Not shown: telescope images, sensitivity, detector details, and individual instrument coverage.",
  ];
}
