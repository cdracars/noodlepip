import { expect, test } from "@playwright/test";
import { videos } from "../src/domain/videos";

test("an older Play completion cannot pause a newer Play on the same clip", async ({
  page,
}) => {
  await page.addInitScript(() => {
    let paused = true;
    const pending: (() => void)[] = [];
    HTMLMediaElement.prototype.play = function () {
      const video = this;
      paused = false;
      Object.defineProperty(video, "paused", {
        configurable: true,
        get: () => paused,
      });
      return new Promise<void>((resolve) =>
        pending.push(() => {
          video.dispatchEvent(new Event("play"));
          resolve();
        }),
      );
    };
    HTMLMediaElement.prototype.pause = function () {
      paused = true;
      this.dispatchEvent(new Event("pause"));
    };
    window.addEventListener("complete-first-play", () => pending[0]?.());
    window.addEventListener("complete-second-play", () => pending[1]?.());
  });
  await page.goto("/watch?id=video-selection");
  await page.getByRole("button", { name: "Play video", exact: true }).click();
  await page.getByRole("button", { name: "Play video", exact: true }).click();
  await page.evaluate(() =>
    window.dispatchEvent(new Event("complete-second-play")),
  );
  await expect(
    page.getByRole("button", { name: "Pause video", exact: true }),
  ).toBeVisible();
  await page.evaluate(() =>
    window.dispatchEvent(new Event("complete-first-play")),
  );
  await expect(page.getByTestId("lesson-video")).toHaveJSProperty(
    "paused",
    false,
  );
});

test("a bundled video waits for a tap, decodes and advances, then pauses", async ({
  page,
}) => {
  await page.goto("/watch?id=video-selection");
  const video = page.getByTestId("lesson-video");
  await expect(video).toHaveJSProperty("paused", true);
  await expect(video).not.toHaveAttribute("src", /.+/);
  await page.getByRole("button", { name: "Play video", exact: true }).click();
  await expect
    .poll(() =>
      video.evaluate((element: HTMLVideoElement) => element.currentTime),
    )
    .toBeGreaterThan(0.2);
  await page.getByRole("button", { name: "Pause video", exact: true }).click();
  await expect(video).toHaveJSProperty("paused", true);
});

test("video and narration replace one another rather than playing together", async ({
  page,
}) => {
  await page.addInitScript(() => {
    let speaking = false;
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        get speaking() {
          return speaking;
        },
        speak(utterance: SpeechSynthesisUtterance) {
          speaking = true;
          utterance.onstart?.(new SpeechSynthesisEvent("start", { utterance }));
        },
        cancel() {
          speaking = false;
        },
        getVoices: () => [],
      },
    });
  });
  await page.goto("/watch?id=video-selection");
  const video = page.getByTestId("lesson-video");
  await page.getByRole("button", { name: "Play video", exact: true }).click();
  await expect
    .poll(() =>
      video.evaluate((element: HTMLVideoElement) => element.currentTime),
    )
    .toBeGreaterThan(0.2);
  await page.getByRole("button", { name: "Listen", exact: true }).click();
  await expect(video).toHaveJSProperty("paused", true);
  await expect
    .poll(() => page.evaluate(() => speechSynthesis.speaking))
    .toBe(true);
  await page.getByRole("button", { name: "Play video", exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => speechSynthesis.speaking))
    .toBe(false);
  await expect(video).toHaveJSProperty("paused", false);
});

test("backgrounding a video stops it and foregrounding does not restart it", async ({
  page,
}) => {
  await page.goto("/watch?id=video-selection");
  const video = page.getByTestId("lesson-video");
  await page.getByRole("button", { name: "Play video", exact: true }).click();
  await expect
    .poll(() =>
      video.evaluate((element: HTMLVideoElement) => element.currentTime),
    )
    .toBeGreaterThan(0.2);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(video).toHaveJSProperty("paused", true);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(video).toHaveJSProperty("paused", true);
});

test("a source player makes no publisher request before explicit online loading", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const source = videos.find(
    (video) => video.id === "source-high-plains-groundwater",
  );
  if (!source) throw new Error("Missing the approved USGS source lesson.");
  const requests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).hostname.includes("youtube"))
      requests.push(request.url());
  });
  await page.route("https://www.youtube-nocookie.com/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>Publisher player fixture</title>",
    }),
  );
  await page.goto(`/watch?id=${source.id}`);
  await expect(
    page.getByText(/U[.]S[.] Geological Survey.*External publisher video/),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Viewing guide" })).toBeVisible();
  await expect(page.getByText(/0:56.*Texas Panhandle/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Load source video", exact: true }),
  ).toBeVisible();
  expect(requests).toEqual([]);
  await expect(page.getByTestId("source-video")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Load source video", exact: true })
    .click();
  await expect(page.getByTestId("source-video")).toHaveAttribute(
    "src",
    /^https:\/\/www\.youtube-nocookie\.com\/embed\/3rSnf-u0bzc(?:\?|$)/,
  );
  await expect.poll(() => requests.length).toBeGreaterThan(0);
  const frame = await page.getByTestId("source-video").boundingBox();
  expect(frame?.width).toBeGreaterThanOrEqual(200);
  expect(frame?.height).toBeGreaterThanOrEqual(200);
  await page
    .getByRole("button", { name: "Unload source video", exact: true })
    .click();
  await expect(page.getByTestId("source-video")).toHaveCount(0);
});
