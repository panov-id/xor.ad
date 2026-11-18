// Tenant isolation, end to end: real admin routes, real storage (fs in a temp
// dir), real session tokens. The unit under test is the boundary itself, so a
// mock of it would test nothing.
import { assert, assertEquals } from "jsr:@std/assert@1";

const SECRET = "tenancy-test-secret";
const ENV_NAME = "test";
let storageDir = await Deno.makeTempDir();

// Env before the first import: config.ts captures it at module load.
Deno.env.set("STORAGE_TRANSPORT", "fs");
Deno.env.set("STORAGE_DIR", storageDir);
Deno.env.set("SESSION_SECRET", SECRET);
Deno.env.set("NODE_ENV_NAME", ENV_NAME);

// A stand-in for Mailpit, on a port the OS picks. The SMTP client is a lock-step
// dialogue that never parses a reply code, so "250 ok" to everything is a
// faithful enough peer — and it lets these tests read the letter that was
// actually built, rather than trust that one would have been.
const mailbox: string[] = [];
const smtpServer = Deno.listen({ hostname: "127.0.0.1", port: 0 });
(async () => {
  for await (const conn of smtpServer) {
    (async () => {
      const encoder = new TextEncoder();
      const decoder = new TextDecoder();
      const buffer = new Uint8Array(8192);
      let letter = "";
      try {
        await conn.write(encoder.encode("220 fake\r\n"));
        while (true) {
          const read = await conn.read(buffer);
          if (read === null) break;
          letter += decoder.decode(buffer.subarray(0, read));
          await conn.write(encoder.encode("250 ok\r\n"));
        }
      } catch {
        // The client closes mid-dialogue; nothing here to report.
      } finally {
        if (letter) mailbox.push(letter);
        try {
          conn.close();
        } catch { /* already closed by the client */ }
      }
    })();
  }
})();

Deno.env.set("MAIL_TRANSPORT", "smtp");
Deno.env.set("MAIL_SMTP_HOST", "127.0.0.1");
Deno.env.set("MAIL_SMTP_PORT", String((smtpServer.addr as Deno.NetAddr).port));
const BRANDS_JSON = JSON.stringify([
    { key: "alpha", name: "Alpha", domain: "alpha.test", from: "a <a@alpha.test>" },
  { key: "beta", name: "Beta", domain: "beta.test", from: "b <b@beta.test>" },
]);
Deno.env.set("BRANDS", BRANDS_JSON);

const { config } = await import("../src/config.ts");
const { suite, useEnvironment } = await import("./support/config_env.ts");

// This suite needs its own brands, its own secret, a temp storage dir and the
// stand-in SMTP server — and it needs them per test, because another file
// stating its configuration would otherwise take them away halfway through.
// The port is only known at runtime, hence the function form.
function environment(overrides: Record<string, string> = {}): Record<string, string> {
  storageDir = Deno.makeTempDirSync();
  return {
    NODE_ENV_NAME: ENV_NAME,
    SESSION_SECRET: SECRET,
    STORAGE_TRANSPORT: "fs",
    STORAGE_DIR: storageDir,
    MAIL_TRANSPORT: "smtp",
    MAIL_SMTP_HOST: "127.0.0.1",
    MAIL_SMTP_PORT: String((smtpServer.addr as Deno.NetAddr).port),
    BRANDS: BRANDS_JSON,
    ...overrides,
  };
}

const configured = suite(() => {
  // A fresh directory per test, not per file. These tests write: they create
  // operators, mint keys, revoke them, delete the last administrator. Sharing
  // one directory meant each test ran against whatever the previous ones had
  // left, which held together only in the order they happen to be written in —
  // under --shuffle nine of the twenty-seven failed.
  return environment();
});
const { match } = await import("../src/lib/router.ts");
const { sign } = await import("../src/lib/jwt.ts");
const { scopedForBrand } = await import("../src/lib/scoped_storage.ts");
const { sha256hex } = await import("../src/lib/hash.ts");
const { invalidateBrands } = await import("../src/lib/brand_registry.ts");
const { invalidatePublishableKeys } = await import("../src/lib/api_key.ts");
await import("../src/routes/admin.ts"); // registers the routes as a side effect

