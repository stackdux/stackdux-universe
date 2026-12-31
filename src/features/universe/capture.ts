import * as T from "three";
export async function capture(
  gl: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  width: number,
  watermark: boolean,
  user: string,
) {
  const ctx = gl.getContext(),
    height = (width * 9) / 16;
  const max = Math.min(
    gl.capabilities.maxTextureSize,
    ctx.getParameter(ctx.MAX_RENDERBUFFER_SIZE),
  );
  if (ctx.isContextLost() || width > max || ![1920, 3840].includes(width))
    throw Error("Resolution unavailable");
  const output = document.createElement("canvas");
  output.width = width;
  output.height = height;
  const paint = output.getContext("2d");
  if (!paint) throw Error("Insufficient memory");
  const target = new T.WebGLRenderTarget(width, height, {
    colorSpace: T.SRGBColorSpace,
  });
  const previous = gl.getRenderTarget();
  const view = camera.clone();
  view.clearViewOffset();
  view.aspect = width / height;
  view.updateProjectionMatrix();
  try {
    const pixels = new Uint8Array(width * height * 4);
    gl.setRenderTarget(target);
    gl.render(scene, view);
    gl.readRenderTargetPixels(target, 0, 0, width, height, pixels);
    if (
      ctx.isContextLost() ||
      ctx.getError() !== ctx.NO_ERROR ||
      !pixels.some((x) => x)
    )
      throw Error("GPU readback failed");
    const image = paint.createImageData(width, height);
    for (let i = 0; i < height; i++)
      image.data.set(
        pixels.subarray(4 * i * width, 4 * (i + 1) * width),
        (height - i - 1) * 4 * width,
      );
    paint.putImageData(image, 0, 0);
  } finally {
    gl.setRenderTarget(previous);
    target.dispose();
  }
  paint.fillStyle = "white";
  paint.font = `600 ${width / 60}px sans-serif`;
  paint.shadowColor = "#000";
  paint.shadowBlur = 12;
  if (user) paint.fillText("@" + user, width * 0.04, height * 0.93);
  if (watermark) {
    paint.textAlign = "right";
    paint.fillText("StackDux Universe", width * 0.96, height * 0.93);
  }
  const blob = await new Promise<Blob | null>((done) =>
    output.toBlob(done, "image/png"),
  );
  if (!blob) throw Error("PNG encoding failed");
  const link = document.createElement("a");
  link.download = (user || "stackdux") + "-universe.png";
  link.href = URL.createObjectURL(blob);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
