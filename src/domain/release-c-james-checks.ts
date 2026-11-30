// Original checks for the approved sample; not imported into runtime assembly.
import type { ComprehensionCheck } from "./checks.ts";
import type { ProvenanceRecord } from "./content-provenance.ts";

const sourceUrl = "https://archive.org/details/pragmatismnewnam00jame";
const source =
  "William James, Pragmatism, New Impression (Longmans, New York, 1922); Lecture II, pp. ";

export const releaseCJamesChecks: readonly ComprehensionCheck[] = [
  {
    id: "check-c-james-define-the-dispute",
    ideaId: "discovery-c-james-define-the-dispute",
    takeaway:
      "Clarifying what a disputed word means can reveal different questions beneath one label.",
    prompt:
      "Two friends call different meeting promises reliable. What is the first move in the card's application?",
    options: [
      { id: "a", label: "Ask what each person means by reliable" },
      { id: "b", label: "Choose the schedule with familiar wording" },
      { id: "c", label: "Vote on which friend explained it first" },
    ],
    correctOptionId: "a",
    distractorRationales: {
      b: "Familiar wording leaves the different meanings unresolved.",
      c: "Speaking first does not identify what either promise requires.",
    },
    explanation:
      "James distinguishes meanings in the squirrel dispute. The reading-group application is editorial: first specify what reliable requires. That clarification does not itself choose the group's promise.",
    sourceLabel: source + "43-45",
    sourceUrl,
  },
  {
    id: "check-c-james-trace-consequences",
    ideaId: "discovery-c-james-trace-consequences",
    takeaway:
      "Comparing practical consequences explains an alternative's stakes without proving its predicted outcomes.",
    prompt:
      "Which question follows the card's application of James's pragmatic method?",
    options: [
      { id: "a", label: "Ask which plan uses the clearer category name" },
      { id: "b", label: "Ask what each rival plan changes in practice" },
      { id: "c", label: "Ask which host backs the proposed schedule" },
    ],
    correctOptionId: "b",
    distractorRationales: {
      a: "A clearer label is useful only if its practical stakes are explained; the label alone is not the comparison.",
      c: "A host's preference is one consideration, not the consequences of each alternative.",
    },
    explanation:
      "James proposes interpreting rival notions through their practical consequences. Our meeting example is editorial. Its imagined consequences still need evidence about the members.",
    sourceLabel: source + "45-46",
    sourceUrl,
  },
  {
    id: "check-c-james-put-labels-to-work",
    ideaId: "discovery-c-james-put-labels-to-work",
    takeaway:
      "A useful concept opens further questions or work instead of serving as a final reassuring name.",
    prompt:
      "The group calls its plan flexible. Which response puts the label to work?",
    options: [
      { id: "a", label: "Choose a date and let flexible explain the rest" },
      { id: "b", label: "Repeat the label before choosing a different phrase" },
      { id: "c", label: "Name the next task that gives flexibility meaning" },
    ],
    correctOptionId: "c",
    distractorRationales: {
      a: "Picking a date need not explain which arrangements can change or how.",
      b: "Repeating or replacing a phrase can leave the practical work untouched.",
    },
    explanation:
      "James treats theories as instruments and philosophical names as starting points for further inquiry. Specifying a backup host or change deadline is our editorial application, not a tested recipe from the book.",
    sourceLabel: source + "52-53",
    sourceUrl,
  },
  {
    id: "check-c-james-method-before-verdict",
    ideaId: "discovery-c-james-method-before-verdict",
    takeaway:
      "A shared inquiry method does not by itself settle which consequences a group should value.",
    prompt:
      "The group uses one method but still prefers different schedules. What remains to be decided?",
    options: [
      { id: "a", label: "Agree on priorities as well as the method" },
      { id: "b", label: "Choose the plan that the host explains best" },
      {
        id: "c",
        label: "Take agreement on the method as agreement on a schedule",
      },
    ],
    correctOptionId: "a",
    distractorRationales: {
      b: "A persuasive explanation does not settle the competing members' priorities.",
      c: "Agreement on a way to inquire does not settle which schedule or priorities the members accept.",
    },
    explanation:
      "James presents a method without prescribing particular conclusions. The point about a group's competing priorities is editorial; the source does not guarantee agreement or fairness.",
    sourceLabel: source + "51, 54-55",
    sourceUrl,
  },
  {
    id: "check-c-james-revise-with-experience",
    ideaId: "discovery-c-james-revise-with-experience",
    takeaway:
      "New experience can challenge an existing belief without dictating how much of the plan to retain.",
    prompt:
      "Members' changing work shifts challenge the weekly plan. Which reflection follows the card?",
    options: [
      {
        id: "a",
        label: "Protect the original purpose by keeping the timetable",
      },
      {
        id: "b",
        label: "Identify the new difficulty and revisit an assumption",
      },
      { id: "c", label: "Replace the entire plan when one assumption fails" },
    ],
    correctOptionId: "b",
    distractorRationales: {
      a: "The purpose might survive a different timetable; keeping the old one leaves the new difficulty unexamined.",
      c: "One challenged assumption does not itself justify replacing every part of the plan.",
    },
    explanation:
      "James describes people reconciling new experience with their existing beliefs. Our scheduling reflection is editorial. His account is not evidence that either minimal revision or a complete restart is best.",
    sourceLabel: source + "59-63",
    sourceUrl,
  },
];

export const releaseCJamesCheckProvenance: readonly ProvenanceRecord[] =
  releaseCJamesChecks.map((check) => ({
    id: check.id,
    kind: "check",
    author:
      "Noodlepip Editorial; original questions about William James's argument",
    editorialAuthor:
      "AI-assisted with Codex; owner approved the underlying card sample, not independent expert sign-off on these checks",
    sourceUrl,
    retrievedAt: "2026-11-30",
    license:
      "MIT for original questions and feedback only; exact-edition US research basis is documented separately. No external passages or assets included.",
    attribution: check.sourceLabel,
    changes:
      "Original conceptual question, takeaway, options and rationales; editorial applications explicitly identified.",
    jurisdictionNote:
      "United States-only first-release review scope; source edition and limits in docs/release-c-provenance.md. Check quality, independent review and publication remain separate.",
  }));
