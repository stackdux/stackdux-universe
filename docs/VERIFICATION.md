# Local verification

Tested from the locked installation on Windows with Node.js 22.24.0, pnpm 10.26.1 and Chromium via Playwright. The browser tests run against the production standalone build. The browser's mobile viewport and motion preferences were emulated.

| Check | Result |
| --- | --- |
| `pnpm lint` and `pnpm typecheck` | Passed |
| `pnpm test` | 48 passed across engine, timeline, API, preview, pixel buffer, UI and share rendering tests |
| `pnpm build` | Passed with standalone output |
| `pnpm e2e` | 20 passed using a test-only GitHub fetch interceptor |
| Live GitHub requests in 2.0 | Verified 17 curated account identifiers and their types, plus eight example repository languages. Opened Explore, naminc’s Evolution, Wallpaper Studio and the naminc/torvalds comparison using public data. |
| WebGL interaction | Clicked a projected planet, exercised drag, zoom, reset, camera modes, search, profile sharing and fullscreen |
| Export | Decoded PNG files at 1920 × 1080, 2560 × 1440, 3840 × 2160, 3440 × 1440, 1440 × 2560, 1080 × 1080, 1200 × 630 and 1280 × 640 plus a 1080 × 1920 JPEG with the watermark option turned off. Checked dimensions, file formats and pixel variation. |
| Recovery | Checked invalid, missing and empty profiles, upstream failure, HTTP 429 with recovery after Retry-After, unavailable WebGL and simulated context loss |
| Metadata | Checked Explore and comparison titles, the Evolution title and canonical strategy, plus invalid profile handling |

## Icons and sharing in 2.0.2

The [metadata tests](../e2e/metadata.spec.ts) decode the ICO frames and PNG icons, check the manifest and read the initial HTML as Twitterbot. They verify the shared image URL, dimensions and output for profiles, organizations, Evolution, comparisons and a static page. [Unit tests](../tests/share.test.ts) exercise concurrent requests and recovery from failed renders.

WebKit with an emulated iPhone 13 loaded the dark theme and manifest and decoded the 180 × 180 Apple Touch Icon, SVG and three 1200 × 630 cards. Actual home screen installation and external crawler caches remain unverified. The local network had exhausted its anonymous GitHub API quota during this release check. The card route runs independently of that quota.

## Rendering and memory checks

Compared the production standalone build at `cd189ab` and the optimized viewer using Chromium with SwiftShader, a 960 × 640 viewport, High graphics, reduced motion and identical Playwright fixtures. After settling the camera, the following counts were sampled over 2.6 seconds using WebGL calls. The buffer column counts calls to `createBuffer` during scene setup. It measures allocation count, not bytes.

| Stationary scene | Additional draw calls before / after | WebGL buffer creations before / after |
| --- | ---: | ---: |
| Viewer with 22 repositories | 2,375 / 0 | 289 / 61 |
| Evolution with 500 repositories | 824 / 0 | 318 / 68 |
| Binary comparison with 500 + 500 repositories | 705 / 0 | 434 / 99 |

The three browser screenshots and one 3840 × 2160 Full Universe PNG matched pixel for pixel after decoding to RGBA. The comparison covers these specific views. It is not a measurement of active animation speed. [Browser tests](../e2e/rendering.spec.ts) check idle rendering, camera input, playback resumption, seeking and studio preview reuse.

Changing username, statistics, labels and watermark in sequence caused four GPU readbacks before and zero after. Framing and scene edits still render the scene again. At 3840 × 2160, the vertical flip now uses one 15 KiB scanline in addition to the output data instead of a second 31.64 MiB RGBA buffer. The render target, destination canvas and encoder still need memory.

In a separate local check, the standalone Node process used 87 MiB RSS after loading the homepage and 105 MiB after fetching `/u/naminc`, the naminc/torvalds comparison and `/explore`. This excludes browser and GPU allocations. The development server also runs a compiler, so the two modes have different memory requirements.

## Earlier Multiverse rendering measurements

Run `node e2e/measure.mjs` after `pnpm build` with Playwright Chromium installed. The script starts a loopback-only standalone server with deterministic GitHub fixtures on port 3192. Each route gets a nine-second warm-up and a four-second sample of browser animation callbacks at 1280 × 800 with automatic quality. The GPU backend on this Windows machine was ANGLE Vulkan using SwiftShader. Every route below used one WebGL canvas.

| Fixture | Loaded repositories | Backing buffer | Callbacks per second |
| --- | ---: | ---: | ---: |
| Empty | 0 | 870 × 544 | 17.0 |
| Small | 4 | 870 × 544 | 21.1 |
| Medium | 22 | 870 × 544 | 9.9 |
| Large | 150 | 870 × 544 | 14.5 |
| Very large | 500 | 870 × 544 | 16.2 |
| Evolution, latest month | 500 | 870 × 544 | 14.9 |
| Collision | 500 + 500 | 764 × 342 | 18.7 |

These are single samples on a software renderer. Scheduling, camera position, shader load and host contention all affect the result. The measurements do not predict frame rates on a phone or dedicated GPU. In particular, a larger sample does not imply faster rendering. The normal viewer draws one sector at a time. Evolution and Collision keep the extra repositories in one instanced belt per system. The renderer can reduce pixel ratio to 0.68 under sustained low frame rates. This leaves export resolution unchanged.

The 390 × 844 browser checks used a simulated mobile viewport. No physical iOS or Android device was tested. Explore cards and the star map created no WebGL contexts. During editing a second, 2D canvas displays the wallpaper preview.

## Earlier 1.0 reference measurement

The [system screenshot](system.png) shows the public `naminc` profile, with 22 repositories at capture time. A five-second sample after a six-second warm-up averaged **16.6 animation frames per second** in a headless Chromium window at 1366 × 820. The renderer was ANGLE Vulkan with the SwiftShader software driver. Auto quality selected a 1161 × 697 backing buffer, with 18 labels visible at the time of sampling.

This single sample measures browser animation callbacks on a software renderer. It does not establish a frame rate for a physical GPU or handset. To reproduce, open `/u/naminc` on the standalone server with default settings and a visible tab. Allow the adaptive quality pass to finish and sample in the browser console.

```js
const start = performance.now()
let frames = 0
requestAnimationFrame(function measure(t) {
  frames++
  if (t - start < 5000) requestAnimationFrame(measure)
  else console.log(frames * 1000 / (t - start))
})
```

The installed rendering stack emits a Three.js clock deprecation warning. The development script uses Webpack because a Turbopack development process failed during hot updates on this Windows host. Production builds with Turbopack succeeded.

## Deployment scope

The standalone Node server was run on loopback. The container build was outside this local verification run. The workflow includes a Docker build step. GitHub Actions, production DNS, TLS, third-party social publishing, native OS share targets, VPS and Vercel deployments were not exercised during local verification.
