import sharp from "sharp";
import { warpArtwork, type PerspectiveQuad } from "./surface-warp";

export type MockupBlend = "over" | "multiply" | "soft-light" | "hard-light";
export type MockupMaterialProfile = "standard" | "canvas";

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
  /** Applies a subtle woven surface response to canvas artwork. */
  materialProfile?: MockupMaterialProfile;
  /** Canvas weave strength from 0 to 1. */
  materialStrength?: number;
  /** Simulated gallery-wrap edge depth in pixels. */
  canvasDepth?: number;
  /** Wall-cast shadow strength from 0 to 1. */
  canvasShadow?: number;
};

export type ArtworkPlacement = {
  /** Artwork center within print area, normalized 0..1. */
  x: number;
  y: number;
  /** Independent scale factors relative to the print area. */
  scaleX: number;
  scaleY: number;
  /** Clockwise rotation in degrees. */
  rotation: number;
};

export type MockupRenderOptions = {
  /** Optional normalized artwork transform, applied before masking. */
  placement?: ArtworkPlacement;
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
 * Adds a restrained, deterministic woven canvas grain to visible artwork pixels.
 * Alpha is left untouched so the print mask remains exact.
 */
async function applyCanvasMaterial(layer: Buffer, strength: number): Promise<Buffer> {
  const { data, info } = await sharp(layer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const amount = Math.max(0, Math.min(1, strength));
  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      const offset = (y * info.width + x) * 4;
      if (data[offset + 3] === 0) continue;
      const weave = (((x * 17 + y * 31) % 7) - 3) * 1.15;
      const cross = ((x % 3 === 0 ? 1 : 0) - (y % 3 === 0 ? 1 : 0)) * 2.2;
      const delta = (weave + cross) * amount;
      for (let channel = 0; channel < 3; channel += 1) {
        data[offset + channel] = Math.max(0, Math.min(255, Math.round(data[offset + channel] + delta)));
      }
    }
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}



async function applyCanvasFrame(
  image: Buffer,
  area: MockupTemplate["area"],
  perspective: PerspectiveQuad | undefined,
  depth: number,
  shadow: number,
): Promise<Buffer> {
  const metadata = await sharp(image).metadata();
  const width = metadata.width ?? 0;
  const height = metadata.height ?? 0;
  const d = Math.max(1, Math.min(80, Math.round(depth)));
  const s = Math.max(0, Math.min(1, shadow));
  const q = perspective ?? {
    topLeft: { x: 0, y: 0 }, topRight: { x: 1, y: 0 },
    bottomRight: { x: 1, y: 1 }, bottomLeft: { x: 0, y: 1 },
  };
  const points = [
    { x: area.left + q.topLeft.x * area.width, y: area.top + q.topLeft.y * area.height },
    { x: area.left + q.topRight.x * area.width, y: area.top + q.topRight.y * area.height },
    { x: area.left + q.bottomRight.x * area.width, y: area.top + q.bottomRight.y * area.height },
    { x: area.left + q.bottomLeft.x * area.width, y: area.top + q.bottomLeft.y * area.height },
  ];
  const [tl, tr, br, bl] = points;
  const dx = d * 0.72;
  const dy = d * 0.88;
  const shifted = points.map((p) => ({ x: p.x + dx, y: p.y + dy }));
  const [stl, str, sbr, sbl] = shifted;
  const poly = (items: {x:number;y:number}[]) => items.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(" ");
  const svg = Buffer.from(`<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <filter id="wallShadow" x="-30%" y="-30%" width="170%" height="170%"><feGaussianBlur stdDeviation="${Math.max(1,d*0.55)}"/></filter>
      <linearGradient id="sideRight" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b8175"/><stop offset="1" stop-color="#292725"/></linearGradient>
      <linearGradient id="sideBottom" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f665d"/><stop offset="1" stop-color="#211f1d"/></linearGradient>
      <linearGradient id="sideLeft" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#292725"/><stop offset="1" stop-color="#776d63"/></linearGradient>
      <linearGradient id="sideTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a59a8d"/><stop offset="1" stop-color="#514a43"/></linearGradient>
    </defs>
    <polygon points="${poly([tl,tr,br,bl].map(p=>({x:p.x+dx*0.45,y:p.y+dy*0.45})))}" fill="#000" opacity="${(s*0.55).toFixed(2)}" filter="url(#wallShadow)"/>
    <polygon points="${poly([tr,br,sbr,str])}" fill="url(#sideRight)"/>
    <polygon points="${poly([bl,br,sbr,sbl])}" fill="url(#sideBottom)"/>
    <polygon points="${poly([tl,bl,sbl,stl])}" fill="url(#sideLeft)" opacity="0.88"/>
    <polygon points="${poly([tl,tr,str,stl])}" fill="url(#sideTop)" opacity="0.9"/>
    <polygon points="${poly(points)}" fill="none" stroke="#171615" stroke-opacity="0.48" stroke-width="1.2"/>
  </svg>`);
  return sharp(image).composite([{ input: svg, blend: "over" }]).png().toBuffer();
}

async function applyLighting(
  base: Buffer,
  lighting: Buffer,
  baseWidth: number,
  baseHeight: number,
  left: number,
  top: number,
  width: number,
  height: number,
  opacity: number,
  blend: MockupBlend,
): Promise<Buffer> {
  const [baseRaw, lightRaw] = await Promise.all([
    sharp(base).ensureAlpha().raw().toBuffer({ resolveWithObject: true }),
    sharp(lighting).ensureAlpha().raw().toBuffer({ resolveWithObject: true }),
  ]);
  const output = Buffer.from(baseRaw.data);

  const blendChannel = (backdropByte: number, sourceByte: number): number => {
    const backdrop = backdropByte / 255;
    const source = sourceByte / 255;
    if (blend === "multiply") return backdrop * source;
    if (blend === "hard-light") {
      return source <= 0.5
        ? 2 * backdrop * source
        : 1 - 2 * (1 - backdrop) * (1 - source);
    }
    if (blend === "soft-light") {
      if (source <= 0.5) return backdrop - (1 - 2 * source) * backdrop * (1 - backdrop);
      const d = backdrop <= 0.25
        ? ((16 * backdrop - 12) * backdrop + 4) * backdrop
        : Math.sqrt(backdrop);
      return backdrop + (2 * source - 1) * (d - backdrop);
    }
    return source;
  };

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const baseOffset = ((top + y) * baseWidth + left + x) * 4;
      const lightOffset = (y * width + x) * 4;
      const backdropAlpha = baseRaw.data[baseOffset + 3] / 255;
      const sourceAlpha = (lightRaw.data[lightOffset + 3] / 255) * opacity;
      if (sourceAlpha <= 0) continue;

      const outAlpha = sourceAlpha + backdropAlpha * (1 - sourceAlpha);
      for (let channel = 0; channel < 3; channel += 1) {
        const backdrop = baseRaw.data[baseOffset + channel];
        const source = lightRaw.data[lightOffset + channel];
        const blended = blendChannel(backdrop, source);
        const premultiplied =
          (1 - sourceAlpha) * backdropAlpha * backdrop +
          (1 - backdropAlpha) * sourceAlpha * source +
          backdropAlpha * sourceAlpha * blended * 255;
        output[baseOffset + channel] = outAlpha > 0
          ? Math.max(0, Math.min(255, Math.round(premultiplied / outAlpha)))
          : 0;
      }
      output[baseOffset + 3] = Math.round(outAlpha * 255);
    }
  }

  return sharp(output, {
    raw: { width: baseWidth, height: baseHeight, channels: 4 },
  }).png().toBuffer();
}

