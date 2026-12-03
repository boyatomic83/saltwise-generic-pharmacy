/**
 * Extra hosts allowed to submit forms / call APIs when the app sits behind a
 * proxy that doesn't forward the public host (so the browser's Origin header
 * differs from the Host the server sees).
 *
 * - GitHub Codespaces is detected automatically. Its port forwarder serves
 *   https://<codespace>-<port>.app.github.dev, sends that as x-forwarded-host, and
 *   rewrites the browser's Origin header to http://localhost:<port>. (Other setups,
 *   e.g. VS Code desktop forwarding, can report it the other way round.) So inside a
 *   Codespace both the public host and the local origins are trusted.
 * - Anything else (ngrok, other tunnels, a reverse proxy) can be listed in
 *   TRUSTED_ORIGINS, comma-separated, e.g. "shop.example.com,abc.ngrok.app".
 *
 * Kept free of server-only imports so next.config.ts can use it too.
 */
export function trustedHosts(env: NodeJS.ProcessEnv = process.env): string[] {
  const hosts = new Set<string>();

  const codespace = env.CODESPACE_NAME;
  const forwardingDomain = env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN;
  if (codespace && forwardingDomain) {
    // `next dev` moves to the next free port if 3000 is taken
    const ports = new Set<number>();
    for (let port = 3000; port <= 3010; port++) ports.add(port);
    const envPort = Number(env.PORT);
    if (Number.isInteger(envPort) && envPort > 0 && envPort < 65536) ports.add(envPort);

    for (const port of ports) {
      hosts.add(`${codespace}-${port}.${forwardingDomain}`.toLowerCase());
      hosts.add(`localhost:${port}`);
      hosts.add(`127.0.0.1:${port}`);
    }
  }

  for (const entry of (env.TRUSTED_ORIGINS ?? "").split(",")) {
    const host = entry
      .trim()
      .replace(/^[a-z]+:\/\//i, "")
      .replace(/\/.*$/, "")
      .toLowerCase();
    if (host) hosts.add(host);
  }

  return [...hosts];
}
