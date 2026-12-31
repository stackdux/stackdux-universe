import { headers } from "next/headers";
import { Header, Footer } from "@/components/layout";
import { metadata as meta } from "@/lib/site";
import { getDataset, clientKey, failure } from "@/features/github/service";
import { parseLogin } from "@/features/github/model";
import { Compare } from "./compare";
export const metadata = meta(
  "Compare universes | StackDux Universe",
  "/compare",
);
type Params = { a?: string; b?: string };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const { a = "", b = "" } = await searchParams;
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
      <main className="wrap editorial">
        <h1>
          Compare <em>universes.</em>
        </h1>
        <p>Explore two public GitHub profiles side by side.</p>
        <Compare key={names.join("|")} pair={pair} names={names} />
      </main>
      <Footer />
    </>
  );
}
