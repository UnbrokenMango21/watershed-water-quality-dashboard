"use client";

import { useEffect, useState } from "react";
import type { DashboardSite, LatestSiteCondition } from "@/lib/data/DashboardDataSource";
import { ArcgisDashboardDataSource } from "@/lib/data/ArcgisDashboardDataSource";
import { productionArcgisViews } from "@/lib/data/productionResources";
import { formatShortDate, parameterDefinitions } from "@/components/dashboard/dashboard-utils";
import { PublicRecordLine } from "./PublicRecordLine";

type State = { kind: "loading" } | { kind: "ready"; rows: Array<{ site: DashboardSite; condition: LatestSiteCondition }> } | { kind: "fallback" };
const SHOWN = ["waterTemperature", "dissolvedOxygen", "ph", "specificConductivity"] as const;

/** The latest approved reading at each public site, read live from the same views as the dashboard. */
export function LiveStreams() {
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;
    const source = new ArcgisDashboardDataSource({
      sites: productionArcgisViews.sites,
      observations: productionArcgisViews.observations,
      measurements: productionArcgisViews.measurements,
      latest: productionArcgisViews.latest,
    });
    Promise.all([source.listSites(), source.listLatestSiteConditions()])
      .then(([sites, latest]) => {
        if (cancelled) return;
        const rows = latest
          .flatMap((condition) => {
            const site = sites.find((s) => s.id === condition.siteId);
            return site ? [{ site, condition }] : [];
          })
          .sort((a, b) => a.site.name.localeCompare(b.site.name));
        setState(rows.length ? { kind: "ready", rows } : { kind: "fallback" });
      })
      .catch(() => { if (!cancelled) setState({ kind: "fallback" }); });
    return () => { cancelled = true; };
  }, []);

  if (state.kind !== "ready") return <PublicRecordLine />;

  return (
    <ul className="ww-live" role="list" aria-label="Latest approved reading at each site">
      {state.rows.map(({ site, condition }) => (
        <li key={site.id} className="ww-live-card">
          <p className="ww-live-site">{site.name}</p>
          <p className="ww-live-date">Sampled {formatShortDate(condition.observedAt)}</p>
          <dl>
            {[...SHOWN.filter((k) => condition.measurements.some((i) => i.parameter === k)),
              ...parameterDefinitions.map((d) => d.key).filter((k) => !(SHOWN as readonly string[]).includes(k) && condition.measurements.some((i) => i.parameter === k))]
              .slice(0, 4).map((key) => {
              const m = condition.measurements.find((item) => item.parameter === key);
              const def = parameterDefinitions.find((d) => d.key === key);
              if (!m || !def) return null;
              return (
                <div key={key}>
                  <dt>{def.shortLabel}{/ as [A-Z]+$/.test(m.unit) ? ` (${m.unit.replace(/^.* as /, "as ")})` : ""}</dt>
                  <dd>{m.value.toFixed(def.decimals)} <span>{m.unit.replace(/ as [A-Z]+$/, "")}</span></dd>
                </div>
              );
            })}
          </dl>
        </li>
      ))}
    </ul>
  );
}
