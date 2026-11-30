import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import {
  emptyLibrary,
  markRead,
  parseLibrary,
  type Library,
} from "../src/domain/library";
import { savePersonalIdea } from "../src/domain/personal-ideas";
import { storageKey } from "../src/domain/storage";

// S067 first vertical slice. Root moves this to tests/card-image.spec.ts and
// observes RED before adding runtime code. No browser RED is claimed here.
// Seam: actual reader -> dedicated image preview -> real browser PNG download.
// Canvas text calls are forwarded to the real browser renderer; no app module,
// font, Canvas result, Blob, download, or storage implementation is mocked.
//
// Proposed entry: an independent "Export card image" button alongside Share
// idea, not a screenshot of either reader or ordinary text-sharing modal.
// Follow-up slices after this tracer is GREEN:
// - Private images need a fresh unchecked "Allow exporting this personal idea
//   as an image" choice, independent of text-sharing consent; reopening resets
//   it. "Include source in image" starts unchecked on every opening.
// - A valid 6000-unit personal body that cannot fit must keep its complete text
//   equivalent, show "This text does not fit the card image. Choose less text
//   before exporting.", disable Download, and create no file. No truncation or
//   shrinking below 28 image pixels for body/attribution.
// - Cancel/failure/retry and native temporary-file cleanup need separate proof.

declare global {
  interface Window {
    observedCardImageText: {
      text: string;
      fontPixels: number;
      measuredWidth: number;
      maxWidth: number | null;
      scale: number;
    }[];
  }
}

