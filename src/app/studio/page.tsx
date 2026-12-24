"use client";

import { useEffect, useState } from "react";
import ArtworkPlacementEditor from "@/components/ArtworkPlacementEditor";
import { deleteStoredProject, listStoredProjects, loadStoredProject, saveStoredProject } from "@/lib/project-storage";
import { mockupCatalog } from "@/core/mockup/catalog";

type ImageKey = "base" | "artwork" | "mask" | "displacement" | "lighting";
type AreaKey = "left" | "top" | "width" | "height";
type ProductKind = "apparel" | "drinkware" | "bags" | "wall-art";


const PRODUCT_COLORS: Record<string, [number, number, number]> = {
  source: [255, 255, 255], black: [28, 29, 32], navy: [28, 48, 82],
  red: [174, 42, 48], forest: [45, 91, 67], grey: [128, 132, 138],
};

async function recolorProductImage(source: File, color: string): Promise<File> {
  if (color === "source") return source;
  const bitmap = await createImageBitmap(source);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Canvas is unavailable.");
    context.drawImage(bitmap, 0, 0);
    const image = context.getImageData(0, 0, canvas.width, canvas.height);
    const [red, green, blue] = PRODUCT_COLORS[color] ?? PRODUCT_COLORS.source;
    for (let i = 0; i < image.data.length; i += 4) {
      if (image.data[i + 3] === 0) continue;
      const luminance = (image.data[i] * 0.2126 + image.data[i + 1] * 0.7152 + image.data[i + 2] * 0.0722) / 255;
      const shade = 0.28 + luminance * 0.9;
      image.data[i] = Math.min(255, red * shade);
      image.data[i + 1] = Math.min(255, green * shade);
      image.data[i + 2] = Math.min(255, blue * shade);
    }
    context.putImageData(image, 0, 0);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Could not encode recolored product.")), "image/png"));
    return new File([blob], `classic-tshirt-${color}.png`, { type: "image/png" });
  } finally {
    bitmap.close();
  }
}
\nconst productKinds: { value: ProductKind; label: string; guidance: string }[] = [
  { value: "apparel", label: "T-shirt / Apparel", guidance: "Manual 2D compositing only. Upload and align your own garment photo, print mask and optional fabric maps; this is not a calibrated garment template." },
  { value: "drinkware", label: "Mug / Drinkware", guidance: "Manual 2D compositing only. A cylindrical wrap and seam are not generated automatically; supply a prepared photo, mask and surface maps." },
  { value: "bags", label: "Tote bag", guidance: "Manual 2D compositing only. No calibrated tote template is included; supply your own product photo, print mask and fabric maps." },
  { value: "wall-art", label: "Canvas wall art", guidance: "Manual 2D compositing with optional canvas finish. Supply a front-face mask and suitable photo; edge wrapping is not generated automatically." },
];

const imageFields: { key: ImageKey; title: string; required: boolean; hint: string }[] = [
  { key: "artwork", title: "Your design", required: true, hint: "Upload PNG, JPEG or WebP. Product photo and print mask load from Moxy catalog." },
];

