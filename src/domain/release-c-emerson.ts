// Original, non-runtime Release C draft. Source reading: docs/release-c-emerson-evidence.md.
import type { Idea } from "./catalog.ts";
import type { ComprehensionCheck } from "./checks.ts";
import type { ProvenanceRecord } from "./content-provenance.ts";
import type { Story } from "./stories.ts";

const sourceUrl = "https://archive.org/details/emersonralessays00emerrich";
const attribution =
  "Ralph Waldo Emerson, Essays (James Munroe and Company, Boston, 1841), Essay II, Self-Reliance";

export const releaseCEmersonIdeas: readonly Idea[] = [
  {
    id: "discovery-c-emerson-hear-your-observation",
    topic: "Decisions",
    title: "Give your own observation a hearing",
    body: "A member of an art club notices that its familiar poster is hard to read, but hesitates to suggest a change. This is our invented setting for Emerson's opening concern: people dismiss their own thoughts, then admire similar thoughts expressed by somebody else. His essay urges self-trust rather than imitation. Our application is to state the observation before borrowing the group's verdict. An observation deserves examination, not automatic acceptance. The club still needs to examine the proposed design and hear from the people who will read it.",
    prompt:
      "What observation have you dismissed before giving it a fair examination?",
  },
  {
    id: "discovery-c-emerson-show-the-work",
    topic: "Decisions",
    title: "Put a proposal beside its reputation",
    body: "The club member brings a revised poster instead of relying on the reputation of a favorite designer. In Self-Reliance, Emerson criticizes conformity that lets an affiliation predict a person's argument, and asks to encounter the person's own work. Our editorial application is to make a proposal concrete enough to discuss. The poster is an invented example, not an experiment reported by Emerson. Examining the work does not make reputation irrelevant or establish that the new design is better; those are further judgments for the club.",
    prompt:
      "Where could showing your work add something that a name or affiliation cannot?",
  },
  {
    id: "discovery-c-emerson-reconsider-the-old-position",
    topic: "Decisions",
    title: "A past opinion need not finish the conversation",
    body: "Last week, the member defended the old poster. Now a trial print reveals that the small lettering disappears at a distance. Our invented continuation applies Emerson's attack on clinging to past words merely to avoid contradiction. The member can explain a changed position without treating the earlier statement as a permanent command. Emerson's argument is broader and more forceful than a modern rule for testing posters. Our evidence-based example is an editorial choice: changing one's mind is not itself proof that the new opinion is correct.",
    prompt:
      "Which past position would you examine again if you were deciding from today's information?",
  },
  {
    id: "discovery-c-emerson-recognize-the-argument",
    topic: "Decisions",
    title: "Know what kind of claim you are reading",
    body: "The club finds Emerson's confidence in individual judgment appealing. Reading further matters: his account connects intuition with a divine source shared by people and nature. This is a religious and philosophical argument, not a controlled comparison of decisions. Our editorial question is which parts of the argument a reader accepts, and on what grounds. Calling it philosophy does not settle its value or refute it. It does prevent us from presenting Emerson's self-trust as a scientifically demonstrated method for designing a poster or making every decision.",
    prompt:
      "Which belief supports a piece of advice you like, and do you accept that belief?",
  },
  {
    id: "discovery-c-emerson-judgment-and-commitments",
    topic: "Decisions",
    title: "Consider independence alongside commitments",
    body: "The member wants an original poster and has promised the club clear event information. Near the essay's discussion of personal relations, Emerson says he will support his family while fulfilling those relations in his own way. Elsewhere his rejection of social demands is much harsher. Our selective application is to distinguish choosing an approach from abandoning a commitment. That distinction is our editorial reflection, not a complete statement of his ethics. The essay does not decide which promises our club member should keep or how competing duties should be resolved.",
    prompt:
      "Where can you choose your own approach while taking a commitment seriously?",
  },
];

export const releaseCEmersonStory: Story = {
  id: "story-release-c-emerson-independent-judgment",
  title: "Thinking for yourself, with limits",
  subtitle: "A selective reading of Emerson's Self-Reliance",
  author:
    "Ralph Waldo Emerson; adaptation by Noodlepip Editorial (AI-assisted)",
  kind: "book",
  sourceUrl,
  topic: "Decisions",
  accent: "#E8D8A9",
  ideaIds: releaseCEmersonIdeas.map((idea) => idea.id),
  summary:
    "An invented art club explores self-trust, work, revision, philosophical assumptions and commitments. The draft separates a selective reading of Emerson from its own applications and does not endorse every claim in the essay.",
};

