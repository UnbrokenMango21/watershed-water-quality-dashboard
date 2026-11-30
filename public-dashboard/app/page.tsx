import Link from "next/link";
import { DashboardLink } from "@/components/site/DashboardLink";
import { Photo } from "@/components/site/Photo";
import { LiveStreams } from "@/components/site/LiveStreams";
import { SitePage } from "@/components/site/SitePage";
import { fieldPhotos, galleryPreview } from "@/lib/site/photos";

export default function HomePage() {
  return (
    <SitePage>
      <section className="ww-wrap ww-intro-split" aria-labelledby="hero-title">
        <div className="ww-intro-copy">
          <p className="ww-intro-kicker">Penn State watershed research</p>
          <h1 id="hero-title">Understanding Our Waterways</h1>
          <p className="ww-intro-lead">How healthy are the streams of Central Pennsylvania? We wade in through the seasons to measure them, and share what we find.</p>
          <div className="ww-actions">
            <DashboardLink className="ww-button ww-button-large">Explore the Dashboard</DashboardLink>
            <Link href="/research" className="ww-text-link">About the research</Link>
          </div>
        </div>
        <figure className="ww-intro-photo">
          <Photo id="sampling-upstream" sizes="(min-width: 960px) 44vw, 100vw" priority />
          <figcaption>Collecting a water sample in late winter.</figcaption>
        </figure>
      </section>

      <section className="ww-wrap ww-section ww-product" aria-labelledby="product-title">
        <header className="ww-section-head ww-section-head-split">
          <div>
            <h2 id="product-title">See What We’ve Measured</h2>
            <p className="ww-section-lead">Temperature, oxygen, nutrients and flow at each site we visit, checked by a researcher before it appears.</p>
          </div>
          <DashboardLink className="ww-button ww-button-large">Open the Dashboard</DashboardLink>
        </header>
        <LiveStreams />
      </section>

      <section className="ww-feature" aria-labelledby="why-title">
        <Photo id="streambank-stabilization" sizes="100vw" className="ww-feature-photo" />
        <div className="ww-feature-shade" aria-hidden="true" />
        <div className="ww-wrap ww-feature-copy">
          <h2 id="why-title">Streams Remember the Land</h2>
          <p>Fertilizer, road salt and loose soil all find their way into the water. Measuring it season after season shows which conservation efforts are actually working.</p>
          <p><Link href="/research" className="ww-text-link ww-text-link-light">Read about the research</Link></p>
        </div>
      </section>

      <section className="ww-wrap ww-section" aria-labelledby="gallery-title">
        <header className="ww-section-head ww-section-head-split">
          <div>
            <h2 id="gallery-title">From Our Site Visits</h2>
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
          <p className="ww-section-lead">Lab members record each visit on their phone, even where there’s no signal. The app is shared with the research team by invitation.</p>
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
