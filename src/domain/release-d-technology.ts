// Unpublished drafts. Source selection does not establish rights clearance.
import type { Idea } from "./catalog.ts";
import type { Story } from "./stories.ts";
import type { ComprehensionCheck } from "./checks.ts";
import type { ProvenanceRecord } from "./content-provenance.ts";

const bushUrl = "https://www.w3.org/History/1945/vbush/vbush-all.shtml";
const bernersLeeUrl = "https://www.w3.org/History/1989/proposal.html";

export const releaseDTechnologyIdeas: readonly Idea[] = [
  {
    id: "discovery-d-bush-find-again",
    topic: "Technology",
    title: "Saving a page is only a start",
    body: "Imagine saving twenty pages for a school project about rivers. A week later, you remember a useful map but cannot find it among your saved pages. Bush argued that collecting records was not enough; people needed ways to consult them. Our example asks you to try finding one saved item before gathering more. You could add a short note saying why you kept the map and where it belongs in your project. That note offers a way back, but it does not promise you will find everything.",
    prompt:
      "Which saved item would you want to find again, and how would you look?",
  },
  {
    id: "discovery-d-bush-connect-notes",
    topic: "Technology",
    title: "Give related notes a way to meet",
    body: "Imagine keeping one notebook about lunch waste and another about the school garden. A note about vegetable peelings belongs in your thinking about both. Bush imagined a machine called a memex that would let people connect stored items through associations. In our example, you could write a page reference in each notebook so you can move between the notes. You would still need to ask whether the peelings belong in the garden. Connecting two ideas gives you something to investigate; the connection alone does not make a good answer.",
    prompt: "Which two notes might be useful to consider together?",
  },
  {
    id: "discovery-d-bush-save-route",
    topic: "Technology",
    title: "Keep the steps that led you there",
    body: "Imagine trying to explain why a puddle disappeared from the playground. You read a weather note, look at a drawing of the water cycle, then write a question about sunshine. Bush's proposed memex would let a reader save a trail through several items and revisit it later. Our example suggests recording the order of your notes, with a few words about each step. Tomorrow, you would have a route to follow instead of just a final answer. Keeping that route does not prove your explanation of the puddle is right.",
    prompt: "What steps would you keep so someone could follow your thinking?",
  },
  {
    id: "discovery-d-bush-add-comment",
    topic: "Technology",
    title: "Leave room for your own question",
    body: "Imagine reading a library book about birds and wondering why the birds near your window gather at dusk. On your own paper, you note the book's page and add your question beside it. Bush imagined readers adding comments to stored material and joining their own notes to a reading trail. Our example gives the question a place without treating it as part of the book. You could mark which words describe your thought and which identify the source. Your question adds to your notes; it does not change the author's claim.",
    prompt: "What question would you add beside something you have read?",
  },
  {
    id: "discovery-d-bush-share-route",
    topic: "Technology",
    title: "Show a friend how you got there",
    body: "Imagine a classmate asking how you chose materials for a model bridge. You show them your list of library pages, your test notes and the order in which you used them. Bush imagined someone passing a saved trail to a friend, who could connect it with other material. Our bridge example suggests sharing a route through your own project notes, with references to the reading. Your classmate could follow the route or take a different turn. A useful route for you does not have to settle their design choice.",
    prompt: "What would someone need to follow the route through your project?",
  },
  {
    id: "discovery-d-berners-lee-leave-directions",
    topic: "Technology",
    title: "Help the next person find the plan",
    body: "Imagine taking over a school gardening club. Last year's organizer kept the planting plan, but nobody knows which folder holds it. Berners-Lee described information being lost at CERN when people moved on, even when records still existed. Our club example suggests leaving a short handover note that points to the plan and names someone who knows about it. You could ask the next organizer to try those directions. A note still needs care when folders or people change; writing it once does not keep it useful forever.",
    prompt:
      "What directions would help a new person find something your group needs?",
  },
  {
    id: "discovery-d-berners-lee-name-connection",
    topic: "Technology",
    title: "Say what the connection means",
    body: "Imagine drawing a line between a costume and a pupil's name on a school play plan. Does the pupil wear it, make it or return it? Berners-Lee proposed links with different meanings between records about people, projects and other things. Our example asks you to give the line a label, such as borrowed by, so another pupil knows what you meant. You could read each connection aloud as a sentence. A clear label explains the recorded relationship, but you still need to check whether the costume has already been returned.",
    prompt: "What does a connection in one of your plans actually mean?",
  },
  {
    id: "discovery-d-berners-lee-cross-folders",
    topic: "Technology",
    title: "Let a note point across subjects",
    body: "Imagine making a weather project with notes in science and geography folders. Your rainfall chart helps with both, but you keep forgetting where you put it. Berners-Lee argued that a fixed tree of categories could miss relationships between items. In our example, a note in the geography folder could point to the chart in science. You would have a way across without moving all your work into one pile. Folders still help you organize things; the extra reference helps with a connection that crosses their boundaries.",
    prompt:
      "Where would a reference between two folders help you find something?",
  },
  {
    id: "discovery-d-berners-lee-keep-old-material",
    topic: "Technology",
    title: "Point to useful work that already exists",
    body: "Imagine your chess club making a page for new members. The club already has instructions for setting up the boards and a separate meeting calendar. Berners-Lee wanted the proposed system to provide access to information in existing databases. Our club example suggests making an index that points to the instructions and calendar instead of typing both again. Try following each reference as a new member would. The index gives a starting place, but a reference does not give someone permission to open a restricted calendar or make its dates correct.",
    prompt: "What useful existing material could a new group index point to?",
  },
  {
    id: "discovery-d-berners-lee-private-notes",
    topic: "Technology",
    title: "A shared plan can have a personal question",
    body: "Imagine reading your class's shared rehearsal plan and wondering whether you need more practice before volunteering for a solo. You want to keep that question in your own notebook. Berners-Lee included a requirement for private links and notes alongside public information in his proposal. Our example separates the shared plan from a pupil's personal question about it. Before using an app for that question, check who can actually read the note. A privacy requirement in a historical proposal does not tell you whether a particular app keeps your writing private.",
    prompt:
      "Which thoughts about a shared plan would you prefer to keep to yourself?",
  },
];

