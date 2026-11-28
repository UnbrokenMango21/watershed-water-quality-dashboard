"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fieldPhotos, galleryOrder } from "@/lib/site/photos";
import { Photo } from "./Photo";

const featured = galleryOrder.slice(0, 7);

/** Home page gallery: an editorial grid of seven photos and a full-screen viewer for the whole set. */
export function FieldGallery() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const [index, setIndex] = useState(0);
  const count = galleryOrder.length;

  const open = (at: number, opener: HTMLElement) => {
    openerRef.current = opener;
    setIndex(at);
    dialogRef.current?.showModal();
  };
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

  const current = fieldPhotos[galleryOrder[index]];

  return (
    <>
      <ul className="ww-gallery" role="list">
        {featured.map((id, i) => (
          <li key={id} className={`ww-gallery-item ww-gallery-item-${i + 1}`}>
            <button type="button" className="ww-gallery-button" onClick={(e) => open(i, e.currentTarget)} aria-label={`View larger: ${fieldPhotos[id].caption}`}>
              <Photo id={id} sizes={i === 0 ? "(min-width: 960px) 58vw, 100vw" : "(min-width: 960px) 30vw, 50vw"} />
            </button>
            <p className="ww-gallery-caption">{fieldPhotos[id].caption}</p>
          </li>
        ))}
      </ul>
      <p className="ww-gallery-more">
        <button type="button" className="ww-text-button" onClick={(e) => open(0, e.currentTarget)}>View all {count} photographs</button>
      </p>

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
