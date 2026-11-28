# Public website

The public Watershed Watch website and dashboard are one Next.js app in [`public-dashboard/`](../../public-dashboard). It is anonymous: it has no sign-in, reads no Firebase data and talks only to public ArcGIS views and public reference geography. The private QC Console is a separate app in [`web/`](../../web).

Written 2026-11-28 against commit `6d353f0` on branch `website/flagship-2026-11-28`. The flagship pages on that branch are a draft awaiting the owner's visual review and are not deployed. The development deployment may serve an earlier version.

## Routes

All pages except `/dashboard` share the site frame in `components/site/SitePage.tsx`: a skip link, the header, a `main` landmark and the footer.

| Route | Source | What it shows |
| --- | --- | --- |
| `/` | `app/page.tsx` | Hero photograph, the public record line, the four-step story from stream to map, a capture of the dashboard, the field photo gallery and a note for the field team |
| `/dashboard` | `app/dashboard/page.tsx` | The site header over `components/DashboardShell.tsx`: ArcGIS map, site browser, site detail, time series with whole-record range, median and sample count, network charts and CSV export of public fields |
| `/how-it-works` | `app/how-it-works/page.tsx` | At the stream, submitted then frozen, checked automatically, reviewed by a person, published as a separate step, open to everyone, and what stays private |
| `/about` | `app/about/page.tsx` | Who it is for, what it is not, where the map data comes from, where things stand |
| `/get-the-app` | `app/get-the-app/page.tsx` | iPhone and Android availability from `lib/site/distribution.ts`, what the app does, and a pointer to the dashboard |
| `/privacy` | `app/privacy/page.tsx` | The website and dashboard, the field app, and what gets published |
| `/accessibility` | `app/accessibility/page.tsx` | How the site is built, the map's limits and testing so far |
| `/api/watershed` | `app/api/watershed/route.ts` | Server route that looks up the HUC10 and HUC12 watershed for a selected site from fixed USGS layers, cached for 15 minutes |
| not found | `app/not-found.tsx` | A plain 404 page with a field photograph and links home and to the dashboard |

The production build reports every page as static except `/api/watershed`, which runs on demand.

## Site components

Shared pieces live in [`public-dashboard/components/site/`](../../public-dashboard/components/site).

| Component | Role |
| --- | --- |
| `SitePage.tsx` | Page frame: skip link, header, `main#main`, footer |
| `SiteHeader.tsx` | Logo, main navigation and the mobile menu. The menu traps focus, closes on Escape and on resize to desktop. With `overlay`, the header sits transparent over a full-bleed hero until the page scrolls. The logo mark draws itself once per browser session |
| `SiteFooter.tsx` | Footer navigation, policy links and credits for photographs, USGS watershed boundaries and Esri basemaps |
| `DashboardLink.tsx` | Link to `/dashboard` that starts loading the map code on hover, focus or touch |
| `PublicRecordLine.tsx` | The public record line (see below) |
| `FieldStory.tsx` | The four steps from stream to map. On wide screens the visual stays pinned and changes as each step scrolls past (IntersectionObserver); on narrow screens each step carries its own visual |
| `FieldGallery.tsx` | Editorial grid of seven photos with a full-screen `dialog` viewer for the whole set. Arrow keys step through photos, the counter is announced politely and focus returns to the opener on close |
| `Photo.tsx` | One field photograph as a `picture` with AVIF and WebP sources, a blurred inline placeholder, intrinsic size and native lazy loading |

The dashboard's network charts (median by site, discharge against water chemistry, water temperature against dissolved oxygen) open from the Map and Charts switch on wide screens and from Data, then Charts, on phones. They load every approved public observation through `listObservations()` the first time they are opened, use only published values and show "Not collected in published data yet" for sediment, which has no public field (`config/production_measurement_catalog.json` lists total suspended solids and turbidity as `FEATURE_GATED`). ORP is no longer collected and is not charted. Statistics are in `components/dashboard/chart-data.ts`; the chart options are in `chart-options.ts`.

The dashboard's own components are in `components/dashboard/` (map surface, map loading veil, site browser and rows, site detail, parameter rows, trend chart, CSV export). The identity reveal is `components/brand/IdentityReveal.tsx`, generated from the motion kit in [`brand/`](../../brand/README.md).

## The public record line

`PublicRecordLine` sends one anonymous count query to the public sites view in `lib/data/productionResources.ts` and shows one sentence with `role="status"`:

- while loading: "Checking the public record…"
- zero sites: "No readings have been published yet. The map shows reference geography until the first approved sample."
- one or more: the number of monitoring sites with published readings
- on error: a short message and a Try again button

