"use client";

import type { DashboardObservationSeriesPoint, DashboardParameter, DashboardSite } from "@/lib/data/DashboardDataSource";
import { CalciteIcon, parameterDefinitions, ranges, type RangeName } from "./dashboard-utils";
import { TrendChart } from "./TrendChart";

export function ChartPanel({ site, sourceConnected, recordsLoading, activeParameter, activeRange, points, onParameter, onRange, onExport, loading, error, onRetry }: {
  recordsLoading: boolean;
  site: DashboardSite | null;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  sourceConnected: boolean;
  activeParameter: DashboardParameter;
  activeRange: RangeName;
  points: DashboardObservationSeriesPoint[];
  onParameter: (parameter: DashboardParameter) => void;
  onRange: (range: RangeName) => void;
  onExport: () => void;
}) {
  const definition = parameterDefinitions.find((parameter) => parameter.key === activeParameter)!;

  if (!site) {
    return (
      <section className="trend-panel trend-panel-context-empty" aria-labelledby="trend-heading">
        <div className="trend-toolbar compact-context-toolbar">
          <div className="trend-title-block">
            <span className="eyebrow">Readings over time</span>
            <div className="trend-title-line"><h2 id="trend-heading">Time series</h2></div>
          </div>
        </div>
        <div className="chart-context-empty" role="status">
          <CalciteIcon icon={sourceConnected || recordsLoading ? "cursor-click" : "offline"} label="Time-series state" />
          <strong>{recordsLoading ? "Checking for approved records…" : sourceConnected ? "Select a monitoring site" : "Records unavailable"}</strong>
          <span>{recordsLoading ? "Readings over time appear when you select a site." : sourceConnected ? "Choose a site from the list or the map." : "Approved records couldn't be loaded. Nothing partial is shown."}</span>
        </div>
      </section>
    );
  }

  return (
    <section className="trend-panel" aria-labelledby="trend-heading">
      <div className="trend-toolbar">
        <div className="trend-title-block">
          <span className="eyebrow">Readings over time</span>
          <div className="trend-title-line"><h2 id="trend-heading">{definition.label}</h2><span className="trend-site-name">{site.name}</span></div>
        </div>
        <div className="chart-actions">
          <div className="range-controls" aria-label="Time range">
            {ranges.map((range) => (
              <button key={range} type="button" className={range === activeRange ? "range-button active" : "range-button"} aria-pressed={range === activeRange} onClick={() => onRange(range)}>{range}</button>
            ))}
          </div>
          {!loading && !error && points.length > 0 && <button type="button" className="export-button" onClick={onExport} data-tooltip="Download these readings"><CalciteIcon icon="download" label="Export CSV" /><span>CSV</span></button>}
        </div>
      </div>

      <label className="parameter-select-wrap">
        <span>Parameter</span>
        <select aria-label="Water quality parameter" value={activeParameter} onChange={(event) => onParameter(event.target.value as DashboardParameter)}>
          {parameterDefinitions.map((parameter) => <option key={parameter.key} value={parameter.key}>{parameter.label}</option>)}
        </select>
      </label>

      <div className="parameter-tabs" role="group" aria-label="Water quality parameter">
        {parameterDefinitions.slice(0, 5).map((parameter) => (
          <button key={parameter.key} aria-pressed={parameter.key === activeParameter} type="button" className={parameter.key === activeParameter ? "parameter-tab active" : "parameter-tab"} onClick={() => onParameter(parameter.key)}>
            <span className="parameter-tab-glyph" aria-hidden="true">{parameter.glyph}</span><span>{parameter.shortLabel}</span>
          </button>
        ))}
      </div>

      {loading ? <div className="chart-context-empty" role="status">Loading approved observations…</div> : error ? <div className="chart-context-empty" role="alert"><span>Readings over time could not be loaded.</span><button type="button" onClick={onRetry}>Try again</button></div> : <TrendChart points={points} label={definition.label} decimals={definition.decimals} />}
    </section>
  );
}