/**
 * Composites artwork into a product photograph using a print-area mask.
 *
 * V1 provides deterministic masked compositing with optional projective
 * perspective and image-map displacement. It does not simulate full fabric
 * physics, automatic wrinkle detection, or 3D cylindrical geometry.
 */
async function placeArtwork(
  artwork: Buffer,
  width: number,
  height: number,
  placement?: ArtworkPlacement,
): Promise<Buffer> {
  if (!placement) return sharp(artwork).png().toBuffer();
  const values = [placement.x, placement.y, placement.scaleX, placement.scaleY, placement.rotation];
  if (!values.every(Number.isFinite) || placement.x < 0 || placement.x > 1 ||
      placement.y < 0 || placement.y > 1 || placement.scaleX <= 0 || placement.scaleX > 3 ||
      placement.scaleY <= 0 || placement.scaleY > 3 || Math.abs(placement.rotation) > 3600) {
    throw new Error("Artwork placement values are outside the supported range.");
  }
  const targetWidth = Math.max(1, Math.round(width * placement.scaleX));
  const targetHeight = Math.max(1, Math.round(height * placement.scaleY));
  const transformed = await sharp(artwork, { failOn: "none" })
    .rotate()
    .resize(targetWidth, targetHeight, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .rotate(placement.rotation, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  const metadata = await sharp(transformed).metadata();
  const left = Math.round(width * placement.x - (metadata.width ?? width) / 2);
  const top = Math.round(height * placement.y - (metadata.height ?? height) / 2);
  return sharp({ create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: transformed, left, top }])
    .png()
    .toBuffer();
}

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
  const placedArtwork = await placeArtwork(artwork, width, height, options.placement);
  const surfaceArtwork =
    template.perspective || template.displacementMap
      ? await warpArtwork(placedArtwork, {
          width,
          height,
          perspective: template.perspective,
          displacementMap: template.displacementMap,
          displacementScale: template.displacementScale ?? 2,
        })
      : placedArtwork;
  let printLayer = await maskedLayer(surfaceArtwork, template.mask, width, height);
  if (template.materialProfile === "canvas") {
    printLayer = await applyCanvasMaterial(printLayer, template.materialStrength ?? 0.22);
  }

  let canvasBase: Buffer = normalizedBase;
  if (template.materialProfile === "canvas") {
    canvasBase = await applyCanvasFrame(
      normalizedBase,
      template.area,
      template.perspective,
      template.canvasDepth ?? 18,
      template.canvasShadow ?? 0.24,
    );
  }
  let output = sharp(canvasBase).composite([
    { input: printLayer, left, top, blend: "over" },
  ]);

  if (template.lighting) {
    const lightingLayer = await maskedLayer(template.lighting, template.mask, width, height);
    const opacity = Math.max(0, Math.min(1, template.lightingOpacity ?? 0.35));
    if (opacity > 0) {
      const blend = template.lightingBlend ?? "multiply";
      const composed = await applyLighting(
        await output.png().toBuffer(),
        lightingLayer,
        imageWidth,
        imageHeight,
        left,
        top,
        width,
        height,
        opacity,
        blend,
      );
      output = sharp(composed);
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
