import { expect, test, type Page } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { storageKey } from "../src/domain/storage";

// S174 tracer: one journey through the public speech boundary seam.
// Expected RED on v0.13: the highlight is emitted below the reader viewport
// and nothing scrolls it into view.
test.use({
  viewport: { width: 320, height: 568 },
  launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] },
});

const storyUrl = "/story?id=story-darwin-origin-of-species";
const card = ideas.find(
  (idea) => idea.id === "discovery-darwin-domestic-pigeons",
)!;
const body = card.body;
// The last word of the bundled body. Asserted below to be unique in the
// utterance the reader speaks, because the fixture locates words by indexOf.
const trailingWord = body.match(/([A-Za-z]+)\W*$/)![1];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    class Utterance {
      text: string;
      constructor(text: string) {
        this.text = text;
      }
      voice = null;
      lang = "";
      rate = 1;
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: ((event: { error: string }) => void) | null = null;
      onboundary:
        | ((event: {
            charIndex: number;
            charLength: number;
            name: string;
          }) => void)
        | null = null;
    }
    let current: Utterance | null = null;
    let paused = false;
    const utterances: Utterance[] = [];
    document.addEventListener("follow:boundary", (event) => {
      const { word, old } = (
        event as CustomEvent<{ word: string; old?: boolean }>
      ).detail;
      const utterance = old ? utterances[0] : current;
      utterance?.onboundary?.({
        charIndex: utterance.text.indexOf(word),
        charLength: word.length,
        name: "word",
      });
    });
    document.addEventListener("follow:finish", () => {
      const utterance = current;
      current = null;
      utterance?.onend?.();
    });
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      configurable: true,
      value: Utterance,
    });
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        get speaking() {
          return current !== null;
        },
        get paused() {
          return paused;
        },
        getVoices: () => [
          {
            voiceURI: "fixture",
            name: "Fixture",
            lang: "en-US",
            localService: true,
            default: true,
          },
        ],
        speak(utterance: Utterance) {
          current = utterance;
          utterances.push(utterance);
          utterance.onstart?.();
        },
        pause() {
          paused = true;
        },
        resume() {
          paused = false;
        },
        cancel() {
          current = null;
        },
      },
    });
  });
});

async function boundary(page: Page, word: string) {
  await page.evaluate(
    (detail) =>
      document.dispatchEvent(new CustomEvent("follow:boundary", { detail })),
    { word, old: false },
  );
}

/** Scrolls the real reader viewport so the prose top meets the viewport top. */
async function alignProseTopToViewport(page: Page) {
  await page.evaluate(() => {
    const scroll = document.querySelector<HTMLElement>(
      '[data-testid="story-reader-scroll"]',
    );
    const prose = document.querySelector<HTMLElement>(
      '[data-testid="story-card-prose"]',
    );
    if (!scroll || !prose) throw new Error("reader viewport or prose missing");
    scroll.scrollTop +=
      prose.getBoundingClientRect().top - scroll.getBoundingClientRect().top;
  });
}

/** Geometry of the reader viewport, the prose top, and the trailing word. */
function readGeometry(page: Page, word: string) {
  return page.evaluate((target) => {
    const scroll = document.querySelector<HTMLElement>(
      '[data-testid="story-reader-scroll"]',
    );
    const prose = document.querySelector<HTMLElement>(
      '[data-testid="follow-along-text"]',
    );
    if (!scroll || !prose) throw new Error("reader viewport or prose missing");
    const viewport = scroll.getBoundingClientRect();
    const walker = document.createTreeWalker(prose, NodeFilter.SHOW_TEXT);
    let node: Text | null = null;
    let offset = -1;
    for (let next = walker.nextNode(); next; next = walker.nextNode()) {
      const found = (next as Text).data.lastIndexOf(target);
      if (found !== -1) {
        node = next as Text;
        offset = found;
      }
    }
    if (!node) throw new Error(`word ${target} not in unhighlighted prose`);
    const range = document.createRange();
    range.setStart(node, offset);
    range.setEnd(node, offset + target.length);
    return {
      viewportTop: viewport.top,
      viewportBottom: viewport.bottom,
      proseTop: prose.getBoundingClientRect().top,
      wordBottom: range.getBoundingClientRect().bottom,
    };
  }, word);
}

