import { Thumbnail } from "@/components/universe/thumbnail";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Heart } from "lucide-react";
import type { Profile } from "@/features/github/model";
import { Tool } from "@/components/ui/button";
type Summary = {
  profile: Profile;
  starSeed: number;
  languages: string[];
  planets: { radius: number; color: string; orbit: number; angle: number }[];
};
export type Library = { favorites: string[]; favorite: (name: string) => void };
export function Preview({
  name,
  library,
  map = false,
}: {
  name: string;
  library: Library;
  map?: boolean;
}) {
  const container = useRef<HTMLElement>(null);
  const [data, show] = useState<Summary>(),
    [error, report] = useState(""),
    [attempt, retry] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        fetch("/api/github/preview/" + name, { signal: abort.signal })
          .then(async (res) => {
            const result = await res.json();
            if (!res.ok) throw Error(result.error || "Could not load profile.");
            if (!abort.signal.aborted) show(result);
          })
          .catch((e) => {
            if (!abort.signal.aborted) report(e.message);
          });
      },
      { rootMargin: "100px" },
    );
    observer.observe(container.current!);
    return () => {
      abort.abort();
      observer.disconnect();
    };
  }, [name, attempt]);
  const login = data?.profile.login ?? name;
  const saved = library.favorites.includes(login);
  return (
    <article ref={container} className="discovery-card">
      {data ? (
        <>
          <Thumbnail data={data} />
          <div className="card-copy">
            <div className="identity">
              {data.profile.avatar && (
                <Image
                  src={data.profile.avatar}
                  alt=""
                  width={36}
                  height={36}
                  unoptimized
                  referrerPolicy="no-referrer"
                />
              )}
              <h2>@{login}</h2>
            </div>
            <p>
              {data.profile.publicRepos.toLocaleString("en-US")} public repos
            </p>
            <p>
              {data.languages.join(" · ") || "No primary languages available"}
            </p>
            <Link
              href={
                (data.profile.org ? "/org/" : "/u/") +
                login +
                (map ? "?from=map" : "")
              }
              prefetch={false}
              aria-label={"Explore universe of " + login}
            >
              Explore universe <ArrowUpRight size={16} />
            </Link>
          </div>
        </>
      ) : (
        <div className="loading-card">
          <strong>@{login}</strong>
          {error ? (
            <>
              <p role="alert">{error}</p>
              <button
                onClick={() => {
                  report("");
                  retry(attempt + 1);
                }}
              >
                Try again
              </button>
            </>
          ) : (
            <p role="status">Loading universe…</p>
          )}
        </div>
      )}
      {(!!data || saved) && (
        <Tool
          aria-pressed={saved}
          title={(saved ? "Remove favorite " : "Favorite ") + login}
          onClick={() => library.favorite(login)}
        >
          <Heart fill={saved ? "currentColor" : "none"} />
        </Tool>
      )}
    </article>
  );
}
