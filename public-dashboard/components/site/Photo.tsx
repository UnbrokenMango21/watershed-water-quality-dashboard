import { fieldPhotos, type FieldPhotoId } from "@/lib/site/photos";

type PhotoProps = {
  id: FieldPhotoId;
  sizes: string;
  className?: string;
  priority?: boolean;
  /** Decorative use: the photo is described by nearby text. */
  decorative?: boolean;
};

const srcset = (id: string, widths: readonly number[], ext: "avif" | "webp") =>
  widths.map((w) => `/media/field/${id}-${w}.${ext} ${w}w`).join(", ");

/** A field photograph as AVIF with a WebP fallback, a blurred placeholder and native lazy loading. */
export function Photo({ id, sizes, className, priority = false, decorative = false }: PhotoProps) {
  const photo = fieldPhotos[id];
  const fallback = photo.widths.includes(1600) ? 1600 : photo.widths.at(-1);
  return (
    <picture className={["ww-pic", className].filter(Boolean).join(" ")} style={{ backgroundImage: `url(${photo.blur})` }}>
      <source type="image/avif" srcSet={srcset(photo.id, photo.widths, "avif")} sizes={sizes} />
      <source type="image/webp" srcSet={srcset(photo.id, photo.widths, "webp")} sizes={sizes} />
      {/* eslint-disable-next-line @next/next/no-img-element -- pre-built responsive derivatives */}
      <img
        src={`/media/field/${photo.id}-${fallback}.webp`}
        alt={decorative ? "" : photo.alt}
        width={photo.width}
        height={photo.height}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
      />
    </picture>
  );
}
