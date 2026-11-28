import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="ww-footer">
      <div className="ww-wrap ww-footer-grid">
        <div className="ww-footer-brand">
          {/* eslint-disable-next-line @next/next/no-img-element -- static SVG lockup */}
          <img src="/brand/watershed-watch-horizontal.svg" alt="Watershed Watch" width={147} height={30} />
          <p>Water quality readings from Central Pennsylvania streams, reviewed by a person before they are published.</p>
        </div>
        <nav aria-label="Footer" className="ww-footer-nav">
          <Link href="/dashboard">Dashboard</Link>
          <Link href="/how-it-works">How it works</Link>
          <Link href="/about">About</Link>
          <Link href="/get-the-app">Get the app</Link>
        </nav>
        <nav aria-label="Policies" className="ww-footer-nav">
          <Link href="/privacy">Privacy</Link>
          <Link href="/accessibility">Accessibility</Link>
        </nav>
        <div className="ww-footer-credits">
          <p>Photographs from the research program’s field work. Interface images show test data, not published readings.</p>
          <p>Watershed boundaries: <a href="https://www.usgs.gov/national-hydrography/watershed-boundary-dataset">USGS Watershed Boundary Dataset</a>. Basemaps and streams: Esri.</p>
        </div>
      </div>
    </footer>
  );
}
