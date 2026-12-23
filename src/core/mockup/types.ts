export type ImageFormat = "png" | "jpeg" | "webp";

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Portable API-level product template metadata. */
export interface MockupTemplate {
  id: string;
  name: string;
  category: "apparel" | "drinkware" | "bags" | "wall-art" | "other";
  baseImage: Buffer;
  printMask: Buffer;
  displacementMap?: Buffer;
  lightingMap?: Buffer;
  printArea: Rect;
  perspectiveQuad?: [[number, number], [number, number], [number, number], [number, number]];
  lightingOpacity?: number;
}

export interface RenderOptions {
  format?: ImageFormat;
  quality?: number;
  width?: number;
}
