# Moxy Development Roadmap

## First supported fixture set

| Product | Surface profile | Required assets | Acceptance criteria |
|---|---|---|---|
| T-shirt | Fabric | Base photo, print mask, displacement, lighting | Artwork follows folds; highlights and shadows remain natural |
| Mug | Cylindrical ceramic | Base photo, wrap mask, cylindrical displacement, lighting | Artwork wraps without a flat rectangular appearance or edge seams |
| Tote bag | Canvas fabric | Base photo, print mask, fabric displacement, lighting | Artwork follows fabric texture and bag folds |

## Implementation order
1. Validate flat compositing and test fixtures.
2. Verify perspective corner alignment.
3. Tune displacement sampling and material profiles.
4. Validate lighting/texture compositing and blend modes.
5. Build upload, preview and template-management UI.
6. Add batch jobs, then optional AI scene generation.

## Release rule
Do not call the engine production-ready until T-shirt, mug and tote fixtures pass automated validation and visual review.
