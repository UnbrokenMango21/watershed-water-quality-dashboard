import Link from "next/link";
import { DashboardLink } from "@/components/site/DashboardLink";
import { Photo } from "@/components/site/Photo";
import { SitePage } from "@/components/site/SitePage";

export default function NotFound() {
  return (
    <SitePage overlayHeader>
      <section className="ww-hero ww-hero-short" aria-labelledby="not-found-title">
        <Photo id="winter-meander" sizes="100vw" priority className="ww-hero-photo" decorative />
        <div className="ww-hero-shade" aria-hidden="true" />
        <div className="ww-wrap ww-hero-copy">
          <p className="ww-hero-kicker">Page not found</p>
          <h1 id="not-found-title">This stream doesn’t go anywhere.</h1>
          <p className="ww-hero-lead">The link may be out of date. Try the dashboard or start from the home page.</p>
          <div className="ww-actions">
            <DashboardLink className="ww-button ww-button-large ww-button-light">Explore the Dashboard</DashboardLink>
            <Link href="/" className="ww-button ww-button-large ww-button-ghost">Home</Link>
          </div>
        </div>
      </section>
    </SitePage>
  );
}
