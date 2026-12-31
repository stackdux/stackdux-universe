export const formats = [
  { ratio: "16:9", width: 1920, height: 1080, tag: "full-hd" },
  { ratio: "16:9", width: 2560, height: 1440, tag: "qhd" },
  { ratio: "16:9", width: 3840, height: 2160, tag: "4k" },
  { ratio: "Ultrawide", width: 3440, height: 1440, tag: "ultrawide" },
  { ratio: "9:16", width: 1080, height: 1920, tag: "mobile" },
  { ratio: "9:16", width: 1440, height: 2560, tag: "mobile-qhd" },
  { ratio: "Square", width: 1080, height: 1080, tag: "square" },
  { ratio: "Social", width: 1200, height: 630, tag: "social" },
  { ratio: "Banner", width: 1280, height: 640, tag: "banner" },
];
export type Size = (typeof formats)[number];
export type Artwork = {
  size: Size;
  composition: string;
  planet: number;
  yaw: number;
  pitch: number;
  zoom: number;
  x: number;
  y: number;
  paths: boolean;
  background: boolean;
  labels: boolean;
  watermark: boolean;
  username: string;
  stats: string;
  textSize: number;
  anchor: string;
  format: "PNG" | "JPEG";
  quality: number;
};
export type Capture = {
  supports: (size: Size) => boolean;
  releasePreview: () => void;
  render: (
    options: Artwork,
    canvas: HTMLCanvasElement,
    preview: boolean,
  ) => void;
};
export function downloadName(logins: string[], art: Artwork) {
  const prefix =
    logins.length === 2 ? "stackdux-collision" : "stackdux-universe";
  return `${prefix}-${logins.join("-")}-${art.size.tag}.${art.format === "JPEG" ? "jpg" : "png"}`;
}
export async function saveWallpaper(
  capture: Capture,
  art: Artwork,
  logins: string[],
) {
  const canvas = document.createElement("canvas");
  const type = art.format === "JPEG" ? "image/jpeg" : "image/png";
  try {
    capture.render(art, canvas, false);
    const blob = await new Promise<Blob | null>((done) =>
      canvas.toBlob(done, type, art.quality),
    );
    if (!blob || blob.type !== type) throw Error("Image encoding failed");
    const link = document.createElement("a");
    link.download = downloadName(logins, art);
    link.href = URL.createObjectURL(blob);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  } finally {
    canvas.width = canvas.height = 0;
  }
}
