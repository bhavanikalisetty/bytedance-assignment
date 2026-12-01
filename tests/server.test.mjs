import test from "node:test";
import assert from "node:assert/strict";
import handler from "../api/studio.js";
function call(body, headers = {}) {
  const result = {
    statusCode: 200,
    setHeader() {},
    status(n) {
      this.statusCode = n;
      return this;
    },
    json(x) {
      this.value = x;
      return this;
    },
  };
  return handler({ method: "POST", body, headers }, result).then(() => result);
}
test("create submits one task using only the provided account and fixed video endpoint", async (t) => {
  const observed = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    observed.push({ url, options });
    return Response.json({ id: "cgt-test-001" });
  });
  const r = await call(
    {
      op: "create",
      prompt: "A kite turns.",
      ratio: "9:16",
      seconds: 3,
      images: [],
    },
    { "x-provider-key": "test-only" },
  );
  assert.equal(r.statusCode, 200);
  assert.equal(r.value.id, "cgt-test-001");
  assert.equal(observed.length, 1);
  assert.equal(
    observed[0].url,
    "https://ark.ap-southeast.bytepluses.com/api/v3/contents/generations/tasks",
  );
  assert.equal(JSON.parse(observed[0].options.body).duration, 4);
  assert.ok(!JSON.stringify(r.value).includes("test-only"));
});
test("an unconnected request stops before a provider call", async (t) => {
  t.mock.method(globalThis, "fetch", () =>
    assert.fail("unexpected network call"),
  );
  const r = await call({ op: "status", id: "cgt-test-001" });
  assert.equal(r.statusCode, 400);
});
test("a legacy access code cannot run a generation on a hosted key", async (t) => {
  t.mock.method(globalThis, "fetch", () => assert.fail("unexpected network call"));
  const previous = [process.env.STUDIO_ACCESS_CODE, process.env.STUDIO_ARK_KEY];
  process.env.STUDIO_ACCESS_CODE = "fixture-code";
  process.env.STUDIO_ARK_KEY = "fixture-host-key";
  try {
    const result = await call(
      { op: "create", prompt: "A kite turns.", ratio: "9:16", seconds: 4 },
      { "x-studio-code": "fixture-code" },
    );
    assert.equal(result.statusCode, 400);
    assert.match(result.value.error, /Connections/);
  } finally {
    for (const [index, key] of ["STUDIO_ACCESS_CODE", "STUDIO_ARK_KEY"].entries()) {
      if (previous[index] === undefined) delete process.env[key];
      else process.env[key] = previous[index];
    }
  }
});
test("visual reviewer returns structured feedback; editorial style only accompanies copy", async (t) => {
  const inputs = [];
  t.mock.method(globalThis, "fetch", async (_, o) => {
    const data = JSON.parse(o.body);
    inputs.push(data);
    const text =
      inputs.length === 1
        ? JSON.stringify({
            verdict: "inspect",
            observations: "The hand is hidden.",
            action: "Hold the open hand.",
          })
        : "Editorial treatment";
    return Response.json({
      output: [{ type: "message", content: [{ type: "output_text", text }] }],
    });
  });
  const headers = { "x-provider-key": "test-only" };
  const r = await call(
    {
      op: "review",
      images: ["data:image/jpeg;base64,YQ=="],
      prompt: "Arrival of the kite.",
      style: "HUMAN-VOICE",
    },
    headers,
  );
  assert.equal(r.value.verdict, "inspect");
  assert.ok(!JSON.stringify(inputs[0]).includes("HUMAN-VOICE"));
  const copy = await call(
    { op: "copy", brief: "A kite arrives.", style: "HUMAN-VOICE" },
    headers,
  );
  assert.equal(copy.value.text, "Editorial treatment");
  assert.ok(JSON.stringify(inputs[1]).includes("HUMAN-VOICE"));
});
