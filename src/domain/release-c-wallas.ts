// Unpublished S095 draft. S094 and publication decisions remain separate.
import type { Idea } from "./catalog.ts";
import type { ComprehensionCheck } from "./checks.ts";
import type { ProvenanceRecord } from "./content-provenance.ts";
import type { Story } from "./stories.ts";

const sourceUrl = "https://archive.org/details/theartofthought";

export const releaseCWallasIdeas: readonly Idea[] = [
  {
    id: "discovery-c-wallas-prepare-a-question",
    topic: "Learning",
    title: "Give the search a question",
    body: "A volunteer is writing a museum label for an old suitcase. Before searching for a memorable opening, she checks its date, ownership and place in the exhibition. This is our invented example of preparation in Wallas's historical model: deliberate investigation gives thinking material and direction. He connects preparation with systematic methods and a clearly posed question. Our application is to ask what this label should help visitors notice. Collecting facts does not itself select a compelling story, and the model supplies no measured promise that this exercise will improve the label.",
    prompt: "What question would give your next search a clearer direction?",
  },
  {
    id: "discovery-c-wallas-leave-an-interval",
    topic: "Learning",
    title: "Leave a question unfinished for a while",
    body: "The volunteer has gathered her material but keeps rewriting the same opening. In our imagined continuation, she sets the suitcase label aside and handles another task. Wallas calls an interval without conscious work on a particular problem incubation; he distinguishes working on something else from wider mental relaxation. Our editorial suggestion is to leave room for an interval after preparation, rather than demanding an immediate answer. This is an invitation to observe your own work, not evidence that a break triggers hidden problem solving or that a useful idea will arrive on schedule.",
    prompt:
      "What prepared question could you set aside, and when would you return to it?",
  },
  {
    id: "discovery-c-wallas-notice-an-emerging-idea",
    topic: "Learning",
    title: "An emerging idea is still an idea to examine",
    body: "Later, the volunteer imagines opening the label with the suitcase's worn handle: an invitation to consider who carried it. This invented moment illustrates illumination, Wallas's name for an idea's appearance and its accompanying processes. His account also includes intimation, a sometimes dim awareness that an idea is approaching; illumination is richer than a flash in isolation. Our application is to make room to notice a possible connection. The handle's meaning still needs evidence. Neither vividness nor a feeling of approaching insight establishes that this interpretation belongs in the finished exhibition.",
    prompt:
      "What promising connection have you noticed, and what remains uncertain about it?",
  },
  {
    id: "discovery-c-wallas-verify-the-connection",
    topic: "Learning",
    title: "Give the promising idea another kind of work",
    body: "The volunteer now checks whether the ownership record supports her proposed story about the suitcase. She drafts the label and separates documented details from what she merely imagined. Our example applies verification, the conscious work Wallas describes as testing an idea's validity and giving it exact form. In his account, an inspiration can offer a starting point while leaving substantial work undone. Our museum application is editorial: decide which claims can be supported before presenting them. A graceful opening may need revision or rejection, and checking these claims does not settle every question about the exhibition.",
    prompt:
      "Which claim in a promising idea needs checking before you share it?",
  },
  {
    id: "discovery-c-wallas-use-a-flexible-map",
    topic: "Learning",
    title: "Use the stages without forcing the order",
    body: "Checking the label reveals a gap in the suitcase's history, so the volunteer returns to research while trying another opening. Our invented ending resists turning Wallas's four stages into a rigid timetable. He says stages overlap across problems and even within one problem, and acknowledges that some thinking fits a problem-and-solution scheme poorly. Our application is to ask what kind of work the label needs now: preparation, an interval, attention to an emerging idea, or verification. This historical model offers a vocabulary for reflection; it does not establish a universal sequence or a guarantee of creative success.",
    prompt:
      "Where does your current work resist a neat sequence, and what does it need next?",
  },
];

export const releaseCWallasStory: Story = {
  id: "story-release-c-wallas-stages-of-thought",
  title: "Making room for an idea, then checking it",
  subtitle: "Five reflections on Graham Wallas's historical model of thought",
  author: "Graham Wallas; adaptation by Noodlepip Editorial (AI-assisted)",
  kind: "book",
  sourceUrl,
  topic: "Learning",
  accent: "#ABCFE7",
  ideaIds: releaseCWallasIdeas.map((idea) => idea.id),
  summary:
    "An invented museum-label project explores preparation, incubation, illumination and verification in Chapter IV of The Art of Thought, including intimation and overlapping stages. Original editorial reflections, without a claim of measured creative benefits.",
};

