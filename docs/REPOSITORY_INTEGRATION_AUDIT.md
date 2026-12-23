# Moxy — External Repository Integration Audit

Date: 2026-12-23

## Decision

Keep Moxy’s existing Next.js + TypeScript + Sharp renderer and perspective-warp implementation. Do not replace the rendering core with a separate product customizer. Import and normalize reusable product assets only where their license and technical quality are clear; adapt useful algorithms rather than introducing a second runtime.

## Repository findings

### 1. osmaar/openmerch-engine — primary source
- Repository license: MIT.
- README reports 13 base products, 21 overlays across 7 product types, product variants, calibrated print zones, a Konva zone editor and a Sharp renderer.
- Inspected asset families: classic T-shirt, oversize T-shirt, box tee, hoodie, dad hat, trucker hat; mug views and 11/15/20 oz overlays; 31 iPhone case base variants with only one dedicated overlay (iPhone 17 Pro Max); poster and wall-art size overlays; desk mat, mousepad and front/back throw-pillow variants with overlays; displacement assets for desk mat and pillow.
- Best source for product catalog concepts, zone definitions, product views and variants.
- Apparel base images and zone metadata are not automatically Moxy-ready masks. Normalize the mask convention and validate before enabling a product.

### 2. mirumee/saleor-product-mockups — selective visual/asset reference
- Repository is archived and licensed CC BY-SA 4.0.
- Contains layered PSD product mockups including cup, sweets and T-shirt examples.
- Useful as a visual reference and possible asset source, but attribution and ShareAlike obligations apply to adapted artwork. Keep any approved imports in a separately attributed bundle.

### 3. JohnAnon9771/mockup-generator — algorithm reference only
- Ruby/RMagick implementation; no repository license file was found at the root.
- Do not copy its source code.
- Useful ideas: adjustment, displacement and lighting maps; masked compositing; average-brightness-aware blend selection; saving intermediate maps for debugging.
- Reimplement concepts in TypeScript/Sharp and test against Moxy.

### 4. imgly/starterkit-product-preview-react-web — editor UX reference
- Starter repository is MIT licensed.
- It is built around IMG.LY CE.SDK; README says a license key is needed to remove the watermark. The starter’s MIT license does not make CE.SDK runtime/assets free of separate commercial licensing.
- Useful concepts: template/scene loading, editor/render separation, product preview workflow, export actions and localization.
- Do not add CE.SDK unless its separate commercial terms and cost are accepted.

## Moxy implementation direction

1. Keep src/lib/mockup-engine.ts and src/lib/surface-warp.ts as the render core.
2. Maintain a typed product catalog separate from binary assets. Each entry records source repository, source paths, product views, variants and asset readiness.
3. Build an ingestion adapter to convert source masks to Moxy convention (white = artwork visible; black = hidden), normalize dimensions, record print bounds and validate perspective corners.
4. Add per-product profiles: print zones, front/back/side views, perspective quad, displacement, lighting, material response and output constraints.
5. Add golden-image tests for each imported product/variant. Keep a catalog item not-ready until these pass.
6. Add a template inspector later, using the source projects’ zone-editor and scene/template UX patterns.

## Asset readiness
- base-only: product photo exists; print mask/profile still needs authoring.
- base-and-zone: source photo and zone/calibration metadata exist; Moxy mask/profile adapter still required.
- base-overlay-variants: source photo, overlay assets and variants exist; an overlay is not automatically a Moxy print mask. Dimension, alpha, print-bound and perspective validation plus mask normalization are still required.
- base-displacement-overlay-variants: base, overlay variants and a displacement map exist; all assets still require normalization and product-specific validation.
- requires-original-assets: no suitable reusable source assets identified.

## License handling
- Preserve upstream notices and record exact upstream commit SHA when binary assets are imported.
- Keep CC BY-SA assets separately attributed and honor ShareAlike requirements.
- Do not copy code or assets from repositories without a clear license.
- Recheck license files and asset-specific notices before each import; repository-level license metadata may not cover third-party assets embedded in the repository.