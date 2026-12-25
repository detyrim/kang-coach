import type { NextConfig } from "next";

// `npm run build:demo` sets DEMO_LANG and writes plain files for GitHub Pages,
// once per language. Without it, this is the normal app with a server.
const lang = process.env.DEMO_LANG;
const base = process.env.DEMO_BASE ?? "";

const demo: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath: base + (lang === "ko" ? "/ko" : ""),
  pageExtensions: ["tsx"], // leaves out app/api/coach/route.ts, which needs a server
  env: { NEXT_PUBLIC_DEMO: "1", NEXT_PUBLIC_DEMO_BASE: base },
};

const nextConfig: NextConfig = {
  ...(lang ? demo : {}),
  experimental: { viewTransition: true }, // for components/PageTransition.tsx
};

export default nextConfig;
