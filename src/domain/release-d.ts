// Approved development batch. Independent AI source pass: docs/release-d-second-pass.md.
// No expert sign-off or publication approval.
import type { Idea } from "./catalog.ts";
import type { Story } from "./stories.ts";
import type { ComprehensionCheck } from "./checks.ts";
import type { ProvenanceRecord } from "./content-provenance.ts";
import {
  releaseDLearningIdeas,
  releaseDLearningStories,
  releaseDLearningChecks,
  releaseDLearningClaimMap,
  releaseDLearningProvenance,
} from "./release-d-learning.ts";
import {
  releaseDTechnologyIdeas,
  releaseDTechnologyStories,
  releaseDTechnologyChecks,
  releaseDTechnologyClaimMap,
  releaseDTechnologyProvenance,
} from "./release-d-technology.ts";

export const releaseDSampleStatus = "sample-approved-source-checked" as const;
const sourceUrl = "https://archive.org/details/principlesofpsyc001jame";

export const releaseDSampleIdeas: readonly Idea[] = [
  {
    id: "discovery-d-james-attention-selective-experience",
    topic: "Attention",
    title: "You don't notice everything around you",
    body: "Imagine you and a friend leaving the same class. You noticed a poster for the school play. Your friend noticed a new football on the teacher's desk. You were in the same room, but different things caught your interest. James argued that what we notice helps shape our experience. We don't simply take in everything around us equally. Try asking a friend what they noticed today that you missed. Their answer might add to your picture of the day. Missing a detail doesn't make that detail unimportant.",
    prompt: "What did someone else notice today that you missed?",
  },
  {
    id: "discovery-d-james-attention-foreground-choice",
    topic: "Attention",
    title: "Choose what gets your attention next",
    body: "Imagine working on a math problem while your phone lights up. You could read the message or work out the next step. James described attention as making one thing clear while stepping back from other things. Our everyday example turns that idea into a choice: name what you want to do next, then decide whether to leave the message for later. You could put the phone out of reach while you try. Choosing the homework doesn't prove it matters most; an urgent message could deserve your attention instead.",
    prompt: "What do you want to do next, and what could wait?",
  },
  {
    id: "discovery-d-james-attention-derived-interest",
    topic: "Attention",
    title: "Find a reason to care about a dull task",
    body: "Imagine making a budget for a class party. Adding prices feels dull, but you want enough money left for a game everyone can play. James described a difference between finding something interesting by itself and caring about it because it connects to something else. In our example, the sums matter because they help you plan the party. For a task you keep putting off, ask what it helps you do that you care about. That connection gives the task a purpose, but it might still feel boring.",
    prompt: "What does a dull task help you do that you care about?",
  },
  {
    id: "discovery-d-james-attention-return-to-topic",
    topic: "Attention",
    title: "Notice when you come back",
    body: "Imagine reading a page for homework. Halfway down, you realize you've been thinking about lunch. You find the last sentence you remember and start there again. James described staying with a topic as repeated efforts to return, with stretches when interest carries you along. Our example suggests noticing the moment you come back, as well as the moment you drift away. You could name your next small step: read this paragraph and say what it means. Coming back doesn't show that you understood the page; you still need to check.",
    prompt: "If your mind wanders, what small step could you return to?",
  },
  {
    id: "discovery-d-james-attention-new-question",
    topic: "Attention",
    title: "Ask a new question about the same thing",
    body: "Imagine your group is making a poster about rainforests. You've listed animals, but now you're stuck rereading the list. Try a different question: how do those animals find food? You are still working on rainforests, but looking at another part of the topic. James supported Helmholtz's idea of asking new questions, then discussed looking at a topic in different ways. Our poster example gives you one way to try that. A new question offers something else to explore; it doesn't promise to keep you interested or finish the project for you.",
    prompt:
      "What new question could you ask about a project you're working on?",
  },
];

export const releaseDSampleStory: Story = {
  id: "story-release-d-james-attention",
  title: "What gets your attention?",
  subtitle:
    "Five everyday examples inspired by William James's ideas about attention",
  author: "William James; adaptation by Noodlepip Editorial (AI-assisted)",
  kind: "book",
  sourceUrl,
  topic: "Attention",
  accent: "#A9C8B2",
  ideaIds: releaseDSampleIdeas.map((idea) => idea.id),
  summary:
    "School, homework, a phone and a class project offer ways to think about what you notice, what you choose and how you return. These invented examples draw on James's 1890 account of attention. They are suggestions to reflect on, not tested ways to improve concentration.",
};

