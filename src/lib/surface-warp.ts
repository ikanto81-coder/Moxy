import sharp from "sharp";

export type NormalizedPoint = { x: number; y: number };

export type PerspectiveQuad = {
  topLeft: NormalizedPoint;
  topRight: NormalizedPoint;
  bottomRight: NormalizedPoint;
  bottomLeft: NormalizedPoint;
};

export type SurfaceWarpOptions = {
  width: number;
  height: number;
  perspective?: PerspectiveQuad;
  displacementMap?: Buffer;
  displacementScale?: number;
};

type Point = { x: number; y: number };

const IDENTITY_QUAD: PerspectiveQuad = {
  topLeft: { x: 0, y: 0 },
  topRight: { x: 1, y: 0 },
  bottomRight: { x: 1, y: 1 },
  bottomLeft: { x: 0, y: 1 },
};

function solveLinearSystem(matrix: number[][], values: number[]): number[] {
  const size = values.length;
  const augmented = matrix.map((row, index) => [...row, values[index]]);

  for (let column = 0; column < size; column += 1) {
    let pivot = column;
    for (let row = column + 1; row < size; row += 1) {
      if (Math.abs(augmented[row][column]) > Math.abs(augmented[pivot][column])) {
        pivot = row;
      }
    }

    if (Math.abs(augmented[pivot][column]) < 1e-10) {
      throw new Error("Perspective points produce a singular transform.");
    }

    [augmented[column], augmented[pivot]] = [augmented[pivot], augmented[column]];
    const divisor = augmented[column][column];
    for (let item = column; item <= size; item += 1) {
      augmented[column][item] /= divisor;
    }

    for (let row = 0; row < size; row += 1) {
      if (row === column) continue;
      const factor = augmented[row][column];
      for (let item = column; item <= size; item += 1) {
        augmented[row][item] -= factor * augmented[column][item];
      }
    }
  }

  return augmented.map((row) => row[size]);
}

function validateQuad(quad: PerspectiveQuad): void {
  const points = [quad.topLeft, quad.topRight, quad.bottomRight, quad.bottomLeft];
  if (
    points.some(
      (point) =>
        !Number.isFinite(point.x) ||
        !Number.isFinite(point.y) ||
        point.x < 0 ||
        point.x > 1 ||
        point.y < 0 ||
        point.y > 1,
    )
  ) {
    throw new Error("Perspective points must be finite normalized coordinates between 0 and 1.");
  }

  let sign = 0;
  for (let index = 0; index < 4; index += 1) {
    const current = points[index];
    const next = points[(index + 1) % 4];
    const after = points[(index + 2) % 4];
    const cross =
      (next.x - current.x) * (after.y - next.y) -
      (next.y - current.y) * (after.x - next.x);
    if (Math.abs(cross) < 1e-8) {
      throw new Error("Perspective quadrilateral must have four distinct, non-collinear corners.");
    }
    const currentSign = Math.sign(cross);
    if (sign && currentSign !== sign) {
      throw new Error("Perspective points must form a convex quadrilateral in TL, TR, BR, BL order.");
    }
    sign = currentSign;
  }
}

function buildInverseHomography(
  destination: [Point, Point, Point, Point],
  source: [Point, Point, Point, Point],
): number[] {
  const matrix: number[][] = [];
  const values: number[] = [];

  for (let index = 0; index < 4; index += 1) {
    const { x, y } = destination[index];
    const target = source[index];
    matrix.push([x, y, 1, 0, 0, 0, -target.x * x, -target.x * y]);
    values.push(target.x);
    matrix.push([0, 0, 0, x, y, 1, -target.y * x, -target.y * y]);
    values.push(target.y);
  }

  return solveLinearSystem(matrix, values);
}

