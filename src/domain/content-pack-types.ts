import type { Idea } from "./catalog.ts";
import type { Story } from "./stories.ts";
import type { ComprehensionCheck } from "./checks.ts";
import { canonicalContentLanguage } from "./content-language.ts";

/** Initial editorial payload allowlist; this is not a determination of source rights. */
export type ContentPackLicense = "MIT" | "CC0-1.0";
/** Conservative format guards, not storage quota or available-space guarantees. */
export const contentPackLimits = {
  idCharacters: 80,
  titleCharacters: 120,
  descriptionCharacters: 1000,
  versionCharacters: 128,
  sizeBytes: 64 * 1024 * 1024,
  cardCount: 1000,
} as const;
export interface ContentPackManifest {
  readonly packId: string;
  readonly version: string;
  readonly title: string;
  readonly description: string;
  /** Exact downloaded payload bytes; SHA-256 covers those same bytes, not this manifest. */
  readonly sizeBytes: number;
  readonly sha256: string;
  readonly license: ContentPackLicense;
  readonly cardCount: number;
  readonly minAppVersion: string;
  /** Missing only on legacy manifests; parsing never inserts a default. */
  readonly language?: string;
}
/** A media asset retains its own license and references independently verified evidence. */
export interface ContentPackMediaAsset {
  readonly id: string;
  readonly relativePath: string;
  readonly kind: "image" | "audio" | "video" | "captions" | "transcript";
  readonly sizeBytes: number;
  readonly sha256: string;
  readonly license: ContentPackLicense;
  readonly provenanceIds: readonly string[];
}
/** Separate payload sections avoid mixing executable media references and editorial text.
 * This is a type contract only: manifest validation does not validate or activate a payload.
 * Unknown payload input is checked by parseContentPackPayload in content-pack-payload.ts.
 */
export interface ContentPackPayload {
  /** Development-only format; no payload has been published under this version. */
  readonly formatVersion: 1;
  readonly cards: readonly Idea[];
  readonly stories: readonly Story[];
  readonly checks: readonly ComprehensionCheck[];
  readonly media: readonly ContentPackMediaAsset[];
}
export interface ContentPackIssue {
  readonly field: string;
  readonly code: "required" | "invalid" | "unknown";
  readonly message: string;
}
export class ContentPackValidationError extends Error {
  readonly issues: readonly ContentPackIssue[];
  constructor(issues: readonly ContentPackIssue[]) {
    super(
      `Invalid content pack manifest: ${issues.map((issue) => `${issue.field}: ${issue.message}`).join(" ")}`,
    );
    this.name = "ContentPackValidationError";
    this.issues = issues;
  }
}
const fields = [
  "packId",
  "version",
  "title",
  "description",
  "sizeBytes",
  "sha256",
  "license",
  "cardCount",
  "minAppVersion",
  "language",
] as const;
/** The precedence-bearing parts of a version; build metadata has no precedence. */
export interface SemanticVersion {
  readonly core: readonly number[];
  readonly prerelease: readonly string[];
}
/** SemVer 2 syntax: prereleases/build metadata are accepted, never stripped.
 * Core numbers must remain safe integers for downstream comparison. Numeric
 * prerelease identifiers are retained as strings and must not acquire leading zeroes.
 */
export function parseSemver(value: string): SemanticVersion | null {
  if (value.length > contentPackLimits.versionCharacters) return null;
  const match =
    /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/.exec(
      value,
    );
  if (!match || match[0] !== value) return null;
  const core = match.slice(1, 4).map(Number);
  const prerelease = match[4]?.split(".") ?? [];
  return core.every((part) => Number.isSafeInteger(part)) &&
    prerelease.every(
      (part) => !/^\d+$/.test(part) || part === "0" || !part.startsWith("0"),
    )
    ? { core, prerelease }
    : null;
}
/** A bounded lowercase letter/digit slug with single hyphens and no reserved name. */
export function isContentPackSlug(value: string): boolean {
  return (
    value.length <= contentPackLimits.idCharacters &&
    value.trim() === value &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) &&
    !/^(?:constructor|prototype|con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(value)
  );
}
export function isSha256(value: string): boolean {
  return value.length === 64 && /^[0-9a-f]+$/i.test(value);
}
/** Non-blank, bounded, well-formed Unicode without control characters.
 * Multiline text may also hold tabs and line breaks.
 */
export function isReadableText(
  value: string,
  maximumCharacters: number,
  lines: "single-line" | "multiline",
): boolean {
  return (
    value.length <= maximumCharacters &&
    !!value.trim() &&
    !/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(
      value,
    ) &&
    !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(value) &&
    (lines === "multiline" || !/[\r\n\t]/.test(value))
  );
}
/** Own property descriptors of a plain object, or null for any other object.
 * Reading descriptor values cannot invoke an input getter. Hostile proxies may throw.
 */
