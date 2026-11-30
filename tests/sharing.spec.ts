import { expect, test } from "@playwright/test";
import { storageKey } from "../src/domain/storage";
import { emptyLibrary } from "../src/domain/library";
import { savePersonalIdea } from "../src/domain/personal-ideas";

declare global {
  interface Window {
    observeNoodlepipShare: (data: ShareData) => Promise<void>;
  }
}

const sourcedReader =
  "/story?id=story-darwin-origin-of-species&idea=discovery-darwin-natural-selection";

test("sharing previews the exact attributed takeaway and sends only after an explicit tap", async ({
  page,
}) => {
  const shares: ShareData[] = [];
  await page.exposeFunction("observeNoodlepipShare", (data: ShareData) => {
    shares.push(data);
  });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: (data: ShareData) => window.observeNoodlepipShare(data),
    });
  });
  await page.goto(sourcedReader);
  await page.getByRole("button", { name: "Share idea", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Preview sharing", exact: true }),
  ).toBeVisible();
  const preview = page.getByRole("textbox", {
    name: "Share preview text",
    exact: true,
  });
  const text = await preview.inputValue();
  expect(text).toContain("Source: On the Origin of Species — Charles Darwin");
  expect(text).toContain("https://darwin-online.org.uk/");
  expect(text).not.toContain("localhost");
  expect(shares).toEqual([]);
  await page
    .getByRole("button", { name: "Close share preview", exact: true })
    .click();
  expect(shares).toEqual([]);
  await page.getByRole("button", { name: "Share idea", exact: true }).click();
  await page
    .getByRole("button", { name: "Share this idea", exact: true })
    .click();
  await expect.poll(() => shares.length).toBe(1);
  expect(shares[0].text).toBe(text);
  expect(shares[0].url).toBeUndefined();
  await expect(
    page.getByText(
      "Share request completed. Delivery depends on the app you chose.",
      { exact: true },
    ),
  ).toBeVisible();
});

test("cancelled and failed sharing retain the preview and allow a retry", async ({
  page,
}) => {
  await page.addInitScript(() => {
    let attempts = 0;
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async () => {
        attempts++;
        if (attempts === 1) throw new DOMException("Cancelled", "AbortError");
        if (attempts === 2) throw new Error("Unavailable share target");
      },
    });
  });
  await page.goto(sourcedReader);
  await page.getByRole("button", { name: "Share idea", exact: true }).click();
  const preview = page.getByRole("textbox", {
    name: "Share preview text",
    exact: true,
  });
  const initial = await preview.inputValue();
  const share = page.getByRole("button", {
    name: "Share this idea",
    exact: true,
  });
  await share.click();
  await expect(
    page.getByText("Sharing cancelled. Nothing was marked as sent.", {
      exact: true,
    }),
  ).toBeVisible();
  await share.click();
  await expect(page.getByRole("alert")).toContainText("Could not open sharing");
  await expect(preview).toHaveValue(initial);
  await expect(share).toBeEnabled();
  await share.click();
  await expect(
    page.getByText(
      "Share request completed. Delivery depends on the app you chose.",
      { exact: true },
    ),
  ).toBeVisible();
});

test("personal ideas require permission for each preview and never share reflections or library metadata", async ({
  page,
}) => {
  const shares: ShareData[] = [];
  await page.exposeFunction("observeNoodlepipShare", (data: ShareData) => {
    shares.push(data);
  });
  const library = savePersonalIdea(
    emptyLibrary(),
    {
      title: "A private walk",
      body: "Take the quiet path home.",
      topic: "Attention",
      prompt: "A private prompt?",
    },
    "personal-share-test",
    1000,
    null,
  );
  library.readIds.push("personal-share-test");
  library.reviews.push({
    ideaId: "personal-share-test",
    dueAt: 2000,
    lastReviewedAt: 1000,
    step: 0,
    attempts: 1,
    suspended: false,
    reflectionRevision: null,
    assessmentRevision: null,
    reflection: "A secret reflection",
  });
  await page.addInitScript(
    ({ key, raw }) => {
      localStorage.setItem(key, raw);
      Object.defineProperty(navigator, "share", {
        configurable: true,
        value: (data: ShareData) => window.observeNoodlepipShare(data),
      });
    },
    { key: storageKey, raw: JSON.stringify(library) },
  );
  await page.goto("/personal?id=personal-share-test");
  await page.getByRole("button", { name: "Share idea", exact: true }).click();
  const share = page.getByRole("button", {
    name: "Share this idea",
    exact: true,
  });
  const permission = page.getByRole("checkbox", {
    name: "Allow sharing this personal idea",
    exact: true,
  });
  await expect(share).toBeDisabled();
  const preview = await page
    .getByRole("textbox", { name: "Share preview text", exact: true })
    .inputValue();
  expect(preview).toContain("Take the quiet path home.");
  expect(preview).not.toContain("A secret reflection");
  expect(preview).not.toContain("A private prompt");
  expect(preview).not.toContain("personal-share-test");
  await permission.click();
  await expect(share).toBeEnabled();
  await share.click();
  await expect.poll(() => shares.length).toBe(1);
  expect(shares[0].text).toBe(preview);
  await page
    .getByRole("button", { name: "Close share preview", exact: true })
    .click();
  await page.getByRole("button", { name: "Share idea", exact: true }).click();
  await expect(permission).not.toBeChecked();
  await expect(share).toBeDisabled();
});

test("browsers without sharing keep an accessible selectable-text fallback", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: undefined,
    }),
  );
  await page.goto(sourcedReader);
  await page.getByRole("button", { name: "Share idea", exact: true }).click();
  await page
    .getByRole("button", { name: "Share this idea", exact: true })
    .click();
  await expect(
    page.getByText(
      "Sharing is not available in this browser. Select and copy the preview text instead.",
      { exact: true },
    ),
  ).toBeVisible();
  const preview = page.getByRole("textbox", {
    name: "Share preview text",
    exact: true,
  });
  await expect(preview).toBeVisible();
  await expect(preview).toHaveAttribute("readonly", "");
});