const rows = [
  [
    "37-39",
    "People dismiss their own thoughts and later recognize them in admired work; Emerson urges self-trust over imitation.",
    "A club member gives an observation about poster legibility a fair hearing.",
    "Self-trust does not establish that an observation or proposed design is correct.",
  ],
  [
    "44-45",
    "Emerson criticizes predictable arguments based on affiliation and emphasizes a person's own work.",
    "The member brings a revised poster for discussion rather than borrowing a designer's reputation.",
    "This application does not prove that reputation is irrelevant or that the revision is better.",
  ],
  [
    "46-48",
    "Emerson challenges attachment to past statements and invites expression of present conviction despite contradiction.",
    "A trial print prompts a member to reconsider last week's position.",
    "Using observed printing results as a reason for revision is editorial, not Emerson's complete account.",
  ],
  [
    "52-55",
    "Emerson grounds intuition in a shared divine source and describes involuntary perception as authoritative.",
    "The club asks which assumptions support advice that it finds attractive.",
    "This philosophical account is not a controlled empirical comparison or guaranteed decision technique.",
  ],
  [
    "59-61; compare 41-43",
    "Emerson describes supporting family in his own way, while other passages reject social claims more harshly.",
    "The member distinguishes choosing a design approach from abandoning a promise to the club.",
    "A selective reflection does not resolve the essay's tensions or supply a complete ethics of obligation.",
  ],
] as const;

export const releaseCEmersonClaimMap = releaseCEmersonIdeas.map(
  (idea, index) => ({
    ideaId: idea.id,
    sourceUrl,
    claims: [
      {
        kind: "source-argument" as const,
        claim: rows[index][1],
        sourceLocation: `Essay II, printed pp. ${rows[index][0]}.`,
      },
      {
        kind: "editorial-application" as const,
        claim: rows[index][2],
        sourceLocation: `Original art-club example prompted by pp. ${rows[index][0]}; no such club appears in the source.`,
      },
      {
        kind: "limit" as const,
        claim: rows[index][3],
        sourceLocation: `Editorial boundary of the selective reading of pp. ${rows[index][0]}.`,
      },
    ],
  }),
);

