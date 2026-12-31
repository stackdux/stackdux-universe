"use client";
import { useState, useCallback, useMemo, useTransition } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { Stats } from "@/components/universe/panels";
import { CopyButton } from "@/components/universe/dialogs";
import { Button } from "@/components/ui/button";
import { site } from "@/lib/site";
import { parseLogin, type Dataset } from "@/features/github/model";
import { useSettings } from "@/features/universe/settings";
import { Guard } from "@/features/universe/guard";
import { generate, sectorSize } from "@/features/universe/engine";

const Canvas = dynamic(() => import("@/features/universe/system"), {
  ssr: false,
});
function Mini({ data }: { data: Dataset }) {
  const [settings] = useSettings();
  const [fallback, set] = useState(false);
  const fail = useCallback(() => set(true), []);
  const system = useMemo(() => generate(data), [data]);
  return (
    <article className="panel">
      {!fallback && (
        <div className="mini">
          <Guard fail={fail}>
            <Canvas
              mini
              system={system}
              planets={system.planets.slice(0, sectorSize)}
              settings={{ ...settings, labels: false }}
              mode="System"
              reset={0}
              offset={0}
              fail={fail}
            />
          </Guard>
        </div>
      )}
      <Stats data={data} compare />
      {!data.repos.length && <p>No repositories to display.</p>}
      {data.repos.length > sectorSize && (
        <p>Preview shows the first {sectorSize} planets.</p>
      )}
      <Link
        href={(data.profile.org ? "/org/" : "/u/") + data.profile.login}
        prefetch={false}
      >
        Open universe <ArrowUpRight size={16} />
      </Link>
    </article>
  );
}
export function Compare({
  names,
  pair,
}: {
  names: string[];
  pair: Array<{ data?: Dataset; error?: string }> | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [invalid, set] = useState(!pair && names.some(Boolean));
  return (
    <>
      <form
        className="compare-form"
        onSubmit={(event) => {
          event.preventDefault();
          const f = new FormData(event.currentTarget);
          const [a, b] = ["a", "b"].map((k) => parseLogin(String(f.get(k))));
          if (!a || !b) {
            set(true);
            return;
          }
          set(false);
          start(() => router.push(`/compare?a=${a}&b=${b}`));
        }}
      >
        {["a", "b"].map((key, i) => (
          <input
            key={key}
            name={key}
            maxLength={120}
            aria-label={`GitHub username ${i + 1}`}
            defaultValue={names[i]}
            placeholder={i ? "Second username" : "First username"}
          />
        ))}
        <Button disabled={pending}>
          {pending ? "Loading systems…" : "Compare"}
        </Button>
      </form>
      {invalid && <p role="alert">Enter two valid GitHub usernames.</p>}
      {pair && (
        <>
          <div className="comparison">
            {pair.map(({ data, error }, i) =>
              data ? (
                <Mini data={data} key={i} />
              ) : (
                <article className="panel" key={i}>
                  <h2>{names[i]}</h2>
                  <p role="alert">{error}</p>
                </article>
              ),
            )}
          </div>
          <CopyButton
            text={`${site}/compare?a=${parseLogin(names[0])}&b=${parseLogin(names[1])}`}
          >
            Copy comparison link
          </CopyButton>
        </>
      )}
    </>
  );
}
