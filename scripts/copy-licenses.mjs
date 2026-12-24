import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("..", import.meta.url));
const outputDirectory = resolve(projectRoot, "dist/licenses");
mkdirSync(outputDirectory, { recursive: true });

const licenses = [
  ["LICENSE", "article-reader.LICENSE"],
  ["node_modules/webxtract/LICENSE", "webxtract.LICENSE"],
  [
    "node_modules/webxtract/THIRD_PARTY_LICENSES.txt",
    "webxtract-third-party.txt",
  ],
  ["src/vendor/github-markdown-css.LICENSE", "github-markdown-css.LICENSE"],
];

for (const [source, filename] of licenses) {
  const sourcePath = resolve(projectRoot, source);
  const destinationPath = resolve(outputDirectory, filename);
  mkdirSync(dirname(destinationPath), { recursive: true });
  copyFileSync(sourcePath, destinationPath);
}
