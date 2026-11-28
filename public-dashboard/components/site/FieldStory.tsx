"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Photo } from "./Photo";

const steps = [
  {
    title: "Recorded at the stream",
    body: "A collector records the site, method, conditions and whatever they measured in the phone app. It saves on the phone first, so a weak signal never loses a visit.",
    visual: <Photo id="sample-bottle" sizes="(min-width: 960px) 48vw, 100vw" decorative />,
    note: "Filling a sample bottle in the current.",
  },
  {
    title: "Checked on the server",
    body: "Automatic checks look for missing details, unit problems and positions far from the site. They flag issues for a reviewer and never change what was entered.",
    visual: <Image src="/media/interface/phone-optional-measurements.webp" alt="" width={640} height={1391} sizes="(min-width: 960px) 300px, 60vw" className="ww-story-phone" />,
    note: "Phone app with test values.",
  },
  {
    title: "Reviewed by a person",
    body: "A reviewer approves the submission, sends it back with a reason, or rejects it. A correction arrives as a new version and the original is kept.",
    visual: <Image src="/media/interface/qc-review-decision.webp" alt="" width={362} height={722} sizes="(min-width: 960px) 300px, 60vw" className="ww-story-console" />,
    note: "Review console with a test record.",
  },
  {
    title: "Published for everyone",
    body: "Approved records go to a public map service that carries only public fields. Names, notes and private site details stay inside the project.",
    visual: <Image src="/media/dashboard-today.webp" alt="" width={2400} height={1500} sizes="(min-width: 960px) 48vw, 100vw" className="ww-story-dashboard" />,
    note: "The public dashboard today.",
  },
] as const;

/** Four steps from stream to map. On wide screens the visual stays pinned and changes as each step scrolls past. */
export function FieldStory() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.step));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((node) => node && observer.observe(node));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="ww-story">
      <div className="ww-story-stage" aria-hidden="true">
        {steps.map((step, i) => (
          <div key={step.title} className="ww-story-visual" data-active={i === active ? "true" : undefined}>
            {step.visual}
            <span className="ww-story-note">{step.note}</span>
          </div>
        ))}
      </div>
      <ol className="ww-story-steps">
        {steps.map((step, i) => (
          <li key={step.title} ref={(node) => { refs.current[i] = node; }} data-step={i} data-active={i === active ? "true" : undefined}>
            <div className="ww-story-inline" aria-hidden="true">{step.visual}</div>
            <h3>{step.title}</h3>
            <p>{step.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
