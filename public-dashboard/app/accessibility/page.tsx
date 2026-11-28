import type { Metadata } from "next";
import { SitePage } from "@/components/site/SitePage";

export const metadata: Metadata = {
  title: "Accessibility",
  description: "How the Watershed Watch website and dashboard are built to be accessible, and what is still being checked.",
  alternates: { canonical: "/accessibility" },
};

export default function AccessibilityPage() {
  return (
    <SitePage>
      <header className="ww-wrap ww-page-head">
        <h1>Accessibility</h1>
        <p className="ww-lead">We aim for the website and dashboard to meet WCAG 2.2 at level AA. This page says what that covers today and what is still being checked.</p>
      </header>

      <div className="ww-wrap ww-prose">
        <section aria-labelledby="built">
          <h2 id="built">How the site is built</h2>
          <ul className="ww-list">
            <li>Every page works with a keyboard, with a visible focus outline and a link to skip to the content.</li>
            <li>Text and controls use colors chosen to meet contrast requirements.</li>
            <li>Photographs and interface images have text descriptions.</li>
            <li>Motion is limited, and it stops when your device asks for reduced motion.</li>
            <li>Pages reflow on small screens and when text is enlarged.</li>
          </ul>
        </section>

        <section aria-labelledby="map">
          <h2 id="map">The map</h2>
          <p>The dashboard map is visual. Every published site also appears in the site list beside it, and a site’s readings are shown as a list and can be downloaded as a spreadsheet, so the map is never the only way to reach them.</p>
        </section>

        <section aria-labelledby="status">
          <h2 id="status">Testing so far</h2>
          <p>Pages are checked with automated accessibility tests on desktop and phone widths. A full manual review with screen readers has not been done yet, so we don’t claim full conformance.</p>
          <p>If something on the site doesn’t work for you, please tell the project team so it can be fixed.</p>
        </section>
      </div>
    </SitePage>
  );
}
