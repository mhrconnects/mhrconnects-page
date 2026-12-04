// Render every part/clip of an interview to exports/<slug>/part<N>.mp4 (or clip<N>-<name>.mp4)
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
const kind = config.format === "clips" ? "clip" : "part";
const only = process.argv[3] ? Number(process.argv[3]) : null; // optional: render just one part/clip
config.parts.forEach((part, i) => {
  if (only && only !== i + 1) return;
  const out = path.join(outDir, `${kind}${i + 1}${part.name ? `-${part.name}` : ""}.mp4`);
  console.log(`rendering ${slug}-${kind}${i + 1} -> ${path.relative(root, out)}`);
  // crf 20 keeps files well under the 100 MB limit many apps have for sharing
  execFileSync("npx", ["remotion", "render", `${slug}-${kind}${i + 1}`, out, "--codec=h264", "--crf=20", "--log=error", ...browser], {
    stdio: "inherit",
    cwd: root,
  });
  // Premium audio for polished videos: cut room rumble, reduce hiss, even out levels, loud and clear.
  if (config.polish) {
    const tmp = out.replace(/\.mp4$/, ".raw-audio.mp4");
    fs.renameSync(out, tmp);
    execFileSync("ffmpeg", ["-v", "error", "-y", "-i", tmp, "-c:v", "copy", "-af",
      "highpass=f=80,afftdn=nf=-25,acompressor=threshold=-18dB:ratio=3:attack=5:release=100,loudnorm=I=-14:TP=-1.5:LRA=11",
      "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out], { stdio: "inherit" });
    fs.rmSync(tmp);
    console.log("  audio polished");
  }
  // Keep files under ~95 MB so they can be shared from a phone (many apps cap at 100 MB).
  if (fs.statSync(out).size > 95 * 1024 * 1024) {
    const tmp = out.replace(/\.mp4$/, ".big.mp4");
    fs.renameSync(out, tmp);
    execFileSync("ffmpeg", ["-v", "error", "-y", "-i", tmp, "-c:v", "libx264", "-preset", "medium", "-crf", "23", "-maxrate", "4.5M", "-bufsize", "9M", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", out], { stdio: "inherit" });
    fs.rmSync(tmp);
    console.log(`  compressed to ${(fs.statSync(out).size / 1048576).toFixed(0)} MB for sharing`);
  }
});
