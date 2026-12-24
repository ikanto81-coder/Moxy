import { expect, test } from "@playwright/test";

test("health endpoint reports service liveness without claiming product readiness", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toContain("no-store");
  await expect(response.json()).resolves.toMatchObject({
    service: "moxy",
    status: "ok",
    runtime: "nodejs",
    renderer: "sharp",
  });
});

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
  await expect(page.getByText(/visual mask calibration is still required/)).toBeVisible();
  await expect(page.locator('input[type="file"]')).toHaveCount(1);
  await expect(page.getByText("Your design *")).toBeVisible();
});


test("studio saves and reopens a project in browser-local storage", async ({ page }) => {
  await page.goto("/studio");
  await page.getByRole("textbox", { name: "Project name" }).fill("Browser persistence check");
  await page.getByRole("button", { name: "Save project" }).click();
  await expect(page.getByText("Project saved in this browser.")).toBeVisible();
  const projectPicker = page.getByRole("combobox", { name: "Saved projects" });
  await expect(projectPicker.locator("option", { hasText: "Browser persistence check" })).toHaveCount(1);
  const savedOption = projectPicker.locator("option", { hasText: "Browser persistence check" });
  const savedValue = await savedOption.getAttribute("value");
  expect(savedValue).toBeTruthy();
  await projectPicker.selectOption(savedValue!);
  await page.getByRole("button", { name: "Reopen project" }).click();
  await expect(page.getByText("Project reopened. Render again to refresh its preview.")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Project name" })).toHaveValue("Browser persistence check");
});


test("studio remains usable at a narrow mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/studio");
  await expect(page.getByText("Your design *")).toBeVisible();
  await expect(page.getByRole("button", { name: "Render mockup" })).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
});


