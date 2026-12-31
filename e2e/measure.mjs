// Run after pnpm build. The local server can only see the Playwright GitHub fixture.
import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";

const port = "3192";
const baseURL = "http://127.0.0.1:" + port;
const server = spawn(
  process.execPath,
  ["--import", "./e2e/mock-github.mjs", "scripts/start.mjs"],
  {
    env: {
      ...process.env,
      PORT: port,
      BIND_HOST: "127.0.0.1",
      GITHUB_TOKEN: "",
    },
    windowsHide: true,
    stdio: ["ignore", "pipe", "inherit"],
  },
);
let browser;
try {
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(Error("Local fixture server startup timed out")),
      30000,
    );
    server.stdout.on("data", (chunk) => {
      if (chunk.toString().includes("Ready")) {
        clearTimeout(timeout);
        resolve();
      }
    });
    server.on("error", reject);
    server.on("exit", () => {
      clearTimeout(timeout);
      reject(Error("Fixture server exited"));
    });
  });
  browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  const page = await browser.newPage({
    baseURL,
    viewport: { width: 1280, height: 800 },
  });
  const routes = [
    "/u/empty",
    "/u/small",
    "/u/medium",
    "/u/large",
    "/u/giant",
    "/u/giant?mode=evolution&year=2026",
    "/compare?a=giant&b=massive&mode=collision",
  ];
  for (const route of routes) {
    await page.goto(route);
    await page.locator("canvas").waitFor();
    await page.waitForTimeout(9000);
    const stats = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const start = performance.now();
          let n = 0;
          function sample() {
            const elapsed = performance.now() - start;
            n++;
            if (elapsed < 4000) {
              requestAnimationFrame(sample);
              return;
            }
            const canvas = document.querySelector("canvas");
            const gl = canvas.getContext("webgl2"),
              info = gl.getExtension("WEBGL_debug_renderer_info");
            resolve({
              canvases: document.querySelectorAll("canvas").length,
              buffer: [canvas.width, canvas.height],
              fps: Number(((1000 * n) / elapsed).toFixed(1)),
              renderer: info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
            });
          }
          requestAnimationFrame(sample);
        }),
    );
    console.log(route, JSON.stringify(stats));
  }
} finally {
  await browser?.close();
  server.kill();
}
