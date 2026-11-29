// Original MIT-licensed Release B primary-source cards, stories, and checks.
// Provenance, live verification dates, licensing boundaries, and caveats are
// documented in docs/release-b-provenance.md.

import type { Idea } from "./catalog.ts";
import type { ComprehensionCheck } from "./checks.ts";
import type { Story } from "./stories.ts";

export const releaseBIdeas: readonly Idea[] = [
  // Deck B1 — Smithsonian National Air and Space Museum: 1903 Wright Flyer
  {
    id: "discovery-b-wright-control-first",
    topic: "History",
    title: "Solve control on a kite before strapping on an engine",
    body: "After Otto Lilienthal died gliding by shifting his body weight, Wilbur and Orville Wright treated flight first as a control problem. In summer 1899 they built a five-foot biplane kite to test wing warping, twisting opposite wingtips with lines so unequal lift banked the craft aerodynamically. Unlike shifting weight, aerodynamic banking could scale to a full-sized machine. Our editorial application is prototyping the riskiest constraint cheaply before scaling up. The historical limit is clear too: working kite control did not prevent poor lift in their 1900 and 1901 gliders.",
    prompt:
      "Which risky assumption in your current project could you test with a smaller prototype first?",
  },
  {
    id: "discovery-b-wright-wind-tunnel",
    topic: "History",
    title: "Measure bad assumptions yourself in a homemade wind tunnel",
    body: "When the Wrights flew piloted gliders at Kitty Hawk in 1900 and 1901, the wings generated far less lift than published calculations promised. They built a small wind tunnel in autumn 1901 with custom balances to measure lift and drag across model wing shapes. Applying those measurements and adding a movable vertical tail transformed their 1902 glider, yielding 700 to 1,000 controlled glides up to about 190 meters, or 622.5 feet. Our editorial caveat: lab measurements guide redesign, yet real-world flights remain necessary to catch outdoor behavior.",
    prompt:
      "What inherited number or rule of thumb in your work deserves a direct test?",
  },
  {
    id: "discovery-b-wright-rotary-wings",
    topic: "History",
    title: "Treat the propeller as a wing spinning sideways",
    body: "Building the 1903 Flyer meant pairing an airframe with lightweight propulsion. With bicycle-shop mechanic Charles Taylor, the brothers built a 12-horsepower gasoline engine with an aluminum crankcase driving two pusher propellers by chain and sprocket. The Smithsonian highlights the propellers themselves as the standout breakthrough: the Wrights modeled each blade as a rotating airfoil turned sideways to create forward aerodynamic thrust. An editorial lesson is reframing an unfamiliar part using principles you already measured. The limit appeared immediately: mechanical trouble in the engine transmission delayed powered trials until December.",
    prompt:
      "Where might a principle you already know solve an adjacent problem if rotated sideways?",
  },
  {
    id: "discovery-b-wright-december-flights",
    topic: "History",
    title: "Four short beach flights proved feasibility, not everyday utility",
    body: "Wilbur won a coin toss for the first powered trial on December 14, 1903, but made an unsuccessful attempt that slightly damaged the Flyer. After repairs, Orville lifted off on December 17 for 12 seconds across 120 feet. Wilbur closed the four-flight morning with 852 feet, about 260 meters, in 59 seconds. Our editorial distinction separates proof of principle from practical readiness. Those flights demonstrated powered controlled flight, yet practical endurance took two more Flyer designs, culminating in a roughly 39-minute circuit in October 1905.",
    prompt:
      "Where are you treating an early proof of concept as though it were already durable?",
  },
  {
    id: "discovery-b-wright-ground-gust",
    topic: "History",
    title: "Why the 1903 Flyer tumbled on sand and never flew again",
    body: "Moments after Wilbur completed the fourth flight, a sudden wind gust overturned the parked Flyer on the beach, damaging it so severely that it never flew again. Crated in Dayton for over a decade, its boxes sat submerged for eleven days during the 1913 flood before Orville restored the craft for exhibitions and a 1928 London loan. The Smithsonian replaced its muslin in 1985 using surviving 1903 wing fabric as a stitching pattern. Our editorial takeaway is that preserving physical history requires tracking what survives unchanged versus what conservators carefully replaced.",
    prompt:
      "What fragile milestone in your work needs protection right after the moment of success?",
  },

  // Deck B2 — Library of Congress: The Federalist No. 51 (1788)
  {
    id: "discovery-b-fed51-interior-structure",
    topic: "Decisions",
    title: "Build boundaries into the structure, not just the rulebook",
    body: "Writing as Publius in February 1788, the essay argued that parchment boundaries alone fail to keep branches of government in their proper places. Instead, the interior structure must give each department an independent will, separate selection channels, and financial independence so no branch controls another's salary. Our editorial application is designing team handoffs so reviewers do not depend on the people they audit for approval. Federalist No. 51 itself notes a practical limit: strict separation bends for the judiciary, where specialized qualifications and permanent tenure outweigh independent popular election.",
    prompt:
      "Where does a process you rely on depend only on goodwill rather than structural independence?",
  },
  {
    id: "discovery-b-fed51-counteracting-ambition",
    topic: "Decisions",
    title: "Design governance for ordinary people rather than angels",
    body: "Federalist No. 51 frames institutional design around human fallibility: if people were angels, neither government nor safeguards over it would be needed. Because humans govern humans, a constitution must let officials govern while obliging government to check itself. Public accountability remains the primary control, yet Publius calls internal checks vital auxiliary precautions that tie officeholders' personal stakes to defending their branch's authority. Our editorial application is aligning incentives before appealing to virtue. The boundary is real too: competing ambitions can stall necessary action into gridlock rather than guarantee wise decisions.",
    prompt:
      "Which safeguard in your workflow assumes perfect discipline instead of accounting for ordinary incentives?",
  },
  {
    id: "discovery-b-fed51-unequal-branches",
    topic: "Decisions",
    title: "Fortify the weaker role when powers are naturally unequal",
    body: "Publius observed that equal self-defense across branches is impossible in a republic because legislative authority naturally predominates. Federalist No. 51 therefore proposes dividing the legislature into distinct chambers with different election modes and principles of action, while strengthening the weaker executive. Notably, Publius rejects an absolute executive veto as unsafe and unreliable: it might go unused in routine disputes yet be abused in extraordinary crises, favoring a qualified check instead. Our editorial application is tailoring oversight to actual power imbalances, recognizing the limit that real-world influence still shifts beyond formal charts.",
    prompt:
      "In a decision group you know, which role holds outsized sway and needs a proportional check?",
  },
  {
    id: "discovery-b-fed51-compound-republic",
    topic: "Decisions",
    title: "Layered divisions create a double security against overreach",
    body: "Whereas a unitary republic guards liberty mainly by separating departments inside one central government, Federalist No. 51 argues that America's compound republic adds a second layer. Public authority is first split between national and state governments, then subdivided inside each level into separate branches so rival institutions monitor both one another and themselves. An editorial analogy in engineering is defense in depth, pairing organizational boundaries with technical permissions. The structural tradeoff is equally important: layered checks slow coordination and can obscure which layer owns a failure when outcomes go wrong.",
    prompt:
      "Where would a second independent check reduce risk, and where would it only blur accountability?",
  },
  {
    id: "discovery-b-fed51-extended-republic",
    topic: "Decisions",
    title:
      "Multiply competing interests to curb majority overreach, with clear limits",
    body: "Guarding minorities against a united majority cannot safely rely on hereditary rulers independent of society, Publius argued, because unaccountable power can side with an unjust majority or oppress everyone. Instead, Federalist No. 51 favors an extended federal republic with so many competing interests and sects that an unjust majority coalition rarely unites, contrasting that scale with small states like Rhode Island. Our editorial caveat is that multiplying competing interests alone does not guarantee equal political participation or equal rights. That is a limit on applying the argument, not a claim that scale proves fairness.",
    prompt:
      "How does broadening the range of stakeholders change a decision, and what blind spots remain?",
  },

  // Deck B3 — John Dewey: How We Think (1910)
  {
    id: "discovery-b-dewey-reflective-thread",
    topic: "Learning",
    title: "Distinguish a loose stream of ideas from reflective consequence",
    body: "In chapter one of How We Think, John Dewey distinguishes casual daydreaming and unexamined beliefs from reflective thought. Random thoughts pass through the mind as a loose sequence, whereas reflection builds a consecutive chain where each step grows from prior grounds and tests what follows. Accepting that the earth is flat without inspecting evidence counts as belief, not reflection. Our editorial application is writing down why a claim follows before acting on it. Dewey adds an important nuance: coherent imaginative storytelling is not scientific proof, yet it often prepares minds for disciplined inquiry.",
    prompt:
      "Which belief you act on daily have you held without ever inspecting its supporting grounds?",
  },
  {
    id: "discovery-b-dewey-suspended-judgment",
    topic: "Learning",
    title: "Endure mental doubt before accepting the first plausible answer",
    body: "Dewey explains in chapter one that thinking begins in a concrete perplexity, not from an abstract command to think harder. Faced with doubt, past analogous experience suggests a possible way out. Uncritical thinking grabs that first plausible suggestion to end discomfort quickly. Reflective learning requires suspending judgment while hunting for additional evidence that supports or refutes the idea, even though suspense feels uneasy. Our editorial application is listing one test that could disprove your favorite explanation. Dewey notes a clear limit too: without relevant prior experience, urging someone to think remains futile.",
    prompt:
      "What uneasy question are you tempted to close prematurely with the first neat explanation?",
  },
  {
    id: "discovery-b-dewey-five-steps",
    topic: "Learning",
    title: "Five logical phases connect everyday puzzles to real experiments",
    body: "In chapter six, Dewey analyzes three cases—catching a one o'clock appointment across Manhattan, guessing why a ferryboat carries a horizontal white pole, and testing why soapy tumblers form outward then inward bubbles—to outline five logical phases of reflection. Inquiry moves from felt difficulty and defining the problem to suggesting solutions, reasoning out their bearings, and testing by observation or experiment, such as placing ice on a warm glass. Our editorial reminder preserves Dewey's own caveat: steps one and two often fuse, so real inquiry is flexible judgment rather than a rigid five-box script.",
    prompt:
      "In your last tricky problem, which of Dewey's phases did you rush past too quickly?",
  },
  {
    id: "discovery-b-dewey-concrete-familiar",
    topic: "Learning",
    title:
      "Concrete means directly familiar, not merely something you can touch",
    body: "Teachers often repeat the slogan to move from concrete to abstract, yet Dewey warns in chapter ten that misreading it as moving from physical objects to thought produces mindless drill at one end and empty theory at the other. Concrete means a meaning grasped directly without translation—like table for a child, taxes for adults, or atom for a practicing physicist—whereas abstract terms require bridging back to familiar experience. Our editorial takeaway is calibrating explanations to a learner's actual background. The boundary: familiarity shifts with growth and can still conceal unexamined puzzles.",
    prompt:
      "Which technical term feels obvious to you now but still needs a familiar bridge for newcomers?",
  },
  {
    id: "discovery-b-dewey-signs-and-facts",
    topic: "Learning",
    title:
      "Intentional words anchor ideas, while scattered facts alone cannot teach",
    body: "Dewey argues in chapter thirteen that language is neither identical to thought nor mere ornament: intentional signs let learners summon and combine meanings on demand without waiting for natural cues like rain clouds. Yet chapter fourteen warns against the opposite mistake of treating bare observation or isolated facts as educational ends in themselves. Facts only train the mind when organized around a question they help resolve. Our editorial application pairs plain naming with active problems. The limit runs both ways: memorizing empty vocabulary without experience fails just as badly as collecting unorganized observations.",
    prompt:
      "Where are you gathering isolated facts or definitions without a live question to connect them?",
  },

  // Deck B4 — Edgar Allan Poe: The Philosophy of Composition (1846)
  {
    id: "discovery-b-poe-denouement-first",
    topic: "Creativity",
    title: "Work out the ending before shaping the opening scenes",
    body: "Opening his 1846 essay with Charles Dickens's remark about William Godwin drafting Caleb Williams backward, Edgar Allan Poe argues that any effective plot should be elaborated to its denouement before writing begins. Keeping the final effect in view lets every incident and shift in tone feel causal rather than stitched together page by page. Poe challenges authors who pretend poems arrive purely through fine frenzy while hiding discarded drafts. Our editorial application is sketching an essay's destination before polishing its hook. The creative limit: exploratory drafting can still discover better endings midway.",
    prompt:
      "How might your current draft tighten if you defined its closing impression before revising the start?",
  },
  {
    id: "discovery-b-poe-single-sitting",
    topic: "Creativity",
    title: "Choose a length your audience can hold in one sitting",
    body: "Poe contends that intense poetic elevation is brief by psychological necessity, so long epics like Paradise Lost break into alternating peaks and prose-like valleys, losing unity of impression. He sets a single sitting as the proper boundary for a poem, selecting roughly one hundred lines for The Raven—which finished at 108—while allowing that prose narratives like Robinson Crusoe can profitably exceed that span without seeking the same unity. Our editorial application is matching a piece's scope to its intended attention window. The clear limit: Poe states a personal aesthetic theory, not an empirical law.",
    prompt:
      "Where is extra length diluting the single impression a short explanation or story needs?",
  },
  {
    id: "discovery-b-poe-varied-refrain",
    topic: "Creativity",
    title: "Hold one motif steady while changing the question around it",
    body: "Seeking a structural pivot for The Raven, Poe notes that ordinary refrains repeat both sound and meaning, quickly turning flat. He chose to keep one short word fixed—Nevermore, built on resonant long-o and r sounds—while constantly varying the speaker's questions so each repetition landed with darker weight. Assigning the word to a non-reasoning raven rather than a parrot preserved both realism and melancholy tone. Our editorial application is reusing a simple recurring frame across escalating examples. The boundary is immediate: repetition without shifting context feels mechanical rather than cumulative.",
    prompt:
      "What recurring question or phrase in a presentation could gain force as the context deepens?",
  },
  {
    id: "discovery-b-poe-contrast-turn",
    topic: "Creativity",
    title: "Stage deliberate contrast before turning toward the emotional peak",
    body: "To sharpen the final impression of The Raven, Poe describes pairing opposites throughout the scene: a tempestuous midnight outside a quiet lamp-lit chamber, dark plumage perched on a white bust of Pallas, and a playfully eccentric bird entrance that briefly makes the bereaved student smile. Only after that near-comic beat does Poe drop the fantastic tone into stark seriousness, preparing the reader's mind for the climax. Our editorial application is using brief tonal contrast to reset attention before a key point. The limit: sharp pivots break trust if the shift feels forced.",
    prompt:
      "Where could a quieter setup or lighter opening make your main turning point land harder?",
  },
  {
    id: "discovery-b-poe-undercurrent-and-caveat",
    topic: "Creativity",
    title:
      "Add an understated undercurrent—and read Poe's blueprint skeptically",
    body: "Poe writes that a purely literal account of a student questioning an escaped raven feels bare without complexity and an understated undercurrent of meaning. He describes adding two closing stanzas that introduce metaphor, so the bird becomes emblematic of sorrowful remembrance without making the poem a moral lecture. Our editorial caution concerns retrospective self-report: Poe presents composition as a calculated process, but a later explanation need not record every draft or decision as it happened. The essay can illuminate his stated craft principles without our treating it as a complete diary of composition.",
    prompt:
      "When you read a creator's retrospective breakdown, what clues show tidy hindsight versus messy drafting?",
  },

  // Deck B5 — W3C TAG: Architecture of the World Wide Web, Volume One (2004)
  {
    id: "discovery-b-webarch-uri-aliases",
    topic: "Technology",
    title: "Give one resource one canonical address to protect link value",
    body: "In Architecture of the World Wide Web, the W3C Technical Architecture Group warns against two naming mistakes. Assigning one URI to two different resources—such as a film and a forum about it—causes collision ambiguity. Conversely, handing out arbitrary URI aliases for the same resource splits incoming links across separate addresses, weakening the network neighborhood around it. Owners should avoid unnecessary aliases and redirect legacy paths to one canonical URI. Our editorial application is normalizing shared links early in a project. The practical limit: migrations still require temporary aliases bridged with server redirects.",
    prompt:
      "Where do duplicate URLs or competing identifiers split references to the same document in your tools?",
  },
  {
    id: "discovery-b-webarch-uri-opacity",
    topic: "Technology",
    title: "Trust response metadata instead of guessing from a URL string",
    body: "Section 2.5 of W3C's Web Architecture cautions software agents against inferring a resource's format or meaning merely by inspecting characters in its URI. Ending an address with .html does not guarantee an HTTP server returns text/html; servers can legally serve PNG or another format, and decoupling names from formats lets content evolve without breaking links. Exceptions exist only when specifications license an inference, such as mailto identifying an email address. Our editorial caveat balances this principle: readable slugs still help human visitors orient themselves, even though programs should rely on HTTP headers.",
    prompt:
      "Where might code you maintain guess file types or behavior from path names instead of explicit metadata?",
  },
  {
    id: "discovery-b-webarch-safe-interactions",
    topic: "Technology",
    title:
      "Keep read-only lookups separate from actions that create obligations",
    body: "W3C Web Architecture distinguishes safe interactions by whether they incur an obligation beyond the interaction. Retrieving weather information is safe in its example. Booking tickets is unsafe: it may change a resource and hold the user responsible for consequences. Unsafe does not mean malicious or unencrypted. The distinction is not simply GET versus POST; W3C explicitly allows otherwise safe operations through POST when appropriate. Our application is to keep ordinary retrieval links separate from actions that commit the user to something. A method name alone is not proof of what an implementation does.",
    prompt:
      "Could following an ordinary link or refreshing a page in your app accidentally trigger a state change?",
  },
  {
    id: "discovery-b-webarch-uri-persistence",
    topic: "Technology",
    title: "Durable links rely on human stewardship, not URL syntax",
    body: "In section 3.5.1, W3C defines URI persistence as the commitment that an identifier continues referring consistently to its resource over time. Crucially, no URI scheme automatically makes links durable; persistence is a social policy backed by technical tools such as HTTP 3xx redirects when locations reorganize. Publishing consistent representations builds reader and developer trust across decades. Our editorial application is avoiding ephemeral dates or internal framework names in public URLs. The honest limit: even disciplined redirect policies break when organizations lapse, domains change hands, or funding for archives ends.",
    prompt:
      "Which public URLs in your project would break if you renamed an internal folder or tool tomorrow?",
  },
  {
    id: "discovery-b-webarch-orthogonal-errors",
    topic: "Technology",
    title: "Keep Web layers independent and make error recovery visible",
    body: "W3C's Web Architecture highlights orthogonality: separating identifiers, protocols, and formats let PNG and SVG arrive without rewriting HTTP or URIs, while separating content from presentation helps pages reach desktops, phones, and speech synthesizers. In section 5.3, W3C also distinguishes silent error correction—like retransmitting dropped network packets—from error recovery that changes outcomes, warning that silently guessing without user consent stops acting on the user's behalf. Our editorial limit notes a real tradeoff: strict fail-fast rules like XML's enforce clean syntax yet can frustrate ordinary readers compared with forgiving HTML error handling.",
    prompt:
      "Where should software silently retry a transient glitch versus pause and surface a clear recovery choice?",
  },
];