test("render API produces a real PNG mockup from uploaded images", async ({ request }) => {
  const sharp = (await import("sharp")).default;
  const base = await sharp({ create: { width: 8, height: 8, channels: 3, background: "#777777" } }).png().toBuffer();
  const artwork = await sharp({ create: { width: 4, height: 4, channels: 4, background: { r: 220, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
  const mask = await sharp({ create: { width: 4, height: 4, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } } }).png().toBuffer();
  const response = await request.post("/api/mockup/render", {
    multipart: {
      base: { name: "base.png", mimeType: "image/png", buffer: base },
      artwork: { name: "artwork.png", mimeType: "image/png", buffer: artwork },
      mask: { name: "mask.png", mimeType: "image/png", buffer: mask },
      area: JSON.stringify({ left: 2, top: 2, width: 4, height: 4 }),
      placement: JSON.stringify({ x: 0.75, y: 0.5, scaleX: 0.5, scaleY: 0.5, rotation: 0 }),
      format: "png",
      quality: "92",
    },
  });
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("image/png");
  const output = Buffer.from(await response.body());
  const metadata = await sharp(output).metadata();
  expect(metadata.width).toBe(8);
  expect(metadata.height).toBe(8);
  expect(metadata.format).toBe("png");
  const { data, info } = await sharp(output).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const pixel = (x: number, y: number) => [...data.subarray((y * info.width + x) * 4, (y * info.width + x) * 4 + 3)];
  expect(pixel(5, 4)).toEqual([220, 30, 60]);
  expect(pixel(3, 4)).toEqual([119, 119, 119]);
});

test("render API exports PNG, JPEG and WebP with matching response headers", async ({ request }) => {
  const sharp = (await import("sharp")).default;
  const base = await sharp({ create: { width: 12, height: 10, channels: 3, background: "#777777" } }).png().toBuffer();
  const artwork = await sharp({ create: { width: 6, height: 4, channels: 4, background: { r: 220, g: 30, b: 60, alpha: 1 } } }).png().toBuffer();
  const mask = await sharp({ create: { width: 6, height: 4, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } } }).png().toBuffer();

  for (const format of ["png", "jpeg", "webp"] as const) {
    const response = await request.post("/api/mockup/render", {
      multipart: {
        base: { name: "base.png", mimeType: "image/png", buffer: base },
        artwork: { name: "artwork.png", mimeType: "image/png", buffer: artwork },
        mask: { name: "mask.png", mimeType: "image/png", buffer: mask },
        area: JSON.stringify({ left: 3, top: 3, width: 6, height: 4 }),
        format,
        quality: "90",
      },
    });
    expect(response.status(), format).toBe(200);
    expect(response.headers()["content-type"]).toBe(format === "jpeg" ? "image/jpeg" : `image/${format}`);
    const metadata = await sharp(Buffer.from(await response.body())).metadata();
    expect(metadata.format).toBe(format);
    expect(metadata.width).toBe(12);
    expect(metadata.height).toBe(10);
  }
});

test("render API rejects invalid images and out-of-bounds print areas", async ({ request }) => {
  const sharp = (await import("sharp")).default;
  const base = await sharp({ create: { width: 12, height: 10, channels: 3, background: "#777777" } }).png().toBuffer();
  const artwork = await sharp({ create: { width: 6, height: 4, channels: 4, background: "#e43b2f" } }).png().toBuffer();
  const mask = await sharp({ create: { width: 6, height: 4, channels: 4, background: "#ffffff" } }).png().toBuffer();

  const invalidImage = await request.post("/api/mockup/render", {
    multipart: {
      base: { name: "base.txt", mimeType: "text/plain", buffer: Buffer.from("not an image") },
      artwork: { name: "artwork.png", mimeType: "image/png", buffer: artwork },
      mask: { name: "mask.png", mimeType: "image/png", buffer: mask },
      area: JSON.stringify({ left: 3, top: 3, width: 6, height: 4 }),
    },
  });
  expect(invalidImage.status()).toBe(400);
  await expect(invalidImage.json()).resolves.toMatchObject({ error: expect.stringContaining("base") });

  const invalidArea = await request.post("/api/mockup/render", {
    multipart: {
      base: { name: "base.png", mimeType: "image/png", buffer: base },
      artwork: { name: "artwork.png", mimeType: "image/png", buffer: artwork },
      mask: { name: "mask.png", mimeType: "image/png", buffer: mask },
      area: JSON.stringify({ left: 10, top: 8, width: 6, height: 4 }),
    },
  });
  expect(invalidArea.status()).toBe(400);
  await expect(invalidArea.json()).resolves.toMatchObject({ error: expect.any(String) });
});

test("studio updates and deletes a saved browser project", async ({ page }) => {
  await page.goto("/studio");
  await page.getByRole("textbox", { name: "Project name" }).fill("Project lifecycle check");
  await page.getByRole("button", { name: "Save project" }).click();
  await expect(page.getByText("Project saved in this browser.")).toBeVisible();
  const picker = page.getByRole("combobox", { name: "Saved projects" });
  const option = picker.locator("option", { hasText: "Project lifecycle check" });
  await expect(option).toHaveCount(1);
  const id = await option.getAttribute("value");
  expect(id).toBeTruthy();
  await picker.selectOption(id!);
  await page.getByRole("textbox", { name: "Project name" }).fill("Updated project name");
  await page.getByRole("button", { name: "Save project" }).click();
  await expect(picker.locator("option", { hasText: "Updated project name" })).toHaveCount(1);
  await expect(picker.locator("option", { hasText: "Project lifecycle check" })).toHaveCount(0);
  await page.getByRole("button", { name: "Delete project" }).click();
  await expect(page.getByText("Project deleted from this browser.")).toBeVisible();
  await expect(picker.locator("option", { hasText: "Updated project name" })).toHaveCount(0);
});


test("artwork placement controls render and survive project reopen", async ({ page }) => {
  const sharp = (await import("sharp")).default;
  const artwork = await sharp({ create: { width: 80, height: 40, channels: 4, background: { r: 40, g: 120, b: 220, alpha: 1 } } }).png().toBuffer();
  await page.goto("/studio");
  await page.locator('input[type="file"]').setInputFiles({
    name: "artwork.png",
    mimeType: "image/png",
    buffer: artwork,
  });
  await expect(page.getByRole("region", { name: "Artwork placement editor" })).toBeVisible();
  await page.getByRole("button", { name: "+90°" }).click();
  await expect(page.locator(".moxy-artwork-transform")).toHaveAttribute("style", /rotate\(90deg\)/);

  await page.getByRole("textbox", { name: "Project name" }).fill("Placement persistence check");
  await page.getByRole("button", { name: "Save project" }).click();
  await expect(page.getByText("Project saved in this browser.")).toBeVisible();
  const picker = page.getByRole("combobox", { name: "Saved projects" });
  const option = picker.locator("option", { hasText: "Placement persistence check" });
  await expect(option).toHaveCount(1);
  const id = await option.getAttribute("value");
  await picker.selectOption(id!);
  await page.getByRole("button", { name: "Reopen project" }).click();
  await expect(page.locator(".moxy-artwork-transform")).toHaveAttribute("style", /rotate\(90deg\)/);
});
