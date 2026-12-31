import { respond } from "@/features/github/service";
import { generate } from "@/features/universe/engine";
import { summarize, type Dataset } from "@/features/github/model";

function preview(data: Dataset) {
  const sample = { ...data, repos: data.repos.slice(0, 24) };
  const { starSeed, planets } = generate(sample);
  return Response.json({
    profile: data.profile,
    starSeed,
    languages: summarize(sample.repos)
      .languages.filter(([lang]) => lang !== "Unknown")
      .slice(0, 3)
      .map(([lang]) => lang),
    planets: planets.map(({ radius, palette, orbit, angle }) => ({
      radius,
      color: palette[0],
      orbit,
      angle,
    })),
  });
}
export async function GET(
  request: Request,
  { params }: { params: Promise<{ username: string }> },
) {
  return respond(request, (await params).username, "user", preview, true);
}
