import Link from "next/link";
import { getImageProps } from "next/image";
import { DashboardLink } from "@/components/site/DashboardLink";
import { FieldGallery } from "@/components/site/FieldGallery";
import { FieldStory } from "@/components/site/FieldStory";
import { Photo } from "@/components/site/Photo";
import { PublicRecordLine } from "@/components/site/PublicRecordLine";
import { SitePage } from "@/components/site/SitePage";

function DashboardPicture() {
  const alt = "The public dashboard: a terrain map of Pennsylvania with streams and watershed outlines, a site list, and a note that no readings are published yet.";
  const { props: { srcSet: wide } } = getImageProps({ alt, src: "/media/dashboard-today.webp", width: 2400, height: 1500, sizes: "(min-width: 1296px) 1200px, calc(100vw - 40px)" });
  const { props: { srcSet: narrow, ...rest } } = getImageProps({ alt, src: "/media/dashboard-today-phone.webp", width: 780, height: 1240, sizes: "calc(100vw - 40px)" });
  return (
    <picture>
      <source media="(min-width: 761px)" srcSet={wide} sizes="(min-width: 1296px) 1200px, calc(100vw - 40px)" width={2400} height={1500} />
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- art-directed next/image props, alt included */}
      <img {...rest} srcSet={narrow} loading="lazy" />
    </picture>
  );
}

export default function HomePage() {
  return (
    <SitePage overlayHeader>
      <section className="ww-hero" aria-labelledby="hero-title">
        <Photo id="sampling-upstream" sizes="100vw" priority className="ww-hero-photo" />
        <div className="ww-hero-shade" aria-hidden="true" />
        <div className="ww-wrap ww-hero-copy">
          <p className="ww-hero-kicker">Water quality in Central Pennsylvania</p>
          <h1 id="hero-title">Stream readings, reviewed before they reach the map.</h1>
          <p className="ww-hero-lead">
            Field teams record water quality at monitoring sites with a phone app. Every submission is checked,
            then a person approves it or sends it back. Only approved records are published.
          </p>
          <div className="ww-actions">
            <DashboardLink className="ww-button ww-button-large ww-button-light">Explore the dashboard</DashboardLink>
            <Link href="/get-the-app" className="ww-button ww-button-large ww-button-ghost">Get the app</Link>
          </div>
        </div>
        <p className="ww-hero-credit">Collecting a water sample in late winter.</p>
      </section>

      <section className="ww-wrap ww-intro" aria-labelledby="intro-title">
        <h2 id="intro-title" className="ww-statement">
          A reading is only useful if people can trust where it came from. Watershed Watch keeps the full history of every
          sample, from the stream bank to the public map.
        </h2>
      </section>

      <section className="ww-wrap ww-section" aria-labelledby="story-title">
        <header className="ww-section-head">
          <h2 id="story-title">From the stream to the map</h2>
          <p className="ww-section-lead">Every reading passes four steps before anyone outside the project can see it.</p>
        </header>
        <FieldStory />
        <p className="ww-section-foot"><Link href="/how-it-works" className="ww-text-link">See each step in detail</Link></p>
      </section>

      <section className="ww-feature" aria-labelledby="feature-title">
        <Photo id="wading-measurement" sizes="100vw" className="ww-feature-photo" />
        <div className="ww-feature-shade" aria-hidden="true" />
        <div className="ww-wrap ww-feature-copy">
          <h2 id="feature-title">Measured by people who stand in the water.</h2>
          <p>Readings come from field visits, not automated sensors. Each one records the method, the instrument and what the stream looked like that day.</p>
        </div>
      </section>

      <section className="ww-wrap ww-section ww-product" aria-labelledby="product-title">
        <header className="ww-section-head ww-section-head-split">
          <div>
            <h2 id="product-title">The public dashboard</h2>
            <p className="ww-section-lead">Find monitoring sites on a map of Pennsylvania’s streams and watersheds, follow a site’s approved readings over time and download them as a spreadsheet.</p>
          </div>
          <DashboardLink className="ww-button ww-button-large">Explore the dashboard</DashboardLink>
        </header>
        <DashboardLink className="ww-product-shot" aria-label="Open the public dashboard">
          <DashboardPicture />
        </DashboardLink>
        <PublicRecordLine />
      </section>

      <section className="ww-band" aria-labelledby="gallery-title">
        <div className="ww-wrap">
          <header className="ww-section-head">
            <h2 id="gallery-title">In the field</h2>
            <p className="ww-section-lead">Photographs from the research program’s sampling visits and the streams around them.</p>
          </header>
          <FieldGallery />
        </div>
      </section>

      <section className="ww-wrap ww-section ww-cta" aria-labelledby="cta-title">
        <div className="ww-cta-copy">
          <h2 id="cta-title">For the field team</h2>
          <p className="ww-section-lead">Collectors use the Watershed Watch app on iPhone. It is in testing with the field team and available by invitation. An Android version is in development.</p>
          <div className="ww-actions">
            <Link href="/get-the-app" className="ww-button ww-button-large">Get the app</Link>
            <Link href="/about" className="ww-text-link">About the project</Link>
          </div>
        </div>
        <Photo id="meter-case" sizes="(min-width: 960px) 44vw, 100vw" className="ww-cta-photo" />
      </section>
    </SitePage>
  );
}
