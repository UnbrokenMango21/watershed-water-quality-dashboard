import type { Metadata } from "next";
import { DashboardLink } from "@/components/site/DashboardLink";
import { Photo } from "@/components/site/Photo";
import { SitePage } from "@/components/site/SitePage";
import { channels } from "@/lib/site/distribution";

export const metadata: Metadata = {
  title: "Get the App",
  description: "Where the Watershed Watch field app stands on iPhone and Android.",
  alternates: { canonical: "/get-the-app" },
};

export default function GetTheAppPage() {
  return (
    <SitePage>
      <header className="ww-wrap ww-page-head">
        <h1>The Field App</h1>
        <p className="ww-lead">Collectors record site visits with the Watershed Watch app. It is built for the project’s field team, so it isn’t open for public sign-up. You don’t need it to see published readings.</p>
      </header>

      <section className="ww-wrap ww-channels" aria-label="Availability">
        {channels.map((channel) => (
          <article key={channel.platform} className="ww-channel" data-status={channel.status}>
            <h2>{channel.platform}</h2>
            <p className="ww-channel-status">{channel.headline}</p>
            <p>{channel.detail}</p>
            {channel.status === "public" && channel.storeUrl && (
              <p><a className="ww-button" href={channel.storeUrl}>Download for {channel.platform}</a></p>
            )}
          </article>
        ))}
      </section>

      <section className="ww-wrap ww-split" aria-labelledby="what-title">
        <div>
          <h2 id="what-title">What the App Does</h2>
          <ul className="ww-list">
            <li>Picks the monitoring site and confirms your position with GPS</li>
            <li>Records the method, the instrument and the conditions at the stream</li>
            <li>Takes only the measurements you made, each with its own unit</li>
            <li>Saves on the phone first and sends when there is a connection</li>
            <li>Shows where each of your submissions stands in review</li>
          </ul>
        </div>
        <Photo id="sample-bottle" sizes="(min-width: 960px) 44vw, 100vw" className="ww-split-photo" />
      </section>

      <section className="ww-wrap ww-closing" aria-labelledby="public-title">
        <h2 id="public-title">Looking for the Readings?</h2>
        <p>Published readings are on the public dashboard. It works in any browser, with no account.</p>
        <p className="ww-closing-action"><DashboardLink className="ww-button ww-button-large">Explore the Dashboard</DashboardLink></p>
      </section>
    </SitePage>
  );
}
