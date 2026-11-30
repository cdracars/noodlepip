// Original development drafts. Exact source evidence: docs/release-d-learning-evidence.md.
import type { Idea } from "./catalog.ts";
import type { Story } from "./stories.ts";
import type { ComprehensionCheck } from "./checks.ts";
import type { ProvenanceRecord } from "./content-provenance.ts";

const memoryUrl = "https://archive.org/details/memorycontributi00ebbiuoft";
const animalUrl = "https://archive.org/details/animalintelligen00thor";
const memoryLabel =
  "Hermann Ebbinghaus, Memory, Henry A. Ruger and Clara E. Bussenius translation (Teachers College, New York, 1913)";
const animalLabel =
  "Edward L. Thorndike, Animal Intelligence: Experimental Studies (Macmillan, New York, 1911)";

export const releaseDLearningIdeas: readonly Idea[] = [
  {
    id: "discovery-d-ebbinghaus-compare-material",
    topic: "Learning",
    title: "Check whether the tasks are alike",
    body: "Imagine comparing two memory games. One asks you to learn your friends' names; the other uses words you've never seen. A quicker finish might reflect the easier list. Ebbinghaus built lists of made-up syllables to reduce the help that familiar meanings could give him. He still found that some lists were harder than others. Ask what changed besides your effort. Before comparing two practice scores, check what each task asked you to learn. Similar-looking lists are not always equally difficult.",
    prompt:
      "What difference between two tasks could make their scores hard to compare?",
  },
  {
    id: "discovery-d-ebbinghaus-same-finish",
    topic: "Learning",
    title: "Say what counts as finished",
    body: "Imagine saying you've learned your spelling words. Do you mean they look familiar, or that you can write them correctly with the list covered? Those are different finish lines. In his tests of waiting and relearning, Ebbinghaus used the same goal both times: reciting each series correctly twice. Our spelling example suggests choosing a clear goal before you compare attempts. You could record whether you met that goal rather than just writing done. Meeting it today does not show how much you will remember next week.",
    prompt:
      "What would you need to do to show that a practice task is finished?",
  },
  {
    id: "discovery-d-ebbinghaus-relearning-work",
    topic: "Learning",
    title: "Look at the work needed to learn again",
    body: "Imagine returning to a poem you learned last term. You can't say it from memory, so it feels as if the work is gone. But what if learning it again takes less practice than the first time? Ebbinghaus compared the work needed to learn and relearn the same lists. The work saved was his measure of what earlier learning had left behind. Our poem example asks you to look beyond a single failed attempt. Less work on relearning is not the same as knowing every line without help.",
    prompt:
      "What could you compare if something you once learned feels forgotten?",
  },
  {
    id: "discovery-d-ebbinghaus-record-the-wait",
    topic: "Learning",
    title: "Write down when you tried again",
    body: "Imagine two friends checking their vocabulary. One tries again after lunch; the other waits until the following week. Their scores answer different questions because the waits differ. Ebbinghaus relearned his lists after set gaps and compared the work with the first learning. He also discussed problems caused by testing at different times of day. Our example suggests adding the date and wait to a practice note. That gives a score more context. It does not make two casual homework attempts a fair test of what caused the difference.",
    prompt:
      "What timing detail would help someone understand your practice result?",
  },
  {
    id: "discovery-d-ebbinghaus-keep-results-bounded",
    topic: "Learning",
    title: "One learner's result is not your forecast",
    body: "Imagine a friend saying they forgot half their history notes by Friday. That doesn't tell you how much of your own notes will be available then. Ebbinghaus tested himself with particular lists and warned that he could not yet say how widely his formula applied. His results came from that work, not from every kind of school learning. Our everyday question is to ask who was tested and with what material. Use those details when you read a memory claim. One person's pattern cannot supply your personal forgetting timetable.",
    prompt:
      "Whose memory was measured, and how does their task compare with yours?",
  },
  {
    id: "discovery-d-thorndike-look-beyond-highlights",
    topic: "Learning",
    title: "A highlight clip leaves things out",
    body: "Imagine watching a clip of someone making three amazing basketball shots. You haven't seen how many shots they missed before the camera stopped. Thorndike raised a similar problem with stories about clever animals: unusual successes get reported while ordinary failures disappear. He wanted repeated observations instead of a collection of impressive stories. Our sports example suggests asking what happened outside the clip. A record of all the attempts would answer a different question from a highlight reel. Even that fuller record would not explain every reason for the score.",
    prompt:
      "What ordinary attempts might be missing from an impressive success story?",
  },
  {
    id: "discovery-d-thorndike-name-the-task",
    topic: "Learning",
    title: "Describe the task before judging the result",
    body: "Imagine two groups testing a toy robot. One asks whether it reaches a line; the other asks whether it turns at the right place. Saying one robot did better leaves the tasks unclear. Thorndike described the movement and object needed to open each of his animal boxes, including where the object sat. Our robot example suggests naming the starting point, required action and result before comparing attempts. That makes the comparison easier to describe. A clear task still tests only that task, not everything the robot can do.",
    prompt:
      "What exact action and result would count as success in your project?",
  },
  {
    id: "discovery-d-thorndike-action-and-result",
    topic: "Learning",
    title: "Separate what happened from your explanation",
    body: "Imagine pressing a blue button in a new game and seeing a door open. You can record the press and the open door before deciding how the game works. Thorndike described cats making many movements, then argued that movements followed by escape became more likely with experience. The movements were observations; his account of learning was an explanation. Our game example suggests keeping those two parts separate in your notes. It is a way to ask clearer questions, not proof that people learn in the same way as those cats.",
    prompt: "What did you observe, and what explanation are you adding?",
  },
  {
    id: "discovery-d-thorndike-keep-every-attempt",
    topic: "Learning",
    title: "Keep the slower attempts too",
    body: "Imagine timing yourself as you type a short sentence without looking at the keys. Your best time drops, but some attempts still take longer. A note showing only your fastest try hides that unevenness. Thorndike recorded escape times across repeated trials. One cat's listed times went up and down even though later attempts were generally quicker. Our typing example suggests keeping the full run of scores when you want to see what changed. A slower attempt alone does not explain what caused it or tell you what the next attempt will be.",
    prompt:
      "What would a full run of attempts show that your best score leaves out?",
  },
  {
    id: "discovery-d-thorndike-limits-of-the-test",
    topic: "Learning",
    title: "Ask how far a result reaches",
    body: "Imagine one classmate learning a new card game quickly. Would that show that every pupil will learn it at the same speed, or that the classmate is quick at every game? Thorndike called for more research and closer attention to differences between the animals he studied. His box tests left further questions open. Our classroom example suggests writing down what a result covers before giving someone a broad label. These animal experiments do not establish a rule for your classmates or prove a method for teaching them.",
    prompt:
      "What would you need to find out before applying one result to someone else?",
  },
];

