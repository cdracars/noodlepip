// Original Noodlepip checks. Editorial scope and sources: docs/check-content.md.
import { discoveryStories } from "./discovery-content.ts";
import { stories } from "./stories.ts";
import { releaseAChecks } from "./release-a.ts";
import { releaseBChecks } from "./release-b.ts";
import { releaseCChecks } from "./release-c.ts";
import { releaseDChecks } from "./release-d.ts";
const sourceWorks: Record<string, string> = {
  "story-darwin-origin-of-species":
    "Charles Darwin, On the Origin of Species (1859 first edition)",
  "story-epictetus-enchiridion":
    "Epictetus, Enchiridion (Elizabeth Carter translation)",
  "story-w3c-accessibility-principles": "W3C WAI, Accessibility Principles",
  "story-nasa-webb-infrared": "NASA, James Webb Space Telescope Fact Sheet",
  "story-snow-cholera-1854":
    "John Snow, On the Mode of Communication of Cholera (1855 second edition)",
  "story-shelley-frankenstein-1831":
    "Mary Shelley, Introduction to Frankenstein (1831)",
};
export interface ComprehensionCheck {
  readonly id: string;
  readonly ideaId: string;
  readonly takeaway: string;
  readonly prompt: string;
  readonly options: readonly { readonly id: string; readonly label: string }[];
  readonly correctOptionId: string;
  /** Original choice-specific feedback; not displayed before submission. */
  readonly distractorRationales?: Readonly<Record<string, string>>;
  readonly explanation: string;
  readonly sourceLabel: string;
  readonly sourceUrl: string;
}

function authored(
  suffix: string,
  takeaway: string,
  prompt: string,
  labels: readonly [string, string, string],
  correctOptionId: "a" | "b" | "c",
  explanation: string,
  section: string,
  sourceUrl?: string,
  workLabel?: string,
): ComprehensionCheck {
  const ideaId = `discovery-${suffix}`;
  const story = discoveryStories.find((item) =>
    item.ideaIds.some((id) => id === ideaId),
  );
  if (!story) throw new Error(`No source story for check ${suffix}.`);
  return {
    id: `check-${suffix}`,
    ideaId,
    takeaway,
    prompt,
    options: labels.map((label, index) => ({
      id: ["a", "b", "c"][index],
      label,
    })),
    correctOptionId,
    explanation,
    sourceLabel: `${workLabel ?? sourceWorks[story.id]}; ${section}`,
    sourceUrl: sourceUrl ?? story.sourceUrl,
  };
}

