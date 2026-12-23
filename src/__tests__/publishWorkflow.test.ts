/**
 * Release notes and the Run workflow changelog are text a person typed. Pasted
 * into a `run:` script with `${{ }}` they become shell: a backtick runs as a
 * command and a quote ends the string. They reach the script as env vars
 * instead (ConjureOS bug hunt B14).
 */
import { describe, expect, it } from "vitest";
import workflow from "../../.github/workflows/publish-store.yml?raw";

/** Every `run:` script in the workflow, one-line and block, with its step's name. */
function runScripts(): { step: string; script: string }[] {
  const out: { step: string; script: string }[] = [];
  let step = "";
  let block: { step: string; script: string } | null = null;
  for (const line of workflow.split("\n")) {
    if (block && (line.trim() === "" || /^ {10}/.test(line))) {
      block.script += `${line}\n`;
      continue;
    }
    block = null;
    const name = /^ {6}- name: (.+)$/.exec(line);
    if (name) step = name[1]!;
    const run = /^ {8}run: (.*)$/.exec(line);
    if (!run) continue;
    const entry = { step, script: /^[|>]/.test(run[1]!) ? "" : run[1]! };
    out.push(entry);
    if (entry.script === "") block = entry;
  }
  return out;
}

describe("the publish workflow's scripts", () => {
  it("never paste ${{ }} into the shell", () => {
    const scripts = runScripts();
    expect(scripts.map((s) => s.step)).toContain("Resolve changelog");
    for (const { step, script } of scripts) {
      expect(script, step).not.toBe("");
      expect(script, step).not.toContain("${{");
    }
  });

  it("take the changelog from the release, or from the Run workflow box", () => {
    expect(workflow).toMatch(/^ {10}REL_BODY: \$\{\{ github\.event\.release\.body \}\}$/m);
    expect(workflow).toMatch(/^ {10}REL_NAME: \$\{\{ github\.event\.release\.name \}\}$/m);
    expect(workflow).toMatch(/^ {10}REL_TAG: \$\{\{ github\.event\.release\.tag_name \}\}$/m);
    expect(workflow).toMatch(/^ {10}DISPATCH_CHANGELOG: \$\{\{ github\.event\.inputs\.changelog \}\}$/m);
  });
});
