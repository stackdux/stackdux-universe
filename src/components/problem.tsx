import { Header } from "./layout";
import { Search } from "./search";
export function Problem({
  heading,
  details,
}: {
  heading: string;
  details: string;
}) {
  return (
    <>
      <Header />
      <main className="wrap editorial problem">
        <h1>{heading}</h1>
        <p>{details}</p>
        <Search />
      </main>
    </>
  );
}
