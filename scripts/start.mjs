import { cpSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const root = resolve(".next/standalone");
cpSync("public", resolve(root, "public"), { recursive: true });
cpSync(".next/static", resolve(root, ".next/static"), { recursive: true });
process.env.HOSTNAME = process.env.BIND_HOST || "127.0.0.1";
await import(pathToFileURL(resolve(root, "server.js")).href);
