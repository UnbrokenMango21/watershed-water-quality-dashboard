import type { Metadata } from "next";
import { GalleryGrid } from "@/components/site/GalleryGrid";
import { SitePage } from "@/components/site/SitePage";

export const metadata: Metadata = {
  title: "Gallery",
  description: "Photographs from stream sampling visits and conservation sites in Central Pennsylvania.",
  alternates: { canonical: "/gallery" },
};

export default function GalleryPage() {
  return (
    <SitePage>
      <header className="ww-wrap ww-page-head">
        <h1>In the Field</h1>
        <p className="ww-lead">Sampling visits, the streams we measure and the conservation work around them. Select a photograph to see it larger.</p>
      </header>
      <section className="ww-wrap ww-gallery-page" aria-label="Field photographs">
        <GalleryGrid />
        <p className="ww-gallery-note">Photographs from the research group’s field work. Locations are described in general terms only.</p>
      </section>
    </SitePage>
  );
}