export const releaseDLearningStories: readonly Story[] = [
  {
    id: "story-release-d-ebbinghaus-memory",
    title: "What does a memory score tell you?",
    subtitle: "Five everyday questions about Ebbinghaus's memory experiments",
    author:
      "Hermann Ebbinghaus; translation by Henry A. Ruger and Clara E. Bussenius; adaptation by Noodlepip Editorial (AI-assisted)",
    kind: "book",
    sourceUrl: memoryUrl,
    topic: "Learning",
    accent: "#C6B7DC",
    ideaIds: releaseDLearningIdeas.slice(0, 5).map((idea) => idea.id),
    summary:
      "Spelling, poems and practice notes illustrate questions about comparable tasks, clear goals, relearning and waiting. Original examples based on historical self-experiments in the 1913 translation of Memory, not a personal forgetting forecast or tested study plan.",
  },
  {
    id: "story-release-d-thorndike-animal-learning",
    title: "Look closely at a learning claim",
    subtitle: "Five questions from Thorndike's historical animal experiments",
    author:
      "Edward L. Thorndike; adaptation by Noodlepip Editorial (AI-assisted)",
    kind: "book",
    sourceUrl: animalUrl,
    topic: "Learning",
    accent: "#E4BC94",
    ideaIds: releaseDLearningIdeas.slice(5).map((idea) => idea.id),
    summary:
      "Sports clips, a toy robot and games offer original examples for thinking about records and explanations. Thorndike's animal-box experiments are historical reports and interpretations, not proof of a human teaching method or a universal learning rule.",
  },
];

