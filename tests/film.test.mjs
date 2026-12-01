import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createBody,
  shotPrompt,
  stillPrompt,
  validateFilm,
} from "../src/film.js";
const f = JSON.parse(
  readFileSync(new URL("../public/ai-hunter.json", import.meta.url)),
);
test("AI Hunter cut has twelve shots covering exactly 48 seconds", () => {
  assert.equal(validateFilm(f).shots.length, 12);
  assert.equal(f.duration, 48);
});
test("writing style never enters either provider prompt", () => {
  const k = { ...f, writingStyle: "PRIVATE_EDITORIAL_MARKER" };
  for (const fn of [shotPrompt, stillPrompt])
    assert.ok(!fn(k, k.shots[0]).includes(k.writingStyle));
});
test("first frame and flexible reference requests are separate", () => {
  assert.throws(() =>
    createBody({ first: true, images: [], seconds: 3, ratio: "9:16" }),
  );
  const x = createBody({
    prompt: "turn",
    first: true,
    images: ["im"],
    seconds: 3,
    ratio: "9:16",
  });
  assert.equal(x.duration, 4);
  assert.equal(x.ratio, "adaptive");
  assert.equal(x.content[1].role, "first_frame");
  const r = createBody({
    prompt: "turn",
    images: ["im"],
    seconds: 4,
    ratio: "9:16",
  });
  assert.equal(r.ratio, "9:16");
  assert.equal(r.content[1].role, "reference_image");
});
test("bad timeline totals, duplicate IDs and invalid shots are rejected", () => {
  assert.throws(() => validateFilm({ ...f, duration: 45 }));
  assert.throws(() => validateFilm({ ...f, shots: [f.shots[0], f.shots[0]] }));
  assert.throws(() => createBody({ ratio: "9:16", seconds: 0 }));
});
