import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

/**
 * Usage:
 *   node scripts/still.mjs out/stills 1 S01 S02@60
 */
const [, , outDir = "out/stills", scaleArg = "1", ...targets] = process.argv;
const scale = Number(scaleArg) || 1;
const serveUrl = await bundle({
  entryPoint: path.resolve("src/index.ts"),
});

fs.mkdirSync(outDir, { recursive: true });

for (const raw of targets.length ? targets : ["S01@30", "S02@60"]) {
  const [id, frameArg] = raw.split("@");
  const composition = await selectComposition({ serveUrl, id });
  const frame = frameArg ? Number(frameArg) : Math.floor(composition.durationInFrames / 2);
  const output = path.join(outDir, `${id}-${frame}.png`);
  await renderStill({
    composition,
    serveUrl,
    output,
    frame,
    scale,
  });
  console.log(`saved ${output}`);
}