function explained(
  suffix: string,
  takeaway: string,
  prompt: string,
  labels: readonly [string, string, string],
  correctOptionId: "a" | "b" | "c",
  distractorRationales: Readonly<Record<string, string>>,
  explanation: string,
  pages: string,
): ComprehensionCheck {
  const memory = suffix.startsWith("ebbinghaus-");
  return {
    id: `check-d-${suffix}`,
    ideaId: `discovery-d-${suffix}`,
    takeaway,
    prompt,
    options: labels.map((label, index) => ({
      id: ["a", "b", "c"][index],
      label,
    })),
    correctOptionId,
    distractorRationales,
    explanation,
    sourceLabel: `${memory ? memoryLabel : animalLabel}; ${pages}`,
    sourceUrl: memory ? memoryUrl : animalUrl,
  };
}

export const releaseDLearningChecks: readonly ComprehensionCheck[] = [
  explained(
    "ebbinghaus-compare-material",
    "Check the material before treating two scores as a change in ability.",
    "One list has friends' names; another has unfamiliar words. What should you check before comparing scores?",
    [
      "How familiar and hard the lists are",
      "Whether the quicker score was written down first",
      "Whether both lists were printed in the same room",
    ],
    "a",
    {
      b: "The order of writing scores does not address the difference between the lists.",
      c: "Sharing a room does not make familiar names and unfamiliar words equally hard.",
    },
    "Ebbinghaus chose syllables to reduce help from meaning, but still found differences in difficulty. Our list example asks whether the material could help explain a score.",
    "chapter III, pp. 22-24",
  ),
  explained(
    "ebbinghaus-same-finish",
    "A comparison needs a clear account of what counts as finished.",
    "Which spelling check gives a clear goal for the card's example?",
    [
      "Stop when the words seem familiar on the page",
      "Write the words correctly while the list is covered",
      "Read the list until the study time feels long enough",
    ],
    "b",
    {
      a: "Familiar-looking words are not the same goal as writing them from memory.",
      c: "Feeling that time has passed does not specify what you can do with the words.",
    },
    "Ebbinghaus used two errorless recitations for both learning and relearning in the waiting-time tests. The spelling task is our different example of a stated goal, not a claim that his exact rule is best for homework.",
    "chapter VII, p. 65",
  ),
  explained(
    "ebbinghaus-relearning-work",
    "Work saved on relearning differs from immediate unaided recall.",
    "You cannot recite an old poem, but learn it again with less practice. What does the card compare?",
    [
      "The number of lines that look attractive on the page",
      "The amount of pleasure felt before and after reading",
      "The work needed on the first and later learning",
    ],
    "c",
    {
      a: "The appearance of the lines is not the comparison used to describe savings.",
      b: "Enjoyment is not the work needed to reach the learning goal.",
    },
    "Ebbinghaus compared first learning with relearning. The invented poem example illustrates work saved without claiming every line was available before practice resumed.",
    "chapter VII, pp. 65-68",
  ),
  explained(
    "ebbinghaus-record-the-wait",
    "The wait between learning and checking is part of a result's context.",
    "One friend checks after lunch and another the following week. What detail belongs beside their scores?",
    [
      "How long each friend waited before trying again",
      "Which friend chose the brighter notebook cover",
      "Which friend wrote the score in larger handwriting",
    ],
    "a",
    {
      b: "A notebook cover does not identify the gap between learning and checking.",
      c: "Handwriting size does not tell you when the learning or later attempt happened.",
    },
    "Ebbinghaus specified waiting periods and discussed time-of-day problems. Our homework note records timing; it does not make a casual comparison a controlled experiment.",
    "chapter VII, pp. 65-69",
  ),
  explained(
    "ebbinghaus-keep-results-bounded",
    "A memory result needs its learner, material and conditions before it can be interpreted.",
    "What should you ask before using an old memory result as your own forecast?",
    [
      "How smooth the result looks when drawn as a line",
      "Who was tested and what they were asked to learn",
      "How often the same claim appears in shared posts",
    ],
    "b",
    {
      a: "A smooth line does not show that the result applies to another person or task.",
      c: "Repeating a claim does not supply evidence about how widely it applies.",
    },
    "Ebbinghaus tested himself and left wider significance open. Asking who did what keeps a historical result from becoming an unsupported personal forgetting timetable.",
    "author's preface p. v; chapter VII, pp. 76-79",
  ),
  explained(
    "thorndike-look-beyond-highlights",
    "Selected successes leave out information about ordinary attempts and failures.",
    "A basketball clip shows three great shots. What extra record answers how often the player succeeded?",
    [
      "The player's favorite shot chosen for the title",
      "The loudest cheer heard during the three shots",
      "The full count of shots made and shots missed",
    ],
    "c",
    {
      a: "A favorite shot is another selection, not a record of how many attempts there were.",
      b: "The sound of a cheer does not count successful and unsuccessful attempts.",
    },
    "Thorndike criticized animal stories that reported unusual successes while neglecting failures. The basketball clip is our analogy for asking what a record leaves out.",
    "chapter II, pp. 23-26",
  ),
  explained(
    "thorndike-name-the-task",
    "Describe the required action and result before comparing performance.",
    "Two robot groups use different tasks. What would make their reports clearer?",
    [
      "Name each task's start, action and result",
      "Give each robot a name that sounds fast and clever",
      "Choose the group that gave the more excited report",
    ],
    "a",
    {
      b: "A name does not describe what the robot had to do.",
      c: "Excitement does not make two tests comparable or explain their goals.",
    },
    "Thorndike described movements, objects and positions in his apparatus. The robot example applies that care in describing a task; it does not measure all of a robot's abilities.",
    "chapter II, pp. 29-30",
  ),
  explained(
    "thorndike-action-and-result",
    "Keep an observed action and result separate from an explanation of learning.",
    "You press a blue button and a game door opens. Which note records what happened before adding a theory?",
    [
      "The game taught me by using the same process as a cat",
      "I pressed the blue button and then the door opened",
      "The button proves how every player learns a new game",
    ],
    "b",
    {
      a: "That adds an explanation about learning that the observation alone does not establish.",
      c: "A single game event cannot establish how every player learns.",
    },
    "Thorndike described movements and offered an explanation for changes across trials. The game note separates an event from its explanation; his animal tests do not prove a human learning rule.",
    "chapter II, pp. 35-36",
  ),
  explained(
    "thorndike-keep-every-attempt",
    "A run of scores shows variation hidden by a single best score.",
    "Your typing times improve overall but include slower tries. What record matches the card's suggestion?",
    [
      "Keep the fastest time and discard the slower ones",
      "Keep the latest time and call it your permanent speed",
      "Keep all the times in the order you recorded them",
    ],
    "c",
    {
      a: "Discarding slower attempts hides the unevenness you are trying to understand.",
      b: "One latest time leaves out the run of attempts and does not establish a permanent speed.",
    },
    "Thorndike's listed cat times include slower trials after quicker ones. Our typing example uses a full record to show variation without predicting the next attempt or its cause.",
    "chapter II, p. 38",
  ),
  explained(
    "thorndike-limits-of-the-test",
    "State what a test covers before extending its result to other learners or tasks.",
    "One classmate learns a card game quickly. Which statement keeps the result within the example?",
    [
      "This classmate learned this game quickly on this occasion",
      "Every pupil in the class will learn the game just as quickly",
      "This classmate will learn every other game just as quickly",
    ],
    "a",
    {
      b: "One classmate's result does not establish the pace for all the other pupils.",
      c: "Success at one game does not test learning every other game.",
    },
    "Thorndike called for more research and observed individual differences. Our classroom example asks what was tested; animal-box results do not establish a teaching rule for classmates.",
    "chapter II, p. 54",
  ),
];

