import assert from "node:assert/strict";
import { it } from "node:test";
import { selectBlockMetadataApi, blockMetadataProblems } from "../src/block-metadata/model.js";

it("selects current compatible provider, rejects revoked and incompatible contracts", () => {
  const old = { getBlockMetadataSafe: async () => [] };
  const latest = { getBlockMetadataSafe: async () => [] };
  const record = (apiVersion: string, api: unknown, isRevoked = false) => ({ apiVersion, api, isRevoked });
  assert.equal(selectBlockMetadataApi([
    record("1.16.0", old), record("1.17.0", latest), record("2.0.0", old), record("1.99.0", old, true),
  ]), latest);
  for (const version of ["1.15.9", "2.0.0", "1.16.0-beta", "bad"]) {
    assert.equal(selectBlockMetadataApi([record(version, old)]), null);
  }
  assert.equal(selectBlockMetadataApi([]), null);
  assert.equal(selectBlockMetadataApi([record("1.16.0", {})]), null);
});

it("reports malformed and orphaned metadata without imposing note fields", () => {
  const position = { start: { line: 0, col: 0, offset: 0 }, end: { line: 2, col: 0, offset: 20 } };
  assert.deepEqual(blockMetadataProblems({ position, properties: { status: "open" }, error: null,
    target: { heading: "Task", type: "heading", position } }), []);
  assert.deepEqual(blockMetadataProblems({ position, properties: null, error: "Invalid YAML", target: null }),
    ["Invalid YAML", "Metadata has no preceding heading or block."]);
});

import { runLintForDocuments, type ForgeDocument } from "../src/linting/model.js";
import { DEFAULT_SETTINGS } from "../src/config/settings.js";
import type { VaultSchema } from "../src/schemas/schema.js";
import { filterRepairableLintResults } from "../src/repairs/model.js";

const schema: VaultSchema = {
  version: "1", frontmatter: {
    required: [{ name: "status", type: "enum", values: ["open", "done"], severity: "error" }],
    optional: [{ name: "count", type: "string", severity: "error" }],
  }, inline: { allowed: [] }, ontology: { relationships: {} }, exempt_paths: [],
  tag_rules: { require_namespace: false, unknown_tags: "off", severity: "warning", allowed_namespaces: [], forbidden_namespaces: [] },
};
const position = { start: { line: 2, col: 0, offset: 10 }, end: { line: 5, col: 0, offset: 45 } };
function block(properties: Record<string, unknown>): import("../src/block-metadata/model.js").MetadataBlock {
  return { error: null, properties, position, target: { heading: "Task", type: "heading", position } };
}
function lint(metadataBlocks?: ForgeDocument["metadataBlocks"], frontmatter?: Record<string, unknown>) {
  return runLintForDocuments({ documents: [{ path: "Work/Test.md", basename: "Test", extension: "md",
    content: "## Task", frontmatter: frontmatter ?? {}, hasFrontmatter: frontmatter !== undefined, metadataBlocks }],
    schema, settings: { ...DEFAULT_SETTINGS, staleReviewEnabled: false } });
}
it("enabled block metadata replaces the missing-frontmatter requirement only for notes containing blocks", () => {
  assert.deepEqual(lint([block({ status: "open" })]).results, []);
  assert.deepEqual(lint().results.map(r => r.rule), ["no_frontmatter"]);
  assert.deepEqual(lint([]).results.map(r => r.rule), ["no_frontmatter"]);
});
it("validates each block independently, preserving locations and excluding note repairs", () => {
  const run = lint([block({ status: "open" }), block({ status: "wrong" }), block({})]);
  assert.deepEqual(run.errors.map(r => r.rule), ["block_metadata_enum_value", "block_metadata_required_field"]);
  assert.equal(run.errors[0].range?.start.line, 2);
  assert.match(run.errors[0].message, /Block 'Task'/);
  assert.deepEqual(filterRepairableLintResults(run.results, "errors_and_warnings"), []);
});
it("validates existing frontmatter separately and keeps malformed blocks actionable", () => {
  assert.equal(lint([block({ status: "open" })], { status: "bad" }).errors[0].rule, "enum_value");
  const broken = { ...block({}), properties: null, error: "Bad YAML" };
  assert.deepEqual(lint([broken]).errors.map(r => r.rule), ["block_metadata_invalid"]);
  assert.deepEqual(lint([{ ...block({status: "open"}), target: null }]).errors.map(r => r.rule), ["block_metadata_invalid"]);
  assert.equal(lint(undefined, { status: "bad" }).errors[0].rule, "enum_value");
});
