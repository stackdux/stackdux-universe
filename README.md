# StackDux Universe

[![Version](https://img.shields.io/github/package-json/v/stackdux/stackdux-universe?branch=main&style=flat-square&label=Version&logo=git&logoColor=white&color=eb6d28)](package.json)
[![Validate](https://img.shields.io/github/actions/workflow/status/stackdux/stackdux-universe/ci.yml?branch=main&style=flat-square&label=Validate&logo=github&logoColor=white)](https://github.com/stackdux/stackdux-universe/actions/workflows/ci.yml)
[![Node.js ≥22.13](https://img.shields.io/badge/Node.js-%E2%89%A522.13-43853d?style=flat-square&logo=nodedotjs&logoColor=white)](package.json)
[![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square&logo=typescript&logoColor=white)](tsconfig.json)
[![Website built with Next.js 16](https://img.shields.io/badge/Website-Next.js%2016-111111?style=flat-square&logo=nextdotjs&logoColor=white)](https://stackdux.dev)

**StackDux Universe 2.0 — Beyond your universe.**

Transform your GitHub profile into an interactive, procedurally generated 3D universe where repositories become planets.

[Production website](https://stackdux.dev) · [StackDux](https://stackdux.com) · [GitHub organization](https://github.com/stackdux) · [Deployment guide](docs/DEPLOYMENT.md)

![StackDux Universe on desktop, with the interactive orbital preview](docs/home.png)

Explore any public GitHub profile. Drag to rotate, scroll or pinch to zoom, and right-drag or use two fingers to pan. Choose a planet to see its repository or use **Search planets** for a keyboard-accessible list. **Explore Demo** opens the public `naminc` profile using the same GitHub integration as every other profile.

## What you can do

- Visit `/u/naminc` or explore an organization's binary star system at `/org/stackdux`.
- Filter by language, archive or fork status. Sort by stars, size or last update. Search covers all fetched sectors.
- Switch between system, free exploration, cinematic and planet focus views. Pause or adjust labels, paths, background, motion and GPU quality.
- Travel through [Universe Evolution](src/components/universe/evolution.tsx) at `/u/naminc?mode=evolution&year=2024`. Scrub by month, jump by year or replay the whole sequence at 0.5× to 5×.
- Bring two systems together at `/compare?a=naminc&b=torvalds&mode=collision`. Switch between side by side, collision, binary star and shared languages. Inspect any loaded repository, including those in the outer belts.
- Open Wallpaper Studio from the camera button. Frame a planet, a system or a comparison. Export PNG or JPEG files at nine sizes, including 4K, mobile, square, ultrawide and banner formats. The watermark is optional.
- Browse `/explore`, move around the star map, search by exact GitHub login or choose an open source collection. Favorites and recent visits stay on the device.
- Copy a public link, use native sharing where available or embed a README card.

![The repository system for the public naminc profile](docs/system.png)

## Multiverse 2.0

| Universe Evolution | Galaxy Collision |
| --- | --- |
| [![Evolution timeline for naminc](docs/v2-evolution.jpg)](docs/v2-evolution.jpg) | [![Comparison of naminc and torvalds](docs/v2-collision.jpg)](docs/v2-collision.jpg) |
| **Wallpaper Studio** | **Explore the Multiverse** |
| [![Portrait wallpaper editor](docs/v2-studio.jpg)](docs/v2-studio.jpg) | [![Interactive multiverse map](docs/v2-map.jpg)](docs/v2-map.jpg) |

[See the timeline on a mobile viewport](docs/v2-phone.jpg).

### Travel through your coding history

The [timeline](src/features/universe/history.ts) uses UTC months. A year on its own selects December, clamped to the last fetch. The viewer also accepts `&month=1` through `&month=12`. Account creation and the earliest loaded repository determine the start, including repositories created before an ownership transfer. A repository appears in its creation month. The first 24 worlds keep their seeded orbits. An instanced outer belt represents the rest.

Evolution reconstructs your universe using the creation dates of currently accessible public repositories. Size, colors, rings, labels and activity reflect the current data. Past visibility, ownership history, deleted repositories and historical stars, forks or languages cannot be inferred. A partial dataset produces a partial timeline.

### Galaxy Collision

[Encounter controls](src/features/universe/encounter.tsx) move two parent groups and one camera. Each profile gets one main star, up to 16 detailed planets and an instanced outer belt. The two groups share sphere geometry and textures. Cyan rings or bright points indicate a shared current primary language. The connecting stream is decorative. The comparison computes both panels over the loaded records and separately labels the public totals from GitHub. With WebGL disabled, the panels, SVG previews and repository inspector remain available.

Mode links accept `side`, `collision`, `binary` and `shared`. Canonical links retain the pair in display order. Evolution has a separate canonical URL per profile without time parameters. Map selections share the Explore canonical URL.

### Wallpaper Studio

The [capture pipeline](src/features/universe/capture.ts) uses the mounted scene, a cloned camera and a temporary sRGB render target. The live editor uses a smaller preview. Text and watermark changes reuse the clean preview. Closing the studio releases its buffers. Every download renders again at the chosen pixel dimensions. Only selected text, labels and branding are composited over the GPU output. Safe area guides and the viewer controls stay out of the download. No image is uploaded.

Current view follows the camera direction with HUD offsets removed. Full Universe and other wide compositions include additional repositories as outer points. For Planet Portrait, first open the sector that contains your repository. WebGL limits disable unsupported sizes. Memory pressure or context loss can still prevent a large export. Choose a smaller size or reload to restore a lost context.

### Explore the Multiverse

[Curated accounts and positions](src/app/explore/collection.ts) are handpicked. The map represents no social graph or ranking. Each language collection links to one example repository whose public primary language was checked at curation time. Recheck the repository and account IDs when updating the list. The recent sample on a card may have different languages. Cards load near the viewport and map nodes load details only on selection. Clear recent logins under Recently discovered.

## Embed your universe

To embed a live badge once the site is deployed, copy this Markdown into your profile README and replace both instances of `naminc` with your GitHub username.

```md
[![My GitHub Universe](https://stackdux.dev/api/badge/naminc)](https://stackdux.dev/u/naminc)
```

## Social previews and app icons

Share the profile, Evolution or comparison page URL. Open Graph and X cards show the GitHub handles on illustrated backgrounds rendered with the StackDux engine. The previews use one scene per mode and omit live repository counts. Use Wallpaper Studio to export the actual viewer scene.

The [share route](src/app/share) serves 1200 × 630 PNGs from local artwork and Space Grotesk Bold (Latin WOFF from `@fontsource/space-grotesk@5.2.5`, [license](public/credits/space-grotesk-card.txt)). It validates handle syntax and makes no GitHub API requests. It coalesces simultaneous requests for the same card, renders up to four distinct cards per process at once and falls back to `/og.png` on overload or rendering failure. Shared caches can reuse a successful response for one day.

Run `pnpm icons` after changing [the SVG logo](public/icon.svg). Commit the regenerated ICO, 96 px favicon, 180 px Apple Touch Icon and 192/512 px launcher icons. The [manifest](src/app/manifest.ts) uses the site's dark theme. GitHub data still requires a network connection.

## Local setup

Use Node.js 22.13 or newer and pnpm 10.26.1. CI uses Node 22. Install pnpm with `npm install --global pnpm@10.26.1` if needed. Run from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). No account, GitHub token, database, background worker or Redis is required. Development uses Webpack to avoid a Turbopack development cache crash observed on Windows. Production uses `next build` with standalone output.

For a local viewing session without the development compiler, run `pnpm build` once and then `pnpm start`. Run the build again after source changes. Use `pnpm dev` for live editing.

### Environment

Copy `.env.example` to `.env.local` for development or set variables through your process manager.

| Variable | Usage |
| --- | --- |
| `GITHUB_TOKEN` | Optional server-only token for higher GitHub request limits. Grant only public read access. Leave empty for anonymous requests. |
| `NEXT_PUBLIC_SITE_URL` | Absolute share and metadata origin without a trailing slash. Defaults to `https://stackdux.dev`. Set before building and keep consistent at runtime. |
| `PORT` | Optional standalone port, default 3000. |
| `BIND_HOST` | Optional host for `pnpm start`. Defaults to `127.0.0.1`. The Docker image runs `server.js` directly on `0.0.0.0`. |

Never commit a token, send it to the browser, include it as a Docker build argument or print it in logs.

## Architecture

The Next.js App Router serves HTML and route handlers in one application. Server components and the public JSON endpoints share a server-only GitHub adapter. The engine accepts normalized data without browser or renderer dependencies. React dynamically imports the WebGL canvases and falls back to the repository browser if WebGL 2 fails.

| Module | Responsibility |
| --- | --- |
| [GitHub model](src/features/github/model.ts) and [service](src/features/github/service.ts) | Zod validation, GitHub REST calls, pagination, timeout, rate limits, caching and totals |
| [Generation](src/features/universe/engine.ts) | Seeded orbital layout, bounded sizes, palettes and data mapping |
| [Rendering](src/features/universe/system.tsx), [bodies](src/features/universe/bodies.tsx) and [GLSL](src/features/universe/shaders.ts) | React Three Fiber, Three.js, shared geometry, instanced debris and procedural surfaces |
| [Camera](src/features/universe/camera.tsx) and [labels](src/features/universe/labels.tsx) | Drei orbit controls, focus tracking, cinematic motion, collision guards and screen projection |
| [Viewer UI](src/components/universe/viewer.tsx) | React, strict TypeScript, responsive panels, Tailwind CSS, a shadcn/ui-style button, Lucide icons and Motion dialogs |
| [Capture](src/features/universe/capture.ts) and [badge](src/features/github/badge.ts) | Local GPU readback, PNG/JPEG encoding and script-free SVG generation |
| [Site configuration](src/lib/site.ts) and [routes](src/app) | Metadata, canonical URLs, robots, sitemap, error views and comparison |
| [Texture generator](scripts/textures.mjs) | Rebuild the included sky and scalar noise maps with `node scripts/textures.mjs`. No network access required. |

The project pairs React 19 with [React Three Fiber 9](https://r3f.docs.pmnd.rs/getting-started/installation). UI state stays local to the viewer. Frame updates use refs instead of per-frame React state. Shared noise textures supply scalar fields to eight surface types. The sky is a procedural backdrop. Bodies, rings and camera movement render in real time.

## GitHub data model

| Public GitHub data | Visual effect |
| --- | --- |
| User or organization ID | Main star and seed. Organizations also get a companion star. |
| Repository ID | Stable placement within a sector, rotation and texture phase |
| Primary language | Color palette, with gray for unknown languages |
| Size in KB | Logarithmic radius clamped to 0.46–1.33 scene units |
| Stargazers | Up to three moons and rings at eight stars |
| Fork count | Up to 60 instanced debris particles |
| Creation and push dates | Orbit variation and activity glow relative to the newest loaded timestamp |
| Topics | Seeded surface classification |
| Archive and fork flags | Dormant ice surface or a thin satellite band |

Every layout is generated from a stable ID ordering before filtering. View settings, sorting and local wall-clock time do not enter the seed. This is a visual interpretation of public repositories. Language counts use one primary language per repo. The GitHub open issue count includes pull requests. No contribution estimates or developer rankings are calculated.

### Endpoints

- `GET /api/github/user/{username}` and `GET /api/github/org/{organization}` return `profile`, `repos`, `partial` and `fetchedAt`.
- `GET /api/github/preview/{username}` returns a public profile, a procedural thumbnail description and up to three primary languages from a sample of at most 24 recently pushed repositories. A preview cache entry cannot satisfy a full dataset request.
- `GET /api/badge/{username}` returns a deterministic escaped SVG with a preview of up to twelve planets.
- Error responses use `400`, `404`, `429`, `502` or `504` and a short public message. Rate-limited requests include `Retry-After`.

The adapter calls fixed GitHub endpoints only. It loads up to five pages of 100 repositories ordered by push date, with an eight-second per-request timeout and a 16-second aggregate deadline. If later pages fail, validation skips records or counts disagree, the UI reports the loaded subset. Public repository totals come from the profile. Stars, forks and languages are computed from loaded records. See [GitHub's repository API](https://docs.github.com/en/rest/repos/repos) and [rate limit guidance](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api).

## Development and testing

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm e2e
pnpm start
```

Playwright runs a separate standalone server on port 3188 with a test-only fetch interceptor. Vitest and React Testing Library exercise the model, server and repository controls. Automated tests do not require GitHub connectivity. Verify a live profile separately with `pnpm start`. Run `node e2e/measure.mjs` after building to sample seven rendering scenarios against a separate local fixture server on port 3192. [CI](.github/workflows/ci.yml) also builds the Docker image.

## Production

Build on the target platform. `pnpm start` copies the static and public assets into the standalone tree and starts the local Node server. On a VPS, run the Docker image or a supervised Node process behind a trusted HTTPS reverse proxy.

```sh
docker build -t stackdux-universe .
docker run --rm -p 127.0.0.1:3000:3000 stackdux-universe
```

See [local test results and performance notes](docs/VERIFICATION.md) and [Deployment](docs/DEPLOYMENT.md) for environment variables, systemd, Docker, Nginx, Apache, aaPanel, Vercel, upgrades, smoke checks and rollback.

## Privacy and limitations

- Public usernames appear in URLs. GitHub receives API queries and may serve browser avatars directly. Host logs may include paths and IPs. Read [the privacy page](src/app/privacy/page.tsx).
- Up to 100 public data sets can be held in process memory. Complete results and preview samples are reused for 12 minutes, incomplete full requests for one minute. There is no persistence or distributed cache. Restarting or scaling creates independent buckets.
- Concurrent loads are coalesced. The local cache-miss limiter relies on trusted proxy headers. Use edge limits for multi-instance deployments. Anonymous GitHub API limits can interrupt browsing.
- Local storage holds graphics preferences, favorite logins and the last 24 opened logins. Repository data, tokens and screenshots stay out of local storage. Sharing is initiated by the user.
- At most 500 repositories are loaded, with 24 planets per sector. Labels are omitted where they would overlap. The full fetched list remains searchable. The initial orbital layout repeats for the same data, but live motion advances with time.
- WebGL 2 is required for 3D capture. Wallpaper exports depend on available GPU resources, canvas support and memory. Screenshots use a centered camera without UI. Native sharing and fullscreen depend on browser support.
- Performance depends on GPU, driver and viewport. Software rendering can be slow. Use Low quality, hide labels and background effects or pause motion on constrained devices.

## Contributing

Keep the engine deterministic and independent of Three.js. Include mocked tests for API changes and check both touch and keyboard paths for UI changes. Run the verification commands above. Do not include credentials, private data or third-party art without redistribution rights.

Suggested topics include `github`, `github-api`, `threejs`, `react-three-fiber`, `nextjs`, `typescript`, `data-visualization`, `procedural-generation`, `universe`, `solar-system`, `webgl`, `developer-tools` and `stackdux`.

## Credits and licensing

Created by [naminc](https://naminc.dev) for [StackDux](https://stackdux.com). The orbital mark, generated textures and shader code are part of this project. The screenshots show the application and public GitHub data at capture time. GitHub marks identify the linked service.

Bundled fonts are [Inter](public/credits/inter.txt) and [Space Grotesk](public/credits/space-grotesk.txt), both under SIL OFL 1.1. See the [Lucide icon license](public/credits/lucide.txt). Third-party packages retain their own licenses.

StackDux Universe is licensed under the [MIT License](LICENSE).