export const releaseDSampleChecks: readonly ComprehensionCheck[] = [
  {
    id: "check-d-james-attention-selective-experience",
    ideaId: "discovery-d-james-attention-selective-experience",
    takeaway: "James argued that what interests us helps shape what we notice.",
    prompt:
      "You notice a play poster; your friend notices a football. What does the example ask you to compare?",
    options: [
      {
        id: "a",
        label: "Who remembered more of the teacher's lesson",
      },
      {
        id: "b",
        label: "What was there and what each person noticed",
      },
      {
        id: "c",
        label: "Which object was most important to the class",
      },
    ],
    correctOptionId: "b",
    distractorRationales: {
      a: "The example doesn't tell us who remembered the lesson better. It compares the details each person noticed.",
      c: "What catches someone's interest isn't necessarily what matters most. The card asks what you each noticed.",
    },
    explanation:
      "James argued that experience involves what we notice, not just everything around us. The imagined classroom makes that difference easier to picture.",
    sourceLabel:
      "William James, The Principles of Psychology, vol. I (Henry Holt, New York, 1890), chapter XI, pp. 402-403",
    sourceUrl: "https://archive.org/details/principlesofpsyc001jame",
  },
  {
    id: "check-d-james-attention-foreground-choice",
    ideaId: "discovery-d-james-attention-foreground-choice",
    takeaway:
      "Giving attention to one thing means stepping back from other things.",
    prompt:
      "You choose the next math step instead of opening a message. Which description fits the card?",
    options: [
      {
        id: "a",
        label: "You focus on the problem and leave the message for later",
      },
      {
        id: "b",
        label: "You decide that every message matters less than your homework",
      },
      {
        id: "c",
        label: "You learn that moving a phone guarantees correct math answers",
      },
    ],
    correctOptionId: "a",
    distractorRationales: {
      b: "The card leaves room for an urgent message. This choice doesn't settle which task matters most in every situation.",
      c: "Moving a phone is an optional action in our example. The card doesn't promise that it improves attention or makes answers correct.",
    },
    explanation:
      "James described one thing becoming clear while we step back from other things. Choosing the next math step illustrates that idea. The phone action is our suggestion, not a study result.",
    sourceLabel:
      "William James, The Principles of Psychology, vol. I (Henry Holt, New York, 1890), chapter XI, pp. 403-404",
    sourceUrl: "https://archive.org/details/principlesofpsyc001jame",
  },
  {
    id: "check-d-james-attention-derived-interest",
    ideaId: "discovery-d-james-attention-derived-interest",
    takeaway:
      "A task can matter because it connects to something you care about.",
    prompt: "Why do the party sums matter to the pupil in the card?",
    options: [
      {
        id: "a",
        label: "The pupil enjoys adding prices for its own sake",
      },
      {
        id: "b",
        label: "The pupil notices the bright colors on the price list",
      },
      {
        id: "c",
        label: "The pupil wants money left for a party game",
      },
    ],
    correctOptionId: "c",
    distractorRationales: {
      a: "The example says adding prices feels dull. The reason to do it comes from the party plan, not enjoyment of sums themselves.",
      b: "The card doesn't mention bright colors. The link is between adding prices and having money for a game.",
    },
    explanation:
      "James described interest that comes from a connection to something else. Here the pupil cares about the game, which gives the sums a purpose. The sums may still feel boring.",
    sourceLabel:
      "William James, The Principles of Psychology, vol. I (Henry Holt, New York, 1890), chapter XI, pp. 416-417",
    sourceUrl: "https://archive.org/details/principlesofpsyc001jame",
  },
  {
    id: "check-d-james-attention-return-to-topic",
    ideaId: "discovery-d-james-attention-return-to-topic",
    takeaway:
      "Returning after your mind wanders can be part of staying with a topic.",
    prompt:
      "You notice thoughts of lunch, then return to your reading. What fits James's account in the card?",
    options: [
      {
        id: "a",
        label: "A return is part of continuing your work on the page",
      },
      {
        id: "b",
        label: "A return proves that you understand everything on the page",
      },
      {
        id: "c",
        label: "A return tells you exactly how long anyone pays attention",
      },
    ],
    correctOptionId: "a",
    distractorRationales: {
      b: "Coming back to the page doesn't show what you understood. You still need to check the meaning.",
      c: "This is an invented example, not a measurement. It gives no fixed attention time for you or anyone else.",
    },
    explanation:
      "James described repeated efforts to return, with interest holding a topic in between. Our reading example invites you to notice a return and choose a small next step.",
    sourceLabel:
      "William James, The Principles of Psychology, vol. I (Henry Holt, New York, 1890), chapter XI, pp. 420-421",
    sourceUrl: "https://archive.org/details/principlesofpsyc001jame",
  },
  {
    id: "check-d-james-attention-new-question",
    ideaId: "discovery-d-james-attention-new-question",
    takeaway:
      "A different question can give you another part of the same topic to explore.",
    prompt:
      "Your rainforest group is stuck rereading its animal list. Which move matches the card's suggestion?",
    options: [
      {
        id: "a",
        label: "Copy the same animal list onto another piece of paper",
      },
      {
        id: "b",
        label: "Ask how the animals on the list find their food",
      },
      {
        id: "c",
        label: "Switch to a different project whenever a question feels hard",
      },
    ],
    correctOptionId: "b",
    distractorRationales: {
      a: "Copying the list repeats the same material. It doesn't ask a question about another part of the topic.",
      c: "The suggestion changes the question while staying with rainforests. It doesn't say to leave every hard task.",
    },
    explanation:
      "James supported Helmholtz's idea of new questions and discussed different ways of looking at a topic. Asking about food keeps rainforests as the topic while giving the group another question.",
    sourceLabel:
      "William James, The Principles of Psychology, vol. I (Henry Holt, New York, 1890), chapter XI, pp. 422-424",
    sourceUrl: "https://archive.org/details/principlesofpsyc001jame",
  },
];

