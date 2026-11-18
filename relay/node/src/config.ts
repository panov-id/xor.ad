// Node configuration — everything from the environment so the image is identical
// on every VPS and locally; only env differs per node/env/stack.

function env(name: string, fallback = ""): string {
  return Deno.env.get(name) ?? fallback;
}

// A brand (face) the node serves. The templates are brand-agnostic; a brand only
// carries its name/domain/sender + how to recognize it. Add brands with the
// BRANDS env (JSON array) — no code change (e.g. a future Asia brand).
export interface Brand {
  key: string; // stable id, e.g. "sosed"
  name: string; // display name in the email body/subject
  upper: string; // wordmark in the email header
  domain: string; // e.g. "sosed.place"
  from: string; // sender, e.g. "сосед <hey@sosed.place>"
  match: string[]; // substrings in source/host that map to this brand
}

// A brand's name is its English one. Everything here is written in English first
// and translated after, so "сосед" is the Russian rendering of this brand rather
// than the brand — it belongs with the other translations, in welcome.ts, and not
// in the identity every letter reads. It leaked out of place the day an English
// letter arrived headed СОСЕД.
const DEFAULT_BRANDS: Brand[] = [
  { key: "sosed", name: "Sosed", upper: "SOSED", domain: "sosed.place",
    from: "Sosed <hey@sosed.place>", match: ["sosed"] },
  { key: "neighbro", name: "Neighbro", upper: "NEIGHBRO", domain: "neighbro.place",
    from: "Neighbro <hello@neighbro.place>", match: ["neighbro"] },
];

// A brand key becomes a path segment under tenants/ (lib/scoped_storage.ts), so
// its shape is a boundary, not a naming convention: "../.." would be a door into
// another tenant's data. Checked at every way in — the env below and the stored
// registry — because self-service tenant registration is on the roadmap and will
// hand the key to someone else to choose.
export const BRAND_KEY_PATTERN = /^[a-z0-9][a-z0-9-]{1,31}$/;

export function isBrandKey(value: unknown): value is string {
  return typeof value === "string" && BRAND_KEY_PATTERN.test(value);
}

function parseBrands(): Brand[] {
  const raw = env("BRANDS"); // full JSON array; replaces the defaults
  if (!raw) return DEFAULT_BRANDS;
  try {
    const arr = JSON.parse(raw) as Array<Partial<Brand> & Pick<Brand, "key" | "name" | "domain" | "from">>;
    const rejected = arr.filter((b) => !isBrandKey(b.key));
    if (rejected.length > 0) {
      // Loud and total: a half-applied brand list would serve some tenants and
      // silently drop others, which is harder to notice than falling back.
      console.warn(
        "[config] BRANDS contains unusable keys, using defaults:",
        rejected.map((b) => String(b.key)).join(", "),
      );
      return DEFAULT_BRANDS;
    }
    return arr.map((b) => ({
      key: b.key, name: b.name, domain: b.domain, from: b.from,
      upper: b.upper ?? b.name.toUpperCase(),
      match: b.match ?? [b.key],
    }));
  } catch (e) {
    // The error's name only: a JSON parse error quotes the text it choked on,
    // and this text holds the senders' mailboxes (SC1, 27.09.2026).
    console.warn("[config] bad BRANDS json, using defaults:", e instanceof Error ? e.name : "error");
    return DEFAULT_BRANDS;
  }
}

