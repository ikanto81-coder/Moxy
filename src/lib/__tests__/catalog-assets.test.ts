import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { mockupCatalog } from "../../core/mockup/catalog";

test("every catalog source asset resolves from the pinned OpenMerch submodule", () => {
  for (const product of mockupCatalog.filter((entry) => entry.source === "openmerch")) {
    for (const sourcePath of product.sourcePaths) {
      const localPath = sourcePath.startsWith("/vendor/openmerch/")
        ? join(process.cwd(), "public", sourcePath.replace(/^\\//, ""))
        : join(process.cwd(), "public", "vendor", "openmerch", sourcePath);
      assert.ok(existsSync(localPath), `${product.id}: missing source asset ${sourcePath}`);
    }
  }
});
