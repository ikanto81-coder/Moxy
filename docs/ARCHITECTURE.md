# Moxy — System Architecture

## Product boundary
Moxy is an independent product mockup application and rendering engine. It has no runtime or repository dependency on Catalox. Any future integration must be an explicit, separately planned adapter.

## Core pipeline
1. Asset intake — validate uploads, normalize orientation, dimensions and color profile.
2. Template registry — store base product image, print mask, optional displacement and lighting maps, geometry and metadata.
3. Artwork preparation — transparency handling, fit modes, scaling and optional background cleanup.
4. Surface transform — perspective mapping, displacement and product-specific profiles.
5. Compositing — apply print mask, preserve highlights/shadows and blend material texture.
6. Render/export — deterministic PNG/JPEG/WebP output.
7. Batch orchestration — queue multiple template/artwork combinations with retries and progress.

## Engine modules
- Asset intake and validation
- Template registry and versioning
- Artwork preparation
- Surface warp and displacement
- Masked compositor and lighting blend
- Render/export orchestration
- Batch engine (planned)
- Optional AI scene adapter (planned, separate from deterministic rendering)

## Product milestones
- M0: independent repository, app shell, typed template contract and health endpoint.
- M1: reliable flat compositor and licensed/synthetic fixtures.
- M2: perspective and displacement surface realism.
- M3: upload workflow, interactive preview and template management.
- M4: batch rendering and optional AI scene adapter.
- M5: accounts, workspaces, history, object storage, usage metering and admin controls.

## Quality gates
- Geometry validation rejects out-of-bounds or degenerate regions.
- Source artwork is never destructively overwritten.
- Identical inputs and parameters produce deterministic output.
- Masks have explicit luminance/alpha semantics.
- EXIF orientation and color profiles are normalized at intake.
- Visual fixtures cover edges, deformation, highlights, shadows and product identity.
