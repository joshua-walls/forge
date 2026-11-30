import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { it } from "node:test";

const require = createRequire(import.meta.url);
const path = require.resolve("../.tmp-test/src/linting/active-file-service.js");
const localRequire = createRequire(path);

it("invalidates cached passes on provider and module transitions, even with idle lint off", async () => {
  const file = { path: "Work/Test.md", extension: "md" };
  let enabled = true;
  let moduleEnabled = true;
  const api = { getBlockMetadata: () => moduleEnabled ? [] : null };
  const timers = new Map();
  let nextTimer = 0;
  const exports = {};
  runInNewContext(readFileSync(path, "utf8"), {
    exports, console,
    window: { setTimeout: (callback) => { timers.set(++nextTimer, callback); return nextTimer; }, clearTimeout: (id) => timers.delete(id) },
    require: (name) => {
      if (name === "obsidian") return { Notice: class {}, MarkdownView: class {} };
      if (name.includes("block-metadata/provider")) return { currentBlockMetadataApi: () => enabled ? api : null };
      if (name === "../utils/files") return { isMarkdownFile: (value) => value?.extension === "md" };
      return localRequire(name);
    },
  });
  const plugin = {
    renderHealthDashboardViews() {},
    lintService: { runLintForFile: async () => {
      const results = enabled && moduleEnabled ? [] : [{ file: file.path, severity: "error", rule: "no_frontmatter", message: "No frontmatter" }];
      return { results, errors: results, warnings: [], infos: [], reviewItems: [], envelope: { notes_scanned: 1 } };
    } },
  };
  const service = new exports.ActiveFileLintService({ workspace: { getActiveFile: () => file } }, plugin,
    { activeFileLintAutoMode: "off", shapesEnabled: false });
  service.currentMarkdownFilePath = file.path;
  service.checkMetadataProvider();
  await service.lintFile(file);
  assert.equal(service.currentFileStatus().errors, 0);
  async function transition(change, expectedErrors) {
    change();
    service.checkMetadataProvider();
    assert.equal(service.currentFileStatus(), null, "previous pass must disappear immediately");
    for (const [id, callback] of timers) { timers.delete(id); callback(); }
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(service.currentFileStatus().errors, expectedErrors);
  }
  await transition(() => { enabled = false; }, 1);
  await transition(() => { enabled = true; }, 0);
  await transition(() => { moduleEnabled = false; }, 1);
  await transition(() => { moduleEnabled = true; }, 0);
});
