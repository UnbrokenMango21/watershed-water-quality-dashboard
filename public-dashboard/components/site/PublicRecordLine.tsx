"use client";

import { useEffect, useState } from "react";
import { productionArcgisViews } from "@/lib/data/productionResources";

type State = { kind: "loading" } | { kind: "ready"; sites: number } | { kind: "error" };

/** One honest sentence about what the public map service holds right now, read anonymously. */
export function PublicRecordLine() {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ kind: "loading" });
    const url = `${productionArcgisViews.sites}/query?where=1%3D1&returnCountOnly=true&f=json`;
    fetch(url, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((body: { count?: unknown; error?: unknown }) => {
        if (typeof body.count !== "number" || body.error) throw new Error("unexpected response");
        setState({ kind: "ready", sites: body.count });
      })
      .catch((error: unknown) => { if (!controller.signal.aborted) { console.warn("Public record check failed", error); setState({ kind: "error" }); } });
    return () => controller.abort();
  }, [attempt]);

  return (
    <p className="ww-record-line" role="status">
      {state.kind === "loading" && "Checking the public record…"}
      {state.kind === "ready" && state.sites === 0 && "No readings have been published yet. The map shows reference geography until the first approved sample."}
      {state.kind === "ready" && state.sites > 0 && `${state.sites} monitoring ${state.sites === 1 ? "site has" : "sites have"} published readings.`}
      {state.kind === "error" && (
        <>The public record couldn’t be reached just now. <button type="button" className="ww-text-button" onClick={() => setAttempt((n) => n + 1)}>Try again</button></>
      )}
    </p>
  );
}
