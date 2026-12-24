import Link from "next/link";
import { mockupCatalog } from "@/core/mockup/catalog";

const statusLabels: Record<string, string> = {
  "base-only": "Yalnızca ürün görseli",
  "base-and-zone": "Baskı alanı verisi mevcut · adaptör gerekli",
  "base-overlay-variants": "Overlay ve varyant mevcut · kalibrasyon gerekli",
  "base-displacement-overlay-variants": "Overlay + displacement mevcut · doğrulama gerekli",
  "requires-original-assets": "Kaynak dosya bekleniyor",
};
const categoryLabels: Record<string, string> = {
  apparel: "Giyim", drinkware: "Bardak & termos", bags: "Çanta",
  "wall-art": "Duvar dekoru", other: "Diğer",
};

export default function CatalogPage() {
  const groups = [...new Set(mockupCatalog.map((item) => item.category))];
  return (
    <main className="app-shell">
      <aside className="app-sidebar">
        <Link href="/" className="brand">moxy<span>.</span></Link>
        <div className="sidebar-label">ÇALIŞMA ALANI</div>
        <Link className="side-link" href="/app"><span>⌂</span> Genel bakış</Link>
        <Link className="side-link active" href="/app/catalog"><span>▦</span> Ürün kataloğu</Link>
        <Link className="side-link" href="/studio"><span>✳</span> Mockup stüdyosu</Link>
        <div className="sidebar-bottom"><div className="profile-chip">M</div><div><strong>Misafir çalışma alanı</strong><small>Yerel önizleme</small></div></div>
      </aside>
      <section className="app-main">
        <header className="app-topbar"><div><span className="crumb">MOXY / KATALOG /</span> Ürünler</div><span className="env-pill"><i /> KAYNAK KATALOĞU</span></header>
        <div className="dashboard-content">
          <div className="dash-welcome"><div><div className="eyebrow">PRODUCT LIBRARY</div><h1>Ürün kataloğu.<br/><em>Kaynak ve hazırlık durumu.</em></h1><p>{mockupCatalog.length} ürün kaydı kaynak dosyalarıyla eşleştirildi. Bir kayıt, baskı alanı ve render profili doğrulanmadan hazır ürün sayılmaz.</p></div><Link className="primary-cta" href="/studio">Manuel render stüdyosu ↗</Link></div>
          {groups.map((group) => (
            <section className="catalog-group" key={group}>
              <div className="dash-section-head"><div><div className="eyebrow">PRODUCT FAMILY</div><h2>{categoryLabels[group] ?? group}</h2></div><span className="section-caption">{mockupCatalog.filter((item) => item.category === group).length} KAYIT</span></div>
              <div className="catalog-product-grid">
                {mockupCatalog.filter((item) => item.category === group).map((item) => (
                  <article className="catalog-product-card" key={item.id}>
                    <div className="catalog-product-top"><span>{item.source.toUpperCase()}</span><span>{item.views.map((view) => view.toUpperCase()).join(" · ")}</span></div>
                    <h3>{item.name}</h3>
                    <p className="catalog-status">{statusLabels[item.assetStatus] ?? item.assetStatus}</p>
                    <div className="catalog-variants"><strong>Varyantlar</strong><span>{item.variants.join(" / ")}</span></div>
                    <p className="catalog-note">{item.notes}</p>
                    <details><summary>Kaynak dosyaları ({item.sourcePaths.length})</summary><ul>{item.sourcePaths.map((path) => <li key={path}><code>{path}</code></li>)}</ul></details>
                  </article>
                ))}
              </div>
            </section>
          ))}
          <div className="notice-strip"><span>i</span><p><strong>Önemli:</strong> Bu ekran gerçek katalog kayıtlarını ve kaynak durumunu gösterir. Henüz kalibre edilmemiş ürünler render için etkinleştirilmez; stüdyo şu anda kendi ürün fotoğrafı, tasarım ve maske dosyalarını yükleyerek çalışır.</p></div>
        </div>
        <footer className="app-footer">MOXY © 2026 <span>PRODUCT MOCKUP WORKSPACE</span></footer>
      </section>
    </main>
  );
}
