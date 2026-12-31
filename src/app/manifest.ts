import type { MetadataRoute } from "next";
import { description, themeColor } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "StackDux Universe",
    short_name: "StackDux",
    description,
    lang: "en",
    start_url: "/",
    scope: "/",
    display: "standalone",
    theme_color: themeColor,
    background_color: themeColor,
    icons: [192, 512].flatMap((size) =>
      (["any", "maskable"] as const).map((purpose) => ({
        src: `/icon-${size}.png`,
        type: "image/png",
        sizes: `${size}x${size}`,
        purpose,
      })),
    ),
  };
}
