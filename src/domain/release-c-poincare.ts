// Staged editorial draft only; no runtime integration or publication approval.
import type { Idea } from "./catalog.ts";
import type { ComprehensionCheck } from "./checks.ts";
import type { ProvenanceRecord } from "./content-provenance.ts";
import type { Story } from "./stories.ts";

const sourceUrl = "https://archive.org/details/sciencemethod00poinuoft";

export const releaseCPoincareIdeas: readonly Idea[] = [
  {
    id: "discovery-c-poincare-follow-the-order",
    topic: "Learning",
    title: "Find the shape of the argument",
    body: "A learner in our invented geometry study group remembers individual steps but loses the proof's direction. Poincare describes something similar: understanding each small inference does not ensure that its meaning survives a long chain. He says that grasping the argument's order guides his own memory. Our editorial exercise is to explain why each step is needed before repeating the proof. This may expose a missing connection; it does not establish a memory benefit. His account also includes judgments about mathematical ability that these cards do not adopt as teaching guidance.",
    prompt:
      "Where in an argument can you explain a step but not why it belongs there?",
  },
  {
    id: "discovery-c-poincare-choose-connections",
    topic: "Learning",
    title: "Ask what a connection reveals",
    body: "The study group starts collecting connections between topics. Poincare argues that mathematical discovery involves discerning fruitful combinations, especially relations that reveal something previously missed. He also warns that joining distant subjects merely because they are different produces many barren combinations. Our invented learners therefore ask what a proposed connection helps them understand: does it explain a shared structure or suggest a question they can investigate? That question is our application, not a classroom method tested by Poincare. An unusual pairing can be interesting without yet providing a useful mathematical relation.",
    prompt:
      "What does a connection you recently noticed help you explain or ask?",
  },
  {
    id: "discovery-c-poincare-effort-and-interruption",
    topic: "Learning",
    title: "Put the sudden idea in its longer story",
    body: "One learner leaves a difficult problem unfinished and later thinks of a new approach on the way home. This is our invented scene. Poincare reports his own sudden insights during travel and a seaside walk after earlier mathematical efforts. He interprets them as evidence of unconscious work, with deliberate work before and after the interruption. Our reflection is to record the attempts surrounding an apparent breakthrough, including what remains unresolved. His recollections and interpretation do not establish that taking a break causes insight, or that another learner can reproduce his sequence.",
    prompt:
      "What earlier attempts and later work surround an idea that seemed to arrive suddenly?",
  },
  {
    id: "discovery-c-poincare-check-the-insight",
    topic: "Learning",
    title: "Give a convincing idea a demonstration",
    body: "The learner returns convinced that the new approach works. Poincare remembers feeling immediate certainty at Coutances, then verifying the result after returning to Caen. He also warns that an equally distinct feeling can accompany an idea that fails when a demonstration is attempted. Our group's next move is an editorial application: write the argument and examine the uncertain step. Enthusiasm can motivate that work, but it supplies no missing inference. This distinction concerns the evidence for a particular claim; it does not require the learner to dismiss every promising intuition.",
    prompt:
      "What would you need to demonstrate before treating a convincing idea as established?",
  },
  {
    id: "discovery-c-poincare-keep-the-hypothesis-open",
    topic: "Learning",
    title: "Separate an experience from its explanation",
    body: "After discussing the episode, the group wants to explain how the idea appeared. Poincare proposes that mathematical beauty helps certain combinations reach consciousness, then acknowledges difficulties and calls his account largely hypothetical. Our invented learners distinguish their report of a sudden idea from an explanation of the mental process behind it. They can describe what they remember while leaving that explanation open. This is an editorial reading exercise, not a new psychological theory. Poincare's conjecture about a selective aesthetic feeling does not make an attractive solution sufficient evidence of mathematical correctness.",
    prompt:
      "Which part of your explanation describes what you noticed, and which part proposes why it happened?",
  },
];

export const releaseCPoincareStory: Story = {
  id: "story-release-c-poincare-mathematical-discovery",
  title: "Before and after the sudden idea",
  subtitle: "Five learning reflections on Poincare's account of discovery",
  author:
    "Henri Poincare; Francis Maitland, translator; adaptation by Noodlepip Editorial (AI-assisted)",
  kind: "book",
  sourceUrl,
  topic: "Learning",
  accent: "#ABCFE7",
  ideaIds: releaseCPoincareIdeas.map((idea) => idea.id),
  summary:
    "An invented geometry study group explores argument structure, fruitful connections, deliberate effort, verification and the limits of explanations of insight. Poincare's recollections and philosophical hypotheses are distinguished from our editorial exercises; no learning benefit is claimed.",
};

