# Using the identity reveal on each platform

One motion identity: the original mark, the same tracks and curves (`source/motion-spec.json`), Public
Sans lettering from the archived master, and the light and dark palettes from `config/brand_tokens.json`.
Each platform keeps its own loading rules. The reveal only ever accompanies real work; it is removed
the moment that work finishes, and it never delays a usable control.

| Rule | Value |
| --- | --- |
| Show only if the work is still pending after | 200 ms |
| Plays | once per session (web), once per cold launch (apps) |
| Mark settles | 1280 ms; lockup settles 1760 ms |
| Exit | 280 ms opacity fade, content interactive underneath |
| Loading loop | after the reveal while work is pending: light runs down the three tributaries together (1.1 s), the monitoring point blinks as it arrives; 2 s period |
| Reduced motion | settled mark, no animation |
| Slow message (web) | after 6 s |
| Hard limit (web) | 15 s, then the page continues with a retry |

## Website (implemented)

`public-dashboard/components/dashboard/MapLoadVeil.tsx` covers only the map region and reacts to real
ArcGIS readiness (`arcgisViewReadyChange`, first stationary frame, `arcgisViewReadyError`) and to the
approved-record request. Checks: `public-dashboard/scripts/loading-qa.mjs`.

## QC Console (implemented)

`web/components/AuthGate.tsx` shows the mark in its existing loading pane while Firebase Auth resolves
the reviewer session, and follows the reviewer's light or dark preference. Review behaviour is
unchanged. The console's header still reads "PA Watershed Watch"; renaming the internal tool is a
separate decision.

## iOS (implemented)

`scripts/brand-motion/build.mjs` copies `native/ios/WatershedWatchReveal.swift` and the generated
`WatershedWatchRevealGeometry.swift` into the app target. The system launch screen is the
`LaunchBackground` colour (Limestone, Night in dark mode; `UILaunchScreen` in Info.plist).
`LaunchPlaceholder` in `PAWatershedWatchApp.swift` continues it while the session is restored: empty
for 200 ms, then `WatershedWatchReveal(.mark, play: true, loop: true)` with "Restoring your session",
until `RootView` swaps it out. Reduce Motion shows the settled mark. `frozenAt:loopAt:` renders single
frames for previews and snapshot tests.

## Android (implemented)

The build script copies `native/android/*.kt` into `app/src/main/java/org/watershed/pawatershedwatch/brand`.
`Theme.PAWatershedWatch.Starting` (core-splashscreen) shows the static mark (`drawable/splash_mark.xml`,
original geometry, light and dark colours) on Limestone or Night and hands straight over to the app.
`LaunchLoading` in `App.kt` replaces the old spinner during session restore and sign-in: empty for
200 ms, then `WatershedWatchReveal(play = true, loop = true)` with a label. Animations off in system
settings shows the settled mark.

## Portrait composition

`exports/watershed-watch-reveal-portrait-{light,dark}.{mp4,webm}` (1080 x 1920) place the stacked
lockup 48 px above centre, where native splash icons sit, with at least 280 px clear above and below for
system bars and the home indicator. Use it for store previews and app intros, not as a launch video.