interface SampleClaim {
  readonly kind: "source-argument" | "editorial-application" | "limit";
  readonly claim: string;
  readonly sourceLocation: string;
}

export const releaseDSampleClaimMap: readonly {
  readonly ideaId: string;
  readonly sourceUrl: string;
  readonly claims: readonly SampleClaim[];
}[] = [
  {
    ideaId: "discovery-d-james-attention-selective-experience",
    sourceUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "James argues against equating experience with everything present to the senses, giving selective interest a shaping role.",
        sourceLocation:
          "Chapter XI, pp. 402-403, opening argument about experience and interest; scan images 422-423.",
      },
      {
        kind: "editorial-application",
        claim:
          "The invented classroom compares noticing a play poster with noticing a football; asking a friend adds another account of the same day.",
        sourceLocation:
          "Editorial analogy to pp. 402-403; the classroom and friend conversation are invented, not James's examples.",
      },
      {
        kind: "limit",
        claim: "Missing a detail does not make it unimportant.",
        sourceLocation:
          "Editorial boundary of pp. 402-403; noticing something does not establish its importance.",
      },
    ],
  },
  {
    ideaId: "discovery-d-james-attention-foreground-choice",
    sourceUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "James defines attention through a distinct object or train of thought and withdrawal from other possibilities.",
        sourceLocation:
          "Chapter XI, definition spanning pp. 403-404; scan images 423-424.",
      },
      {
        kind: "editorial-application",
        claim:
          "The math-and-phone example asks readers to choose a next task and what to leave for later. Putting the phone out of reach is an optional editorial action, not James's instruction or a tested outcome.",
        sourceLocation:
          "Editorial application of pp. 403-404; the phone, homework and suggested action are original examples.",
      },
      {
        kind: "limit",
        claim:
          "Choosing homework does not establish the best priority; an urgent message could deserve attention instead.",
        sourceLocation:
          "Editorial boundary of pp. 403-404; the definition supplies no priority ranking or evidence for the phone suggestion.",
      },
    ],
  },
  {
    ideaId: "discovery-d-james-attention-derived-interest",
    sourceUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "James distinguishes interest in something itself from interest it gains through association with something else.",
        sourceLocation:
          "Chapter XI, The varieties of attention, pp. 416-417; scan images 436-437.",
      },
      {
        kind: "editorial-application",
        claim:
          "The invented class-party budget connects dull sums to a desired game. Asking what a task helps you do is an optional editorial reflection.",
        sourceLocation:
          "Editorial analogy to pp. 416-417; James does not give the class-party budget example.",
      },
      {
        kind: "limit",
        claim: "Finding a purpose does not mean the task will feel enjoyable.",
        sourceLocation:
          "Editorial limit on the application of pp. 416-417; the purpose and pleasure of a task are not equated.",
      },
    ],
  },
  {
    ideaId: "discovery-d-james-attention-return-to-topic",
    sourceUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "James describes renewed voluntary efforts and intervening passive interest, distinguishing a continuing topic from an unchanging object.",
        sourceLocation:
          "Chapter XI, pp. 420-421, voluntary attention discussion; scan images 440-441. The historical seconds assertion and Cattell footnote are not adopted as a modern rule.",
      },
      {
        kind: "editorial-application",
        claim:
          "The invented pupil returns from thoughts of lunch to a homework page. Finding the last remembered sentence and naming a small reading step are optional editorial actions.",
        sourceLocation:
          "Editorial application of pp. 420-421; no pupil, reading method or measured result is reported by James.",
      },
      {
        kind: "limit",
        claim:
          "Returning to a page does not establish that the reader understood it.",
        sourceLocation:
          "Editorial boundary of pp. 420-421; the example does not test comprehension. The source's duration assertion is not adopted as a universal modern measurement.",
      },
    ],
  },
  {
    ideaId: "discovery-d-james-attention-new-question",
    sourceUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "James endorses Helmholtz on new questions and extends the point to considering different aspects and relations of a topic.",
        sourceLocation:
          "Chapter XI, pp. 422-424; scan images 442-444. Helmholtz quotation ends near the top of p. 423; James's extension follows, with the educational caveat on p. 424.",
      },
      {
        kind: "editorial-application",
        claim:
          "The invented rainforest-poster group changes its question from animal names to finding food while keeping the same topic.",
        sourceLocation:
          "Editorial application of pp. 422-424; the rainforest project and question are invented.",
      },
      {
        kind: "limit",
        claim:
          "A new question does not guarantee interest or complete the project.",
        sourceLocation:
          "Editorial boundary of pp. 423-424; James acknowledges difficulty turning an educational ideal into practical directions on p. 424. No efficacy claim follows from the poster example.",
      },
    ],
  },
];

