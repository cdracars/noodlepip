import { expect, test } from "@playwright/test";
import { storageKey } from "../src/domain/storage";
import { emptyLibrary } from "../src/domain/library";
import { savePersonalIdea } from "../src/domain/personal-ideas";

declare global {
  interface Window {
    observeNoodlepipShare: (data: ShareData) => Promise<void>;
    observeNoodlepipCopy: (text: string) => Promise<void>;
  }
}

const darwinSource = "/source?id=story-darwin-origin-of-species";
const darwinUrl =
  "https://darwin-online.org.uk/content/frameset?itemID=F373&viewtype=text&pageseq=1";

test("a source overview previews attributed card titles and shares the exact text chosen", async ({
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
  await page.goto(darwinSource);
  await page
    .getByRole("button", { name: "Share source summary", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Preview source summary", exact: true }),
  ).toBeVisible();
  const preview = page.getByRole("textbox", {
    name: "Share preview text",
    exact: true,
  });
  const titlesOnly = await preview.inputValue();
  expect(titlesOnly).toContain("By Charles Darwin");
  expect(titlesOnly).toContain(
    "- How pigeon breeders proved traits can diverge",
  );
  expect(titlesOnly).toContain(
    "Source: On the Origin of Species — Charles Darwin",
  );
  expect(titlesOnly).toContain(darwinUrl);
  expect(titlesOnly).not.toContain("Darwin opened On the Origin");
  expect(titlesOnly).not.toMatch(/pocket|saved|collection|learned|history/i);
  expect(shares).toEqual([]);

  await page.getByRole("radio", { name: "Full cards", exact: true }).click();
  const fullCards = await preview.inputValue();
  expect(fullCards).toContain("Darwin opened On the Origin");
  expect(fullCards).toContain(darwinUrl);

  await page
    .getByRole("button", { name: "Share this summary", exact: true })
    .click();
  await expect.poll(() => shares.length).toBe(1);
  expect(shares[0].text).toBe(fullCards);
  await expect(
    page.getByText(
      "Share request completed. Delivery depends on the app you chose.",
      { exact: true },
    ),
  ).toBeVisible();
});

test("copying a source overview copies the exact text on screen", async ({
  page,
}) => {
  const copied: string[] = [];
  await page.exposeFunction("observeNoodlepipCopy", (text: string) => {
    copied.push(text);
  });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: (text: string) => window.observeNoodlepipCopy(text),
      },
    });
  });
  await page.goto(darwinSource);
  await page
    .getByRole("button", { name: "Share source summary", exact: true })
    .click();
  const preview = page.getByRole("textbox", {
    name: "Share preview text",
    exact: true,
  });
  await page.getByRole("radio", { name: "Full cards", exact: true }).click();
  const shown = await preview.inputValue();
  await page
    .getByRole("button", { name: "Copy preview text", exact: true })
    .click();
  await expect.poll(() => copied.length).toBe(1);
  expect(copied[0]).toBe(shown);
  await expect(
    page.getByText("Copied the preview text. Only the text above was copied.", {
      exact: true,
    }),
  ).toBeVisible();
});

test("unavailable clipboard support keeps selectable text and reports no copy", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: undefined,
    }),
  );
  await page.goto(darwinSource);
  await page
    .getByRole("button", { name: "Share source summary", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Copy preview text", exact: true })
    .click();
  await expect(
    page.getByText(
      "Copying is not available in this browser. Select the preview text and copy it yourself.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(page.getByText("Copied the preview text.")).toHaveCount(0);
  const preview = page.getByRole("textbox", {
    name: "Share preview text",
    exact: true,
  });
  await expect(preview).toHaveAttribute("readonly", "");
  await expect(preview).toBeVisible();
});

test("a rejected clipboard write alerts without claiming success", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async () => {
          throw new DOMException("Denied", "NotAllowedError");
        },
      },
    }),
  );
  await page.goto(darwinSource);
  await page
    .getByRole("button", { name: "Share source summary", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Copy preview text", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText(
    "Could not copy the preview text.",
  );
  await expect(page.getByText("Copied the preview text.")).toHaveCount(0);
  await expect(
    page.getByRole("textbox", { name: "Share preview text", exact: true }),
  ).toBeVisible();
});

test("personal copy and length choices never bypass fresh permission or copy reflections", async ({
  page,
}) => {
  const copied: string[] = [];
  await page.exposeFunction("observeNoodlepipCopy", (text: string) => {
    copied.push(text);
  });
  const library = savePersonalIdea(
    emptyLibrary(),
    {
      title: "A private walk",
      body: "Take the quiet path home.",
      topic: "Attention",
      prompt: "A private prompt?",
    },
    "personal-copy-test",
    1000,
    null,
  );
  library.readIds.push("personal-copy-test");
  library.reviews.push({
    ideaId: "personal-copy-test",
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
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: (text: string) => window.observeNoodlepipCopy(text),
        },
      });
    },
    { key: storageKey, raw: JSON.stringify(library) },
  );
  await page.goto("/personal?id=personal-copy-test");
  await page.getByRole("button", { name: "Share idea", exact: true }).click();
  const copy = page.getByRole("button", {
    name: "Copy preview text",
    exact: true,
  });
  const permission = page.getByRole("checkbox", {
    name: "Allow sharing this personal idea",
    exact: true,
  });
  await expect(copy).toBeDisabled();
  await page.getByRole("radio", { name: "Title only", exact: true }).click();
  await expect(copy).toBeDisabled();
  await expect(permission).not.toBeChecked();
  await permission.click();
  await expect(copy).toBeEnabled();
  const shown = await page
    .getByRole("textbox", { name: "Share preview text", exact: true })
    .inputValue();
  await copy.click();
  await expect.poll(() => copied.length).toBe(1);
  expect(copied[0]).toBe(shown);
  expect(copied[0]).not.toContain("A secret reflection");
  await page
    .getByRole("button", { name: "Close share preview", exact: true })
    .click();
  await page.getByRole("button", { name: "Share idea", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Copy preview text", exact: true }),
  ).toBeDisabled();
});
