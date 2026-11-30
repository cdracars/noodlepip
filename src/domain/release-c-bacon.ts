// Unpublished editorial draft. Source evidence and unresolved rights: docs/release-c-bacon-evidence.md.
import type { Idea } from "./catalog.ts";
import type { ComprehensionCheck } from "./checks.ts";
import type { ProvenanceRecord } from "./content-provenance.ts";
import type { Story } from "./stories.ts";

const sourceUrl = "https://archive.org/details/worksfrancisbac05heatgoog";

export const releaseCBaconIdeas: readonly Idea[] = [
  {
    id: "discovery-c-bacon-tribe",
    topic: "Learning",
    title: "Look beyond the cases that fit",
    body: "A community garden tests two ways of starting seeds. After noticing several thriving trays near a window, the volunteers favor that position and remember its successes. This invented scene introduces Bacon's Idols of the Tribe: errors he associates with human understanding generally. He warns that an accepted opinion can draw supporting cases toward itself while contrary cases are dismissed. Our editorial exercise is to ask which trays were overlooked, including failures in the favored position. Counting those cases would begin an inquiry; it would not establish what caused any difference.",
    prompt:
      "Which missing case could challenge an explanation you currently favor?",
  },
  {
    id: "discovery-c-bacon-cave",
    topic: "Learning",
    title: "Notice the explanation you brought along",
    body: "The volunteers compare their notes. A member who has spent years adjusting watering schedules explains every weak tray through watering; another notices only the seed varieties. Bacon's Idols of the Cave concern individual habits, education and attachments, including attachment to a favorite field. In our invented continuation, each volunteer names what their experience makes easy to notice and what it might leave out. This invites questions about the trays without treating expertise as a fault. A familiar explanation may be correct; its familiarity alone cannot settle this particular case.",
    prompt:
      "What does your experience help you notice, and what might it leave outside the frame?",
  },
  {
    id: "discovery-c-bacon-marketplace",
    topic: "Learning",
    title: "Bring a shared word back to examples",
    body: "Now the volunteers discover that healthy meant different things in their notes: tall seedlings for one person, sturdy stems for another. Bacon's Idols of the Market-place concern words that obstruct inquiry; he says definitions themselves do not remove the need to return to particular instances. Our editorial application is to compare actual descriptions of the trays and agree what each recorded observation means. A tidier vocabulary can help them state their question, but it supplies no finding about the plants. They still have to examine the cases behind their labels.",
    prompt:
      "Which shared word in a discussion needs a concrete example before you continue?",
  },
  {
    id: "discovery-c-bacon-theatre",
    topic: "Learning",
    title: "Ask what supports the whole account",
    body: "With clearer notes, the group turns to a gardening handbook whose system seems to explain every tray. Bacon's Idols of the Theatre concern received philosophical systems and faulty demonstrations. He criticizes accounts built on too narrow an experimental foundation. Our invented handbook extends that concern into an everyday setting: the volunteers ask what observations support its account and which cases would strain it. This is an editorial analogy, not Bacon's judgment of gardening manuals. A polished system deserves examination; its elegance does not establish its truth, and borrowing it does not establish its falsity.",
    prompt:
      "What observation would put pressure on a complete explanation you have borrowed?",
  },
  {
    id: "discovery-c-bacon-supported-inquiry",
    topic: "Learning",
    title: "Keep the inquiry open and supported",
    body: "The volunteers have named overlooked cases, personal habits, slippery words and an inherited system. They still do not know why the trays differed. Bacon warns against both dogmatic decisions and the claim that nothing can be known; he calls for assistance to the senses and understanding. Our editorial ending asks the group to record what remains uncertain and specify what further comparison could address it. Recognizing four possible sources of error is not a certificate of sound reasoning. This historical framework offers questions for reflection, with no measured benefit claimed for the group's exercise.",
    prompt:
      "What remains uncertain, and what further observation could bear on it?",
  },
];

export const releaseCBaconStory: Story = {
  id: "story-release-c-bacon-four-idols",
  title: "What could be shaping this explanation?",
  subtitle: "Five reflections on Bacon's four idols",
  author: "Francis Bacon; adaptation by Noodlepip Editorial (AI-assisted)",
  kind: "book",
  sourceUrl,
  topic: "Learning",
  accent: "#B8C6A4",
  ideaIds: releaseCBaconIdeas.map((idea) => idea.id),
  summary:
    "An invented garden inquiry explores Bacon's four idols and the limits of merely naming reasoning errors. A selective philosophical reflection, with no measured learning benefit claimed.",
};

