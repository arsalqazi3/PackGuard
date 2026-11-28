import type { NextConfig } from "next";

// Static export: `npm run build` writes plain files to out/ for Vercel or GitHub Pages.
// For a GitHub Pages project site, set basePath to "/PackGuard".
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
};

export default nextConfig;