export const releaseCPoincareChecks: readonly ComprehensionCheck[] = [
  {
    id: "check-c-poincare-follow-the-order",
    ideaId: "discovery-c-poincare-follow-the-order",
    takeaway:
      "Following separate inferences and grasping their order are distinct tasks in Poincare's account.",
    prompt:
      "A learner can repeat each step but cannot explain the proof's direction. Which question fits the card's exercise?",
    options: [
      {
        id: "a",
        label: "Which step could be memorized first for easier recall?",
      },
      {
        id: "b",
        label:
          "Which mathematical symbols recur most often across the whole written proof?",
      },
      {
        id: "c",
        label: "What role does each step play in reaching the conclusion?",
      },
    ],
    correctOptionId: "c",
    distractorRationales: {
      b: "Counting symbols describes a surface feature; it does not explain how the inferences connect.",
      a: "Choosing a memorization starting point leaves the stated gap in the proof's direction unresolved.",
    },
    explanation:
      "Book I, chapter III, pp. 48-50 distinguishes individual inferences from the order that guides Poincare's memory. Asking each step's purpose is our editorial exercise, without a tested memory claim.",
    sourceLabel:
      "Poincare, Science and Method, Maitland translation; Book I, chapter III, pp. 48-50",
    sourceUrl,
  },
  {
    id: "check-c-poincare-choose-connections",
    ideaId: "discovery-c-poincare-choose-connections",
    takeaway:
      "For Poincare, the fruitfulness of a relation matters beyond the novelty of its ingredients.",
    prompt: "Why does the invented group ask what a connection reveals?",
    options: [
      {
        id: "a",
        label:
          "To rank pairings by how surprising their subjects initially seem.",
      },
      {
        id: "b",
        label:
          "To distinguish an illuminating relation from an unusual pairing.",
      },
      {
        id: "c",
        label:
          "To favor familiar pairings over connections between distant subjects.",
      },
    ],
    correctOptionId: "b",
    distractorRationales: {
      c: "Poincare allows fruitful relations across distant domains; familiarity is not the criterion here.",
      a: "Surprise alone does not show what a connection reveals, which is precisely the distinction in this exercise.",
    },
    explanation:
      "Book I, chapter III, pp. 50-52 presents discovery as discernment and warns against treating incongruity as sufficient. The group's question is an editorial application of that distinction.",
    sourceLabel:
      "Poincare, Science and Method, Maitland translation; Book I, chapter III, pp. 50-52",
    sourceUrl,
  },
  {
    id: "check-c-poincare-effort-and-interruption",
    ideaId: "discovery-c-poincare-effort-and-interruption",
    takeaway:
      "Poincare places reported sudden insights among earlier efforts and later deliberate work.",
    prompt:
      "Which note best preserves the card's distinction between a reported episode and a causal claim?",
    options: [
      {
        id: "a",
        label:
          "The idea followed earlier attempts; the walk's causal role remains open.",
      },
      {
        id: "b",
        label:
          "The walk itself supplied the mental change that was responsible for the solution.",
      },
      {
        id: "c",
        label:
          "The lack of immediate progress showed the earlier work was misplaced.",
      },
    ],
    correctOptionId: "a",
    distractorRationales: {
      b: "This turns the timing of an episode into an established explanation of its cause.",
      c: "Poincare interprets apparently unfruitful efforts as relevant preparation; immediate failure does not establish that they were misplaced.",
    },
    explanation:
      "The recollections at pp. 53-55 and interpretation at pp. 55-56 connect conscious efforts and interruptions. Our note preserves the sequence without treating the account as causal evidence for a break technique.",
    sourceLabel:
      "Poincare, Science and Method, Maitland translation; Book I, chapter III, pp. 53-56; editorial causal limit",
    sourceUrl,
  },
  {
    id: "check-c-poincare-check-the-insight",
    ideaId: "discovery-c-poincare-check-the-insight",
    takeaway:
      "A strong feeling of certainty still leaves the work of verification.",
    prompt:
      "A proposed solution feels as convincing as one that worked before. What follows from Poincare's warning?",
    options: [
      {
        id: "a",
        label:
          "Set the approach aside until a less intuitive solution appears.",
      },
      {
        id: "b",
        label: "Attempt a demonstration to assess this proposed solution.",
      },
      {
        id: "c",
        label:
          "Use the earlier success as evidence for this solution's missing step.",
      },
    ],
    correctOptionId: "b",
    distractorRationales: {
      c: "Confidence in a different successful idea does not establish this claim's missing inference.",
      a: "The warning calls for verification; it does not make intuition a reason to discard a candidate before examining it.",
    },
    explanation:
      "At p. 53 Poincare describes later verification of his Coutances insight. At p. 56 he warns that a distinct feeling of certainty can mislead and that demonstrating the claim can reveal the error.",
    sourceLabel:
      "Poincare, Science and Method, Maitland translation; Book I, chapter III, pp. 53 and 56",
    sourceUrl,
  },
  {
    id: "check-c-poincare-keep-the-hypothesis-open",
    ideaId: "discovery-c-poincare-keep-the-hypothesis-open",
    takeaway:
      "A recollection of insight and a hypothesis explaining insight have different evidential roles.",
    prompt:
      "Which distinction should the group retain when discussing Poincare's proposed aesthetic selection?",
    options: [
      {
        id: "a",
        label:
          "An elegant candidate's appeal supplies evidence equivalent to its demonstration.",
      },
      {
        id: "b",
        label:
          "Elegant ideas belong to discovery, while verification belongs to the routine work of learning.",
      },
      {
        id: "c",
        label:
          "The reported insight is an experience; the proposed selection process is a hypothesis.",
      },
    ],
    correctOptionId: "c",
    distractorRationales: {
      b: "Poincare includes verification in discovery itself; the distinction is not between two kinds of learner.",
      a: "At p. 60 he explicitly discusses attractive ideas that fail verification; aesthetic appeal is not equivalent to a demonstration.",
    },
    explanation:
      "Poincare proposes aesthetic selection at pp. 58-60, calls it a hypothesis at p. 60, and emphasizes the account's hypothetical character at p. 63. The experience/explanation distinction is our editorial reading exercise.",
    sourceLabel:
      "Poincare, Science and Method, Maitland translation; Book I, chapter III, pp. 58-63",
    sourceUrl,
  },
];

