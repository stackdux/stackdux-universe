import { Header, Footer } from "@/components/layout";
import { Preview } from "@/components/landing/preview";
import { Search } from "@/components/search";
import { ArrowDown, Orbit, Scan, Share2, ArrowUpRight } from "lucide-react";
import { description, site } from "@/lib/site";
import Link from "next/link";
export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: "StackDux Universe",
            url: site,
            description,
            applicationCategory: "MultimediaApplication",
            operatingSystem: "Web",
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          }).replaceAll("<", "\\u003c"),
        }}
      />
      <main>
        <section className="hero" id="launch">
          <Header />
          <Preview />
          <div className="wrap hero-center">
            <div className="intro">
              <h1>
                Every developer
                <br />
                has a <em>universe.</em>
              </h1>
              <p>
                Transform your GitHub profile into an interactive universe.
                Explore your repositories as planets and discover the cosmos
                you’ve built with code.
              </p>
              <Search />
            </div>
          </div>
          <a className="scroll-cue" href="#how">
            <ArrowDown size={16} />
            Scroll to explore
          </a>
        </section>
        <section className="wrap details" id="how">
          <span className="eyebrow">How it works</span>
          <h2>From code to cosmos.</h2>
          <div className="steps">
            <article>
              <Scan />
              <h3>Enter your username</h3>
              <p>
                Start with a public GitHub profile or organization. No sign-in,
                no subscription.
              </p>
            </article>
            <article>
              <Orbit />
              <h3>Explore your system</h3>
              <p>
                Discover planets shaped by repository size, language and
                activity. Fly in for a closer look.
              </p>
              <Link href="/about">
                See the mapping <ArrowUpRight />
              </Link>
            </article>
            <article>
              <Share2 />
              <h3>Share a view</h3>
              <p>
                Export a snapshot, add a card to your README or explore two
                systems side by side.
              </p>
              <Link href="/compare">
                Compare universes <ArrowUpRight />
              </Link>
            </article>
          </div>
        </section>
        <section className="end-cta">
          <h2>Discover your universe.</h2>
          <a href="#launch">
            Start exploring <ArrowUpRight size={18} />
          </a>
        </section>
      </main>
      <Footer />
    </>
  );
}
