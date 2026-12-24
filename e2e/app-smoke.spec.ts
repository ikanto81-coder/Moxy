import { expect, test } from "@playwright/test";

test("public landing, dashboard, catalog and studio routes render", async ({ page }) => {
  for (const route of ["/", "/app", "/app/catalog", "/studio"]) {
    const response = await page.goto(route);
    expect(response?.ok(), `Expected ${route} to load`).toBeTruthy();
    await expect(page.locator("body")).not.toBeEmpty();
  }
});

test("catalog template API serves the checked-in T-shirt asset and print zone", async ({ request }) => {
  const response = await request.get("/api/catalog/tshirt-classic/template");
  expect(response.status()).toBe(200);
  const payload = await response.json();
  expect(payload.id).toBe("tshirt-classic");
  expect(payload.baseUrl).toContain("basic_tshirt_front.png");
  expect(payload.maskDataUrl).toMatch(/^data:image\/png;base64,/);
  expect(payload.area.width).toBeGreaterThan(0);
  expect(payload.area.height).toBeGreaterThan(0);
  const image = await request.get(payload.baseUrl);
  expect(image.ok()).toBeTruthy();
});

test("studio can load the catalog product template", async ({ page }) => {
  await page.goto("/studio");
  await page.getByRole("button", { name: "Load product template" }).click();
  await expect(page.getByRole("status")).toContainText("visual mask calibration is still required");
  await expect(page.locator('input[type="file"]').first()).toHaveAttribute("type", "file");
  await expect(page.getByText("classic-tshirt-front.png")).toBeVisible();
});


test("studio saves and reopens a project in browser-local storage", async ({ page }) => {
  await page.goto("/studio");
  await page.getByRole("textbox", { name: "Project name" }).fill("Browser persistence check");
  await page.getByRole("button", { name: "Save project" }).click();
  await expect(page.getByRole("status")).toContainText("Project saved in this browser.");
  const projectPicker = page.getByRole("combobox", { name: "Saved projects" });
  await expect(projectPicker.locator("option", { hasText: "Browser persistence check" })).toHaveCount(1);
  const savedOption = projectPicker.locator("option", { hasText: "Browser persistence check" });
  const savedValue = await savedOption.getAttribute("value");
  expect(savedValue).toBeTruthy();
  await projectPicker.selectOption(savedValue!);
  await page.getByRole("button", { name: "Reopen project" }).click();
  await expect(page.getByRole("status")).toContainText("Project reopened.");
  await expect(page.getByRole("textbox", { name: "Project name" })).toHaveValue("Browser persistence check");
});


test("studio remains usable at a narrow mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/studio");
  await expect(page.getByRole("button", { name: "Load product template" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Render mockup" })).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
});
