// Unpublished S093 sample for owner review. No runtime catalog integration.
// See docs/release-c-provenance.md for exact-edition evidence and review limits.
import type { Idea } from "./catalog.ts";
import type { ProvenanceRecord } from "./content-provenance.ts";
import type { Story } from "./stories.ts";
import type { ComprehensionCheck } from "./checks.ts";
import type { CorrectionEntry } from "./corrections.ts";
import {
  releaseCBaconIdeas,
  releaseCBaconStory,
  releaseCBaconChecks,
  releaseCBaconClaimMap,
  releaseCBaconProvenance,
} from "./release-c-bacon.ts";
import {
  releaseCPoincareIdeas,
  releaseCPoincareStory,
  releaseCPoincareChecks,
  releaseCPoincareClaimMap,
  releaseCPoincareProvenance,
} from "./release-c-poincare.ts";
import {
  releaseCWallasIdeas,
  releaseCWallasStory,
  releaseCWallasChecks,
  releaseCWallasClaimMap,
  releaseCWallasProvenance,
} from "./release-c-wallas.ts";
import {
  releaseCEmersonIdeas,
  releaseCEmersonStory,
  releaseCEmersonChecks,
  releaseCEmersonClaimMap,
  releaseCEmersonProvenance,
} from "./release-c-emerson.ts";
import {
  releaseCJamesChecks,
  releaseCJamesCheckProvenance,
} from "./release-c-james-checks.ts";

export const releaseCSampleStatus =
  "sample-approved-awaiting-release-review" as const;

const sourceUrl = "https://archive.org/details/pragmatismnewnam00jame";

export const releaseCSampleIdeas: readonly Idea[] = [
  {
    id: "discovery-c-james-define-the-dispute",
    topic: "Decisions",
    title: "Find the difference hidden inside a word",
    body: "Two friends want a reliable reading group. One means starting on time; the other means never cancelling. They may agree on the aim while imagining different promises. This is our invented example of James's opening move in Lecture II: his squirrel puzzle receives different answers under different meanings of going around. Before defending a label, describe what would count as satisfying it. A distinction can clarify the disagreement; it cannot decide which promise the group should make. That choice still needs discussion of the people and circumstances involved.",
    prompt:
      "Which word in a decision you face could name two different expectations?",
  },
  {
    id: "discovery-c-james-trace-consequences",
    topic: "Decisions",
    title: "Ask what each alternative would change",
    body: "With the promises clearer, the reading group considers a fixed weekly meeting and a meeting arranged each month. Our editorial exercise is to ask what each plan would change: who could attend, when invitations would go out, and what happens if the host is away. James proposes interpreting rival philosophical notions through the practical consequences of each being true. This is a way to explain the stakes of an alternative. Listing imagined consequences does not establish that they will happen; the group still needs information about its members.",
    prompt:
      "What concrete difference would follow if one of your competing explanations were right?",
  },
  {
    id: "discovery-c-james-put-labels-to-work",
    topic: "Decisions",
    title: "Turn an attractive label into further work",
    body: "Calling the reading group flexible leaves a question open: what can actually change? In our invented example, members could specify a backup host and a deadline for moving a meeting. James argues that a philosophical name should lead into experience and further inquiry rather than end the search. He treats theories as instruments for moving forward. Our application is to follow a reassuring label with an explicit next question or action. A detailed plan can still fail, and James's argument supplies no evidence that these particular arrangements will succeed.",
    prompt:
      "What next question would put a reassuring label in your current plan to work?",
  },
  {
    id: "discovery-c-james-method-before-verdict",
    topic: "Decisions",
    title: "A shared method leaves the verdict open",
    body: "The group has clarified its words and compared possible consequences, yet members may still prefer different schedules. James says the pragmatic method does not begin by prescribing particular conclusions. Our editorial application is to keep the inquiry open long enough to hear why different members favor different plans. One member's convenience may be another's exclusion. Comparing consequences makes those stakes discussable; it does not supply an agreed way to rank them. The group must still choose its priorities, and using this method cannot guarantee agreement or a fair outcome.",
    prompt:
      "Where have you mistaken agreement on a way to decide for agreement on the answer?",
  },
  {
    id: "discovery-c-james-revise-with-experience",
    topic: "Decisions",
    title: "Let new experience challenge the familiar plan",
    body: "Suppose the group tries weekly meetings, then discovers that several members work changing shifts. Our invented continuation asks what to revise while preserving the group's purpose. In Lecture II, James describes new opinions forming as people reconcile unfamiliar experience with an existing stock of beliefs, often preserving much of that stock. This is his philosophical account, not a tested recipe for better decisions. Our reflection is to name both the new difficulty and the assumption it challenges. Familiarity alone does not justify keeping the old schedule or making only a small change.",
    prompt:
      "What new experience challenges a familiar assumption, and what would you reconsider?",
  },
];