interface PoincareClaim {
  readonly kind: "source-argument" | "editorial-application" | "limit";
  readonly claim: string;
  readonly sourceLocation: string;
}

export const releaseCPoincareClaimMap: readonly {
  readonly ideaId: string;
  readonly sourceUrl: string;
  readonly claims: readonly PoincareClaim[];
}[] = [
  {
    ideaId: "discovery-c-poincare-follow-the-order",
    sourceUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "Poincare distinguishes grasping separate inferences from grasping the argument's order, which he says guides his memory.",
        sourceLocation:
          "Book I, chapter III, pp. 48-50; loss of meaning along a chain, chess comparison and ordered demonstration.",
      },
      {
        kind: "editorial-application",
        claim:
          "An invented geometry group explains why each proof step is needed.",
        sourceLocation:
          "Editorial exercise based on pp. 48-50; the group is absent from the source.",
      },
      {
        kind: "limit",
        claim:
          "No memory benefit is established; the source's ability judgments are not adopted as teaching guidance.",
        sourceLocation:
          "Editorial boundary; ability classification appears at p. 50, not an efficacy study of this exercise.",
      },
    ],
  },
  {
    ideaId: "discovery-c-poincare-choose-connections",
    sourceUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "Discovery discerns fruitful relations; incongruous combinations are not sufficient.",
        sourceLocation:
          "Book I, chapter III, pp. 50-52, especially p. 51 on distant domains and fruitlessness.",
      },
      {
        kind: "editorial-application",
        claim:
          "The invented learners ask what a connection explains or lets them investigate.",
        sourceLocation:
          "Editorial application of pp. 50-52; no classroom result in the source.",
      },
      {
        kind: "limit",
        claim:
          "Interesting novelty need not yet supply a fruitful mathematical relation, and the exercise has no tested learning claim.",
        sourceLocation:
          "Editorial boundary of the application; p. 51 distinguishes fruitful connections from mere incongruity.",
      },
    ],
  },
  {
    ideaId: "discovery-c-poincare-effort-and-interruption",
    sourceUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "He reports sudden travel and seaside insights after earlier efforts and interprets unconscious work as surrounded by conscious work.",
        sourceLocation:
          "Book I, chapter III, pp. 53-56, Coutances, cliff walk and conscious work before and after inspiration.",
      },
      {
        kind: "editorial-application",
        claim:
          "An invented learner records earlier attempts and unresolved work around an idea on the way home.",
        sourceLocation:
          "Editorial analogy to pp. 53-56; the modern learner is not a historical case.",
      },
      {
        kind: "limit",
        claim:
          "The recollections do not establish that a break causes insight or makes this sequence reproducible.",
        sourceLocation:
          "Editorial evidence boundary; source interpretation at pp. 55-56, hypothetical character emphasized p. 63.",
      },
    ],
  },
  {
    ideaId: "discovery-c-poincare-check-the-insight",
    sourceUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "Poincare verified his Coutances insight later and warns that similarly distinct certainty can deceive.",
        sourceLocation:
          "Book I, chapter III, p. 53 (return to Caen); p. 56 (verification and misleading certainty).",
      },
      {
        kind: "editorial-application",
        claim:
          "The invented group writes the argument and examines an uncertain step.",
        sourceLocation:
          "Editorial exercise based on p. 56; no such group in source.",
      },
      {
        kind: "limit",
        claim:
          "Enthusiasm supplies no missing inference, but intuition need not be discarded before checking.",
        sourceLocation:
          "Editorial boundary of the distinction at p. 56, where both successful and deceptive inspirations are discussed.",
      },
    ],
  },
  {
    ideaId: "discovery-c-poincare-keep-the-hypothesis-open",
    sourceUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "He proposes aesthetic selection of combinations and acknowledges the hypothesis and its difficulties.",
        sourceLocation:
          "Book I, chapter III, pp. 58-60 (selection and hypothesis), pp. 60-62 (difficulties and analogy), p. 63 (closing hypothetical qualification).",
      },
      {
        kind: "editorial-application",
        claim:
          "The group separates a remembered experience from an explanation of its mechanism.",
        sourceLocation:
          "Editorial reading exercise comparing recollections pp. 52-55 with hypotheses pp. 57-63.",
      },
      {
        kind: "limit",
        claim:
          "This exercise introduces no psychological theory, and aesthetic appeal does not establish correctness.",
        sourceLocation:
          "Editorial boundary; p. 60 explicitly allows elegant ideas that fail verification.",
      },
    ],
  },
];

