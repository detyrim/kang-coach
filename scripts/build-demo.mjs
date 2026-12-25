// Builds the web demo into out/: English at the top, Korean under ko/.
// Usage: node scripts/build-demo.mjs [base path, e.g. /kang-coach]
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const base = process.argv[2] ?? "";
const tmp = mkdtempSync(join(tmpdir(), "kang-demo-"));

// A static export always builds in .next, so an existing `npm run build` is put aside and put back.
const KEEP = ["dev", "cache"]; // `next build` leaves these alone
const server = existsSync(".next/BUILD_ID") ? readdirSync(".next").filter((f) => !KEEP.includes(f)) : null;
const copy = (from, to) => cpSync(from, to, { recursive: true, verbatimSymlinks: true });

function build(lang) {
  const env = { ...process.env, DEMO_LANG: lang, DEMO_BASE: base };
  execFileSync(process.execPath, ["node_modules/next/dist/bin/next", "build"], { stdio: "inherit", env });
}

try {
  for (const f of server ?? []) copy(join(".next", f), join(tmp, "server", f));
  build("ko");
  copy("out", join(tmp, "ko"));
  build("en");
  copy(join(tmp, "ko"), "out/ko");
  writeFileSync("out/.nojekyll", ""); // for hosts that run Jekyll, which skips _next/
} finally {
  if (server) {
    for (const f of readdirSync(".next")) if (!KEEP.includes(f)) rmSync(join(".next", f), { recursive: true, force: true });
    for (const f of server) copy(join(tmp, "server", f), join(".next", f));
  }
  rmSync(tmp, { recursive: true, force: true });
}
