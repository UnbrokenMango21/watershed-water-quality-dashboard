"use client";

import { useMemo, useState, type ReactNode } from "react";
import type { DashboardObservationRecord, DashboardSite } from "@/lib/data/DashboardDataSource";
import { countWith, formatRange, formatValue, pairedPoints, sampleWord, siteMedians, summarize } from "./chart-data";
import { dischargeComparisonOptions, dischargeOption, dissolvedOxygenOption, siteComparisonOptions, temperatureOption, type ChartOption } from "./chart-options";
import { ChartStepper, ChartTable } from "./ChartControls";
import { ScatterChart } from "./ScatterChart";
import { SiteBarChart } from "./SiteBarChart";
import { CalciteIcon, formatDateTime } from "./dashboard-utils";

export type NetworkChartsStatus = "loading" | "error" | "empty" | "ready";

const lower = (option: ChartOption) => option.name;

/** Network-wide charts from approved, published observations at every public site. */
export function NetworkCharts({ status, records, sites, onRetry }: {
  status: NetworkChartsStatus;
  records: DashboardObservationRecord[];
  sites: DashboardSite[];
  onRetry: () => void;
}) {
  const siteName = useMemo(() => {
    const names = new Map(sites.map((site) => [site.id, site.name]));
    return (siteId: string) => names.get(siteId) ?? "Unknown site";
  }, [sites]);

  return (
    <section className="network-charts" aria-labelledby="network-charts-heading">
      <div className="network-charts-heading">
        <div>
          <span className="eyebrow">All monitoring sites</span>
          <h2 id="network-charts-heading">Network Charts</h2>
        </div>
        <p>Charts use approved, published observations only. Nothing is estimated or filled in.</p>
      </div>

      {status === "loading" ? (
        <div className="chart-context-empty network-charts-state" role="status">Loading approved observations…</div>
      ) : status === "error" ? (
        <div className="chart-context-empty network-charts-state" role="alert">
          <strong>Charts could not be loaded</strong>
          <span>Approved observations could not be loaded. Nothing partial is shown.</span>
          <button type="button" onClick={onRetry}>Try again</button>
        </div>
      ) : status === "empty" || records.length === 0 ? (
        <NetworkChartsEmpty />
      ) : (
        <div className="network-chart-grid">
          <SiteComparisonCard records={records} sites={sites} />
          <DischargeCard records={records} siteName={siteName} />
          <TemperatureOxygenCard records={records} siteName={siteName} />
        </div>
      )}
    </section>
  );
}

function NetworkChartsEmpty() {
  return (
    <div className="network-charts-empty" role="status">
      <div className="chart-grid" aria-hidden="true" />
      <div className="network-charts-empty-copy">
        <CalciteIcon icon="graph-bar" />
        <strong>No published readings to chart yet</strong>
        <span>These charts fill in after a reviewer approves the first authorized samples and they are published. Test submissions are never published.</span>
        <ul>
          <li><strong>Site comparison.</strong> Median value at each site for one parameter at a time.</li>
          <li><strong>Discharge and water chemistry.</strong> Each sample&apos;s discharge against nitrate, phosphate, chloride, sulfate, conductivity or dissolved solids.</li>
          <li><strong>Temperature and dissolved oxygen.</strong> Each sample&apos;s water temperature against its dissolved oxygen.</li>
        </ul>
        <span className="network-charts-empty-note">Sediment is not part of the published data yet, so it will show as not collected until it is added.</span>
      </div>
    </div>
  );
}

function ChartCard({ id, title, eyebrow, controls, summary, children, table }: {
  id: string;
  title: string;
  eyebrow: string;
  controls?: ReactNode;
  summary: string;
  children: ReactNode;
  table?: ReactNode;
}) {
  return (
    <article className="network-chart-card" aria-labelledby={`${id}-title`}>
      <header className="network-chart-card-header">
        <span className="eyebrow">{eyebrow}</span>
        <h3 id={`${id}-title`}>{title}</h3>
      </header>
      {controls}
      <p className="network-chart-summary" aria-live="polite">{summary}</p>
      <div className="network-chart-body">{children}</div>
      {table}
    </article>
  );
}

function ChartNotice({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="chart-empty" role="status">
      <div className="chart-grid" aria-hidden="true" />
      <div className="chart-empty-copy"><strong>{title}</strong><span>{detail}</span></div>
    </div>
  );
}

const notCollected = (option: ChartOption) => ({
  title: "Not collected in published data yet",
  detail: `${option.label} is not part of the public data schema, so there is nothing to chart.`,
});

