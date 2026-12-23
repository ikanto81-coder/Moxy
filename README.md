# Moxy

Moxy is an independent, web-first product mockup studio and deterministic rendering engine. It is not part of Catalox and has no runtime dependency on Catalox.

## Product direction

Create realistic product mockups from source artwork and reusable product templates. The initial catalog covers apparel, drinkware, wall art and accessories. Catalog entries are not advertised as render-ready until their binary assets, print masks and calibration are present.

## Current engine capabilities

- Sharp-based server-side image compositing
- Grayscale and alpha print masks
- Four-corner perspective mapping
- RGB displacement maps for authored surface deformation
- Optional masked lighting/shadow maps
- PNG, JPEG and WebP export

## Web application

The repository includes a working Next.js/React studio: upload a base photo, artwork and print mask; configure print placement, perspective, surface/material options and export; render and download the result. The template catalog is metadata-only until each source asset is imported, normalized and validated.

## Stack

- Next.js + React + TypeScript
- Sharp for image processing
- Template-driven 2D surface rendering
- Future persistence and object-storage adapters will be selected before production

## Local development

```bash
npm install
npm run dev
```

Validation:

```bash
npm run typecheck
npm run test:moxy
npm run build
```

## Scope and limitations

The first engine release is a deterministic 2D image pipeline. It does not yet provide full 3D garment simulation, automatic wrinkle inference, automatic print-area detection or AI scene generation. Product-specific displacement and lighting maps currently need to be authored.

See [Architecture](docs/ARCHITECTURE.md), [Roadmap](docs/ROADMAP.md) and [Engine V1](docs/mockup-engine-v1.md).
