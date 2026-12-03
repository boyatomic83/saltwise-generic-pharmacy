/**
 * Extra hosts allowed to submit forms / call APIs when the app sits behind a
 * proxy that doesn't forward the public host (so the browser's Origin header
 * differs from the Host the server sees).
 *
 * - GitHub Codespaces is detected automatically: its port forwarding serves
 *   https://<codespace>-<port>.app.github.dev but reports host "localhost:<port>".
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
    for (let port = 3000; port <= 3010; port++) hosts.add(`${codespace}-${port}.${forwardingDomain}`.toLowerCase());
    if (env.PORT) hosts.add(`${codespace}-${env.PORT}.${forwardingDomain}`.toLowerCase());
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
