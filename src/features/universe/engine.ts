import type { Dataset, Repo } from "@/features/github/model";
export function seed(...values: (number | string)[]) {
  const key = values.join(":");
  let h = 2166136261;
  for (let i = 0; i < key.length; i++)
    h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return h >>> 0;
}
export function random(initial: number) {
  let state = initial;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let n = Math.imul(state ^ (state >>> 15), 1 | state);
    n ^= n + Math.imul(n ^ (n >>> 7), 61 | n);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}
const palettes: Record<string, [string, string]> = {
  TypeScript: ["#468cff", "#c8eeff"],
  JavaScript: ["#ffb334", "#fff3ac"],
  PHP: ["#9670ee", "#f4ccff"],
  Python: ["#357ddd", "#ffdf77"],
  Go: ["#18cfea", "#c0feff"],
  Rust: ["#ed632e", "#ffcc82"],
  Java: ["#d85436", "#ffae69"],
  "C++": ["#4053c5", "#83bcff"],
  "C#": ["#9950cb", "#9debbb"],
  C: ["#7f9eba", "#c7e8ff"],
  HTML: ["#f16a33", "#ffcc9f"],
  CSS: ["#5355f6", "#afaaff"],
  Dart: ["#38b7ea", "#6afafa"],
  Swift: ["#ff6653", "#ffb456"],
  Ruby: ["#df354b", "#ffafa9"],
  Shell: ["#57bd83", "#d0ff93"],
  Kotlin: ["#b059e5", "#ffc68a"],
  Vue: ["#30c196", "#cbfcdb"],
};
export function palette(lang: string | null): [string, string] {
  return lang && Object.hasOwn(palettes, lang)
    ? palettes[lang]
    : ["#9099ad", "#ece9e4"];
}
const log = (value: number, max: number) =>
  Math.min(1, Math.log1p(Math.max(0, value)) / Math.log1p(max));
export const radius = (size: number) => 0.46 + log(size, 250000) * 0.87;
export const surfaces = [
  "Rocky",
  "Ocean",
  "Desert",
  "Gas giant",
  "Ice",
  "Volcanic",
  "Barren",
  "Crystalline",
] as const;
export const sectorSize = 24;
export function generate(data: Dataset) {
  const { profile, repos } = data;
  const starSeed = seed(profile.id);
  // Dates are relative to the newest timestamp in the dataset, independent of the local clock.
  const epoch = repos.reduce(
    (latest, r) =>
      Math.max(
        latest,
        Date.parse(r.updated),
        Date.parse(r.pushed || r.created),
      ),
    0,
  );
  const days = (date: string) =>
    Math.max(0, (epoch - Date.parse(date)) / 86400000);
  const planets = [...repos]
    .sort((a, b) => a.id - b.id)
    .map((repo, index) => {
      const id = seed(profile.id, repo.id),
        rng = random(id);
      const slot = index % sectorSize,
        sector = Math.floor(index / sectorSize);
      const lane = slot < 4 ? 0 : slot < 12 ? 1 : 2;
      const laneSeed = random(seed(starSeed, sector, lane));
      const angle =
        laneSeed() * Math.PI * 2 +
        (2 * Math.PI * (slot - [0, 4, 12][lane])) / (4 + 4 * lane);
      const age = log(days(repo.created), 5000);
      const orbit = 5.25 + lane * 4.15 + (rng() - 0.5) * 0.48 + age * 0.33;
      const type = repo.archived
        ? 4
        : seed(id, ...[...repo.topics].sort()) % surfaces.length;
      return {
        id: repo.id,
        name: repo.name,
        created: repo.created,
        language: repo.language,
        seed: id,
        sector,
        orbit,
        angle,
        tilt: laneSeed() * 0.21 - 0.105,
        speed: (0.055 + laneSeed() * 0.02) / (1 + lane),
        spin: (rng() + 0.4) * 0.13,
        axis: (rng() - 0.5) * 0.85,
        radius: radius(repo.size),
        palette: palette(repo.language),
        type,
        className: (repo.fork ? "Satellite fork · " : "") + surfaces[type],
        energy:
          repo.archived || !repo.pushed
            ? 0
            : Math.exp(-days(repo.pushed) / 300),
        moons: Math.floor(3 * log(repo.stars, 1000)),
        rings: repo.stars >= 8,
        asteroids: Math.round(60 * log(repo.forks, 5000)),
        fork: repo.fork,
        archived: repo.archived,
      };
    });
  return { starSeed, org: profile.org, planets };
}
export type System = ReturnType<typeof generate>;
export type Planet = System["planets"][number];
type Point = [number, number, number];
export function position(
  p: Planet,
  time: number,
  out: Point = [0, 0, 0],
): Point {
  const a = p.angle + time * p.speed,
    radial = Math.sin(a) * p.orbit;
  out[0] = Math.cos(a) * p.orbit;
  out[1] = radial * Math.sin(p.tilt);
  out[2] = radial * Math.cos(p.tilt);
  return out;
}

// One sampler per canvas. Camera, mesh and labels read the same frame's coordinates.
export function createOrbitSampler() {
  const samples = new WeakMap<Planet, { time: number; point: Point }>();
  return (planet: Planet, time: number): Readonly<Point> => {
    let entry = samples.get(planet);
    if (!entry) {
      entry = { time, point: position(planet, time) };
      samples.set(planet, entry);
    } else if (entry.time !== time) {
      position(planet, time, entry.point);
      entry.time = time;
    }
    return entry.point;
  };
}
export type OrbitSampler = ReturnType<typeof createOrbitSampler>;

export function sectorFor(list: Repo[], system: System, page: number) {
  const visible = new Set(list.map((r) => r.id));
  return system.planets.filter((p) => p.sector === page && visible.has(p.id));
}
