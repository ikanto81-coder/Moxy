import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SOURCE_ROOT = path.join(process.cwd(), "public/vendor/openmerch/apps/demo/public/products");

export async function GET(
  _request: Request,
  context: { params: Promise<{ productId: string }> },
) {
  const { productId } = await context.params;
  if (productId !== "tshirt-classic") {
    return NextResponse.json(
      { error: "This product has source assets but no verified Moxy print-zone adapter yet." },
      { status: 409 },
    );
  }

  try {
    const viewPath = path.join(SOURCE_ROOT, "tshirt/basic_tshirt_front.png");
    const base = await readFile(viewPath);
    const metadata = await sharp(base).metadata();
    if (!metadata.width || !metadata.height) {
      return NextResponse.json({ error: "The source product image has invalid dimensions." }, { status: 422 });
    }

    // Values are taken from apps/demo/src/products/tshirt.ts:
    // 500×500 mm source canvas, printable zone 150×105 mm, size 200×300 mm.
    const scaleX = metadata.width / 500;
    const scaleY = metadata.height / 500;
    const area = {
      left: Math.round(150 * scaleX),
      top: Math.round(105 * scaleY),
      width: Math.round(200 * scaleX),
      height: Math.round(300 * scaleY),
    };
    if (area.left + area.width > metadata.width || area.top + area.height > metadata.height) {
      return NextResponse.json({ error: "The source print zone exceeds the product image bounds." }, { status: 422 });
    }

    // Keep the printable rectangle, but clip its alpha to the product silhouette.
    // The source mockup uses transparency outside the garment; a solid rectangle
    // would otherwise allow artwork to render on the transparent canvas around it.
    const productAlpha = await sharp(base, { failOn: "none" })
      .extract(area)
      .ensureAlpha()
      .extractChannel(3)
      .png()
      .toBuffer();
    const mask = await sharp({
      create: {
        width: area.width,
        height: area.height,
        channels: 3,
        background: { r: 255, g: 255, b: 255 },
      },
    })
      .joinChannel(productAlpha)
      .png()
      .toBuffer();

    return NextResponse.json({
      id: productId,
      name: "Classic T-Shirt · Front",
      baseUrl: "/vendor/openmerch/apps/demo/public/products/tshirt/basic_tshirt_front.png",
      area,
      maskDataUrl: `data:image/png;base64,${mask.toString("base64")}`,
      source: "OpenMerch basic-tshirt front zone",
      maskStrategy: "print-rectangle-intersected-with-source-alpha",
      calibration: "The print rectangle is still a source starter coordinate, not visually calibrated. Its alpha is clipped to the source garment silhouette; print-zone position and dimensions still require visual verification.",
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json(
      { error: "OpenMerch product asset is unavailable. Ensure the repository was cloned with submodules." },
      { status: 503 },
    );
  }
}
