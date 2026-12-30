import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import assert from "node:assert/strict";

const script = fileURLToPath(
  new URL("./check-staged-lines.mjs", import.meta.url),
);

test("checks staged content, the limit, and deletions", () => {
  const dir = mkdtempSync(join(tmpdir(), "sivent-lines-"));
  const env = { ...process.env };
  delete env.GIT_DIR;
  delete env.GIT_WORK_TREE;
  delete env.GIT_INDEX_FILE;
  const git = (...args) =>
    execFileSync("git", args, { cwd: dir, env, stdio: "pipe" });
  const validate = () =>
    spawnSync(process.execPath, [script], { cwd: dir, env, encoding: "utf8" });

  try {
    git("init");
    writeFileSync(join(dir, "example.ts"), "line\n".repeat(300));
    git("add", "example.ts");
    writeFileSync(join(dir, "example.ts"), "line\n".repeat(301));
    assert.equal(validate().status, 0, "uses the index and accepts 300 lines");
    git("add", "example.ts");
    const result = validate();
    assert.equal(result.status, 1);
    assert.match(result.stderr, /example\.ts: 301 lines/);
    git("rm", "--cached", "example.ts");
    assert.equal(validate().status, 0);
    for (const folder of [".github", "docs", ".vscode"]) {
      mkdirSync(join(dir, folder));
      writeFileSync(join(dir, folder, "example.js"), "line\n".repeat(301));
      git("add", `${folder}/example.js`);
    }
    assert.equal(
      validate().status,
      0,
      "excludes documentation and configuration directories",
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