export const releaseCBaconChecks: readonly ComprehensionCheck[] = [
  {
    id: "check-c-bacon-tribe",
    ideaId: "discovery-c-bacon-tribe",
    takeaway: "A favored explanation needs attention to cases that resist it.",
    prompt:
      "The group has listed window-side successes. Which next step addresses the concern in the first card?",
    options: [
      { id: "a", label: "Compare failures and successes in both positions." },
      {
        id: "b",
        label: "Describe the strongest window-side seedlings in detail.",
      },
      {
        id: "c",
        label: "Ask supporters which window-side success convinced them.",
      },
    ],
    correctOptionId: "a",
    explanation:
      "Aphorism 46 warns about discounting contrary instances. Comparing both kinds of case is our editorial application; it does not by itself identify a cause.",
    distractorRationales: {
      b: "Editorial rationale from aphorism 46: richer descriptions of selected successes still leave contrary cases unexamined.",
      c: "Editorial rationale from aphorism 46: asking what persuaded supporters can reveal their reasons, but this selection still excludes failures.",
    },
    sourceLabel:
      "Bacon, Novum Organum, Book I, aphorisms 41 and 46; Works IV, London, 1858, pp. 54, 56",
    sourceUrl,
  },
  {
    id: "check-c-bacon-cave",
    ideaId: "discovery-c-bacon-cave",
    takeaway:
      "Experience can guide attention while leaving some questions unasked.",
    prompt:
      "How could the watering specialist examine the possibility raised by the Cave card?",
    options: [
      {
        id: "a",
        label: "Give the least experienced volunteer the deciding vote.",
      },
      {
        id: "b",
        label: "List factors outside the specialist's usual explanation.",
      },
      {
        id: "c",
        label: "Choose the familiar account drawn from the longest experience.",
      },
    ],
    correctOptionId: "b",
    explanation:
      "Aphorisms 42 and 53–54 connect individual attachments with inquiry. Asking what the familiar account leaves out is our editorial exercise, without deciding whether watering is the cause.",
    distractorRationales: {
      a: "Editorial rationale: replacing expertise with inexperience does not examine an explanation's evidential support. The card proposes questions, not a voting rule.",
      c: "Editorial rationale from aphorism 54: time invested can be part of an attachment; its length alone does not settle the disputed case.",
    },
    sourceLabel:
      "Bacon, Novum Organum, Book I, aphorisms 42, 53–54; Works IV, London, 1858, pp. 54, 59",
    sourceUrl,
  },
  {
    id: "check-c-bacon-marketplace",
    ideaId: "discovery-c-bacon-marketplace",
    takeaway:
      "A shared label needs examination of the instances it groups together.",
    prompt:
      "The group defines healthy in one sentence. What further step fits the Market-place card?",
    options: [
      {
        id: "a",
        label: "Keep each observer's existing ratings under the new heading.",
      },
      {
        id: "b",
        label: "Replace the heading with a more technical gardening term.",
      },
      {
        id: "c",
        label: "Compare the tray observations covered by that definition.",
      },
    ],
    correctOptionId: "c",
    explanation:
      "Aphorism 59 says definitions still require recourse to particular instances. Comparing tray observations is our editorial application, not evidence of a plant-growth result.",
    distractorRationales: {
      a: "Editorial rationale from aphorisms 59–60: leaving the underlying ratings unexamined can preserve their differing meanings despite a shared heading.",
      b: "Editorial rationale from aphorism 59: changing the word does not resolve how it relates to the observed cases.",
    },
    sourceLabel:
      "Bacon, Novum Organum, Book I, aphorisms 43, 59–60; Works IV, London, 1858, pp. 54–55, 60–62",
    sourceUrl,
  },
  {
    id: "check-c-bacon-theatre",
    ideaId: "discovery-c-bacon-theatre",
    takeaway:
      "An account's completeness does not establish the evidence supporting it.",
    prompt:
      "The handbook offers a neat explanation of every tray. Which question fits the Theatre card?",
    options: [
      {
        id: "a",
        label: "What range of observations supports its underlying account?",
      },
      {
        id: "b",
        label: "How many volunteers already find its account convincing?",
      },
      {
        id: "c",
        label: "How neatly can the tray notes be arranged within its account?",
      },
    ],
    correctOptionId: "a",
    explanation:
      "Aphorisms 44 and 61–64 criticize received systems and narrow experimental foundations. Our handbook analogy asks about support without declaring the account false.",
    distractorRationales: {
      b: "Editorial rationale: acceptance by this invented group does not answer the question about the account's observational foundation.",
      c: "Editorial rationale from aphorism 62: an elegant arrangement can coexist with a narrow evidential foundation; fitting notes is not the whole inquiry.",
    },
    sourceLabel:
      "Bacon, Novum Organum, Book I, aphorisms 44, 61–64; Works IV, London, 1858, pp. 55, 62–65",
    sourceUrl,
  },
  {
    id: "check-c-bacon-supported-inquiry",
    ideaId: "discovery-c-bacon-supported-inquiry",
    takeaway:
      "Acknowledging limits can lead to a specific question for further inquiry.",
    prompt:
      "The volunteers have discussed all four idols. Which ending follows the final card?",
    options: [
      {
        id: "a",
        label: "Adopt the explanation least affected by their discussion.",
      },
      {
        id: "b",
        label: "Name a remaining uncertainty and a relevant comparison.",
      },
      {
        id: "c",
        label: "Leave the cause aside because observation is fallible.",
      },
    ],
    correctOptionId: "b",
    explanation:
      "Aphorism 67 opposes both dogmatism and despair about knowledge. Specifying a further comparison is our editorial ending; the four labels do not certify a conclusion.",
    distractorRationales: {
      a: "Editorial rationale: surviving this discussion does not supply the missing evidence or establish a cause; the card leaves that question open.",
      c: "Aphorism 67 calls for help to understanding and the senses rather than abandoning their authority; fallibility does not end the inquiry.",
    },
    sourceLabel:
      "Bacon, Novum Organum, Book I, aphorisms 38–40 and 67–68; Works IV, London, 1858, pp. 53–54, 68–69",
    sourceUrl,
  },
];

