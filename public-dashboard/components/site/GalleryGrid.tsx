"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fieldPhotos, galleryOrder } from "@/lib/site/photos";
import { Photo } from "./Photo";

/** Layout for each position: column span on desktop, and whether it takes two rows. */
const layout: ReadonlyArray<{ span: 4 | 6 | 8 | 12; tall?: boolean }> = [
  { span: 8, tall: true }, { span: 4 }, { span: 4 },
  { span: 4 }, { span: 4 }, { span: 4 },
  { span: 4 }, { span: 8 },
  { span: 6 }, { span: 6 },
  { span: 4, tall: true }, { span: 8 }, { span: 4 }, { span: 4 },
  { span: 12 },
];

/**
 * The full field gallery. Captions appear on hover or keyboard focus on wide screens; on every device
 * the photo opens in a viewer that shows its caption, so nothing depends on hover alone.
 */
export function GalleryGrid() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const [index, setIndex] = useState(0);
  const count = galleryOrder.length;

  const open = useCallback((at: number, opener: HTMLElement | null) => {
    openerRef.current = opener;
    setIndex(at);
    dialogRef.current?.showModal();
  }, []);
  const close = () => dialogRef.current?.close();
  const step = useCallback((delta: number) => setIndex((i) => (i + delta + count) % count), [count]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") { event.preventDefault(); step(1); }
      if (event.key === "ArrowLeft") { event.preventDefault(); step(-1); }
    };
    const onClose = () => openerRef.current?.focus();
    dialog.addEventListener("keydown", onKey);
    dialog.addEventListener("close", onClose);
    return () => { dialog.removeEventListener("keydown", onKey); dialog.removeEventListener("close", onClose); };
  }, [step]);

  // A link from the home page (/gallery#photo-id) opens that photograph directly.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    const at = galleryOrder.indexOf(id as (typeof galleryOrder)[number]);
    if (at >= 0) open(at, document.getElementById(`photo-${id}`));
  }, [open]);

  const current = fieldPhotos[galleryOrder[index]];

  return (
    <>
      <ul className="ww-mosaic" role="list">
        {galleryOrder.map((id, i) => {
          const cell = layout[i] ?? { span: 4 };
          return (
            <li key={id} id={id} className="ww-mosaic-item" data-span={cell.span} data-tall={cell.tall ? "true" : undefined}>
              <button id={`photo-${id}`} type="button" className="ww-mosaic-button" onClick={(e) => open(i, e.currentTarget)} aria-label={`View larger: ${fieldPhotos[id].caption}`}>
                <Photo id={id} sizes={cell.span >= 8 ? "(min-width: 960px) 66vw, 100vw" : "(min-width: 960px) 34vw, 50vw"} />
                <span className="ww-mosaic-caption" aria-hidden="true">{fieldPhotos[id].caption}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <dialog ref={dialogRef} className="ww-viewer" aria-label="Field photographs" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
        <div className="ww-viewer-frame">
          <figure className="ww-viewer-figure">
            <Photo key={current.id} id={current.id} sizes="100vw" priority />
            <figcaption>
              <span>{current.caption}</span>
              <span className="ww-viewer-count" aria-live="polite">{index + 1} of {count}</span>
            </figcaption>
          </figure>
          <div className="ww-viewer-controls">
            <button type="button" onClick={() => step(-1)}>Previous</button>
            <button type="button" onClick={() => step(1)}>Next</button>
            <button type="button" onClick={close} autoFocus>Close</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
