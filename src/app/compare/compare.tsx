"use client";
import { useState, useTransition } from "react";
import { Collision } from "./collision";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { Stats } from "@/components/universe/panels";

import { Button } from "@/components/ui/button";

import { parseLogin, type Dataset } from "@/features/github/model";
function Mini({ data }: { data: Dataset }) {
  return (
    <article className="panel">
      <Stats data={data} compare />
      {!data.repos.length && <p>No repositories to display.</p>}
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
  initial,
  pair,
}: {
  names: string[];
  initial: string;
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
      {pair?.[0].data && pair[1].data ? (
        <Collision left={pair[0].data} right={pair[1].data} initial={initial} />
      ) : (
        pair && (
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
          </>
        )
      )}
    </>
  );
}
