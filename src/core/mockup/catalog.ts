import type { MockupTemplate } from "./types";

export type CatalogAssetStatus = "base-only" | "base-and-zone" | "base-mask-variants" | "requires-original-assets";

export interface CatalogProduct {
  id: string;
  name: string;
  category: MockupTemplate["category"];
  source: "openmerch" | "moxy";
  sourceRepository: string;
  sourcePaths: string[];
  assetStatus: CatalogAssetStatus;
  views: ("front" | "back" | "left" | "right")[];
  variants: string[];
  notes: string;
}

/**
 * Product definitions are separate from binary template assets.
 * A product is not render-ready until source files are imported, normalized
 * and passed through validate-template.ts.
 */
export const mockupCatalog: CatalogProduct[] = [
  { id: "tshirt-classic", name: "Classic T-Shirt", category: "apparel", source: "openmerch", sourceRepository: "https://github.com/osmaar/openmerch-engine", sourcePaths: ["products/tshirt/basic_tshirt_front.png", "products/tshirt/basic_tshirt_back.png", "products/tshirt/config.ts"], assetStatus: "base-and-zone", views: ["front", "back"], variants: ["S", "M", "L", "XL"], notes: "Source zone calibration exists; Moxy still needs a normalized mask/profile adapter." },
  { id: "tshirt-oversize", name: "Oversize T-Shirt", category: "apparel", source: "openmerch", sourceRepository: "https://github.com/osmaar/openmerch-engine", sourcePaths: ["products/tshirt-oversize/front.png", "products/tshirt-oversize/back.png"], assetStatus: "base-and-zone", views: ["front", "back"], variants: ["S", "M", "L", "XL"], notes: "Base views exist; verify exact zone metadata and create Moxy masks before rendering." },
  { id: "tshirt-box-tee", name: "Box T-Shirt", category: "apparel", source: "openmerch", sourceRepository: "https://github.com/osmaar/openmerch-engine", sourcePaths: ["products/tshirt-box-tee/front.png", "products/tshirt-box-tee/back.png"], assetStatus: "base-and-zone", views: ["front", "back"], variants: ["S", "M", "L", "XL"], notes: "Base views exist; verify exact zone metadata and create Moxy masks before rendering." },
  { id: "hoodie-premium", name: "Premium Hoodie", category: "apparel", source: "openmerch", sourceRepository: "https://github.com/osmaar/openmerch-engine", sourcePaths: ["products/hoodie/front.png", "products/hoodie/back.png"], assetStatus: "base-and-zone", views: ["front", "back"], variants: ["S", "M", "L", "XL"], notes: "Base views exist; derive front/back masks and validate fold-aware displacement." },
  { id: "cap-dad-hat", name: "Dad Hat", category: "apparel", source: "openmerch", sourceRepository: "https://github.com/osmaar/openmerch-engine", sourcePaths: ["products/cap-dad-hat/front.png", "products/cap-dad-hat/back.png"], assetStatus: "base-only", views: ["front", "back"], variants: ["One size"], notes: "Needs a curved decoration zone and cap-specific warp profile." },
  { id: "cap-trucker", name: "Trucker Hat", category: "apparel", source: "openmerch", sourceRepository: "https://github.com/osmaar/openmerch-engine", sourcePaths: ["products/cap-trucker/front.png", "products/cap-trucker/back.png"], assetStatus: "base-only", views: ["front", "back"], variants: ["One size"], notes: "Needs a curved front-panel mask and cap-specific warp profile." },
  { id: "mug", name: "Glossy Mug", category: "drinkware", source: "openmerch", sourceRepository: "https://github.com/osmaar/openmerch-engine", sourcePaths: ["products/mug/front.png", "products/mug/left.png", "products/mug/right.png", "products/mug/overlays/11oz-overlay.png", "products/mug/overlays/15oz-overlay.png", "products/mug/overlays/20oz-overlay.png"], assetStatus: "base-mask-variants", views: ["front", "left", "right"], variants: ["11 oz", "15 oz", "20 oz"], notes: "Overlays and variants exist; normalize mask polarity, bounds and cylindrical warp." },
  { id: "wall-art", name: "Wall Art", category: "wall-art", source: "openmerch", sourceRepository: "https://github.com/osmaar/openmerch-engine", sourcePaths: ["products/wall-art/front.png", "products/wall-art/overlays/12x16-overlay.png", "products/wall-art/overlays/16x20-overlay.png", "products/wall-art/overlays/18x24-overlay.png", "products/wall-art/overlays/24x36-overlay.png"], assetStatus: "base-mask-variants", views: ["front"], variants: ["12×16", "16×20", "18×24", "24×36"], notes: "Overlay assets exist; use Moxy canvas material/frame pipeline after validation." },
  { id: "desk-mat", name: "Desk Mat", category: "other", source: "openmerch", sourceRepository: "https://github.com/osmaar/openmerch-engine", sourcePaths: ["products/desk-mat/front.png", "products/desk-mat/displacement-front.png", "products/desk-mat/overlays/12x18-overlay.png", "products/desk-mat/overlays/12x22-overlay.png", "products/desk-mat/overlays/16x32-overlay.png"], assetStatus: "base-mask-variants", views: ["front"], variants: ["12×18", "12×22", "16×32"], notes: "Overlay and displacement assets exist; normalize surface profile." },
  { id: "mousepad", name: "Mousepad", category: "other", source: "openmerch", sourceRepository: "https://github.com/osmaar/openmerch-engine", sourcePaths: ["products/mousepad/front.png", "products/mousepad/overlays/front-overlay.png"], assetStatus: "base-mask-variants", views: ["front"], variants: ["Standard"], notes: "Overlay exists; verify whether a dedicated displacement map is needed." },
  { id: "pillow", name: "Throw Pillow", category: "other", source: "openmerch", sourceRepository: "https://github.com/osmaar/openmerch-engine", sourcePaths: ["products/pillow/front.png", "products/pillow/back.png", "products/pillow/displacement-front.png", "products/pillow/overlays/18x18-front-overlay.png", "products/pillow/overlays/18x18-back-overlay.png", "products/pillow/overlays/20x12-front-overlay.png", "products/pillow/overlays/20x12-back-overlay.png", "products/pillow/overlays/22x22-front-overlay.png", "products/pillow/overlays/22x22-back-overlay.png"], assetStatus: "base-mask-variants", views: ["front", "back"], variants: ["18×18", "20×12", "22×22"], notes: "Front/back overlays and displacement exist; validate fabric folds and alignment." },
  { id: "poster", name: "Poster", category: "wall-art", source: "openmerch", sourceRepository: "https://github.com/osmaar/openmerch-engine", sourcePaths: ["products/poster/front.png", "products/poster/overlays/front-overlay.png"], assetStatus: "base-mask-variants", views: ["front"], variants: ["5×7", "8×10", "12×16", "16×20", "18×24", "24×36"], notes: "Overlay exists; add bleed and crop-safe area metadata." },
];

/** Product families that still need new, licensed source photography/assets. */
export const plannedApparelProducts = ["polo-shirt", "sweatshirt", "zip-hoodie", "tank-top", "shirt", "jacket", "coat", "trousers", "shorts", "leggings", "tracksuit", "dress", "kidswear", "babywear"] as const;