interface WallasClaim {
  readonly kind: "source-argument" | "editorial-application" | "limit";
  readonly claim: string;
  readonly sourceLocation: string;
}

export const releaseCWallasClaimMap: readonly {
  readonly ideaId: string;
  readonly sourceUrl: string;
  readonly claims: readonly WallasClaim[];
}[] = [
  {
    ideaId: "discovery-c-wallas-prepare-a-question",
    sourceUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "Wallas describes preparation as investigation and connects it with systematic methods and a clear question.",
        sourceLocation:
          "Chapter IV, pp. 80, 82–85; especially systematic examination and problem-attitude on p. 84.",
      },
      {
        kind: "editorial-application",
        claim:
          "Research the invented suitcase and ask what its label should help visitors notice.",
        sourceLocation:
          "Editorial analogy to Chapter IV, pp. 80, 83–84; the museum and volunteer are invented.",
      },
      {
        kind: "limit",
        claim:
          "Facts do not select the story; no measured benefit of this exercise is established.",
        sourceLocation:
          "Editorial boundary of pp. 80–85; preface p. 5 describes the author's experiential and reported material, not a trial of this exercise.",
      },
    ],
  },
  {
    ideaId: "discovery-c-wallas-leave-an-interval",
    sourceUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "Incubation includes not consciously thinking about the problem; an interval may involve other work or relaxation.",
        sourceLocation:
          "Chapter IV, p. 86; further discussion of relaxation and preparation/verification effort, pp. 87–90.",
      },
      {
        kind: "editorial-application",
        claim:
          "Set aside the invented label after preparation and observe what happens on returning.",
        sourceLocation:
          "Editorial application of Chapter IV, pp. 86–88; no museum outcome is reported in the source.",
      },
      {
        kind: "limit",
        claim:
          "The suggested interval proves neither hidden problem solving nor a scheduled breakthrough.",
        sourceLocation:
          "Editorial evidentiary limit; Chapter IV, p. 94 and its footnote report differing interpretations of incubation, not a test of this suggestion.",
      },
    ],
  },
  {
    ideaId: "discovery-c-wallas-notice-an-emerging-idea",
    sourceUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "Illumination includes an idea's appearance and accompanying processes; intimation names a rising awareness of its approach.",
        sourceLocation:
          "Chapter IV, p. 80; pp. 93–98, especially the definition of intimation on p. 97.",
      },
      {
        kind: "editorial-application",
        claim:
          "The invented volunteer notices a connection between a worn handle and the person carrying it.",
        sourceLocation:
          "Editorial illustration of Chapter IV, pp. 93–98; the suitcase and interpretation are ours.",
      },
      {
        kind: "limit",
        claim:
          "Vividness and approaching insight are not evidence for the proposed museum interpretation.",
        sourceLocation:
          "Editorial boundary of Chapter IV, pp. 81, 93–98; verification remains distinct from the felt arrival of an idea.",
      },
    ],
  },
  {
    ideaId: "discovery-c-wallas-verify-the-connection",
    sourceUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "Verification tests validity and gives an idea exact form through conscious work; inspiration leaves work to do.",
        sourceLocation:
          "Chapter IV, p. 81, discussion of Poincare as reported by Wallas; pp. 85–86 on conscious verification.",
      },
      {
        kind: "editorial-application",
        claim:
          "Check an invented ownership record, draft the label and separate documentation from imagination.",
        sourceLocation:
          "Editorial analogy to Chapter IV, pp. 81, 85–86; museum evidence practice is our application.",
      },
      {
        kind: "limit",
        claim:
          "Checking the label's claims does not settle every exhibition decision.",
        sourceLocation:
          "Editorial limit of the application to Chapter IV, pp. 81, 85–86; this source supplies no exhibition-specific result.",
      },
    ],
  },
  {
    ideaId: "discovery-c-wallas-use-a-flexible-map",
    sourceUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "Stages overlap across and within problems; some thinking fits the problem-and-solution scheme poorly.",
        sourceLocation:
          "Chapter IV, pp. 81–82; subject-dependent intervention is also discussed on pp. 106–107.",
      },
      {
        kind: "editorial-application",
        claim:
          "Return to research when the invented label reveals a gap, asking which kind of work is needed next.",
        sourceLocation:
          "Editorial application of Chapter IV, pp. 81–82; no museum case occurs in Wallas.",
      },
      {
        kind: "limit",
        claim:
          "Use this historical model as reflective vocabulary, without asserting a universal sequence or guaranteed success.",
        sourceLocation:
          "Editorial evidentiary boundary informed by Chapter IV, pp. 79, 81–82, 106–107 and preface p. 5; no contemporary efficacy review was undertaken.",
      },
    ],
  },
];