async function seed(): Promise<void> {
  for (const brand of ["alpha", "beta"]) {
    await scopedForBrand(brand).put(
      `waitlist/${ENV_NAME}/${await sha256hex(`lead@${brand}.test`)}.json`,
      { email: `lead@${brand}.test`, brand, created_at: "2026-07-25T10:00:00.000Z" },
    );
  }
  const platform = scopedForBrand(null);
  for (
    const [email, role, brand] of [
      ["boss@platform.test", "admin", null],
      ["boss@alpha.test", "tenant_admin", "alpha"],
      ["boss@beta.test", "tenant_admin", "beta"],
    ] as const
  ) {
    await platform.put(`panel/${ENV_NAME}/users/${await sha256hex(email)}.json`, {
      email,
      role,
      brand,
      created_at: "2026-07-25T10:00:00.000Z",
    });
  }
  // Page views, one per tenant plus one from before tenancy: the fixture the
  // merged-scope tests read, seeded here so no test depends on another running
  // first.
  for (const brand of ["alpha", "beta"]) {
    await scopedForBrand(brand).put(`pageviews/${ENV_NAME}/${brand}-view.json`, {
      path: "/",
      lang: "en",
      brand,
      received_at: "2026-07-27T09:00:00.000Z",
    });
  }
  await platform.put(`pageviews/${ENV_NAME}/legacy-view.json`, { path: "/", lang: "ru" });

  // One trail for everyone, so what a tenant may read out of it is the thing
  // worth a test. The platform's own entry carries no brand at all — the shape
  // of every record written before tenancy.
  for (
    const [file, actorBrand] of [
      ["alpha-invite", "alpha"],
      ["beta-invite", "beta"],
      ["platform-invite", null],
    ] as const
  ) {
    await platform.put(`audit/${ENV_NAME}/${file}.json`, {
      at: "2026-07-25T11:00:00.000Z",
      actor_email: `boss@${actorBrand ?? "platform"}.test`,
      actor_role: actorBrand ? "tenant_admin" : "admin",
      actor_brand: actorBrand,
      action: "panel_users.create",
      target: `new@${actorBrand ?? "platform"}.test`,
      outcome: "applied",
    });
  }
}

// Seeded before each test rather than once for the file, for the same reason the
// directory is fresh: a test that reads the fixture must not be reading what an
// earlier test did to it. The mailbox is emptied too — it is a module-level
// array, and letter counts were being compared against everyone else's letters.
function tenancy(name: string, body: () => unknown | Promise<unknown>): void;
function tenancy(definition: Deno.TestDefinition): void;
function tenancy(
  first: string | Deno.TestDefinition,
  body?: () => unknown | Promise<unknown>,
): void {
  // Audit entries are written fire-and-forget by design, and the invitation
  // tests talk to a stand-in SMTP server. Both finish after the test that
  // started them returns, so each test waits at its own end — that keeps its
  // stragglers in its own directory rather than in the next test's. Settling at
  // the start instead was tried and is worse: the wait then happens after this
  // test has already taken a fresh directory, which is exactly where the
  // stragglers must not land.
  const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

  // Two caches live in module state and outlast the storage directory, so a
  // brand or a key created by one test was still remembered by the next — which
  // is how "gamma" turned up in a listing that had only ever seeded alpha and
  // beta.
  const forget = () => {
    invalidateBrands();
    invalidatePublishableKeys();
  };

  // The sanitizers are relaxed for every test here, not for the handful that
  // happen to write. The code under test writes audit entries fire-and-forget by
  // design, so a write started by one test completes during another — and once
  // the order stopped being fixed, "another" became any of them. Deno reports
  // that as a leak in whichever test was unlucky, which says nothing about that
  // test. The individual sanitizeOps flags this file already carried were the
  // same admission, one test at a time.
  if (typeof first === "string") {
    configured({ name: first, sanitizeOps: false, sanitizeResources: false, fn: async () => {
      mailbox.length = 0;
      forget();
      await seed();
      await body!();
      await settle();
    } });
    return;
  }
  const { fn, ...rest } = first;
  configured({
    sanitizeOps: false,
    sanitizeResources: false,
    ...rest,
    async fn(context) {
      mailbox.length = 0;
      forget();
      await seed();
      await fn(context);
      await settle();
    },
  });
}

// deno-lint-ignore no-explicit-any
type Body = any;

// A session exactly as redeem() would mint it for this operator at this moment.
// Kept as a value so a test can hold on to it while the operator's record changes
// underneath — which is the whole point of the revocation cases below.
async function sessionFor(
  operator: { email: string; role: string; brand: string | null },
): Promise<string> {
  return await sign({
    sub: operator.email,
    role: operator.role,
    brand: operator.brand,
    env: config.envName,
    exp: Math.floor(Date.now() / 1000) + 3600,
  }, SECRET);
}

async function callAs(
  subject: { role: string; brand: string | null },
  method: string,
  path: string,
  body?: unknown,
): Promise<{ status: number; body: Body }> {
  const token = await sessionFor({ email: `boss@${subject.brand ?? "platform"}.test`, ...subject });
  return await callWithSession(token, method, path, body);
}

