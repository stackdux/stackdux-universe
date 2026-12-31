import * as T from "three";
import { compose, drawText } from "./composition";
import type { Capture } from "./wallpaper";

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
  return {
    supports,
    render(art, canvas, preview) {
      if (!supports(art.size)) throw Error("Unsupported resolution");
      const scale = preview
        ? Math.min(1, 1024 / Math.max(art.size.width, art.size.height))
        : 1;
      const width = Math.round(art.size.width * scale),
        height = Math.round(art.size.height * scale);
      const paint = canvas.getContext("2d");
      if (!paint) throw Error("Canvas unavailable");
      const previous = gl.getRenderTarget();
      const target = new T.WebGLRenderTarget(width, height, {
        colorSpace: T.SRGBColorSpace,
      });
      const sky = scene.background;
      const hidden: T.Object3D[] = [];
      const rotations = new Map<T.Object3D, T.Quaternion>();
      const minimal = art.composition === "Minimal";
      let texture: T.Texture | undefined;
      try {
        scene.updateMatrixWorld();
        const view = compose(scene, camera, art, orbitTarget());
        if (!art.background || minimal)
          scene.background = new T.Color("#050716");
        else if (sky instanceof T.Texture) {
          texture = sky.clone();
          texture.repeat.set(
            Math.min(1, view.aspect / 1.6),
            Math.min(1, 1.6 / view.aspect),
          );
          texture.offset.set(
            (1 - texture.repeat.x) * 0.74,
            (1 - texture.repeat.y) * 0.5,
          );
          texture.needsUpdate = true;
          scene.background = texture;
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
        const pixels = new Uint8Array(width * height * 4);
        gl.readRenderTargetPixels(target, 0, 0, width, height, pixels);
        if (
          ctx.isContextLost() ||
          ctx.getError() !== ctx.NO_ERROR ||
          !pixels.some((v) => v)
        )
          throw Error("GPU readback failed");
        canvas.width = width;
        canvas.height = height;
        const image = paint.createImageData(width, height);
        for (let i = 0; i < height; i++)
          image.data.set(
            pixels.subarray(4 * i * width, 4 * (i + 1) * width),
            (height - i - 1) * 4 * width,
          );
        paint.putImageData(image, 0, 0);
        drawText(paint, scene, view, art);
      } finally {
        scene.background = sky;
        hidden.forEach((o) => (o.visible = true));
        rotations.forEach((rotation, o) => o.quaternion.copy(rotation));
        gl.setRenderTarget(previous);
        target.dispose();
        texture?.dispose();
      }
    },
  };
}
