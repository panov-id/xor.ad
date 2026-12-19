import { nodeBaseOf } from "./node-base.ts";

// Where the node is and who calls it, as web/src/config.ts has it (the sosed storefront only for now).
// Every call goes to the page's own origin; the dev server or the gateway forwards the node's paths
// to the node (vite.config.ts says why). A build with VITE_NODE_URL calls that node directly instead (and the
// page's CSP lets it: src/csp.ts), the chat socket included (client.ts builds it from this base). The storefront's key is public, baked at build.
export const API_KEY = (import.meta.env.VITE_API_KEY as string | undefined) ?? "ak_pub_webdev00000000001";
export const NODE_BASE = nodeBaseOf(import.meta.env.VITE_NODE_URL as string | undefined, location.origin);