export const releaseCEmersonChecks: readonly ComprehensionCheck[] = [
  {
    id: "check-c-emerson-hear-your-observation",
    ideaId: releaseCEmersonIdeas[0].id,
    takeaway:
      "Self-trust gives an observation a hearing; it does not establish the observation's truth.",
    prompt:
      "What follows from the first card's application to the poster discussion?",
    options: [
      { id: "a", label: "Back the familiar format with its past popularity" },
      { id: "b", label: "Give one's own observation a fair examination" },
      { id: "c", label: "Choose the design the club has approved before" },
    ],
    correctOptionId: "b",
    distractorRationales: {
      a: "Popularity does not examine the member's observation.",
      c: "Past approval can bypass the new observation rather than give it a hearing.",
    },
    explanation:
      "Emerson urges attention to thoughts that people dismiss because they are their own. The poster discussion and the requirement to examine its legibility are our editorial application, not an experiment from the essay.",
    sourceLabel: `${attribution}; pp. 37-39`,
    sourceUrl,
  },
  {
    id: "check-c-emerson-show-the-work",
    ideaId: releaseCEmersonIdeas[1].id,
    takeaway:
      "Concrete work adds something to a discussion that an affiliation or reputation alone does not provide.",
    prompt: "How does the revised poster illustrate the second card?",
    options: [
      { id: "a", label: "Borrow the standing of a respected design group" },
      { id: "b", label: "Replace the proposal with an established opinion" },
      { id: "c", label: "Present the proposal for others to examine" },
    ],
    correctOptionId: "c",
    distractorRationales: {
      a: "Borrowing standing leaves the proposal itself unexamined.",
      b: "An established opinion can stand in for the member's work instead of making it concrete.",
    },
    explanation:
      "The application draws on Emerson's contrast between affiliation-driven argument and a person's own work. Letting the club inspect a poster is editorial; Emerson does not test its design or show that reputation is useless.",
    sourceLabel: `${attribution}; pp. 44-45`,
    sourceUrl,
  },
  {
    id: "check-c-emerson-reconsider-the-old-position",
    ideaId: releaseCEmersonIdeas[2].id,
    takeaway:
      "A previous public statement need not end present inquiry, but changing it does not prove the new position.",
    prompt:
      "Which response follows the card after the trial print reveals a problem?",
    options: [
      { id: "a", label: "Reconsider present reasons for the past position" },
      { id: "b", label: "Treat last week's statement as the deciding reason" },
      { id: "c", label: "Choose the new view because it differs from the old" },
    ],
    correctOptionId: "a",
    distractorRationales: {
      b: "That makes avoiding contradiction more important than examining the current issue.",
      c: "Difference from an old opinion is not evidence that the new opinion is correct.",
    },
    explanation:
      "Emerson attacks attachment to past words for the sake of consistency. The trial-print evidence is our editorial example; his broader call to present conviction is not being rewritten as an empirical test procedure.",
    sourceLabel: `${attribution}; pp. 46-48`,
    sourceUrl,
  },
  {
    id: "check-c-emerson-recognize-the-argument",
    ideaId: releaseCEmersonIdeas[3].id,
    takeaway:
      "The essay's case for intuition rests on philosophical and religious commitments, not an efficacy trial.",
    prompt:
      "What kind of support for self-trust does the fourth card locate in Emerson?",
    options: [
      {
        id: "a",
        label:
          "A modern comparison of creative decisions across several groups",
      },
      {
        id: "b",
        label: "A historical comparison of institutions and their decisions",
      },
      {
        id: "c",
        label: "A religious and philosophical account of individual intuition",
      },
    ],
    correctOptionId: "c",
    distractorRationales: {
      a: "The located passage is not a modern comparative study.",
      b: "Although the essay invokes historical examples elsewhere, this passage grounds intuition in a divine source rather than comparing institutional outcomes.",
    },
    explanation:
      "The passage links intuition, nature and a shared divine source. Identifying those commitments helps locate the kind of argument being made; it neither demonstrates its scientific efficacy nor settles its philosophical worth.",
    sourceLabel: `${attribution}; pp. 52-55`,
    sourceUrl,
  },
  {
    id: "check-c-emerson-judgment-and-commitments",
    ideaId: releaseCEmersonIdeas[4].id,
    takeaway:
      "Choosing an approach and deciding which commitments matter are distinct questions in this selective application.",
    prompt:
      "Which distinction does the final card ask the club member to consider?",
    options: [
      { id: "a", label: "Keep familiar customs to show loyalty to the club" },
      { id: "b", label: "Keep a commitment while choosing how to fulfil it" },
      { id: "c", label: "Let the club's approval decide which duties matter" },
    ],
    correctOptionId: "b",
    distractorRationales: {
      a: "Loyalty expressed through custom does not distinguish the commitment from the approach.",
      c: "Making approval decisive leaves the question of independent judgment unresolved.",
    },
    explanation:
      "Emerson describes fulfilling family relations in his own way, amid passages that reject social claims more harshly. The distinction about the club's promise is editorial and selective; it does not turn the essay into a complete, consistent rulebook for duties.",
    sourceLabel: `${attribution}; pp. 59-61; compare pp. 41-43`,
    sourceUrl,
  },
];

export const releaseCEmersonProvenance: readonly ProvenanceRecord[] = [
  { id: releaseCEmersonStory.id, kind: "story" as const },
  ...releaseCEmersonIdeas.map((idea) => ({
    id: idea.id,
    kind: "card" as const,
  })),
  ...releaseCEmersonChecks.map((check) => ({
    id: check.id,
    kind: "check" as const,
  })),
].map(({ id, kind }) => ({
  id,
  kind,
  author:
    "Ralph Waldo Emerson (source); Noodlepip Editorial (original adaptation)",
  editorialAuthor:
    "AI-assisted with Codex; no independent human or subject-expert review recorded",
  sourceUrl,
  retrievedAt: "2026-11-30",
  license:
    "MIT for original Noodlepip prose/questions only; 1841 Boston edition has a documented US pre-1931 publication basis. No scan, transcription file, annotations or source passage bundled.",
  attribution,
  changes:
    "Selective original paraphrase, invented art-club application, reflection prompts and conceptual checks; philosophical and ethical limitations explicit.",
  jurisdictionNote:
    "United States only. Root inspected title and copyright page images and bounded primary OCR passages; evidence in docs/release-c-emerson-evidence.md. Not expert or publication approval, and not worldwide clearance.",
}));
