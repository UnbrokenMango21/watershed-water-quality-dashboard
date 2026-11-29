import type { Metadata } from "next";
import Link from "next/link";
import { DashboardLink } from "@/components/site/DashboardLink";
import { Photo } from "@/components/site/Photo";
import { SitePage } from "@/components/site/SitePage";
import { labLinks } from "@/lib/site/research";

export const metadata: Metadata = {
  title: "About",
  description: "What Watershed Watch is, who it is for, where its map data comes from and who built it.",
};

export default function AboutPage() {
  return (
    <SitePage>
      <header className="ww-wrap ww-page-head">
        <h1>About Watershed Watch</h1>
        <p className="ww-lead">Watershed Watch records stream water quality observations in Central Pennsylvania and shares the reviewed results with the public. It supports field monitoring in Penn State’s <Link href="/research">watershed research</Link>.</p>
      </header>

      <div className="ww-wrap">
        <figure className="ww-photo ww-photo-wide">
          <Photo id="riparian-buffer" sizes="(min-width: 1296px) 1200px, calc(100vw - 40px)" priority className="ww-about-photo" />
          <figcaption>A wooded buffer along a stream in early spring.</figcaption>
        </figure>
      </div>

      <div className="ww-wrap ww-prose-grid">
        <section aria-labelledby="who">
          <h2 id="who">Who It’s For</h2>
          <p>Field collectors use the phone app, and reviewers use a private review console. Everyone else can use the public dashboard: residents, students, teachers and researchers who want to see what has been measured, where and when.</p>
        </section>

        <section aria-labelledby="not">
          <h2 id="not">What It Is Not</h2>
          <p>It isn’t a real-time sensor network or an alert service. Readings are samples taken by people and published after review, so there is always a delay between a sample and its publication. For official water quality assessments, see the EPA’s <a href="https://mywaterway.epa.gov/">How’s My Waterway</a>.</p>
        </section>

        <section aria-labelledby="map-data">
          <h2 id="map-data">Where the Map Comes From</h2>
          <p>Watershed boundaries come from the <a href="https://www.usgs.gov/national-hydrography/watershed-boundary-dataset">USGS Watershed Boundary Dataset</a>, shown through Esri’s Living Atlas. Terrain, streams and place names are Esri basemaps. These layers are reference geography, not project measurements.</p>
        </section>

        <section aria-labelledby="status">
          <h2 id="status">Where Things Stand</h2>
          <p>The field app is in testing with the research team on iPhone and Android, and the review console and dashboard are running. No readings have been published yet; the first will appear once real, non-test samples are approved.</p>
          <p><DashboardLink className="ww-text-link">See the dashboard today</DashboardLink></p>
        </section>

        <section aria-labelledby="credits">
          <h2 id="credits">Acknowledgments</h2>
          <p>Watershed Watch was designed and built by Parth Chougule, an undergraduate researcher in the <a href={labLinks.lab}>Water Quality Management Lab</a> at Penn State, with guidance from <a href={labLinks.pi}>Dr. Femeena Pandara Valappil</a>. Field photographs come from the lab’s field work.</p>
          <p>This is a project site, not the official website of Penn State or the lab.</p>
        </section>
      </div>
    </SitePage>
  );
}
