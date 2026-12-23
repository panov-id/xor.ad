// T-082.7.14: the fixes that keep the eight chosen screens at zero in the design walk (app/design-audit/measure.mjs). The
// walk takes an hour and runs on demand; these hold the rules in the stylesheet between two walks.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const css = readFileSync(new URL("../../tokens/nd4.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
/** The declarations of the rule whose selector is written exactly so. */
function rule(selector: string): string {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`(?:^|[\\n}{])\\s*${esc}\\s*\\{([^}]*)\\}`));
  assert.ok(m, `no rule «${selector}» in nd4.css`);
  return m[1];
}
const has = (selector: string, decl: string) => assert.ok(rule(selector).includes(decl), `${selector}: «${decl}» is gone`);

test("white words on an accent button: no stop lighter than the accent", () => {
  has(".nd-cta", "linear-gradient(145deg, var(--accent) 55%,");
  has(`:root:root[data-theme][data-time="day"]:is([data-accent="carnelian"], [data-accent="peridot"], [data-accent="turquoise"], [data-accent="lapis"], [data-accent="amethyst"], [data-accent="tourmaline"])`, "--kit-d0714d: var(--accent)");
  has(`[data-testid="place-chosen"] ~ span`, "color: #fff !important");
});

test("small pale words are not faded further", () => {
  assert.ok(!/\.nd-dim\s*\{[^}]*opacity/.test(css), ".nd-dim fades the version again");
  assert.ok(!rule(".nd-group[data-closed]").includes("opacity"), "the closed groups of the paper code are faded again");
  has(`[data-testid="nav-laptop"] > span:last-child`, "opacity: 1 !important");
  has(`:root[data-time="day"] [data-testid="nav-laptop"] > [data-testid^="tab-"][style*="kit-f0d9cd"]`, "var(--accent) 80%, #000");
  has(`[data-nd4^="wizard"] div[style*="blur("]`, "opacity: 1 !important");
});

test("what a finger hits is 44px high", () => {
  has(".nd-legal a", "min-height: 44px");
  has(".nd-legal a", "min-width: 44px");
  has(`[data-testid="intro-close"]`, "min-height: 44px");
});

test("the place and the paper check are not stretched or hollow", () => {
  has(`[data-testid="place-step"]`, "flex: 0 1 96px !important");
  has(`[data-testid="place-found"] > [data-testid^="place-"] > div > span`, "display: block");
  has(`[data-screen="register-3-check"] .nd-groups`, "margin-top: 14vh");
});