test("an explicit public card image export downloads an attributed 1080 by 1350 PNG with an exact text equivalent and no private data", async ({
  page,
}, testInfo) => {
  const idea = ideas.find(
    (item) => item.id === "discovery-darwin-natural-selection",
  )!;
  const library = markRead(emptyLibrary(), idea.id);
  library.reviews[0].reflection = "Private reflection excluded from the image.";
  const raw = JSON.stringify(library);
  parseLibrary(raw);
  await page.addInitScript(
    ({ key, raw }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
      window.observedCardImageText = [];
      const realFillText = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (
        text: string,
        x: number,
        y: number,
        maxWidth?: number,
      ) {
        if (this.canvas.width === 1080 && this.canvas.height === 1350) {
          const matrix = this.getTransform();
          window.observedCardImageText.push({
            text,
            fontPixels: Number(this.font.match(/([\d.]+)px/)?.[1] ?? 0),
            measuredWidth: this.measureText(text).width,
            maxWidth: maxWidth ?? null,
            scale: Math.min(
              Math.hypot(matrix.a, matrix.b),
              Math.hypot(matrix.c, matrix.d),
            ),
          });
        }
        if (maxWidth === undefined) realFillText.call(this, text, x, y);
        else realFillText.call(this, text, x, y, maxWidth);
      };
    },
    { key: storageKey, raw },
  );
  const downloads: string[] = [];
  page.on("download", (download) =>
    downloads.push(download.suggestedFilename()),
  );
  await page.goto(
    "/story?id=story-darwin-origin-of-species&idea=discovery-darwin-natural-selection",
  );
  // Deliberate story entry saves its reading position. Wait for that action
  // before measuring the image export's separate no-write boundary.
  await expect
    .poll(() =>
      page.evaluate((key) => {
        const current = JSON.parse(localStorage.getItem(key)!);
        return current.discovery.storyPositions[
          "story-darwin-origin-of-species"
        ];
      }, storageKey),
    )
    .toBe(idea.id);
  const before = await page.evaluate(
    (key) => localStorage.getItem(key),
    storageKey,
  );
  const open = page.getByRole("button", {
    name: "Export card image",
    exact: true,
  });
  await expect(open).toBeVisible(); // Expected first RED: this entry is absent.
  await open.click();
  await expect(
    page.getByRole("heading", { name: "Card image preview", exact: true }),
  ).toBeVisible();
  const expectedText = `${idea.title}\n\n${idea.body}\n\nNoodlepip editorial takeaway\nSource: On the Origin of Species — Charles Darwin\nhttps://darwin-online.org.uk/content/frameset?itemID=F373&viewtype=text&pageseq=1`;
  const equivalent = page.getByRole("textbox", {
    name: "Card image text equivalent",
    exact: true,
  });
  await expect(equivalent).toHaveValue(expectedText);
  expect(downloads).toEqual([]);
  const request = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download card image", exact: true })
    .click();
  const download = await request;
  expect(await download.failure()).toBeNull();
  expect(download.suggestedFilename()).toMatch(/\.png$/i);
  const path = await download.path();
  expect(path).not.toBeNull();
  const bytes = await readFile(path!);
  await download.saveAs(testInfo.outputPath("card-image.png"));
  await testInfo.attach("card-image.png", {
    body: bytes,
    contentType: "image/png",
  });
  expect([...bytes.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  expect(bytes.subarray(12, 16).toString("ascii")).toBe("IHDR");
  expect(bytes.readUInt32BE(16)).toBe(1080);
  expect(bytes.readUInt32BE(20)).toBe(1350);
  // Decode actual downloaded bytes in Chromium, rather than trusting dimensions
  // or a test double returned by an app renderer.
  const decoded = await page.evaluate(async (base64) => {
    const binary = atob(base64);
    const bitmap = await createImageBitmap(
      new Blob([Uint8Array.from(binary, (char) => char.charCodeAt(0))], {
        type: "image/png",
      }),
    );
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext("2d")!;
    context.drawImage(bitmap, 0, 0);
    bitmap.close();
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const colors = new Set<number>();
    for (let offset = 0; offset < pixels.length; offset += 4) {
      if (pixels[offset + 3] > 0)
        colors.add(
          (pixels[offset] << 16) |
            (pixels[offset + 1] << 8) |
            pixels[offset + 2],
        );
      if (colors.size >= 3) break;
    }
    return colors.size;
  }, bytes.toString("base64"));
  expect(decoded).toBeGreaterThanOrEqual(3);
  const draws = await page.evaluate(() => window.observedCardImageText);
  const drawn = draws
    .map((draw) => draw.text)
    .join(" ")
    .replace(/\s+/g, " ");
  expect(drawn).toContain(idea.title);
  expect(drawn).toContain(idea.body.replace(/\s+/g, " "));
  expect(drawn).toContain("On the Origin of Species");
  expect(drawn).toContain("Charles Darwin");
  expect(drawn).not.toContain(library.reviews[0].reflection);
  expect(drawn).not.toContain(idea.prompt);
  expect(drawn).not.toContain(idea.id);
  for (const draw of draws.filter(
    (entry) => entry.text.trim() && !/^noodlepip$/i.test(entry.text.trim()),
  )) {
    const compression =
      draw.maxWidth === null || draw.measuredWidth === 0
        ? 1
        : Math.min(1, draw.maxWidth / draw.measuredWidth);
    expect(
      draw.fontPixels * draw.scale * compression,
      `effective image text size for ${draw.text}`,
    ).toBeGreaterThanOrEqual(28);
  }
  await expect(
    page.getByText(
      "Card image download requested. The browser cannot confirm that the file was saved.",
      { exact: true },
    ),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Close card image preview", exact: true })
    .click();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
  expect(downloads).toHaveLength(1);
});

const privateImageId = "personal-image-note";
const privateImageTitle = "A private image note";
const privateImageSource = "https://example.org/private-image-guide";

function privateImageLibrary(
  body = "Keep one useful observation from a quiet walk.",
): Library {
  let library = savePersonalIdea(
    emptyLibrary(),
    {
      title: privateImageTitle,
      body,
      topic: "Learning",
      prompt: "A private practice question excluded from images?",
      sourceAttachment: {
        url: privateImageSource,
        label: "Private field guide",
      },
    },
    privateImageId,
    1000,
    null,
  );
  library = markRead(library, privateImageId);
  library.reviews[0].reflection =
    "A private reflection excluded from all card images.";
  library.collections.push({
    id: "image-notes",
    name: "Image notes",
    description: "A private collection description excluded from images.",
    ideaIds: [privateImageId],
  });
  return library;
}

async function seedImageLibrary(page: Page, library: Library) {
  const raw = JSON.stringify(library);
  parseLibrary(raw);
  await page.addInitScript(
    ({ key, raw }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw },
  );
  return raw;
}

async function openPublicImageReader(page: Page) {
  const idea = ideas.find(
    (item) => item.id === "discovery-darwin-natural-selection",
  )!;
  await seedImageLibrary(page, emptyLibrary());
  await page.goto(`/story?id=story-darwin-origin-of-species&idea=${idea.id}`);
  await expect
    .poll(() =>
      page.evaluate(
        (key) =>
          JSON.parse(localStorage.getItem(key)!).discovery.storyPositions[
            "story-darwin-origin-of-species"
          ],
        storageKey,
      ),
    )
    .toBe(idea.id);
  return page.evaluate((key) => localStorage.getItem(key), storageKey);
}

function imageEquivalent(page: Page) {
  return page.getByRole("textbox", {
    name: "Card image text equivalent",
    exact: true,
  });
}
function imageDownload(page: Page) {
  return page.getByRole("button", { name: "Download card image", exact: true });
}
function imagePermission(page: Page) {
  return page.getByRole("checkbox", {
    name: "Allow exporting this personal idea as an image",
    exact: true,
  });
}
function imageSource(page: Page) {
  return page.getByRole("checkbox", {
    name: "Include source in image",
    exact: true,
  });
}
async function openImage(page: Page) {
  await page
    .getByRole("button", { name: "Export card image", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Card image preview", exact: true }),
  ).toBeVisible();
}
async function closeImage(page: Page) {
  await page
    .getByRole("button", { name: "Close card image preview", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Card image preview", exact: true }),
  ).toHaveCount(0);
}

test("private image consent is separate from text sharing, consumed per export, and source inclusion resets on reopening", async ({
  page,
}) => {
  const library = privateImageLibrary();
  const raw = await seedImageLibrary(page, library);
  const downloads: string[] = [];
  const sourceRequests: string[] = [];
  page.on("download", (download) =>
    downloads.push(download.suggestedFilename()),
  );
  page.on("request", (request) => {
    if (request.url().startsWith("https://example.org/"))
      sourceRequests.push(request.url());
  });
  await page.goto(`/personal?id=${privateImageId}`);
  await expect(
    page.getByRole("heading", { name: privateImageTitle, exact: true }),
  ).toBeVisible();
  // Permission in the ordinary text preview grants no image permission.
  await page.getByRole("button", { name: "Share idea", exact: true }).click();
  await page
    .getByRole("checkbox", {
      name: "Allow sharing this personal idea",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", { name: "Close share preview", exact: true })
    .click();
  await openImage(page);
  await expect(imagePermission(page)).not.toBeChecked();
  await expect(imageSource(page)).not.toBeChecked();
  await expect(imageDownload(page)).toBeDisabled();
  await expect(imageEquivalent(page)).toHaveValue(
    `${privateImageTitle}\n\n${library.personalIdeas[0].body}\n\nA personal idea, shared with Noodlepip.`,
  );
  const initial = await imageEquivalent(page).inputValue();
  expect(initial).not.toContain(library.personalIdeas[0].prompt);
  expect(initial).not.toContain(library.reviews[0].reflection);
  expect(initial).not.toContain(library.collections[1].description);
  expect(initial).not.toContain(privateImageId);
  expect(initial).not.toContain(privateImageSource);
  await imageSource(page).click();
  await expect(imageEquivalent(page)).toHaveValue(
    /Source: Private field guide\nhttps:\/\/example\.org\/private-image-guide$/,
  );
  await expect(imageDownload(page)).toBeDisabled();
  expect(downloads).toEqual([]);
  await imagePermission(page).click();
  await expect(imageDownload(page)).toBeEnabled();
  const pending = page.waitForEvent("download");
  await imageDownload(page).click();
  expect(await (await pending).failure()).toBeNull();
  await expect(imagePermission(page)).not.toBeChecked();
  await expect(imageDownload(page)).toBeDisabled();
  await closeImage(page);
  await openImage(page);
  await expect(imagePermission(page)).not.toBeChecked();
  await expect(imageSource(page)).not.toBeChecked();
  await expect(imageEquivalent(page)).toHaveValue(initial);
  await expect(imageDownload(page)).toBeDisabled();
  await closeImage(page);
  expect(downloads).toHaveLength(1);
  expect(sourceRequests).toEqual([]);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(raw);
});

test("overflow keeps the complete private text, blocks download and recovers only after an explicit title-only choice", async ({
  page,
}) => {
  const body = "A".repeat(6000);
  const library = privateImageLibrary(body);
  const raw = await seedImageLibrary(page, library);
  const downloads: string[] = [];
  page.on("download", (download) =>
    downloads.push(download.suggestedFilename()),
  );
  await page.goto(`/personal?id=${privateImageId}`);
  await openImage(page);
  const fullText = `${privateImageTitle}\n\n${body}\n\nA personal idea, shared with Noodlepip.`;
  await expect(imageEquivalent(page)).toHaveValue(fullText);
  await expect(page.getByRole("alert")).toContainText(
    "This text does not fit the card image. Choose less text before exporting.",
  );
  await imagePermission(page).click();
  await expect(imageDownload(page)).toBeDisabled();
  expect(downloads).toEqual([]);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(raw);
  await page
    .getByRole("button", { name: "Image text: Title only", exact: true })
    .click();
  await expect(imageEquivalent(page)).toHaveValue(
    `${privateImageTitle}\n\nA personal idea, shared with Noodlepip.`,
  );
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(imagePermission(page)).not.toBeChecked();
  await imagePermission(page).click();
  await expect(imageDownload(page)).toBeEnabled();
  const pending = page.waitForEvent("download");
  await imageDownload(page).click();
  expect(await (await pending).failure()).toBeNull();
  await closeImage(page);
  expect(downloads).toHaveLength(1);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(raw);
});

test("an unavailable Canvas context preserves the text equivalent and an explicit retry can download", async ({
  page,
}) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("fail-image-context", "yes");
    const realGetContext = HTMLCanvasElement.prototype.getContext;
    Reflect.set(
      HTMLCanvasElement.prototype,
      "getContext",
      function (
        this: HTMLCanvasElement,
        contextId: string,
        ...args: unknown[]
      ) {
        if (
          this.width === 1080 &&
          this.height === 1350 &&
          sessionStorage.getItem("fail-image-context") === "yes"
        )
          return null;
        return Reflect.apply(realGetContext, this, [contextId, ...args]);
      },
    );
  });
  const before = await openPublicImageReader(page);
  const downloads: string[] = [];
  page.on("download", (download) =>
    downloads.push(download.suggestedFilename()),
  );
  await openImage(page);
  const text = await imageEquivalent(page).inputValue();
  await expect(page.getByRole("alert")).toContainText(
    "Could not prepare the card image.",
  );
  await expect(imageDownload(page)).toBeDisabled();
  expect(downloads).toEqual([]);
  await page.evaluate(() => sessionStorage.removeItem("fail-image-context"));
  await page
    .getByRole("button", { name: "Retry card image preview", exact: true })
    .click();
  await expect(imageEquivalent(page)).toHaveValue(text);
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(imageDownload(page)).toBeEnabled();
  const pending = page.waitForEvent("download");
  await imageDownload(page).click();
  expect(await (await pending).failure()).toBeNull();
  await closeImage(page);
  expect(downloads).toHaveLength(1);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
});

test("closing a prepared card image cancels before any download and returns focus without changing the library", async ({
  page,
}) => {
  const before = await openPublicImageReader(page);
  const downloads: string[] = [];
  page.on("download", (download) =>
    downloads.push(download.suggestedFilename()),
  );
  await openImage(page);
  await expect(imageDownload(page)).toBeEnabled();
  await closeImage(page);
  await expect(
    page.getByRole("button", { name: "Export card image", exact: true }),
  ).toBeFocused();
  expect(downloads).toEqual([]);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(before);
});

test("a stale private collection blocks an image export while preserving its frozen text, source choice and consent", async ({
  page,
  context,
}) => {
  const library = privateImageLibrary();
  await seedImageLibrary(page, library);
  const downloads: string[] = [];
  page.on("download", (download) =>
    downloads.push(download.suggestedFilename()),
  );
  await page.goto("/personal?collection=image-notes");
  await expect(
    page.getByRole("heading", { name: privateImageTitle, exact: true }),
  ).toBeVisible();
  await openImage(page);
  await imageSource(page).click();
  await imagePermission(page).click();
  await expect(imageDownload(page)).toBeEnabled();
  const frozenText = await imageEquivalent(page).inputValue();
  const current = library.personalIdeas[0];
  const changed = savePersonalIdea(
    library,
    {
      title: "A revised image note",
      body: "The latest writing replaces the original observation.",
      prompt: current.prompt,
      topic: current.topic,
      sourceAttachment: current.sourceAttachment,
    },
    current.id,
    2000,
    current,
  );
  const latestRaw = JSON.stringify(changed);
  parseLibrary(latestRaw);
  const writer = await context.newPage();
  await writer.goto("/personal");
  await writer.evaluate(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: latestRaw,
  });
  await writer.close();
  await imageDownload(page).click();
  await expect(
    page
      .getByRole("alert")
      .filter({
        hasText:
          "This writing or collection changed. Reopen its current version before exporting.",
      }),
  ).toBeVisible();
  await expect(imageEquivalent(page)).toHaveValue(frozenText);
  await expect(imageSource(page)).toBeChecked();
  await expect(imagePermission(page)).toBeChecked();
  expect(downloads).toEqual([]);
  expect(
    await page.evaluate((key) => localStorage.getItem(key), storageKey),
  ).toBe(latestRaw);
  await closeImage(page);
  await page
    .getByRole("button", { name: "Reopen private collection", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "A revised image note", exact: true }),
  ).toBeVisible();
  await openImage(page);
  await expect(imageEquivalent(page)).toHaveValue(
    /The latest writing replaces the original observation\./,
  );
  await expect(imageSource(page)).not.toBeChecked();
  await expect(imagePermission(page)).not.toBeChecked();
  await closeImage(page);
  expect(downloads).toEqual([]);
});