export function plainRecordDescriptors(
  input: object,
): Readonly<Record<string, PropertyDescriptor>> | null {
  const prototype = Object.getPrototypeOf(input);
  return prototype === null || prototype === Object.prototype
    ? Object.getOwnPropertyDescriptors(input)
    : null;
}
function inspect(input: unknown): {
  readonly issues: ContentPackIssue[];
  readonly manifest?: ContentPackManifest;
} {
  if (typeof input !== "object" || input === null) {
    return {
      issues: [
        { field: "$", code: "invalid", message: "Expected a manifest object." },
      ],
    };
  }
  const values: Record<string, unknown> = Object.create(null);
  const issues: ContentPackIssue[] = [];
  try {
    const descriptors = plainRecordDescriptors(input);
    if (!descriptors) {
      return {
        issues: [
          {
            field: "$",
            code: "invalid",
            message: "Expected a plain manifest object.",
          },
        ],
      };
    }
    for (const key of Reflect.ownKeys(descriptors)) {
      if (typeof key !== "string") {
        issues.push({
          field: "$",
          code: "unknown",
          message: "Symbol fields are not part of this format.",
        });
        continue;
      }
      if (!fields.some((field) => field === key)) {
        issues.push({
          field: key,
          code: "unknown",
          message: "This field is not part of this format.",
        });
        continue;
      }
      // Reading descriptor values cannot invoke an input getter. Accessors become
      // undefined and fail the ordinary named-field type check below.
      values[key] = descriptors[key].value;
    }
  } catch {
    return {
      issues: [
        {
          field: "$",
          code: "invalid",
          message: "The manifest object could not be read safely.",
        },
      ],
    };
  }
  for (const field of fields) {
    const value = values[field];
    if (field === "language" && !Object.hasOwn(values, field)) continue;
    if (!Object.hasOwn(values, field)) {
      issues.push({
        field,
        code: "required",
        message: "This field is required.",
      });
    } else if (field === "language") {
      if (!canonicalContentLanguage(value))
        issues.push({
          field,
          code: "invalid",
          message: "Use a bounded BCP 47 language tag.",
        });
    } else if (field === "license") {
      if (value !== "MIT" && value !== "CC0-1.0")
        issues.push({
          field,
          code: "invalid",
          message: "Use MIT or CC0-1.0 for this format.",
        });
    } else if (field === "sizeBytes" || field === "cardCount") {
      const maximum =
        field === "sizeBytes"
          ? contentPackLimits.sizeBytes
          : contentPackLimits.cardCount;
      if (
        typeof value !== "number" ||
        !Number.isSafeInteger(value) ||
        value < 1 ||
        value > maximum
      ) {
        issues.push({
          field,
          code: "invalid",
          message: `Use a positive safe integer no greater than ${maximum}.`,
        });
      }
    } else if (typeof value !== "string" || !value.trim()) {
      issues.push({
        field,
        code: "invalid",
        message: "Expected non-empty text.",
      });
    } else if (
      (field === "version" || field === "minAppVersion") &&
      !parseSemver(value)
    ) {
      issues.push({
        field,
        code: "invalid",
        message:
          "Use a valid bounded SemVer, including optional prerelease/build identifiers.",
      });
    } else if (field === "packId" && !isContentPackSlug(value)) {
      issues.push({
        field,
        code: "invalid",
        message:
          "Use a non-reserved lowercase letter/digit slug with single hyphens, up to 80 characters.",
      });
    } else if (field === "sha256" && !isSha256(value)) {
      issues.push({
        field,
        code: "invalid",
        message: "Use exactly 64 hexadecimal SHA-256 characters.",
      });
    } else if (
      (field === "title" || field === "description") &&
      !isReadableText(
        value,
        field === "title"
          ? contentPackLimits.titleCharacters
          : contentPackLimits.descriptionCharacters,
        field === "title" ? "single-line" : "multiline",
      )
    ) {
      issues.push({
        field,
        code: "invalid",
        message: `Use valid readable Unicode within the ${field} character limit.`,
      });
    }
  }
  if (issues.length) return { issues };
  const text = (field: keyof ContentPackManifest) =>
    typeof values[field] === "string" ? values[field] : "";
  return {
    issues,
    manifest: {
      packId: text("packId"),
      version: text("version"),
      title: text("title"),
      description: text("description"),
      sizeBytes: typeof values.sizeBytes === "number" ? values.sizeBytes : 0,
      sha256: text("sha256").toLowerCase(),
      license: values.license === "CC0-1.0" ? "CC0-1.0" : "MIT",
      cardCount: typeof values.cardCount === "number" ? values.cardCount : 0,
      minAppVersion: text("minAppVersion"),
      ...(Object.hasOwn(values, "language")
        ? { language: canonicalContentLanguage(values.language)! }
        : {}),
    },
  };
}
/** Return named errors; ordinary unknown JSON input never throws or mutates. */
export function validateContentPackManifest(
  input: unknown,
): readonly ContentPackIssue[] {
  return inspect(input).issues;
}
/** Return a new validated manifest or throw ContentPackValidationError with named issues. */
export function parseContentPackManifest(input: unknown): ContentPackManifest {
  const result = inspect(input);
  if (!result.manifest) throw new ContentPackValidationError(result.issues);
  return result.manifest;
}