export default function Home() {
  const [files, setFiles] = useState<Partial<Record<ImageKey, File>>>({});
  const [productKind] = useState<ProductKind>("apparel");
  const [selectedProductId, setSelectedProductId] = useState("tshirt-classic");
  const [selectedSize, setSelectedSize] = useState("M");
  const [selectedColor, setSelectedColor] = useState("source");
  const [originalBase, setOriginalBase] = useState<File | null>(null);
  const [basePreviewUrl, setBasePreviewUrl] = useState<string | null>(null);
  const [selectedSurface, setSelectedSurface] = useState("front");
  const selectedProduct = mockupCatalog.find((product) => product.id === selectedProductId) ?? mockupCatalog[0];
  const studioReadyProducts = mockupCatalog.filter((product) => product.id === "tshirt-classic");
  const [area, setArea] = useState<Record<AreaKey, string>>({
    left: "0", top: "0", width: "600", height: "600",
  });
  const [format, setFormat] = useState("png");
  const [quality, setQuality] = useState("92");
  const [lightingOpacity, setLightingOpacity] = useState("0.35");
  const [canvasDepth, setCanvasDepth] = useState("18");
  const [canvasShadow, setCanvasShadow] = useState("0.24");
  const [perspectiveJson, setPerspectiveJson] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [resultName, setResultName] = useState("");
  const [templateBusy, setTemplateBusy] = useState(false);
  const [templateStatus, setTemplateStatus] = useState("");
  const [projectName, setProjectName] = useState("Untitled project");
  const [savedProjects, setSavedProjects] = useState<{ id: string; name: string; updatedAt: number }[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [projectStatus, setProjectStatus] = useState("");
  const [placement, setPlacement] = useState({ x: 0.5, y: 0.5, scaleX: 0.82, scaleY: 0.82, rotation: 0 });
  const [artworkPreviewUrl, setArtworkPreviewUrl] = useState<string | null>(null);
  const productTemplateUrl = "/vendor/openmerch/apps/demo/public/products/tshirt/basic_tshirt_front.png";

  async function refreshSavedProjects() {
    try { setSavedProjects(await listStoredProjects()); }
    catch { setProjectStatus("Local project storage is unavailable in this browser."); }
  }

  useEffect(() => { void refreshSavedProjects(); void loadCatalogTemplate(); }, []);

  useEffect(() => {
    if (!files.base) { setBasePreviewUrl(null); return; }
    const url = URL.createObjectURL(files.base);
    setBasePreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [files.base]);

  useEffect(() => {
    if (!originalBase) return;
    let cancelled = false;
    void recolorProductImage(originalBase, selectedColor).then((colored) => {
      if (!cancelled) setFiles((current) => ({ ...current, base: colored }));
    }).catch(() => { if (!cancelled) setError("Product color could not be applied to the preview."); });
    return () => { cancelled = true; };
  }, [originalBase, selectedColor]);

  async function saveProject() {
    setProjectStatus("");
    try {
      const storedFiles = Object.fromEntries(
        Object.entries(files).filter((entry): entry is [string, File] => entry[0] === "artwork" && Boolean(entry[1]))
          .map(([key, file]) => [key, { blob: file, name: file.name, type: file.type }]),
      );
      const id = selectedProjectId || crypto.randomUUID();
      await saveStoredProject({
        id, name: projectName.trim() || "Untitled project", updatedAt: Date.now(),
        productKind, productId: selectedProductId, size: selectedSize, color: selectedColor, surface: selectedSurface,
        area, format, quality, lightingOpacity, canvasDepth, canvasShadow,
        perspectiveJson, placement, files: storedFiles,
      });
      setSelectedProjectId(id);
      setProjectStatus("Project saved in this browser.");
      await refreshSavedProjects();
    } catch (cause) {
      setProjectStatus(cause instanceof Error ? cause.message : "Could not save project.");
    }
  }

  async function deleteProject() {
    if (!selectedProjectId) return;
    setProjectStatus("");
    try {
      await deleteStoredProject(selectedProjectId);
      setSelectedProjectId("");
      setProjectStatus("Project deleted from this browser.");
      await refreshSavedProjects();
    } catch (cause) {
      setProjectStatus(cause instanceof Error ? cause.message : "Could not delete project.");
    }
  }

  async function reopenProject() {
    if (!selectedProjectId) return;
    setProjectStatus("");
    try {
      const project = await loadStoredProject(selectedProjectId);
      if (!project) throw new Error("Saved project was not found.");
      const restoredFiles = Object.fromEntries(
        Object.entries(project.files).filter((entry) => Boolean(entry[1]))
          .map(([key, item]) => [key, new File([item!.blob], item!.name, { type: item!.type })]),
      ) as Partial<Record<ImageKey, File>>;
      setProjectName(project.name);
      setSelectedProductId(project.productId ?? "tshirt-classic");
      setSelectedSize(project.size ?? "M");
      setSelectedColor(project.color ?? "source");
      setSelectedSurface(project.surface ?? "front");
      setFiles((current) => ({ ...current, ...restoredFiles }));
      setArea(project.area);
      setFormat(project.format);
      setQuality(project.quality);
      setLightingOpacity(project.lightingOpacity);
      setCanvasDepth(project.canvasDepth);
      setCanvasShadow(project.canvasShadow);
      setPerspectiveJson(project.perspectiveJson);
      setPlacement(project.placement ?? { x: 0.5, y: 0.5, scaleX: 0.82, scaleY: 0.82, rotation: 0 });
      setPreviewUrl((current) => { if (current) URL.revokeObjectURL(current); return null; });
      setProjectStatus("Project reopened. Render again to refresh its preview.");
    } catch (cause) {
      setProjectStatus(cause instanceof Error ? cause.message : "Could not reopen project.");
    }
  }

  useEffect(() => {
    const artwork = files.artwork;
    if (!artwork) { setArtworkPreviewUrl(null); return; }
    const url = URL.createObjectURL(artwork);
    setArtworkPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [files.artwork]);

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  async function loadCatalogTemplate() {
    setTemplateBusy(true);
    setTemplateStatus("");
    setError("");
    try {
      const response = await fetch("/api/catalog/tshirt-classic/template");
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Catalog template could not be loaded.");
      const [baseResponse, maskResponse] = await Promise.all([
        fetch(payload.baseUrl),
        fetch(payload.maskDataUrl),
      ]);
      if (!baseResponse.ok || !maskResponse.ok) throw new Error("Product photo or generated mask could not be loaded.");
      const [baseBlob, maskBlob] = await Promise.all([baseResponse.blob(), maskResponse.blob()]);
      setFiles((current) => ({
        ...current,
        base: new File([baseBlob], "classic-tshirt-front.png", { type: "image/png" }),
        mask: new File([maskBlob], "classic-tshirt-print-mask.png", { type: "image/png" }),
      }));
      setArea({
        left: String(payload.area.left),
        top: String(payload.area.top),
        width: String(payload.area.width),
        height: String(payload.area.height),
      });
      setTemplateStatus(payload.calibration);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Catalog template could not be loaded.");
    } finally {
      setTemplateBusy(false);
    }
  }

  function updateFile(key: ImageKey, file?: File) {
    setFiles((current) => {
      const next = { ...current };
      if (file) next[key] = file;
      else delete next[key];
      return next;
    });
    if (key === "mask" && file) {
      createImageBitmap(file).then((image) => {
        setArea((current) => ({ ...current, width: String(image.width), height: String(image.height) }));
        image.close();
      }).catch(() => undefined);
    }
    setError("");
  }

  function updateArea(key: AreaKey, value: string) {
    setArea((current) => ({ ...current, [key]: value }));
  }

  async function handleRender(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!files.base || !files.artwork || !files.mask) {
      setError("Moxy product template is still loading. Please try again in a moment.");
      return;
    }

    const numericArea = Object.fromEntries(
      Object.entries(area).map(([key, value]) => [key, Number(value)]),
    ) as Record<AreaKey, number>;
    if (Object.values(numericArea).some((value) => !Number.isInteger(value) || value < 0) ||
        numericArea.width < 2 || numericArea.height < 2) {
      setError("Print-area coordinates must be non-negative whole pixels; width and height must be at least 2.");
      return;
    }

    const body = new FormData();
    for (const key of Object.keys(files) as ImageKey[]) {
      const file = files[key];
      if (file) body.append(key, file);
    }
    body.append("area", JSON.stringify(numericArea));
    body.append("productKind", productKind);
    body.append("materialProfile", productKind === "wall-art" ? "canvas" : "standard");
    if (productKind === "wall-art") body.append("materialStrength", "0.22");
    body.append("format", format);
    body.append("quality", quality);
    body.append("lightingOpacity", lightingOpacity);
    body.append("placement", JSON.stringify(placement));
    if (perspectiveJson.trim()) {
      try { JSON.parse(perspectiveJson); body.append("perspective", perspectiveJson); }
      catch { setError("Perspective must be valid JSON with normalized TL, TR, BR and BL corners."); return; }
    }
    if (productKind === "wall-art") {
      body.append("canvasDepth", canvasDepth);
      body.append("canvasShadow", canvasShadow);
    }

    setBusy(true);
    try {
      const response = await fetch("/api/mockup/render", { method: "POST", body });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({ error: "Render request failed." }));
        throw new Error(payload.error || "Render request failed.");
      }
      const blob = await response.blob();
      const nextUrl = URL.createObjectURL(blob);
      setPreviewUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return nextUrl;
      });
      setResultName(`moxy-${productKind}-mockup.${format === "jpeg" ? "jpg" : format}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong while rendering.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="studio-shell">
      <header className="topbar">
        <a className="brand" href="/">moxy<span>.</span></a>
        <nav className="studio-navigation" aria-label="Çalışma alanı gezinme">
          <a href="/app">Genel bakış</a>
          <a href="/app/catalog">Ürün kataloğu</a>
          <a className="studio-navigation-active" href="/studio">Stüdyo</a>
        </nav>
        <div className="topbar-right"><span className="live-dot" /> LOCAL RENDER STUDIO <span className="version">V1</span></div>
      </header>

      <section className="intro">
        <div className="eyebrow">PRODUCT VISUAL WORKSPACE</div>
        <h1>Make every product<br /><em>look real.</em></h1>
        <p>Choose a product template, upload your design and position it on the print area. Product photos and print masks are supplied by Moxy.</p>
      </section>

      <div className="studio-grid">
        <form className="control-panel" onSubmit={handleRender}>
          <div className="panel-heading">
            <div><div className="eyebrow">01 / INPUTS</div><h2>Build your mockup</h2></div>
            <span className="step-count">1 UPLOAD</span>
          </div>

          <div className="product-kind-field product-selection-panel">
            <div className="eyebrow">PRODUCT CONFIGURATION</div>
            <div className="export-grid">
              <label className="number-field"><span>Product category</span><select value="apparel" disabled aria-label="Product category"><option value="apparel">Giyim</option><option disabled>Bardak & termos · yakında</option><option disabled>Çanta · yakında</option><option disabled>Duvar dekoru · yakında</option></select></label>
              <label className="number-field"><span>Product model</span><select value={selectedProductId} onChange={(event) => setSelectedProductId(event.target.value)} aria-label="Product model">{mockupCatalog.map((product) => <option key={product.id} value={product.id} disabled={!studioReadyProducts.some((ready) => ready.id === product.id)}>{product.name}{product.id !== "tshirt-classic" ? " · Hazırlanıyor" : ""}</option>)}</select></label>
              <label className="number-field"><span>Size</span><select value={selectedSize} onChange={(event) => setSelectedSize(event.target.value)}>{selectedProduct.variants.map((variant) => <option key={variant} value={variant}>{variant}</option>)}</select></label>
              <label className="number-field"><span>Color</span><select value={selectedColor} onChange={(event) => setSelectedColor(event.target.value)} aria-label="Product color"><option value="source">Original</option><option value="black">Black</option><option value="navy">Navy</option><option value="red">Red</option><option value="forest">Forest green</option><option value="grey">Grey</option></select></label>
              <label className="number-field"><span>Print surface</span><select value={selectedSurface} disabled aria-label="Print surface"><option value="front">Ön yüz · mevcut</option><option value="back" disabled>Arka yüz · kalibrasyon bekliyor</option></select></label>
            </div>
            <p className="helper">Şu anda yalnızca Classic T-Shirt ön yüzü doğrulanmamış erken erişim şablonu olarak bağlıdır. Beden proje ayarı olarak saklanır; renk değiştirme ve arka yüz baskısı, uygun ürün görselleri ve baskı maskeleri eklenene kadar kapalıdır.</p>
          </div>

          <div className="catalog-template-loader project-storage-panel">
            <div><strong>Local projects</strong><small>Saved privately in this browser on this device.</small></div>
            <input aria-label="Project name" value={projectName} onChange={(event) => setProjectName(event.target.value)} placeholder="Project name" />
            <button type="button" onClick={saveProject}>Save project</button>
            <select aria-label="Saved projects" value={selectedProjectId} onChange={(event) => setSelectedProjectId(event.target.value)}>
              <option value="">Choose a saved project</option>
              {savedProjects.map((project) => <option key={project.id} value={project.id}>{project.name} · {new Date(project.updatedAt).toLocaleString()}</option>)}
            </select>
            <button type="button" onClick={reopenProject} disabled={!selectedProjectId}>Reopen project</button>
            <button type="button" onClick={deleteProject} disabled={!selectedProjectId}>Delete project</button>
            {projectStatus && <p role="status">{projectStatus}</p>}
          </div>

          <div className="catalog-template-loader">
            <div><strong>Moxy product template</strong><small>Classic T-Shirt · Front · OpenMerch source</small></div>
            <span role="status">{templateBusy ? "Loading product assets…" : templateStatus || "Product photo and print mask are managed by Moxy."}</span>
          </div>

          <div className="upload-list">
            {imageFields.map((field, index) => (
              <label className="upload-field" key={field.key}>
                <span className="upload-index">0{index + 1}</span>
                <span className="upload-copy">
                  <strong>{field.title}{field.required && <i> *</i>}</strong>
                  <small>{files[field.key]?.name || field.hint}</small>
                </span>
                <span className="upload-action">{files[field.key] ? "CHANGE" : "ADD FILE"}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  required={field.required && !files[field.key]}
                  onChange={(event) => updateFile(field.key, event.target.files?.[0])}
                />
              </label>
            ))}
          </div>

          {artworkPreviewUrl && basePreviewUrl && <ArtworkPlacementEditor artworkUrl={artworkPreviewUrl} productUrl={basePreviewUrl} printArea={{ left: Number(area.left), top: Number(area.top), width: Number(area.width), height: Number(area.height) }} onPlacementChange={setPlacement} />}

          <div className="section-divider" />
          <div className="eyebrow">02 / PRINT PLACEMENT</div>
          <h3>Automatic print area</h3>
          <p className="helper">The print area is controlled by the selected Moxy template. Use the editor handles above to place your design.</p>


          <div className="section-divider" />
          <div className="eyebrow">SURFACE GEOMETRY</div>
          <label className="number-field">
            <span>Perspective quadrilateral · optional normalized JSON</span>
            <textarea rows={4} value={perspectiveJson} onChange={(event) => setPerspectiveJson(event.target.value)} placeholder='{"topLeft":{"x":0.08,"y":0.04},"topRight":{"x":0.92,"y":0.04},"bottomRight":{"x":0.98,"y":0.96},"bottomLeft":{"x":0.02,"y":0.96}}' />
          </label>
          {productKind === "wall-art" && (
            <>
              <div className="section-divider" />
              <div className="eyebrow">CANVAS FINISH</div>
              <div className="export-grid">
                <label className="number-field"><span>Gallery edge depth · 1–80 px</span><input type="number" min="1" max="80" value={canvasDepth} onChange={(event) => setCanvasDepth(event.target.value)} /></label>
                <label className="number-field"><span>Wall shadow · 0–1</span><input type="number" min="0" max="1" step="0.05" value={canvasShadow} onChange={(event) => setCanvasShadow(event.target.value)} /></label>
              </div>
              <p className="helper">Adds woven print texture, a shaded gallery-wrap perimeter and a soft cast shadow. Use a mask that isolates the front face.</p>
            </>
          )}
          <div className="section-divider" />
          <div className="eyebrow">03 / EXPORT</div>
          <div className="export-grid">
            <label className="number-field">
              <span>Format</span>
              <select value={format} onChange={(event) => setFormat(event.target.value)}>
                <option value="png">PNG</option><option value="jpeg">JPEG</option><option value="webp">WEBP</option>
              </select>
            </label>
            <label className="number-field">
              <span>Quality · 1–100</span>
              <input type="number" min="1" max="100" value={quality} onChange={(event) => setQuality(event.target.value)} />
            </label>
          </div>
          <label className="number-field opacity-field">
            <span>Lighting strength · 0–1</span>
            <input type="number" min="0" max="1" step="0.05" value={lightingOpacity} onChange={(event) => setLightingOpacity(event.target.value)} />
          </label>

          {error && <div className="error-message" role="alert">{error}</div>}
          <button className="render-button" type="submit" disabled={busy}>
            {busy ? "Rendering your mockup…" : "Render mockup"} <span>↗</span>
          </button>
        </form>

        <section className="preview-panel">
          <div className="panel-heading">
            <div><div className="eyebrow">LIVE OUTPUT</div><h2>Preview</h2></div>
            <span className="step-count">MOXY ENGINE</span>
          </div>
          <div className={previewUrl ? "preview-canvas has-image" : "preview-canvas"}>
            {previewUrl ? <img src={previewUrl} alt="Rendered product mockup preview" /> : (
              <div className="empty-preview">
                <div className="preview-mark">m<span>.</span></div>
                <strong>Your mockup appears here</strong>
                <p>Upload your design to preview the product mockup.</p>
              </div>
            )}
          </div>
          {previewUrl && (
            <div className="result-actions">
              <span>{resultName}</span>
              <a href={previewUrl} download={resultName}>Download image ↓</a>
            </div>
          )}
          <div className="preview-note"><span className="live-dot" /> RENDERED ON SERVER · TEMPORARY PREVIEW</div>
        </section>
      </div>

      <footer className="studio-footer">MOXY · INDEPENDENT PRODUCT MOCKUP ENGINE <span>V1 / EARLY ACCESS</span></footer>
    </main>
  );
}
