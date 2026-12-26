import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { renderMockup } from "../mockup-engine";
import { warpArtwork } from "../surface-warp";

async function solidImage(width: number, height: number, color: string): Promise<Buffer> {
  return sharp({
    create: {
      width,
      height,
      channels: 4,
      background: color,
    },
  })
    .png()
    .toBuffer();
}

async function rawRgba(buffer: Buffer) {
  return sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
}

test("identity warp preserves artwork pixels and alpha", async () => {
  const artwork = await solidImage(12, 10, "#e43b2f");
  const warped = await warpArtwork(artwork, { width: 12, height: 10 });
  const original = await rawRgba(artwork);
  const actual = await rawRgba(warped);

  assert.deepEqual(actual.data, original.data);
  assert.equal(actual.info.width, 12);
  assert.equal(actual.info.height, 10);
});

test("perspective warp leaves pixels outside the quadrilateral transparent", async () => {
  const artwork = await solidImage(20, 20, "#2468d8");
  const warped = await warpArtwork(artwork, {
    width: 20,
    height: 20,
    perspective: {
      topLeft: { x: 0.25, y: 0.2 },
      topRight: { x: 0.75, y: 0.2 },
      bottomRight: { x: 0.85, y: 0.8 },
      bottomLeft: { x: 0.15, y: 0.8 },
    },
  });
  const { data, info } = await rawRgba(warped);
  const alphaAt = (x: number, y: number) => data[(y * info.width + x) * 4 + 3];

  assert.equal(alphaAt(0, 0), 0);
  assert.equal(alphaAt(10, 10), 255);
});

test("neutral displacement map produces the same pixels as no displacement", async () => {
  const artwork = await solidImage(16, 16, "#20a060");
  const neutralMap = await solidImage(16, 16, "#808080");
  const plain = await warpArtwork(artwork, { width: 16, height: 16 });
  const displaced = await warpArtwork(artwork, {
    width: 16,
    height: 16,
    displacementMap: neutralMap,
    displacementScale: 8,
  });

  assert.deepEqual((await rawRgba(displaced)).data, (await rawRgba(plain)).data);
});

test("renderMockup respects grayscale mask and preserves base outside print area", async () => {
  const base = await solidImage(48, 48, "#333333");
  const artwork = await solidImage(16, 16, "#e43b2f");
  const maskPixels = Buffer.alloc(16 * 16, 255);
  maskPixels[8 * 16 + 8] = 0;
  const mask = await sharp(maskPixels, {
    raw: { width: 16, height: 16, channels: 1 },
  })
    .png()
    .toBuffer();

  const rendered = await renderMockup(
    {
      base,
      mask,
      area: { left: 16, top: 16, width: 16, height: 16 },
    },
    artwork,
  );
  const { data, info } = await rawRgba(rendered);
  const pixel = (x: number, y: number) => {
    const offset = (y * info.width + x) * 4;
    return [...data.subarray(offset, offset + 4)];
  };

  assert.deepEqual(pixel(20, 20).slice(0, 3), [228, 59, 47]);
  assert.deepEqual(pixel(24, 24).slice(0, 3), [51, 51, 51]);
  assert.deepEqual(pixel(4, 4).slice(0, 3), [51, 51, 51]);
});


test("lighting opacity scales the masked lighting alpha", async () => {
  const base = await solidImage(32, 32, "#000000");
  const mask = await solidImage(16, 16, "#ffffff");
  const artwork = await solidImage(16, 16, "#c86432");
  const blackLighting = await solidImage(16, 16, "#000000");
  const rendered = await renderMockup(
    {
      base,
      mask,
      lighting: blackLighting,
      lightingBlend: "multiply",
      lightingOpacity: 0.5,
      area: { left: 8, top: 8, width: 16, height: 16 },
    },
    artwork,
  );
  const { data, info } = await rawRgba(rendered);
  const offset = (16 * info.width + 16) * 4;

  assert.ok(data[offset] >= 85 && data[offset] <= 115, `sample=${data[offset]},${data[offset + 1]},${data[offset + 2]}`);
  assert.ok(data[offset + 1] >= 35 && data[offset + 1] <= 65);
  assert.ok(data[offset + 2] >= 15 && data[offset + 2] <= 45);
});