export const releaseDTechnologyStories: readonly Story[] = [
  {
    id: "story-release-d-bush-as-we-may-think",
    title: "Find your way back to an idea",
    subtitle: "Five everyday examples inspired by Vannevar Bush's 1945 article",
    author:
      "Vannevar Bush; original adaptation by Noodlepip Editorial (AI-assisted)",
    kind: "article",
    sourceUrl: bushUrl,
    topic: "Technology",
    accent: "#ABCFE7",
    ideaIds: releaseDTechnologyIdeas.slice(0, 5).map((idea) => idea.id),
    summary:
      "School projects, notebooks and a model bridge offer ways to think about finding records and keeping connections. These invented examples draw on Bush's proposed memex. They are suggestions to consider, not proof that his machine existed or a history of how the internet developed.",
  },
  {
    id: "story-release-d-berners-lee-information-management",
    title: "Help someone find the right note",
    subtitle:
      "Five everyday examples inspired by Tim Berners-Lee's 1989/1990 proposal",
    author:
      "Tim Berners-Lee; original adaptation by Noodlepip Editorial (AI-assisted)",
    kind: "article",
    sourceUrl: bernersLeeUrl,
    topic: "Technology",
    accent: "#B5C9DF",
    ideaIds: releaseDTechnologyIdeas.slice(5).map((idea) => idea.id),
    summary:
      "Clubs, costumes and class folders make it easier to picture the information problems in Berners-Lee's proposal for CERN. These invented examples explore directions, relationships and personal notes. The proposal describes design aims, not evidence that modern systems meet them.",
  },
];