export const releaseCPoincareProvenance: readonly ProvenanceRecord[] = [
  { id: releaseCPoincareStory.id, kind: "story" as const },
  ...releaseCPoincareIdeas.map((idea) => ({
    id: idea.id,
    kind: "card" as const,
  })),
  ...releaseCPoincareChecks.map((check) => ({
    id: check.id,
    kind: "check" as const,
  })),
].map(({ id, kind }) => ({
  id,
  kind,
  author:
    "Henri Poincare (source); Francis Maitland (translation); Noodlepip Editorial (original adaptation)",
  editorialAuthor:
    "Noodlepip Editorial, AI-assisted with Codex; no independent human or subject-expert review recorded",
  sourceUrl,
  retrievedAt: "2026-11-30",
  license:
    "MIT for original Noodlepip prose, prompts and checks only. A bounded US term review independently locates the Maitland translation by January 1915; matching this undated scan to that old textual layer remains an explicit assumption. See docs/release-c-us-term-review.md; exact printed date not observed. See docs/release-c-poincare-evidence.md. No scan, OCR, images or Russell preface bundled or adapted.",
  attribution:
    "Henri Poincare, Science and Method, translated by Francis Maitland, Thomas Nelson and Sons, London, Edinburgh, Dublin and New York; archive metadata date 1914. Book I, chapter III, Mathematical Discovery, printed pp. 46-63. Internet Archive / Gerstein, University of Toronto, sciencemethod00poinuoft. Title also names a preface by Bertrand Russell, excluded from adaptation.",
  changes:
    "Original paraphrase, condensation and five invented study-group scenes; reflection prompts, comprehension checks, takeaways and choice-specific feedback. Per-card claim map distinguishes source, editorial application and limits. No source quotations.",
  jurisdictionNote:
    "United States only review scope. The exact scanned impression remains undated. The later US term review independently locates the matching Maitland translation by January 1915; applying that old textual layer to this scan remains an explicit identity assumption. See docs/release-c-us-term-review.md. Death dates not verified or used. Russell and digital edition layers receive no blanket clearance. Staged unpublished draft; owner publication, source-basis acceptance and expert review remain separate; no worldwide claim.",
}));
