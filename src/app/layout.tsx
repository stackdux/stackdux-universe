import { site, title, metadata as pageMeta } from "@/lib/site";
import "./globals.css";
export const metadata = {
  metadataBase: new URL(site),
  ...pageMeta(title, "/"),
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
