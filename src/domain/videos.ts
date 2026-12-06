import type { VideoLesson } from "./media-types.ts";

export function publisherVideoId(url: string): string | undefined {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password)
      return undefined;
    if (
      ["youtube.com", "www.youtube.com", "m.youtube.com"].includes(
        parsed.hostname,
      ) &&
      parsed.pathname === "/watch" &&
      parsed.searchParams.getAll("v").length === 1
    )
      return parsed.searchParams.get("v") ?? undefined;
    if (parsed.hostname === "youtu.be" && /^\/[\w-]{11}$/.test(parsed.pathname))
      return parsed.pathname.slice(1);
  } catch {
    /* Invalid URLs cannot identify publisher playback. */
  }
  return undefined;
}

/** Read-only cross-record checks; they do not establish publisher rights or factual truth. */
export function validateVideoRecords(
  lessons: readonly VideoLesson[],
  ideaIds: ReadonlySet<string>,
  sourceStories: readonly { readonly ideaIds: readonly string[] }[],
): { readonly id: string; readonly code: string }[] {
  return lessons.flatMap((lesson) => {
    if (!ideaIds.has(lesson.ideaId))
      return [{ id: lesson.id, code: "unknown-idea" }];
    if (!sourceStories.some((story) => story.ideaIds.includes(lesson.ideaId)))
      return [{ id: lesson.id, code: "idea-without-story" }];
    if (lesson.kind === "original" && !lesson.asset)
      return [{ id: lesson.id, code: "missing-original-asset" }];
    if (lesson.kind === "source") {
      if (!lesson.youtubeId || !/^[\w-]{11}$/.test(lesson.youtubeId))
        return [{ id: lesson.id, code: "invalid-publisher-video" }];
      if (publisherVideoId(lesson.sourceUrl) !== lesson.youtubeId)
        return [{ id: lesson.id, code: "publisher-url-mismatch" }];
      if (lesson.transcriptKind === "transcript") {
        try {
          const source = new URL(lesson.verifiedTranscriptUrl ?? "");
          if (
            source.protocol !== "https:" ||
            source.username ||
            source.password
          )
            throw new Error();
        } catch {
          return [{ id: lesson.id, code: "unverified-transcript" }];
        }
      }
    }
    return [];
  });
}