test("renderer exports PNG, JPEG, and WebP", async () => {
  const base = await solidImage(32, 32, "#333333");
  const mask = await solidImage(16, 16, "#ffffff");
  const artwork = await solidImage(16, 16, "#e43b2f");
  const template = {
    base,
    mask,
    area: { left: 8, top: 8, width: 16, height: 16 },
  };

  for (const format of ["png", "jpeg", "webp"] as const) {
    const output = await renderMockup(template, artwork, { format });
    const metadata = await sharp(output).metadata();
    assert.equal(metadata.format, format);
    assert.equal(metadata.width, 32);
    assert.equal(metadata.height, 32);
  }
});


test("displacement map shifts artwork sampling", async () => {
  const pixels = Buffer.alloc(16 * 16 * 4);
  for (let y = 0; y < 16; y += 1) {
    for (let x = 0; x < 16; x += 1) {
      const offset = (y * 16 + x) * 4;
      pixels[offset] = x * 16;
      pixels[offset + 1] = 0;
      pixels[offset + 2] = 0;
      pixels[offset + 3] = 255;
    }
  }
  const artwork = await sharp(pixels, {
    raw: { width: 16, height: 16, channels: 4 },
  })
    .png()
    .toBuffer();
  const rightShiftMap = await solidImage(16, 16, "#ff8080");
  const plain = await warpArtwork(artwork, { width: 16, height: 16 });
  const shifted = await warpArtwork(artwork, {
    width: 16,
    height: 16,
    displacementMap: rightShiftMap,
    displacementScale: 2,
  });
  const plainRaw = await rawRgba(plain);
  const shiftedRaw = await rawRgba(shifted);
  const offset = (8 * 16 + 8) * 4;

  assert.equal(plainRaw.data[offset], 128);
  assert.equal(shiftedRaw.data[offset], 160);
});

test("transparent artwork and transparent mask alpha are preserved", async () => {
  const base = await solidImage(32, 32, "#000000");
  const artwork = await solidImage(16, 16, "#ffffff");
  const mask = await sharp({
    create: {
      width: 16,
      height: 16,
      channels: 4,
      background: { r: 255, g: 255, b: 255, alpha: 0.5 },
    },
  })
    .png()
    .toBuffer();
  const rendered = await renderMockup(
    { base, mask, area: { left: 8, top: 8, width: 16, height: 16 } },
    artwork,
  );
  const { data, info } = await rawRgba(rendered);
  const offset = (16 * info.width + 16) * 4;

  assert.ok(data[offset] >= 120 && data[offset] <= 136);
  assert.ok(data[offset + 1] >= 120 && data[offset + 1] <= 136);
  assert.ok(data[offset + 2] >= 120 && data[offset + 2] <= 136);
});

test("invalid concave perspective quadrilateral is rejected", async () => {
  const artwork = await solidImage(12, 12, "#ffffff");
  await assert.rejects(
    () =>
      warpArtwork(artwork, {
        width: 12,
        height: 12,
        perspective: {
          topLeft: { x: 0.1, y: 0.1 },
          topRight: { x: 0.9, y: 0.1 },
          bottomRight: { x: 0.4, y: 0.4 },
          bottomLeft: { x: 0.1, y: 0.9 },
        },
      }),
    /convex quadrilateral/,
  );
});


test("canvas material profile adds subtle deterministic weave without changing transparent mask pixels", async () => {
  const base = await solidImage(40, 40, "#777777");
  const artwork = await solidImage(20, 20, "#c8a080");
  const maskPixels = Buffer.alloc(20 * 20, 255);
  maskPixels[10 * 20 + 10] = 0;
  const mask = await sharp(maskPixels, { raw: { width: 20, height: 20, channels: 1 } }).png().toBuffer();
  const template = { base, mask, area: { left: 10, top: 10, width: 20, height: 20 }, materialProfile: "canvas" as const, materialStrength: 0.8 };
  const first = await renderMockup(template, artwork);
  const second = await renderMockup(template, artwork);
  const control = await renderMockup({ ...template, materialStrength: 0 }, artwork);
  const a = await rawRgba(first);
  const b = await rawRgba(second);
  const baseline = await rawRgba(control);
  assert.deepEqual(a.data, b.data);
  const p1 = (11 * a.info.width + 11) * 4;
  const p2 = (11 * a.info.width + 12) * 4;
  assert.notEqual(a.data[p1], a.data[p2]);
  // A fully masked pixel may still show the canvas frame beneath it, but
  // the weave effect must not alter that pixel.
  const masked = (20 * a.info.width + 20) * 4;
  assert.deepEqual(
    [...a.data.subarray(masked, masked + 3)],
    [...baseline.data.subarray(masked, masked + 3)],
  );
});