function read() {
  return {
    envName: env("NODE_ENV_NAME", "dev"), // dev | staging | prod | local
    nodeId: env("NODE_ID", "n0"),
    region: env("NODE_REGION", "unknown"),
    // The image tag this process was started with, handed in by the wizard. A
    // container keeps its start-up environment, so this answers "which build is
    // actually running" and not "which build was asked for" — the difference the
    // deploy probe exists to catch.
    imageTag: env("RELAY_IMAGE_TAG", "unknown"),
    port: Number(env("PORT", "8080")),

    // Public routes accept an x-api-key that names the tenant. Until every landing
    // sends one (docs/api-platform_*.md, block E), a keyless request still resolves
    // its brand from host/source and says so in the log. Flip to "true" per env
    // once the landings are updated; the fallback goes away with the flag.
    requireApiKey: env("REQUIRE_API_KEY") === "true",

    // The secret Bunny adds by an edge rule. Its presence is what makes an
    // X-Real-IP header worth believing; without it the node counts by the address
    // the connection actually came from. Empty on a node that is not behind the
    // CDN, which is every node today.
    originToken: env("ORIGIN_TOKEN"),

    // What it takes to read /metrics. The endpoint was open on the node's public
    // hostname, which was never a decision — /health is deliberately open and
    // this one simply inherited that; it hands anybody the brand names, request
    // volumes per route and per tenant, and the mail and quota counters.
    // Unset means the endpoint answers 404 to everybody: no scraper is
    // configured against it today, so closed is the honest default, and a 404
    // does not confirm the route exists.
    metricsToken: env("METRICS_TOKEN").trim(),

    // The node's half of every vault key is sealed with this before it is stored
    // (lib/vault_share.ts, chat spec §8.2). It lives in the environment and never
    // in a table on purpose: a key carried by the dump seals nothing, and the
    // whole point is that a dump plus one copied browser profile must not be
    // enough to try a million PINs offline. Unset means the node refuses to store
    // a share at all rather than storing it in the clear.
    vaultShareKey: env("VAULT_SHARE_KEY"),
    // Rotation (owner /go 07.11.2026): the key being retired. Set only while a
    // rotation runs: rows sealed under it still open and are moved under
    // VAULT_SHARE_KEY (lib/vault_keys.ts); empty means no rotation.
    vaultShareKeyPrevious: env("VAULT_SHARE_KEY_PREVIOUS"),

    // Watchdog С7 (lib/backup_watch.ts): how old the last nightly dump may be
    // before a letter goes out. A nightly dump and an hour to spare.
    backupAgeAlertHours: Number(env("BACKUP_AGE_ALERT_HOURS", "26")) || 26,

    // Protocol §3: the unix time when the current major version stops being
    // served. Unset until a sunset is actually announced — and unset is the
    // meaningful state, not a placeholder: the header goes out on every answer
    // once it is set, and a node that always sent one would be announcing an
    // end date it does not have. A value that is not a positive integer is
    // treated as unset rather than as zero, which would mean "already sunset".
    protocolSunsetAt: (() => {
      const raw = env("PROTOCOL_SUNSET_AT").trim();
      return /^[0-9]{1,15}$/.test(raw) && Number(raw) > 0 ? Number(raw) : null;
    })(),

    allowedOrigins: env("ALLOWED_ORIGINS")
      .split(",").map((s) => s.trim()).filter(Boolean),

    brands: parseBrands(),

    // Control state: keys, brands, quotas, the queue. Unset means the node keeps
    // its storage-only behaviour — which is what a stand without Postgres gets,
    // and what every environment gets until the database is wired up.
    databaseUrl: env("DATABASE_URL"),

    // Store: bunny (prod/dev on the pool) or fs (local — objects on a mounted dir).
    storage: {
      transport: env("STORAGE_TRANSPORT", "bunny"), // bunny | fs
      dir: env("STORAGE_DIR", "/data"),
      host: env("BUNNY_STORAGE_HOST", "storage.bunnycdn.com"),
      zone: env("BUNNY_STORAGE_ZONE"),
      key: env("BUNNY_STORAGE_KEY"),
    },

    // Mail: resend (real send) or smtp (Mailpit on dev/local) or none.
    mail: {
      transport: env("MAIL_TRANSPORT", "resend"), // resend | smtp | none
      smtp: { host: env("MAIL_SMTP_HOST", "mailpit"), port: Number(env("MAIL_SMTP_PORT", "1025")) },
    },
    resend: {
      key: env("RESEND_API_KEY"), // default/fallback account key
      // Per-brand account keys (Resend free tier = 1 verified domain per account,
      // so each brand sends from its own domain via its own account). JSON map
      // {brandKey: apiKey}; a brand not listed falls back to `key`.
      keysByBrand: parseResendKeys(),
      fromOverride: env("WELCOME_FROM"), // emergency global sender override (default: per-brand)
    },

    // Panel control plane: magic-link sessions signed with SESSION_SECRET; the
    // login email links back to PANEL_URL. panelSender = the from for that email
    // (a verified panov.id address, sent via the default Resend key).
    session: { secret: env("SESSION_SECRET") },
    panel: {
      url: env("PANEL_URL"), // e.g. https://xor.panov.id — where the magic link lands
      sender: env("PANEL_SENDER", "xor.panov.id <panel@panov.id>"),
    },
  } as const;
}

