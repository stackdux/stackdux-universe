export const site = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://stackdux.dev"
).replace(/\/$/, "");
export const title = "StackDux Universe — Turn Your GitHub Into a Universe";
export const description =
  "Transform your GitHub profile into an interactive 3D universe. Explore repositories as planets, discover your coding journey, and share your developer cosmos.";
export function metadata(pageTitle: string, path: string, desc = description) {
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
      images: ["/og.png"],
    },
    twitter: {
      card: "summary_large_image" as const,
      title: pageTitle,
      description: desc,
      images: ["/og.png"],
    },
  };
}