export const releaseCSampleStory: Story = {
  id: "story-release-c-james-pragmatic-decisions",
  title: "What would this idea change?",
  subtitle: "Five reflections on William James's pragmatic method",
  author: "William James; adaptation by Noodlepip Editorial (AI-assisted)",
  kind: "book",
  sourceUrl,
  topic: "Decisions",
  accent: "#EDBD96",
  ideaIds: releaseCSampleIdeas.map((idea) => idea.id),
  summary:
    "An original five-card draft uses an invented reading group to explore distinctions, consequences, working concepts, open conclusions and revision in Lecture II of Pragmatism. These are editorial reflections on a philosophical argument, with no claim of measured decision-making benefits.",
};

interface SampleClaim {
  readonly kind: "source-argument" | "editorial-application" | "limit";
  readonly claim: string;
  readonly sourceLocation: string;
}

export const releaseCSampleClaimMap: readonly {
  readonly ideaId: string;
  readonly sourceUrl: string;
  readonly claims: readonly SampleClaim[];
}[] = [
  {
    ideaId: "discovery-c-james-define-the-dispute",
    sourceUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "James distinguishes two meanings in the squirrel dispute, producing different answers.",
        sourceLocation:
          "Lecture II, pp. 43-45, opening squirrel anecdote and distinction between compass positions and facing positions.",
      },
      {
        kind: "editorial-application",
        claim:
          "The reading group and its two meanings of reliability are invented; define what would satisfy the term.",
        sourceLocation:
          "Editorial analogy to Lecture II, pp. 43-45; no reading group appears in James.",
      },
      {
        kind: "limit",
        claim:
          "Clarifying meanings does not select the group's preferred promise.",
        sourceLocation:
          "Editorial boundary of the analogy to pp. 43-45; the group's values and decision are outside the source.",
      },
    ],
  },
  {
    ideaId: "discovery-c-james-trace-consequences",
    sourceUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "James proposes interpreting rival philosophical notions through their respective practical consequences.",
        sourceLocation:
          "Lecture II, pp. 45-46, introduction of the pragmatic method after the squirrel anecdote.",
      },
      {
        kind: "editorial-application",
        claim:
          "Compare attendance, invitation timing and host absence for invented meeting plans.",
        sourceLocation:
          "Editorial application of Lecture II, pp. 45-46; these plans and outcomes are hypothetical.",
      },
      {
        kind: "limit",
        claim: "Imagining a consequence is not evidence that it will occur.",
        sourceLocation:
          "Editorial boundary of the application to pp. 45-46; no empirical outcome is established by the source or draft.",
      },
    ],
  },
  {
    ideaId: "discovery-c-james-put-labels-to-work",
    sourceUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "James treats philosophical names as starting points for further work and theories as instruments.",
        sourceLocation:
          "Lecture II, pp. 52-53, discussion of solving names followed by theories as instruments.",
      },
      {
        kind: "editorial-application",
        claim:
          "Give the invented group's flexibility label an explicit next question or action.",
        sourceLocation:
          "Editorial analogy to Lecture II, pp. 52-53; backup hosts and deadlines are original examples.",
      },
      {
        kind: "limit",
        claim:
          "Specific arrangements may fail; their efficacy is not established.",
        sourceLocation:
          "Editorial boundary of the analogy to pp. 52-53; James supplies no evidence about this invented plan.",
      },
    ],
  },
  {
    ideaId: "discovery-c-james-method-before-verdict",
    sourceUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "James presents the pragmatic method as not initially prescribing particular results.",
        sourceLocation:
          "Lecture II, pp. 51 and 54-55, method without particular results and orientation toward consequences.",
      },
      {
        kind: "editorial-application",
        claim:
          "Hear different members' priorities before selecting the invented group's schedule.",
        sourceLocation:
          "Editorial application of Lecture II, pp. 51 and 54-55; the group and inclusion concern are ours.",
      },
      {
        kind: "limit",
        claim:
          "Consequence comparison alone supplies neither shared priorities nor guaranteed fairness or agreement.",
        sourceLocation:
          "Editorial boundary of the application to pp. 51 and 54-55; no such outcome is claimed for James's method.",
      },
    ],
  },
  {
    ideaId: "discovery-c-james-revise-with-experience",
    sourceUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "James describes new opinions reconciling new experience with existing beliefs while retaining much of the old stock.",
        sourceLocation:
          "Lecture II, pp. 59-61, account of opinion change and the controlling role of older truths; continued at pp. 62-63.",
      },
      {
        kind: "editorial-application",
        claim:
          "Use the invented shift-work discovery to ask which scheduling assumption to revise.",
        sourceLocation:
          "Editorial analogy to Lecture II, pp. 59-61; no reading-group trial or result is reported by James.",
      },
      {
        kind: "limit",
        claim:
          "This philosophical account is not an efficacy study or a rule that the smallest revision is best.",
        sourceLocation:
          "Editorial boundary of pp. 59-61; James describes belief conservatism, including resistance to novelty at pp. 61-62.",
      },
    ],
  },
];

