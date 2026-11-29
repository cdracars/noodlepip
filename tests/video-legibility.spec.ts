import { expect, test } from "@playwright/test";
import { videos } from "../src/domain/videos";

// Authored for S125 and not executed by the agent that wrote it; the parent integration runs it.
// Browser-only 200% text simulation doubles computed text sizes, not root rem on px-based React Native text.
// Physical Dynamic Type and native media-control accessibility remain separate checks.
const originals = videos.filter((video) => video.kind === "original");

for (const lesson of originals) {
  test.describe(`${lesson.id} at 320 px and 200 percent text`, () => {
    test.use({ viewport: { width: 320, height: 640 } });

    test("no horizontal document overflow with enlarged text", async ({
      page,
    }) => {
      await page.goto(`/watch?id=${lesson.id}`);
      const firstCue = page.getByText(lesson.transcript[0].text, {
        exact: true,
      });
      await expect(firstCue).toBeVisible();
      const before = await firstCue.evaluate((element) =>
        parseFloat(getComputedStyle(element).fontSize),
      );
      await page.evaluate(() => {
        const nodes = [
          ...document.querySelectorAll<HTMLElement>('[dir="auto"]'),
        ].map((node) => ({
          node,
          size: parseFloat(getComputedStyle(node).fontSize),
          line: parseFloat(getComputedStyle(node).lineHeight),
        }));
        for (const { node, size, line } of nodes) {
          node.style.setProperty("font-size", `${size * 2}px`, "important");
          if (Number.isFinite(line))
            node.style.setProperty("line-height", `${line * 2}px`, "important");
        }
      });
      expect(
        await firstCue.evaluate((element) =>
          parseFloat(getComputedStyle(element).fontSize),
        ),
      ).toBe(before * 2);
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test("captions and transcript are reachable in keyboard focus order", async ({
      page,
    }) => {
      await page.goto(`/watch?id=${lesson.id}`);
      const play = page.getByRole("button", {
        name: "Play video",
        exact: true,
      });
      await play.focus();
      await expect(play).toBeFocused();
      await page.keyboard.press("Enter");
      const video = page.getByTestId("lesson-video");
      await expect(video).toHaveJSProperty("controls", true);
      await page.keyboard.press("Tab");
      await expect(video).toBeFocused();
      await expect(video.locator('track[kind="captions"]')).toHaveAttribute(
        "src",
        /\.vtt/,
      );
      const publisher = page.getByRole("link", {
        name: /Open publisher\/source/,
      });
      await publisher.focus();
      await page.keyboard.press("Tab");
      await expect(
        page.getByRole("heading", { name: "Transcript", exact: true }),
      ).toBeFocused();
      await expect(
        page.getByText(lesson.transcript[0].text, { exact: true }),
      ).toBeVisible();
    });

    test("a failed clip load keeps the transcript and a retry control visible", async ({
      page,
    }) => {
      await page.route("**/*.mp4", (route) => route.abort());
      await page.goto(`/watch?id=${lesson.id}`);
      await page
        .getByRole("button", { name: "Play video", exact: true })
        .click();
      await expect(
        page.getByRole("button", { name: "Retry video", exact: true }),
      ).toBeVisible();
      await expect(
        page.getByText(lesson.transcript[0]?.text ?? "", { exact: true }),
      ).toBeVisible();
    });
  });
}