export const releaseCWallasChecks: readonly ComprehensionCheck[] = [
  {
    id: "check-c-wallas-prepare-a-question",
    ideaId: "discovery-c-wallas-prepare-a-question",
    takeaway:
      "Preparation gives inquiry material and direction without delivering its finished result.",
    prompt:
      "Which action best illustrates preparation in the suitcase-label example?",
    options: [
      {
        id: "a",
        label:
          "Set the unfinished label aside while attending to another exhibition task.",
      },
      {
        id: "b",
        label: "Examine whether a finished opening is supported by the record.",
      },
      {
        id: "c",
        label:
          "Check the ownership record and define what visitors should learn.",
      },
    ],
    correctOptionId: "c",
    distractorRationales: {
      a: "Setting the particular problem aside illustrates the interval discussed as incubation, rather than initial investigation.",
      b: "Testing a proposed opening illustrates verification; preparation establishes material and the question to investigate.",
    },
    explanation:
      "Chapter IV, pp. 80 and 83–84, connects preparation with investigation, systematic methods and a clear question. Checking records to frame the museum task is our illustration, not Wallas's own example.",
    sourceLabel:
      "Graham Wallas, The Art of Thought (Jonathan Cape, 1926), Chapter IV, pp. 80, 83–84; museum example is editorial",
    sourceUrl,
  },
  {
    id: "check-c-wallas-leave-an-interval",
    ideaId: "discovery-c-wallas-leave-an-interval",
    takeaway:
      "Wallas distinguishes an interval without conscious work on a problem from an interval without any mental work.",
    prompt:
      "The volunteer puts the label aside to handle another task. How does this fit Wallas's account?",
    options: [
      {
        id: "a",
        label:
          "The label is set aside while conscious work continues on another task.",
      },
      {
        id: "b",
        label:
          "It illustrates illumination because the original question remains unfinished.",
      },
      {
        id: "c",
        label:
          "It illustrates verification because attention has moved to a different task.",
      },
    ],
    correctOptionId: "a",
    distractorRationales: {
      c: "Verification tests and develops a proposed idea; shifting attention away from the label does not itself do that work.",
      b: "An unfinished question is not an arriving idea. Illumination concerns that arrival and its accompanying processes.",
    },
    explanation:
      "Chapter IV, p. 86, distinguishes working on other problems from wider relaxation during incubation. This supports the classification of our example, not a prediction that the interval produces a solution.",
    sourceLabel:
      "Graham Wallas, The Art of Thought (Jonathan Cape, 1926), Chapter IV, p. 86; task example is editorial",
    sourceUrl,
  },
  {
    id: "check-c-wallas-notice-an-emerging-idea",
    ideaId: "discovery-c-wallas-notice-an-emerging-idea",
    takeaway:
      "Intimation concerns an emerging idea; evidence for that idea is a further question.",
    prompt:
      "Which distinction best preserves the card's treatment of an emerging connection?",
    options: [
      {
        id: "a",
        label:
          "Its emotional vividness supplies the historical support that the label needs.",
      },
      {
        id: "b",
        label:
          "Intimation concerns its approach; historical support still needs checking.",
      },
      {
        id: "c",
        label:
          "Its arrival belongs to verification; checking the record belongs to illumination.",
      },
    ],
    correctOptionId: "b",
    distractorRationales: {
      c: "This reverses the roles: illumination concerns the idea's appearance, while verification tests and develops it.",
      a: "A feeling about a connection does not document the suitcase's history; the card's evidence caution is editorial.",
    },
    explanation:
      "Wallas defines intimation within illumination on p. 97, after discussing processes around an idea's appearance on pp. 93–96. Our caution about historical support applies that distinction to the invented museum; p. 81 separately describes testing validity.",
    sourceLabel:
      "Graham Wallas, The Art of Thought (Jonathan Cape, 1926), Chapter IV, pp. 81, 93–98; evidence caution is editorial",
    sourceUrl,
  },
  {
    id: "check-c-wallas-verify-the-connection",
    ideaId: "discovery-c-wallas-verify-the-connection",
    takeaway:
      "A promising idea can begin work that still requires testing and precise expression.",
    prompt:
      "The opening sounds good but the ownership record conflicts with it. What fits the card's application of verification?",
    options: [
      {
        id: "a",
        label:
          "Preserve the historical claim because the wording expresses the idea vividly.",
      },
      {
        id: "b",
        label:
          "Classify the conflicting record as a new illumination and leave its implications unexplored.",
      },
      {
        id: "c",
        label:
          "Investigate the conflict and revise or reject the unsupported part of the opening.",
      },
    ],
    correctOptionId: "c",
    distractorRationales: {
      a: "Expressive wording does not resolve conflicting evidence; verification involves testing the proposed idea.",
      b: "Noticing the conflict leaves verification unfinished. The example asks what the evidence permits the label to claim.",
    },
    explanation:
      "Chapter IV, p. 81, describes verification as testing validity and reducing an idea to exact form; pp. 85–86 connect it with conscious methods. Revising the museum label in response to a conflicting record is our editorial application.",
    sourceLabel:
      "Graham Wallas, The Art of Thought (Jonathan Cape, 1926), Chapter IV, pp. 81, 85–86; record conflict is editorial",
    sourceUrl,
  },
  {
    id: "check-c-wallas-use-a-flexible-map",
    ideaId: "discovery-c-wallas-use-a-flexible-map",
    takeaway:
      "Overlapping stages make the model a flexible vocabulary for this reflection.",
    prompt:
      "Verification sends the volunteer back to research. Which reading best fits the source and card?",
    options: [
      {
        id: "a",
        label:
          "Overlapping kinds of work let the research gap guide her next action.",
      },
      {
        id: "b",
        label:
          "Reclassify the earlier idea as preparation when research resumes.",
      },
      {
        id: "c",
        label:
          "Complete the current label before starting preparation on the same project.",
      },
    ],
    correctOptionId: "a",
    distractorRationales: {
      c: "This imposes a fixed order that Wallas qualifies on pp. 81–82, including overlap within the same problem.",
      b: "A later research need does not change an earlier idea's arrival into investigation; the example contains more than one kind of work.",
    },
    explanation:
      "Chapter IV, pp. 81–82, explicitly allows overlap across and within problems and discusses thinking that fits a problem-and-solution scheme poorly. Asking what this label needs next is our reflective application, without a universal sequence claim.",
    sourceLabel:
      "Graham Wallas, The Art of Thought (Jonathan Cape, 1926), Chapter IV, pp. 81–82; next-action suggestion is editorial",
    sourceUrl,
  },
];

