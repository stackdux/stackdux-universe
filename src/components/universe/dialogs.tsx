"use client";
import { useEffect, useState, useRef, type ReactNode } from "react";
import { Check, Copy, Download, Send, X } from "lucide-react";
import { Button, Tool, buttonVariants } from "../ui/button";
import type { Settings, Capture } from "@/features/universe/settings";
import { site } from "@/lib/site";
import { Search } from "../search";
import { motion } from "motion/react";
export function CopyButton({
  text,
  children,
}: {
  text: string;
  children: ReactNode;
}) {
  const [state, set] = useState("");
  return (
    <Button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          set("Copied");
        } catch {
          set("Select and copy the text above");
        }
        window.setTimeout(() => set(""), 2500);
      }}
      variant="outline"
    >
      {state === "Copied" ? <Check size={16} /> : <Copy size={16} />}
      <span aria-live="polite">{state || children}</span>
    </Button>
  );
}
export function Share({ login, path }: { login?: string; path: string }) {
  const [native, setNative] = useState(false);
  const [message, set] = useState("");
  useEffect(() => {
    const raf = requestAnimationFrame(() => setNative(!!navigator.share));
    return () => cancelAnimationFrame(raf);
  }, []);
  const url = site + path,
    markdown = `[![My GitHub Universe](${site}/api/badge/${login})](${url})`;
  return (
    <div className="share">
      <label>
        Public link
        <input readOnly onFocus={(e) => e.target.select()} value={url} />
      </label>
      <div className="flex gap-2 flex-wrap">
        <CopyButton text={url}>Copy link</CopyButton>
        {native && (
          <Button
            variant="outline"
            onClick={async () => {
              try {
                await navigator.share({ url, title: "StackDux Universe" });
              } catch (e) {
                if ((e as Error).name !== "AbortError")
                  set("Sharing unavailable. Copy the link instead.");
              }
            }}
          >
            <Send size={16} />
            Share
          </Button>
        )}
        <a
          className={buttonVariants({ variant: "outline" })}
          href={
            "https://twitter.com/intent/tweet?url=" + encodeURIComponent(url)
          }
          target="_blank"
          rel="noreferrer"
        >
          Post on X
        </a>
      </div>
      {message && <p role="status">{message}</p>}
      {login && (
        <>
          <label>
            GitHub README card
            <textarea
              value={markdown}
              readOnly
              onFocus={(e) => e.target.select()}
            />
          </label>
          <CopyButton text={markdown}>Copy Markdown</CopyButton>
        </>
      )}
    </div>
  );
}
export type Modal =
  "Share universe" | "Find a developer" | "Graphics settings" | "Export image";
export function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      onCancel={close}
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="panel"
      >
        <Tool title="Close dialog" onClick={close}>
          <X />
        </Tool>
        <h2>{title}</h2>
        {children}
      </motion.div>
    </dialog>
  );
}
function Toggle({
  label,
  value,
  change,
}: {
  label: string;
  value: boolean;
  change: (v: boolean) => void;
}) {
  return (
    <label className="toggle">
      {label}
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => change(e.target.checked)}
      />
    </label>
  );
}
function ExportForm({
  capture,
  login,
}: {
  capture: Capture | null;
  login: string;
}) {
  const [width, setWidth] = useState(1920),
    [mark, setMark] = useState(false),
    [user, setUser] = useState(true),
    [busy, setBusy] = useState(false),
    [status, setStatus] = useState("");
  return (
    <>
      <p>
        Save the current camera view without controls or labels. The image stays
        on this device.
      </p>
      <select
        aria-label="Resolution"
        value={width}
        onChange={(e) => setWidth(+e.target.value)}
      >
        <option value={1920}>1920 × 1080</option>
        <option value={3840}>3840 × 2160 · Device dependent</option>
      </select>
      <Toggle label="Include username" value={user} change={setUser} />
      <Toggle
        label="StackDux Universe watermark"
        value={mark}
        change={setMark}
      />
      <Button
        disabled={!capture || busy}
        className="mt-5 w-full"
        onClick={async () => {
          if (!capture) return;
          setBusy(true);
          setStatus("");
          try {
            await capture(width, mark, user ? login : "");
            setStatus("PNG ready. Check your downloads.");
          } catch {
            setStatus(
              "Export failed. Try 1080p or a device with more graphics memory.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <Download size={17} />
        {busy ? "Rendering…" : "Download PNG"}
      </Button>
      <p role="status">{status}</p>
    </>
  );
}
export function ViewerDialog({
  modal,
  close,
  settings,
  update,
  capture,
  login,
  path,
}: {
  modal: Modal;
  close: () => void;
  settings: Settings;
  update: (s: Partial<Settings>) => void;
  capture: Capture | null;
  login: string;
  path: string;
}) {
  return (
    <Dialog title={modal} close={close}>
      {modal === "Find a developer" && <Search compact />}
      {modal === "Share universe" && <Share login={login} path={path} />}
      {modal === "Export image" && (
        <ExportForm login={login} capture={capture} />
      )}
      {modal === "Graphics settings" && (
        <>
          <label>
            Graphics quality
            <select
              value={settings.quality}
              onChange={(e) =>
                update({ quality: e.target.value as Settings["quality"] })
              }
            >
              {["Auto", "Low", "Medium", "High"].map((q) => (
                <option key={q}>{q}</option>
              ))}
            </select>
          </label>
          {(
            [
              ["labels", "Planet labels"],
              ["paths", "Orbital paths"],
              ["background", "Background effects"],
              ["reduced", "Reduce motion"],
              ["paused", "Pause animation"],
            ] as const
          ).map(([k, l]) => (
            <Toggle
              key={k}
              label={l}
              value={settings[k]}
              change={(value) => update({ [k]: value })}
            />
          ))}
        </>
      )}
    </Dialog>
  );
}
