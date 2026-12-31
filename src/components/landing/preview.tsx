"use client";
import dynamic from "next/dynamic";
import { useCallback, useState, useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Tool } from "../ui/button";
import { Guard } from "@/features/universe/guard";
const Orrery = dynamic(() => import("./orrery"), { ssr: false });
export function Preview() {
  const reduced = useReducedMotion();
  const [paused, pause] = useState<boolean | null>(null),
    [variant, set] = useState(0),
    [fallback, hide] = useState(false);
  const [visible, show] = useState(true);
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      show(entry.isIntersecting),
    );
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, []);
  const stop = paused ?? !!reduced;
  const fail = useCallback(() => hide(true), []);
  return (
    <>
      <div ref={stage} className="orrery" aria-hidden="true">
        {fallback ? (
          <div className="fallback-orb" />
        ) : (
          <Guard fail={fail}>
            <Orrery paused={stop || !visible} variant={variant} fail={fail} />
          </Guard>
        )}
      </div>
      {!fallback && (
        <div className="preview-controls">
          <span className="sequence" aria-live="polite">
            0{variant + 1} <i /> <span>03</span>
          </span>
          <Tool title="Previous planet" onClick={() => set((variant + 2) % 3)}>
            <ChevronLeft />
          </Tool>
          <Tool title="Next planet" onClick={() => set((variant + 1) % 3)}>
            <ChevronRight />
          </Tool>
          <Tool
            title={stop ? "Play preview" : "Pause preview"}
            onClick={() => pause(!stop)}
          >
            {stop ? <Play /> : <Pause />}
          </Tool>
        </div>
      )}
    </>
  );
}
