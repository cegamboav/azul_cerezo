import assert from "node:assert/strict";
import test from "node:test";
import { PORTAL_PATH, PUBLIC_NAV, QUOTE_HREF } from "./home-links.js";

test("el portal público entra al login existente", () => {
  assert.equal(PORTAL_PATH, "/login");
});

test("solicitar cotización se queda en la página y no llama al API", () => {
  assert.equal(QUOTE_HREF.startsWith("#"), true);
  assert.equal(QUOTE_HREF.includes("quote-requests"), false);
});

test("la navegación pública solo usa anclas internas", () => {
  assert.deepEqual(
    PUBLIC_NAV.map((item) => item.href),
    ["#services", "#how-it-works", "#about", "#contact"],
  );
});