function SiteComparisonCard({ records, sites }: { records: DashboardObservationRecord[]; sites: DashboardSite[] }) {
  const [option, setOption] = useState(siteComparisonOptions[0]);
  const rows = useMemo(() => (option.parameter ? siteMedians(records, sites, option.parameter) : []), [option, records, sites]);
  const total = rows.reduce((sum, row) => sum + row.summary.count, 0);
  const summary = !option.parameter ? `${option.label} is not collected in published data yet.`
    : rows.length === 0 ? `No published ${lower(option)} measurements yet.`
    : `Median ${lower(option)} at ${rows.length} ${rows.length === 1 ? "site" : "sites"}, from ${sampleWord(total)}. Highest median ${formatValue(rows[0].summary.median, option.decimals, option.unit)} at ${rows[0].site.name}${rows.length > 1 ? `; lowest ${formatValue(rows.at(-1)!.summary.median, option.decimals, option.unit)} at ${rows.at(-1)!.site.name}` : ""}.`;
  const notice = !option.parameter ? notCollected(option) : { title: `No published ${lower(option)} measurements yet`, detail: "Choose another parameter with the arrows." };

  return (
    <ChartCard id="site-comparison" eyebrow="Site comparison" title={`Median ${lower(option)} by site`} summary={summary}
      controls={<ChartStepper options={siteComparisonOptions} current={option} labelFor={(item) => item.label} onChange={setOption} />}
      table={<ChartTable caption={`Median ${lower(option)} by site`} headers={["Site", "Median", "Range", "Samples"]}
        rows={rows.map(({ site, summary: s }) => [site.name, formatValue(s.median, option.decimals, option.unit), formatRange(s, option.decimals, option.unit), s.count])} />}>
      {rows.length ? <SiteBarChart rows={rows} option={option} /> : <ChartNotice {...notice} />}
    </ChartCard>
  );
}

function DischargeCard({ records, siteName }: { records: DashboardObservationRecord[]; siteName: (siteId: string) => string }) {
  const [option, setOption] = useState(dischargeComparisonOptions[0]);
  const points = useMemo(() => (option.parameter ? pairedPoints(records, "discharge", option.parameter) : []), [option, records]);
  const dischargeCount = countWith(records, "discharge");
  const x = summarize(points.map((point) => point.x)), y = summarize(points.map((point) => point.y));
  const notice = !option.parameter ? notCollected(option)
    : dischargeCount === 0 ? { title: "No published discharge measurements yet", detail: "This chart fills in when samples with a measured discharge are published." }
    : { title: `No sample has both discharge and ${lower(option)} yet`, detail: "Only measurements from the same sample are paired." };
  const summary = !option.parameter ? `${option.label} is not collected in published data yet.`
    : !x || !y ? `${notice.title}.`
    : `${sampleWord(points.length)} with both discharge and ${lower(option)}. Discharge ranges ${formatRange(x, dischargeOption.decimals, dischargeOption.unit)}; ${lower(option)} ranges ${formatRange(y, option.decimals, option.unit)}.`;

  return (
    <ChartCard id="discharge-comparison" eyebrow="Discharge and water chemistry" title={`Discharge (Q) and ${lower(option)}`} summary={summary}
      controls={<ChartStepper options={dischargeComparisonOptions} current={option} labelFor={(item) => item.label} onChange={setOption} />}
      table={option.parameter ? <ChartTable caption={`Discharge and ${lower(option)} by sample`} headers={["Site", "Collected", `Discharge (${dischargeOption.unit})`, `${option.label}${option.unit && option.unit !== "pH" ? ` (${option.unit})` : ""}`]}
        rows={points.map((point) => [siteName(point.siteId), formatDateTime(point.observedAt), point.x.toFixed(dischargeOption.decimals), point.y.toFixed(option.decimals)])} /> : null}>
      {points.length && option.parameter ? <ScatterChart points={points} x={dischargeOption} y={option} siteName={siteName} summary={summary} /> : <ChartNotice {...notice} />}
    </ChartCard>
  );
}

function TemperatureOxygenCard({ records, siteName }: { records: DashboardObservationRecord[]; siteName: (siteId: string) => string }) {
  const points = useMemo(() => pairedPoints(records, "waterTemperature", "dissolvedOxygen"), [records]);
  const x = summarize(points.map((point) => point.x)), y = summarize(points.map((point) => point.y));
  const summary = !x || !y ? "No sample has both water temperature and dissolved oxygen yet."
    : `${sampleWord(points.length)} with both water temperature and dissolved oxygen. Temperature ranges ${formatRange(x, temperatureOption.decimals, temperatureOption.unit)}; dissolved oxygen ranges ${formatRange(y, dissolvedOxygenOption.decimals, dissolvedOxygenOption.unit)}.`;

  return (
    <ChartCard id="temperature-oxygen" eyebrow="Temperature and oxygen" title="Water temperature and dissolved oxygen" summary={summary}
      table={<ChartTable caption="Water temperature and dissolved oxygen by sample" headers={["Site", "Collected", `Water temperature (${temperatureOption.unit})`, `Dissolved oxygen (${dissolvedOxygenOption.unit})`]}
        rows={points.map((point) => [siteName(point.siteId), formatDateTime(point.observedAt), point.x.toFixed(temperatureOption.decimals), point.y.toFixed(dissolvedOxygenOption.decimals)])} />}>
      {points.length ? <ScatterChart points={points} x={temperatureOption} y={dissolvedOxygenOption} siteName={siteName} summary={summary} />
        : <ChartNotice title="No sample has both measurements yet" detail="Only measurements from the same sample are paired." />}
    </ChartCard>
  );
}
