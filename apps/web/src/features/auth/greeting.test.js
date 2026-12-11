import assert from "node:assert/strict";
import test from "node:test";
import { greetingLine } from "./greeting.js";

test("saluda con el nombre solo cuando existe", () => {
  const morning = new Date(2026, 11, 10, 9, 0, 0);
  assert.equal(greetingLine(morning, "Sylvia"), "Buenos días, Sylvia");
  assert.equal(greetingLine(morning, "  "), "Buenos días");
  assert.equal(greetingLine(morning), "Buenos días");
});

test("cambia el saludo según la hora", () => {
  assert.equal(greetingLine(new Date(2026, 11, 10, 15, 0, 0)), "Buenas tardes");
  assert.equal(greetingLine(new Date(2026, 11, 10, 21, 0, 0)), "Buenas noches");
});
