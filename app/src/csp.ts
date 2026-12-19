/** The page's Content-Security-Policy (the why is in vite.config.ts). A build that calls a node directly
 * (VITE_NODE_URL) adds the node's origin and its wss: twin to connect-src; without one, 'self' only. */
export function cspPage(nodeUrl?: string): string {
  const connect = ["'self'"];
  const raw = (nodeUrl ?? "").trim();
  if (raw) {
    const u = new URL(raw);
    connect.push(u.origin);
    if (u.protocol === "https:") connect.push(`wss://${u.host}`);
    else if (u.protocol === "http:") connect.push(`ws://${u.host}`);
  }
  return [
    "default-src 'self'",
    "script-src 'self' 'wasm-unsafe-eval'",
    "style-src 'self'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src ${connect.join(" ")}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ].join("; ");
}
