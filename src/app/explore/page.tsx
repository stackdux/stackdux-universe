import { metadata as meta } from "@/lib/site";
import { Header, Footer } from "@/components/layout";
import { Discovery } from "./discovery";
import "./explore.css";
export const metadata = meta(
  "Explore the Multiverse | StackDux Universe",
  "/explore",
  "Find GitHub developers and open source organizations in a handpicked collection of public universes.",
);
export default async function Explore({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; star?: string }>;
}) {
  const { view, star } = await searchParams;
  return (
    <>
      <Header />
      <main className="wrap multiverse">
        <h1>
          Explore the <em>Multiverse.</em>
        </h1>
        <p>Billions of lines of code. Countless worlds. One multiverse.</p>
        <Discovery
          initial={view === "map"}
          star={typeof star === "string" ? star : ""}
        />
      </main>
      <Footer />
    </>
  );
}
