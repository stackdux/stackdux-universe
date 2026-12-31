"use client";
import {
  Component,
  useEffect,
  useState,
  type RefObject,
  type ReactNode,
} from "react";

class Boundary extends Component<
  { children: ReactNode; fail: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.fail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
export function Guard({
  children,
  fail,
}: {
  children: ReactNode;
  fail: () => void;
}) {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2");
    if (!gl) {
      fail();
      return;
    }
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    const id = requestAnimationFrame(() => setEnabled(true));
    return () => cancelAnimationFrame(id);
  }, [fail]);
  return <Boundary fail={fail}>{enabled && children}</Boundary>;
}
export function useActive(surface?: RefObject<HTMLElement | null>) {
  const [active, set] = useState(true);
  useEffect(() => {
    let visible = true;
    const listen = () => set(visible && !document.hidden);
    const element = surface?.current;
    const observer =
      element &&
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        listen();
      });
    if (element) observer?.observe(element);
    listen();
    document.addEventListener("visibilitychange", listen);
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", listen);
    };
  }, [surface]);
  return active;
}