interface LearningClaim {
  readonly kind: "source-argument" | "editorial-application" | "limit";
  readonly claim: string;
  readonly sourceLocation: string;
}
interface ClaimEntry {
  readonly ideaId: string;
  readonly sourceUrl: string;
  readonly claims: readonly LearningClaim[];
}
function located(
  suffix: string,
  pages: string,
  sourceClaim: string,
  application: string,
  limit: string,
): ClaimEntry {
  return {
    ideaId: `discovery-d-${suffix}`,
    sourceUrl: suffix.startsWith("ebbinghaus-") ? memoryUrl : animalUrl,
    claims: [
      { kind: "source-argument", claim: sourceClaim, sourceLocation: pages },
      {
        kind: "editorial-application",
        claim: application,
        sourceLocation: `Original editorial example related to ${pages}; not a reported experiment or tested recommendation.`,
      },
      {
        kind: "limit",
        claim: limit,
        sourceLocation: `Editorial boundary on applying ${pages}; no additional outcome evidence is supplied.`,
      },
    ],
  };
}

export const releaseDLearningClaimMap: readonly ClaimEntry[] = [
  located(
    "ebbinghaus-compare-material",
    "chapter III, pp. 22-24, sections 11-12; Commons images 30-32",
    "Ebbinghaus constructed syllables to reduce differences due to meaning but acknowledged considerable variation in difficulty.",
    "Friends' names versus unfamiliar words illustrate differing material; asking what besides effort changed is an editorial reflection.",
    "Similar-looking lists need not be equally difficult; the example cannot isolate effort or ability.",
  ),
  located(
    "ebbinghaus-same-finish",
    "chapter VII, p. 65, section 27; Commons image 73",
    "The waiting-time tests continued learning and relearning to the same endpoint of two errorless recitations.",
    "Covered-list spelling illustrates an explicit goal; choosing it and noting completion are editorial suggestions.",
    "Meeting today's goal does not establish next week's recall, and two recitations are not prescribed as a universal study rule.",
  ),
  located(
    "ebbinghaus-relearning-work",
    "chapter VII, pp. 65-68, sections 27-28; Commons images 73-76",
    "Ebbinghaus compares first-learning and relearning work, expressing savings relative to first learning with stated corrections and exclusions.",
    "The old poem and hypothetical reduced practice illustrate work saved after an unsuccessful unaided attempt.",
    "Relearning savings are not a direct count of lines already available without help; the poem is not measured evidence.",
  ),
  located(
    "ebbinghaus-record-the-wait",
    "chapter VII, pp. 65-69, sections 27-28; Commons images 73-77",
    "He specified waits between learning and relearning and discussed differences and corrections associated with time of day.",
    "Friends checking after lunch versus the following week illustrate different waits; adding timing to notes is an editorial action.",
    "Timing notes do not make casual homework a controlled experiment or establish a cause for a score difference.",
  ),
  located(
    "ebbinghaus-keep-results-bounded",
    "author's preface p. v and chapter VII, pp. 76-79, section 29; Commons images 5 and 84-87",
    "He tested himself, bounded the findings to the person and material, and did not claim to know the formula's wider significance.",
    "A friend's history-note claim prompts questions about who was tested and with what material.",
    "Neither the friend's report nor the historical self-experiments supply a personal forgetting timetable.",
  ),
  located(
    "thorndike-look-beyond-highlights",
    "chapter II, pp. 23-26; Commons PDF images 37-40",
    "Thorndike criticizes selective animal anecdotes, omitted failures and single observations, proposing repeated experiments.",
    "A basketball clip illustrates selection; asking for all attempts is an editorial comparison, not an accusation about a real clip.",
    "Even a fuller score record does not explain every cause of the outcome.",
  ),
  located(
    "thorndike-name-the-task",
    "chapter II, pp. 29-30, Description of Apparatus; Commons PDF images 43-44",
    "Thorndike describes required movements, target objects and positions in the animal apparatus.",
    "Two toy-robot tasks illustrate specifying the start, action and result before comparing attempts.",
    "A clear test covers its task, not every ability; no animal experiment is proposed for readers to reproduce.",
  ),
  located(
    "thorndike-action-and-result",
    "chapter II, pp. 35-36, Experiments with Cats; Commons PDF images 49-50",
    "Thorndike reports varied cat movements and interprets successful actions as strengthened through their consequences.",
    "A blue game button and opening door illustrate recording an action/result separately from a learning explanation.",
    "The interpretation is Thorndike's historical account; neither the game example nor the animal tests prove a human learning rule.",
  ),
  located(
    "thorndike-keep-every-attempt",
    "chapter II, p. 38, trial-time list; Commons PDF image 52",
    "The listed times for cat 12 in box A vary up and down while later times are generally shorter.",
    "The invented typing example suggests preserving a full ordered run rather than only the best time.",
    "A slower trial alone establishes neither its cause nor the next result; no universal progress pattern is claimed.",
  ),
  located(
    "thorndike-limits-of-the-test",
    "chapter II, p. 54, further research discussion; Commons PDF image 68",
    "Thorndike calls for extending research and connecting individual variation to observed differences instead of a vague intelligence label.",
    "A classmate learning one game illustrates asking what a result covers before applying a broad label.",
    "Animal experiments do not establish classmates' learning speeds or a method for teaching people.",
  ),
];