interface BaconClaim {
  readonly kind: "source-argument" | "editorial-application" | "limit";
  readonly claim: string;
  readonly sourceLocation: string;
}

export const releaseCBaconClaimMap: readonly {
  readonly ideaId: string;
  readonly sourceUrl: string;
  readonly claims: readonly BaconClaim[];
}[] = [
  {
    ideaId: "discovery-c-bacon-tribe",
    sourceUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "Bacon associates Tribe errors with human understanding generally and warns about neglecting contrary instances.",
        sourceLocation:
          "Book I, aphorisms 41, 46, 52; printed pp. 54, 56, 58–59.",
      },
      {
        kind: "editorial-application",
        claim:
          "The invented garden group asks which tray failures were omitted.",
        sourceLocation:
          "Editorial analogy to aphorism 46; no garden trial is reported by Bacon.",
      },
      {
        kind: "limit",
        claim: "Including omitted cases does not itself establish a cause.",
        sourceLocation:
          "Editorial limit of the invented inquiry; no causal finding is claimed.",
      },
    ],
  },
  {
    ideaId: "discovery-c-bacon-cave",
    sourceUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "Bacon links Cave errors with individual constitution, education, habits and favored subjects.",
        sourceLocation: "Book I, aphorisms 42, 53–58; printed pp. 54, 59–60.",
      },
      {
        kind: "editorial-application",
        claim:
          "Invented volunteers ask which factors their gardening experience highlights or omits.",
        sourceLocation:
          "Editorial analogy to aphorisms 53–54, 58; no historical volunteers or results.",
      },
      {
        kind: "limit",
        claim: "Expertise is not discredited merely because it is familiar.",
        sourceLocation:
          "Editorial boundary: the example examines support, not the truth of the watering explanation.",
      },
    ],
  },
  {
    ideaId: "discovery-c-bacon-marketplace",
    sourceUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "Bacon connects Market-place errors with words and says definitions still require particular instances.",
        sourceLocation:
          "Book I, aphorisms 43, 59–60; printed pp. 54–55, 60–62.",
      },
      {
        kind: "editorial-application",
        claim:
          "The invented group compares descriptions behind the label healthy.",
        sourceLocation:
          "Editorial analogy to aphorisms 59–60; seedling measurements and labels are ours.",
      },
      {
        kind: "limit",
        claim: "A common vocabulary supplies no plant-growth finding.",
        sourceLocation:
          "Editorial boundary of the invented inquiry, not a source claim about horticulture.",
      },
    ],
  },
  {
    ideaId: "discovery-c-bacon-theatre",
    sourceUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "Bacon criticizes received systems, faulty demonstrations and narrow experimental foundations.",
        sourceLocation: "Book I, aphorisms 44, 61–64; printed pp. 55, 62–65.",
      },
      {
        kind: "editorial-application",
        claim:
          "The invented handbook prompts a question about observational support and difficult cases.",
        sourceLocation:
          "Editorial analogy to aphorisms 62–64; Bacon does not evaluate this handbook.",
      },
      {
        kind: "limit",
        claim:
          "Elegance or adoption alone establishes neither truth nor falsity.",
        sourceLocation:
          "Editorial boundary: no blanket rejection of borrowed accounts or manuals is inferred.",
      },
    ],
  },
  {
    ideaId: "discovery-c-bacon-supported-inquiry",
    sourceUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "Bacon opposes dogmatic assent and despair about knowledge, calling for assistance to understanding and senses.",
        sourceLocation:
          "Book I, aphorism 67; printed pp. 68–69; framing at 38–40 and conclusion at 68.",
      },
      {
        kind: "editorial-application",
        claim:
          "The invented group records uncertainty and proposes a further comparison.",
        sourceLocation:
          "Editorial application of aphorism 67; this is not Bacon's experimental protocol.",
      },
      {
        kind: "limit",
        claim:
          "Recognizing four labels does not certify reasoning or establish measured benefits.",
        sourceLocation:
          "Editorial scope limit; the source is a historical philosophical argument, not an efficacy study.",
      },
    ],
  },
];

