import { expect, test } from "@playwright/test";
import { videos } from "../src/domain/videos";

test("an opaque online publisher error keeps its guide and allows one explicit retry without pretending to inspect the frame", async ({
  page,
}) => {
  const source = videos.find((video) => video.kind === "source")!;
  let requests = 0;
  await page.route("https://www.youtube-nocookie.com/**", (route) => {
    requests += 1;
    return route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>Publisher unavailable fixture</title><p>This video is unavailable.</p>",
    });
  });
  await page.goto(`/watch?id=${source.id}`);
  await page
    .getByRole("button", { name: "Load source video", exact: true })
    .click();
  await expect.poll(() => requests).toBe(1);
  await expect(
    page.getByRole("link", { name: /Open publisher\/source/ }),
  ).toBeVisible();
  await expect(page.getByText(source.transcript[0].text)).toBeVisible();
  await page
    .getByRole("button", { name: "Retry source video", exact: true })
    .click();
  await expect.poll(() => requests).toBe(2);
  await expect(page.getByTestId("source-video")).toHaveCount(1);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("an offline source-video load shows a fallback, keeps the publisher link and guide usable, and one explicit retry mounts one new iframe", async ({
  page,
  context,
}) => {
  const source = videos.find((video) => video.kind === "source");
  if (!source) throw new Error("The source-video pilot has no source lesson.");
  const guideCue = source.transcript[0]?.text;
  if (!guideCue) throw new Error("The source-video pilot has no guide text.");
  let requests = 0;
  await page.route("https://www.youtube-nocookie.com/**", (route) => {
    requests += 1;
    return route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>Publisher player fixture</title>",
    });
  });
  await page.goto(`/watch?id=${source.id}`);
  await expect(
    page.getByRole("button", { name: "Load source video", exact: true }),
  ).toBeVisible();

  await context.setOffline(true);
  await page
    .getByRole("button", { name: "Load source video", exact: true })
    .click();

  await expect(page.getByRole("alert")).toContainText(
    "The source player could not load",
  );
  await expect(page.getByTestId("source-video")).toHaveCount(0);
  expect(requests).toBe(0);
  await expect(
    page.getByRole("link", { name: /Open publisher\/source/ }),
  ).toBeVisible();
  await expect(page.getByText("Viewing guide", { exact: true })).toBeVisible();
  await expect(page.getByText(guideCue)).toBeVisible();

  await context.setOffline(false);
  await page
    .getByRole("button", { name: "Retry source video", exact: true })
    .click();

  await expect(page.getByTestId("source-video")).toHaveCount(1);
  await expect(page.getByTestId("source-video")).toHaveAttribute(
    "src",
    /^https:\/\/www\.youtube-nocookie\.com\/embed\//,
  );
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect.poll(() => requests).toBe(1);
  // Detectable loss of connectivity also detaches an already loaded frame.
  await context.setOffline(true);
  await expect(page.getByRole("alert")).toContainText(
    "The source player could not load",
  );
  await expect(page.getByTestId("source-video")).toHaveCount(0);
  await expect(page.getByText(guideCue)).toBeVisible();
  await context.setOffline(false);
  await page
    .getByRole("button", { name: "Retry source video", exact: true })
    .click();
  await expect(page.getByTestId("source-video")).toHaveCount(1);
  await expect.poll(() => requests).toBe(2);
});
