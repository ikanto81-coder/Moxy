import sharp from "sharp";
import { warpArtwork, type PerspectiveQuad } from "./surface-warp";

export type MockupBlend = "over" | "multiply" | "soft-light" | "hard-light";

export type MockupTemplate = {
  /** Full-resolution product photograph. */
  base: Buffer;
  /** Alpha/greyscale print-area mask. White keeps the artwork; black removes it. */
  mask: Buffer;
  /** Optional perspective quadrilateral, normalized to the print-area rectangle. */
  perspective?: PerspectiveQuad;
  /** Optional RGB displacement map aligned to the print area (R = horizontal, G = vertical). */
  displacementMap?: Buffer;
  /** Displacement strength in pixels; defaults to 2 when a map is supplied. */
  displacementScale?: number;
  /** Optional light/shadow map aligned to the print area. */
  lighting?: Buffer;
  /** Print-area rectangle in pixels on the base photograph. */
  area: { left: number; top: number; width: number; height: number };
  /** Blend used for the optional lighting map. */
  lightingBlend?: MockupBlend;
  /** Strength of the lighting map, from 0 to 1. Defaults to 0.35. */
  lightingOpacity?: number;
};

export type MockupRenderOptions = {
  /** Output format. Defaults to PNG to preserve transparent template edges. */
  format?: "png" | "jpeg" | "webp";
  quality?: number;
};

function assertImageBuffer(value: Buffer, label: string): void {
  if (!Buffer.isBuffer(value) || value.length === 0) {
    throw new Error(`${label} must be a non-empty image buffer.`);
  }
}

function assertArea(
  area: MockupTemplate["area"],
  imageWidth: number,
  imageHeight: number,
): void {
  if (!area || typeof area !== "object") {
    throw new Error("Mockup print area is required.");
  }
  const values = [area.left, area.top, area.width, area.height];
  if (!values.every(Number.isInteger) || area.left < 0 || area.top < 0 || area.width < 1 || area.height < 1) {
    throw new Error("Mockup print area must contain positive integer pixel coordinates.");
  }
  if (area.left + area.width > imageWidth || area.top + area.height > imageHeight) {
    throw new Error("Mockup print area exceeds the template image bounds.");
  }
}

async function maskedLayer(
  source: Buffer,
  mask: Buffer,
  width: number,
  height: number,
): Promise<Buffer> {
  const [resized, maskRaw] = await Promise.all([
    sharp(source, { failOn: "none" })
      .rotate()
      .resize(width, height, { fit: "fill" })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true }),
    sharp(mask, { failOn: "none" })
      .rotate()
      .resize(width, height, { fit: "fill" })
      .toColourspace("srgb")
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true }),
  ]);

  const pixels = Buffer.from(resized.data);
  const maskChannels = maskRaw.info.channels;
  for (let pixel = 0; pixel < width * height; pixel += 1) {
    const maskOffset = pixel * maskChannels;
    const red = maskRaw.data[maskOffset];
    const green = maskChannels >= 3 ? maskRaw.data[maskOffset + 1] : red;
    const blue = maskChannels >= 3 ? maskRaw.data[maskOffset + 2] : red;
    const gray = Math.round(0.2126 * red + 0.7152 * green + 0.0722 * blue);
    const maskAlpha = maskChannels === 4 ? maskRaw.data[maskOffset + 3] : 255;
    const coverage = Math.round((gray * maskAlpha) / 255);
    const artworkAlphaOffset = pixel * 4 + 3;
    pixels[artworkAlphaOffset] = Math.round(
      (pixels[artworkAlphaOffset] * coverage) / 255,
    );
  }

  return sharp(pixels, {
    raw: { width, height, channels: 4 },
  })
    .png()
    .toBuffer();
}

/**
 * Composites artwork into a product photograph using a print-area mask.
 *
 * V1 provides deterministic masked compositing with optional projective
 * perspective and image-map displacement. It does not simulate full fabric
 * physics, automatic wrinkle detection, or 3D cylindrical geometry.
 */
export async function renderMockup(
  template: MockupTemplate,
  artwork: Buffer,
  options: MockupRenderOptions = {},
): Promise<Buffer> {
  if (!template || typeof template !== "object") {
    throw new Error("A mockup template is required.");
  }
  assertImageBuffer(template.base, "Template base");
  assertImageBuffer(template.mask, "Template mask");
  assertImageBuffer(artwork, "Artwork");
  if (template.lighting) assertImageBuffer(template.lighting, "Lighting map");
  if (template.displacementMap) assertImageBuffer(template.displacementMap, "Displacement map");

  const normalizedBase = await sharp(template.base, { failOn: "none" }).rotate().png().toBuffer();
  const metadata = await sharp(normalizedBase).metadata();
  const imageWidth = metadata.width ?? 0;
  const imageHeight = metadata.height ?? 0;
  if (!imageWidth || !imageHeight) throw new Error("Mockup base image has invalid dimensions.");

  assertArea(template.area, imageWidth, imageHeight);
  const { left, top, width, height } = template.area;
  const surfaceArtwork =
    template.perspective || template.displacementMap
      ? await warpArtwork(artwork, {
          width,
          height,
          perspective: template.perspective,
          displacementMap: template.displacementMap,
          displacementScale: template.displacementScale ?? 2,
        })
      : artwork;
  const printLayer = await maskedLayer(surfaceArtwork, template.mask, width, height);

  let output = sharp(normalizedBase).composite([
    { input: printLayer, left, top, blend: "over" },
  ]);

  if (template.lighting) {
    const lightingLayer = await maskedLayer(template.lighting, template.mask, width, height);
    const opacity = Math.max(0, Math.min(1, template.lightingOpacity ?? 0.35));
    if (opacity > 0) {
      const blend = template.lightingBlend ?? "multiply";
      const lightingAlpha = await sharp(lightingLayer)
        .ensureAlpha()
        .extractChannel(3)
        .linear(opacity, 0)
        .raw()
        .toBuffer();
      const opacityAdjustedLighting = await sharp(lightingLayer)
        .removeAlpha()
        .joinChannel(lightingAlpha, {
          raw: { width, height, channels: 1 },
        })
        .png()
        .toBuffer();
      output = sharp(await output.png().toBuffer()).composite([
        { input: opacityAdjustedLighting, left, top, blend },
      ]);
    }
  }

  const format = options.format ?? "png";
  if (!["png", "jpeg", "webp"].includes(format)) {
    throw new Error("Output format must be png, jpeg, or webp.");
  }
  const requestedQuality = options.quality ?? 92;
  if (!Number.isFinite(requestedQuality)) {
    throw new Error("Output quality must be a finite number between 1 and 100.");
  }
  const quality = Math.max(1, Math.min(100, Math.round(requestedQuality)));
  if (format === "jpeg") return output.flatten({ background: "#ffffff" }).jpeg({ quality }).toBuffer();
  if (format === "webp") return output.webp({ quality }).toBuffer();
  return output.png().toBuffer();
}