const editions = [
  {
    story: releaseDLearningStories[0],
    author:
      "Hermann Ebbinghaus; English translation by Henry A. Ruger and Clara E. Bussenius",
    attribution: memoryLabel,
    scope:
      "author preface p. v; chapter III pp. 22-24; chapter VII pp. 65-69 and 76-79",
    edition: "1913 Teachers College English translation, New York City",
  },
  {
    story: releaseDLearningStories[1],
    author: "Edward L. Thorndike",
    attribution: animalLabel,
    scope: "preface p. v; chapter II pp. 23-26, 29-30, 35-36, 38 and 54",
    edition: "1911 Macmillan English collection, New York, published June 1911",
  },
] as const;

export const releaseDLearningProvenance: readonly ProvenanceRecord[] =
  editions.flatMap((edition) => {
    const cards = releaseDLearningIdeas.filter((idea) =>
      edition.story.ideaIds.includes(idea.id),
    );
    const checks = releaseDLearningChecks.filter((check) =>
      edition.story.ideaIds.includes(check.ideaId),
    );
    return [
      { id: edition.story.id, kind: "story" as const },
      ...cards.map((card) => ({ id: card.id, kind: "card" as const })),
      ...checks.map((check) => ({ id: check.id, kind: "check" as const })),
    ].map(({ id, kind }) => ({
      id,
      kind,
      author: edition.author,
      editorialAuthor:
        "Noodlepip Editorial, AI-assisted with Codex; no independent human or subject-expert review recorded",
      sourceUrl: edition.story.sourceUrl,
      retrievedAt: "2026-11-30",
      license: `MIT for original Noodlepip prose, prompts and checks only. The underlying ${edition.edition} has a United States public-domain research basis documented in docs/release-d-learning-evidence.md. No source passage, scan, diagram, OCR or modern website layer is bundled.`,
      attribution: `${edition.attribution}; ${edition.scope}. Exact source linked through Internet Archive; title/front-matter and selected passage images inspected through its linked Commons mirror.`,
      changes:
        "Original paraphrase of bounded historical reports and arguments; invented everyday examples, optional actions, prompts, takeaways and explained checks. Claim maps separate source argument, editorial application and limit. No source quotation or third-party asset included.",
      jurisdictionNote: `United States only first-release research basis: observed US publication of the ${edition.edition}; Copyright Office Circular 15A p. 2 supplies the pre-1931 US publication term rule. Translation and source authorship are separately credited. AI research inference, not legal clearance, expert review or publication approval. No other territory or work is cleared.`,
      reviewerRole: "ai-reviewer" as const,
      reviewDate: "2026-11-30",
      reviewScope: `Codex author self-check only: compared this story's five cards and checks, claim map and attribution with inspected edition images and ${edition.scope}. Confirmed that examples/actions are editorial, personal numerical forecasts are absent, and animal reports are not proof of human teaching methods. Not an independent factual pass, human review, translation-quality certification or publication approval.`,
    }));
  });