test("canvas finish applies edge shading and a cast shadow deterministically", async () => {
  const base = await solidImage(64, 64, "#aaaaaa");
  const artwork = await solidImage(24, 24, "#d0b090");
  const mask = await solidImage(24, 24, "#ffffff");
  const template = {
    base,
    mask,
    area: { left: 20, top: 20, width: 24, height: 24 },
    materialProfile: "canvas" as const,
    materialStrength: 0.2,
    canvasDepth: 6,
    canvasShadow: 0.8,
  };
  const first = await renderMockup(template, artwork);
  const second = await renderMockup(template, artwork);
  const a = await rawRgba(first);
  const b = await rawRgba(second);
  assert.deepEqual(a.data, b.data);
  const center = (32 * a.info.width + 32) * 4;
  const shadow = (18 * a.info.width + 32) * 4;
  assert.ok(a.data[center] > 100, "front canvas artwork should remain visible");
  assert.ok(a.data[shadow] < 170, "cast shadow should darken pixels just outside the canvas");
});


test("canvas frame creates visible extruded side surfaces around the front face", async () => {
  const base = await solidImage(100, 100, "#b0b0b0");
  const artwork = await solidImage(40, 40, "#d0a070");
  const mask = await solidImage(40, 40, "#ffffff");
  const standard = await renderMockup({ base, mask, area: { left: 30, top: 30, width: 40, height: 40 } }, artwork);
  const canvas = await renderMockup({
    base, mask, area: { left: 30, top: 30, width: 40, height: 40 },
    materialProfile: "canvas", canvasDepth: 12, canvasShadow: 0.5,
  }, artwork);
  const a = await rawRgba(standard);
  const b = await rawRgba(canvas);
  const pixel = (data: Buffer, x: number, y: number) => [...data.subarray((y * 100 + x) * 4, (y * 100 + x) * 4 + 3)];
  assert.notDeepEqual(pixel(b.data, 74, 50), pixel(a.data, 70, 50), "right extruded side must be rendered");
  assert.notDeepEqual(pixel(b.data, 50, 74), pixel(a.data, 50, 70), "bottom extruded side must be rendered");
});


test("renderMockup applies normalized artwork position and scale before masking", async () => {
  const base = await solidImage(64, 64, "#333333");
  const mask = await solidImage(32, 32, "#ffffff");
  const artwork = await solidImage(8, 8, "#e43b2f");
  const rendered = await renderMockup(
    { base, mask, area: { left: 16, top: 16, width: 32, height: 32 } },
    artwork,
    { placement: { x: 0.75, y: 0.5, scaleX: 0.5, scaleY: 0.5, rotation: 0 } },
  );
  const { data, info } = await rawRgba(rendered);
  const rgbAt = (x: number, y: number) => {
    const offset = (y * info.width + x) * 4;
    return [...data.subarray(offset, offset + 3)];
  };

  assert.deepEqual(rgbAt(40, 32), [228, 59, 47]);
  assert.deepEqual(rgbAt(24, 32), [51, 51, 51]);
  assert.deepEqual(rgbAt(8, 8), [51, 51, 51]);
});

test("renderMockup rejects invalid artwork placement values", async () => {
  const base = await solidImage(32, 32, "#333333");
  const mask = await solidImage(16, 16, "#ffffff");
  const artwork = await solidImage(8, 8, "#e43b2f");

  await assert.rejects(
    renderMockup(
      { base, mask, area: { left: 8, top: 8, width: 16, height: 16 } },
      artwork,
      { placement: { x: 2, y: 0.5, scaleX: 1, scaleY: 1, rotation: 0 } },
    ),
    /placement values are outside/,
  );
});
