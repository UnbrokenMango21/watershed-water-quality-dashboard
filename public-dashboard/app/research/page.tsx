import type { Metadata } from "next";
import Link from "next/link";
import { DashboardLink } from "@/components/site/DashboardLink";
import { Photo } from "@/components/site/Photo";
import { SitePage } from "@/components/site/SitePage";
import { labLinks, labProjects, publications, themes } from "@/lib/site/research";

export const metadata: Metadata = {
  title: "Research",
  description: "The watershed and stream water quality research at Penn State that Watershed Watch supports.",
  alternates: { canonical: "/research" },
};

export default function ResearchPage() {
  return (
    <SitePage>
      <header className="ww-wrap ww-page-head">
        <p className="ww-kicker">Research</p>
        <h1>Watershed Research at Penn State</h1>
        <p className="ww-lead">
          Watershed Watch supports field monitoring in the{" "}
          <a href={labLinks.lab}>Water Quality Management (WaQuM) Lab</a>, a research and Extension group in Penn State’s Department of
          Agricultural and Biological Engineering led by{" "}
          <a href={labLinks.pi}>Dr. Femeena Pandara Valappil</a>.
        </p>
      </header>

      <div className="ww-wrap">
        <figure className="ww-photo ww-photo-wide">
          <Photo id="wading-measurement" sizes="(min-width: 1296px) 1200px, calc(100vw - 40px)" priority className="ww-about-photo" />
          <figcaption>Measuring across a stream with a tape and a wading rod.</figcaption>
        </figure>
      </div>

      <section className="ww-wrap ww-section" aria-labelledby="themes-title">
        <header className="ww-section-head">
          <h2 id="themes-title">What the Lab Studies</h2>
          <p className="ww-section-lead">The lab works where water science, sustainability and community engagement meet.</p>
        </header>
        <ul className="ww-themes" role="list">
          {themes.map((theme) => (
            <li key={theme.title}>
              <h3>{theme.title}</h3>
              <p>{theme.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="ww-band" aria-labelledby="fits-title">
        <div className="ww-wrap ww-split ww-split-flush">
          <div>
            <h2 id="fits-title">Where Watershed Watch Fits</h2>
            <p>Stream monitoring depends on careful records. Watershed Watch was developed in the lab to collect field observations on a phone, have a person review each one, and share the approved results on a public dashboard.</p>
            <p>It is one tool within the lab’s work. The projects and publications below belong to the lab and its collaborators.</p>
            <p className="ww-actions">
              <DashboardLink className="ww-button">Explore the Dashboard</DashboardLink>
              <Link href="/how-it-works" className="ww-text-link">How It Works</Link>
            </p>
          </div>
          <Photo id="rinse-and-sample" sizes="(min-width: 960px) 44vw, 100vw" className="ww-split-photo" />
        </div>
      </section>

      <section className="ww-wrap ww-section" aria-labelledby="projects-title">
        <header className="ww-section-head">
          <h2 id="projects-title">Current Lab Projects</h2>
          <p className="ww-section-lead">A selection from the lab’s project list. <a href={labLinks.projects}>See all research projects</a>.</p>
        </header>
        <ul className="ww-list ww-list-roomy">
          {labProjects.map((project) => <li key={project}>{project}</li>)}
        </ul>
      </section>

      <section className="ww-wrap ww-section" aria-labelledby="pubs-title">
        <header className="ww-section-head">
          <h2 id="pubs-title">Selected Publications</h2>
          <p className="ww-section-lead">Stream and watershed work from the lab’s publication list. <a href={labLinks.publications}>See the full list</a>.</p>
        </header>
        <ol className="ww-pubs">
          {publications.map((pub) => (
            <li key={pub.doi}>
              <p className="ww-pub-title"><a href={`https://doi.org/${pub.doi}`}>{pub.title}</a></p>
              <p className="ww-pub-meta">{pub.authors} ({pub.year}). <cite>{pub.venue}</cite>.</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="ww-wrap ww-closing" aria-labelledby="more-title">
        <h2 id="more-title">Learn More</h2>
        <ul className="ww-link-list">
          <li><a href={labLinks.lab}>WaQuM Lab website</a></li>
          <li><a href={labLinks.team}>Meet the Research Team</a></li>
          <li><a href={labLinks.pure}>Dr. Pandara Valappil’s research profile</a></li>
          <li><a href={labLinks.extension}>Penn State Extension: Water Quality and Management</a></li>
        </ul>
        <p className="ww-fine">Lab information is summarized from the WaQuM Lab’s public website. For the lab’s official news and team, visit its site.</p>
      </section>
    </SitePage>
  );
}
