import Link from "next/link";
import { notFound } from "next/navigation";
import { mockupCatalog } from "@/core/mockup/catalog";

const categoryLabels: Record<string, string> = {
  apparel: "Giyim", drinkware: "Bardak & termos", bags: "Çanta",
  "wall-art": "Duvar dekoru", other: "Diğer ürünler",
};
const statusLabels: Record<string, string> = {
  "base-only": "Ürün görseli mevcut · baskı profili bekleniyor",
  "base-and-zone": "Baskı alanı verisi mevcut · adaptör gerekli",
  "base-overlay-variants": "Overlay ve varyant mevcut · kalibrasyon gerekli",
  "base-displacement-overlay-variants": "Overlay + displacement mevcut · doğrulama gerekli",
  "requires-original-assets": "Kaynak dosya bekleniyor",
};

export default async function ProductDetailPage({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  const product = mockupCatalog.find((item) => item.id === productId);
  if (!product) notFound();
  const preview = product.sourcePaths.find((path) => /\.(png|jpe?g|webp)$/i.test(path) && path.startsWith("/"));
  const canOpenStudio = product.id === "tshirt-classic";
  return (
    <main className="app-shell">
      <aside className="app-sidebar">
        <Link href="/" className="brand">moxy<span>.</span></Link>
        <div className="sidebar-label">ÇALIŞMA ALANI</div>
        <nav className="app-navigation" aria-label="Ana gezinme">
          <Link className="side-link" href="/app"><span>⌂</span> Genel bakış</Link>
          <Link className="side-link active" href="/app/catalog"><span>▦</span> Ürün kataloğu</Link>
          <Link className="side-link" href="/studio"><span>✳</span> Mockup stüdyosu</Link>
        </nav>
        <div className="sidebar-bottom"><div className="profile-chip">M</div><div><strong>Misafir çalışma alanı</strong><small>Yerel önizleme</small></div></div>
      </aside>
      <section className="app-main">
        <header className="app-topbar"><div><span className="crumb">MOXY / KATALOG /</span> {product.name}</div><span className="env-pill"><i /> ÜRÜN DETAYI</span></header>
        <div className="dashboard-content product-detail-content">
          <Link className="back-link" href="/app/catalog">← Ürün kataloğuna dön</Link>
          <div className="product-detail-grid">
            <div className="product-detail-visual">
              {preview ? <img src={preview} alt={product.name} /> : <div className="product-image-empty">Görsel kaynağı tanımlanmamış</div>}
              <span className="product-view-label">{product.views.map((view) => view.toUpperCase()).join(" · ")}</span>
            </div>
            <div className="product-detail-info">
              <div className="eyebrow">{categoryLabels[product.category] ?? product.category} / {product.source.toUpperCase()}</div>
              <h1>{product.name}</h1>
              <p className="product-detail-description">{product.notes}</p>
              <div className="product-readiness"><span>VARLIK DURUMU</span><strong>{statusLabels[product.assetStatus] ?? product.assetStatus}</strong></div>
              <div className="product-detail-block"><span>VARYANTLAR</span><div className="variant-chip-list">{product.variants.map((variant) => <span key={variant}>{variant}</span>)}</div></div>
              <div className="product-detail-block"><span>ÜRÜN GÖRÜNÜMLERİ</span><div className="variant-chip-list">{product.views.map((view) => <span key={view}>{view === "front" ? "Ön" : view === "back" ? "Arka" : view === "left" ? "Sol" : "Sağ"}</span>)}</div></div>
              <div className="product-detail-actions">
                {canOpenStudio ? <Link className="primary-cta" href="/studio">Bu ürünle stüdyoyu aç ↗</Link> : <span className="studio-unavailable">Bu ürünün şablonu henüz stüdyoya bağlanmadı.</span>}
                <a className="source-repository-link" href={product.sourceRepository} target="_blank" rel="noreferrer">Kaynak deposunu görüntüle ↗</a>
              </div>
            </div>
          </div>
          <section className="product-assets-section">
            <div className="dash-section-head"><div><div className="eyebrow">ASSET INVENTORY</div><h2>Kaynak dosyaları</h2></div><span className="section-caption">{product.sourcePaths.length} DOSYA</span></div>
            <ul className="product-asset-list">{product.sourcePaths.map((path) => <li key={path}><code>{path}</code></li>)}</ul>
          </section>
        </div>
        <footer className="app-footer">MOXY © 2026 <span>PRODUCT MOCKUP WORKSPACE</span></footer>
      </section>
    </main>
  );
}
