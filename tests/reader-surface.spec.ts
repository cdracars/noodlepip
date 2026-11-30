import {
  expect,
  test,
  type Locator,
  type Page,
  type TestInfo,
} from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { emptyLibrary, newReview } from "../src/domain/library";
import { savePersonalIdea } from "../src/domain/personal-ideas";
import { storageKey } from "../src/domain/storage";

// Agreed seam: real Settings choice/save -> persisted reader -> reload -> feed.
// Storage assertions prove the preference records no learning; rendered colors
// prove the setting reaches the actual prose without changing discovery.
async function renderedColors(target: Locator) {
  return target.evaluate((element) => {
    let background = "rgba(0, 0, 0, 0)";
    let ancestor: Element | null = element;
    while (ancestor && background === "rgba(0, 0, 0, 0)") {
      background = getComputedStyle(ancestor).backgroundColor;
      ancestor = ancestor.parentElement;
    }
    return { color: getComputedStyle(element).color, background };
  });
}

test("saving Dark changes reader prose across reload while learning and feed appearance stay independent", async ({
  page,
}) => {
  const library = emptyLibrary();
  library.discovery.onboardingDone = true;
  await page.addInitScript(
    ({ key, raw }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw: JSON.stringify(library) },
  );
  await page.goto("/");
  const active = page.getByTestId("active-card");
  await expect(active).toBeVisible();
  const title = await active.getByRole("heading").first().textContent();
  const idea = ideas.find((candidate) => candidate.title === title)!;
  const feedBefore = await renderedColors(
    active.getByText(idea.body, { exact: true }),
  );
  await page.goto("/settings");
  await expect(
    page.getByRole("button", { name: "Reader surface: Paper", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  const before = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  await page
    .getByRole("button", { name: "Reader surface: Dark", exact: true })
    .click();
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!).preferences.readerSurface,
      storageKey,
    ),
  ).toBe("paper");
  await page
    .getByRole("button", { name: "Save reader surface", exact: true })
    .click();
  await expect(
    page.getByText("Reader surface saved.", { exact: true }),
  ).toBeVisible();
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(saved).toEqual({
    ...before,
    preferences: { ...before.preferences, readerSurface: "dark" },
  });

  await page.goto("/story?id=story-darwin-origin-of-species");
  const prose = page.getByTestId("follow-along-text");
  await expect(prose).toBeVisible();
  expect(await renderedColors(prose)).toEqual({
    color: "rgb(247, 245, 237)",
    background: "rgb(20, 43, 37)",
  });
  await page.reload();
  await expect(prose).toBeVisible();
  expect(await renderedColors(prose)).toEqual({
    color: "rgb(247, 245, 237)",
    background: "rgb(20, 43, 37)",
  });
  await page.goto("/");
  await expect(active).toBeVisible();
  expect(
    await renderedColors(active.getByText(idea.body, { exact: true })),
  ).toEqual(feedBefore);
  const after = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(after.readIds).toEqual(before.readIds);
  expect(after.reviews).toEqual(before.reviews);
  expect(after.learningEvents).toEqual(before.learningEvents);
  expect(after.preferences.readerSurface).toBe("dark");
});

/** Audits the actual rendered text (including inactive labels), not token
 * combinations. Ancestor opacity is rejected so disabled controls cannot hide
 * a failing text pair. Transparent backgrounds are composited explicitly. */
