// Builds the web demo into out/: English at the top, Korean under ko/.
// Usage: node scripts/build-demo.mjs [base path, e.g. /kang-coach]
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const base = process.argv[2] ?? "";
const tmp = mkdtempSync(join(tmpdir(), "kang-demo-")); // `next build` empties both out/ and .next/

function build(lang) {
  const env = { ...process.env, DEMO_LANG: lang, DEMO_BASE: base };
  execFileSync(process.execPath, ["node_modules/next/dist/bin/next", "build"], { stdio: "inherit", env });
}

try {
  build("ko");
  cpSync("out", tmp, { recursive: true });
  build("en");
  cpSync(tmp, "out/ko", { recursive: true });
  writeFileSync("out/.nojekyll", ""); // GitHub Pages would skip _next/ without it
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
