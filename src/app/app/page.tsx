import Link from "next/link";
import { mockupCatalog } from "@/core/mockup/catalog";

const categoryLabels: Record<string, string> = {
  apparel: "Giyim",
  drinkware: "Bardak & termos",
  bags: "Çanta",
  "wall-art": "Duvar dekoru",
  other: "Diğer ürünler",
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
        <Link className="side-link active" href="/app"><span>⌂</span> Genel bakış</Link>
        <Link className="side-link" href="/studio"><span>✳</span> Mockup stüdyosu</Link>
        <a className="side-link disabled" aria-disabled="true"><span>▦</span> Ürün kataloğu <small>Yakında</small></a>
        <a className="side-link disabled" aria-disabled="true"><span>◷</span> Projeler <small>Yakında</small></a>
        <div className="sidebar-bottom"><div className="profile-chip">M</div><div><strong>Misafir çalışma alanı</strong><small>Yerel önizleme</small></div></div>
      </aside>
      <section className="app-main">
        <header className="app-topbar"><div><span className="crumb">MOXY /</span> Genel bakış</div><span className="env-pill"><i /> GELİŞTİRME SÜRÜMÜ</span></header>
        <div className="dashboard-content">
          <div className="dash-welcome"><div><div className="eyebrow">MOXY PRODUCT WORKSPACE</div><h1>Fikirden mockup'a.<br/><em>Tek bir çalışma alanında.</em></h1><p>Ürününü seç, tasarımını yerleştir ve gerçekçi ürün görselleri oluştur. Moxy'nin çalışma alanı adım adım hazırlanıyor.</p></div><Link className="primary-cta" href="/studio">Stüdyoyu aç <span>↗</span></Link></div>
          <div className="dash-stats">
            <article className="stat-card"><span>ÜRÜN KATALOĞU</span><strong>{mockupCatalog.length}</strong><small>Tanımlı ürün kaydı</small></article>
            <article className="stat-card"><span>ÇALIŞMA ALANI</span><strong>01</strong><small>Render stüdyosu</small></article>
            <article className="stat-card"><span>KAYITLI PROJE</span><strong>—</strong><small>Proje kaydı henüz etkin değil</small></article>
          </div>
          <div className="dash-section-head"><div><div className="eyebrow">BAŞLANGIÇ</div><h2>Ne yapmak istersin?</h2></div><span className="section-caption">İLK ÇALIŞMA AKIŞI</span></div>
          <div className="action-grid">
            <Link href="/studio" className="action-card featured"><div className="action-icon">✳</div><span className="card-kicker">01 / CREATE</span><h3>Mockup oluştur</h3><p>Ürün fotoğrafı, tasarım ve baskı alanı haritasıyla ilk render'ını hazırla.</p><b>Stüdyoya git ↗</b></Link>
            <article className="action-card muted-card"><div className="action-icon">▦</div><span className="card-kicker">02 / DISCOVER</span><h3>Ürün kataloğu</h3><p>Ürün aileleri ve varyantlar katalog arayüzüne bağlanıyor.</p><span className="coming">ENTEGRASYON AŞAMASINDA</span></article>
            <article className="action-card muted-card"><div className="action-icon">◷</div><span className="card-kicker">03 / ORGANIZE</span><h3>Projelerin</h3><p>Mockup çalışmalarını kaydetme ve tekrar açma özelliği sırada.</p><span className="coming">ENTEGRASYON AŞAMASINDA</span></article>
          </div>
          <div className="dash-section-head catalog-head"><div><div className="eyebrow">ÜRÜN AİLELERİ</div><h2>Katalog kapsamı</h2></div><span className="section-caption">KAYNAK KAYITLARI · HENÜZ TAMAMI RENDER'A HAZIR DEĞİL</span></div>
          <div className="category-grid">{categories.map((item) => <div className="category-tile" key={item.key}><span>{item.label}</span><strong>{item.count.toString().padStart(2,"0")}</strong></div>)}</div>
          <div className="notice-strip"><span>i</span><p><strong>Geliştirme notu:</strong> Katalogdaki ürün kayıtları, maskeleri doğrulanıp gerçek render testlerinden geçmeden kullanılabilir ürün olarak işaretlenmeyecek.</p></div>
        </div>
        <footer className="app-footer">MOXY © 2026 <span>PRODUCT MOCKUP WORKSPACE</span></footer>
      </section>
    </main>
  );
}
