import type { ComprehensionCheck } from "./checks.ts";

export type CheckFormatInput = Pick<
  ComprehensionCheck,
  "id" | "options" | "correctOptionId"
>;
export interface CheckFormatWarning {
  readonly checkId: string;
  readonly optionId: string;
  readonly cue:
    "unique-longest" | "unique-qualifier" | "unique-terminal-period";
}
export interface CheckFormatAudit {
  readonly checkedChecks: number;
  /** False means editorial inspection is needed, not that an answer is wrong. */
  readonly passed: boolean;
  readonly warnings: readonly CheckFormatWarning[];
}

/** English lexical watchlist, not a classifier of factual qualification. */
const qualifier =
  /\b(?:may|might|could|can|sometimes|often|usually|generally|typically|approximately|roughly|reportedly|not\s+necessarily|in\s+some\s+cases)\b/i;

/** Read-only formatting heuristics; this does not detect semantic answer leaks. */
export function auditCheckFormats(
  checks: readonly CheckFormatInput[],
): CheckFormatAudit {
  const warnings: CheckFormatWarning[] = [];
  for (const check of checks) {
    const keyedOptions = check.options.filter(
      (item) => item.id === check.correctOptionId,
    );
    if (keyedOptions.length !== 1)
      throw new Error(
        `Cannot audit ${check.id}: answer key must identify exactly one option.`,
      );
    const correct = keyedOptions[0];
    const others = check.options.filter((item) => item.id !== correct.id);
    const length = [...correct.label.trim()].length;
    if (
      others.length &&
      others.every((item) => [...item.label.trim()].length < length)
    )
      warnings.push({
        checkId: check.id,
        optionId: correct.id,
        cue: "unique-longest",
      });
    if (
      others.length &&
      qualifier.test(correct.label) &&
      others.every((item) => !qualifier.test(item.label))
    )
      warnings.push({
        checkId: check.id,
        optionId: correct.id,
        cue: "unique-qualifier",
      });
    if (
      others.length &&
      correct.label.trimEnd().endsWith(".") &&
      others.every((item) => !item.label.trimEnd().endsWith("."))
    )
      warnings.push({
        checkId: check.id,
        optionId: correct.id,
        cue: "unique-terminal-period",
      });
  }
  return {
    checkedChecks: checks.length,
    passed: warnings.length === 0,
    warnings,
  };
}
