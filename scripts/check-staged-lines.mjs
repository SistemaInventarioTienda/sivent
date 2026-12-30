import { execFileSync } from "node:child_process";
import { extname } from "node:path";

const limit = 300;
const excluded = new Set([".github", "docs", ".vscode"]);
const extensions = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".rs",
  ".css",
  ".html",
  ".sql",
]);

try {
  const files = execFileSync(
    "git",
    ["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"],
    {
      encoding: "utf8",
    },
  )
    .split("\0")
    .filter(
      (file) =>
        !excluded.has(file.split("/")[0]) &&
        extensions.has(extname(file).toLowerCase()),
    );

  let errors = false;
  for (const file of files) {
    const content = execFileSync("git", ["show", `:${file}`], {
      encoding: "utf8",
    });
    const lines =
      content === ""
        ? 0
        : content.split("\n").length - Number(content.endsWith("\n"));
    if (lines > limit) {
      console.error(`${file}: ${lines} lines (maximum: ${limit}).`);
      errors = true;
    }
  }
  if (errors) {
    console.error("Split files exceeding the limit before committing.");
    process.exitCode = 1;
  }
} catch (error) {
  console.error("Could not validate staged files:", error.message);
  process.exitCode = 1;
}
