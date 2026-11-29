import { expect, test, type Page } from "@playwright/test";
import { emptyLibrary, markRead } from "../src/domain/library";
import { ideas } from "../src/domain/catalog";
import { storageKey } from "../src/domain/storage";

async function open(page: Page) {
  const library = markRead(emptyLibrary(), ideas[0].id);
  await page.addInitScript(
    ({ key, raw }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
    },
    { key: storageKey, raw: JSON.stringify(library) },
  );
  await page.goto("/activity?id=seasons-lab");
  await expect(
    page.getByRole("heading", {
      name: "Seasons lab: tilt the year",
      exact: true,
    }),
  ).toBeVisible();
  return library;
}

test("a keyboard reader predicts, changes tilt and distance, and reads the bounded model at 320px without learning", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const before = await open(page);
  const prediction = page.getByRole("button", {
    name: "Your prediction: Lower noon Sun",
    exact: true,
  });
  await prediction.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByText(
      "Starting prediction: Lower noon Sun. Now compare it with the model.",
      { exact: true },
    ),
  ).toBeFocused();
  await expect(page.getByTestId("seasons-altitude")).toHaveText(
    "Solar-noon altitude: 68.44 degrees",
  );
  const noTilt = page.getByRole("button", {
    name: "Axial tilt: 0 degrees",
    exact: true,
  });
  await noTilt.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("seasons-altitude")).toHaveText(
    "Solar-noon altitude: 45.00 degrees",
  );
  await expect(page.getByTestId("seasons-daylight")).toHaveText(
    "Geometric daylight: 12.00 hours",
  );
  await page
    .getByRole("button", {
      name: "Sun distance (illustrative): 0.98 AU",
      exact: true,
    })
    .click();
  await expect(page.getByTestId("seasons-altitude")).toHaveText(
    "Solar-noon altitude: 45.00 degrees",
  );
  await page
    .getByRole("button", {
      name: "Sun distance (illustrative): 1.02 AU",
      exact: true,
    })
    .click();
  await expect(page.getByTestId("seasons-daylight")).toHaveText(
    "Geometric daylight: 12.00 hours",
  );
  await expect(
    page.getByText(
      /No atmosphere, solar-disk width, terrain or orbital eccentricity/,
    ),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  const after = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(after.readIds).toEqual(before.readIds);
  expect(after.reviews).toEqual(before.reviews);
  expect(after.learningEvents).toEqual(before.learningEvents);
});

test("seasons practice reuses the authored distance explanation and reset discards choices without grading", async ({
  page,
}) => {
  const before = await open(page);
  await page
    .getByRole("button", { name: "Skip prediction and explore", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: "Check answer: The two hemispheres have opposite seasons at one time.",
      exact: true,
    })
    .click();
  await expect(
    page.getByText(
      "The hemispheres share nearly the same distance from the Sun yet have opposite seasons. A lopsided orbit is real, but its distance change is not what causes them.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("link", {
      name: "Read the check source (needs internet)",
      exact: true,
    }),
  ).toHaveAttribute("href", "https://spaceplace.nasa.gov/seasons/en/");
  await page
    .getByRole("button", { name: "Reset activity", exact: true })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Your prediction: Lower noon Sun",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByTestId("seasons-altitude")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Skip prediction and explore", exact: true })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Axial tilt: 23.44 degrees",
      exact: true,
    }),
  ).toHaveAttribute("aria-pressed", "true");
  const after = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    storageKey,
  );
  expect(after.readIds).toEqual(before.readIds);
  expect(after.reviews).toEqual(before.reviews);
});

test("pole controls expose continuous daylight, polar night and the horizon boundary honestly", async ({
  page,
}) => {
  await open(page);
  await page
    .getByRole("button", { name: "Skip prediction and explore", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Latitude: North Pole", exact: true })
    .click();
  await expect(page.getByTestId("seasons-daylight")).toHaveText(
    "Geometric daylight: 24.00 hours",
  );
  await page
    .getByRole("button", {
      name: "Orbit phase: December solstice phase",
      exact: true,
    })
    .click();
  await expect(page.getByTestId("seasons-daylight")).toHaveText(
    "Geometric daylight: 0.00 hours",
  );
  await page
    .getByRole("button", {
      name: "Orbit phase: March equinox phase",
      exact: true,
    })
    .click();
  await expect(page.getByTestId("seasons-daylight")).toHaveText(
    "Geometric daylight: not assigned at the horizon boundary",
  );
  await expect(
    page.getByText(
      "At this exact pole/equinox boundary, the point Sun stays on the horizon all day. This model does not assign daylight hours.",
      { exact: true },
    ),
  ).toBeVisible();
});