export const releaseDTechnologyChecks: readonly ComprehensionCheck[] = [
  {
    id: "check-d-bush-find-again",
    ideaId: "discovery-d-bush-find-again",
    takeaway:
      "Keeping records and finding a useful record are different tasks.",
    prompt:
      "You saved twenty river pages but cannot find the map. What would address the problem in the card?",
    options: [
      { id: "a", label: "Save twenty more pages before looking again" },
      { id: "b", label: "Try a route back to the saved map" },
      { id: "c", label: "Count the pages to decide whether the map is useful" },
    ],
    correctOptionId: "b",
    distractorRationales: {
      a: "More saved pages do not give you a route back to the one you need.",
      c: "The number of saved pages does not tell you what the map contains or how to find it.",
    },
    explanation:
      "The problem is finding a particular saved item. Trying a route back addresses that problem. The note suggested in the example is an editorial idea, not a tested finding method.",
    sourceLabel:
      "Vannevar Bush, As We May Think (July 1945), sections 1 and 2; W3C transcription",
    sourceUrl: bushUrl,
  },
  {
    id: "check-d-bush-connect-notes",
    ideaId: "discovery-d-bush-connect-notes",
    takeaway: "Connecting notes creates a route between ideas to investigate.",
    prompt:
      "What does linking the lunch-waste and garden notes give the pupil?",
    options: [
      { id: "a", label: "A route between two notes to consider together" },
      {
        id: "b",
        label: "A reason to put every kind of lunch waste in the garden",
      },
      { id: "c", label: "A completed answer about which plants grow fastest" },
    ],
    correctOptionId: "a",
    distractorRationales: {
      b: "The link does not establish what belongs in the garden. That still needs investigation.",
      c: "The example gives no answer about plant growth. Connecting notes is a step in thinking, not a completed result.",
    },
    explanation:
      "The page references connect related notes. The pupil still needs evidence to answer the garden question; a connection is not itself an answer.",
    sourceLabel:
      "Vannevar Bush, As We May Think (July 1945), sections 6-7, association, proposed memex and item linking; W3C transcription",
    sourceUrl: bushUrl,
  },
  {
    id: "check-d-bush-save-route",
    ideaId: "discovery-d-bush-save-route",
    takeaway:
      "Saving a reading route preserves steps as well as a final answer.",
    prompt:
      "What would help you revisit the route through your puddle investigation?",
    options: [
      {
        id: "a",
        label: "Keep the final answer and discard the notes that led to it",
      },
      {
        id: "b",
        label: "Collect more weather pages without recording their connection",
      },
      { id: "c", label: "Keep the notes in order with a reason for each step" },
    ],
    correctOptionId: "c",
    distractorRationales: {
      a: "The final answer leaves out the route. You would lose the steps the card asks you to preserve.",
      b: "Adding pages without their connection does not record the route you took through them.",
    },
    explanation:
      "The ordered notes and reasons make the route available to revisit. They do not prove that the explanation of the puddle is correct.",
    sourceLabel:
      "Vannevar Bush, As We May Think (July 1945), section 7, naming and revisiting trails; W3C transcription",
    sourceUrl: bushUrl,
  },
  {
    id: "check-d-bush-add-comment",
    ideaId: "discovery-d-bush-add-comment",
    takeaway:
      "Your question can sit beside a source reference without becoming the source's claim.",
    prompt:
      "You add a question about birds beside a book's page reference. How should you treat that question?",
    options: [
      { id: "a", label: "As your own thought beside the reference" },
      { id: "b", label: "As a claim the book's author made about your window" },
      {
        id: "c",
        label: "As a correction that changes the words printed in the book",
      },
    ],
    correctOptionId: "a",
    distractorRationales: {
      b: "The question comes from the imagined pupil. The card does not attribute it to the book's author.",
      c: "Writing on your own paper does not change the book. Your question remains a separate contribution.",
    },
    explanation:
      "The example keeps a source reference and a personal question distinct. Adding the question gives your thinking a place without attributing it to someone else.",
    sourceLabel:
      "Vannevar Bush, As We May Think (July 1945), sections 6 and 7, comments and side trails; W3C transcription",
    sourceUrl: bushUrl,
  },
  {
    id: "check-d-bush-share-route",
    ideaId: "discovery-d-bush-share-route",
    takeaway:
      "Sharing a route lets someone examine the steps behind your choice.",
    prompt:
      "What does sharing the bridge project's reading route offer your classmate?",
    options: [
      {
        id: "a",
        label: "An instruction to choose the same materials without testing",
      },
      { id: "b", label: "A way to follow the steps behind your choice" },
      {
        id: "c",
        label: "A guarantee that both bridges will carry the same weight",
      },
    ],
    correctOptionId: "b",
    distractorRationales: {
      a: "The classmate is free to take a different turn. Sharing the route does not require the same choice.",
      c: "No shared reading route guarantees a bridge's performance. The example supplies no such test result.",
    },
    explanation:
      "The notes and references make your process available to another reader. Your classmate still has their own design decision to make.",
    sourceLabel:
      "Vannevar Bush, As We May Think (July 1945), section 7, final paragraphs on sharing a trail; W3C transcription",
    sourceUrl: bushUrl,
  },
  {
    id: "check-d-berners-lee-leave-directions",
    ideaId: "discovery-d-berners-lee-leave-directions",
    takeaway:
      "A record needs a findable route when the person who knows it leaves.",
    prompt:
      "The planting plan exists, but the new organizer cannot find it. What would the card have the club try?",
    options: [
      {
        id: "a",
        label: "Assume the plan disappeared when the old organizer left",
      },
      {
        id: "b",
        label: "Count all the folders without checking their contents",
      },
      { id: "c", label: "Test the directions in a short handover note" },
    ],
    correctOptionId: "c",
    distractorRationales: {
      a: "The example says the plan was kept. The difficulty is finding it, not proof that it was destroyed.",
      b: "A folder count does not give the new organizer directions to the planting plan.",
    },
    explanation:
      "The handover example addresses the gap between a record existing and a newcomer finding it. Testing the directions is an editorial suggestion; the note still needs upkeep.",
    sourceLabel:
      "Tim Berners-Lee, Information Management: A Proposal (March 1989/May 1990), Losing Information at CERN; W3C historical HTML",
    sourceUrl: bernersLeeUrl,
  },
  {
    id: "check-d-berners-lee-name-connection",
    ideaId: "discovery-d-berners-lee-name-connection",
    takeaway: "A connection is clearer when its meaning is stated.",
    prompt: "Why label the line between a costume and a pupil's name?",
    options: [
      {
        id: "a",
        label: "To prove that the pupil has already returned the costume",
      },
      {
        id: "b",
        label: "To explain the relationship the line records",
      },
      {
        id: "c",
        label: "To show that every line on the plan means the same thing",
      },
    ],
    correctOptionId: "b",
    distractorRationales: {
      a: "A label explains the recorded relationship, but the costume's current situation still needs checking.",
      c: "The point is that lines might mean different things, such as making, wearing or borrowing a costume.",
    },
    explanation:
      "The label tells another reader how to read this connection. It does not establish that the recorded relationship is still current.",
    sourceLabel:
      "Tim Berners-Lee, Information Management: A Proposal (March 1989/May 1990), Linked information systems; W3C historical HTML",
    sourceUrl: bernersLeeUrl,
  },
  {
    id: "check-d-berners-lee-cross-folders",
    ideaId: "discovery-d-berners-lee-cross-folders",
    takeaway:
      "A reference can connect work that belongs to different categories.",
    prompt: "What does a geography note pointing to the science chart add?",
    options: [
      {
        id: "a",
        label: "A route across the two subject folders",
      },
      {
        id: "b",
        label: "A rule that every project must fit into one subject folder",
      },
      {
        id: "c",
        label: "A reason to replace all folders with an unsorted pile",
      },
    ],
    correctOptionId: "a",
    distractorRationales: {
      b: "The reference helps because the project crosses subjects. It does not force the work into one category.",
      c: "The card keeps the folders. It adds a connection between them rather than discarding their organization.",
    },
    explanation:
      "The extra reference connects related work across categories. The invented example illustrates a limitation of a fixed tree while preserving the useful folders.",
    sourceLabel:
      "Tim Berners-Lee, Information Management: A Proposal (March 1989/May 1990), The problem with trees; W3C historical HTML",
    sourceUrl: bernersLeeUrl,
  },
  {
    id: "check-d-berners-lee-keep-old-material",
    ideaId: "discovery-d-berners-lee-keep-old-material",
    takeaway: "An index can point to existing material without copying it.",
    prompt: "Why does the chess-club example suggest an index?",
    options: [
      {
        id: "a",
        label: "To give every new member permission to open restricted files",
      },
      {
        id: "b",
        label: "To make every calendar date correct by linking to the page",
      },
      {
        id: "c",
        label: "To point new members to material the club already keeps",
      },
    ],
    correctOptionId: "c",
    distractorRationales: {
      a: "A reference does not change access permissions. A restricted calendar remains subject to its access rules.",
      b: "Adding a reference does not verify dates. The calendar still needs someone to keep it accurate.",
    },
    explanation:
      "The index offers starting points to existing instructions and a calendar. Its links do not settle either access or accuracy.",
    sourceLabel:
      "Tim Berners-Lee, Information Management: A Proposal (March 1989/May 1990), CERN Requirements: Access to existing data; W3C historical HTML",
    sourceUrl: bernersLeeUrl,
  },
  {
    id: "check-d-berners-lee-private-notes",
    ideaId: "discovery-d-berners-lee-private-notes",
    takeaway:
      "A personal note about shared information needs its own privacy check.",
    prompt:
      "What should the pupil check before keeping the rehearsal question in an app?",
    options: [
      { id: "a", label: "Who has access to read the personal note" },
      {
        id: "b",
        label: "Whether the shared plan mentions the historical proposal",
      },
      {
        id: "c",
        label: "Whether the question uses the same title as the shared plan",
      },
    ],
    correctOptionId: "a",
    distractorRationales: {
      b: "Mentioning the proposal would not establish who reads the app's notes. Its privacy must be checked separately.",
      c: "Matching titles does not determine access. The important question is who is able to read the note.",
    },
    explanation:
      "The pupil wants the question to stay personal. The historical requirement inspires that distinction, but gives no evidence about the privacy of the chosen app.",
    sourceLabel:
      "Tim Berners-Lee, Information Management: A Proposal (March 1989/May 1990), CERN Requirements: Private links; W3C historical HTML",
    sourceUrl: bernersLeeUrl,
  },
];

