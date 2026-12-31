import * as T from "three";
import { compose, drawText } from "./composition";
import type { Capture, Artwork } from "./wallpaper";

// WebGL reads bottom-up. Swap scanlines in ImageData's own storage.
export function flipRows(data: Uint8Array, row: Uint8Array) {
  const stride = row.length;
  for (
    let top = 0, bottom = data.length - stride;
    top < bottom;
    top += stride, bottom -= stride
  ) {
    row.set(data.subarray(top, top + stride));
    data.copyWithin(top, bottom, bottom + stride);
    data.set(row, bottom);
  }
}

function allocate(
  paint: CanvasRenderingContext2D,
  width: number,
  height: number,
) {
  const image = paint.createImageData(width, height);
  return {
    target: new T.WebGLRenderTarget(width, height, {
      colorSpace: T.SRGBColorSpace,
    }),
    image,
    pixels: new Uint8Array(image.data.buffer),
    row: new Uint8Array(width * 4),
    key: "",
    view: null as T.PerspectiveCamera | null,
  };
}

// Changes to typography, guides and encoding do not affect the GPU pass.
function sceneKey(a: Artwork) {
  return [
    a.size.tag,
    a.composition,
    a.planet,
    a.yaw,
    a.pitch,
    a.zoom,
    a.x,
    a.y,
    a.paths,
    a.background,
  ].join("|");
}

export function createCapture(
  gl: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  orbitTarget: () => T.Vector3 | undefined,
): Capture {
  const ctx = gl.getContext();
  const max = Math.min(
    gl.capabilities.maxTextureSize,
    ctx.getParameter(ctx.MAX_RENDERBUFFER_SIZE),
  );
  const viewport = ctx.getParameter(ctx.MAX_VIEWPORT_DIMS);
  // Color, depth, GPU readback, ImageData and browser encoding can coexist.
  const memory = (navigator as Navigator & { deviceMemory?: number })
    .deviceMemory;
  const budget = memory ? (memory * 1024 ** 3) / 10 : Infinity;
  const supports: Capture["supports"] = ({ width, height }) =>
    !ctx.isContextLost() &&
    width * height * 24 <= budget &&
    Math.max(width, height) <= max &&
    width <= viewport[0] &&
    height <= viewport[1];
  let cache: ReturnType<typeof allocate> | undefined;
  function releasePreview() {
    cache?.target.dispose();
    cache = undefined;
  }
  return {
    supports,
    releasePreview,
    render(art, canvas, preview) {
      if (!supports(art.size)) throw Error("Unsupported resolution");
      const scale = preview
        ? Math.min(1, 1024 / Math.max(art.size.width, art.size.height))
        : 1;
      const width = Math.round(art.size.width * scale),
        height = Math.round(art.size.height * scale);
      const paint = canvas.getContext("2d");
      if (!paint) throw Error("Canvas unavailable");
      if (
        !preview ||
        cache?.image.width !== width ||
        cache?.image.height !== height
      )
        releasePreview();
      const frame = cache ?? allocate(paint, width, height);
      const { target, image, pixels, row } = frame;
      if (preview) cache = frame;
      const key = sceneKey(art);
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      if (preview && frame.view && key === frame.key) {
        paint.putImageData(image, 0, 0);
        drawText(paint, scene, frame.view, art);
        return;
      }
      frame.view = null;
      const previous = gl.getRenderTarget();
      const sky = scene.background;
      const hidden: T.Object3D[] = [];
      const rotations = new Map<T.Object3D, T.Quaternion>();
      const minimal = art.composition === "Minimal";
      const uv =
        sky instanceof T.Texture
          ? { repeat: sky.repeat.clone(), offset: sky.offset.clone() }
          : null;
      try {
        scene.updateMatrixWorld();
        const view = compose(scene, camera, art, orbitTarget());
        if (!art.background || minimal)
          scene.background = new T.Color("#050716");
        else if (sky instanceof T.Texture) {
          sky.repeat.set(
            Math.min(1, view.aspect / 1.6),
            Math.min(1, 1.6 / view.aspect),
          );
          sky.offset.set((1 - sky.repeat.x) * 0.74, (1 - sky.repeat.y) * 0.5);
          sky.updateMatrix();
        }
        scene.traverseVisible((o) => {
          if (o.name === "corona") {
            rotations.set(o, o.quaternion.clone());
            o.quaternion.copy(view.quaternion);
          }
          if (
            (o.userData.studioOnly &&
              o.name === "cluster" &&
              ["Current view", "Planet Portrait", "Central Star"].includes(
                art.composition,
              )) ||
            (minimal && ["sun", "sky", "orbits", "stream"].includes(o.name)) ||
            (!art.paths && o.name === "orbits") ||
            (!art.background && o.name === "sky")
          )
            hidden.push(o);
        });
        hidden.forEach((o) => (o.visible = false));
        gl.setRenderTarget(target);
        if (
          ctx.checkFramebufferStatus(ctx.FRAMEBUFFER) !==
          ctx.FRAMEBUFFER_COMPLETE
        )
          throw Error("Framebuffer unavailable");
        gl.render(scene, view);
        gl.readRenderTargetPixels(target, 0, 0, width, height, pixels);
        if (
          ctx.isContextLost() ||
          ctx.getError() !== ctx.NO_ERROR ||
          !pixels.some((v) => v)
        )
          throw Error("GPU readback failed");
        flipRows(pixels, row);
        if (preview) {
          frame.key = key;
          frame.view = view;
        }
        paint.putImageData(image, 0, 0);
        drawText(paint, scene, view, art);
      } finally {
        scene.background = sky;
        hidden.forEach((o) => (o.visible = true));
        rotations.forEach((rotation, o) => o.quaternion.copy(rotation));
        gl.setRenderTarget(previous);
        if (sky instanceof T.Texture && uv) {
          sky.repeat.copy(uv.repeat);
          sky.offset.copy(uv.offset);
          sky.updateMatrix();
        }
        if (!preview) target.dispose();
        else if (!frame.view) releasePreview();
      }
    },
  };
}
