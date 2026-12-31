import { generate, position } from "@/features/universe/engine";
import type { Dataset } from "./model";
import { summarize } from "./model";
export function escapeXML(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}
export function badge(d: Dataset) {
  const { profile, repos } = d;
  const title = escapeXML("@" + profile.login);
  const bodies = generate(d).planets.slice(0, 12);
  const stats = summarize(repos);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="136" viewBox="0 0 480 136" role="img" aria-label="${title} on StackDux Universe">
 <rect width="480" height="136" rx="15" fill="#090c1c"/>
 <g transform="translate(84 68) rotate(-22)" fill="none" stroke="#4b5277">${[27, 48, 70].map((r) => `<ellipse rx="${r}" ry="${r * 0.62}"/>`).join("")}
 <circle r="12" fill="#ffd77c" stroke="#fc8938"/>
 ${bodies
   .map((p) => {
     const [x, , z] = position(p, 0);
     return `<circle cx="${(x * 5).toFixed(1)}" cy="${(z * 3.1).toFixed(1)}" r="${(p.radius * 5).toFixed(1)}" fill="${p.palette[0]}"/>`;
   })
   .join("")}</g>
 <g font-family="system-ui,sans-serif" fill="#fafbff"><text x="169" y="40" font-size="12" fill="#b3adff" letter-spacing="2">STACKDUX UNIVERSE</text>
 <text x="169" y="75" font-weight="bold" font-size="${Math.min(23, 334 / title.length)}">${title}</text>
 <text x="169" y="103" font-size="14">${repos.length}${d.partial ? " of " + profile.publicRepos : ""} repos · ${stats.stars} stars${d.partial ? " in view" : ""}</text></g></svg>`;
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=600",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
