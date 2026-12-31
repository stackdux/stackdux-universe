import { readFile } from "node:fs/promises";
import { ImageResponse } from "next/og";
import { handle } from "@/features/github/model";
import { renderShareCard } from "../share-card";

const pending = new Map<string, Promise<ArrayBuffer>>();
const fallback = () =>
  new Response(null, {
    status: 307,
    headers: { Location: "/og.png", "Cache-Control": "no-store" },
  });

async function render(
  mode: "universe" | "evolution" | "collision",
  names: string[],
) {
  const [background, font] = await Promise.all([
    readFile(`${process.cwd()}/public/cards/${mode}.jpg`, "base64"),
    readFile(
      `${process.cwd()}/public/cards/space-grotesk-latin-700-normal.woff`,
    ),
  ]);
  return new ImageResponse(renderShareCard(mode, names, background), {
    width: 1200,
    height: 630,
    fonts: [{ name: "Space Grotesk", data: font, weight: 700 }],
  }).arrayBuffer();
}

// Only local art and validated GitHub handles. A social crawler never needs
// another GitHub request or a running WebGL context.
export async function GET(
  _request: Request,
  context: RouteContext<"/share/[...card]">,
) {
  const {
    card: [mode, ...names],
  } = await context.params;
  if (
    (mode !== "universe" && mode !== "evolution" && mode !== "collision") ||
    names.length !== (mode === "collision" ? 2 : 1) ||
    names.some((name) => !handle.safeParse(name).success)
  )
    return new Response(null, { status: 404 });

  // Coalesce simultaneous bot requests without retaining rendered PNGs.
  const key = [mode, ...names].join("/");
  let result = pending.get(key);
  if (!result) {
    if (pending.size >= 4) return fallback();
    result = render(mode, names).finally(() => pending.delete(key));
    pending.set(key, result);
  }
  try {
    return new Response(await result, {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control":
          "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      },
    });
  } catch {
    return fallback();
  }
}
