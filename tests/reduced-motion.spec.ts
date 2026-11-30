import { expect, test, type Page } from "@playwright/test";

// S204 observed-behavior tracers for the animated and static paths of the feed.
//
// Animated path 1, feed pager: src/ui/swipe-feed.tsx usePager scrolls the feed
// ScrollView to the new card with animated = !reducedMotion for adjacent moves.
// react-native-web sends that as node.scroll({ behavior: "smooth" | "auto" }).
// Animated path 2, Modal slide: several Modal call sites use animationType="slide",
// which react-native-web animates for 250 ms and which ignores reduce-motion.
// Static path, card back: CardInteraction flips the card instantly, with no animation.
//
// Story auto-follow (src/app/story.tsx reduceFollowMotion) is already covered by
// tests/follow-along-scroll.spec.ts ("honors reduce motion preference"); not repeated here.

const motions = ["no-preference", "reduce"] as const;

interface PagerScroll {
  behavior: string;
  cssScrollBehavior: string;
}

function shown(page: Page, text: string) {
  return page.getByText(text, { exact: true }).filter({ visible: true });
}
function activeCard(page: Page) {
  return page.getByTestId("active-card");
}
async function activeTitle(page: Page): Promise<string> {
  return (
    await activeCard(page).getByRole("heading").first().innerText()
  ).trim();
}
async function startFeed(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Skip for now", exact: true }).click();
  await expect(shown(page, "Card 1 of 5")).toBeVisible();
}

/** Records every scroll the feed pager (the ancestor of the active card) is asked to make. */
async function recordPagerScrolls(page: Page) {
  await page.addInitScript(() => {
    const scrolls: { behavior: string; cssScrollBehavior: string }[] = [];
    Object.defineProperty(window, "pagerScrolls", { value: scrolls });
    const originalScroll = Element.prototype.scroll;
    Element.prototype.scroll = function (
      ...args: [options?: ScrollToOptions] | [x: number, y: number]
    ) {
      const card = document.querySelector('[data-testid="active-card"]');
      if (card && this.contains(card)) {
        const options = args[0];
        scrolls.push({
          behavior:
            typeof options === "object" ? (options.behavior ?? "auto") : "auto",
          cssScrollBehavior: getComputedStyle(this).scrollBehavior,
        });
      }
      Reflect.apply(originalScroll, this, args);
    };
  });
}
async function clearPagerScrolls(page: Page) {
  await page.evaluate(() => {
    (Reflect.get(window, "pagerScrolls") as PagerScroll[]).length = 0;
  });
}
async function pagerScrolls(page: Page): Promise<PagerScroll[]> {
  return page.evaluate(
    () => Reflect.get(window, "pagerScrolls") as PagerScroll[],
  );
}

for (const motion of motions) {
  test(`a Next idea move scrolls the feed pager with ${motion} motion`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: motion });
    await recordPagerScrolls(page);
    await startFeed(page);
    const first = await activeTitle(page);
    await clearPagerScrolls(page);

    await page.getByRole("button", { name: "Next idea", exact: true }).click();
    await expect(shown(page, "Card 2 of 5")).toBeVisible();
    expect(await activeTitle(page)).not.toBe(first);

    const scrolls = await pagerScrolls(page);
    if (motion === "reduce") {
      // Every move under reduced motion is instantaneous, in both the request and CSS.
      expect(scrolls.length).toBeGreaterThan(0);
      expect(scrolls.every((scroll) => scroll.behavior === "auto")).toBe(true);
      expect(
        scrolls.every((scroll) => scroll.cssScrollBehavior !== "smooth"),
      ).toBe(true);
    } else {
      // Existing animated path: an adjacent move asks for a smooth scroll.
      expect(scrolls.map((scroll) => scroll.behavior)).toContain("smooth");
    }
  });
}

for (const motion of motions) {
  test(`flipping a feed card to its back changes in place with no running animation under ${motion} motion`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: motion });
    await startFeed(page);
    const active = activeCard(page);
    const title = await activeTitle(page);

    await active
      .getByRole("button", { name: /^(Quick check|Reflect on this)$/ })
      .click();
    const back = active.getByRole("button", {
      name: "Back to idea",
      exact: true,
    });
    await expect(back).toBeVisible();
    await expect(back).toHaveAttribute("aria-expanded", "true");
    // IdeaCheck moves focus to its question on mount; a plain back has none to move.
    // Either way focus must stay inside the same active card, and the card must stay the same.
    const focusInCard = await page.evaluate(() => {
      const card = document.querySelector('[data-testid="active-card"]');
      const focused = document.activeElement;
      return focused instanceof Element && (card?.contains(focused) ?? false);
    });
    expect(focusInCard).toBe(true);
    expect(await activeTitle(page)).toBe(title);

    // Static path: the card back is an instant swap with no CSS animation or transition.
    const moving = await page.evaluate(() => {
      const card = document.querySelector('[data-testid="active-card"]');
      if (!card) return -1;
      return [card, ...card.querySelectorAll("*")].filter((element) => {
        const style = getComputedStyle(element);
        const transitions = style.transitionDuration.split(",").map(parseFloat);
        return (
          style.animationName !== "none" || transitions.some((time) => time > 0)
        );
      }).length;
    });
    expect(moving).toBe(0);
  });
}

for (const motion of motions) {
  test(`opening the idea save sheet with ${motion} motion (Modal slide tracer)`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: motion });
    await startFeed(page);
    await page
      .getByRole("button", { name: "Save idea +", exact: true })
      .click();
    const eyebrow = page.getByText("A place for this idea", { exact: true });
    await expect(eyebrow).toBeVisible();

    // react-native-web gives the sheet's container a CSS animation-name and duration
    // while the Modal is shown. Read the computed style on the label's ancestors
    // instead of racing a 250 ms animation.
    const readSlide = () =>
      page.evaluate(() => {
        const label = [...document.querySelectorAll("*")].find(
          (element) =>
            element.childElementCount === 0 &&
            element.textContent === "A place for this idea",
        );
        if (!label) return { found: false, animated: null };
        for (
          let node: Element | null = label;
          node;
          node = node.parentElement
        ) {
          const style = getComputedStyle(node);
          if (
            style.animationName !== "none" &&
            parseFloat(style.animationDuration) > 0
          )
            return { found: true, animated: style.animationName };
        }
        return { found: true, animated: null };
      });
    await expect.poll(async () => (await readSlide()).found).toBe(true);
    if (motion === "reduce") {
      expect((await readSlide()).animated).toBeNull();
    } else {
      // Modal first renders its container, then applies animation styles in an
      // effect. A one-shot read can catch that intermediate render on CI.
      await expect
        .poll(async () => (await readSlide()).animated)
        .not.toBeNull();
    }
  });
}
