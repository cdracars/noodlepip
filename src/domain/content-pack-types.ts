import type { Idea } from "./catalog.ts";
import type { Story } from "./stories.ts";
import type { ComprehensionCheck } from "./checks.ts";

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
 */
export interface ContentPackPayload {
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
] as const;
/** SemVer 2 syntax: prereleases/build metadata are accepted, never stripped.
 * Core numbers must remain safe integers for downstream comparison. Numeric
 * prerelease identifiers are retained as strings and must not acquire leading zeroes.
 */
function semver(value: string): boolean {
  if (value.length > contentPackLimits.versionCharacters) return false;
  const match =
    /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/.exec(
      value,
    );
  return (
    !!match &&
    match[0] === value &&
    match.slice(1, 4).every((part) => Number.isSafeInteger(Number(part))) &&
    (!match[4] ||
      match[4]
        .split(".")
        .every(
          (part) =>
            !/^\d+$/.test(part) || part === "0" || !part.startsWith("0"),
        ))
  );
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
    const prototype = Object.getPrototypeOf(input);
    if (prototype !== null && prototype !== Object.prototype) {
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
    const descriptors = Object.getOwnPropertyDescriptors(input);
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
    if (!Object.hasOwn(values, field)) {
      issues.push({
        field,
        code: "required",
        message: "This field is required.",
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
      !semver(value)
    ) {
      issues.push({
        field,
        code: "invalid",
        message:
          "Use a valid bounded SemVer, including optional prerelease/build identifiers.",
      });
    } else if (
      field === "packId" &&
      (value.length > contentPackLimits.idCharacters ||
        value.trim() !== value ||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) ||
        /^(?:constructor|prototype|con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(
          value,
        ))
    ) {
      issues.push({
        field,
        code: "invalid",
        message:
          "Use a non-reserved lowercase letter/digit slug with single hyphens, up to 80 characters.",
      });
    } else if (
      field === "sha256" &&
      (value.length !== 64 || !/^[0-9a-f]+$/i.test(value))
    ) {
      issues.push({
        field,
        code: "invalid",
        message: "Use exactly 64 hexadecimal SHA-256 characters.",
      });
    } else if (
      (field === "title" || field === "description") &&
      (value.length >
        (field === "title"
          ? contentPackLimits.titleCharacters
          : contentPackLimits.descriptionCharacters) ||
        /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(
          value,
        ) ||
        /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(value) ||
        (field === "title" && /[\r\n\t]/.test(value)))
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