/** True only when the active span's box lies inside the reader viewport. */
function activeSpanInViewport(page: Page) {
  return page.evaluate(() => {
    const scroll = document.querySelector<HTMLElement>(
      '[data-testid="story-reader-scroll"]',
    );
    const active = document.querySelector<HTMLElement>(
      '[data-testid="follow-along-active"]',
    );
    if (!scroll || !active) return false;
    const viewport = scroll.getBoundingClientRect();
    const span = active.getBoundingClientRect();
    return span.top >= viewport.top && span.bottom <= viewport.bottom;
  });
}

test("a spoken word below the reader fold is scrolled into the story viewport without learning or storage changes", async ({
  page,
}) => {
  await page.goto(storyUrl);
  const prose = page.getByTestId("follow-along-text");
  const highlight = page.getByTestId("follow-along-active");
  const largest = page.getByRole("button", {
    name: "Largest text size",
    exact: true,
  });
  await expect(prose).toHaveText(body);
  // Real control, so the reader's enlarged prose comes from the app itself.
  await largest.click();
  await expect(largest).toHaveAttribute("aria-pressed", "true");
  expect(
    await prose.evaluate((element) =>
      parseFloat(getComputedStyle(element).fontSize),
    ),
  ).toBe(32);

  // Precondition: the unique word the fixture will emit is at the end of the spoken utterance.
  expect(`${card.title}. ${body}`.split(trailingWord)).toHaveLength(2);

  const before = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  // Listen is clicked before scrolling, because Playwright scrolls targets into view.
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await expect(highlight).toHaveCount(0); // No boundary yet: ordinary prose.

  // Programmatic positioning: prose top at the top of the real reader viewport.
  await alignProseTopToViewport(page);
  const placed = await readGeometry(page, trailingWord);
  expect(Math.abs(placed.proseTop - placed.viewportTop)).toBeLessThanOrEqual(1);
  // Established precondition: the trailing word lies below the fold. A
  // clipping-blind toBeVisible check would not prove this.
  expect(placed.wordBottom).toBeGreaterThan(placed.viewportBottom);

  await boundary(page, trailingWord);
  await expect(highlight).toHaveText(trailingWord);
  expect(await prose.textContent()).toBe(body);

  // Target behavior: the active span is scrolled inside the story viewport.
  await expect
    .poll(() => activeSpanInViewport(page), { timeout: 3000 })
    .toBe(true);

  // Learning and storage are untouched by the scroll.
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
});

test("manual wheel scrolling suspends following for five seconds, then the next spoken boundary can follow again", async ({
  page,
}) => {
  await page.goto(storyUrl);
  await page
    .getByRole("button", { name: "Largest text size", exact: true })
    .click();
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await alignProseTopToViewport(page);
  const viewport = page.getByTestId("story-reader-scroll");
  const topBeforeWheel = await viewport.evaluate(
    (element) => element.scrollTop,
  );
  const box = await viewport.boundingBox();
  if (!box) throw new Error("Reader viewport missing");
  await page.mouse.move(box.x + box.width / 2, box.y + 100);
  await page.mouse.wheel(0, -24);
  await expect
    .poll(() => viewport.evaluate((element) => element.scrollTop))
    .toBeLessThan(topBeforeWheel);
  const afterManualScroll = await viewport.evaluate(
    (element) => element.scrollTop,
  );
  expect((await readGeometry(page, trailingWord)).wordBottom).toBeGreaterThan(
    box.y + box.height,
  );

  await boundary(page, trailingWord);
  await expect(page.getByTestId("follow-along-active")).toHaveText(
    trailingWord,
  );
  // Observe beyond the asynchronous geometry callbacks: the user keeps their
  // place while the valid highlight changes, rather than being pulled away.
  await page.waitForTimeout(350);
  expect(await viewport.evaluate((element) => element.scrollTop)).toBe(
    afterManualScroll,
  );
  expect(await activeSpanInViewport(page)).toBe(false);

  // Advance only the external clock; the next engine event ends the pause.
  await page.evaluate(() => {
    const realNow = Date.now;
    Date.now = () => realNow() + 6000;
  });
  await boundary(page, trailingWord);
  await expect.poll(() => activeSpanInViewport(page)).toBe(true);
});

