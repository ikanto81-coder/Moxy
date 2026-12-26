import Link from "next/link";
import { mockupCatalog } from "@/core/mockup/catalog";

const categoryLabels: Record<string, string> = {
  apparel: "Giyim", drinkware: "Bardak & termos", bags: "Çanta",
  "wall-art": "Duvar dekoru", other: "Diğer ürünler",
};
const categories = Object.entries(categoryLabels).map(([key, label]) => ({
  key, label, count: mockupCatalog.filter((item) => item.category === key).length,
})).filter((item) => item.count > 0);

export default function AppDashboard() {
  return (
    <main className="app-shell">
      <aside className="app-sidebar">
        <Link href="/" className="brand">moxy<span>.</span></Link>
        <div className="sidebar-label">ÇALIŞMA ALANI</div>
        <nav className="app-navigation" aria-label="Ana gezinme">
          <Link className="side-link active" href="/app"><span>⌂</span> Genel bakış</Link>
          <Link className="side-link" href="/app/catalog"><span>▦</span> Ürün kataloğu</Link>
          <Link className="side-link" href="/studio"><span>✳</span> Mockup stüdyosu</Link>
        </nav>
        <div className="sidebar-bottom"><div className="profile-chip">M</div><div><strong>Misafir çalışma alanı</strong><small>Yerel önizleme</small></div></div>
      </aside>
      <section className="app-main">
        <header className="app-topbar"><div><span className="crumb">MOXY /</span> Genel bakış</div><span className="env-pill"><i /> GELİŞTİRME SÜRÜMÜ</span></header>
        <div className="dashboard-content">
          <div className="dash-welcome"><div><div className="eyebrow">MOXY PRODUCT WORKSPACE</div><h1>Fikirden mockup'a.<br/><em>Tek bir çalışma alanında.</em></h1><p>Ürün kataloğunu keşfet, tasarım stüdyosunu aç ve çalışmalarını tek yerden yönet.</p></div><Link className="primary-cta" href="/app/catalog">Ürünleri keşfet <span>↗</span></Link></div>
          <div className="dash-stats">
            <article className="stat-card"><span>ÜRÜN KATALOĞU</span><strong>{mockupCatalog.length.toString().padStart(2,"0")}</strong><small>Tanımlı ürün kaydı</small></article>
            <article className="stat-card"><span>ÜRÜN AİLESİ</span><strong>{categories.length.toString().padStart(2,"0")}</strong><small>Katalog kategorisi</small></article>
            <article className="stat-card"><span>ÇALIŞMA ALANI</span><strong>01</strong><small>Mockup stüdyosu</small></article>
          </div>
          <div className="dash-section-head"><div><div className="eyebrow">BAŞLANGIÇ</div><h2>Çalışma alanın</h2></div><span className="section-caption">MOXY WORKSPACE</span></div>
          <div className="action-grid">
            <Link href="/app/catalog" className="action-card featured"><div className="action-icon">▦</div><span className="card-kicker">01 / DISCOVER</span><h3>Ürün kataloğu</h3><p>Ürün ailelerini, modelleri, varyantları ve kaynak hazırlık durumlarını incele.</p><b>Kataloğu aç ↗</b></Link>
            <Link href="/studio" className="action-card"><div className="action-icon">✳</div><span className="card-kicker">02 / CREATE</span><h3>Mockup stüdyosu</h3><p>Tasarımını çalışma alanına al ve ürün üzerinde konumlandır.</p><b>Stüdyoyu aç ↗</b></Link>
            <Link href="/app/catalog" className="action-card"><div className="action-icon">⌕</div><span className="card-kicker">03 / BROWSE</span><h3>Ürün detaylarını incele</h3><p>Her ürünün görünümlerini, varyantlarını ve gerekli varlıklarını görüntüle.</p><b>Ürünleri incele ↗</b></Link>
          </div>
          <div className="dash-section-head catalog-head"><div><div className="eyebrow">ÜRÜN AİLELERİ</div><h2>Katalog kapsamı</h2></div><Link className="section-caption catalog-all-link" href="/app/catalog">TÜM KATALOĞU GÖR ↗</Link></div>
          <div className="category-grid">{categories.map((item) => <Link className="category-tile" href="/app/catalog" key={item.key}><span>{item.label}</span><strong>{item.count.toString().padStart(2,"0")}</strong></Link>)}</div>
          <div className="notice-strip"><span>i</span><p><strong>Katalog durumu:</strong> Ürünler kaynak varlıklarına göre listelenir. Baskı alanı ve render profili doğrulanmamış ürünler kullanıma hazır olarak gösterilmez.</p></div>
        </div>
        <footer className="app-footer">MOXY © 2026 <span>PRODUCT MOCKUP WORKSPACE</span></footer>
      </section>
    </main>
  );
}
