import fs from "node:fs";
import path from "node:path";

/**
 * Copies the parent repo's bundled gym & restaurant PNG marks into
 * video/public/icons/ and the synthetic demo screenshots from docs/images/
 * into video/public/screens/ (both gitignored), then writes brand-icons.json.
 */
const iconsOut = path.resolve("public/icons");
const screensOut = path.resolve("public/screens");
const dataDir = path.resolve("src/data");
fs.mkdirSync(path.join(iconsOut, "restaurants"), { recursive: true });
fs.mkdirSync(path.join(iconsOut, "gyms"), { recursive: true });
fs.mkdirSync(screensOut, { recursive: true });
fs.mkdirSync(dataDir, { recursive: true });

const icons = [];
for (const group of ["gyms", "restaurants"]) {
  const srcDir = path.resolve("../public/icons", group);
  for (const file of fs.readdirSync(srcDir).sort()) {
    if (!file.endsWith(".png")) continue;
    fs.copyFileSync(path.join(srcDir, file), path.join(iconsOut, group, file));
    icons.push({
      group,
      src: `icons/${group}/${file}`,
      name: file.replace(/\.png$/, ""),
    });
  }
}

fs.writeFileSync(
  path.join(dataDir, "brand-icons.json"),
  JSON.stringify(icons, null, 2) + "\n",
);

const screensDir = path.resolve("../docs/images");
let screenCount = 0;
if (fs.existsSync(screensDir)) {
  for (const file of fs.readdirSync(screensDir).sort()) {
    if (!file.endsWith(".png")) continue;
    fs.copyFileSync(path.join(screensDir, file), path.join(screensOut, file));
    screenCount += 1;
  }
}

console.log(
  `synced ${icons.length} brand PNGs and ${screenCount} demo screens`,
);
