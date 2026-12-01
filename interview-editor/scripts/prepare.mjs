// Prepare raw footage for editing.
//   node scripts/prepare.mjs <slug>
// - transcodes raw/<config.raw> to an H.264 30fps proxy at public/interviews/<slug>.mp4
// - samples frames at 4fps and runs face detection -> interviews/<slug>/faces.json
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const slug = process.argv[2];
if (!slug) throw new Error("Usage: node scripts/prepare.mjs <slug>");
const root = path.resolve(import.meta.dirname, "..");
const dir = path.join(root, "interviews", slug);
const config = JSON.parse(fs.readFileSync(path.join(dir, "config.json"), "utf8"));
const raw = path.join(root, "raw", config.raw);
if (!fs.existsSync(raw)) throw new Error(`Missing raw footage: ${raw}`);

const probe = JSON.parse(
  execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:stream_side_data=rotation", "-of", "json", raw]).toString(),
);
let { width, height } = probe.streams[0];
const rotation = Math.abs(probe.streams[0].side_data_list?.find((s) => "rotation" in s)?.rotation ?? 0);
if (rotation === 90 || rotation === 270) [width, height] = [height, width];
console.log(`source ${width}x${height}`);

const proxy = path.join(root, "public", "interviews", `${slug}.mp4`);
fs.mkdirSync(path.dirname(proxy), { recursive: true });
if (!fs.existsSync(proxy)) {
  console.log("transcoding proxy…");
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", raw, "-map", "0:v:0", "-map", "0:a:0", "-vf", "fps=30", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", proxy], { stdio: "inherit" });
}

const frames = fs.mkdtempSync(path.join(os.tmpdir(), `frames-${slug}-`));
console.log("sampling frames…");
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", proxy, "-vf", "fps=4,scale=960:-2", "-q:v", "4", path.join(frames, "f_%05d.jpg")], { stdio: "inherit" });
console.log("detecting faces…");
execFileSync("python3", ["-I", path.join(root, "scripts", "faces.py"), frames, path.join(dir, "faces.json"), String(width), String(height)], { stdio: "inherit" });
fs.rmSync(frames, { recursive: true, force: true });
console.log(`done -> interviews/${slug}/faces.json`);
