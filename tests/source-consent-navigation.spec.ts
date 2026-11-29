import { expect, test, type Page } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { emptyLibrary } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";

const mouse = {
  id: "source-natural-selection",
  ideaId: "discovery-darwin-natural-selection",
  youtubeId: "sjeSEngKGrg",
  title: "Natural Selection and the Rock Pocket Mouse",
};
const webb = {
  id: "source-webb-infrared",
  youtubeId: "s-RfPJjPM5Y",
  title: "Webb's infrared universe",
};

/** The external player is the only stub; all navigation and consent UI are real. */
async function observePublisherRequests(page: Page) {
  const requests: string[] = [];
  page.on("request", (request) => {
    const host = new URL(request.url()).hostname;
    if (/(?:youtube|youtube-nocookie|ytimg|googlevideo)\.com$/.test(host))
      requests.push(request.url());
  });
  await page.route("https://www.youtube-nocookie.com/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>Isolated publisher player fixture</title>",
    }),
  );
  return requests;
}

async function expectFreshConsent(
  page: Page,
  requests: string[],
  count: number,
) {
  await expect(page.getByTestId("source-video")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Load source video", exact: true }),
  ).toBeVisible();
  expect(requests).toHaveLength(count);
}

async function loadSource(page: Page, youtubeId: string) {
  await page
    .getByRole("button", { name: "Load source video", exact: true })
    .click();
  const frame = page.getByTestId("source-video");
  await expect(frame).toHaveCount(1);
  await expect(frame).toHaveAttribute(
    "src",
    `https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0&playsinline=1`,
  );
  return frame;
}

test("a source player left underneath its story detaches and requires fresh consent on Return", async ({
  page,
}) => {
  const requests = await observePublisherRequests(page);
  await page.goto(`/watch?id=${mouse.id}`);
  await expectFreshConsent(page, requests, 0);
  await loadSource(page, mouse.youtubeId);
  await expect.poll(() => requests.length).toBe(1);
  await page.getByRole("link", { name: /^Read the source story/ }).click();
  await expect(page).toHaveURL(/\/story\?.*id=story-darwin-origin-of-species/);
  // The watch screen remains below this pushed story. No hidden iframe may survive.
  await expect(page.getByTestId("source-video")).toHaveCount(0);
  await page.getByRole("button", { name: "Return", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/watch\\?id=${mouse.id}$`));
  await expectFreshConsent(page, requests, 1);
  await loadSource(page, mouse.youtubeId);
  await expect.poll(() => requests.length).toBe(2);
});

test("opening a publisher from the mounted Watch feed does not retain its consent after returning to the same card", async ({
  page,
}) => {
  const requests = await observePublisherRequests(page);
  const library = emptyLibrary();
  library.discovery.onboardingDone = true;
  library.discovery.dismissedIds = ideas
    .filter((idea) => idea.id !== mouse.ideaId)
    .map((idea) => idea.id);
  await page.addInitScript(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: JSON.stringify(library),
  });
  await page.goto("/?format=watch");
  const sourceLink = () =>
    page.getByTestId("active-card").getByRole("link", {
      name: `Watch source video: ${mouse.title} →`,
      exact: true,
    });
  await sourceLink().click();
  await expectFreshConsent(page, requests, 0);
  await loadSource(page, mouse.youtubeId);
  await expect.poll(() => requests.length).toBe(1);
  await page.getByRole("link", { name: /^Back to feed/ }).click();
  await expect(page.getByTestId("active-card")).toBeVisible();
  await expect(page.getByTestId("source-video")).toHaveCount(0);
  await sourceLink().click();
  await expectFreshConsent(page, requests, 1);
  await loadSource(page, mouse.youtubeId);
  await expect.poll(() => requests.length).toBe(2);
});

test("a different publisher entry never inherits an earlier entry's loaded player or permission", async ({
  page,
}) => {
  const requests = await observePublisherRequests(page);
  await page.goto(`/watch?id=${mouse.id}`);
  await loadSource(page, mouse.youtubeId);
  await expect.poll(() => requests.length).toBe(1);
  await page.getByRole("link", { name: /^Explore/ }).click();
  await expect(page.getByTestId("source-video")).toHaveCount(0);
  await page
    .getByRole("link", { name: "Watch video lessons", exact: true })
    .click();
  await page.getByRole("link", { name: webb.title, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/watch\\?id=${webb.id}$`));
  await expectFreshConsent(page, requests, 1);
  await loadSource(page, webb.youtubeId);
  await expect.poll(() => requests.length).toBe(2);
  expect(requests[1]).toContain(`/embed/${webb.youtubeId}?`);
  expect(requests[1]).not.toContain(mouse.youtubeId);
});