async function callWithSession(
  token: string,
  method: string,
  path: string,
  body?: unknown,
): Promise<{ status: number; body: Body }> {
  const url = new URL(`https://relay.test${path}`);
  const found = match(method, url.pathname);
  assert(found, `no route for ${method} ${url.pathname}`);
  const response = await found.h({
    req: new Request(url, {
      method,
      headers: {
        authorization: `Bearer ${token}`,
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    params: found.params,
    url,
  });
  return { status: response.status, body: await response.json() };
}

const ALPHA = { role: "tenant_admin", brand: "alpha" } as const;
const BETA = { role: "tenant_admin", brand: "beta" } as const;
const PLATFORM = { role: "admin", brand: null } as const;

tenancy("a tenant sees its own leads and no one else's", async () => {
  const { status, body } = await callAs(ALPHA, "GET", "/admin/waitlist");
  assertEquals(status, 200);
  assertEquals(body.map((row: { email: string }) => row.email), ["lead@alpha.test"]);
});

tenancy("the platform sees every tenant's leads, each labelled", async () => {
  const { body } = await callAs(PLATFORM, "GET", "/admin/waitlist");
  const brands = body.map((row: { brand: string }) => row.brand).sort();
  assertEquals(brands, ["alpha", "beta"]);
});

tenancy("a tenant cannot read another tenant's log by asking for it", async () => {
  const { status } = await callAs(ALPHA, "GET", "/admin/logs-client-errors?brand=beta");
  assertEquals(status, 403);
});

tenancy("a tenant sees only its own operators", async () => {
  const { body } = await callAs(ALPHA, "GET", "/admin/panel-users");
  assertEquals(body.map((row: { email: string }) => row.email), ["boss@alpha.test"]);
});

tenancy("the platform reads every tenant at once, each row saying whose it is", async () => {
  const { status, body } = await callAs(PLATFORM, "GET", "/admin/logs-pageviews");
  assertEquals(status, 200);
  // Both tenants' views, merged and labelled — the default that stopped the panel
  // from showing an empty archive.
  assertEquals(body.scope.mode, "all");
  assertEquals([...body.scope.of].sort(), ["alpha", "beta"]);
  assertEquals(
    [...new Set(body.rows.map((row: { scope: string }) => row.scope))].sort(),
    ["alpha", "beta"],
  );
});

tenancy("the pre-migration archive is a scope you ask for by name", async () => {
  const { status, body } = await callAs(PLATFORM, "GET", "/admin/logs-pageviews?brand=platform");
  assertEquals(status, 200);
  assertEquals(body.scope.mode, "one");
  // Seeded above, in the root rather than under a tenant.
  assertEquals(body.rows.length, 1);
  assertEquals(body.rows[0].scope, "platform");
});

tenancy("page views are a tenant's own traffic, not everyone's", async () => {
  const own = await callAs(ALPHA, "GET", "/admin/logs-pageviews");
  assertEquals(own.status, 200);
  assertEquals(own.body.rows.map((row: { brand: string }) => row.brand), ["alpha"]);

  const foreign = await callAs(ALPHA, "GET", "/admin/logs-pageviews?brand=beta");
  assertEquals(foreign.status, 403);
});

tenancy("a tenant reads only its own entries in the shared audit trail", async () => {
  const { status, body } = await callAs(ALPHA, "GET", "/admin/logs-audit");
  assertEquals(status, 200);
  assertEquals(
    body.rows.map((row: { actor_email: string }) => row.actor_email),
    ["boss@alpha.test"],
  );
  // The counts are part of the boundary: a total taken from the whole trail
  // would tell a tenant how much activity it cannot see.
  assertEquals(body.total, 1);
  assertEquals(body.matched, 1);
});

tenancy("the platform reads the whole audit trail", async () => {
  const { body } = await callAs(PLATFORM, "GET", "/admin/logs-audit");
  // The three seeded entries by name rather than a bare count of three: a count
  // also fails when an unrelated test's fire-and-forget audit write lands here,
  // which says nothing about whether the platform can read every tenant's trail.
  const targets = body.rows.map((row: { target: string }) => row.target);
  for (const brand of ["alpha", "beta", "platform"]) {
    assert(
      targets.includes(`new@${brand}.test`),
      `the platform cannot see ${brand}'s entry — it reads ${targets.join(", ")}`,
    );
  }
});

// Keys name a tenant, so who may mint and see one is the same boundary as the
// data itself — with a sharper edge: a key minted for the wrong brand would hand
// over a tenant's traffic, not merely show it.
// Writes audit entries, which are fire-and-forget by design: the op sanitizer
// would otherwise attribute that write to whichever test runs next.
tenancy({
  name: "a tenant mints keys only for itself",
  sanitizeOps: false,
  async fn() {
  const own = await callAs(ALPHA, "POST", "/admin/api-keys", {
    brand: "beta", // ignored: the session decides, not the body
    origins: ["https://alpha.test"],
  });
  assertEquals(own.status, 201);
  assertEquals(own.body.brand, "alpha");
  },
});

// Writes audit entries, which are fire-and-forget by design: the op sanitizer
// would otherwise attribute that write to whichever test runs next.
tenancy({
  name: "a tenant sees only its own keys",
  sanitizeOps: false,
  async fn() {
  // Both keys are minted here. This test used to mint beta's and assert alpha
  // had one, which was true only because an earlier test had left it — the
  // dependency that made the file order-bound.
  await callAs(ALPHA, "POST", "/admin/api-keys", { origins: ["https://alpha.test"] });
  await callAs(BETA, "POST", "/admin/api-keys", { origins: ["https://beta.test"] });

  const { body } = await callAs(ALPHA, "GET", "/admin/api-keys");
  assert(body.length > 0, "the tenant cannot see the key it just minted");
  assert(body.every((key: { brand: string }) => key.brand === "alpha"));
  },
});

// Writes audit entries, which are fire-and-forget by design: the op sanitizer
// would otherwise attribute that write to whichever test runs next.
tenancy({
  name: "a tenant cannot revoke a key it cannot see",
  sanitizeOps: false,
  async fn() {
  const minted = await callAs(BETA, "POST", "/admin/api-keys", { origins: ["https://beta.test"] });
  const { status } = await callAs(ALPHA, "POST", `/admin/api-keys/${minted.body.id}/revoke`);
  assertEquals(status, 404); // not 403: its existence is not alpha's business
  },
});

tenancy("an origin has to be an origin", async () => {
  const { status, body } = await callAs(ALPHA, "POST", "/admin/api-keys", {
    origins: ["alpha.test/path"],
  });
  assertEquals(status, 422);
  assert(String(body.error).includes("not an origin"));
});

tenancy("a tenant cannot write the brand registry", async () => {
  const { status } = await callAs(ALPHA, "POST", "/admin/brands", {
    key: "gamma",
    name: "Gamma",
    domain: "gamma.test",
    from: "g <g@gamma.test>",
  });
  assertEquals(status, 403);
});

tenancy("a seeded brand is not editable through the registry", async () => {
  const { status, body } = await callAs(PLATFORM, "POST", "/admin/brands", {
    key: "alpha", // seeded from BRANDS in this test's environment
    name: "Alpha renamed",
    domain: "alpha.test",
    from: "a <a@alpha.test>",
  });
  assertEquals(status, 409);
  assert(String(body.error).includes("seeded"));
});

// Writes audit entries, which are fire-and-forget by design: the op sanitizer
// would otherwise attribute that write to whichever test runs next.
tenancy({
  name: "the platform onboards a brand by writing it",
  sanitizeOps: false,
  async fn() {
  const { status, body } = await callAs(PLATFORM, "POST", "/admin/brands", {
    key: "gamma",
    name: "Gamma",
    domain: "gamma.test",
    from: "Gamma <hey@gamma.test>",
  });
  assertEquals(status, 201);
  assertEquals(body.key, "gamma");
  // Visible to this node at once — that is what makes onboarding a write.
  const listed = await callAs(PLATFORM, "GET", "/admin/brands");
  assert(listed.body.some((brand: { key: string }) => brand.key === "gamma"));
  },
});

// Onboarding ends at the brand unless the platform can also create that brand's
// first administrator — nobody inside the tenant exists yet to do it.
tenancy({
  name: "the platform creates a tenant's first administrator",
  sanitizeOps: false,
  async fn() {
    const created = await callAs(PLATFORM, "POST", "/admin/panel-users", {
      email: "first@beta.test",
      role: "tenant_admin",
      brand: "beta",
    });
    assertEquals(created.status, 200);

    const seen = await callAs(BETA, "GET", "/admin/panel-users");
    assert(seen.body.some((row: { email: string }) => row.email === "first@beta.test"));
    // And alpha still cannot see them.
    const other = await callAs(ALPHA, "GET", "/admin/panel-users");
    assert(!other.body.some((row: { email: string }) => row.email === "first@beta.test"));
  },
});

tenancy("the platform role cannot be handed to a tenant's operator", async () => {
  const { status } = await callAs(PLATFORM, "POST", "/admin/panel-users", {
    email: "wildcard@beta.test",
    role: "admin",
    brand: "beta",
  });
  assertEquals(status, 422);
});

// The same door, opened from the other side. Creating an "admin" was refused
// since the rule was written; changing an existing operator into one was not,
// and that made the rule on create decorative: a tenant would add a viewer of
// its own — same brand, so nothing objects — and PATCH it to "admin", which
// carries the wildcard and reaches past the brand. Found by a review panel
// 2026-09-08, closed the same day.
tenancy({
  name: "a tenant cannot promote its own operator to the platform role",
  sanitizeOps: false,
  async fn() {
    const created = await callAs(ALPHA, "POST", "/admin/panel-users", {
      email: "climber@alpha.test",
      role: "viewer",
    });
    assertEquals(created.status, 200, "the tenant must be able to add its own viewer");

    const promoted = await callAs(ALPHA, "PATCH", "/admin/panel-users/climber@alpha.test", {
      role: "admin",
    });
    assertEquals(promoted.status, 403, "a tenant must not be able to mint a platform admin");

    // And the operator is still what it was — a refusal that leaves the role
    // changed would be worse than no refusal at all.
    const after = await callAs(ALPHA, "GET", "/admin/panel-users");
    const row = after.body.find((u: Body) => u.email === "climber@alpha.test");
    assertEquals(row?.role, "viewer");
  },
});

// The platform itself is not blocked by that rule: it has no brand, and somebody
// has to be able to create the next platform administrator.
tenancy({
  name: "the platform can still change a role to admin",
  sanitizeOps: false,
  async fn() {
    await callAs(PLATFORM, "POST", "/admin/panel-users", {
      email: "successor@platform.test",
      role: "viewer",
    });
    const promoted = await callAs(PLATFORM, "PATCH", "/admin/panel-users/successor@platform.test", {
      role: "admin",
    });
    assertEquals(promoted.status, 200);
  },
});

// The last-admin guard keeps a scope reachable. Whether it should bind depends
// on who is asking: a tenant removing its own last operator locks the tenant out,
// the platform removing it does not — the platform is the way back in.
tenancy({
  name: "a tenant cannot remove its own last administrator",
  sanitizeOps: false,
  async fn() {
    const { status } = await callAs(ALPHA, "DELETE", "/admin/panel-users/boss@alpha.test");
    assertEquals(status, 409);
  },
});

tenancy({
  name: "the platform can remove a tenant's last administrator",
  sanitizeOps: false,
  async fn() {
    // A tenant of its own, so removing its only operator disturbs nothing else.
    await callAs(PLATFORM, "POST", "/admin/brands", {
      key: "delta",
      name: "Delta",
      domain: "delta.test",
      from: "d <d@delta.test>",
    });
    await callAs(PLATFORM, "POST", "/admin/panel-users", {
      email: "only@delta.test",
      role: "tenant_admin",
      brand: "delta",
    });
    const { status } = await callAs(PLATFORM, "DELETE", "/admin/panel-users/only@delta.test");
    assertEquals(status, 200);
  },
});

tenancy({
  name: "the platform still cannot remove its own last administrator",
  sanitizeOps: false,
  async fn() {
    const { status } = await callAs(PLATFORM, "DELETE", "/admin/panel-users/boss@platform.test");
    assertEquals(status, 409); // nobody would be left to sign in and undo it
  },
});

tenancy({
  name: "a tenant cannot touch an operator it cannot see",
  // The preceding delete writes its audit entry after answering; that write lands
  // in whichever test runs next.
  sanitizeOps: false,
  async fn() {
    const { status } = await callAs(ALPHA, "DELETE", "/admin/panel-users/boss@beta.test");
    assertEquals(status, 404); // not 403: existence elsewhere is not their business
  },
});

// --- a session is only as good as the record behind it ------------------------
//
// A session lives a week, and it used to carry the operator's role and brand as
// settled facts: deleting an operator or taking a role away changed the record
// and left every session already issued exactly as powerful as before, until it
// expired. authed() now reads the record on every request, with no cache, so both
// take effect on the very next request. Found by a review panel, 2026-09-15
// (SEC-1).

tenancy("a deleted operator's session is refused on the next request", async () => {
  const created = await callAs(ALPHA, "POST", "/admin/panel-users", {
    email: "leaver@alpha.test",
    role: "tenant_admin",
  });
  assertEquals(created.status, 200);
  const session = await sessionFor({ email: "leaver@alpha.test", role: "tenant_admin", brand: "alpha" });
  assertEquals(
    (await callWithSession(session, "GET", "/admin/panel-users")).status,
    200,
    "the session must work while its operator exists",
  );

  assertEquals((await callAs(PLATFORM, "DELETE", "/admin/panel-users/leaver@alpha.test")).status, 200);

  assertEquals(
    (await callWithSession(session, "GET", "/admin/panel-users")).status,
    401,
    "a deleted operator's session must be refused now, not honoured until it expires",
  );
});

tenancy("a demoted operator's session loses the old role on the next request", async () => {
  const created = await callAs(ALPHA, "POST", "/admin/panel-users", {
    email: "demoted@alpha.test",
    role: "tenant_admin",
  });
  assertEquals(created.status, 200);
  const session = await sessionFor({ email: "demoted@alpha.test", role: "tenant_admin", brand: "alpha" });
  assertEquals(
    (await callWithSession(session, "POST", "/admin/panel-users", {
      email: "before@alpha.test",
      role: "viewer",
    })).status,
    200,
    "as tenant_admin the session may add an operator",
  );

  const patched = await callAs(ALPHA, "PATCH", "/admin/panel-users/demoted@alpha.test", {
    role: "moderator",
  });
  assertEquals(patched.status, 200);

  const me = await callWithSession(session, "GET", "/auth/me");
  assertEquals(me.body.role, "moderator", "the session must report the role the record holds now");
  assertEquals(
    (await callWithSession(session, "POST", "/admin/panel-users", {
      email: "after@alpha.test",
      role: "viewer",
    })).status,
    403,
    "a moderator holds no panel_users.write — the old role must not outlive the demotion",
  );
});

// --- invitations ---------------------------------------------------------------
//
// Self-service tenant registration is deliberately absent: a tenant is
// registered by the platform, and the invitation is what tells them so. The
// letter is really built and really handed to a peer (the fake SMTP above), so
// these tests read what the recipient would read.

async function magicTokensFor(email: string): Promise<{ email: string; exp: number }[]> {
  const platform = scopedForBrand(null);
  // `list` answers with names relative to the directory, and takes it without a
  // trailing slash — same shape the admin routes read their collections with.
  const dir = `panel/${ENV_NAME}/magic`;
  const names = await platform.list(dir);
  const tokens = await Promise.all(
    names.map((name) => platform.get<{ email: string; exp: number }>(`${dir}/${name}`)),
  );
  return tokens.filter((token): token is { email: string; exp: number } =>
    token !== null && token.email === email
  );
}

// The sign-in route answers before it issues anything (SEC-6), so a test that
// reads the token straight after the 204 is racing the very work it checks.
async function tokensEventually(
  email: string,
  count: number,
  timeoutMs = 2000,
): Promise<{ email: string; exp: number }[]> {
  const deadline = Date.now() + timeoutMs;
  let tokens = await magicTokensFor(email);
  while (tokens.length < count && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 20));
    tokens = await magicTokensFor(email);
  }
  return tokens;
}

const daysUntil = (exp: number): number => (exp - Date.now()) / 86_400_000;

// The fake server files a letter once the client hangs up, which happens after
// sendSmtp has already returned — so the mailbox is read with a deadline rather
// than immediately.
async function letterContaining(fragment: string, timeoutMs = 2000): Promise<string> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const found = mailbox.find((letter) => letter.includes(fragment));
    if (found) return found;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  return "";
}