interface TechnologyClaim {
  readonly kind: "source-argument" | "editorial-application" | "limit";
  readonly claim: string;
  readonly sourceLocation: string;
}

export const releaseDTechnologyClaimMap: readonly {
  readonly ideaId: string;
  readonly sourceUrl: string;
  readonly claims: readonly TechnologyClaim[];
}[] = [
  {
    ideaId: "discovery-d-bush-find-again",
    sourceUrl: bushUrl,
    claims: [
      {
        kind: "source-argument",
        claim: "Bush distinguishes accumulating records from consulting them.",
        sourceLocation:
          "Sections 1 and 2, research overload and the paragraph following the library-compression estimates.",
      },
      {
        kind: "editorial-application",
        claim:
          "The river project, saved map and retrieval note are invented; trying a route before saving more is an optional editorial suggestion.",
        sourceLocation:
          "Editorial analogy to sections 1 and 2; the pupil and river-map exercise are original.",
      },
      {
        kind: "limit",
        claim: "A note does not guarantee finding every saved item.",
        sourceLocation:
          "Editorial boundary of sections 1 and 2; no efficacy result is claimed.",
      },
    ],
  },
  {
    ideaId: "discovery-d-bush-connect-notes",
    sourceUrl: bushUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "Bush proposes using association to connect stored material in the memex.",
        sourceLocation:
          "Sections 6-7: indexing critique, association and proposed memex in section 6; explicit item linking at the opening of section 7.",
      },
      {
        kind: "editorial-application",
        claim:
          "The school notebooks and page references are invented analogies, not a description of a built memex.",
        sourceLocation:
          "Editorial analogy to sections 6-7; lunch waste and garden notebooks are original examples.",
      },
      {
        kind: "limit",
        claim:
          "An association does not establish that peelings belong in a garden.",
        sourceLocation:
          "Editorial boundary of sections 6-7; a connection is not evidence for the garden decision.",
      },
    ],
  },
  {
    ideaId: "discovery-d-bush-save-route",
    sourceUrl: bushUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "The proposed memex allows a named trail of linked items to be revisited.",
        sourceLocation:
          "Section 7, trail naming and subsequent traversal of linked items.",
      },
      {
        kind: "editorial-application",
        claim:
          "The puddle investigation and recording reasons beside ordered notes are original editorial examples.",
        sourceLocation:
          "Editorial analogy to section 7; the classroom exercise is invented.",
      },
      {
        kind: "limit",
        claim: "Preserving the route does not verify the puddle explanation.",
        sourceLocation:
          "Editorial boundary of section 7; no scientific result or tested study method is established.",
      },
    ],
  },
  {
    ideaId: "discovery-d-bush-add-comment",
    sourceUrl: bushUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "Bush imagines annotations to stored items and comments connected to a trail.",
        sourceLocation:
          "Section 6, final paragraph on comments; section 7, comments within the main trail or side trails.",
      },
      {
        kind: "editorial-application",
        claim:
          "The pupil's bird question on separate paper is invented; marking its authorship is an editorial practice.",
        sourceLocation:
          "Editorial analogy to sections 6 and 7; book, window and pupil are original examples.",
      },
      {
        kind: "limit",
        claim:
          "A reader's annotation does not alter the source author's claim.",
        sourceLocation:
          "Editorial attribution boundary of sections 6 and 7; the source does not supply this classroom procedure.",
      },
    ],
  },
  {
    ideaId: "discovery-d-bush-share-route",
    sourceUrl: bushUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "Bush imagines passing a trail to a friend who can join it to other material.",
        sourceLocation:
          "Section 7, final paragraphs, revisiting a trail during conversation and passing it to a friend.",
      },
      {
        kind: "editorial-application",
        claim:
          "The bridge project's own notes, reading references and classmate are invented; no third-party reading is reproduced.",
        sourceLocation:
          "Editorial analogy to section 7; the bridge project is original.",
      },
      {
        kind: "limit",
        claim:
          "Sharing a route does not settle another reader's choice or establish bridge performance.",
        sourceLocation:
          "Editorial boundary of section 7; the thought experiment provides no classroom design result.",
      },
    ],
  },
  {
    ideaId: "discovery-d-berners-lee-leave-directions",
    sourceUrl: bernersLeeUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "Berners-Lee describes loss of findable information as people leave CERN.",
        sourceLocation:
          "Losing Information at CERN, paragraph on staff turnover and records that exist but cannot be found.",
      },
      {
        kind: "editorial-application",
        claim:
          "The gardening club and testing a handover note are original examples, not reported CERN practices.",
        sourceLocation:
          "Editorial analogy to Losing Information at CERN; the planting plan is invented.",
      },
      {
        kind: "limit",
        claim: "Directions need maintenance as people and folders change.",
        sourceLocation:
          "Editorial boundary of Losing Information at CERN; handover effectiveness has not been measured.",
      },
    ],
  },
  {
    ideaId: "discovery-d-berners-lee-name-connection",
    sourceUrl: bernersLeeUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "The proposal gives different relations to links among records about people, projects and objects.",
        sourceLocation:
          "Linked information systems, node examples, link meanings and discussion of generic link types.",
      },
      {
        kind: "editorial-application",
        claim:
          "The costume diagram, borrowing label and reading a line as a sentence are original applications.",
        sourceLocation:
          "Editorial analogy to Linked information systems; the school play is invented.",
      },
      {
        kind: "limit",
        claim:
          "Explaining a recorded relation does not establish that it remains current.",
        sourceLocation:
          "Editorial boundary of Linked information systems; a label does not verify return of the costume.",
      },
    ],
  },
  {
    ideaId: "discovery-d-berners-lee-cross-folders",
    sourceUrl: bernersLeeUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "Berners-Lee argues that a fixed hierarchy misses some relationships and motivates cross-links.",
        sourceLocation:
          "The problem with trees, help-system example and explanation of the missing link.",
      },
      {
        kind: "editorial-application",
        claim:
          "The weather project connects science and geography folders through a rainfall-chart reference.",
        sourceLocation:
          "Editorial analogy to The problem with trees; subject folders and chart are invented.",
      },
      {
        kind: "limit",
        claim:
          "A cross-reference does not require discarding folders or treating hierarchies as useless.",
        sourceLocation:
          "Editorial boundary of The problem with trees; its opening acknowledges an advantage of a tree while criticizing its limits.",
      },
    ],
  },
  {
    ideaId: "discovery-d-berners-lee-keep-old-material",
    sourceUrl: bernersLeeUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "The proposal calls for access to existing databases through the new system.",
        sourceLocation:
          "CERN Requirements, Access to existing data; Hot spots, final paragraph on accessing existing information.",
      },
      {
        kind: "editorial-application",
        claim:
          "The chess-club index references existing instructions and a calendar; trying its references is an editorial suggestion.",
        sourceLocation:
          "Editorial analogy to CERN Requirements, Access to existing data; the club is invented.",
      },
      {
        kind: "limit",
        claim:
          "A reference neither grants restricted access nor establishes accuracy.",
        sourceLocation:
          "Editorial boundary of CERN Requirements, Access to existing data; no authorization or verification guarantee is inferred.",
      },
    ],
  },
  {
    ideaId: "discovery-d-berners-lee-private-notes",
    sourceUrl: bernersLeeUrl,
    claims: [
      {
        kind: "source-argument",
        claim:
          "The proposal requires private links and annotations alongside public information.",
        sourceLocation:
          "CERN Requirements, Private links, requirement paragraph.",
      },
      {
        kind: "editorial-application",
        claim:
          "The rehearsal question and notebook are invented; checking an app's readers is an editorial suggestion.",
        sourceLocation:
          "Editorial analogy to CERN Requirements, Private links; no pupil or app privacy check occurs in the proposal.",
      },
      {
        kind: "limit",
        claim:
          "A historical requirement is not evidence of privacy in a modern app.",
        sourceLocation:
          "Editorial boundary of CERN Requirements, Private links; no current product or security behavior is established.",
      },
    ],
  },
];

