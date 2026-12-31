import { metadata as meta } from "@/lib/site";
import { Header, Footer } from "@/components/layout";
import { Search } from "@/components/search";
export const metadata = meta(
  "About | StackDux Universe",
  "/about",
  "How GitHub repositories turn into planets in StackDux Universe.",
);
export default function About() {
  return (
    <>
      <Header />
      <main className="wrap editorial prose">
        <h1>
          Every developer
          <br />
          has a <em>universe.</em>
        </h1>
        <p>
          StackDux Universe turns public GitHub data into an explorable star
          system. Built by <a href="https://naminc.dev">naminc</a> as part of{" "}
          <a href="https://stackdux.com">StackDux</a>, it’s free to explore
          without an account.
        </p>
        <h2>Reading your system</h2>
        <p>
          Your profile lights the central star. Organizations have a companion
          star. Each public repository becomes a planet, with a consistent orbit
          based on GitHub IDs and repository age.
        </p>
        <dl className="facts">
          {Object.entries({
            "Primary language": "Color palette",
            Size: "Radius on a logarithmic scale",
            Stars: "Moons and rings",
            Forks: "Asteroid density",
            Topics: "Surface patterns",
            "Latest push": "Glow relative to the newest activity",
            Archived: "Frozen surface",
            "Forked repository": "Thin satellite band",
          }).map(([a, b]) => (
            <div key={a}>
              <dt>{a}</dt>
              <dd>{b}</dd>
            </div>
          ))}
        </dl>
        <h2>Exploring in 3D</h2>
        <p>
          Drag to rotate. Scroll or pinch to zoom. Right-drag or move two
          fingers to pan. Choose any planet or use Search planets for a
          keyboard-accessible list. Select the star or the home control to
          return.
        </p>
        <p>
          Large systems are split into sectors of 24 planets. We fetch up to 500
          repositories, ordered by latest push, and mark incomplete results. A
          system is a portrait of public work, never a ranking.
        </p>
        <h2>Travel through time</h2>
        <p>
          Evolution uses the creation months of currently accessible public
          repositories. Planets use current metadata. A creation date cannot
          tell us who owned the repository then or when it became public.
          Deleted repositories are missing.
        </p>
        <h2>One sky, two profiles</h2>
        <p>
          In Compare, each account has one star. The outer belts group
          additional repositories. Shared languages highlight the same primary
          language across profiles. Distances, light trails and the collision
          itself are artistic choices.
        </p>
        <h2>Take a view with you</h2>
        <p>
          Open Wallpaper Studio from the camera button. Drag the live preview to
          rotate, choose a size and download a PNG or JPEG. All rendering
          happens in your browser.
        </p>
        <Search />
      </main>
      <Footer />
    </>
  );
}
