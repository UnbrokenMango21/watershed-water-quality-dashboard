import { DashboardShell } from "@/components/DashboardShell";
import { SiteHeader } from "@/components/site/SiteHeader";

export const metadata = {
  title: "Water Quality Dashboard",
  description: "Explore monitoring sites and approved water quality readings for Central Pennsylvania streams.",
  alternates: { canonical: "/dashboard" },
};

export default function DashboardPage() {
  return (
    <div className="ww-site ww-app-frame">
      <a className="ww-skip" href="#main">Skip to dashboard</a>
      <SiteHeader />
      <DashboardShell embedded />
    </div>
  );
}