tenancy({
  name: "the platform onboarding a tenant's operator invites them for a week",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn() {
    mailbox.length = 0;
    const { status, body } = await callAs(PLATFORM, "POST", "/admin/panel-users", {
      email: "invited@alpha.test",
      role: "tenant_admin",
      brand: "alpha",
    });
    assertEquals(status, 200);
    assertEquals((body as { invited: boolean }).invited, true);

    const tokens = await magicTokensFor("invited@alpha.test");
    assertEquals(tokens.length, 1, "one invitation, not one per attempt");
    // A sign-in link lives fifteen minutes; an invitation read out of an inbox
    // the next morning must not be one of those.
    const days = daysUntil(tokens[0].exp);
    assert(days > 6 && days <= 7, `expected ~7 days, got ${days}`);

    const letter = await letterContaining("invited@alpha.test");
    assert(letter, "the invitation should have reached a mail server");
    assert(letter.includes("invited to"), "the letter should say what it is");
    assert(letter.includes("/auth/callback?token="), "and carry a way in");
    assert(letter.includes("7 days"), "and say how long it lasts");
  },
});

tenancy({
  name: "a sign-in link is the short-lived one, and stays that way",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn() {
    const url = new URL("https://relay.test/auth/request-link");
    const found = match("POST", url.pathname);
    assert(found);
    const response = await found.h({
      req: new Request(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "boss@alpha.test" }),
      }),
      params: found.params,
      url,
    });
    // 204: the route answers the same way for a member and a stranger, so it has
    // nothing to say back.
    assertEquals(response.status, 204);

    const tokens = await tokensEventually("boss@alpha.test", 1);
    assertEquals(tokens.length, 1);
    const minutes = (tokens[0].exp - Date.now()) / 60_000;
    assert(minutes > 14 && minutes <= 15, `expected ~15 minutes, got ${minutes}`);
  },
});