for (const motion of ["no-preference", "reduce"] as const) {
  test(`spoken-text following honors ${motion} motion preference`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: motion });
    await page.addInitScript(() => {
      const originalScroll = Element.prototype.scroll;
      const behaviors: string[] = [];
      Object.defineProperty(window, "followScrollBehaviors", {
        value: behaviors,
      });
      Element.prototype.scroll = function (
        ...args: [options?: ScrollToOptions] | [x: number, y: number]
      ) {
        if (this.getAttribute("data-testid") === "story-reader-scroll") {
          const options = args[0];
          behaviors.push(
            typeof options === "object" ? (options.behavior ?? "auto") : "auto",
          );
        }
        Reflect.apply(originalScroll, this, args);
      };
    });
    await page.goto(storyUrl);
    await page
      .getByRole("button", { name: "Largest text size", exact: true })
      .click();
    await page.getByRole("button", { name: "Listen", exact: true }).click();
    await alignProseTopToViewport(page);
    await page.evaluate(() => {
      Reflect.get(window, "followScrollBehaviors").length = 0;
    });
    await boundary(page, trailingWord);
    await expect
      .poll(() =>
        page.evaluate(() => Reflect.get(window, "followScrollBehaviors")),
      )
      .toEqual([motion === "reduce" ? "auto" : "smooth"]);
    await expect.poll(() => activeSpanInViewport(page)).toBe(true);
  });
}

test("keyboard PageUp keeps the reader's manual position when the next word arrives", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(storyUrl);
  await page
    .getByRole("button", { name: "Largest text size", exact: true })
    .click();
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await alignProseTopToViewport(page);
  const viewport = page.getByTestId("story-reader-scroll");
  const before = await viewport.evaluate((element) => element.scrollTop);
  await page.keyboard.press("PageUp");
  await expect
    .poll(() => viewport.evaluate((element) => element.scrollTop))
    .toBeLessThan(before);
  // Wait for the key's native scrolling to settle before receiving the word.
  await page.waitForTimeout(300);
  const manualPosition = await viewport.evaluate(
    (element) => element.scrollTop,
  );
  await boundary(page, trailingWord);
  await expect(page.getByTestId("follow-along-active")).toHaveText(
    trailingWord,
  );
  await page.waitForTimeout(350);
  expect(await viewport.evaluate((element) => element.scrollTop)).toBe(
    manualPosition,
  );
});

test("Space activates Listen without being mistaken for manual scrolling", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(storyUrl);
  await page
    .getByRole("button", { name: "Largest text size", exact: true })
    .click();
  await page.getByRole("button", { name: "Listen", exact: true }).focus();
  await page.keyboard.press("Space");
  await expect(
    page.getByRole("button", { name: "Stop listening", exact: true }),
  ).toBeVisible();
  await alignProseTopToViewport(page);
  await boundary(page, trailingWord);
  await expect
    .poll(() => activeSpanInViewport(page), { timeout: 3000 })
    .toBe(true);
});

