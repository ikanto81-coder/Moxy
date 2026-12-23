export default function Home() {
  return (
    <main className="shell">
      <nav className="topbar">
        <span className="brand">moxy<span>.</span></span>
        <span className="status">MOCKUP STUDIO · EARLY BUILD</span>
      </nav>
      <section className="hero">
        <p className="eyebrow">PRODUCT VISUAL WORKSPACE</p>
        <h1>Make every product<br /><em>look real.</em></h1>
        <p className="intro">
          Turn artwork into polished product mockups with precise surfaces,
          natural lighting and reusable templates.
        </p>
        <div className="actions">
          <button disabled>New mockup <span>Coming next</span></button>
          <a href="/api/health">Engine status ↗</a>
        </div>
      </section>
      <section className="tiles">
        <article><b>01 / TEMPLATE</b><h2>Choose a surface</h2><p>Garments, drinkware, bags and more.</p></article>
        <article><b>02 / COMPOSE</b><h2>Place your artwork</h2><p>Perspective, warp, texture and lighting.</p></article>
        <article><b>03 / EXPORT</b><h2>Render at scale</h2><p>Single images or consistent batch sets.</p></article>
      </section>
      <footer>MOXY · INDEPENDENT PRODUCT MOCKUP ENGINE</footer>
    </main>
  );
}