const starterChecks: readonly ComprehensionCheck[] = [
  {
    id: "check-darwin-domestic-pigeons",
    ideaId: "discovery-darwin-domestic-pigeons",
    takeaway:
      "Repeated selection can amplify inherited differences already present in a population.",
    prompt: "Why did Darwin use familiar pigeon breeding in his argument?",
    options: [
      {
        id: "a",
        label:
          "Selective breeding amplifies inherited variation over generations.",
      },
      {
        id: "b",
        label: "It showed that each pigeon breed had a separate wild ancestor.",
      },
      {
        id: "c",
        label: "It showed that selection creates any trait a breeder wants.",
      },
    ],
    correctOptionId: "a",
    distractorRationales: {
      b: "Separate wild ancestors miss this example's point: different domestic forms share descent, with inherited variation amplified through selection.",
      c: "Wanting a trait does not supply the variation. Selection preserves and amplifies inherited differences that occur; it does not invent any desired trait.",
    },
    explanation:
      "Domestic breeds made selection visible in familiar animals. The argument depends on inherited variation and shared descent, not selection inventing a desired trait.",
    sourceLabel: "Darwin, On the Origin of Species (1859), chapter I",
    sourceUrl:
      "https://darwin-online.org.uk/content/frameset?itemID=F373&viewtype=text&pageseq=1",
  },
  authored(
    "darwin-struggle-existence",
    "Rapid reproduction meets limited resources, often making competition strongest within a species.",
    "Why can members of one species compete especially intensely?",
    [
      "They always reproduce more slowly than other species.",
      "They often need the same food, shelter and conditions.",
      "They cannot be affected by predators or climate.",
    ],
    "b",
    "Members of the same species tend to overlap in what they need. Darwin's struggle for existence also includes predators, climate and scarcity; it is not only direct fighting.",
    "chapter III",
  ),
  authored(
    "darwin-natural-selection",
    "An inherited trait's advantage depends on local conditions, not a plan for future perfection.",
    "Which change best illustrates natural selection?",
    [
      "Individuals decide to acquire traits their future offspring will need.",
      "Each generation becomes better at surviving every environment, even after conditions change.",
      "Inherited differences that help reproduction locally become more common over generations.",
    ],
    "c",
    "Selection changes the frequency of inherited differences through survival and reproduction in particular conditions. It does not choose a destination or guarantee an advantage in every habitat.",
    "chapter IV; no-planner framing is Noodlepip's explanatory wording",
  ),
  authored(
    "darwin-divergence-tree",
    "Common descent branches as lineages diverge; it is not a ladder toward one highest form.",
    "What does the branching-tree picture communicate that a single ladder misses?",
    [
      "Related lineages can specialize in different directions from shared ancestors.",
      "All organisms are moving toward the same final species.",
      "Each lineage passes through the same ordered stages before reaching the same final species.",
    ],
    "a",
    "A branching tree represents common descent and multiple diverging lineages. Darwin's divergence argument connects different ways of using resources with ecological specialization, rather than one universal summit.",
    "chapter IV, divergence of character; ladder contrast is Noodlepip's",
  ),
  authored(
    "darwin-theory-limits",
    "Darwin acknowledged gaps in fossils and inheritance; our lesson separates a proposed mechanism from those gaps.",
    "Which supporting knowledge did Darwin acknowledge was largely missing in 1859?",
    [
      "Any evidence that domestic animals varied.",
      "The laws by which offspring inherit traits.",
      "The observation that organisms have offspring.",
    ],
    "b",
    "Darwin discussed inherited variation without the later explanation of inheritance. Our editorial lesson from his treatment of difficult eyes and incomplete fossils is to examine a mechanism separately from gaps in its supporting knowledge.",
    "chapters I, VI and IX; mechanism-versus-gaps lesson is editorial",
  ),
  authored(
    "epictetus-control-line",
    "Distinguish your choices from outcomes you cannot guarantee, while recognizing this is our narrower adaptation.",
    "Which distinction matches our modern adaptation of Epictetus?",
    [
      "Working hard enough puts other people's opinions and your reputation fully within your control.",
      "Every outside concern must be treated as equally important.",
      "You can choose how to respond without guaranteeing how others respond.",
    ],
    "c",
    "Our practical adaptation separates a choice from an uncertain result. Epictetus's original section is more demanding: it asks readers to relinquish some external pursuits and postpone others. Our adaptation is not his complete position.",
    "section 1; modern application explicitly editorial",
  ),
  authored(
    "epictetus-judgments-disturb",
    "Separate an event from its added judgment; our caveat is that physical pain and injustice remain real.",
    "After a rejected application, which statement adds a judgment about worth rather than reporting the event?",
    [
      "Rejection determines my worth.",
      "My application was not accepted.",
      "I received the application decision.",
    ],
    "a",
    "Rejection is the event, while the verdict about personal worth is an added judgment. The card presents a Stoic position and adds an explicit caveat: the exercise does not make pain or injustice unreal.",
    "section 5; rejection example and pain/injustice caveat are Noodlepip's",
  ),
  authored(
    "epictetus-bathhouse-friction",
    "Our application of the bathhouse example pairs a task with an intention to keep one's composure.",
    "What second aim accompanies bathing in Epictetus's example?",
    [
      "Secure a quiet bath by making every other visitor's conduct your primary responsibility.",
      "Guarantee that nothing inconvenient happens.",
      "Keep your composure amid predictable disturbances.",
    ],
    "c",
    "The bathhouse example pairs the external activity with an aim concerning one's conduct. It does not promise control over the crowd or require believing that every outing will go badly.",
    "section 4; practical benefit and outing caveat are editorial applications",
  ),
  authored(
    "epictetus-assigned-role",
    "The assigned-role metaphor emphasizes conduct within circumstances; our caveat: this need not mean accepting injustice.",
    "Which statement is our editorial caveat rather than a claim supplied by section 17?",
    [
      "Life is compared with a drama.",
      "Accepting a responsibility need not mean accepting injustice.",
      "A performer should play an assigned part well despite not choosing the drama's circumstances.",
    ],
    "b",
    "Epictetus supplies the drama and assigned-part metaphor. The limit concerning injustice is explicitly Noodlepip's addition, so readers can distinguish an ancient argument from a modern ethical application.",
    "section 17; injustice caveat explicitly editorial",
  ),
  authored(
    "epictetus-digest-principles",
    "Epictetus's comparison tests a principle by conduct rather than repeated slogans.",
    "What does the sheep-and-digestion analogy ask a learner to demonstrate?",
    [
      "Show the principle in how you behave.",
      "The largest possible collection of philosophical sayings.",
      "An ability to win every philosophical disagreement.",
    ],
    "a",
    "The comparison contrasts displaying what was consumed with producing something from it. The philosophical point concerns applying principles in conduct, not proving mastery through slogans or winning arguments.",
    "section 46",
  ),
  authored(
    "w3c-perceivable",
    "Meaning should remain available when someone cannot use a particular sensory channel.",
    "A chart distinguishes two results only with red and green. What directly improves access to its meaning?",
    [
      "Use the same colors at a larger size and change nothing else.",
      "Add text labels or patterns that distinguish the results without color alone.",
      "Remove the labels so the graphic looks simpler.",
    ],
    "b",
    "Text labels or patterns provide another way to distinguish the values. Increasing size alone does not remove reliance on color. This is an application of the perceivable principle, not a complete accessibility evaluation.",
    "perceivable principle; chart is Noodlepip's example",
  ),
  authored(
    "w3c-operable",
    "A usable interactive flow must support input methods beyond a mouse without trapping the user.",
    "A dialog opens by keyboard, but Close is unreachable and there is no other keyboard exit. What is the barrier?",
    [
      "The dialog contains too little decorative artwork.",
      "The user should be required to switch to a mouse.",
      "Keyboard users cannot leave the interaction.",
    ],
    "c",
    "Opening a dialog is only part of an operable flow. Its controls and a way out must remain reachable. Requiring a mouse would exclude the input method rather than repair the interaction.",
    "operable principle; dialog is Noodlepip's example",
  ),
  authored(
    "w3c-understandable",
    "Predictable navigation and specific error recovery help people understand what to do next.",
    "Which response best helps a reader recover from a wrongly formatted date?",
    [
      "Explain the expected date format beside the field and keep the entered value.",
      "Display a red Error banner above the form, then require the reader to locate the date problem unaided.",
      "Clear every field without explaining which entry failed.",
    ],
    "a",
    "A specific nearby message helps connect the problem with a correction. Preserving the entry avoids making the person repeat unrelated work. This illustrates understandable input assistance rather than a guarantee of full compliance.",
    "understandable principle; form is Noodlepip's example",
  ),
  authored(
    "w3c-robust",
    "Semantic controls communicate their role and behavior; a visual imitation alone is not enough.",
    "Why prefer a native HTML button over an ordinary box merely styled as one?",
    [
      "A native button guarantees that the entire page is accessible.",
      "An ordinary box automatically has the same role and keyboard behavior.",
      "It supplies a recognized role and built-in keyboard behavior.",
    ],
    "c",
    "A button's built-in semantics and behavior help assistive tools and keyboard users. Custom widgets must supply appropriate behavior as well as roles; neither a native element nor an ARIA label alone proves a whole interface accessible.",
    "robust principle and WAI ARIA practices",
    "https://www.w3.org/WAI/ARIA/apg/practices/read-me-first/",
    "W3C WAI ARIA Authoring Practices, Read Me First",
  ),
  authored(
    "w3c-shared-chain",
    "Automated checks find some barriers, while meaningful task evaluation still needs human judgment.",
    "A tool reports that an image has alternative text. What remains worth evaluating?",
    [
      "Nothing: the existence of any alternative text proves accessibility.",
      "Whether the description communicates useful meaning in its context.",
      "Only whether the description uses the largest possible number of words.",
    ],
    "b",
    "A present attribute can still contain an unhelpful description. W3C explains that tools alone cannot determine accessibility; knowledgeable human evaluation remains necessary. The image-description case is our illustration.",
    "WAI introduction, evaluating accessibility",
    "https://www.w3.org/WAI/fundamentals/accessibility-intro/",
    "W3C WAI, Introduction to Web Accessibility",
  ),
  authored(
    "nasa-webb-redshift",
    "Expanding space stretches ancient light, making infrared observations useful for studying early galaxies.",
    "Why does Webb need infrared detectors to observe heavily redshifted early-galaxy light?",
    [
      "Expansion has stretched much of that light to longer wavelengths on its journey.",
      "All light becomes brighter simply because it travels farther.",
      "The earliest galaxies emitted only the same infrared wavelengths Webb receives today.",
    ],
    "a",
    "Cosmological redshift stretches wavelengths as space expands. Light emitted at shorter wavelengths can therefore arrive in the infrared; the detector must measure the arriving light rather than only its original band.",
    "Webb full FAQ, infrared and redshift",
    "https://science.nasa.gov/mission/webb/faqs-full/",
    "NASA, Webb Frequently Asked Questions",
  ),
  authored(
    "nasa-webb-dust",
    "Infrared and visible views can reveal different features of the same dusty star-forming region.",
    "Why compare infrared and visible images of a dusty nebula?",
    [
      "They must show identical structures if both telescopes work correctly.",
      "Infrared wavelengths are blocked more strongly than visible light by every dust cloud.",
      "The infrared view can reveal young stars hidden by dust.",
    ],
    "c",
    "Longer infrared wavelengths can pass through dust more readily than visible wavelengths, revealing otherwise obscured regions. Comparing bands adds context rather than making visible-light observations obsolete.",
    "Webb full FAQ, infrared and dust",
    "https://science.nasa.gov/mission/webb/faqs-full/",
    "NASA, Webb Frequently Asked Questions",
  ),
  authored(
    "nasa-webb-gold-beryllium",
    "Webb's mirror combines cold-stable beryllium with a thin coating suited to reflecting infrared light.",
    "Which pairing correctly describes the mirror materials' purposes?",
    [
      "Gold creates light, and beryllium supplies electricity to the detectors.",
      "Beryllium keeps its shape cold; gold reflects infrared light.",
      "The gold coating alone removes the need for a large collection area.",
    ],
    "b",
    "Different materials solve different engineering problems. Beryllium supports a stable mirror shape at low temperature; the gold coating serves infrared reflection. The card's 48.25 grams refers to the entire primary mirror, not each segment.",
    "Webb's mirrors; primary-mirror materials",
    "https://science.nasa.gov/mission/webb/webbs-mirrors/",
    "NASA Science, Webb's Mirrors",
  ),
  authored(
    "nasa-webb-sunshield",
    "Shielding heat from the Sun and Earth and keeping the instrument cold reduces unwanted infrared radiation.",
    "What problem does Webb's sunshield help solve?",
    [
      "Nearby heat would add infrared radiation that obscures faint distant signals.",
      "The mirror needs to stay at room temperature to detect colder galaxies.",
      "The shield channels extra sunlight onto the mirror so it can distinguish warm objects from cold ones.",
    ],
    "a",
    "Heat emits infrared radiation. Shielding and cooling reduce unwanted nearby radiation so the telescope can measure faint astronomical sources. The shield is a thermal design, not a device for gathering more sunlight.",
    "Webb full FAQ and fact sheet, thermal shielding",
    "https://science.nasa.gov/mission/webb/faqs-full/",
    "NASA, Webb Frequently Asked Questions",
  ),
  authored(
    "nasa-webb-l2-tradeoff",
    "A useful observing location can also make hands-on servicing much harder.",
    "Which tradeoff accompanies Webb's distant orbit?",
    [
      "It makes every observation impossible but makes repair easier.",
      "It eliminates the need for deployment and reliability planning.",
      "It supports shielding but rules out planned crewed servicing.",
    ],
    "c",
    "The L2-region orbit supports keeping the Sun, Earth and Moon on the warm side of the shield. Its distance also makes the kind of crewed servicing used for Hubble much harder; the card does not declare every future servicing method impossible.",
    "Webb full FAQ, orbit and servicing",
    "https://science.nasa.gov/mission/webb/faqs-full/",
    "NASA, Webb Frequently Asked Questions",
  ),
  authored(
    "snow-miasma-challenge",
    "A clinical observation can challenge a hypothesis, but competing explanations still need field evidence.",
    "Why did Snow look beyond the bad-air explanation of cholera?",
    [
      "He already had a complete map proving that no victim breathed local air.",
      "The initial digestive symptoms suggested something swallowed.",
      "He believed a plausible hunch needed no further evidence.",
    ],
    "b",
    "The clinical pattern helped motivate Snow's waterborne hypothesis. It did not by itself establish the cause; he still needed comparisons that could separate exposure to water from sharing neighborhood air.",
    "1855 edition, discussion of entry through the alimentary canal",
  ),
  authored(
    "snow-broad-street-cluster",
    "A map can reveal a promising pattern without alone establishing what caused it.",
    "Why was clustering around the Broad Street pump insufficient on its own?",
    [
      "People near the pump also shared other conditions, including neighborhood air.",
      "A cluster cannot help generate any useful hypothesis.",
      "Every person on the map had exactly the same exposure history.",
    ],
    "a",
    "Geographic proximity can stand for several shared exposures. Snow's interviews and search for exceptions helped test the water hypothesis beyond what the map alone could distinguish.",
    "1855 edition, Broad Street inquiry and map",
  ),
  authored(
    "snow-brewery-hampstead",
    "Exposure histories can explain exceptions that a simple neighborhood map cannot.",
    "How did the nearby brewery and distant household support the same water hypothesis?",
    [
      "Both showed that everyone living nearby had to become ill.",
      "Both showed that water source was irrelevant once location was known.",
      "Workers reportedly did not use the pump; the distant household drank water brought from it.",
    ],
    "c",
    "The brewery proprietor reported that workers did not use the pump, and no cholera deaths were reported there. The distant drinkers consumed its water. These accounts tested the water hypothesis in complementary ways; no reported deaths does not mean no illness.",
    "1855 edition, brewery and Hampstead/Islington cases",
  ),
  authored(
    "snow-grand-experiment",
    "Intermingled houses with different water suppliers offered a more informative comparison than location alone.",
    "What are the unit and period of Snow's reported 315-versus-37 mortality comparison?",
    [
      "Ten thousand individual residents across the entire epidemic.",
      "Deaths per 10,000 houses, over the first seven weeks of the 1854 epidemic.",
      "Ten thousand pump handles removed in September.",
    ],
    "b",
    "Snow reported 315 versus 37 deaths per 10,000 houses in that specified period. Treating houses as people, or the first seven weeks as the whole epidemic, would change the meaning of the comparison.",
    "1855 edition, South London water-company comparison",
  ),
  authored(
    "snow-pump-handle-limit",
    "A falling outbreak before an intervention limits what that intervention alone can be credited with.",
    "Why avoid saying that removing the handle immediately ended the outbreak?",
    [
      "Fatal attacks were already declining, and Snow could not establish whether the water remained contaminated.",
      "Snow had proved that the water was never connected with the outbreak.",
      "The handle was removed before any illness had occurred.",
    ],
    "a",
    "The timing and Snow's own uncertainty prevent a simple one-act causal claim. This limit on the intervention story does not erase the other evidence connecting consumed water with illness.",
    "1855 edition, September 8 pump closure and declining attacks",
  ),
  authored(
    "shelley-rainy-constraint",
    "Our takeaway: a shared creative constraint can focus a project without delivering its plot.",
    "What did the ghost-story challenge supply in Shelley's account?",
    [
      "A formal deadline with a complete plot for each writer.",
      "Immediate certainty about the final novel's structure.",
      "A shared genre and challenge, while Shelley still had to find her story.",
    ],
    "c",
    "Shelley's later introduction describes ghost-story reading and Byron's proposal that each write one. It does not supply evidence of a formal deadline, and the challenge did not immediately solve her search for an idea.",
    "1831 introduction, rainy summer and shared challenge",
  ),
  authored(
    "shelley-blank-mornings",
    "Shelley's unsuccessful mornings are one creator's account, not a universal timetable for creativity.",
    "Which conclusion stays within the evidence of Shelley's recalled blank mornings?",
    [
      "Every strong story requires the same number of unproductive days.",
      "Having an assignment was different from finding a frightening scene that could carry it.",
      "An absence of ideas proves that a writer should abandon the project.",
    ],
    "b",
    "We distinguish the assignment from the particular idea Shelley wanted to find. Her account cannot establish how long other creators should wait or a universal rule that difficulty guarantees a breakthrough.",
    "1831 introduction, repeated questions about finding a story",
  ),
  authored(
    "shelley-chaos-not-void",
    "Our takeaway is recombination in invention; Shelley's remembered scientific talk is testimony, not scientific proof.",
    "How should the experiments attributed to Erasmus Darwin be understood in this account?",
    [
      "As talk Shelley recalls hearing, without her vouching for what Darwin actually did or claimed.",
      "As experiments independently verified by Shelley's introduction.",
      "As proof that fictional invention requires creating ideas from nothing.",
    ],
    "a",
    "Shelley qualifies her report of the conversations. Her account can illuminate material feeding a fictional idea without serving as independent evidence that the reported experiments occurred as described.",
    "1831 introduction, invention and conversations about life; recombination lesson is editorial",
  ),
  authored(
    "shelley-waking-dream",
    "A vivid scene can offer a starting point, but a retrospective account is not a general formula.",
    "Which sequence matches Shelley's account of the waking image?",
    [
      "She immediately recorded a complete novel without hesitation.",
      "She tried to dismiss it, then recognized its frightening potential as the story she wanted.",
      "She proved that every writer receives an idea through a waking vision.",
    ],
    "b",
    "Shelley first tried to shake off the image before recognizing it as material for her story. Our modest creative takeaway is that a scene can be a place to start, not that her recollection establishes a recipe for everyone.",
    "1831 introduction, waking vision and recognition of a story",
  ),
  authored(
    "shelley-short-to-novel",
    "Our suggestion is to begin with a small draft; later origin accounts still need historical care.",
    "What makes Shelley's 1831 introduction a retrospective account rather than a contemporary studio log?",
    [
      "A later account cannot contain any useful information.",
      "It was written before Shelley began any version of the story.",
      "It looks back roughly fifteen years and can compress a complicated drafting history.",
    ],
    "c",
    "It was written roughly fifteen years after the 1816 beginning. Our editorial caution is that later origin stories can simplify a drafting history, and our suggestion about a small first draft is an application, not a claim proved by the introduction.",
    "1831 introduction, short-tale beginning; drafting-history caution and practical suggestion are editorial",
  ),
];

export const checks: readonly ComprehensionCheck[] = [
  ...starterChecks,
  ...releaseAChecks,
  ...releaseBChecks,
  ...releaseCChecks,
  ...releaseDChecks,
];

export function checkForIdea(ideaId: string): ComprehensionCheck | undefined {
  return checks.find((check) => check.ideaId === ideaId);
}

export function checksForStory(storyId: string): readonly ComprehensionCheck[] {
  const story = stories.find((item) => item.id === storyId);
  return story
    ? story.ideaIds.flatMap((ideaId) => {
        const check = checkForIdea(ideaId);
        return check ? [check] : [];
      })
    : [];
}

export function evaluateCheck(
  check: ComprehensionCheck,
  selectedOptionId: string,
): { correct: boolean; explanation: string } {
  if (!check.options.some((option) => option.id === selectedOptionId))
    throw new Error("Choose one of this check's options.");
  return {
    correct: selectedOptionId === check.correctOptionId,
    explanation: check.explanation,
  };
}
