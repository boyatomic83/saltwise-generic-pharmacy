import type { NextConfig } from "next";
import { trustedHosts } from "./src/server/trusted-hosts";

// Hosts behind proxies/tunnels (e.g. GitHub Codespaces port forwarding) whose
// Origin differs from the Host the server sees. Without this, Next.js rejects
// form submissions (Server Actions) from them as possible CSRF.
const proxyHosts = trustedHosts();

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Dev-server resources (hot reload) are matched by hostname only, without a port.
  allowedDevOrigins: [...new Set(proxyHosts.map((h) => h.replace(/:\d+$/, "")))],
  experimental: {
    serverActions: {
      allowedOrigins: proxyHosts,
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
