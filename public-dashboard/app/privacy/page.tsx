import type { Metadata } from "next";
import Link from "next/link";
import { SitePage } from "@/components/site/SitePage";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What the Watershed Watch website, dashboard and field app collect, and what is published.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <SitePage>
      <header className="ww-wrap ww-page-head">
        <h1>Privacy</h1>
        <p className="ww-lead">The website and dashboard need no account. The field app keeps its records private until a reviewer approves them, and even then only public fields are published.</p>
      </header>

      <div className="ww-wrap ww-prose">
        <section aria-labelledby="site">
          <h2 id="site">This Website and the Dashboard</h2>
          <p>You can use every page without signing in. The site sets no advertising or tracking cookies and runs no analytics. Its fonts and photographs are served from this site.</p>
          <p>The dashboard map loads basemaps and published records from Esri’s ArcGIS services and watershed boundaries from the US Geological Survey. Like any web request, those services receive your IP address and browser details. Their own privacy policies apply.</p>
          <p>The hosting provider keeps standard request logs to run and protect the site.</p>
        </section>

        <section aria-labelledby="app">
          <h2 id="app">The Field App</h2>
          <p>Field team members sign in with an account the project manages. A submission holds the site, the time, the phone’s GPS position and its accuracy, the method and instrument, conditions, measurements and any notes.</p>
          <p>Submissions are stored in a private database on Google Firebase. Only signed-in team members with the right role can read them: collectors see their own submissions, and reviewers and administrators see submissions for review.</p>
        </section>

        <section aria-labelledby="delete">
          <h2 id="delete">Deleting Your Account</h2>
          <p>Field team members can delete their account at any time in the app, under Account, then Delete Account. Deletion removes the sign-in account, the profile and any drafts that were never submitted.</p>
          <p>Submitted observations are part of the scientific record, so their measurements, times, locations and review results are kept. Your name and organization are removed from them and replaced with “Former volunteer”.</p>
          <p>If you can’t open the app, ask the project team to delete your account for you.</p>
        </section>

        <section aria-labelledby="published">
          <h2 id="published">What Gets Published</h2>
          <p>After a reviewer approves a sample, a server process copies its public fields to the public map service: the published site and its location, when the sample was collected and approved, and the approved measurements with their units.</p>
          <p>Names, email addresses, account details, notes, review comments, drafts, rejected and test submissions are never published. <Link href="/how-it-works" className="ww-text-link">How It Works</Link> describes each step.</p>
        </section>
      </div>
    </SitePage>
  );
}