/** Original lessons are MIT; linked source videos retain their publisher's terms. */
export const videos: readonly VideoLesson[] = [
  {
    id: "video-selection",
    ideaId: "discovery-darwin-natural-selection",
    title: "Watch a population's proportions change",
    kind: "original",
    summary:
      "A twenty-second visual model of how unequal survival can change a population's composition.",
    attribution:
      "Original Noodlepip animation and editorial captions; AI-assisted, MIT licensed.",
    sourceUrl:
      "https://darwin-online.org.uk/content/frameset?itemID=F373&viewtype=text&pageseq=1",
    license: "MIT — original Noodlepip drawings, animation and text",
    durationSeconds: 20,
    asset: "selection",
    transcriptKind: "transcript",
    transcript: [
      {
        start: 0,
        end: 5,
        text: "Two variants begin equally common: 50 dark and 50 light individuals.",
      },
      {
        start: 5,
        end: 10,
        text: "In this illustration, 40 dark and 10 light individuals survive.",
      },
      {
        start: 10,
        end: 15,
        text: "Dark individuals are now 40 out of 50 survivors: 80%, up from 50%.",
      },
      {
        start: 15,
        end: 20,
        text: "Unequal survival can change frequencies. Real evolution also involves inheritance, reproduction and other processes.",
      },
    ],
  },
  {
    id: "video-infrared",
    ideaId: "discovery-nasa-webb-redshift",
    title: "Follow visible light into the infrared",
    kind: "original",
    summary:
      "Stretch a drawn wave and follow the arithmetic of cosmological redshift, without treating it as a distance calculator.",
    attribution:
      "Original Noodlepip animation and editorial captions; AI-assisted, MIT licensed.",
    sourceUrl:
      "https://www.jpl.nasa.gov/edu/resources/lesson-plan/math-of-the-expanding-universe/",
    license: "MIT — original Noodlepip drawings, animation and text",
    durationSeconds: 20,
    asset: "infrared",
    transcriptKind: "transcript",
    transcript: [
      {
        start: 0,
        end: 5,
        text: "Begin with an example emitted wavelength of 0.5 micrometers, in visible light.",
      },
      {
        start: 5,
        end: 10,
        text: "Cosmological redshift stretches wavelengths: observed equals emitted times one plus z.",
      },
      {
        start: 10,
        end: 15,
        text: "At redshift z = 3, 0.5 micrometers becomes 2 micrometers, in the infrared.",
      },
      {
        start: 15,
        end: 20,
        text: "This illustrates wavelength stretching. It does not calculate distance, age or brightness.",
      },
    ],
  },
  {
    id: "video-contrast",
    ideaId: "discovery-w3c-perceivable",
    title: "See why contrast changes readability",
    kind: "original",
    summary:
      "Compare the same label against two backgrounds and connect the visual change to WCAG's contrast calculation.",
    attribution:
      "Original Noodlepip animation and editorial captions; AI-assisted, MIT licensed.",
    sourceUrl:
      "https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html",
    license: "MIT — original Noodlepip drawings, animation and text",
    durationSeconds: 20,
    asset: "contrast",
    transcriptKind: "transcript",
    transcript: [
      {
        start: 0,
        end: 5,
        text: "The same white label can be hard to read on a light gray background.",
      },
      {
        start: 5,
        end: 10,
        text: "WCAG compares relative luminance. White on gray #BBBBBB has about 1.92 to 1 contrast.",
      },
      {
        start: 10,
        end: 15,
        text: "White on #173F35 has much stronger contrast. Normal text generally needs at least 4.5 to 1 for WCAG AA.",
      },
      {
        start: 15,
        end: 20,
        text: "Contrast is one accessibility check. Passing it does not prove that a page works for everyone.",
      },
    ],
  },
  {
    id: "video-seasons",
    ideaId: "discovery-a-seasons-steady-axis",
    title: "Watch a tilted axis keep its direction",
    kind: "original",
    summary:
      "A simple drawing of Earth's tilted axis as the planet orbits, linked to Northern Hemisphere summer and winter.",
    attribution:
      "Original Noodlepip animation and editorial captions; AI-assisted, MIT licensed.",
    sourceUrl: "https://spaceplace.nasa.gov/seasons/en/",
    license: "MIT — original Noodlepip drawings, animation and text",
    durationSeconds: 20,
    asset: "seasons",
    transcriptKind: "transcript",
    transcript: [
      {
        start: 0,
        end: 5,
        text: "Earth's axis is tilted about 23.5 degrees and keeps pointing one way.",
      },
      {
        start: 5,
        end: 10,
        text: "Around June the North Pole leans toward the Sun: summer in the north.",
      },
      {
        start: 10,
        end: 15,
        text: "Around December the North Pole leans away: winter in the north.",
      },
      {
        start: 15,
        end: 20,
        text: "A simple drawing: not to scale, and it shows one year, not long spans.",
      },
    ],
  },
  {
    id: "source-natural-selection",
    ideaId: "discovery-darwin-natural-selection",
    title: "Natural Selection and the Rock Pocket Mouse",
    kind: "source",
    summary:
      "Go deeper with HHMI BioInteractive's source video about coat color, habitat and selection.",
    attribution:
      "HHMI BioInteractive (biointeractive). External publisher video; not produced by Noodlepip.",
    sourceUrl: "https://www.youtube.com/watch?v=sjeSEngKGrg",
    license:
      "Publisher/YouTube terms — linked embed only; not redistributed or relicensed MIT",
    youtubeId: "sjeSEngKGrg",
    transcriptKind: "viewing-guide",
    transcript: [
      {
        start: 0,
        end: 0,
        text: "Viewing guide: look for the relationship between coat color and environment. Compare the real case study with our deliberately simplified survival model. Use the publisher player's captions where available; this guide is not a transcript.",
      },
    ],
  },
  {
    id: "source-webb-infrared",
    ideaId: "discovery-nasa-webb-redshift",
    title: "Webb's infrared universe",
    kind: "source",
    summary:
      "ESA explains why infrared observations help Webb investigate the distant Universe and dusty regions.",
    attribution:
      "European Space Agency, ESA / ATG medialab. External publisher video; not produced by Noodlepip.",
    sourceUrl: "https://www.youtube.com/watch?v=s-RfPJjPM5Y",
    license:
      "ESA Standard Licence and YouTube player terms — linked embed only; not redistributed or relicensed MIT",
    youtubeId: "s-RfPJjPM5Y",
    transcriptKind: "viewing-guide",
    transcript: [
      {
        start: 0,
        end: 0,
        text: "Viewing guide: distinguish two reasons to observe infrared light: stretched light from distant sources and light passing through dusty regions. Our wavelength animation isolates only the first idea. This original guide is not a transcript of ESA's video.",
      },
    ],
  },
  {
    id: "source-accessible-contrast",
    ideaId: "discovery-w3c-perceivable",
    title: "Web Accessibility Perspectives: Colors with Good Contrast",
    kind: "source",
    summary:
      "W3C WAI's short source video shows why contrast matters for people and everyday viewing conditions.",
    attribution:
      "W3C Web Accessibility Initiative (WAI). External publisher video; not produced by Noodlepip.",
    sourceUrl: "https://www.youtube.com/watch?v=Hui87z2Vx8o",
    license:
      "W3C/publisher terms and YouTube player terms — linked embed only; not redistributed or relicensed MIT",
    youtubeId: "Hui87z2Vx8o",
    transcriptKind: "viewing-guide",
    transcript: [
      {
        start: 0,
        end: 0,
        text: "Viewing guide: notice the examples of reading and using controls with poor contrast. Our contrast lab examines one numeric criterion; the publisher's examples connect it to people's needs. Use the original W3C page for its transcript and audio-described version.",
      },
    ],
  },
  {
    id: "source-high-plains-groundwater",
    ideaId: "discovery-a-water-pumping",
    title: "Water-level Change in the High Plains Aquifer System",
    kind: "source",
    summary:
      "A USGS flyover shows how groundwater levels changed unevenly from the Texas Panhandle to Nebraska.",
    attribution:
      "U.S. Geological Survey (USGS), Office of Communications. External publisher video.",
    sourceUrl: "https://www.youtube.com/watch?v=3rSnf-u0bzc",
    license: "YouTube player terms — unchanged, credited embed only.",
    youtubeId: "3rSnf-u0bzc",
    transcriptKind: "viewing-guide",
    transcript: [
      {
        start: 14,
        end: 33,
        text: "0:14 — Watch how USGS introduces measurements taken at different times. What can two measurements tell you that one cannot?",
      },
      {
        start: 56,
        end: 65,
        text: "0:56 — Find the Texas Panhandle and read the color legend. The shapes depict changes in groundwater levels below the surface.",
      },
      {
        start: 70,
        end: 85,
        text: "1:10–1:25 — As the view moves north through Kansas toward Nebraska, compare the sizes and locations of the colored areas. Where did levels change by different amounts?",
      },
    ],
  },
];

export function videosForIdea(id: string): readonly VideoLesson[] {
  return videos.filter((video) => video.ideaId === id);
}

export function findVideo(id: string): VideoLesson | undefined {
  return videos.find((video) => video.id === id);
}
