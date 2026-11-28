import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

export function SitePage({ children, overlayHeader = false }: { children: React.ReactNode; overlayHeader?: boolean }) {
  return (
    <div className="ww-site" data-overlay-header={overlayHeader ? "true" : undefined}>
      <a className="ww-skip" href="#main">Skip to content</a>
      <SiteHeader overlay={overlayHeader} />
      <main id="main" tabIndex={-1}>{children}</main>
      <SiteFooter />
    </div>
  );
}