// Read once at import, as before — every caller keeps the same object.
export const config = read();

// Read again. Tests are why this exists: config.ts captured the environment at
// import, so a suite that set BRANDS or SESSION_SECRET before importing changed
// it for every other suite in the process. The symptom was three welcome tests
// failing with a TypeError in welcome.ts, which looks nothing like "another file
// set an environment variable". CI worked around it by running that suite in a
// process of its own; this removes the reason for the workaround.
//
// The object identity is kept — callers hold this exact reference — so the cast
// is what lets a frozen-by-`as const` shape be refilled. Nothing in the node
// calls this; it is for tests, and for a future reload signal if one is ever
// wanted.
export function reloadConfig(): void {
  Object.assign(config as Record<string, unknown>, read());
}

function parseResendKeys(): Record<string, string> {
  const raw = env("RESEND_KEYS"); // JSON: {"neighbro":"re_…","sosed":"re_…"}
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, string>;
  } catch (e) {
    // The name only: the parse error quotes the text, and this text is keys.
    console.warn("[config] bad RESEND_KEYS json, ignoring:", e instanceof Error ? e.name : "error");
    return {};
  }
}

export function brandByKey(key: string): Brand | undefined {
  return config.brands.find((b) => b.key === key);
}

// The names a node may call its environment. The name picks the storage
// prefixes (platform/<env>/brands, panel/<env>/users) and /ready's rules, and
// it defaulted to "dev": a staging or prod node that lost its env file, or had
// the name mistyped, called itself dev — read and wrote another environment's
// data and answered /ready 200 with no database (verifier of d60fdac; decided by
// quorum 2026-09-25, two of three who voted: refuse to start, rather than a
// reason in /ready, because until the balancer notices, the node already works).
export const ENV_NAMES = ["dev", "staging", "prod", "local", "test"] as const;

export function envNameProblem(raw: string | undefined): string | null {
  if (raw === undefined || raw.trim() === "") return "NODE_ENV_NAME is not set";
  if (!(ENV_NAMES as readonly string[]).includes(raw)) {
    return `NODE_ENV_NAME "${raw}" is none of ${ENV_NAMES.join(", ")}`;
  }
  return null;
}

export function originsProblem(envName: string | undefined, origins: string[]): string | null {
  if ((envName === "staging" || envName === "prod") && origins.length === 0) {
    return `ALLOWED_ORIGINS is empty on ${envName}: every origin would be let in`;
  }
  return null;
}

export function assertConfig(): void {
  const problem = envNameProblem(Deno.env.get("NODE_ENV_NAME"));
  if (problem) throw new Error(`refusing to start: ${problem}`);
  // An empty list reflects any origin on CORS and the /chat upgrade (lib/cors.ts,
  // chat/relay.ts): a convenience of the stand, never of a public node (security
  // plan row 14, 16.11.2026).
  const listProblem = originsProblem(Deno.env.get("NODE_ENV_NAME"), config.allowedOrigins);
  if (listProblem) throw new Error(`refusing to start: ${listProblem}`);
  if (config.storage.transport === "bunny" && !(config.storage.zone && config.storage.key)) {
    console.warn("[config] bunny storage not configured (waitlist storage disabled)");
  }
  if (config.mail.transport === "resend" && !config.resend.key) {
    console.warn("[config] RESEND_API_KEY missing (welcome email disabled)");
  }
  console.log(`[config] storage=${config.storage.transport} mail=${config.mail.transport} `
    + `brands=${config.brands.map((b) => b.key).join(",")}`);
}
