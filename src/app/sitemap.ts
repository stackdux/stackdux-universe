import { site } from "@/lib/site";
export default function sitemap() {
  return ["/", "/about", "/privacy", "/compare", "/explore"].map((path) => ({
    url: site + path,
  }));
}
