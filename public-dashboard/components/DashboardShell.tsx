"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { DashboardObservationSeriesPoint, DashboardParameter, DashboardSite, LatestSiteCondition } from "@/lib/data/DashboardDataSource";
import { ArcgisDashboardDataSource } from "@/lib/data/ArcgisDashboardDataSource";
import { productionArcgisViews } from "@/lib/data/productionResources";
import { mockDashboardDataSource } from "@/lib/data/MockDashboardDataSource";
import { ChartPanel } from "./dashboard/ChartPanel";
import { exportSeriesCsv } from "./dashboard/exportCsv";
import { MapSurface } from "./dashboard/MapSurface";
import type { RecordsPhase } from "./dashboard/MapLoadVeil";
import { SiteBrowser } from "./dashboard/SiteBrowser";
import { SiteDetail } from "./dashboard/SiteDetail";
import { CalciteIcon, formatShortDate, parameterDefinitions, rangeStart, type MobileView, type RangeName } from "./dashboard/dashboard-utils";

type DataSubview = "readings" | "series";
const NO_WATERSHED = "__none__";

export function DashboardShell() {
  const [activeRange, setActiveRange] = useState<RangeName>("90D");
  const [activeParameter, setActiveParameter] = useState<DashboardParameter>("waterTemperature");
  const [sites, setSites] = useState<DashboardSite[]>([]);
  const [conditions, setConditions] = useState<Record<string, LatestSiteCondition | null>>({});
  const [selectedSiteId, setSelectedSiteId] = useState<string | null>(null);
  const [hoveredSiteId, setHoveredSiteId] = useState<string | null>(null);
  const [seriesResult, setSeriesResult] = useState<{ siteId: string; parameter: DashboardParameter; points: DashboardObservationSeriesPoint[] } | null>(null);
  const [search, setSearch] = useState("");
  // "" = every watershed; NO_WATERSHED = sites whose public record names no watershed.
  const [watershedFilter, setWatershedFilter] = useState("");
  const [loadingSites, setLoadingSites] = useState(true);
  const [mobileView, setMobileView] = useState<MobileView>("map");
  const [dataSubview, setDataSubview] = useState<DataSubview>("readings");

  const demoMode = process.env.NEXT_PUBLIC_DASHBOARD_DATA_MODE === "demo";
  const productionDataConfigured = true;
  const [dataError, setDataError] = useState<string | null>(null);
  const [seriesError, setSeriesError] = useState<string | null>(null);
  const [loadingSeries, setLoadingSeries] = useState(false);
  const [recordsRetry, setRecordsRetry] = useState(0);
  const [seriesRetry, setSeriesRetry] = useState(0);
  const source = useMemo(() => {
    if (demoMode) return mockDashboardDataSource;
    if (!productionDataConfigured) return null;
    try {
      return new ArcgisDashboardDataSource({
        sites: productionArcgisViews.sites,
        observations: productionArcgisViews.observations,
        measurements: productionArcgisViews.measurements,
        latest: productionArcgisViews.latest,
      });
    } catch { return null; }
  }, [demoMode, productionDataConfigured]);
  const sourceConnected = Boolean(source) && !dataError && !loadingSites;

  useEffect(() => {
    let cancelled = false;
    setDataError(null);
    if (!source) {
      setLoadingSites(false);
      if (productionDataConfigured) setDataError("The public source configuration is invalid.");
      return;
    }
    setLoadingSites(true);
    void Promise.all([source.listSites(), source.listLatestSiteConditions()]).then(([loadedSites, latest]) => {
      if (cancelled) return;
      if (latest.some((condition) => !loadedSites.some((site) => site.id === condition.siteId))) throw new Error("A latest observation references an unavailable public site.");
      // Keeping the same empty references avoids rebuilding the map when there is nothing to plot.
      setSites((current) => (current.length === 0 && loadedSites.length === 0 ? current : loadedSites));
      setConditions((current) => (Object.keys(current).length === 0 && latest.length === 0 ? current : Object.fromEntries(latest.map((condition) => [condition.siteId, condition]))));
    }).catch((error: unknown) => {
      if (cancelled) return;
      setSites((current) => (current.length === 0 ? current : []));
      setConditions((current) => (Object.keys(current).length === 0 ? current : {}));
      setSelectedSiteId(null);
      // Visitors see a plain message; the precise fail-closed reason stays available for support.
      console.warn("Public monitoring data failed closed:", error);
      setDataError(error instanceof Error ? error.message : "Monitoring data could not be loaded.");
    }).finally(() => { if (!cancelled) setLoadingSites(false); });
    return () => { cancelled = true; };
  }, [source, productionDataConfigured, recordsRetry]);

  const watershedOptions = useMemo(() => [...new Set(sites.map((site) => site.watershed?.trim()).filter((name): name is string => Boolean(name)))]
    .sort((a, b) => a.localeCompare(b)), [sites]);
  const hasUnassignedWatershed = useMemo(() => sites.some((site) => !site.watershed?.trim()), [sites]);
  const filteredSites = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return sites.filter((site) => {
      const watershed = site.watershed?.trim() ?? "";
      if (watershedFilter === NO_WATERSHED ? watershed !== "" : watershedFilter !== "" && watershed !== watershedFilter) return false;
      return !needle || [site.name, site.code, site.county, site.watershed, site.siteType].filter(Boolean).some((value) => String(value).toLowerCase().includes(needle));
    });
  }, [search, sites, watershedFilter]);
  const visibleSiteIds = useMemo(() => filteredSites.map(site => site.id), [filteredSites]);
  useEffect(() => {
    if (selectedSiteId && !visibleSiteIds.includes(selectedSiteId)) setSelectedSiteId(null);
    if (hoveredSiteId && !visibleSiteIds.includes(hoveredSiteId)) setHoveredSiteId(null);
  }, [visibleSiteIds, selectedSiteId, hoveredSiteId]);
  const selectedSite = useMemo(() => sites.find((site) => site.id === selectedSiteId) ?? null, [selectedSiteId, sites]);
  const hoveredSite = useMemo(() => sites.find((site) => site.id === hoveredSiteId) ?? null, [hoveredSiteId, sites]);
  const selectedCondition = selectedSiteId ? conditions[selectedSiteId] ?? null : null;

  useEffect(() => {
    setSeriesResult(null); setSeriesError(null);
    if (!source || !selectedSiteId) { setLoadingSeries(false); return; }
    let cancelled = false;
    setLoadingSeries(true);
    void source.getObservationSeries(selectedSiteId, activeParameter).then((points) => {
      if (!cancelled) setSeriesResult({ siteId: selectedSiteId, parameter: activeParameter, points });
    }).catch((error: unknown) => {
      if (!cancelled) setSeriesError(error instanceof Error ? error.message : "Historical observations could not be loaded.");
    }).finally(() => { if (!cancelled) setLoadingSeries(false); });
    return () => { cancelled = true; };
  }, [activeParameter, source, selectedSiteId, seriesRetry]);

  const visibleSeries = useMemo(() => {
    // A selection changes before its effect starts. Never pair the previous site's or parameter's
    // points with a new heading or CSV filename, even during that first render.
    if (!seriesResult || seriesResult.siteId !== selectedSiteId || seriesResult.parameter !== activeParameter) return [];
    const start = rangeStart(activeRange, seriesResult.points.map((point) => point.observedAt));
    return seriesResult.points.filter((point) => Date.parse(point.observedAt) >= start);
  }, [activeRange, seriesResult, selectedSiteId, activeParameter]);

  const selectSite = useCallback((siteId: string) => {
    setSelectedSiteId(siteId);
    document.getElementById(`site-row-${siteId}`)?.scrollIntoView({ block: "nearest" });
  }, []);

  const handleSelectFromList = useCallback((siteId: string) => {
    selectSite(siteId);
    if (window.matchMedia("(max-width: 960px)").matches) {
      setMobileView("data");
      setDataSubview("readings");
    }
  }, [selectSite]);

  const handleSelectFromMap = useCallback((siteId: string) => {
    selectSite(siteId);
  }, [selectSite]);

  const handleHover = useCallback((siteId: string | null) => setHoveredSiteId(siteId), []);
  const handleExport = useCallback(() => {
    if (!selectedSite || loadingSeries || seriesError || visibleSeries.length === 0) return;
    const definition = parameterDefinitions.find((parameter) => parameter.key === activeParameter)!;
    exportSeriesCsv(selectedSite, definition.label, `${selectedSite.code}-${activeParameter}-${activeRange.replaceAll(" ", "-").toLowerCase()}`, visibleSeries);
  }, [activeParameter, activeRange, selectedSite, visibleSeries, loadingSeries, seriesError]);

  const latestSample = Object.values(conditions).flatMap((condition) => condition ? [condition.observedAt] : []).sort().at(-1);
  const watershedCount = new Set(sites.map((site) => site.watershed).filter(Boolean)).size;
  const noPublicSites = sourceConnected && sites.length === 0;
  const recordsPhase: RecordsPhase = loadingSites ? "loading" : dataError || !source ? "error" : sites.length === 0 ? "empty" : "ready";

  return (
    <main className="dashboard-shell" data-mobile-view={mobileView} data-source-connected={sourceConnected ? "true" : "false"} data-empty={noPublicSites ? "true" : "false"}>
      <header className="app-bar">
        <div className="brand-block">
          <Link href="/" className="dashboard-brand">
            {/* eslint-disable-next-line @next/next/no-img-element -- static SVG lockup */}
            <img src="/brand/watershed-watch-horizontal.svg" alt="Watershed Watch home" width={147} height={30} />
          </Link>
          <h1 className="dashboard-title">Public dashboard</h1>
          <nav className="dashboard-nav" aria-label="Site">
            <Link href="/how-it-works">How it works</Link>
            <Link href="/about">About</Link>
          </nav>
        </div>
        {loadingSites ? (
          <span className="dashboard-availability-note" role="status">Checking for approved records…</span>
        ) : noPublicSites ? (
          <span className="dashboard-availability-note">No readings have been published yet.</span>
        ) : sourceConnected ? (
          <div className="kpi-strip" aria-label="Network summary">
            <div className="kpi"><span>Monitoring sites</span><strong>{sites.length}</strong></div>
            <div className="kpi"><span>Latest sample</span><strong>{latestSample ? formatShortDate(latestSample) : "None yet"}</strong></div>
            <div className="kpi"><span>Watersheds</span><strong>{watershedCount}</strong></div>
          </div>
        ) : (
          <span className="dashboard-availability-note">Records unavailable</span>
        )}
      </header>

      {dataError && <div className="source-error" role="alert"><span>Monitoring data could not be loaded. Nothing partial is shown.</span><button type="button" onClick={() => setRecordsRetry((value) => value + 1)}>Try again</button></div>}
      {demoMode && (
        <div className="demo-banner" role="status">
          <CalciteIcon icon="exclamation-mark-triangle" />
          <strong>Demo mode</strong>
          <span>Sample sites and readings for testing, not real observations.</span>
        </div>
      )}

      <nav className="mobile-view-tabs" aria-label="Dashboard view">
        {(["sites", "map", "data"] as MobileView[]).map((view) => (
          <button key={view} type="button" className={mobileView === view ? "mobile-view-button active" : "mobile-view-button"} aria-pressed={mobileView === view} onClick={() => setMobileView(view)}>
            {view === "sites" ? "Sites" : view === "map" ? "Map" : "Data"}
          </button>
        ))}
      </nav>

      <section className="workspace" data-mobile-view={mobileView} data-data-subview={dataSubview}>
        <nav className="data-subview-tabs" aria-label="Data view section">
          <button type="button" className={dataSubview === "readings" ? "active" : ""} aria-pressed={dataSubview === "readings"} onClick={() => setDataSubview("readings")}>Readings</button>
          <button type="button" className={dataSubview === "series" ? "active" : ""} aria-pressed={dataSubview === "series"} onClick={() => setDataSubview("series")}>Time series</button>
        </nav>

        <SiteBrowser
          sites={sites}
          filteredSites={filteredSites}
          conditions={conditions}
          selectedSiteId={selectedSiteId}
          hoveredSiteId={hoveredSiteId}
          search={search}
          watershedFilter={watershedFilter}
          watershedOptions={watershedOptions}
          hasUnassignedWatershed={hasUnassignedWatershed}
          loading={loadingSites}
          productionDataConfigured={Boolean(source) && !dataError}
          onSearch={setSearch}
          onWatershedFilter={setWatershedFilter}
          onSelect={handleSelectFromList}
          onHover={handleHover}
        />

        <section className="center-column">
          <MapSurface
            // Keep the source layer stable; filtering changes its visible features without recreating the view.
            sites={sites}
            visibleSiteIds={visibleSiteIds}
            conditions={conditions}
            selectedSite={selectedSite}
            hoveredSite={hoveredSite}
            activeParameter={activeParameter}
            records={recordsPhase}
            onSelectSite={handleSelectFromMap}
            onHoverSite={handleHover}
          />
          <ChartPanel
            site={selectedSite}
            loading={loadingSeries}
            error={seriesError}
            onRetry={() => setSeriesRetry((value) => value + 1)}
            sourceConnected={sourceConnected}
            recordsLoading={loadingSites}
            activeParameter={activeParameter}
            activeRange={activeRange}
            points={visibleSeries}
            onParameter={setActiveParameter}
            onRange={setActiveRange}
            onExport={handleExport}
          />
        </section>

        {noPublicSites ? (
          <aside className="site-detail public-explainer" aria-label="About the empty dashboard">
            <h2>No readings published yet</h2>
            <p>The map shows USGS watershed boundaries, streams and terrain. These are reference layers, not water quality measurements.</p>
            <p>Monitoring sites and their readings will appear here after authorized samples complete human review and publication. Test submissions are never published.</p>
            <Link href="/how-it-works" className="public-explainer-link">How a reading becomes public</Link>
          </aside>
        ) : <SiteDetail site={selectedSite} condition={selectedCondition} />}
      </section>
    </main>
  );
}
