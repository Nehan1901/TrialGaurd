// Only anonymous shells with a matching build-time digest may be cached.
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";

const build = (await readFile(".next/BUILD_ID", "utf8")).trim();
const pages = ["", "/add", "/settings", "/subscriptions", "/subscriptions/file"];
const routes = [...pages.map(path => path || "/"), ...pages.map(path => "/demo" + path)];
const integrity = {};
for (const route of routes) {
  const file = route === "/" ? "/index" : route;
  const html = await readFile(".next/server/app" + file + ".html");
  integrity[route] = "sha256-" + createHash("sha256").update(html).digest("base64");
}

const chunks = (await readdir(".next/static", { recursive: true }))
  .filter(path => /\.(?:js|css|woff2)$/.test(path)).map(path => "/_next/static/" + path);
const fonts = (await readdir("public/fonts", { recursive: true }))
  .filter(path => path.endsWith(".woff2")).map(path => "/fonts/" + path);
const assets = [...chunks, ...fonts, "/trialguard.svg", "/icon-192.png", "/icon-512.png", "/manifest.webmanifest"];
const template = await readFile("scripts/worker.template.js", "utf8");
const constants = { CACHE: "trialguard-shell-" + build, ROUTES: routes, ASSETS: assets, INTEGRITY: integrity };
await writeFile("public/sw.js", Object.entries(constants)
  .map(([key, value]) => "const " + key + "=" + JSON.stringify(value) + ";").join("\n") + "\n" + template);