function sampleBilinear(
  pixels: Buffer,
  width: number,
  height: number,
  x: number,
  y: number,
  output: Buffer,
  outputOffset: number,
): void {
  if (x < 0 || y < 0 || x > width - 1 || y > height - 1) return;

  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(width - 1, x0 + 1);
  const y1 = Math.min(height - 1, y0 + 1);
  const dx = x - x0;
  const dy = y - y0;
  const offsets = [
    (y0 * width + x0) * 4,
    (y0 * width + x1) * 4,
    (y1 * width + x0) * 4,
    (y1 * width + x1) * 4,
  ];
  const weights = [
    (1 - dx) * (1 - dy),
    dx * (1 - dy),
    (1 - dx) * dy,
    dx * dy,
  ];

  let alpha = 0;
  let red = 0;
  let green = 0;
  let blue = 0;

  for (let index = 0; index < 4; index += 1) {
    const offset = offsets[index];
    const weight = weights[index];
    const pixelAlpha = pixels[offset + 3] / 255;
    alpha += pixelAlpha * weight;
    red += pixels[offset] * pixelAlpha * weight;
    green += pixels[offset + 1] * pixelAlpha * weight;
    blue += pixels[offset + 2] * pixelAlpha * weight;
  }

  output[outputOffset + 3] = Math.round(alpha * 255);
  if (alpha <= 1e-8) return;
  output[outputOffset] = Math.round(red / alpha);
  output[outputOffset + 1] = Math.round(green / alpha);
  output[outputOffset + 2] = Math.round(blue / alpha);
}

/**
 * Maps artwork onto a normalized quadrilateral. Optional displacement maps use
 * the red channel for horizontal offsets and green for vertical offsets;
 * neutral gray (128) means no displacement.
 */
export async function warpArtwork(
  artwork: Buffer,
  options: SurfaceWarpOptions,
): Promise<Buffer> {
  const { width, height } = options;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 2 || height < 2) {
    throw new Error("Surface warp dimensions must be integers of at least 2 pixels.");
  }

  const quad = options.perspective ?? IDENTITY_QUAD;
  validateQuad(quad);

  const [sourceImage, displacement] = await Promise.all([
    sharp(artwork, { failOn: "none" })
      .rotate()
      .resize(width, height, { fit: "fill" })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true }),
    options.displacementMap
      ? sharp(options.displacementMap, { failOn: "none" })
          .rotate()
          .resize(width, height, { fit: "fill" })
          .removeAlpha()
          .toColourspace("srgb")
          .raw()
          .toBuffer({ resolveWithObject: true })
      : Promise.resolve(null),
  ]);

  const sourcePixels = sourceImage.data;
  const output = Buffer.alloc(width * height * 4);
  const sourceCorners: [Point, Point, Point, Point] = [
    { x: 0, y: 0 },
    { x: width - 1, y: 0 },
    { x: width - 1, y: height - 1 },
    { x: 0, y: height - 1 },
  ];
  const destinationCorners: [Point, Point, Point, Point] = [
    { x: quad.topLeft.x * (width - 1), y: quad.topLeft.y * (height - 1) },
    { x: quad.topRight.x * (width - 1), y: quad.topRight.y * (height - 1) },
    { x: quad.bottomRight.x * (width - 1), y: quad.bottomRight.y * (height - 1) },
    { x: quad.bottomLeft.x * (width - 1), y: quad.bottomLeft.y * (height - 1) },
  ];

  const transform = buildInverseHomography(destinationCorners, sourceCorners);
  const displacementPixels = displacement?.data;
  const displacementChannels = displacement?.info.channels ?? 0;
  const scale = options.displacementScale ?? 0;

  if (!Number.isFinite(scale) || scale < 0 || scale > Math.max(width, height)) {
    throw new Error("Displacement scale must be a finite, non-negative pixel value within the image dimensions.");
  }

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const pixelIndex = y * width + x;
      let sampleX = x;
      let sampleY = y;

      if (displacementPixels && displacementChannels >= 2 && scale > 0) {
        const mapOffset = pixelIndex * displacementChannels;
        const horizontal = Math.max(-1, Math.min(1, (displacementPixels[mapOffset] - 128) / 127));
        const vertical = Math.max(-1, Math.min(1, (displacementPixels[mapOffset + 1] - 128) / 127));
        sampleX += horizontal * scale;
        sampleY += vertical * scale;
      }

      const denominator = transform[6] * sampleX + transform[7] * sampleY + 1;
      if (Math.abs(denominator) < 1e-10) continue;
      const sourceX =
        (transform[0] * sampleX + transform[1] * sampleY + transform[2]) / denominator;
      const sourceY =
        (transform[3] * sampleX + transform[4] * sampleY + transform[5]) / denominator;

      sampleBilinear(
        sourcePixels,
        width,
        height,
        sourceX,
        sourceY,
        output,
        pixelIndex * 4,
      );
    }
  }

  return sharp(output, {
    raw: { width, height, channels: 4 },
  })
    .png()
    .toBuffer();
}
