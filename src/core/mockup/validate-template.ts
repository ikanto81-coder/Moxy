import type { MockupTemplate } from "./types";

export function validateTemplate(template: MockupTemplate): void {
  if (!template || typeof template !== "object") {
    throw new Error("A template is required");
  }
  if (!template.id?.trim() || !template.name?.trim()) {
    throw new Error("Template id and name are required");
  }
  const area = template.printArea;
  if (!area || typeof area !== "object") {
    throw new Error("printArea is required");
  }
  const { x, y, width, height } = area;
  for (const [key, value] of Object.entries({ x, y, width, height })) {
    if (!Number.isFinite(value) || !Number.isInteger(value)) {
      throw new Error(`printArea.${key} must be a finite integer`);
    }
  }
  if (x < 0 || y < 0 || width <= 0 || height <= 0) {
    throw new Error("printArea must have non-negative origin and positive dimensions");
  }
  if (template.lightingOpacity !== undefined &&
      (!Number.isFinite(template.lightingOpacity) || template.lightingOpacity < 0 || template.lightingOpacity > 1)) {
    throw new Error("lightingOpacity must be between 0 and 1");
  }
  if (template.perspectiveQuad) {
    if (template.perspectiveQuad.length !== 4) {
      throw new Error("perspectiveQuad must contain four corners");
    }
    for (const [index, point] of template.perspectiveQuad.entries()) {
      if (point.length !== 2 || !point.every(Number.isFinite)) {
        throw new Error(`perspectiveQuad point ${index} must contain finite x/y coordinates`);
      }
    }
  }
}
