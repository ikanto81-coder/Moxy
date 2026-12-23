import test from "node:test";
import assert from "node:assert/strict";
import { mockupCatalog } from "../../core/mockup/catalog";

test("mockup catalog has unique stable product ids", () => {
  const ids = mockupCatalog.map((product) => product.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("every catalog product records source assets and a readiness state", () => {
  for (const product of mockupCatalog) {
    assert.ok(product.sourceRepository.startsWith("https://github.com/"));
    assert.ok(product.sourcePaths.length > 0, product.id);
    assert.ok(product.variants.length > 0, product.id);
    assert.ok(product.views.length > 0, product.id);
  }
});

test("products without calibrated print zones are not marked zone-ready", () => {
  for (const id of ["tshirt-oversize", "tshirt-box-tee", "hoodie-premium", "cap-dad-hat", "cap-trucker"]) {
    const product = mockupCatalog.find((entry) => entry.id === id);
    assert.ok(product, id);
    assert.equal(product.assetStatus, "base-only", id);
  }
});

test("phone case catalog does not imply all model overlays are available", () => {
  const product = mockupCatalog.find((entry) => entry.id === "phone-case");
  assert.ok(product);
  assert.match(product.notes, /only iPhone 17 Pro Max has a dedicated overlay/);
  assert.equal(product.variants.length, 31);
});