tenancy({
  name: "a tenant adding its own operator sends nothing — those people it tells itself",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn() {
    const { status } = await callAs(ALPHA, "POST", "/admin/panel-users", {
      email: "moderator@alpha.test",
      role: "moderator",
    });
    assertEquals(status, 200);
    assertEquals((await magicTokensFor("moderator@alpha.test")).length, 0);
  },
});

tenancy({
  name: "a tenant cannot re-invite an operator of a brand it cannot see",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn() {
    const { status } = await callAs(BETA, "POST", "/admin/panel-users/invited@alpha.test/invite");
    assertEquals(status, 404); // not 403: existence elsewhere is not their business
  },
});

// What it guards is that a letter which never went out leaves no key behind — an
// unused week-long way in that nobody was ever told about.
//
// It used to close the shared mail server, and was marked "last on purpose"
// because of it. That is the whole of the ordering problem in one test: run it
// anywhere but last and every invitation after it failed with a connection
// refused. It points the configuration at a port of its own instead — opened to
// learn a free number, closed immediately so nothing is listening on it.
tenancy({
  name: "an invitation that could not be sent leaves no token behind",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn() {
    const probe = Deno.listen({ hostname: "127.0.0.1", port: 0 });
    const deadPort = String((probe.addr as Deno.NetAddr).port);
    probe.close();
    useEnvironment(environment({ MAIL_SMTP_PORT: deadPort }));
    // A fresh environment is a fresh directory; the platform's operator has to
    // exist in it, because a session is only honoured for a stored operator.
    await seed();

    const { status, body } = await callAs(PLATFORM, "POST", "/admin/panel-users", {
      email: "unreachable@beta.test",
      role: "tenant_admin",
      brand: "beta",
    });
    // The operator exists either way: a delivery problem is not a reason to
    // lose the account that was just created.
    assertEquals(status, 200);
    assertEquals((body as { invited: boolean }).invited, false);
    assertEquals((await magicTokensFor("unreachable@beta.test")).length, 0);
  },
});