export const releaseDSampleProvenance: readonly ProvenanceRecord[] = [
  { id: releaseDSampleStory.id, kind: "story" as const },
  ...releaseDSampleIdeas.map((idea) => ({
    id: idea.id,
    kind: "card" as const,
  })),
  ...releaseDSampleChecks.map((check) => ({
    id: check.id,
    kind: "check" as const,
  })),
].map(({ id, kind }) => ({
  id,
  kind,
  author:
    "William James (historical source); Noodlepip Editorial (original adaptation)",
  editorialAuthor:
    "Noodlepip Editorial, AI-assisted with Codex; no independent human or subject-expert review recorded",
  sourceUrl,
  retrievedAt: "2026-11-30",
  license:
    "MIT for original Noodlepip prose, prompts and checks only. The verified 1890 Henry Holt English volume has a United States public-domain review basis in docs/release-d-provenance.md. No source text, scan, OCR, illustration or modern website layer is bundled.",
  attribution:
    "William James, The Principles of Psychology, volume I, chapter XI, Attention, pp. 402-424, New York: Henry Holt and Company, 1890. Internet Archive principlesofpsyc001jame; title and copyright images inspected through the Commons scan mirror.",
  changes:
    "Original paraphrase of selected historical arguments; invented school, homework, phone, party-budget and rainforest-project examples, optional actions, reflections and explained checks. Revised after the owner's 2026-11-30 request for clearer language and everyday examples. Claim map separates source argument, editorial application and limit. No verbatim passage or third-party asset included.",
  jurisdictionNote:
    "United States only first-release review basis: observed New York 1890 title and copyright pages; Copyright Office Circular 15A p. 2 supplies the pre-1931 US publication term rule. AI research inference, not legal or named expert sign-off. Owner approved the mix and revised sample; independent AI source comparison is recorded separately. Development integration does not approve publication. No other territory or work cleared.",
  reviewerRole: "ai-reviewer",
  reviewDate: "2026-11-30",
  reviewScope:
    "Codex author self-check only: compared these five cards, five checks and story claims with inspected 1890 title/copyright images and chapter XI pp. 402-404, 416-417, 420-424; checked historical/editorial limits and source locators. Not an independent factual pass, human review, modern empirical validation or publication approval.",
}));

export const releaseDIdeas = [
  ...releaseDSampleIdeas,
  ...releaseDTechnologyIdeas,
  ...releaseDLearningIdeas,
];
export const releaseDStories = [
  releaseDSampleStory,
  ...releaseDTechnologyStories,
  ...releaseDLearningStories,
];
export const releaseDChecks = [
  ...releaseDSampleChecks,
  ...releaseDTechnologyChecks,
  ...releaseDLearningChecks,
];
export const releaseDClaimMap = [
  ...releaseDSampleClaimMap,
  ...releaseDTechnologyClaimMap,
  ...releaseDLearningClaimMap,
];
export const releaseDProvenance = [
  ...releaseDSampleProvenance,
  ...releaseDTechnologyProvenance,
  ...releaseDLearningProvenance,
];
