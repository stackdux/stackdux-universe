export const site = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://stackdux.dev"
).replace(/\/$/, "");
export const title = "StackDux Universe — Turn Your GitHub Into a Universe";
export const themeColor = "#040610";
export const description =
  "Transform your GitHub profile into an interactive 3D universe. Explore repositories as planets, discover your coding journey, and share your developer cosmos.";
export function universeMetadata(
  login: string,
  path: string,
  evolution: boolean,
) {
  return evolution
    ? metadata(
        `${login}'s Universe Evolution | StackDux Universe`,
        path + "?mode=evolution",
        `Travel through @${login}’s coding history by creation date of today’s public repositories.`,
        `/share/evolution/${login}`,
      )
    : metadata(
        `${login}'s Universe | StackDux Universe`,
        path,
        `Explore @${login}’s public GitHub repositories in an interactive 3D universe.`,
        `/share/universe/${login}`,
      );
}
export function metadata(
  pageTitle: string,
  path: string,
  desc = description,
  image = "/og.png",
) {
  const images = [
    {
      url: image,
      width: 1200,
      height: 630,
      type: "image/png",
      alt: image === "/og.png" ? title : pageTitle,
    },
  ];
  return {
    title: pageTitle,
    description: desc,
    alternates: { canonical: path },
    openGraph: {
      title: pageTitle,
      description: desc,
      url: path,
      siteName: "StackDux Universe",
      type: "website" as const,
      images,
    },
    twitter: {
      card: "summary_large_image" as const,
      title: pageTitle,
      description: desc,
      images,
    },
  };
}
