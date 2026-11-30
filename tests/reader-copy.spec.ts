import { expect, test, type Page } from "@playwright/test";
import { ideas } from "../src/domain/catalog";
import { emptyLibrary, type Library } from "../src/domain/library";
import { storageKey } from "../src/domain/storage";

declare global {
  interface Window {
    captureReaderCopy: (text: string) => Promise<void>;
  }
}

const card = ideas.find(
  (idea) => idea.id === "discovery-darwin-domestic-pigeons",
)!;
const story = "/story?id=story-darwin-origin-of-species";
const source =
  "https://darwin-online.org.uk/content/frameset?itemID=F373&viewtype=text&pageseq=1";
const expectedPublicText = `${card.title}\n\n${card.body}\n\nNoodlepip editorial takeaway\nSource: On the Origin of Species — Charles Darwin\n${source}`;

async function seedPrivateContext(page: Page) {
  const library = emptyLibrary();
  library.readIds.push(card.id);
  library.reviews.push({
    ideaId: card.id,
    dueAt: 2000,
    lastReviewedAt: 1000,
    step: 0,
    attempts: 1,
    suspended: false,
    reflectionRevision: null,
    assessmentRevision: null,
    reflection: "Only my private recall answer belongs here",
  });
  library.collections.push({
    id: "secret-project",
    name: "Secret project collection",
    description: "",
    ideaIds: [card.id],
  });
  await page.addInitScript(({ key, raw }) => localStorage.setItem(key, raw), {
    key: storageKey,
    raw: JSON.stringify(library),
  });
  return library;
}

async function openPublicPreview(page: Page) {
  await page.goto(`${story}&idea=${card.id}`);
  await expect(
    page.getByRole("heading", { name: card.title, exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Share idea", exact: true }).click();
  const preview = page.getByRole("textbox", {
    name: "Share preview text",
    exact: true,
  });
  await expect(preview).toHaveValue(expectedPublicText);
  return preview;
}

test("copying the public card selected in a story includes attribution and excludes its private recall context", async ({
  page,
}) => {
  const copies: string[] = [];
  await page.exposeFunction("captureReaderCopy", (value: string) => {
    copies.push(value);
  });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: (value: string) => window.captureReaderCopy(value),
      },
    });
  });
  const initial = await seedPrivateContext(page);
  await openPublicPreview(page);
  expect(copies).toEqual([]);
  await page
    .getByRole("button", { name: "Copy preview text", exact: true })
    .click();
  await expect.poll(() => copies).toEqual([expectedPublicText]);
  expect(copies[0]).not.toContain(initial.reviews[0].reflection);
  expect(copies[0]).not.toContain("Secret project");
  expect(copies[0]).not.toContain(card.prompt);
  await expect(
    page.getByText("Copied the preview text. Only the text above was copied.", {
      exact: true,
    }),
  ).toBeVisible();
  const saved: Library = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(saved.reviews).toEqual(initial.reviews);
  expect(saved.readIds).toEqual(initial.readIds);
});

test("a rejected public-card copy keeps the exact selectable payload and does not claim a copy", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async () => {
          throw new DOMException(
            "Clipboard permission denied",
            "NotAllowedError",
          );
        },
      },
    });
  });
  await seedPrivateContext(page);
  const preview = await openPublicPreview(page);
  await page
    .getByRole("button", { name: "Copy preview text", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText(
    "Could not copy the preview text.",
  );
  await expect(preview).toHaveValue(expectedPublicText);
  await expect(preview).toHaveAttribute("readonly", "");
  await preview.focus();
  await expect(preview).toBeFocused();
  await expect(
    page.getByText("Copied the preview text. Only the text above was copied.", {
      exact: true,
    }),
  ).toHaveCount(0);
});
