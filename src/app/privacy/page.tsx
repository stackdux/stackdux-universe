import { metadata as meta } from "@/lib/site";
import { Header, Footer } from "@/components/layout";
export const metadata = meta(
  "Privacy | StackDux Universe",
  "/privacy",
  "How public GitHub data, device preferences and shared URLs are handled.",
);
export default function Privacy() {
  return (
    <>
      <Header />
      <main className="wrap editorial prose">
        <h1>Privacy</h1>
        <h2>Public profiles</h2>
        <p>
          When you explore, open a universe, compare profiles or request a
          README card, our server receives the username in the URL. It queries
          GitHub for public profile and repository data. No sign-in, OAuth
          access or private repository permissions are required. We use no
          database or analytics trackers.
        </p>
        <p>
          Your browser may load profile pictures directly from GitHub. GitHub
          receives your IP address and browser information when it serves an
          avatar. Its{" "}
          <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">
            privacy statement
          </a>{" "}
          applies.
        </p>
        <h2>Temporary processing</h2>
        <p>
          Each running server caches public results and preview samples in
          memory for 12 minutes, or one minute for incomplete results. Expired
          entries may remain in memory until replaced or evicted. Public badges
          may also be cached for 10 minutes by browsers or intermediaries.
        </p>
        <p>
          We use short-lived counters keyed by the network address supplied by
          the proxy to limit requests. Counters reset after one minute and old
          keys are replaced as the store fills. Hosting providers and proxies
          may keep access logs including IP addresses and requested URLs under
          their own policies.
        </p>
        <h2>On this device</h2>
        <p>
          Graphics preferences, favorites and up to 24 recent profiles are kept
          in local storage on this device. Use Clear history in Explore to
          remove recent profiles or clear site data to remove everything.
          Wallpaper Studio creates PNG and JPEG files locally without uploading
          images. Shared links and README cards include public usernames.
          Sharing services receive the content you choose to send.
        </p>
        <p>
          Questions? Contact <a href="https://naminc.dev">naminc</a>.
        </p>
      </main>
      <Footer />
    </>
  );
}