test("dragging a visible browser scrollbar preserves the reader's manual position", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(storyUrl);
  // Exercise a real scrollbar even on hosts configured for overlay scrollbars.
  await page.addStyleTag({
    content:
      '[data-testid="story-reader-scroll"] { scrollbar-width: auto !important; } [data-testid="story-reader-scroll"]::-webkit-scrollbar { width: 16px; } [data-testid="story-reader-scroll"]::-webkit-scrollbar-thumb { background: #777; min-height: 24px; }',
  });
  await page
    .getByRole("button", { name: "Largest text size", exact: true })
    .click();
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await alignProseTopToViewport(page);
  const viewport = page.getByTestId("story-reader-scroll");
  const geometry = await viewport.evaluate((element) => {
    if (!(element instanceof HTMLElement))
      throw new Error("Reader must be an HTML scroll container");
    const rect = element.getBoundingClientRect();
    return {
      right: rect.right,
      top: rect.top,
      height: element.clientHeight,
      scrollHeight: element.scrollHeight,
      offset: element.scrollTop,
      gutter: element.offsetWidth - element.clientWidth,
    };
  });
  expect(geometry.gutter).toBeGreaterThan(0);
  const thumbHeight = Math.max(
    24,
    geometry.height ** 2 / geometry.scrollHeight,
  );
  const thumbTop =
    (geometry.offset / (geometry.scrollHeight - geometry.height)) *
    (geometry.height - thumbHeight);
  const x = geometry.right - geometry.gutter / 2;
  const y = geometry.top + thumbTop + thumbHeight / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 40, { steps: 6 });
  await page.mouse.up();
  await expect
    .poll(() => viewport.evaluate((element) => element.scrollTop))
    .toBeLessThan(geometry.offset);
  await page.waitForTimeout(200);
  const manualPosition = await viewport.evaluate(
    (element) => element.scrollTop,
  );
  await boundary(page, trailingWord);
  await expect(page.getByTestId("follow-along-active")).toHaveText(
    trailingWord,
  );
  await page.waitForTimeout(350);
  expect(await viewport.evaluate((element) => element.scrollTop)).toBe(
    manualPosition,
  );
});

test("rapid consecutive boundaries settle on the latest word and completion rejects late progress", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  // Exercise boundary changes while layout callbacks compete on a slower main thread.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(storyUrl);
  await page
    .getByRole("button", { name: "Largest text size", exact: true })
    .click();
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await alignProseTopToViewport(page);
  const utterance = `${card.title}. ${body}`;
  const uniqueWords = [...body.matchAll(/\b[A-Za-z]{5,}\b/g)]
    .map((match) => match[0])
    .filter((word) => utterance.split(word).length === 2);
  for (const word of [
    uniqueWords[Math.floor(uniqueWords.length / 3)],
    uniqueWords[Math.floor((uniqueWords.length * 2) / 3)],
    trailingWord,
  ]) {
    await boundary(page, word);
    await page.waitForTimeout(100);
  }
  await expect(page.getByTestId("follow-along-active")).toHaveText(
    trailingWord,
  );
  try {
    await expect.poll(() => activeSpanInViewport(page)).toBe(true);
  } catch (error) {
    const geometry = await page.evaluate(() => {
      const viewport = document.querySelector(
        '[data-testid="story-reader-scroll"]',
      );
      const active = document.querySelector(
        '[data-testid="follow-along-active"]',
      );
      return {
        viewport: viewport?.getBoundingClientRect().toJSON(),
        active: active?.getBoundingClientRect().toJSON(),
        scrollTop: viewport?.scrollTop,
        scrollHeight: viewport?.scrollHeight,
        clientHeight: viewport?.clientHeight,
      };
    });
    await test.info().attach("follow-scroll-failure-geometry", {
      body: JSON.stringify(geometry, null, 2),
      contentType: "application/json",
    });
    throw new Error(`Follow scroll geometry: ${JSON.stringify(geometry)}`, {
      cause: error,
    });
  }
  await page.waitForTimeout(700);
  const viewport = page.getByTestId("story-reader-scroll");
  const settled = await viewport.evaluate((element) => element.scrollTop);
  await page.waitForTimeout(250);
  expect(
    Math.abs(
      (await viewport.evaluate((element) => element.scrollTop)) - settled,
    ),
  ).toBeLessThanOrEqual(1);
  await page.evaluate(() => document.dispatchEvent(new Event("follow:finish")));
  await expect(page.getByTestId("follow-along-active")).toHaveCount(0);
  // Completion can shrink the Listen controls and trigger browser scroll anchoring.
  // Compare late callbacks against that settled layout, not the pre-completion one.
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  const afterCompletion = await viewport.evaluate(
    (element) => element.scrollTop,
  );
  await page.evaluate(
    (word) =>
      document.dispatchEvent(
        new CustomEvent("follow:boundary", { detail: { word, old: true } }),
      ),
    trailingWord,
  );
  await page.waitForTimeout(100);
  expect(await viewport.evaluate((element) => element.scrollTop)).toBe(
    afterCompletion,
  );
  expect(errors).toEqual([]);
});
