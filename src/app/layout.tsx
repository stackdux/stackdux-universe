import type { Metadata, Viewport } from "next";
import { site, title, themeColor, metadata as pageMeta } from "@/lib/site";
import "./globals.css";
export const viewport: Viewport = { themeColor, colorScheme: "dark" };
export const metadata: Metadata = {
  metadataBase: new URL(site),
  applicationName: "StackDux Universe",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48", type: "image/x-icon" },
      { url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
      { url: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
    apple: {
      url: "/apple-touch-icon.png",
      sizes: "180x180",
      type: "image/png",
    },
  },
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
