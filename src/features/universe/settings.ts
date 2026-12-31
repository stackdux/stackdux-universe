import { z } from "zod";
import { useEffect, useState } from "react";
export const settingsSchema = z.object({
  quality: z.enum(["Auto", "Low", "Medium", "High"]),
  paths: z.boolean(),
  labels: z.boolean(),
  background: z.boolean(),
  reduced: z.boolean(),
  paused: z.boolean(),
});
export type Settings = z.infer<typeof settingsSchema>;
export const defaults: Settings = {
  quality: "Auto",
  paths: true,
  labels: true,
  background: true,
  reduced: false,
  paused: false,
};
export function useSettings() {
  const [settings, set] = useState(defaults);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const init = () => {
      let value = defaults;
      try {
        value =
          settingsSchema.safeParse(
            JSON.parse(localStorage.getItem("stackdux.graphics") || "null"),
          ).data ?? defaults;
      } catch {}
      set({ ...value, reduced: media.matches || value.reduced });
    };
    init();
    media.addEventListener("change", init);
    return () => media.removeEventListener("change", init);
  }, []);
  function update(changes: Partial<Settings>) {
    const next = { ...settings, ...changes };
    set(next);
    try {
      localStorage.setItem("stackdux.graphics", JSON.stringify(next));
    } catch {}
  }
  return [settings, update] as const;
}
export type Mode = "System" | "Free exploration" | "Cinematic" | "Planet focus";
export type Capture = (
  width: number,
  watermark: boolean,
  user: string,
) => Promise<void>;
