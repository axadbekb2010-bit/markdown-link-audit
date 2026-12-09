import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { run } from "./index.mjs";
test("behavior 1", async () =>
  assert.deepEqual(
    await run({
      files: {
        "README.md": "[ok](docs/a.md) [bad](missing.md)",
        "docs/a.md": "[escape](../../x)",
      },
    }),
    [
      { file: "README.md", target: "missing.md", reason: "missing file" },
      { file: "docs/a.md", target: "../../x", reason: "outside root" },
    ],
  ));
test("behavior 2", async () =>
  assert.deepEqual(
    await run({
      files: {
        "a.md": "[web](https://example.com) [self](#x) ![x](a%20b.png)",
        "a b.png": "",
      },
    }),
    [],
  ));
test("behavior 3", async () =>
  assert.deepEqual(
    await run({ files: { "a.md": "```md\n[x](missing)\n```" } }),
    [],
  ));
test("invalid input 1", async () =>
  assert.rejects(async () => run({ files: null })));
test("CLI uses stdin and returns JSON", () => {
  const r = spawnSync(process.execPath, ["cli.mjs"], {
    input:
      '{"files":{"README.md":"[ok](docs/a.md) [bad](missing.md)","docs/a.md":"[escape](../../x)"}}',
    encoding: "utf8",
  });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), [
    { file: "README.md", target: "missing.md", reason: "missing file" },
    { file: "docs/a.md", target: "../../x", reason: "outside root" },
  ]);
});
test("CLI rejects malformed JSON", () => {
  const r = spawnSync(process.execPath, ["cli.mjs"], {
    input: "{",
    encoding: "utf8",
  });
  assert.equal(r.status, 1);
  assert.ok(r.stderr.length > 0);
});

test("library preserves the caller input", async () => {
  const input = JSON.parse(
    '{"files":{"README.md":"[ok](docs/a.md) [bad](missing.md)","docs/a.md":"[escape](../../x)"}}',
  );
  const copy = structuredClone(input);
  await run(input);
  assert.deepEqual(input, copy);
});
test("CLI accepts a JSON file path", () => {
  const r = spawnSync(process.execPath, ["cli.mjs", "example.json"], {
    encoding: "utf8",
  });
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotThrow(() => JSON.parse(r.stdout));
});
test("CLI reports unreadable input files", () => {
  const r = spawnSync(
    process.execPath,
    ["cli.mjs", "__missing_input_file__.json"],
    { encoding: "utf8" },
  );
  assert.equal(r.status, 1);
  assert.equal(r.stdout, "");
  assert.ok(r.stderr.length > 0);
});

test("URL-encoded traversal is rejected", () =>
  assert.deepEqual(run({ files: { "a.md": "[x](%2e%2e/outside)" } }), [
    { file: "a.md", target: "%2e%2e/outside", reason: "outside root" },
  ]));
