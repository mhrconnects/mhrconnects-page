// Renders every script in scripts/ to out/<name>.mp4
// Usage: npm run render:all   (or: node render-all.mjs morning failure)
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";

const only = process.argv.slice(2);
const names = readdirSync("scripts")
  .filter((f) => f.endsWith(".json"))
  .map((f) => f.replace(/\.json$/, ""))
  .filter((n) => only.length === 0 || only.includes(n));

for (const name of names) {
  console.log(`\n▶ Rendering ${name}…`);
  execFileSync(
    "npx",
    ["remotion", "render", "Short", `out/${name}.mp4`, `--props=scripts/${name}.json`],
    { stdio: "inherit" },
  );
}
console.log(`\nDone: ${names.length} video(s) in out/`);
