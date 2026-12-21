// Voices every script, then renders it to out/<name>.mp4
// Usage: npm run render:all   (or: node render-all.mjs morning failure)
// Add --no-voice to skip the voiceover step and render silent captions.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";

const args = process.argv.slice(2);
const noVoice = args.includes("--no-voice");
const only = args.filter((a) => !a.startsWith("--"));
const names = readdirSync("scripts")
  .filter((f) => f.endsWith(".json"))
  .map((f) => f.replace(/\.json$/, ""))
  .filter((n) => only.length === 0 || only.includes(n));

if (!noVoice) {
  const py = process.platform === "win32" ? "python" : "python3";
  execFileSync(py, ["voice.py", ...names], { stdio: "inherit" });
}

// Optional: REMOTION_BROWSER=/path/to/chrome to use an installed browser
const browser = process.env.REMOTION_BROWSER ? [`--browser-executable=${process.env.REMOTION_BROWSER}`] : [];

for (const name of names) {
  const props = !noVoice && existsSync(`generated/${name}.json`) ? `generated/${name}.json` : `scripts/${name}.json`;
  console.log(`\n▶ Rendering ${name} (${props})…`);
  execFileSync(
    "npx",
    ["remotion", "render", "Short", `out/${name}.mp4`, `--props=${props}`, ...browser],
    { stdio: "inherit", shell: process.platform === "win32" },
  );
}
console.log(`\nDone: ${names.length} video(s) in out/`);
