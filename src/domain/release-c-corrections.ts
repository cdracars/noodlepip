import type { CorrectionEntry } from "./corrections.ts";

// Recorded editorial wording fix; no review invalidation or human-review claim.
export const releaseCCorrections: readonly CorrectionEntry[] = [
  {
    id: "corr-release-c-james-method-option",
    date: "2026-11-30",
    cardIds: ["discovery-c-james-method-before-verdict"],
    checkIds: ["check-c-james-method-before-verdict"],
    changeType: "wording",
    reviewerRole: "editor",
    invalidatesReview: false,
  },
];
