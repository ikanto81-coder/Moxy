# Moxy Development Roadmap

## Supported fixture set and release gates

| Product | Surface profile | Required assets | Acceptance criteria |
|---|---|---|---|
| T-shirt | Fabric | Base photo, calibrated print mask, displacement, lighting | Print zone visually aligned to garment; artwork follows folds; highlights and shadows remain natural |
| Mug | Cylindrical ceramic | Base photo, wrap mask, cylindrical displacement, lighting | Artwork wraps without a flat rectangular appearance or edge seams |
| Tote bag | Canvas fabric | Base photo, calibrated print mask, fabric displacement, lighting | Artwork follows fabric texture and bag folds |
| Canvas wall art | Woven canvas / stretched frame | Front-facing base photo, face-and-wrap mask, optional texture displacement and lighting | Artwork stays within the canvas face; texture and edge shading remain natural |

## Implementation order

1. Validate flat compositing and deterministic test fixtures.
2. Verify perspective corner alignment and geometry validation.
3. Tune displacement sampling and material profiles against reference images.
4. Calibrate the T-shirt fixture against the source photograph. The OpenMerch starter configuration explicitly describes its millimeter print-zone coordinates as a visual guide that must be aligned against the image; coordinate conversion alone is not visual calibration.
5. Add dedicated mug and tote fixtures only when their base photos, print masks, displacement maps and lighting maps are available and licensed.
6. Add dedicated canvas wall-art fixtures, including wrapped-edge and gallery-wrap variants.
7. Validate lighting/texture compositing and blend modes with pixel-level tests and visual review.
8. Complete upload, preview, project management and template-management UI.
9. Add batch jobs, then optional AI scene generation.

## Current verified scope

- Landing, dashboard, catalog and studio routes are covered by browser smoke tests.
- Local project save/reopen uses browser IndexedDB; it is not cloud synchronization.
- The render API supports PNG, JPEG and WebP output.
- The renderer performs deterministic 2D image-space compositing with optional perspective and displacement. It is not a full 3D renderer and does not infer product geometry or wrinkles automatically.
- The current T-shirt starter template uses the source's nominal rectangular print-zone dimensions. Its mask is not yet visually calibrated to the garment photograph.
- Mug and tote are not yet verified Moxy templates. Product categories in the UI are engine modes, not proof of a calibrated product-specific adapter.

## Release rule

Do not call the engine production-ready until T-shirt, mug and tote fixtures pass automated validation and visual review. Do not call a product template calibrated until its print mask, surface maps and rendered output have been checked against its actual source photograph.
