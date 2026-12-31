import Link from "next/link";
import { ArrowUpRight, ArrowRightLeft } from "lucide-react";
import { buttonVariants } from "./ui/button";
export function GitHub({ size = 20 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
    >
      <path d="M12 .7a11.6 11.6 0 0 0-3.67 22.6c.58.1.8-.25.8-.56v-2.16c-3.24.7-3.93-1.38-3.93-1.38-.53-1.35-1.3-1.7-1.3-1.7-1.06-.73.08-.72.08-.72 1.17.09 1.79 1.21 1.79 1.21 1.04 1.8 2.72 1.28 3.39.97.1-.75.4-1.27.74-1.56-2.58-.3-5.3-1.29-5.3-5.74 0-1.27.46-2.31 1.2-3.12-.12-.3-.52-1.48.12-3.08 0 0 .98-.31 3.2 1.2a11.2 11.2 0 0 1 5.84 0c2.22-1.51 3.2-1.2 3.2-1.2.64 1.6.24 2.78.12 3.08a4.5 4.5 0 0 1 1.2 3.12c0 4.46-2.72 5.44-5.31 5.73.42.36.79 1.06.79 2.14v3.2c0 .32.2.67.8.57A11.6 11.6 0 0 0 12 .7Z" />
    </svg>
  );
}
export function Brand() {
  return (
    <Link href="/" aria-label="StackDux Universe home" className="brand">
      <span aria-hidden="true" />
      <strong>StackDux</strong>
      <span>Universe</span>
    </Link>
  );
}
export function Header() {
  return (
    <header className="site-header wrap">
      <Brand />
      <nav aria-label="Main">
        <Link href="/explore" prefetch={false}>
          Explore
        </Link>
        <Link href="/compare">
          <ArrowRightLeft size={16} />
          Compare
        </Link>
        <Link href="/about">About</Link>
        <a href="https://stackdux.com">
          StackDux <ArrowUpRight size={15} />
        </a>
        <a
          aria-label="StackDux on GitHub"
          href="https://github.com/stackdux"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          <GitHub size={17} />
          <span>GitHub</span>
        </a>
      </nav>
    </header>
  );
}
export function Footer() {
  return (
    <footer className="wrap">
      <Brand />
      <span>
        Built by <a href="https://naminc.dev">naminc</a>
      </span>
      <Link href="/about">About</Link>
      <Link href="/privacy">Privacy</Link>
      <a href="https://stackdux.com" className="inline-flex items-center gap-1">
        StackDux <ArrowUpRight size={14} aria-hidden="true" />
      </a>
      <a aria-label="GitHub" href="https://github.com/stackdux">
        <GitHub size={18} />
      </a>
    </footer>
  );
}
