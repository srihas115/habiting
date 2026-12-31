import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

/**
 * Usage:
 *   node scripts/render.mjs out/films S01 S02
 *   SCALE=2 CRF=16 TABS=3 node scripts/render.mjs out/4k
 */
const [, , outDir = "out/films", ...targets] = process.argv;
const scale = Number(process.env.SCALE ?? 1);
const crf = Number(process.env.CRF ?? 18);
const concurrency = Number(process.env.TABS ?? 2);

const serveUrl = await bundle({
  entryPoint: path.resolve("src/index.ts"),
});

fs.mkdirSync(outDir, { recursive: true });

const ids = targets.length ? targets : ["Full"];
for (const id of ids) {
  const composition = await selectComposition({ serveUrl, id });
  const outputLocation = path.join(outDir, `${id}.mp4`);
  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    crf,
    scale,
    concurrency,
    outputLocation,
  });
  console.log(`rendered ${outputLocation}`);
}