// --- what bounds the sign-in route --------------------------------------------
//
// It answers 204 to everything and drops an object per request, which made it
// both the cheapest route to hammer and a way to fill somebody's inbox with
// letters they did not ask for. Two ceilings, and they are not interchangeable:
// one counts the caller, one counts the mailbox being asked for, because
// rotating an address is free and the mail bomb survives it.

async function requestLink(email: string, address = "203.0.113.20"): Promise<number> {
  const url = new URL("https://relay.test/auth/request-link");
  const found = match("POST", url.pathname);
  assert(found);
  const response = await found.h({
    req: new Request(url, {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": address },
      body: JSON.stringify({ email }),
    }),
    params: found.params,
    url,
  });
  return response.status;
}

tenancy({
  name: "a flood of sign-in requests is refused by address",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn() {
    const { reset, SIGN_IN_LIMITS } = await import("../src/lib/rate_limit.ts");
    reset();
    const address = "203.0.113.21";
    // Different mailboxes each time, so it is the caller's ceiling being met and
    // not the mailbox one standing in for it.
    for (let i = 0; i < SIGN_IN_LIMITS[0].max; i++) {
      assertEquals(await requestLink(`nobody${i}@alpha.test`, address), 204);
    }
    assertEquals(
      await requestLink("nobody@alpha.test", address),
      429,
      "the caller's own ceiling may say so out loud: it reveals no membership",
    );
    reset();
  },
});

