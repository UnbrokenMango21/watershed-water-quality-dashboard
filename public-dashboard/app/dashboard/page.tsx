import { DashboardShell } from "@/components/DashboardShell";

export const metadata = {
  title: "Water Quality Dashboard",
  description: "Explore monitoring sites and approved water quality readings for Central Pennsylvania streams.",
  alternates: { canonical: "/dashboard" },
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
