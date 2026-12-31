import { headers } from "next/headers";
import { Header, Footer } from "@/components/layout";
import { metadata as meta } from "@/lib/site";
import { getDataset, clientKey, failure } from "@/features/github/service";
import { parseLogin } from "@/features/github/model";
import { Compare } from "./compare";
type Params = { a?: string; b?: string; mode?: string };
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const query = await searchParams;
  const [a, b] = [query.a, query.b].map((n) =>
    typeof n === "string" ? parseLogin(n) : undefined,
  );
  return a && b
    ? meta(
        `${a} × ${b} — Galaxy Collision | StackDux Universe`,
        `/compare?a=${a}&b=${b}`,
        `Compare @${a} and @${b} in one interactive binary star system.`,
        `/share/collision/${a}/${b}`,
      )
    : meta("Compare universes | StackDux Universe", "/compare");
}
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const { a = "", b = "", mode } = await searchParams;
  const names = [a, b].map((v) => (typeof v === "string" ? v : ""));
  const [first, second] = names.map(parseLogin);
  const key = clientKey(await headers());
  const pair =
    first && second
      ? await Promise.all(
          [first, second].map(async (name) => {
            try {
              return { data: await getDataset(name, "user", key) };
            } catch (e) {
              return { error: failure(e).message };
            }
          }),
        )
      : null;
  return (
    <>
      <Header />
      <main className={pair ? "wrap editorial paired" : "wrap editorial"}>
        <h1>
          {pair ? (
            <>
              Galaxy <em>Collision</em>
            </>
          ) : (
            <>
              Compare <em>universes.</em>
            </>
          )}
        </h1>
        {!pair && (
          <p>
            Explore two public GitHub profiles side by side or bring their stars
            together.
          </p>
        )}
        <Compare
          initial={typeof mode === "string" ? mode : "side"}
          key={names.join("|")}
          pair={pair}
          names={names}
        />
      </main>
      <Footer />
    </>
  );
}