tenancy({
  name: "a mail bomb into one inbox stops, and says nothing about it",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn() {
    const { reset, SIGN_IN_MAILBOX_LIMITS } = await import("../src/lib/rate_limit.ts");
    reset();
    const target = "boss@alpha.test";
    const allowed = SIGN_IN_MAILBOX_LIMITS[0].max;
    // A rotating address, which is what an attacker has and costs nothing.
    for (let i = 0; i < allowed + 5; i++) {
      assertEquals(
        await requestLink(target, `198.51.100.${i}`),
        204,
        "the answer never changes — a 429 here would confirm the address is worth limiting",
      );
    }
    // The letters are issued after the answers. Wait for the allowed ones, then a
    // little longer, so a letter past the ceiling would have had time to land.
    await tokensEventually(target, allowed);
    await new Promise((resolve) => setTimeout(resolve, 200));
    const tokens = await magicTokensFor(target);
    assertEquals(
      tokens.length,
      allowed,
      `only ${allowed} letters should have been sent, not ${allowed + 5}`,
    );
    reset();
  },
});

// The ceiling that keeps an operator out was the DAY, not the hour.
//
// It was charged at the route, before anything checked whether the address
// belonged to an operator — so anybody who knew the contact address a storefront
// publishes could spend twenty requests and shut that operator out of the panel
// until tomorrow, with Article 16 notices waiting. A review panel found it on
// 2026-09-08.
//
// Two things changed, and only one of them is a defence. The daily window is
// gone, so the worst case is minutes rather than a day — that is the fix, and it
// is what this case pins. The check also moved past the membership test in
// `requestMagicLink`, which stops the limiter filling with strangers' addresses;
// that is hygiene, has no effect visible from outside, and is deliberately not
// dressed up as a case here.
tenancy({
  name: "the mailbox ceiling is measured in an hour, never a day",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn() {
    const { SIGN_IN_MAILBOX_LIMITS } = await import("../src/lib/rate_limit.ts");
    const HOUR = 60 * 60 * 1000;
    assertEquals(SIGN_IN_MAILBOX_LIMITS.length, 1, "one window, so none of them is a day");
    assertEquals(SIGN_IN_MAILBOX_LIMITS[0].windowMs, HOUR);
  },
});

