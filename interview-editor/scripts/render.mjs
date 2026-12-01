// Render every part of an interview to exports/<slug>/part<N>.mp4
//   node scripts/render.mjs <slug>
// Set BROWSER_EXECUTABLE to use a locally installed Chrome Headless Shell.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const slug = process.argv[2];
if (!slug) throw new Error("Usage: node scripts/render.mjs <slug>");
const root = path.resolve(import.meta.dirname, "..");
const config = JSON.parse(fs.readFileSync(path.join(root, "interviews", slug, "config.json"), "utf8"));
const outDir = path.join(root, "exports", slug);
fs.mkdirSync(outDir, { recursive: true });
const browser = process.env.BROWSER_EXECUTABLE ? [`--browser-executable=${process.env.BROWSER_EXECUTABLE}`] : [];

execFileSync("node", [path.join(root, "scripts", "build.mjs")], { stdio: "inherit", cwd: root });
config.parts.forEach((_, i) => {
  const out = path.join(outDir, `part${i + 1}.mp4`);
  console.log(`rendering ${slug}-part${i + 1} -> ${path.relative(root, out)}`);
  execFileSync("npx", ["remotion", "render", `${slug}-part${i + 1}`, out, "--codec=h264", "--crf=18", "--log=error", ...browser], {
    stdio: "inherit",
    cwd: root,
  });
});
