# Moxy

Independent product mockup studio and deterministic rendering engine.

Moxy is developed as a standalone application. It is not part of Catalox and has no runtime dependency on Catalox.

## V1 engine

- Sharp-based product image compositor
- Alpha/grayscale print masks
- Four-corner perspective mapping
- RGB displacement maps
- Optional masked lighting and shadow maps
- PNG, JPEG and WebP output

## Development

```bash
npm install
npm run typecheck
npm run test:moxy
```

## Current scope

The first engine release is a deterministic 2D image pipeline. It does not yet provide full 3D garment simulation, automatic wrinkle inference, or automatic print-area detection. Product-specific surface maps must currently be authored.

See [the engine documentation](docs/mockup-engine-v1.md).