export const releaseBStories: readonly Story[] = [
  {
    id: "story-release-b-wright-flyer",
    title: "1903 Wright Flyer",
    subtitle:
      "How four years of wind-tunnel tests and control trials solved powered flight",
    author: "Smithsonian National Air and Space Museum",
    kind: "article",
    sourceUrl:
      "https://airandspace.si.edu/collection-objects/1903-wright-flyer/nasm_A19610048000",
    topic: "History",
    accent: "#3B5B3B",
    ideaIds: [
      "discovery-b-wright-control-first",
      "discovery-b-wright-wind-tunnel",
      "discovery-b-wright-rotary-wings",
      "discovery-b-wright-december-flights",
      "discovery-b-wright-ground-gust",
    ],
    summary:
      "Follow the Smithsonian's record of the 1903 Wright Flyer from wing-warping kite tests and homemade wind-tunnel balances to sideways-wing propellers, four Kitty Hawk flights, and post-flight preservation.",
  },
  {
    id: "story-release-b-federalist-51",
    title: "The Federalist No. 51",
    subtitle:
      "Designing institutions that stay balanced when people are not angels",
    author:
      "Publius (Library of Congress: Alexander Hamilton or James Madison)",
    kind: "article",
    sourceUrl: "https://guides.loc.gov/federalist-papers/text-51-60",
    topic: "Decisions",
    accent: "#6D3B47",
    ideaIds: [
      "discovery-b-fed51-interior-structure",
      "discovery-b-fed51-counteracting-ambition",
      "discovery-b-fed51-unequal-branches",
      "discovery-b-fed51-compound-republic",
      "discovery-b-fed51-extended-republic",
    ],
    summary:
      "Examine five institutional design ideas from Federalist No. 51—interior structure, counteracting ambition, asymmetric safeguards, federal layering, and extended pluralism—alongside their historical and practical limits.",
  },
  {
    id: "story-release-b-dewey-how-we-think",
    title: "How We Think",
    subtitle:
      "Turning confusion into tested understanding through reflective inquiry",
    author: "John Dewey",
    kind: "book",
    sourceUrl: "https://en.wikisource.org/wiki/How_We_Think",
    topic: "Learning",
    accent: "#2A5769",
    ideaIds: [
      "discovery-b-dewey-reflective-thread",
      "discovery-b-dewey-suspended-judgment",
      "discovery-b-dewey-five-steps",
      "discovery-b-dewey-concrete-familiar",
      "discovery-b-dewey-signs-and-facts",
    ],
    summary:
      "Trace five pillars of John Dewey's 1910 book on learning: reflective chains, enduring doubt, the five phases of inquiry, familiarity as concreteness, and balancing language with organized facts.",
  },
  {
    id: "story-release-b-poe-composition",
    title: "The Philosophy of Composition",
    subtitle:
      "Edgar Allan Poe's case for designing a creative work backward from its effect",
    author: "Edgar Allan Poe",
    kind: "article",
    sourceUrl: "https://www.eapoe.org/works/essays/philcomp.htm",
    topic: "Creativity",
    accent: "#4E3D6B",
    ideaIds: [
      "discovery-b-poe-denouement-first",
      "discovery-b-poe-single-sitting",
      "discovery-b-poe-varied-refrain",
      "discovery-b-poe-contrast-turn",
      "discovery-b-poe-undercurrent-and-caveat",
    ],
    summary:
      "Explore Edgar Allan Poe's 1846 craft essay on writing The Raven—starting from the ending, bounding length to one sitting, reframing a single refrain, staging contrast, and reading retrospective process accounts critically.",
  },
  {
    id: "story-release-b-w3c-webarch",
    title: "Architecture of the World Wide Web",
    subtitle:
      "How URIs, safe requests, and orthogonal layers keep the Web resilient",
    author: "W3C Technical Architecture Group (TAG)",
    kind: "article",
    sourceUrl: "https://www.w3.org/TR/webarch/",
    topic: "Technology",
    accent: "#7A4E1D",
    ideaIds: [
      "discovery-b-webarch-uri-aliases",
      "discovery-b-webarch-uri-opacity",
      "discovery-b-webarch-safe-interactions",
      "discovery-b-webarch-uri-persistence",
      "discovery-b-webarch-orthogonal-errors",
    ],
    summary:
      "Walk through five core principles from W3C's 2004 Web Architecture Recommendation: canonical URIs, opaque addresses, safe versus state-changing requests, link stewardship, and orthogonal layers with transparent error recovery.",
  },
];

