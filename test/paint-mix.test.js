import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  mixPigmentsKM,
  deltaE76,
  deltaE2000,
  matchScoreFromDeltaE,
} from "../src/paint-mix.js";

test("Kubelka-Munk Blue + Yellow produces a real green (G dominates R and B)", () => {
  const result = mixPigmentsKM([
    { hex: "#F9D62E", weight: 3 }, // Cadmium Yellow
    { hex: "#0B5394", weight: 1 }, // Phthalo Blue
  ]);
  const [r, g, b] = result.rgb;
  assert.ok(g > r, `Expected green channel (${g}) > red (${r}) for ${result.hex}`);
  assert.ok(g > b, `Expected green channel (${g}) > blue (${b}) for ${result.hex}`);
});

test("Identical colors yield Delta E = 0 and 100 match score", () => {
  assert.equal(deltaE76("#1E7C5C", "#1E7C5C"), 0);
  assert.equal(deltaE2000("#1E7C5C", "#1E7C5C"), 0);
  assert.equal(matchScoreFromDeltaE(0), 100);
});

test("CIEDE2000 is symmetric and ranks close hues nearer than opposite hues", () => {
  const close = deltaE2000("#1E7C5C", "#248968");
  const far = deltaE2000("#1E7C5C", "#D93228");
  assert.ok(Math.abs(close - deltaE2000("#248968", "#1E7C5C")) < 1e-9);
  assert.ok(close < far);
  assert.ok(matchScoreFromDeltaE(close) > matchScoreFromDeltaE(far));
});

test("All reference studio recipes mix cleanly to valid hex colors", () => {
  const dataset = JSON.parse(
    readFileSync(new URL("../data/studio-pigments.json", import.meta.url), "utf8")
  );
  const byId = new Map(dataset.pigments.map((p) => [p.id, p.hex]));
  for (const recipe of dataset.reference_recipes) {
    const parts = recipe.parts.map((p) => ({
      hex: byId.get(p.id),
      weight: p.weight,
    }));
    const mixed = mixPigmentsKM(parts);
    assert.match(mixed.hex, /^#[0-9A-F]{6}$/);
  }
});