It never shows a cached or invented number. On 2026-11-28 all four public views returned a count of 0, so the live line reads as the zero case.

## Data boundary

Production monitoring URLs are pinned in `lib/data/productionResources.ts`, not taken from environment variables. The data adapter in `lib/data/ArcgisDashboardDataSource.ts` checks each view's fields against an exact allowlist and fails closed on anything unexpected. Demo data (`lib/data/MockDashboardDataSource.ts`) runs only with `NEXT_PUBLIC_DASHBOARD_DATA_MODE=demo`, shows a visible Goldenrod band and is never a production fallback. Details are in the [package README](../../public-dashboard/README.md) and the [publication contract](../PHASE12_ARCGIS_PUBLICATION.md).

## Photographs and images

- Field photographs are real photographs from the research program's field work, used with the project owner's approval of 2026-11-28. The derivatives, sizes and captions are listed in [PHOTO_ASSETS.md](PHOTO_ASSETS.md), and their alt text and captions are in `lib/site/photos.ts`. Exports strip EXIF and location metadata. A container check of the 47 WebP files on 2026-11-28 found no EXIF, XMP or ICC chunks. Captions never name a site, landowner or exact place.
- Files: `public/media/field/<stem>-<width>.avif` and `.webp` at 640, 1080 and 1600 px; the two hero photos also at 2400 px.
- Interface images in `public/media/interface/` are app and console screenshots with test data and are captioned as such. `public/media/dashboard-today*.webp` are captures of the dashboard against the empty public views. Their sources are listed in the [package README](../../public-dashboard/README.md).
- No generated imagery is used anywhere on the site.

To add a photo: export metadata-free AVIF and WebP derivatives at the widths above, add a row to `PHOTO_ASSETS.md`, add an entry with alt text, caption, intrinsic size and blur placeholder to `lib/site/photos.ts`, and add it to `galleryOrder` if it belongs in the gallery.

## App distribution status

`/get-the-app` renders the channels in [`public-dashboard/lib/site/distribution.ts`](../../public-dashboard/lib/site/distribution.ts). Each channel has a status of `public`, `invitation` or `in-development`. A store button appears only for status `public` with a `storeUrl`, and the file asks for the date it was checked in `verifiedOn`.

Current values:

| Platform | Status | Headline |
| --- | --- | --- |
| iPhone | `invitation` | In testing, by invitation (TestFlight internal testing, not in the App Store) |
| Android | `in-development` | Not available yet (not on Google Play, no download) |

Change a channel only when its real status changes, and only with a verified URL.

## Motion and reduced motion

Motion is limited to the logo reveal, the story transitions, the gallery and small hover effects. With `prefers-reduced-motion: reduce`:

- `app/site.css` turns off the hero, gallery viewer and story animations and the hover transforms.
- `styles/reveal.css` shows the logo already drawn.
- `components/dashboard/MapLoadVeil.tsx` skips the drawn reveal and removes the veil without its exit fade, and `styles/map.css` shortens the veil transition.

The map loading veil follows real map readiness and the real record request. It appears only if the map is not ready after 200 ms, says when loading is slow, offers a retry on failure and releases the page with a notice at 15 seconds. There are no forced loaders. Timings come from `brand/motion/source/motion-spec.json`; regenerate with `node scripts/brand-motion/build.mjs`.

## Build and run

From `public-dashboard/`, with Node 22:

```bash
npm ci
npm run dev -- -p 3007        # local preview at http://localhost:3007/
npm test                      # adapter tests
npm run typecheck
npm run build                 # production build (standalone output for App Hosting)
npm start                     # serve the production build
```

Browser checks need Playwright and a running build:

```bash
DASHBOARD_QA_URL=http://127.0.0.1:3000 DASHBOARD_QA_MODE=demo node scripts/visual-qa.mjs
DASHBOARD_QA_URL=http://127.0.0.1:3000 node scripts/loading-qa.mjs
```

From the repository root, `bash scripts/dev.sh web-checks` runs the dashboard tests, typecheck and build together with the QC Console typecheck and build.

On 2026-11-28 in a Linux container at `6d353f0`: 12 of 12 adapter tests, the typecheck and the production build passed. The browser checks were not run.

## Deployment

`public-dashboard/apphosting.yaml` configures Firebase App Hosting with production data mode and the four public view URLs. Deployment needs the owner's approval. CI runs `public-dashboard-ci.yml` (tests, typecheck, build) and `public-dashboard-visual-qa.yml` (Playwright visual QA) on pull requests that touch `public-dashboard/`.
