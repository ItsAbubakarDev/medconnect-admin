import type { NextConfig } from "next";

// The FastAPI backend. Browser requests go to /api/* on this site and are proxied to it.
// Set BACKEND_URL wherever the site is built and run. In development it defaults to a backend
// on this machine; a production build without it stops, rather than quietly sending requests
// somewhere unintended. The hop from this server to the backend is its own connection, which
// the admin's HTTPS doesn't cover, so in production use https:// or a private address.
const isProduction = process.env.NODE_ENV === "production";
const configured = process.env.BACKEND_URL || (isProduction ? "" : "http://127.0.0.1:8000");
if (!configured) {
  throw new Error(
    "BACKEND_URL is not set. Set it to the backend's address (https://… or a private network address) before building or starting the admin site.",
  );
}
const BACKEND_URL = configured.replace(/\/+$/, "");
const backendHost = new URL(BACKEND_URL).hostname;
const isPrivateHost =
  backendHost === "localhost" ||
  /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(backendHost) ||
  backendHost.endsWith(".internal") ||
  backendHost.endsWith(".local");
if (isProduction && BACKEND_URL.startsWith("http://") && !isPrivateHost) {
  console.warn(
    `⚠ BACKEND_URL (${BACKEND_URL}) is plain HTTP over the public internet: admin sign-ins, tokens and account data between this server and the backend are not encrypted. Use https:// or a private network address.`,
  );
}

// Sent with every page and proxied response. The admin site is never framed, never leaks its
// URLs (which carry ids) to other sites, and is kept out of search engines.
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

// Unlike the patient app, no `cacheComponents` / `partialPrefetching`: those build static shells
// and validate instant navigations, but every admin page is rendered in the browser after the
// sign-in check (the session lives in localStorage), so there is no shell to prerender and the
// dev-mode validation would flag every page ("dropped segment").
const nextConfig: NextConfig = {
  poweredByHeader: false,
  // No images are optimised here; this also switches off the /_next/image endpoint.
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${BACKEND_URL}/:path*` }];
  },
};

export default nextConfig;