export const releaseBChecks: readonly ComprehensionCheck[] = [
  // Deck B1 checks (positions: a, c, b, a, c)
  {
    id: "check-b-wright-control-first",
    ideaId: "discovery-b-wright-control-first",
    takeaway:
      "Aerodynamic wing warping gave the Wrights a scalable control method they could prove on a kite before adding an engine.",
    prompt:
      "Why did the Wrights favor aerodynamic wing warping over shifting the pilot's body weight?",
    options: [
      {
        id: "a",
        label: "Differential wing lift could scale to larger aircraft.",
      },
      {
        id: "b",
        label: "Twisting wingtips solved every early lift-table error.",
      },
      {
        id: "c",
        label: "Shifting body weight required a heavy gasoline engine.",
      },
    ],
    correctOptionId: "a",
    explanation:
      "Aerodynamic banking through twisted wingtips scaled with aircraft size, whereas shifting body weight could not control larger machines. Even so, working control did not solve the lift shortfalls of their 1900 and 1901 gliders.",
    sourceLabel:
      "Smithsonian National Air and Space Museum, 1903 Wright Flyer (A19610048000); 1899 kite and control notes",
    sourceUrl:
      "https://airandspace.si.edu/collection-objects/1903-wright-flyer/nasm_A19610048000",
  },
  {
    id: "check-b-wright-wind-tunnel",
    ideaId: "discovery-b-wright-wind-tunnel",
    takeaway:
      "When field trials disagreed with published tables, direct wind-tunnel measurements let the Wrights redesign their wings.",
    prompt:
      "What prompted Wilbur and Orville Wright to build a small wind tunnel in autumn 1901?",
    options: [
      {
        id: "a",
        label:
          "The U.S. Weather Bureau banned outdoor glider tests on Kitty Hawk beaches after 1901.",
      },
      {
        id: "b",
        label:
          "They wanted to test the durability of their 12-horsepower aluminum engine indoors first.",
      },
      {
        id: "c",
        label:
          "Their 1900 and 1901 gliders produced far less lift than prior published data predicted.",
      },
    ],
    correctOptionId: "c",
    explanation:
      "Repeated lift shortfalls led the Wrights to distrust earlier aerodynamic tables and measure lift and drag coefficients directly on model wings. Those measurements and a movable vertical tail enabled 700 to 1,000 controlled glides in 1902.",
    sourceLabel:
      "Smithsonian National Air and Space Museum, 1903 Wright Flyer (A19610048000); 1901 wind-tunnel and 1902 glider record",
    sourceUrl:
      "https://airandspace.si.edu/collection-objects/1903-wright-flyer/nasm_A19610048000",
  },
  {
    id: "check-b-wright-rotary-wings",
    ideaId: "discovery-b-wright-rotary-wings",
    takeaway:
      "Modeling propeller blades as sideways rotating wings turned measured airfoil theory into efficient forward thrust.",
    prompt:
      "According to the Smithsonian record, what made the 1903 Wright Flyer's propellers especially innovative?",
    options: [
      {
        id: "a",
        label:
          "They spun directly off the engine crankshaft without needing any chains or sprockets.",
      },
      {
        id: "b",
        label:
          "They treated blades as sideways airfoils producing forward lift.",
      },
      {
        id: "c",
        label:
          "They copied existing marine ship screws so the brothers avoided aerodynamic testing.",
      },
    ],
    correctOptionId: "b",
    explanation:
      "The Wrights conceived propellers as rotary wings turned sideways to generate horizontal aerodynamic thrust, driven via chain and sprocket from their 12-horsepower engine. Transmission problems still delayed flights into December.",
    sourceLabel:
      "Smithsonian National Air and Space Museum, 1903 Wright Flyer (A19610048000); 1903 propulsion description",
    sourceUrl:
      "https://airandspace.si.edu/collection-objects/1903-wright-flyer/nasm_A19610048000",
  },
  {
    id: "check-b-wright-december-flights",
    ideaId: "discovery-b-wright-december-flights",
    takeaway:
      "December 17, 1903 proved powered controlled flight worked, while practical endurance required two later aircraft designs.",
    prompt:
      "What did the four flights on December 17, 1903 establish compared with the 1905 Flyer?",
    options: [
      {
        id: "a",
        label:
          "They proved powered flight worked, while 1904-1905 versions made it practical.",
      },
      {
        id: "b",
        label:
          "Orville's 12-second flight already flew a 39.2-kilometer circuit.",
      },
      {
        id: "c",
        label:
          "Wilbur's December 14 flight worked, leaving December 17 for shows.",
      },
    ],
    correctOptionId: "a",
    explanation:
      "Wilbur's December 14 attempt failed with minor damage. On December 17 the flights grew from 12 seconds over 120 feet to 59 seconds over 852 feet (about 260 meters). They demonstrated feasibility; a refined Flyer made a roughly 39-minute flight in 1905.",
    sourceLabel:
      "Smithsonian National Air and Space Museum, 1903 Wright Flyer (A19610048000); December 1903 and 1905 flight history",
    sourceUrl:
      "https://airandspace.si.edu/collection-objects/1903-wright-flyer/nasm_A19610048000",
  },
  {
    id: "check-b-wright-ground-gust",
    ideaId: "discovery-b-wright-ground-gust",
    takeaway:
      "A ground wind gust ended the 1903 Flyer's flying career immediately, and museum display reflects careful later conservation.",
    prompt:
      "Why did the original 1903 Wright Flyer never make another flight after December 17, 1903?",
    options: [
      {
        id: "a",
        label:
          "Orville donated the undamaged machine to the Smithsonian Institution before leaving Kitty Hawk.",
      },
      {
        id: "b",
        label:
          "Its 12-horsepower aluminum engine cracked in midair during Wilbur's fourth flight.",
      },
      {
        id: "c",
        label:
          "A wind gust overturned and severely damaged it on the beach right after the fourth flight.",
      },
    ],
    correctOptionId: "c",
    explanation:
      "While onlookers discussed the 59-second flight, a gust tumbled the parked aircraft across the sand. It stayed crated in Dayton for over a decade, endured the 1913 flood, and received replacement muslin in 1927 and 1985.",
    sourceLabel:
      "Smithsonian National Air and Space Museum, 1903 Wright Flyer (A19610048000); post-flight and conservation record",
    sourceUrl:
      "https://airandspace.si.edu/collection-objects/1903-wright-flyer/nasm_A19610048000",
  },

  // Deck B2 checks (positions: b, a, c, b, a)
  {
    id: "check-b-fed51-interior-structure",
    ideaId: "discovery-b-fed51-interior-structure",
    takeaway:
      "Lasting separation of powers depends on independent selection and pay, with practical exceptions such as judicial tenure.",
    prompt:
      "Why does Federalist No. 51 allow a deviation from strict separate-election purity for the judiciary?",
    options: [
      {
        id: "a",
        label:
          "Because judges are expected to depend on annual legislative votes for their salaries and tenure.",
      },
      {
        id: "b",
        label:
          "Specialized qualifications matter, and permanent tenure breaks dependence on the appointer.",
      },
      {
        id: "c",
        label:
          "Written parchment rules alone prevent every court encroachment.",
      },
    ],
    correctOptionId: "b",
    explanation:
      "Publius argues that independent wills generally require separate selection and protected salaries, yet notes two judicial exceptions: specialized qualifications guide how judges are chosen, and permanent tenure soon removes dependence on whoever appointed them.",
    sourceLabel:
      "Publius (Library of Congress: Alexander Hamilton or James Madison), The Federalist No. 51 (New York Packet, Feb. 8, 1788); opening paragraphs",
    sourceUrl: "https://guides.loc.gov/federalist-papers/text-51-60",
  },
  {
    id: "check-b-fed51-counteracting-ambition",
    ideaId: "discovery-b-fed51-counteracting-ambition",
    takeaway:
      "Federalist No. 51 treats public accountability as primary and competing institutional incentives as vital auxiliary safeguards.",
    prompt:
      "How does Federalist No. 51 relate dependence on the people to internal checks between branches?",
    options: [
      {
        id: "a",
        label:
          "Public dependence is primary; internal checks act as auxiliary precautions.",
      },
      {
        id: "b",
        label:
          "Internal rivalry replaces voter accountability so officeholders never need to answer to the public.",
      },
      {
        id: "c",
        label:
          "Neither safeguard is needed once officials promise to put public virtue ahead of personal ambition.",
      },
    ],
    correctOptionId: "a",
    explanation:
      "Publius explicitly calls dependence on the people the primary control while arguing that experience proves the need for auxiliary precautions linking personal motives to constitutional roles. Noodlepip notes gridlock as a practical tradeoff.",
    sourceLabel:
      "Publius (Library of Congress: Alexander Hamilton or James Madison), The Federalist No. 51 (1788); auxiliary precautions; gridlock note is editorial",
    sourceUrl: "https://guides.loc.gov/federalist-papers/text-51-60",
  },
  {
    id: "check-b-fed51-unequal-branches",
    ideaId: "discovery-b-fed51-unequal-branches",
    takeaway:
      "Because republican legislatures naturally predominate, Federalist No. 51 splits the legislature and prefers a qualified executive veto.",
    prompt:
      "Why does Federalist No. 51 hesitate to arm the executive with an absolute veto over the legislature?",
    options: [
      {
        id: "a",
        label:
          "The executive naturally dominates legislatures and needs no defense.",
      },
      {
        id: "b",
        label:
          "Splitting the legislature into two chambers removes executive weakness.",
      },
      {
        id: "c",
        label:
          "It might go unused in routine disputes yet be abused during extraordinary crises.",
      },
    ],
    correctOptionId: "c",
    explanation:
      "Publius warns that an absolute negative could be neither fully safe nor sufficient—too hesitant on ordinary occasions and perfidiously abused on extraordinary ones—while legislative predominance calls for separate chambers with distinct election modes.",
    sourceLabel:
      "Publius (Library of Congress: Alexander Hamilton or James Madison), The Federalist No. 51 (1788); legislative predominance and executive defense",
    sourceUrl: "https://guides.loc.gov/federalist-papers/text-51-60",
  },
  {
    id: "check-b-fed51-compound-republic",
    ideaId: "discovery-b-fed51-compound-republic",
    takeaway:
      "Federalism and branch separation form a double security, though layered checks can also slow coordination and blur ownership.",
    prompt:
      "What creates the double security described in Federalist No. 51's account of a compound republic?",
    options: [
      {
        id: "a",
        label: "Concentrating power in one assembly with two unanimous votes.",
      },
      {
        id: "b",
        label:
          "Splitting power between national and state governments, then subdividing each into branches.",
      },
      {
        id: "c",
        label:
          "Letting state courts appoint federal legislators during deadlocks.",
      },
    ],
    correctOptionId: "b",
    explanation:
      "In a compound republic, surrendered authority is divided first between two distinct governments and then subdivided within each into separate departments so institutions check both each other and themselves.",
    sourceLabel:
      "Publius (Library of Congress: Alexander Hamilton or James Madison), The Federalist No. 51 (1788); first federal-system consideration",
    sourceUrl: "https://guides.loc.gov/federalist-papers/text-51-60",
  },
  {
    id: "check-b-fed51-extended-republic",
    ideaId: "discovery-b-fed51-extended-republic",
    takeaway:
      "Multiplying rival interests makes unjust majorities harder to unite, though the 1788 framework left major populations excluded.",
    prompt:
      "Why does Federalist No. 51 favor an extended federal republic over a hereditary ruler for protecting minorities?",
    options: [
      {
        id: "a",
        label:
          "Many competing interests hinder unjust coalitions, whereas unaccountable rulers can oppress anyone.",
      },
      {
        id: "b",
        label:
          "Large territory guarantees that every resident—including excluded groups—automatically gains equal rights.",
      },
      {
        id: "c",
        label:
          "Small single-state republics have too many competing factions to ever pass unfair majority laws.",
      },
    ],
    correctOptionId: "a",
    explanation:
      "Publius argues an independent hereditary will can side with an unjust majority or turn against both parties, whereas multiplying interests and sects hinders unjust coalitions. Our editorial caveat is that scale and competing interests alone do not guarantee equal participation or rights.",
    sourceLabel:
      "Publius (Library of Congress: Alexander Hamilton or James Madison), The Federalist No. 51 (1788); second federal-system consideration; equal-participation caveat is editorial",
    sourceUrl: "https://guides.loc.gov/federalist-papers/text-51-60",
  },

  // Deck B3 checks (positions: c, b, a, c, b)
  {
    id: "check-b-dewey-reflective-thread",
    ideaId: "discovery-b-dewey-reflective-thread",
    takeaway:
      "Reflective thought links ideas consecutively to examine the grounds of a belief rather than letting impressions drift.",
    prompt:
      "What distinguishes reflective thought from casual daydreaming in chapter one of How We Think?",
    options: [
      {
        id: "a",
        label: "It bans imagination so stories can never prepare inquiry.",
      },
      {
        id: "b",
        label: "It holds beliefs firmly without inspecting their grounds.",
      },
      {
        id: "c",
        label:
          "Each step grows consecutively from earlier grounds to test whether a belief is warranted.",
      },
    ],
    correctOptionId: "c",
    explanation:
      "Dewey contrasts loose mental sequences and unexamined assumptions with a consecutive chain that inspects grounds for belief. He still recognizes that coherent imaginative stories can precede and support disciplined thinking.",
    sourceLabel:
      "John Dewey, How We Think (1910), chapter I, section 1 (Varied Senses of the Term)",
    sourceUrl: "https://en.wikisource.org/wiki/How_We_Think/Chapter_1",
  },
  {
    id: "check-b-dewey-suspended-judgment",
    ideaId: "discovery-b-dewey-suspended-judgment",
    takeaway:
      "Good inquiry tolerates temporary uncertainty to test suggestions against new evidence, drawing on relevant prior experience.",
    prompt:
      "In Dewey's chapter one summary, why is reflective thinking often uncomfortable compared with uncritical thinking?",
    options: [
      {
        id: "a",
        label:
          "Because reflective thinking works best when the thinker has zero prior analogous experience.",
      },
      {
        id: "b",
        label:
          "It holds judgment in suspense to hunt for evidence instead of grabbing the first neat answer.",
      },
      {
        id: "c",
        label:
          "Because reflective thinking forbids forming any tentative suggestion until all data are complete.",
      },
    ],
    correctOptionId: "b",
    explanation:
      "Accepting the first plausible idea ends mental uneasiness quickly, whereas reflection requires enduring doubt while testing suggestions with new evidence. Dewey also notes that analogous prior experience is essential for generating helpful suggestions.",
    sourceLabel:
      "John Dewey, How We Think (1910), chapter I, section 4 (Summary)",
    sourceUrl: "https://en.wikisource.org/wiki/How_We_Think/Chapter_1",
  },
  {
    id: "check-b-dewey-five-steps",
    ideaId: "discovery-b-dewey-five-steps",
    takeaway:
      "Dewey's five phases describe the logic of solving problems from everyday commutes to simple experiments, not a rigid script.",
    prompt:
      "How does Dewey illustrate the fifth phase—testing a suggestion by experiment—in his soapy-tumblers example?",
    options: [
      {
        id: "a",
        label:
          "Shaking cups to trap cool air and adding ice to see whether bubbles reverse.",
      },
      {
        id: "b",
        label:
          "Memorizing textbook gas laws without inspecting how actual soapy tumblers behave on the plate.",
      },
      {
        id: "c",
        label:
          "Assuming the first explanation about trapped air must be right because it sounds plausible.",
      },
    ],
    correctOptionId: "a",
    explanation:
      "Dewey's dishwashing case tests both parts of the inference deliberately—varying how tumblers trap outside air and placing ice on top to confirm cooling pulls bubbles inward—while noting that earlier phases often blend together.",
    sourceLabel:
      "John Dewey, How We Think (1910), chapter VI (The Analysis of a Complete Act of Thought)",
    sourceUrl: "https://en.wikisource.org/wiki/How_We_Think/Chapter_6",
  },
  {
    id: "check-b-dewey-concrete-familiar",
    ideaId: "discovery-b-dewey-concrete-familiar",
    takeaway:
      "What feels concrete depends on a learner's familiar experience, not simply whether an item can be held in hand.",
    prompt:
      "Why does Dewey say concepts like atom and molecule can be concrete to a physicist yet abstract to a beginner?",
    options: [
      {
        id: "a",
        label:
          "Because atoms are large physical objects that physicists inspect directly with bare eyes.",
      },
      {
        id: "b",
        label:
          "Because beginners should avoid thinking whenever they handle physical materials in class.",
      },
      {
        id: "c",
        label:
          "Specialists grasp those meanings directly, while novices must translate via familiar anchors.",
      },
    ],
    correctOptionId: "c",
    explanation:
      "In chapter ten, Dewey defines concrete relative to intellectual familiarity: terms grasped directly without slow translation are concrete for that learner, whereas abstract terms require bridging through more familiar experiences.",
    sourceLabel:
      "John Dewey, How We Think (1910), chapter X (Concrete and Abstract Thinking)",
    sourceUrl: "https://en.wikisource.org/wiki/How_We_Think/Chapter_10",
  },
  {
    id: "check-b-dewey-signs-and-facts",
    ideaId: "discovery-b-dewey-signs-and-facts",
    takeaway:
      "Intentional language anchors meanings we can summon at will, while observations educate only when tied to a live problem.",
    prompt:
      "According to Dewey's chapters thirteen and fourteen, why do both bare words and bare facts fail on their own?",
    options: [
      {
        id: "a",
        label:
          "Because language is merely decorative clothing that plays no active role in thinking.",
      },
      {
        id: "b",
        label:
          "Detached words become empty drills, while scattered observations lack an organizing question.",
      },
      {
        id: "c",
        label:
          "Because learners must wait for physical events like rain clouds before thinking about a topic.",
      },
    ],
    correctOptionId: "b",
    explanation:
      "Dewey argues that intentional signs are vital tools for fixing and summoning meanings, yet detached verbalism produces barren words, while treating raw observation as an end in itself dumps isolated scraps without inquiry.",
    sourceLabel:
      "John Dewey, How We Think (1910), chapter XIII, section 1, and chapter XIV, section 1",
    sourceUrl: "https://en.wikisource.org/wiki/How_We_Think/Chapter_13",
  },

  // Deck B4 checks (positions: b, c, a, b, c)
  {
    id: "check-b-poe-denouement-first",
    ideaId: "discovery-b-poe-denouement-first",
    takeaway:
      "Planning backward from a chosen ending helps align plot and tone, though exploratory drafting remains a valid alternative.",
    prompt:
      "Why does Poe say every effective plot should be elaborated to its denouement before drafting?",
    options: [
      {
        id: "a",
        label:
          "Because authors should hide all revisions so readers believe poems come from sudden intuition.",
      },
      {
        id: "b",
        label:
          "Keeping the ending in view lets incidents and tone build causation.",
      },
      {
        id: "c",
        label:
          "Because Charles Dickens proved that every novel must literally write volume two before volume one.",
      },
    ],
    correctOptionId: "b",
    explanation:
      "Poe argues that holding the denouement in mind gives events and tone a unified air of consequence, while pushing back on the vanity of claiming fine frenzy. Note that Poe doubts Godwin literally drafted every chapter backward.",
    sourceLabel:
      "Edgar Allan Poe, The Philosophy of Composition (Graham's Magazine, April 1846); opening argument",
    sourceUrl: "https://www.eapoe.org/works/essays/philcomp.htm",
  },
  {
    id: "check-b-poe-single-sitting",
    ideaId: "discovery-b-poe-single-sitting",
    takeaway:
      "Poe links poetic brevity to preserving one uninterrupted impression, while allowing prose narratives different scope.",
    prompt:
      "How does Poe contrast a poem's length limit with a prose work like Robinson Crusoe?",
    options: [
      {
        id: "a",
        label: "Prose books must stay under 108 lines to hold focus.",
      },
      {
        id: "b",
        label: "Long epics like Paradise Lost keep peak intensity throughout.",
      },
      {
        id: "c",
        label:
          "Poems need a single sitting for unity of effect, whereas some prose can profitably run longer.",
      },
    ],
    correctOptionId: "c",
    explanation:
      "Poe claims intense poetic elevation cannot last past one sitting—treating half of Paradise Lost as essentially prose—while noting that certain prose narratives like Robinson Crusoe do not require that unity and can exceed one sitting.",
    sourceLabel:
      "Edgar Allan Poe, The Philosophy of Composition (April 1846); length and single-sitting discussion",
    sourceUrl: "https://www.eapoe.org/works/essays/philcomp.htm",
  },
  {
    id: "check-b-poe-varied-refrain",
    ideaId: "discovery-b-poe-varied-refrain",
    takeaway:
      "Keeping one brief word fixed while escalating the surrounding questions turns repetition into mounting drama.",
    prompt:
      "Why did Poe choose a non-reasoning raven instead of a human speaker or a parrot for the refrain?",
    options: [
      {
        id: "a",
        label:
          "A bird made rote repetition plausible while fitting the poem's melancholy tone.",
      },
      {
        id: "b",
        label:
          "A raven could invent brand-new closing sentences for every stanza without repeating sounds.",
      },
      {
        id: "c",
        label:
          "Parrots were incapable of speech, leaving ravens as the only vocal birds available in fiction.",
      },
    ],
    correctOptionId: "a",
    explanation:
      "Poe reasoned that monotonous one-word repetition clashed with a reasoning human speaker; a parrot came to mind first as a vocal non-reasoning bird, then gave way to a raven as far better suited to the melancholy tone.",
    sourceLabel:
      "Edgar Allan Poe, The Philosophy of Composition (April 1846); refrain and raven selection",
    sourceUrl: "https://www.eapoe.org/works/essays/philcomp.htm",
  },
  {
    id: "check-b-poe-contrast-turn",
    ideaId: "discovery-b-poe-contrast-turn",
    takeaway:
      "Deliberate contrasts—including a brief comic beat before stark gravity—heighten an audience's readiness for a climax.",
    prompt:
      "Why does Poe give the raven a briefly fantastic, almost comical entrance midway through the poem?",
    options: [
      {
        id: "a",
        label:
          "To keep the ending lighthearted so the reader forgets the lover's grief completely.",
      },
      {
        id: "b",
        label:
          "To sharpen the abrupt turn into solemn gravity before the climax.",
      },
      {
        id: "c",
        label:
          "To avoid using any physical contrasts such as storm versus chamber or dark feathers versus marble.",
      },
    ],
    correctOptionId: "b",
    explanation:
      "Poe deliberately pairs physical and tonal contrasts—stormy night against calm room, dark plumage against white marble, and a briefly playful entrance—so dropping into profound seriousness intensifies the denouement.",
    sourceLabel:
      "Edgar Allan Poe, The Philosophy of Composition (April 1846); contrast and tonal shift",
    sourceUrl: "https://www.eapoe.org/works/essays/philcomp.htm",
  },
  {
    id: "check-b-poe-undercurrent-and-caveat",
    ideaId: "discovery-b-poe-undercurrent-and-caveat",
    takeaway:
      "Understated suggestion adds resonance to literal scenes, while retrospective craft essays should be read as theory rather than literal diaries.",
    prompt:
      "What do Poe's closing stanzas aim to add, and what editorial caution applies to his whole essay?",
    options: [
      {
        id: "a",
        label:
          "They turn an explicit moral lecture into the upper surface, proving Poe wrote from a literal diary.",
      },
      {
        id: "b",
        label:
          "They remove all metaphorical language so the poem stays strictly literal and historically exact.",
      },
      {
        id: "c",
        label:
          "They add a symbolic undercurrent; our caution is that a later account is not a drafting diary.",
      },
    ],
    correctOptionId: "c",
    explanation:
      "Poe describes an understated metaphorical undercurrent in the final two stanzas. Our caution is about retrospective self-report: a later explanation need not be a complete drafting log. That caution is our application, kept separate from Poe's own account.",
    sourceLabel:
      "Edgar Allan Poe, The Philosophy of Composition (April 1846); closing stanzas; retrospective-account caveat is editorial",
    sourceUrl: "https://www.eapoe.org/works/essays/philcomp.htm",
  },

  // Deck B5 checks (positions: a, b, c, a, b)
  {
    id: "check-b-webarch-uri-aliases",
    ideaId: "discovery-b-webarch-uri-aliases",
    takeaway:
      "Avoid splitting one resource across arbitrary URLs or overloading one URL for two things; redirect legacy aliases cleanly.",
    prompt:
      "Why does W3C Web Architecture advise against creating arbitrary URI aliases for the same resource?",
    options: [
      {
        id: "a",
        label:
          "Splitting links across separate addresses weakens the resource's network value.",
      },
      {
        id: "b",
        label: "HTTP forbids redirecting older URLs to canonical ones.",
      },
      {
        id: "c",
        label:
          "Different resources can never return the same representation without becoming URI aliases.",
      },
    ],
    correctOptionId: "a",
    explanation:
      "In section 2.3.1, W3C notes that splitting incoming links across duplicate URIs divides the resource's network neighborhood and loses second-order links. When aliases already exist, owners should use server-side redirects to relate them to a canonical URI.",
    sourceLabel:
      "W3C Technical Architecture Group, Architecture of the World Wide Web, Volume One (2004), sections 2.2.1 and 2.3.1",
    sourceUrl: "https://www.w3.org/TR/webarch/#uri-aliases",
  },
  {
    id: "check-b-webarch-uri-opacity",
    ideaId: "discovery-b-webarch-uri-opacity",
    takeaway:
      "Software agents should read HTTP metadata rather than guessing a resource's format from filename-like suffixes in a URI.",
    prompt:
      "Under W3C's URI opacity guideline, why shouldn't software assume a URL ending in .html always serves HTML?",
    options: [
      {
        id: "a",
        label:
          "Because HTTP bans publishers from ever placing dot extensions inside web addresses.",
      },
      {
        id: "b",
        label:
          "HTTP does not tie media types to path endings; servers communicate format via headers.",
      },
      {
        id: "c",
        label:
          "Because no URI scheme specification—not even mailto—ever authorizes any inference at all.",
      },
    ],
    correctOptionId: "b",
    explanation:
      "Section 2.5 explains that path strings do not constrain HTTP media types; a .html URI can legally return a PNG or evolve formats over time. Specific specs like mailto can license narrow inferences, and readable paths still help humans.",
    sourceLabel:
      "W3C Technical Architecture Group, Architecture of the World Wide Web, Volume One (2004), section 2.5",
    sourceUrl: "https://www.w3.org/TR/webarch/#uri-opacity",
  },
  {
    id: "check-b-webarch-safe-interactions",
    ideaId: "discovery-b-webarch-safe-interactions",
    takeaway:
      "Safe interactions incur no new obligation; unsafe interactions may change state and carry accountability. POST alone is not the distinction.",
    prompt:
      "What does unsafe mean in W3C Web Architecture's account of interaction?",
    options: [
      {
        id: "a",
        label:
          "The network connection lacks encryption and will automatically expose passwords to third parties.",
      },
      {
        id: "b",
        label:
          "Search engines and prefetching browsers are encouraged to trigger the action automatically.",
      },
      {
        id: "c",
        label:
          "The request can alter server state and create obligations for which the user is accountable.",
      },
    ],
    correctOptionId: "c",
    explanation:
      "Section 3.4 distinguishes obligation and accountability, not encryption. Unsafe interactions may change a resource; an otherwise safe operation can use POST. Lookups should not secretly commit a user to purchases or subscriptions.",
    sourceLabel:
      "W3C Technical Architecture Group, Architecture of the World Wide Web, Volume One (2004), section 3.4",
    sourceUrl: "https://www.w3.org/TR/webarch/#safe-interaction",
  },
  {
    id: "check-b-webarch-uri-persistence",
    ideaId: "discovery-b-webarch-uri-persistence",
    takeaway:
      "Long-lived URLs depend on a publisher's ongoing policy and HTTP redirects rather than any special URL scheme.",
    prompt:
      "What primarily determines whether a published URI remains persistent over time?",
    options: [
      {
        id: "a",
        label:
          "The URI owner's ongoing stewardship, supported by tools like HTTP 3xx redirects.",
      },
      {
        id: "b",
        label:
          "Picking a special URI scheme whose syntax automatically guarantees links never expire.",
      },
      {
        id: "c",
        label:
          "Freezing the underlying file bytes forever so representations can never be updated.",
      },
    ],
    correctOptionId: "a",
    explanation:
      "Section 3.5.1 stresses that URI persistence is a matter of policy and commitment by the URI owner—not a property of any URI scheme—supported by consistent representations and HTTP redirection. Organizational or domain lapses remain real limits.",
    sourceLabel:
      "W3C Technical Architecture Group, Architecture of the World Wide Web, Volume One (2004), section 3.5.1",
    sourceUrl: "https://www.w3.org/TR/webarch/#URI-persistence",
  },
  {
    id: "check-b-webarch-orthogonal-errors",
    ideaId: "discovery-b-webarch-orthogonal-errors",
    takeaway:
      "Independent Web specs let formats evolve freely, while error recovery that alters choices requires user awareness or consent.",
    prompt:
      "How does W3C Web Architecture distinguish silent error correction from user-visible error recovery?",
    options: [
      {
        id: "a",
        label:
          "Agents should silently guess past every malformed document without letting users know.",
      },
      {
        id: "b",
        label:
          "Temporary fixes like packet retries can stay silent, but recovery choices need user awareness.",
      },
      {
        id: "c",
        label:
          "Every temporary network retry must interrupt the user with a modal confirmation dialog first.",
      },
    ],
    correctOptionId: "b",
    explanation:
      "Section 5.3 notes that agents may silently repair transient conditions like dropped packets, yet recovering by making choices without user consent (via settings, modes, or visible reporting) fails to act on the user's behalf.",
    sourceLabel:
      "W3C Technical Architecture Group, Architecture of the World Wide Web, Volume One (2004), sections 4.3, 5.1, and 5.3",
    sourceUrl: "https://www.w3.org/TR/webarch/#error-handling",
  },
];
