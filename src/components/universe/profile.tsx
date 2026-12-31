import { cache } from "react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { clientKey, failure, getDataset } from "@/features/github/service";
import type { Kind } from "@/features/github/model";
import { metadata } from "@/lib/site";
import { Viewer } from "./viewer";
import { Problem } from "../problem";
const load = cache(async (name: string, kind: Kind) => {
  try {
    const data = await getDataset(name, kind, clientKey(await headers()));
    return {
      data,
      path: (data.profile.org ? "/org/" : "/u/") + data.profile.login,
    };
  } catch (e) {
    return { error: failure(e) };
  }
});
export async function profileMetadata(name: string, kind: Kind) {
  const result = await load(name, kind);
  if (!result.data)
    return {
      title: "Profile unavailable | StackDux Universe",
      robots: { index: false },
    };
  const login = result.data.profile.login;
  return metadata(
    `${login}'s Universe | StackDux Universe`,
    result.path,
    `Explore @${login}’s public GitHub repositories in an interactive 3D universe.`,
  );
}
export async function ProfilePage({
  name,
  kind,
}: {
  name: string;
  kind: Kind;
}) {
  const { data, path, error } = await load(name, kind);
  if (error) {
    if ([400, 404].includes(error.status)) notFound();
    return (
      <Problem
        heading={error.message}
        details={
          error.retry
            ? `Retry in ${error.retry} seconds.`
            : "Please check back in a moment."
        }
      />
    );
  }
  return <Viewer key={path} data={data} path={path} />;
}
