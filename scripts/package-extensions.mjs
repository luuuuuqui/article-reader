import { cpSync, copyFileSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("..", import.meta.url));
const buildDirectory = resolve(projectRoot, "build/extension");
const distributionDirectory = resolve(projectRoot, "dist");

const packages = [
  ["chromium", "public/manifest.json"],
  ["firefox", "manifests/firefox.json"],
];

rmSync(distributionDirectory, { recursive: true, force: true });

for (const [browser, manifest] of packages) {
  const packageDirectory = resolve(distributionDirectory, browser);
  cpSync(buildDirectory, packageDirectory, { recursive: true });
  copyFileSync(
    resolve(projectRoot, manifest),
    resolve(packageDirectory, "manifest.json"),
  );
}
