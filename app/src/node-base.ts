/** The node's base URL for the client: VITE_NODE_URL with one trailing slash (a build that talks to a node directly),
 * else the page's own origin (the dev server or the gateway forwards the node's paths). */
export const nodeBaseOf = (url: string | undefined, origin: string): string => {
  const u = (url ?? "").trim();
  return u ? `${u.replace(/\/+$/, "")}/` : `${origin}/`;
};