export const releaseCSampleProvenance: readonly ProvenanceRecord[] = [
  { id: releaseCSampleStory.id, kind: "story" as const },
  ...releaseCSampleIdeas.map((idea) => ({
    id: idea.id,
    kind: "card" as const,
  })),
].map(({ id, kind }) => ({
  id,
  kind,
  author:
    "William James (source argument); Noodlepip Editorial (original adaptation)",
  editorialAuthor:
    "Noodlepip Editorial, AI-assisted with Codex; no independent human or subject-expert review recorded",
  sourceUrl,
  retrievedAt: "2026-11-30",
  license:
    "MIT for original Noodlepip prose and prompts only; James's English Lecture II in the verified 1922 New York impression has a United States public-domain basis documented in docs/release-c-provenance.md. No source images, OCR files or third-party edition layers included.",
  attribution:
    "William James, Pragmatism: A New Name for Some Old Ways of Thinking, Lecture II; New Impression, Longmans, Green and Co., New York, 1922 (copyright 1907); Internet Archive / University of California Libraries scan pragmatismnewnam00jame.",
  changes:
    "Original paraphrase and condensation of selected philosophical arguments; invented reading-group examples, reflection prompts and explicit editorial limits. No quoted passages, source assets or comprehension checks.",
  jurisdictionNote:
    "United States only first-release review scope. Exact title and copyright images inspected; basis is pre-1931 US publication under Copyright Office Circular 15A p. 2. This draft is unpublished and has owner sample-quality approval dated 2026-11-30; source checks, independent review and publication remain separate; no worldwide or other-work clearance is implied.",
}));

// This assembly remains outside catalog.ts / stories.ts / checks.ts. Drafting
// approval does not activate the content or satisfy the publication gates.
export const releaseCIdeas: readonly Idea[] = [
  ...releaseCBaconIdeas,
  ...releaseCSampleIdeas,
  ...releaseCPoincareIdeas,
  ...releaseCWallasIdeas,
  ...releaseCEmersonIdeas,
];
export const releaseCStories: readonly Story[] = [
  releaseCBaconStory,
  releaseCSampleStory,
  releaseCPoincareStory,
  releaseCWallasStory,
  releaseCEmersonStory,
];
export const releaseCChecks: readonly ComprehensionCheck[] = [
  ...releaseCBaconChecks,
  ...releaseCJamesChecks,
  ...releaseCPoincareChecks,
  ...releaseCWallasChecks,
  ...releaseCEmersonChecks,
];
export const releaseCClaimMap = [
  ...releaseCBaconClaimMap,
  ...releaseCSampleClaimMap,
  ...releaseCPoincareClaimMap,
  ...releaseCWallasClaimMap,
  ...releaseCEmersonClaimMap,
];
export const releaseCProvenance: readonly ProvenanceRecord[] = [
  ...releaseCBaconProvenance,
  ...releaseCSampleProvenance,
  ...releaseCJamesCheckProvenance,
  ...releaseCPoincareProvenance,
  ...releaseCWallasProvenance,
  ...releaseCEmersonProvenance,
];

// Draft-only register: staged IDs are not in the shipped catalog's seed yet.
// Validated through the same S087 rules with the staged catalog in tests.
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
