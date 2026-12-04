import { DashboardShell } from "@/components/DashboardShell";

export const metadata = {
  title: "Water Quality Dashboard",
  description: "Explore monitoring sites and approved water quality readings for Central Pennsylvania streams.",
  alternates: { canonical: "/dashboard" },
  openGraph: {
    type: "website",
    siteName: "Watershed Watch",
    locale: "en_US",
    images: [{ url: "/og/dashboard.jpg", width: 1200, height: 630, alt: "The Watershed Watch dashboard with approved readings at Sampling Site 1" }],
  },
  twitter: { card: "summary_large_image", images: ["/og/dashboard.jpg"] },
};

/** The dashboard is its own full-screen page: no site navigation, every pixel for the data. */
export default function DashboardPage() {
  return (
    <div className="ww-site ww-app-frame ww-app-standalone">
      <a className="ww-skip" href="#main">Skip to dashboard</a>
      <DashboardShell />
    </div>
  );
}
