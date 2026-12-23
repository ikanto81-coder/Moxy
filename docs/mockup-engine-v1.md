# Moxy Mockup Engine V1

## Scope

The engine is a deterministic, server-side image compositor built on Sharp.

- Uses a product photograph as the base.
- Places uploaded artwork into a template-defined print rectangle.
- Uses a grayscale/alpha mask to preserve the print boundary.
- Supports an optional four-corner perspective quadrilateral.
- Supports an optional RGB displacement map (red = horizontal, green = vertical).
- Optionally applies a lighting/shadow map inside the same print mask.
- Supports a deterministic canvas material profile that adds a subtle woven microtexture to masked artwork.
- Adds a configurable gallery-wrap perimeter treatment and soft cast shadow around the canvas print rectangle.
- Exposes normalized four-corner perspective controls in the studio UI.
- Exports PNG, JPEG, or WebP.

## Template contract

A template consists of a base product image, a print-area mask, an optional perspective quadrilateral, an optional displacement map, an optional aligned lighting map, and a pixel rectangle locating the printable area.

Perspective corners are normalized to the print-area rectangle and must be supplied in top-left, top-right, bottom-right, bottom-left order. The quadrilateral must be convex and remain within the normalized 0..1 range.

The displacement map is resized to the print-area dimensions. Its red channel offsets horizontal sampling and its green channel offsets vertical sampling. A value of 128 is approximately neutral; `displacementScale` controls the maximum offset in pixels and defaults to 2 when a map is supplied.

White mask pixels retain artwork; black pixels remove it. Grayscale coverage is multiplied by mask alpha, so both opaque grayscale masks and transparent masks are supported. Perspective resampling uses premultiplied-alpha interpolation to reduce colored halos around transparent artwork edges. The lighting map is composited only inside that print mask.

## Rendering pipeline

1. Normalize product and artwork orientation.
2. If canvas is selected, apply the masked weave texture and canvas depth/shadow finish.
3. Validate the print-area rectangle against the base image.
4. Apply perspective mapping and optional displacement to artwork.
5. Apply the print mask.
6. Composite the print layer over the product photograph.
7. Apply optional masked lighting/shadow blending.
7. Encode PNG, JPEG, or WebP output.

## Explicit limitations

This is a 2D image-based surface warp. It does not provide full 3D geometry, automatic wrinkle detection, physically based fabric simulation, automatic print-area segmentation, or AI scene generation. The canvas profile applies fine 2D weave to the masked artwork, darkens a configurable perimeter band to suggest gallery-wrap depth, and adds a soft image-space cast shadow around the print rectangle. These are 2D image treatments, not physically accurate 3D geometry: side-face artwork wrapping, real frame geometry, scene-aware wall lighting, and automatic depth estimation are not provided. A straight-on canvas photo and a mask that isolates the front face remain necessary. Cylindrical products such as mugs require a carefully authored perspective/displacement map; the engine does not infer the product's 3D shape automatically.

## Initial validation fixtures

Create licensed, internally produced fixtures for:
1. T-shirt: irregular print mask plus fabric displacement and lighting maps.
2. Mug: curved print mask and authored displacement map.
3. Tote bag: fabric mask and subtle displacement/shadow map.

Fixtures must be synthetic or properly licensed. Do not use unlicensed product photography in the repository.

## Automated checks

Run `npm run test:moxy` for the isolated engine fixture suite. It covers identity and perspective mapping, transparent regions, neutral and active displacement, grayscale and alpha masks, lighting opacity, invalid geometry, canvas weave determinism and mask preservation, canvas depth/shadow output, and PNG/JPEG/WebP output. The dedicated GitHub Actions workflow also runs a scoped TypeScript check for the Moxy engine and tests.