async function auditRendered(scope: Locator, info: TestInfo, label: string) {
  // React Native Web Modal first mounts an opacity-zero wrapper, then runs
  // its CSS entrance animation. Playwright visibility alone permits both
  // states. Observe that wrapper and its real animations before sampling;
  // never cancel animations or replace the application's rendered styles.
  await expect
    .poll(
      () =>
        scope.evaluate((root) => {
          for (
            let node: Element | null = root;
            node;
            node = node.parentElement
          ) {
            if (
              Number(getComputedStyle(node).opacity) !== 1 ||
              node
                .getAnimations()
                .some(
                  (animation) =>
                    animation.pending || animation.playState === "running",
                )
            )
              return false;
          }
          return true;
        }),
      { message: `${label}: reader/modal entrance has settled` },
    )
    .toBe(true);
  const pairs = await scope.evaluate((root) => {
    type Color = [number, number, number, number];
    function rgba(value: string): Color {
      const match = /^rgba?\(([^)]+)\)$/.exec(value);
      if (!match) throw new Error(`Unsupported computed color: ${value}`);
      const parts = match[1]
        .split(/[\s,\/]+/)
        .filter(Boolean)
        .map(Number);
      return [parts[0], parts[1], parts[2], parts[3] ?? 1];
    }
    function over(front: Color, back: Color): Color {
      const alpha = front[3] + back[3] * (1 - front[3]);
      if (!alpha) return [0, 0, 0, 0];
      return [0, 1, 2]
        .map(
          (i) =>
            (front[i] * front[3] + back[i] * back[3] * (1 - front[3])) / alpha,
        )
        .concat(alpha) as Color;
    }
    function backdrop(element: Element | null): Color {
      const layers: Color[] = [];
      let opaque = false;
      for (let node = element; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (
          Number(style.opacity) !== 1 ||
          style.filter !== "none" ||
          style.mixBlendMode !== "normal"
        )
          throw new Error(
            `Opacity/filter/blend requires an explicit audit: ${element?.textContent?.slice(0, 70)}`,
          );
        if (!opaque) {
          if (style.backgroundImage !== "none")
            throw new Error("Unsupported background image");
          const color = rgba(style.backgroundColor);
          layers.push(color);
          opaque = color[3] === 1;
        }
      }
      const result = layers
        .reverse()
        .reduce((back, front) => over(front, back), [0, 0, 0, 0] as Color);
      if (result[3] !== 1)
        throw new Error("No explicit opaque reader background");
      return result;
    }
    function luminance(color: Color) {
      const [r, g, b] = color.slice(0, 3).map((part) => {
        const channel = part / 255;
        return channel <= 0.04045
          ? channel / 12.92
          : ((channel + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }
    function ratio(front: Color, back: Color) {
      const a = luminance(over(front, back));
      const b = luminance(back);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    }
    const pairs: {
      name: string;
      kind: string;
      ratio: number;
      minimum: number;
      disabled: boolean;
    }[] = [];
    for (const element of [root, ...root.querySelectorAll("*")]) {
      const style = getComputedStyle(element);
      if (
        !element.getClientRects().length ||
        style.visibility !== "visible" ||
        element.closest('[aria-hidden="true"]')
      )
        continue;
      const text =
        element instanceof HTMLInputElement ||
        element instanceof HTMLTextAreaElement
          ? element.value || element.placeholder
          : Array.from(element.childNodes)
              .filter((node) => node.nodeType === Node.TEXT_NODE)
              .map((node) => node.textContent)
              .join("")
              .trim();
      const disabled = !!element.closest('[aria-disabled="true"], :disabled');
      if (text)
        pairs.push({
          name: text.slice(0, 100),
          kind: "text",
          ratio: ratio(rgba(style.color), backdrop(element)),
          minimum: 4.5,
          disabled,
        });
      if (
        element.matches(
          'button,[role="button"],[role="radio"],[role="checkbox"],input,textarea',
        )
      ) {
        const outside = backdrop(element.parentElement);
        const boundary =
          parseFloat(style.borderTopWidth) > 0 &&
          style.borderTopStyle !== "none"
            ? ratio(rgba(style.borderTopColor), outside)
            : 1;
        const fill = ratio(backdrop(element), outside);
        pairs.push({
          name:
            element.getAttribute("aria-label") ||
            text ||
            element.textContent?.slice(0, 100) ||
            element.tagName,
          kind: "control",
          ratio: Math.max(boundary, fill),
          minimum: 3,
          disabled,
        });
      }
    }
    return pairs;
  });
  expect(pairs.filter((pair) => pair.kind === "text").length).toBeGreaterThan(
    0,
  );
  await info.attach(label, {
    body: JSON.stringify(pairs, null, 2),
    contentType: "application/json",
  });
  for (const pair of pairs)
    expect
      .soft(
        pair.ratio,
        `${label}: ${pair.kind} ${pair.name}${pair.disabled ? " (disabled)" : ""}`,
      )
      .toBeGreaterThanOrEqual(pair.minimum);
}

async function focusContrast(button: Locator) {
  await button.focus();
  await expect(button).toBeFocused();
  const focus = await button.evaluate((element) => {
    const style = getComputedStyle(element);
    let parent = element.parentElement;
    let background = "rgba(0, 0, 0, 0)";
    while (parent && background === "rgba(0, 0, 0, 0)") {
      background = getComputedStyle(parent).backgroundColor;
      parent = parent.parentElement;
    }
    function luminance(css: string) {
      const parts = css
        .match(/[\d.]+/g)!
        .slice(0, 3)
        .map(Number)
        .map((part) => {
          const c = part / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
      return 0.2126 * parts[0] + 0.7152 * parts[1] + 0.0722 * parts[2];
    }
    const a = luminance(style.outlineColor);
    const b = luminance(background);
    return {
      width: parseFloat(style.outlineWidth),
      style: style.outlineStyle,
      ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
    };
  });
  expect(
    focus.width,
    "a focused control has a visible focus outline",
  ).toBeGreaterThan(0);
  expect(focus.style).not.toBe("none");
  expect(focus.ratio).toBeGreaterThanOrEqual(3);
}

async function seedSurface(page: Page, surface: "paper" | "white" | "dark") {
  let library = savePersonalIdea(
    emptyLibrary(),
    {
      title: "Keep one observation",
      body: "Notice one concrete detail before making an explanation.",
      prompt: "What did you notice?",
      topic: "Learning",
      sourceAttachment: {
        url: "https://example.org/notebook",
        label: "Notebook source",
      },
    },
    "personal-surface",
    1,
    null,
  );
  library = {
    ...library,
    readIds: ["leave-a-door-open"],
    reviews: [newReview("leave-a-door-open")],
  };
  library.preferences.readerSurface = surface;
  library.discovery.onboardingDone = true;
  await page.addInitScript(
    ({ key, raw }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw: JSON.stringify(library) },
  );
  return library;
}

for (const [surface, background, color] of [
  ["paper", "rgb(247, 245, 237)", "rgb(23, 63, 53)"],
  ["white", "rgb(255, 255, 255)", "rgb(23, 63, 53)"],
  ["dark", "rgb(20, 43, 37)", "rgb(247, 245, 237)"],
] as const) {
  test(`${surface} renders selectable Story, standalone and private prose with readable controls and modal states`, async ({
    page,
  }, info) => {
    const library = await seedSurface(page, surface);
    const standalone = ideas.find((idea) => idea.id === "leave-a-door-open")!;
    const privateIdea = library.personalIdeas[0];
    for (const reader of [
      {
        url: "/story?id=story-darwin-origin-of-species",
        prose: () => page.getByTestId("follow-along-text"),
        scope: () => page.getByTestId("story-reader-scroll"),
        disabled: false,
      },
      {
        url: "/idea/leave-a-door-open",
        prose: () => page.getByText(standalone.body, { exact: true }),
        scope: () =>
          page.getByText(standalone.body, { exact: true }).locator(".."),
        disabled: true,
      },
      {
        url: "/personal?id=personal-surface",
        prose: () => page.getByText(privateIdea.body, { exact: true }),
        scope: () =>
          page.getByText(privateIdea.body, { exact: true }).locator(".."),
        disabled: false,
      },
    ]) {
      await page.goto(reader.url);
      await expect(reader.prose()).toBeVisible();
      expect(await renderedColors(reader.prose())).toEqual({
        color,
        background,
      });
      const expectedText = await reader.prose().textContent();
      expect(
        await reader.prose().evaluate((element) => {
          window.getSelection()?.selectAllChildren(element);
          return window.getSelection()?.toString();
        }),
      ).toBe(expectedText);
      if (reader.disabled)
        await expect(
          page.getByRole("button", { name: "Read \u2713", exact: true }),
        ).toBeDisabled();
      await auditRendered(
        reader.scope(),
        info,
        `${surface}-${reader.url}-reader`,
      );
      const save = page.getByRole("button", {
        name: /^(Save idea \+|Saved \u00b7 Edit collections)$/,
      });
      await focusContrast(save);
      await save.click();
      // Modal content is the parent of its heading, separate from reader scroll.
      const modal = page
        .getByText("A place for this idea", { exact: true })
        .locator("..");
      await expect(
        page.getByText("A place for this idea", { exact: true }),
      ).toBeVisible();
      await auditRendered(modal, info, `${surface}-${reader.url}-save-modal`);
      await page.getByRole("button", { name: "Done", exact: true }).click();
      await page
        .getByRole("button", { name: "Share idea", exact: true })
        .click();
      const preview = page.getByRole("textbox", {
        name: "Share preview text",
        exact: true,
      });
      await expect(preview).toBeVisible();
      expect(await renderedColors(preview)).toEqual({ color, background });
      await auditRendered(
        preview.locator(".."),
        info,
        `${surface}-${reader.url}-share-modal`,
      );
      if (reader.url.startsWith("/personal")) {
        await expect(
          page.getByRole("button", { name: "Copy preview text", exact: true }),
        ).toBeDisabled();
        await expect(
          page.getByRole("checkbox", {
            name: "Allow sharing this personal idea",
            exact: true,
          }),
        ).toHaveAttribute("aria-checked", "false");
      }
      await page
        .getByRole("button", { name: "Close share preview", exact: true })
        .click();
    }
    const after = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!),
      storageKey,
    );
    expect(after.readIds).toEqual(library.readIds);
    expect(after.reviews).toEqual(library.reviews);
    expect(after.learningEvents).toEqual(library.learningEvents);
  });
}

for (const afterWrite of [false, true]) {
  test(`a reader surface save failing ${afterWrite ? "after" : "before"} the storage write retains its draft and publishes success only after reconciliation and retry`, async ({
    page,
  }) => {
    await seedSurface(page, "paper");
    await page.addInitScript(
      ({ key, afterWrite }) => {
        const original = Storage.prototype.setItem;
        Storage.prototype.setItem = function (name, value) {
          if (
            name === key &&
            sessionStorage.getItem("surface-fail") === "yes"
          ) {
            if (afterWrite) original.call(this, name, value);
            throw new Error("Fixture surface write failure");
          }
          original.call(this, name, value);
        };
      },
      { key: storageKey, afterWrite },
    );
    await page.goto("/settings");
    const dark = page.getByRole("button", {
      name: "Reader surface: Dark",
      exact: true,
    });
    const save = page.getByRole("button", {
      name: "Save reader surface",
      exact: true,
    });
    await expect(dark).toBeEnabled();
    const before = await page.evaluate(
      (key) => localStorage.getItem(key),
      storageKey,
    );
    await dark.click();
    await page.evaluate(() => sessionStorage.setItem("surface-fail", "yes"));
    await save.click();
    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "Could not save reader surface" }),
    ).toBeVisible();
    await expect(dark).toHaveAttribute("aria-pressed", "true");
    await expect(
      page.getByText("Saved surface: paper", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("Reader surface saved.", { exact: true }),
    ).toHaveCount(0);
    if (!afterWrite)
      expect(
        await page.evaluate((key) => localStorage.getItem(key), storageKey),
      ).toBe(before);
    await page.evaluate(() => sessionStorage.removeItem("surface-fail"));
    await save.click();
    if (afterWrite) {
      await page
        .getByRole("button", { name: "Try again", exact: true })
        .click();
      await expect(save).toBeEnabled();
      await expect(dark).toHaveAttribute("aria-pressed", "true");
      await save.click();
    }
    await expect(
      page.getByText("Reader surface saved.", { exact: true }),
    ).toBeVisible();
    await page.reload();
    await expect(dark).toHaveAttribute("aria-pressed", "true");
    await expect(
      page.getByText("Saved surface: dark", { exact: true }),
    ).toBeVisible();
    const after = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!),
      storageKey,
    );
    expect(after).toEqual({
      ...JSON.parse(before!),
      preferences: {
        ...JSON.parse(before!).preferences,
        readerSurface: "dark",
      },
    });
  });
}