// The clock was the leak. For an operator the route waited on a storage write and
// a letter; for a stranger, on one read. The status was the same 204 either way
// and the time was not, so anybody with a stopwatch could tell who is a member.
// Found by a review panel, 2026-09-15 (SEC-6). The mail server here holds its
// greeting back, so a route that waits for the letter cannot answer in time.
tenancy({
  name: "the sign-in route answers before the letter is sent",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn() {
    const { reset } = await import("../src/lib/rate_limit.ts");
    reset();
    const GREETING_DELAY_MS = 1500;
    let delivered = false;
    const slow = Deno.listen({ hostname: "127.0.0.1", port: 0 });
    (async () => {
      for await (const conn of slow) {
        (async () => {
          const encoder = new TextEncoder();
          const buffer = new Uint8Array(8192);
          try {
            await new Promise((resolve) => setTimeout(resolve, GREETING_DELAY_MS));
            await conn.write(encoder.encode("220 slow\r\n"));
            while ((await conn.read(buffer)) !== null) {
              await conn.write(encoder.encode("250 ok\r\n"));
            }
          } catch {
            // The client closes mid-dialogue; nothing here to report.
          } finally {
            delivered = true;
            try {
              conn.close();
            } catch { /* already closed by the client */ }
          }
        })();
      }
    })();
    // A fresh directory comes with a fresh environment, so the operators are
    // seeded into it again.
    useEnvironment(environment({ MAIL_SMTP_PORT: String((slow.addr as Deno.NetAddr).port) }));
    await seed();

    const started = performance.now();
    assertEquals(await requestLink("boss@alpha.test"), 204);
    const elapsed = performance.now() - started;
    assert(
      elapsed < GREETING_DELAY_MS / 2,
      `the route answered after ${Math.round(elapsed)} ms, i.e. it waited for the letter — ` +
        "a member and a stranger are told apart by the clock",
    );

    // Answering early must not mean doing nothing: the link is still issued and
    // the letter still reaches the mail server, after the answer.
    assertEquals((await tokensEventually("boss@alpha.test", 1)).length, 1, "the link was never issued");
    const deadline = Date.now() + GREETING_DELAY_MS + 2000;
    while (!delivered && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    assert(delivered, "the letter never reached the mail server");
    slow.close();
    reset();
  },
});

tenancy({
  name: "sign-in links that were never clicked do not stay for ever",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn() {
    const { reset } = await import("../src/lib/rate_limit.ts");
    const { pruneMagicLinks } = await import("../src/lib/auth.ts");
    reset();
    assertEquals(await requestLink("boss@alpha.test"), 204);
    assertEquals((await tokensEventually("boss@alpha.test", 1)).length, 1);

    // Nothing is due yet: a link minted a moment ago must survive the sweep, and
    // so must one whose deadline passed within the grace hour.
    assertEquals((await pruneMagicLinks()).removed, 0, "a live link is not swept");
    assertEquals((await magicTokensFor("boss@alpha.test")).length, 1);

    // A day later the same object means nothing to anybody.
    const result = await pruneMagicLinks(Date.now() + 24 * 60 * 60 * 1000);
    assertEquals(result.removed, 1, "an expired link is swept");
    assertEquals((await magicTokensFor("boss@alpha.test")).length, 0);
    reset();
  },
});

// Security plan row 8 (16.11.2026): POST wrote the record at the address's key
// without looking, so a tenant admin could "create" boss@platform.test as its
// own viewer and overwrite the platform administrator. Creating an operator that
// exists is now a conflict; changing one is PATCH, which has its own checks.
tenancy({
  name: "creating an operator who already exists is a conflict, not an overwrite",
  sanitizeOps: false,
  async fn() {
    const taken = await callAs(ALPHA, "POST", "/admin/panel-users", {
      email: "Boss@Platform.test",
      role: "viewer",
    });
    assertEquals(taken.status, 409, "a tenant must not overwrite the platform admin");
    const after = await callAs(PLATFORM, "GET", "/admin/panel-users");
    const row = after.body.find((u: Body) => u.email === "boss@platform.test");
    assertEquals(row?.role, "admin");
    assertEquals(row?.brand, null);
  },
});
