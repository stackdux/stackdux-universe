# StackDux Universe

[![Version](https://img.shields.io/github/package-json/v/stackdux/stackdux-universe?branch=main&style=flat-square&label=Version&logo=git&logoColor=white&color=eb6d28)](package.json)
[![Validate](https://img.shields.io/github/actions/workflow/status/stackdux/stackdux-universe/ci.yml?branch=main&style=flat-square&label=Validate&logo=github&logoColor=white)](https://github.com/stackdux/stackdux-universe/actions/workflows/ci.yml)
[![Node.js ≥22.13](https://img.shields.io/badge/Node.js-%E2%89%A522.13-43853d?style=flat-square&logo=nodedotjs&logoColor=white)](package.json)
[![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square&logo=typescript&logoColor=white)](tsconfig.json)
[![Website built with Next.js 16](https://img.shields.io/badge/Website-Next.js%2016-111111?style=flat-square&logo=nextdotjs&logoColor=white)](https://stackdux.dev)

**Every developer has a universe.**

Transform your GitHub profile into an interactive, procedurally generated 3D universe where repositories become planets.

[Production website](https://stackdux.dev) · [StackDux](https://stackdux.com) · [GitHub organization](https://github.com/stackdux) · [Deployment guide](docs/DEPLOYMENT.md)

![StackDux Universe on desktop, with the interactive orbital preview](docs/home.png)

Explore any public GitHub profile. Drag to rotate, scroll or pinch to zoom, and right-drag or use two fingers to pan. Choose a planet to see its repository or use **Search planets** for a keyboard-accessible list. **Explore Demo** opens the public `naminc` profile using the same GitHub integration as every other profile.

## What you can do

- Visit `/u/naminc` or explore an organization's binary star system at `/org/stackdux`.
- Filter by language, archive or fork status. Sort by stars, size or last update. Search covers all fetched sectors.
- Switch between system, free exploration, cinematic and planet focus views. Pause or adjust labels, paths, background, motion and GPU quality.
- Compare two profiles at `/compare?a=naminc&b=torvalds`. Each preview shows up to 24 bodies. The statistics use all loaded repositories.
- Download a clean 16:9 PNG with optional username and watermark, copy a public link, use native sharing where available, or embed a badge in a README.

![The repository system for the public naminc profile](docs/system.png)

## Embed your universe

To embed a live badge once the site is deployed, copy this Markdown into your profile README and replace both instances of `naminc` with your GitHub username.

```md
[![My GitHub Universe](https://stackdux.dev/api/badge/naminc)](https://stackdux.dev/u/naminc)
```

## Local setup

Use Node.js 22.13 or newer and pnpm 10.26.1. CI uses Node 22. Install pnpm with `npm install --global pnpm@10.26.1` if needed. Run from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). No account, GitHub token, database, background worker or Redis is required. Development uses Webpack to avoid a Turbopack development cache crash observed on Windows. Production uses `next build` with standalone output.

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
| [Capture](src/features/universe/capture.ts) and [badge](src/features/github/badge.ts) | Local GPU readback, PNG encoding and script-free SVG generation |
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

Playwright runs a separate standalone server on port 3188 with a test-only fetch interceptor. Vitest and React Testing Library exercise the model, server and repository controls. Automated tests do not require GitHub connectivity. Verify a live profile separately with `pnpm start`. [CI](.github/workflows/ci.yml) also builds the Docker image.

## Production

Build on the target platform. `pnpm start` copies the static and public assets into the standalone tree and starts the local Node server. On a VPS, run the Docker image or a supervised Node process behind a trusted HTTPS reverse proxy.

```sh
docker build -t stackdux-universe .
docker run --rm -p 127.0.0.1:3000:3000 stackdux-universe
```

See [local test results and performance notes](docs/VERIFICATION.md) and [Deployment](docs/DEPLOYMENT.md) for environment variables, systemd, Docker, Nginx, Apache, aaPanel, Vercel, upgrades, smoke checks and rollback.

## Privacy and limitations

- Public usernames appear in URLs. GitHub receives API queries and may serve browser avatars directly. Host logs may include paths and IPs. Read [the privacy page](src/app/privacy/page.tsx).
- Up to 100 public data sets can be held in process memory. Complete results are reused for 12 minutes, partial results for one minute. There is no persistence or distributed cache. Restarting or scaling creates independent buckets.
- Concurrent loads are coalesced. The local cache-miss limiter relies on trusted proxy headers. Use edge limits for multi-instance deployments. Anonymous GitHub API limits can interrupt browsing.
- Only graphics and motion preferences use local storage. No profiles, search history, tokens or screenshots are stored there. Sharing is initiated by the user.
- At most 500 repositories are loaded, with 24 planets per sector. Labels are omitted where they would overlap. The full fetched list remains searchable. The initial orbital layout repeats for the same data, but live motion advances with time.
- WebGL 2 is required for 3D capture. 1080p and 4K export depend on available GPU resources, canvas support and memory. Screenshots use a centered camera without UI. Native sharing and fullscreen depend on browser support.
- Performance depends on GPU, driver and viewport. Software rendering can be slow. Use Low quality, hide labels and background effects or pause motion on constrained devices.

## Contributing

Keep the engine deterministic and independent of Three.js. Include mocked tests for API changes and check both touch and keyboard paths for UI changes. Run the verification commands above. Do not include credentials, private data or third-party art without redistribution rights.

Suggested topics include `github`, `github-api`, `threejs`, `react-three-fiber`, `nextjs`, `typescript`, `data-visualization`, `procedural-generation`, `universe`, `solar-system`, `webgl`, `developer-tools` and `stackdux`.

## Credits and licensing

Created by [naminc](https://naminc.dev) for [StackDux](https://stackdux.com). The orbital mark, generated textures and shader code are part of this project. The screenshots show the application and public GitHub data at capture time. GitHub marks identify the linked service.

Bundled fonts are [Inter](public/credits/inter.txt) and [Space Grotesk](public/credits/space-grotesk.txt), both under SIL OFL 1.1. See the [Lucide icon license](public/credits/lucide.txt). Third-party packages retain their own licenses.

StackDux Universe is licensed under the [MIT License](LICENSE).
