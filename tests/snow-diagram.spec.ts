import { expect, test } from "@playwright/test";
import { storageKey } from "../src/domain/storage";

const route =
  "/story?id=story-snow-cholera-1854&idea=discovery-snow-grand-experiment";

test("Snow's comparison names its period, house denominator, counts and printed rates without creating learning", async ({
  page,
}) => {
  await page.goto(route);
  await expect(
    page.getByRole("heading", {
      name: "Two water suppliers, one comparison",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByText("First seven weeks of the 1854 epidemic", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Published cholera deaths per 10,000 houses", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByText("Southwark and Vauxhall Company", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("40,046 houses; 1,263 cholera deaths; published rate 315.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByText("26,107 houses; 98 cholera deaths; published rate 37.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByText(
      /The table prints 37 for Lambeth; its counts give about 37\.5/,
    ),
  ).toBeVisible();
  await expect(
    page.getByText(/Recorded association alone does not establish causation/),
  ).toBeVisible();
  const citation = page.getByRole("link", {
    name: "Read Snow's Table IX, page 86 (external website, needs internet)",
    exact: true,
  });
  await expect(citation).toHaveAttribute(
    "href",
    "https://archive.org/details/b28985266",
  );
  await citation.focus();
  await expect(citation).toBeFocused();
  const library = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(library.readIds).toEqual([]);
  expect(library.reviews).toEqual([]);
  expect(library.learningEvents).toEqual([]);
  await page
    .getByRole("heading", {
      name: "Two water suppliers, one comparison",
      exact: true,
    })
    .scrollIntoViewIfNeeded();
  await page.screenshot({ path: ".expo/evidence/swarm5-snow.png" });
});

for (const width of [320, 390]) {
  test(`Snow's diagram remains readable within ${width}px with actual 200 percent text`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(route);
    const heading = page.getByRole("heading", {
      name: "Two water suppliers, one comparison",
      exact: true,
    });
    await expect(heading).toBeVisible();
    const sizeBefore = await heading.evaluate((element) =>
      Number.parseFloat(getComputedStyle(element).fontSize),
    );
    await page.evaluate(() => {
      const text = [
        ...document.querySelectorAll<HTMLElement>('[dir="auto"]'),
      ].map((node) => ({
        node,
        size: Number.parseFloat(getComputedStyle(node).fontSize),
        line: Number.parseFloat(getComputedStyle(node).lineHeight),
      }));
      for (const { node, size, line } of text) {
        node.style.setProperty("font-size", `${size * 2}px`, "important");
        if (Number.isFinite(line))
          node.style.setProperty("line-height", `${line * 2}px`, "important");
      }
    });
    expect(
      await heading.evaluate((element) =>
        Number.parseFloat(getComputedStyle(element).fontSize),
      ),
    ).toBe(sizeBefore * 2);
    const diagram = page.getByTestId("snow-diagram");
    const overflow = await diagram.evaluate((element) => {
      const width = document.documentElement.clientWidth;
      return [element, ...element.querySelectorAll<HTMLElement>("*")]
        .filter((node) => !node.closest('[aria-hidden="true"]'))
        .filter((node) => {
          const rect = node.getBoundingClientRect();
          return rect.width > 0 && (rect.left < -1 || rect.right > width + 1);
        })
        .map((node) => node.textContent?.slice(0, 80));
    });
    expect(overflow).toEqual([]);
    const citation = page.getByRole("link", {
      name: "Read Snow's Table IX, page 86 (external website, needs internet)",
      exact: true,
    });
    await citation.scrollIntoViewIfNeeded();
    await expect(citation).toBeVisible();
    const citationBox = await citation.boundingBox();
    expect(citationBox!.height).toBeGreaterThanOrEqual(44);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(0);
  });
}