export const releaseCWallasProvenance: readonly ProvenanceRecord[] = [
  { id: releaseCWallasStory.id, kind: "story" as const },
  ...releaseCWallasIdeas.map((idea) => ({
    id: idea.id,
    kind: "card" as const,
  })),
  ...releaseCWallasChecks.map((check) => ({
    id: check.id,
    kind: "check" as const,
  })),
].map(({ id, kind }) => ({
  id,
  kind,
  author:
    "Graham Wallas (source model); Noodlepip Editorial (original adaptation)",
  editorialAuthor:
    "Noodlepip Editorial, AI-assisted with Codex; no independent human or subject-expert review recorded for this draft",
  sourceUrl,
  retrievedAt: "2026-11-30",
  license:
    "MIT for original Noodlepip expression only. A later US term-expiration assessment supports the identified 1926 published prose; see docs/release-c-us-term-review.md. Internet Archive metadata marking is not treated as clearance. No source images or OCR are bundled.",
  attribution:
    "Graham Wallas, The Art of Thought, Chapter IV, pp. 79–107; Jonathan Cape, Thirty Bedford Square, London; first published 1926, printed in Great Britain. Internet Archive scan theartofthought; title and imprint images inspected.",
  changes:
    "Original paraphrase and condensation of the historical model; invented museum-label throughline, reflection prompts, comprehension checks, feedback and limits. No quoted source passages or source assets included.",
  jurisdictionNote:
    "United States only first-release review scope. The verified London 1926 publication supports the separate US term-expiration rationale in docs/release-c-us-term-review.md; a US imprint is not required for that rationale. Unpublished staged draft; App integration, named expert review and publication remain separate. No worldwide rights or human-review claim.",
}));
