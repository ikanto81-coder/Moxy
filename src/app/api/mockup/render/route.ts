import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { renderMockup, type MockupBlend, type MockupMaterialProfile } from "@/lib/mockup-engine";
import type { PerspectiveQuad } from "@/lib/surface-warp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const MAX_REQUEST_BYTES = 65 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 40_000_000;
const MAX_IMAGE_SIDE = 12_000;
const ALLOWED_IMAGE_FORMATS = new Set(["png", "jpeg", "webp"]);
const FORM_FILES = ["base", "artwork", "mask", "displacement", "lighting"] as const;

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

function parseJsonField<T>(value: FormDataEntryValue | null, label: string): T | undefined {
  if (value === null || value === "") return undefined;
  if (typeof value !== "string") throw new Error(`${label} must be text.`);
  try {
    return JSON.parse(value) as T;
  } catch {
    throw new Error(`${label} must contain valid JSON.`);
  }
}

function readNumber(form: FormData, key: string, fallback?: number): number | undefined {
  const value = form.get(key);
  if (value === null || value === "") return fallback;
  if (typeof value !== "string") throw new Error(`${key} must be a number.`);
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new Error(`${key} must be a finite number.`);
  return parsed;
}

async function readImage(form: FormData, key: (typeof FORM_FILES)[number], required = false): Promise<Buffer | undefined> {
  const value = form.get(key);
  if (value === null) {
    if (required) throw new Error(`Missing required image: ${key}.`);
    return undefined;
  }
  if (!(value instanceof File) || value.size === 0) {
    if (required) throw new Error(`${key} must be a non-empty image file.`);
    throw new Error(`${key} must be an image file.`);
  }
  if (value.size > MAX_FILE_BYTES) {
    throw new Error(`${key} exceeds the 20 MB per-image limit.`);
  }
  if (value.type && !["image/png", "image/jpeg", "image/webp"].includes(value.type)) {
    throw new Error(`${key} must be PNG, JPEG or WebP.`);
  }
  const buffer = Buffer.from(await value.arrayBuffer());
  let metadata;
  try {
    metadata = await sharp(buffer, { failOn: "error", limitInputPixels: MAX_IMAGE_PIXELS }).metadata();
  } catch {
    throw new Error(`${key} is not a valid supported image.`);
  }
  if (!metadata.format || !ALLOWED_IMAGE_FORMATS.has(metadata.format)) {
    throw new Error(`${key} must be PNG, JPEG or WebP.`);
  }
  if (!metadata.width || !metadata.height ||
      metadata.width > MAX_IMAGE_SIDE || metadata.height > MAX_IMAGE_SIDE ||
      metadata.width * metadata.height > MAX_IMAGE_PIXELS) {
    throw new Error(`${key} exceeds the image dimension limit (12,000 px per side / 40 megapixels).`);
  }
  return buffer;
}

export async function POST(request: NextRequest) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_REQUEST_BYTES) {
    return jsonError("Request exceeds the 65 MB total upload limit.", 413);
  }

  try {
    const form = await request.formData();
    const uploadedFiles = FORM_FILES.map((key) => form.get(key)).filter((value): value is File => value instanceof File);
    const totalUploadBytes = uploadedFiles.reduce((total, file) => total + file.size, 0);
    if (totalUploadBytes > MAX_REQUEST_BYTES) {
      return jsonError("Request exceeds the 65 MB total upload limit.", 413);
    }
    const [base, artwork, mask, displacementMap, lighting] = await Promise.all([
      readImage(form, "base", true),
      readImage(form, "artwork", true),
      readImage(form, "mask", true),
      readImage(form, "displacement"),
      readImage(form, "lighting"),
    ]);

    const area = parseJsonField<{ left: number; top: number; width: number; height: number }>(
      form.get("area"),
      "area",
    );
    if (!area) throw new Error("Missing print area. Supply area as JSON.");

    const perspective = parseJsonField<PerspectiveQuad>(form.get("perspective"), "perspective");
    const formatValue = form.get("format");
    const format = formatValue === null ? "png" : String(formatValue);
    if (!["png", "jpeg", "webp"].includes(format)) {
      throw new Error("format must be png, jpeg, or webp.");
    }

    const blendValue = form.get("lightingBlend");
    const lightingBlend = blendValue === null ? "multiply" : String(blendValue);
    if (!["over", "multiply", "soft-light", "hard-light"].includes(lightingBlend)) {
      throw new Error("lightingBlend is not supported.");
    }

    const placement = parseJsonField<{ x: number; y: number; scaleX: number; scaleY: number; rotation: number }>(form.get("placement"), "placement");
    const quality = readNumber(form, "quality", 92);
    if (quality !== undefined && (quality < 1 || quality > 100)) {
      throw new Error("quality must be between 1 and 100.");
    }
    const displacementScale = readNumber(form, "displacementScale", 2);
    if (displacementScale !== undefined && (displacementScale < 0 || displacementScale > 10000)) {
      throw new Error("displacementScale must be between 0 and 10000.");
    }
    const materialProfileValue = form.get("materialProfile");
    const materialProfile = materialProfileValue === null ? "standard" : String(materialProfileValue);
    if (!["standard", "canvas"].includes(materialProfile)) throw new Error("materialProfile must be standard or canvas.");
    const materialStrength = readNumber(form, "materialStrength", 0.22);
    if (materialStrength !== undefined && (materialStrength < 0 || materialStrength > 1)) throw new Error("materialStrength must be between 0 and 1.");

    const canvasDepth = readNumber(form, "canvasDepth", 18);
    if (canvasDepth !== undefined && (canvasDepth < 1 || canvasDepth > 80)) throw new Error("canvasDepth must be between 1 and 80.");
    const canvasShadow = readNumber(form, "canvasShadow", 0.24);
    if (canvasShadow !== undefined && (canvasShadow < 0 || canvasShadow > 1)) throw new Error("canvasShadow must be between 0 and 1.");

    const lightingOpacity = readNumber(form, "lightingOpacity", 0.35);
    if (lightingOpacity !== undefined && (lightingOpacity < 0 || lightingOpacity > 1)) {
      throw new Error("lightingOpacity must be between 0 and 1.");
    }

    const output = await renderMockup(
      {
        base: base!,
        mask: mask!,
        area,
        perspective,
        displacementMap,
        displacementScale,
        lighting,
        lightingBlend: lightingBlend as MockupBlend,
        lightingOpacity,
        materialProfile: materialProfile as MockupMaterialProfile,
        materialStrength,
        canvasDepth,
        canvasShadow,
      },
      artwork!,
      { format: format as "png" | "jpeg" | "webp", quality, placement },
    );

    const mime = format === "jpeg" ? "image/jpeg" : `image/${format}`;
    return new Response(new Uint8Array(output), {
      status: 200,
      headers: {
        "Content-Type": mime,
        "Content-Length": String(output.length),
        "Content-Disposition": `attachment; filename="moxy-mockup.${format === "jpeg" ? "jpg" : format}"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Mockup rendering failed.";
    const status = /exceeds the (20 MB|65 MB)|exceeds the image dimension limit/.test(message) ? 413 : 400;
    return jsonError(message, status);
  }
}
