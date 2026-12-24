import Link from "next/link";

export default function Home() {
  return (
    <main className="marketing-shell">
      <nav className="marketing-nav"><Link className="brand" href="/">moxy<span>.</span></Link><div className="marketing-links"><a href="#features">Özellikler</a><a href="#workflow">Nasıl çalışır?</a></div><Link className="nav-cta" href="/app">Uygulamayı aç ↗</Link></nav>
      <section className="marketing-hero">
        <div className="hero-copy"><div className="eyebrow"><i/> PRODUCT MOCKUP STUDIO</div><h1>Ürünlerini<br/><em>gerçek gibi</em><br/>göster.</h1><p>Tasarımını seç, ürün yüzeyine yerleştir ve gerçekçi mockup görsellerini tek bir çalışma alanında oluştur.</p><div className="hero-actions"><Link className="primary-cta" href="/app">Çalışma alanına geç <span>↗</span></Link><a className="text-cta" href="#workflow">Nasıl çalışır? ↓</a></div><div className="hero-proof"><span><i/> GÖRSEL İŞLEME MOTORU</span><span>PNG · JPEG · WEBP</span></div></div>
        <div className="hero-art" aria-label="Moxy mockup studio preview"><div className="art-glow"/><div className="mock-window"><div className="mock-window-top"><span>moxy<span>.</span></span><div><i/><i/><i/></div></div><div className="mock-window-body"><div className="mock-side"><b>WORKSPACE</b><span className="selected">✳ Mockup studio</span><span>▦ Product catalog</span><span>◷ Projects</span></div><div className="mock-stage"><div className="stage-label">PRODUCT PREVIEW / 01</div><div className="tee-shape"><div className="tee-print">YOUR<br/>DESIGN</div></div><div className="stage-controls"><span>CLASSIC T-SHIRT</span><span>FRONT VIEW</span></div></div></div></div><div className="floating-tag tag-top">SURFACE WARP <b>✓</b></div><div className="floating-tag tag-bottom">REALISTIC LIGHTING <b>✓</b></div></div>
      </section>
      <section className="feature-band" id="features"><div><span>01</span><strong>Yüzeye uyum</strong><p>Perspektif ve yüzey deformasyonu.</p></div><div><span>02</span><strong>Maske kontrollü baskı</strong><p>Tasarımı baskı alanında tut.</p></div><div><span>03</span><strong>Işık ve gölge</strong><p>Ürün dokusunu koruyan kompozit.</p></div></section>
      <section className="workflow-section" id="workflow"><div><div className="eyebrow">SIMPLE WORKFLOW</div><h2>Üç adımda<br/><em>mockup üret.</em></h2></div><div className="workflow-steps"><article><span>01</span><h3>Ürünü seç</h3><p>Ürün ailesi ve uygun varyantı belirle.</p></article><article><span>02</span><h3>Tasarımını yerleştir</h3><p>Görselini yükle ve baskı alanını ayarla.</p></article><article><span>03</span><h3>Render al</h3><p>Sonucu incele ve dışa aktar.</p></article></div></section>
      <section className="closing-cta"><div><div className="eyebrow">YOUR CREATIVE WORKSPACE</div><h2>İlk mockup'ını<br/><em>oluşturmaya başla.</em></h2></div><Link className="primary-cta" href="/app">Moxy'yi aç <span>↗</span></Link></section>
      <footer className="marketing-footer"><Link className="brand" href="/">moxy<span>.</span></Link><span>PRODUCT MOCKUP STUDIO · EARLY ACCESS</span><span>© 2026 MOXY</span></footer>
    </main>
  );
}
