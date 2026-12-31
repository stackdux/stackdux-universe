import * as T from "three";
import type { Artwork } from "./wallpaper";

// Use the same normalized framing for both the editor and the final render.
export function compose(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  art: Artwork,
  orbitTarget?: T.Vector3,
) {
  const view = camera.clone(),
    aspect = art.size.width / art.size.height;
  view.clearViewOffset();
  view.aspect = aspect;
  const target = new T.Vector3();
  const planet = scene.getObjectByName("planet-" + art.planet);
  const current = art.composition === "Current view";
  const bounds = new T.Box3();
  scene.traverseVisible((o) => {
    if (o.userData.planet || o.name === "sun" || o.name === "cluster") {
      const point = o.getWorldPosition(new T.Vector3());
      const r =
        o.name === "cluster" ? 21 : o.getWorldScale(new T.Vector3()).x * 1.5;
      bounds.expandByPoint(point.clone().addScalar(r));
      bounds.expandByPoint(point.subScalar(r));
    }
  });
  const extent = bounds.getSize(new T.Vector3());
  const scale = Math.tan(T.MathUtils.degToRad(view.fov / 2));
  let distance =
    (Math.max(5, extent.x / aspect, extent.z, extent.y) * 0.68) / scale;
  if (art.composition === "Planet Portrait" && planet) {
    planet.getWorldPosition(target);
    distance =
      (planet.getWorldScale(new T.Vector3()).x * 4.9) / Math.min(1, aspect);
  } else if (art.composition === "Central Star") {
    distance = 8 / Math.min(1, aspect);
  } else if (!current) {
    bounds.getCenter(target);
  }
  if (current) {
    if (orbitTarget) target.copy(orbitTarget);
    else
      camera
        .getWorldDirection(target)
        .multiplyScalar(camera.position.length() || 1)
        .add(camera.position);
    distance = target.distanceTo(view.position);
  }
  const polar = current
    ? new T.Spherical().setFromVector3(view.position.clone().sub(target))
    : new T.Spherical(
        distance,
        art.composition === "Cinematic" ? 1.28 : 0.8,
        0,
      );
  polar.theta += art.yaw;
  polar.phi = T.MathUtils.clamp(polar.phi + art.pitch, 0.06, Math.PI - 0.06);
  view.position.setFromSpherical(polar).add(target);
  view.lookAt(target);
  view.far = Math.max(view.far, polar.radius + 170);
  view.zoom = art.zoom;
  view.setViewOffset(
    art.size.width,
    art.size.height,
    art.x * art.size.width,
    art.y * art.size.height,
    art.size.width,
    art.size.height,
  );
  view.updateProjectionMatrix();
  view.updateMatrixWorld();
  return view;
}

export function drawText(
  paint: CanvasRenderingContext2D,
  scene: T.Scene,
  view: T.PerspectiveCamera,
  art: Artwork,
) {
  const { width: w, height: h } = paint.canvas;
  const unit = Math.min(w, h);
  paint.shadowColor = "#030613";
  paint.shadowBlur = unit * 0.008;
  if (art.labels) {
    const occupied: { x: number; y: number; half: number }[] = [];
    paint.font = `500 ${unit * 0.018}px sans-serif`;
    paint.textAlign = "center";
    paint.fillStyle = "#e1e8ff";
    scene.traverseVisible((o) => {
      if (!o.userData.planet) return;
      const v = o
        .getWorldPosition(new T.Vector3())
        .applyMatrix4(view.matrixWorldInverse);
      const r =
        (-o.getWorldScale(new T.Vector3()).x *
          h *
          view.projectionMatrix.elements[5]) /
        (2 * v.z);
      v.applyMatrix4(view.projectionMatrix);
      const x = ((v.x + 1) * w) / 2,
        y = ((1 - v.y) * h) / 2 + r + unit * 0.025;
      const name = String(o.userData.planet),
        half = paint.measureText(name).width / 2;
      if (
        Math.abs(v.z) > 1 ||
        x < half ||
        x > w - half ||
        y > h * 0.96 ||
        y < unit * 0.025 ||
        occupied.some(
          (p) =>
            Math.abs(x - p.x) < half + p.half &&
            Math.abs(y - p.y) < unit * 0.024,
        )
      )
        return;
      occupied.push({ x, y, half });
      paint.fillText(name, x, y);
    });
  }
  const x = art.anchor.endsWith("center") ? w / 2 : w * 0.055;
  const size = unit * 0.044 * art.textSize;
  const y = art.anchor.startsWith("Top")
    ? h * 0.07 + size
    : h * 0.9 - (art.stats ? size * 0.85 : 0);
  paint.textAlign = x === w / 2 ? "center" : "left";
  if (art.username) {
    paint.font = `600 ${size}px sans-serif`;
    paint.fillStyle = "#fafaff";
    paint.fillText(art.username, x, y, w * 0.88);
  }
  if (art.stats) {
    paint.font = `500 ${size * 0.53}px sans-serif`;
    paint.fillStyle = "#ccd9ff";
    paint.fillText(
      art.stats,
      x,
      y + (art.username ? size * 0.94 : 0),
      w * 0.88,
    );
  }
  if (art.watermark) {
    paint.font = `500 ${unit * 0.018}px sans-serif`;
    paint.fillStyle = "rgba(230,236,255,.72)";
    paint.textAlign = "right";
    paint.fillText("StackDux Universe", w * 0.958, h * 0.961);
  }
}
