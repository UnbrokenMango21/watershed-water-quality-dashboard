import Link from "next/link";
import { getImageProps } from "next/image";
import { DashboardLink } from "@/components/site/DashboardLink";
import { Photo } from "@/components/site/Photo";
import { PublicRecordLine } from "@/components/site/PublicRecordLine";
import { SitePage } from "@/components/site/SitePage";
import { fieldPhotos, galleryPreview } from "@/lib/site/photos";

function DashboardPicture() {
  const alt = "The public dashboard: a terrain map of Central Pennsylvania with streams and watershed outlines beside a panel of monitoring sites.";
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
          <p className="ww-hero-kicker">Water Quality in Central Pennsylvania</p>
          <h1 id="hero-title">Understanding Our Waterways</h1>
          <p className="ww-hero-lead">
            Explore stream water quality in Central Pennsylvania through field observations collected for watershed research at Penn State.
          </p>
          <div className="ww-actions">
            <DashboardLink className="ww-button ww-button-large ww-button-light">Explore the Dashboard</DashboardLink>
            <Link href="/research" className="ww-button ww-button-large ww-button-ghost">About the Research</Link>
          </div>
        </div>
        <p className="ww-hero-credit">Collecting a water sample in late winter.</p>
      </section>

      <section className="ww-wrap ww-section ww-product" aria-labelledby="product-title">
        <header className="ww-section-head ww-section-head-split">
          <div>
            <h2 id="product-title">The Water Quality Dashboard</h2>
            <p className="ww-section-lead">Find monitoring sites on a map of the region’s streams and watersheds, follow a site’s reviewed readings over time and download them for your own analysis.</p>
          </div>
          <DashboardLink className="ww-button ww-button-large">Open the Dashboard</DashboardLink>
        </header>
        <DashboardLink className="ww-product-shot" aria-label="Open the water quality dashboard">
          <DashboardPicture />
        </DashboardLink>
        <PublicRecordLine />
      </section>

      <section className="ww-feature" aria-labelledby="why-title">
        <Photo id="streambank-stabilization" sizes="100vw" className="ww-feature-photo" />
        <div className="ww-feature-shade" aria-hidden="true" />
        <div className="ww-wrap ww-feature-copy">
          <h2 id="why-title">Why Stream Health Matters</h2>
          <p>
            A stream carries what happens on the land around it. Farm fields, roads and towns all shape the nutrients and sediment that reach the water.
            Field measurements help researchers understand those connections and judge whether conservation practices, such as streambank
            stabilization and buffer plantings, are working.
          </p>
          <p><Link href="/research" className="ww-text-link ww-text-link-light">Read about the research</Link></p>
        </div>
      </section>

      <section className="ww-wrap ww-section" aria-labelledby="gallery-title">
        <header className="ww-section-head ww-section-head-split">
          <div>
            <h2 id="gallery-title">In the Field</h2>
            <p className="ww-section-lead">Sampling visits and the streams around them.</p>
          </div>
          <Link href="/gallery" className="ww-button ww-button-large">View the Gallery</Link>
        </header>
        <ul className="ww-strip" role="list">
          {galleryPreview.map((id) => (
            <li key={id}>
              <Link href={`/gallery#${id}`} className="ww-strip-link" aria-label={`Open in the gallery: ${fieldPhotos[id].caption}`}>
                <Photo id={id} sizes="(min-width: 960px) 25vw, 50vw" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="ww-wrap ww-section ww-cta" aria-labelledby="cta-title">
        <div className="ww-cta-copy">
          <h2 id="cta-title">For the Field Team</h2>
          <p className="ww-section-lead">Collectors record site visits with the Watershed Watch app on iPhone and Android. It is in testing with the research team and available by invitation.</p>
          <div className="ww-actions">
            <Link href="/get-the-app" className="ww-button ww-button-large">Get the App</Link>
            <Link href="/how-it-works" className="ww-text-link">How It Works</Link>
          </div>
        </div>
        <Photo id="meter-case" sizes="(min-width: 960px) 44vw, 100vw" className="ww-cta-photo" />
      </section>
    </SitePage>
  );
}