export const releaseCBaconProvenance: readonly ProvenanceRecord[] = [
  { id: releaseCBaconStory.id, kind: "story" as const },
  ...releaseCBaconIdeas.map((idea) => ({ id: idea.id, kind: "card" as const })),
  ...releaseCBaconChecks.map((check) => ({
    id: check.id,
    kind: "check" as const,
  })),
].map(({ id, kind }) => ({
  id,
  kind,
  author:
    "Francis Bacon (source argument); Noodlepip Editorial (original adaptation)",
  editorialAuthor:
    "Noodlepip Editorial, AI-assisted with Codex; no independent human, subject-expert or real-reader review recorded",
  sourceUrl,
  retrievedAt: "2026-11-30",
  license:
    "MIT for original editorial expression only. A later bounded US term review supports expiration of the identified 1858 published translation; see docs/release-c-us-term-review.md. No blanket source-text or publication clearance asserted. No scan, OCR, notes or site assets bundled.",
  attribution:
    "Francis Bacon, Novum Organum, Book I, aphorisms 38–68; The Works of Francis Bacon, vol. IV, edited by James Spedding, Robert Leslie Ellis and Douglas Denon Heath, London: Longman and Co. and others, 1858. Translation finalized by Spedding; exact initial translator identity not established here. Oxford University / Google scan worksfrancisbac05heatgoog, with Wikisource Spedding transcription cross-reading.",
  changes:
    "Original condensation and paraphrase, invented continuing garden example, five reflection prompts and five comprehension checks with original takeaways and choice-specific feedback. Source argument, editorial application and limits mapped separately. No source quotations.",
  jurisdictionNote:
    "United States only first-release review scope. Inspected title image establishes London 1858, not US publication; conflicting catalogue New York metadata is not a rights basis. A later US term-expiration assessment addresses foreign publication without requiring a US imprint; its assumptions and scope are in docs/release-c-us-term-review.md. Drafting authorization follows owner approval of James sample quality on 2026-11-30; publication and expert review remain separate and uncompleted. No worldwide clearance or S094 completion claimed. See docs/release-c-bacon-evidence.md.",
}));
