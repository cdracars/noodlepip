export interface Idea {
  id: string;
  title: string;
  topic: "Attention" | "Learning" | "Decisions";
  body: string;
  prompt: string;
}

// Original starter essays, written for this project. See docs/content.md.
export const ideas: readonly Idea[] = [
  {
    id: "leave-a-door-open",
    topic: "Attention",
    title: "Leave tomorrow a door open",
    body: "Stopping at a clean finish feels satisfying, but it can leave your next session with a blank page. Before you stop, write one concrete next action: open the draft and replace the second paragraph, or run the example with a smaller input. Give your future self a handle, not a vague instruction to keep going. The note does not have to capture the whole project. It only has to make the first useful move easy to see.",
    prompt: "What one sentence could help you restart your current project?",
  },
  {
    id: "one-tab-experiment",
    topic: "Attention",
    title: "Give one tab the floor",
    body: "Try a ten-minute experiment with one working tab and a scrap of paper. When another task calls for attention, put a few words on the paper instead of opening it. At the end, choose what deserves a turn. This is a way to notice how often an impulse interrupts your work. If the constraint blocks something essential, change it. A useful experiment teaches you about your actual day, rather than asking you to imitate somebody else’s perfect routine.",
    prompt: "Which recurring interruption could wait ten minutes?",
  },
  {
    id: "friction-budget",
    topic: "Attention",
    title: "Spend your friction wisely",
    body: "A small obstacle can be useful or irritating depending on where you put it. Keeping a notebook open makes capturing an idea easier. Signing out of a distracting service adds a moment to reconsider opening it. Pick one action you want to make easier and one you want to make more deliberate. Change their surroundings before making a bigger promise about willpower. Then check whether the change helped; an obstacle that merely makes you miserable is a poor design.",
    prompt: "What could you make one step easier today?",
  },
  {
    id: "attention-receipt",
    topic: "Attention",
    title: "Ask for an attention receipt",
    body: "After a stretch of browsing, write down one thing you can use, explain, or question. If nothing comes to mind, that is useful feedback about the session. You might have needed rest rather than information, or a specific question before you began. The point is not to justify every minute. It is to learn the difference between an activity that feels informative and one that leaves something with you.",
    prompt: "What stayed with you from the last thing you read?",
  },
  {
    id: "close-the-page",
    topic: "Learning",
    title: "Close the page. Keep the idea.",
    body: "After reading something interesting, look away and explain it in your own words. Notice where the explanation becomes fuzzy. Open the source again and repair that gap. Copying a beautiful sentence can preserve its wording while hiding uncertainty about its meaning. Your rough explanation makes that uncertainty visible. Keep both if you like: the source for accuracy and your version for a record of what you understand.",
    prompt: "How would you explain this idea without looking at it?",
  },
  {
    id: "example-counterexample",
    topic: "Learning",
    title: "Invite a counterexample",
    body: "An example shows how an idea can work. A counterexample helps you find its edges. If you learn that smaller steps make a task easier to start, ask when breaking it up might add more coordination than it saves. You do not need to defeat every useful idea. You need to know enough about its boundaries to choose when to use it. Try collecting a pair: one situation where the idea helps, and one where you would hesitate.",
    prompt: "Where would your favorite piece of advice stop helping?",
  },
  {
    id: "question-pocket",
    topic: "Learning",
    title: "Keep a pocket for questions",
    body: "A reading list records what you might consume. A question list records what you want to understand. Keep three live questions somewhere easy to revisit. When choosing something to read, see whether it speaks to one of them. Let the questions change as you learn. This gives an interesting article somewhere to land and gives you permission to skip an impressive one that does not serve your curiosity today.",
    prompt: "What question would make your next read more useful?",
  },
  {
    id: "small-demonstration",
    topic: "Learning",
    title: "Make a tiny demonstration",
    body: "Turn one idea into a small action you can inspect. If you are learning about clear instructions, rewrite a confusing step and ask someone to follow it. If you are learning a tool, make the smallest example that produces a visible result. A demonstration exposes missing details that rereading can overlook. Keep the attempt small enough that being wrong is inexpensive, then use what happened to choose your next question.",
    prompt: "What could you try in five minutes to test what you learned?",
  },
  {
    id: "reversible-door",
    topic: "Decisions",
    title: "Check whether the door swings back",
    body: "Before spending another hour choosing, ask how easily you could change your mind. A reversible choice may deserve a short trial with a review date. A hard-to-reverse choice may deserve more evidence and another perspective. This does not make small choices unimportant. It helps you match the effort of deciding to the cost of being wrong, instead of giving every decision the same long meeting in your head.",
    prompt: "Which current decision could become a small trial?",
  },
  {
    id: "future-evidence",
    topic: "Decisions",
    title: "Name the evidence that would change your mind",
    body: "Before you commit to a plan, write down what would make you reconsider it. Be concrete: a missed delivery, a cost threshold, or a result from a small trial. When you check back, compare the evidence with your original note. It is easy to explain away a disappointing outcome after becoming attached to a plan. A note written beforehand gives your later judgment something steady to work with.",
    prompt: "What observation would make you revise your current plan?",
  },
  {
    id: "compare-with-today",
    topic: "Decisions",
    title: "Compare the plan with today",
    body: "An attractive new option often gets compared with an imagined perfect alternative. Try comparing it with what actually happens now. What would improve? What would become harder? What ongoing work would the change create? Keeping the present situation in view can reveal a worthwhile modest improvement, or show that an exciting new system mostly moves the effort somewhere else. Include the cost of maintaining the change, not only the pleasure of starting it.",
    prompt: "What does your proposed change improve about an ordinary Tuesday?",
  },
  {
    id: "smaller-promise",
    topic: "Decisions",
    title: "Make a promise you can inspect",
    body: "A broad promise such as be more thoughtful is difficult to evaluate. Choose an observable action instead: before agreeing to a new commitment, check the calendar and name what it would displace. You can still care about the larger intention. A specific action gives you a way to practice it and notice what gets in the way. After a week, adjust the action using what you observed.",
    prompt: "What visible action would express one of your intentions?",
  },
];

export const ideaIds = new Set(ideas.map((idea) => idea.id));
