import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createBody,
  emptyFilm,
  readEditableFilm,
  shotPrompt,
  stillPrompt,
  validateFilm,
  validateCut,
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

test("unfinished briefs and manually planned cuts can round-trip as editable projects", () => {
  const brief = {
    ...emptyFilm(),
    title: "Last train",
    brief: "A conductor hears an echo.",
  };
  assert.deepEqual(readEditableFilm(brief), brief);
  const manual = { ...brief, shots: [f.shots[0]] };
  assert.deepEqual(readEditableFilm(manual), manual);
  const cut = { ...manual, duration: manual.shots[0].seconds };
  assert.equal(validateCut(cut), cut);
  assert.throws(() => validateCut(manual), /runtime/);
  assert.throws(
    () => readEditableFilm({ ...manual, ratio: "script" }),
    /aspect ratio/,
  );
});

test("the Pier Nine shot list opens with its reviewed frames and preserves multi-camera direction", () => {
  const publicRoot = new URL("../public/pier-nine/", import.meta.url);
  const film = JSON.parse(readFileSync(new URL("shot-list.json", publicRoot), "utf8"));
  assert.equal(validateFilm(film).duration, 45);
  for (const shot of film.shots) {
    for (const reference of shot.refs) {
      assert.ok(readFileSync(new URL(reference + ".webp", publicRoot)).length > 0);
    }
    const prompt = shotPrompt(film, shot);
    assert.ok(prompt.includes(shot.camera));
    assert.ok(prompt.includes(shot.coverage));
    assert.ok(!prompt.includes("Single uninterrupted shot."));
  }
});
