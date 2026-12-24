# Moxy product template sources and asset policy

Research date: 2026-12-24

## Decision

Moxy owns and bundles the product mockup assets used by the end-user workflow. The end user uploads artwork only. Product photos, print-area geometry, masks, overlays, material maps, variants and render profiles are internal Moxy assets.

Use a source only when both the asset and its intended use are compatible with the source licence/terms. A product photo being publicly viewable or downloadable does not grant redistribution rights.

## Sources reviewed

### 1. OpenMerch Engine — primary reusable open-source source
- Repository: https://github.com/osmaar/openmerch-engine
- Licence: MIT (repository metadata and root licence).
- Already included in Moxy as a pinned submodule.
- Contains product base images, front/back views, variant overlays, selected displacement assets and product print-zone metadata.
- Reuse the existing pinned source as the first asset pool. Copy/normalize assets into Moxy-owned public paths only with MIT attribution retained.
- Important: individual source configurations still need visual calibration. Some apparel displacement assets are explicitly described upstream as procedural placeholders. Never label them as scanned fabric maps or verified realistic deformation.
- Enable a product only after its base image, printable region, alpha mask, variant mapping and render profile pass validation.

### 2. Printify Catalog API — future structured catalog/print-area adapter
- Documentation: https://developers.printify.com/
- Catalog exposes blueprints, print providers, variants, size guides, product images and provider-specific print areas. Product print-area placeholders carry placement/positioning information.
- This can reduce manual product/variant/print-area data entry and help validate dimensions.
- API access uses bearer-token authentication and integrations must comply with Printify Terms and API Terms. It is not a blanket licence to download and redistribute product photography or Printify catalog assets inside Moxy.
- Use only after API terms and image reuse/redistribution permissions are explicitly confirmed. Keep it an optional metadata adapter, not a hard dependency for Moxy's standalone renderer.

### 3. Printful Catalog and Mockup Generator API — optional external rendering/reference source
- Documentation: https://developers.printful.com/docs/
- Product catalog exposes variants and print-file requirements. Mockup generator can render provider-specific product mockups; generated image URLs are temporary (documented as expiring after 72 hours).
- Useful for comparison/testing provider output and print-file aspect-ratio requirements, not as a permanent bundled template library.
- Requires API access and compliance with Printful terms. Store generated assets only if the applicable terms explicitly allow it.

### 4. Saleor Product Mockups — limited legacy PSD source
- Repository: https://github.com/mirumee/saleor-product-mockups
- Contains four large PSD mockups (two cups, sweets, one T-shirt); repository is archived and last pushed in 2015.
- Licence: CC BY-SA 4.0. Derivatives/distribution require attribution and ShareAlike compliance.
- PSDs are not normalized product-photo/mask/print-zone records. Do not import into the main catalog until PSD layers, embedded assets and resulting derivative obligations have been reviewed. Not a primary source.

### 5. IMG.LY Product Editor starter kits — editor architecture reference only
- Product editor: https://github.com/imgly/starterkit-product-editor-react-web
- Product preview: https://github.com/imgly/starterkit-product-preview-react-web
- Starter repositories are MIT, but they depend on IMG.LY CE.SDK assets/runtime; the starter's MIT licence does not itself grant a free commercial licence to the SDK or all bundled assets.
- Useful as an architecture/UX reference for product-scene loading and template-based editing. Do not add CE.SDK as a runtime dependency without confirming commercial licensing and cost.

### 6. Product Customizer — do not import
- Repository: https://github.com/stevebrainng/product-customizer
- Has a React/Konva-style product customizer architecture and a product asset folder, but repository metadata has no declared licence.
- Do not copy code or assets. Use only as a non-binding implementation reference unless the owner supplies a clear licence.

### 7. Automated Mockups — optional processing reference
- Repository: https://github.com/CTDave001/automated_mockups
- MIT-licensed Python/Pillow utility with rotation/alignment and batch compositing.
- Its template workflow expects manually prepared placeholder-box mockups; it is not a ready-to-use licensed product photo and print-area catalog.
- Moxy already has a Sharp rendering pipeline, so do not add a second renderer. Its placement/alignment test cases may be useful as reference.

### 8. MockupSpace — do not bundle source PSDs
- FAQ: https://www.mockupspace.com/faq
- Allows personal/commercial use of mockups in presentations, but explicitly prohibits redistributing/reselling raw PSD files in another mockup/template app.
- Therefore unsuitable as Moxy's bundled template source. Link users to the original site only if useful; do not scrape or package assets.

## Moxy ingestion contract

Each bundled template must have:
- stable product and variant IDs;
- locally stored base photo(s) and view identifiers;
- printable polygon/rectangle in normalized coordinates and source dimensions;
- a generated or authored alpha mask matching the source photo;
- optional displacement and lighting maps, each with provenance and a validation status;
- variant-specific print dimensions and artwork aspect-ratio constraints;
- attribution/licence/source URL and source commit/version;
- calibration status: draft, visually-reviewed, or production-ready.

Do not infer print zones from a product photo alone and do not treat a generic centered rectangle as a calibrated print area. A product may appear in the catalog as a preview-only item until its geometry is verified.

## Implementation order

1. Continue with the already pinned MIT OpenMerch assets; audit and normalize each product family.
2. Build a reusable template manifest and asset validator so new sources can be ingested once.
3. Implement user-facing selection only for production-ready templates; never expose missing assets as if they were ready.
4. Add Printify metadata integration only after permission and authentication decisions are made.
5. Keep the end-user flow artwork-only: product assets and print areas are always loaded internally by Moxy.