export const releaseDTechnologyProvenance: readonly ProvenanceRecord[] =
  releaseDTechnologyStories.flatMap((story) => {
    const isBush = story.sourceUrl === bushUrl;
    const items = [
      { id: story.id, kind: "story" as const },
      ...releaseDTechnologyIdeas
        .filter((idea) => story.ideaIds.includes(idea.id))
        .map((idea) => ({ id: idea.id, kind: "card" as const })),
      ...releaseDTechnologyChecks
        .filter((check) => story.ideaIds.includes(check.ideaId))
        .map((check) => ({ id: check.id, kind: "check" as const })),
    ];
    return items.map(({ id, kind }): ProvenanceRecord => ({
      id,
      kind,
      author: `${isBush ? "Vannevar Bush" : "Tim Berners-Lee"} (historical source); Noodlepip Editorial (original adaptation)`,
      editorialAuthor:
        "Noodlepip Editorial, AI-assisted with Codex; no independent human or subject-expert review recorded",
      sourceUrl: story.sourceUrl,
      retrievedAt: "2026-11-30",
      license:
        "MIT for original Noodlepip prose, prompts and checks only. Source copyright retained. No source text, quotation, notice, image, diagram or other third-party asset is bundled. Source selection does not establish rights clearance.",
      attribution: isBush
        ? "Vannevar Bush, As We May Think, The Atlantic Monthly, July 1945, sections 1, 2, 6 and 7. W3C transcription credits Denys Duchier's April 1994 HTML and August 1995 update; wrapper records an October 1996 download."
        : "Tim Berners-Lee, Information Management: A Proposal, CERN, March 1989/May 1990. W3C historical manual HTML conversion; wrapper describes redistribution and unchanged text, including errors. This is not the November 1990 Berners-Lee/Cailliau proposal.",
      changes:
        "Original paraphrases of selected historical ideas and facts with invented school and club examples, optional applications, reflections and explained checks. Claim map separates source argument, editorial application and limit. No source expression or asset is reproduced.",
      jurisdictionNote: isBush
        ? "No territorial rights clearance established. W3C reports reproduction with the magazine's permission; this is not an observed downstream license to Noodlepip. Unpublished draft; public distribution remains gated by S200 and independent factual and rights review. Style approval does not approve publication."
        : "No territorial rights clearance established. The historical HTML wrapper names Berners-Lee copyright in 1989, 1990, 1996 and 1998 and reserves rights. Unpublished draft; public distribution remains gated by S200 and independent factual and rights review. Style approval does not approve publication.",
      reviewerRole: "ai-reviewer",
      reviewDate: "2026-11-30",
      reviewScope: `Codex author self-check only: compared this story's five cards and five checks against ${isBush ? "the exact W3C Bush transcription, its wrapper and sections 1, 2, 6 and 7" : "the exact W3C historical proposal HTML, its wrapper and located sections in the claim map"}. Checked historical/editorial boundaries and no quotation or asset inclusion. Not independent factual review, named expert sign-off, legal review, modern empirical validation or publication approval.`,
    }));
  });
