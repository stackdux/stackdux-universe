# Deploying StackDux Universe

The app runs as one Node.js service. It needs outbound HTTPS to api.github.com, an HTTPS origin for the browser and no persistent data volume. The production link is [stackdux.dev](https://stackdux.dev). These instructions do not change DNS or publish anything.

## Configuration

Choose the origin before building. Next.js inlines `NEXT_PUBLIC_SITE_URL` into links at build time. Set it again at runtime to the same origin. Leave off the trailing slash. Set `GITHUB_TOKEN` only in the runtime environment or a private file outside the build context. The service can run without it. If you use a token, choose public read access only, with no private repository access. Never prefix it with `NEXT_PUBLIC_`.

A sample production environment file at `/etc/stackdux-universe.env` follows. Limit access to the service account or root.

```dotenv
NEXT_PUBLIC_SITE_URL=https://stackdux.dev
GITHUB_TOKEN=
PORT=3000
```

Set your DNS records to the proxy host. Keep port 3000 on loopback. Allow public access to 80 and 443 for the proxy and certificate validation. Keep management ports restricted. See [Next.js self-hosting](https://nextjs.org/docs/app/guides/self-hosting).

## Docker on a Linux VPS

Run in the repository root. The final image runs the standalone server as the Node user and contains only the traced runtime, static chunks and public files.

```sh
docker build --build-arg NEXT_PUBLIC_SITE_URL=https://stackdux.dev -t stackdux-universe:v1 .
docker run -d --name universe --restart unless-stopped \
  --env-file /etc/stackdux-universe.env \
  -p 127.0.0.1:3000:3000 stackdux-universe:v1
curl -fsS http://127.0.0.1:3000/robots.txt
```

For a release, build a new tag, e.g. `v2`. Run it with another name and `-p 127.0.0.1:3001:3000`. Test it locally, then switch the upstream and gracefully reload the proxy. Keep the previous container until smoke checks pass. Roll back by changing the proxy upstream back. Stop old containers after the rollback window.

## Node.js and systemd

Use Node.js 22.13+ with pnpm 10.26.1. Install from the locked dependencies and build on the same OS and architecture as the runtime.

```sh
pnpm install --frozen-lockfile
NEXT_PUBLIC_SITE_URL=https://stackdux.dev pnpm build
cp -r public .next/standalone/
cp -r .next/static .next/standalone/.next/
```

Use a fresh directory for each build. Place the complete standalone directory at `/srv/stackdux/current` or make that path a symlink to the new release. Give the unprivileged service user read access. For a single local process, `pnpm start` performs the copy steps automatically. For systemd, create `/etc/systemd/system/stackdux-universe.service` with the paths adjusted to the local Node installation.

```ini
[Unit]
Description=StackDux Universe
After=network-online.target

[Service]
User=stackdux
WorkingDirectory=/srv/stackdux/current
EnvironmentFile=/etc/stackdux-universe.env
Environment=NODE_ENV=production HOSTNAME=127.0.0.1
ExecStart=/usr/bin/node server.js
Restart=on-failure
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

Run `systemctl daemon-reload`, then `systemctl enable --now stackdux-universe`. To update, test a fresh build in a new directory, switch the symlink and run `systemctl restart stackdux-universe`. See the [standalone output guide](https://nextjs.org/docs/app/api-reference/config/next-config-js/output).

## Reverse proxy and TLS

Configure an HTTPS virtual host using a valid certificate from your host or an ACME client such as Certbot. Set renewal and test it. Redirect HTTP to HTTPS once validation works. Use only one of the proxy configurations below. Replace any supplied forwarding headers at the trusted edge. If using an upstream CDN, configure trusted proxy addresses first. Avoid shared caching of HTML, React Server Components or error responses.

### Nginx

Put this location inside the TLS server block for stackdux.dev. Configure your own request limits for the public routes at the edge.

```nginx
location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_read_timeout 30s;
    proxy_buffering off;
}
```

Check with `nginx -t` before `systemctl reload nginx`.

### Apache

Enable proxy, proxy_http, headers and ssl. Inside the TLS virtual host use the following directives.

```apache
ProxyRequests Off
ProxyPreserveHost On
RequestHeader unset X-Forwarded-For
RequestHeader set X-Real-IP "expr=%{REMOTE_ADDR}"
RequestHeader set X-Forwarded-Proto "https"
ProxyPass / http://127.0.0.1:3000/ timeout=30
ProxyPassReverse / http://127.0.0.1:3000/
```

Validate with `apachectl configtest` and gracefully reload Apache.

### aaPanel

Run either the Docker container or the Node service above. Add the site in the panel and configure the reverse proxy to `http://127.0.0.1:3000`. Preserve the host, replace forwarding headers as above, and disable any panel-level page caching or static rewrite rules that intercept Next routes. Request a certificate in the site's SSL settings and enable HTTPS redirection. If using the panel's Node process manager, choose the standalone directory and `server.js` with the runtime variables. Use only one process supervisor.

### Vercel

Import the repository as a Next.js project. Use `pnpm install --frozen-lockfile` and `pnpm build`, set the environment for each deployment and attach the domain. Change the public origin and rebuild for preview domains if you want preview-specific share URLs. The serverless host controls function lifetime, networking and timeouts. Allow enough execution time for the 16-second aggregate GitHub deadline. Review public data caching and request limits separately for each deployment.

## Multiverse 2.0 upgrade

The existing standalone Node service can serve this release. There are no new environment variables, persistent volumes, migrations, OAuth callbacks, image upload endpoints or server-side graphics requirements. Include the public assets and the client chunks from the same build. Preserve query strings when forwarding profile, map and comparison URLs. Keep `GITHUB_TOKEN` server-only if configured. Browsing many previously unseen profiles consumes GitHub quota.

## Checks after any release

- Check `/`, `/robots.txt`, `/sitemap.xml`, `/og.png` and a page reload on `/u/naminc` over HTTPS.
- For v2.0.2 and later, include `public/cards` with the standalone server. Verify `/manifest.webmanifest`, `/favicon.ico`, `/apple-touch-icon.png` and `/favicon-96x96.png`. Check that `/share/universe/naminc`, `/share/evolution/naminc` and `/share/collision/naminc/torvalds` each return a distinct PNG. Keep `/share/*` accessible to social crawlers.
- Verify the anonymous public JSON endpoint, the organization page, a dynamic badge and a nonexistent profile. Inspect API responses and client bundles for accidental secrets.
- Open `/explore` and `/api/github/preview/naminc`. Check a shared date at `/u/naminc?mode=evolution&year=2024` and a shared comparison at `/compare?a=naminc&b=torvalds&mode=collision`.
- Check touch controls, search, exports and fallback on target hardware. Verify that HTTPS clipboard and fullscreen controls work where supported.
- Watch upstream 429 and 5xx counts. Honor [GitHub rate limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api). Use proxy limits to protect cached and uncached traffic and configure access-log retention in accordance with your privacy notice.

The app bounds concurrent loads, retains up to 100 data sets, and limits cache misses to 25 per client key per minute within a running service instance. The process-local limiter and cache can reset on restart. They are not shared across separate bundles, workers, regions or serverless invocations. Clients without a proxy-provided address share a bucket.
