# Local verification

Tested from the locked installation on Windows with Node.js 22.24.0, pnpm 10.26.1 and Chromium via Playwright. The browser tests run against the production standalone build. The browser's mobile viewport and motion preferences were emulated.

| Check | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | Passed |
| `pnpm lint` and `pnpm typecheck` | Passed |
| `pnpm test` | 32 passed across engine, API and UI tests |
| `pnpm build` | Passed with standalone output |
| `pnpm e2e` | 7 passed using a test-only GitHub fetch interceptor |
| Live GitHub requests | User and organization endpoints, profile pages, comparison and SVG badge responded successfully |
| WebGL interaction | Clicked a projected planet, exercised drag, zoom, reset, camera modes, search, profile sharing and fullscreen |
| Export | Downloaded and decoded 1920 × 1080 and 3840 × 2160 PNGs. Checked dimensions and pixel variation. |
| Recovery | Checked missing profiles, empty data, API failure, unavailable WebGL and a simulated context-loss event |
| Metadata | Verified canonical user and organization links, public image, robots, sitemap and HTTP 404 for invalid identifiers |

## Rendering measurement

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

The standalone Node server was run on loopback. Docker Desktop was stopped, so the container build was not verified locally. The workflow includes a Docker build step. GitHub Actions, production DNS, TLS, third-party social publishing, native OS share targets, VPS and Vercel deployments were not exercised during local verification.
