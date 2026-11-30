import { discoveryIdeas } from "./discovery-content.ts";
import { releaseAIdeas } from "./release-a.ts";
import { releaseBIdeas } from "./release-b.ts";
import { releaseCIdeas } from "./release-c.ts";
import { releaseDIdeas } from "./release-d.ts";

export const ideaTopics = [
  "Science",
  "History",
  "Technology",
  "Philosophy",
  "Creativity",
  "Attention",
  "Learning",
  "Decisions",
] as const;
export interface Idea {
  id: string;
  title: string;
  topic: (typeof ideaTopics)[number];
  body: string;
  prompt: string;
}

// Original starter essays, written for this project. See docs/content.md.
export const starterIdeas: readonly Idea[] = [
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
  {
    id: "name-the-errand",
    topic: "Attention",
    title: "Name the errand before you open the app",
    body: "Before opening email, a chat window, or a news feed, say in one plain phrase what you came to do: confirm a delivery time, reply to Maya, or look up store hours. Without a named errand, a ten-second lookup can turn into half an hour of chasing unread badges. Knowing your reason makes it much easier to notice the moment you finish. Sometimes you genuinely want aimless browsing or casual conversation, and that is fine too. Simply call it a ten-minute wander so you choose it openly instead of drifting into it by accident.",
    prompt:
      "What specific errand are you running the next time you unlock your phone?",
  },
  {
    id: "guess-before-looking",
    topic: "Learning",
    title: "Make a rough guess before you check",
    body: "Before looking up a command flag, a recipe ratio, or the answer to a practice problem, pause for ten seconds and commit to a rough guess. Even a shaky prediction sharpens your curiosity. When you check the real answer, the gap between what you expected and what actually happened gives the correction a clear place to land. Guessing does not help much with arbitrary details that follow no pattern, such as an unfamiliar street number or someone else's account code. Use it when you are trying to grasp how a system hangs together.",
    prompt:
      "What is one thing you could try predicting today before looking it up?",
  },
  {
    id: "add-a-third-option",
    topic: "Decisions",
    title: "Invent a third option before choosing",
    body: "Many stubborn decisions arrive dressed as an all-or-nothing pair: keep a tiring routine exactly as it is, or quit altogether; attend an entire weekend gathering, or decline completely. Spending five minutes sketching a third middle path—going for Saturday afternoon, sharing the organizing work, or trying a lighter version for a month—often uncovers room you had overlooked. Still, not every choice bends into a compromise. Some commitments genuinely are binary, such as catching a departing train or accepting a fixed role, where splitting the difference only collects the drawbacks of both sides.",
    prompt:
      "What third middle path could you sketch for a choice that feels either-or right now?",
  },
  {
    id: "clear-the-landing-strip",
    topic: "Attention",
    title: "Leave a short seam between tasks",
    body: "Jumping straight from a tense phone call or a knotted spreadsheet into your next task leaves half-finished thoughts trailing behind you. Taking two quiet minutes between jobs lets you close old tabs, jot one note about loose ends, and stand up for a breath before starting fresh. That tiny seam helps keep one piece of work from spilling into the next. Busy days do not always hand you clean pauses, and urgent interruptions will cut across your plans. Even thirty seconds to park the last thought on paper can soften an abrupt switch.",
    prompt:
      "What quick two-minute habit could mark the handoff between your next two tasks?",
  },
  {
    id: "keep-a-confusion-log",
    topic: "Learning",
    title: "Jot down what confused you while it is fresh",
    body: "Once an unfamiliar concept finally clicks, it becomes oddly hard to remember why it ever looked puzzling. Writing one plain sentence about what tripped you up—mixing up two similar menu labels, or assuming a setting applied to every folder—creates a handy reference for your future self and makes you far better at guiding someone newer. You do not need to log every tiny slip or turn learning into bookkeeping. Save a short note only for snags that cost real time or seem likely to catch you off guard again next month.",
    prompt:
      "What recent confusion finally clicked, and what made it tricky at first?",
  },
  {
    id: "decide-the-default",
    topic: "Decisions",
    title: "Look at what happens if you do nothing",
    body: "Putting off a choice often feels neutral, yet waiting quietly selects whatever default is already in motion. An unanswered invitation eventually becomes a no, and a recurring scheduling snag stays built into every week until someone changes it. Writing two lines about what the default path looks like a month from now turns passive drift into a real option you can weigh fairly against alternatives. Sometimes waiting truly is the better call because useful facts are arriving soon. When that is true, pick a clear date to revisit so waiting stays deliberate.",
    prompt:
      "Where are you currently letting the default make a decision for you?",
  },
  {
    id: "quiet-first-draft",
    topic: "Attention",
    title: "Keep making separate from checking",
    body: "Writing a message while stopping every line to verify a date, adjust wording, and hunt for a link pulls you between two very different modes. Try leaving a plain placeholder like check Tuesday date in the draft so you can finish the rough shape first, then do one focused pass to verify facts and polish sentences. This approach does not suit every job. When one wrong figure would throw off everything that follows, such as a measurement or a step-by-step recipe, check as you go. Save the two-pass split for work where structure comes first.",
    prompt: "Where could a temporary placeholder keep your next draft moving?",
  },
  {
    id: "compare-two-cases",
    topic: "Learning",
    title: "Put two nearby examples side by side",
    body: "Studying one worked example at a time makes it hard to tell which details carry the weight and which are just background scenery. Placing two closely related cases side by side—such as two short invitations that got different responses, or two settings files where only one behaves as expected—helps the decisive difference stand out. Comparing five variations at once, however, usually creates clutter when a subject is still brand new. Start with one plain case until the basic shape feels familiar, then bring in a close neighbor to sharpen your eye.",
    prompt:
      "Which two similar examples could you compare side by side to spot what really matters?",
  },
  {
    id: "set-a-good-enough-bar",
    topic: "Decisions",
    title: "Define good enough before you compare",
    body: "Comparing dozens of options—a backpack, a hotel near the station, or a simple notes app—can turn a modest choice into an afternoon of second-guessing. Before you start browsing, write down three plain requirements that would genuinely satisfy you. The first reasonable option that clears all three is often a sensible place to stop. This shortcut fits everyday choices where missing the absolute finest option costs very little. For rare, unfamiliar, or high-stakes decisions, browsing more widely first can help you discover which requirements you actually care about before setting your bar.",
    prompt:
      "What three plain requirements would make your next small search easy to finish?",
  },
  {
    id: "batch-the-small-pings",
    topic: "Attention",
    title: "Give routine messages their own window",
    body: "Answering non-urgent pings the moment they arrive slices an hour into pieces too narrow for steady thought. Picking two or three short windows during the day lets you handle quick replies in one sweep while leaving longer stretches undisturbed. Still, quiet windows are not realistic for every role or every hour. When you are coordinating a pickup, covering an active incident, or working alongside someone waiting on a handoff, fast replies matter more than uninterrupted stretches. Tell the people who rely on you how to reach you when something truly cannot wait.",
    prompt:
      "Which message channel could wait for a planned check-in window today?",
  },
  {
    id: "stress-test-an-analogy",
    topic: "Learning",
    title: "Ask where a helpful analogy stops fitting",
    body: "Comparing an unfamiliar idea to something everyday gets you oriented quickly, like picturing a digital folder as a paper drawer. Once you feel comfortable, ask where the comparison breaks down. Unlike a paper sheet, a digital file can be copied in an instant or overwritten without leaving scraps behind. Naming both the match and the mismatch keeps a friendly picture from quietly steering you wrong later. Early on, a rough analogy is often plenty to get moving; you only need to inspect its edges once the details start surprising you.",
    prompt:
      "What familiar analogy are you leaning on right now, and where might it bend?",
  },
  {
    id: "check-the-fragile-links",
    topic: "Decisions",
    title: "Count what has to go right at once",
    body: "A plan can look smooth on paper while quietly depending on five separate things all landing cleanly on the same afternoon: clear traffic, a quick reply, working equipment, and spare energy at the end. Listing the hidden conditions your plan requires helps you spot the frailest link and add a little cushion before you commit. You cannot prepare for every rare surprise, and hunting for every possible failure can stall an ordinary errand. Focus on the one or two links that tend to wobble most often in your actual week.",
    prompt:
      "Which single link in your current plan would cause the biggest snag if it slipped?",
  },
  {
    id: "match-task-to-energy",
    topic: "Attention",
    title: "Pair heavy work with your steadier hours",
    body: "Not every hour of the day feels the same. Renaming files, tidying folders, or sorting routine paperwork usually goes fine even when you feel a little foggy. Reading dense material or writing a delicate note tends to go more smoothly when your mind feels rested. Watch for a few days to see when your focus usually holds and when it thins out. Of course, shared schedules, family routines, and fixed meetings often pick your hours for you. Treat this as a light sorting habit for the open pockets you do control, not a rigid rule.",
    prompt:
      "Which routine task could you move out of your clearest hour tomorrow?",
  },
  {
    id: "revisit-after-a-gap",
    topic: "Learning",
    title: "Return to a note after the wording fades",
    body: "Rereading a note the same afternoon you wrote it can feel effortlessly clear simply because the original conversation or page is still fresh in your mind. Coming back a few days later, after the exact phrasing has faded, gives you a much more honest read on what actually stayed with you and what now looks cryptic. Not every note deserves a second visit. Temporary errands, one-off instructions, and passing facts can be left behind once the moment passes. Save a later return for skills or lessons you expect to use again.",
    prompt:
      "Which note from last week would be worth revisiting today with fresher eyes?",
  },
  {
    id: "separate-choosing-from-doing",
    topic: "Decisions",
    title: "Stop re-voting on a settled choice",
    body: "Deciding to cook dinner at home or finish a quiet hour of reading is one thing; re-debating that choice every ten minutes once you feel tired burns more patience than the task itself. When you make a reasonable plan for the day, try treating the decision as settled until your planned check-in time rather than holding a fresh vote at every lull. Real changes in the facts—a flat tire, a sudden family request, or a missing part—always outweigh an earlier plan. The aim is simply avoiding endless re-negotiation when nothing material has shifted.",
    prompt: "What already-settled choice do you keep reopening during the day?",
  },
  {
    id: "halfway-glance",
    topic: "Attention",
    title: "Take one halfway glance at the work",
    body: "It is surprisingly easy to spend forty minutes tidying the margins of a document while the main section sits untouched. Setting one gentle check partway through a session gives you a moment to ask whether you are still working on the piece that actually matters. Catching a detour halfway leaves room to adjust before your time runs out. Checking every few minutes, however, turns into watching the clock instead of thinking. If you are already moving steadily on the core problem, skip the check-in and let the work continue.",
    prompt:
      "What side detail tends to pull you away from the main part of a task?",
  },
  {
    id: "read-for-one-change",
    topic: "Learning",
    title: "Read a guide beside one real task",
    body: "Reading a thick manual from cover to cover before touching anything often turns into a blur by the third chapter. Pick one small, concrete job you want to complete—like formatting a shared table, tuning a bicycle brake, or exporting a clean backup—and read the sections that directly serve that job. You can always return for deeper chapters once the basics feel real. Skipping ahead has real limits, though. Whenever safety steps, prerequisites, or hard-to-undo setup choices sit near the front, skim the warnings and overview first before jumping into the middle.",
    prompt:
      "What small real task could sit beside the next guide or manual you open?",
  },
  {
    id: "who-lives-with-the-choice",
    topic: "Decisions",
    title: "Check with the people who will run it",
    body: "Shared plans often unravel when one person designs a tidy schedule, kitchen system, or team checklist and somebody else is expected to maintain it every day. Before locking in a shared change, ask the people who will live with it which part looks awkward or heavy from where they stand. A five-minute conversation often reveals friction that looks invisible from the outside. Of course, not every small group decision needs unanimous agreement, and waiting for every vote can stall simple progress. Focus on consulting the people whose daily effort actually carries the plan.",
    prompt:
      "Whose daily routine will carry the weight of a decision you are shaping this week?",
  },
  {
    id: "check-for-ambiguity",
    topic: "Attention",
    title: "Check whether fog is posing as distraction",
    body: "When your attention keeps bouncing off a task after two minutes, it is tempting to blame weak focus. Often the real snag is missing clarity: you are unsure what finished looks like, who needs to see it, or which version of a file is current. Before trying to force concentration, spend three minutes writing down what still feels vague and what single question would clear it up. Sometimes a task really is clear and simply tedious, and naming the details will not make it lively. Still, ruling out fog first saves a lot of misplaced frustration.",
    prompt:
      "What one missing detail might be making a stuck task harder to start?",
  },
  {
    id: "trace-the-failure-back",
    topic: "Learning",
    title: "Trace a small mistake one step backward",
    body: "When a small effort goes sideways—a scorched sauce, a misread train platform, or a spreadsheet formula returning nonsense—the natural impulse is to patch it fast and forget it. Spending two calm minutes afterward to trace one step backward often teaches more than several smooth runs. Did you misread an input, skip a check, or rely on an outdated assumption? After a genuinely stressful mishap, dissecting what went wrong right away can feel harsh rather than instructive. Fix what needs fixing first, and look back once the moment has cooled.",
    prompt:
      "What small snag from this week could teach you something if you traced one step back?",
  },
  {
    id: "separate-fact-from-guess",
    topic: "Decisions",
    title: "Split verified facts from rough assumptions",
    body: "When weighing a choice, solid details and loose hunches easily end up mixed into the same pros-and-cons list as if they carried equal weight. Drawing a quick line between what you have checked directly—like actual travel times or open calendar hours—and what you are only guessing—like how long a reply or repair will take—shows where one brief phone call or test could clarify the whole picture. Most everyday decisions still happen with incomplete information, so marking your guesses is not a reason to stall. It simply keeps assumptions from masquerading as settled facts.",
    prompt:
      "Which assumption in a current decision could you verify with one quick check?",
  },
  {
    id: "honest-break",
    topic: "Attention",
    title: "Take a pause that actually rests",
    body: "Stepping away from a thorny problem only to scroll fast headlines or skim active group chats often leaves you more jittery than before. A genuinely useful break changes the kind of strain: walking to refill your water, stretching by a window, or sitting quietly for five minutes with nothing demanding a reply. What feels restorative varies from person to person and day to day. Sometimes a light chat with a friend refreshes you far better than silence. Pay attention to how you feel when you sit back down, and let that guide the next pause.",
    prompt:
      "What five-minute break actually leaves you feeling steadier when you return?",
  },
  {
    id: "ask-for-a-specific-critique",
    topic: "Learning",
    title: "Ask a sharper question when seeking feedback",
    body: "Handing someone a draft or a plan and asking for general thoughts often produces polite encouragement or surface fixes on commas you did not care about. Pointing a reader to one concrete question—such as where they lost the thread, or whether step three makes sense without extra background—usually brings back clearer and more usable notes. Still, a narrow prompt can blind your reviewer to a bigger flaw you missed altogether. Pair your focused question with one brief open invitation at the end so they feel welcome to flag anything else surprising.",
    prompt:
      "What single focused question would get you better feedback on your current work?",
  },
  {
    id: "face-the-small-awkwardness",
    topic: "Decisions",
    title: "Notice when avoidance is steering the plan",
    body: "Sometimes a tangled workaround exists only to dodge one brief uncomfortable minute—sending a polite decline, asking a clarifying question, or admitting you double-booked an afternoon. Pausing to ask whether the extra effort is genuinely needed, or mostly protecting you from a two-minute conversation, often reveals a far cleaner path. That does not mean charging into every touchy subject without care. Some conversations carry real personal or workplace stakes and deserve thoughtful timing or preparation. The habit is simply noticing when discomfort is quietly doing the steering so you can choose with clearer eyes.",
    prompt:
      "What roundabout plan might be protecting you from one brief, honest conversation?",
  },
];

export const ideas: readonly Idea[] = [
  ...starterIdeas,
  ...discoveryIdeas,
  ...releaseAIdeas,
  ...releaseBIdeas,
  ...releaseCIdeas,
  ...releaseDIdeas,
];
export const ideaIds = new Set(ideas.map((idea) => idea.id));
