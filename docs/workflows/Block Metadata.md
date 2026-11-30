# Block metadata

Run **Forge: Inspect block metadata** to inspect heading and block properties supplied by Advanced Metadata Cache. This is an optional integration; install and enable that plugin and switch on its **Block metadata** module. Forge requires a compatible published API contract within version 1, starting at 1.16.0.

Place a fenced `advanced-metadata-cache` YAML mapping beneath the heading or paragraph it describes. The provider determines the target and supported Markdown locations.

Inspection shows note and metadata-block counts, properties, malformed YAML and missing targets. Expand an entry and select **Open metadata** to open its source line. Results are a snapshot; run inspection again after editing. If the provider disappears during scanning, Forge discards the incomplete results and reports unavailability.

## Schema validation

With a compatible provider and its Block metadata module enabled, regular Vault Lint and current-note lint validate each metadata fence against the vault schema's required and optional frontmatter fields. Properties remain independent: a field in one block never satisfies another block's requirements. Existing note frontmatter, when present, is checked separately.

A note containing metadata blocks does not also need a frontmatter block. Notes without metadata blocks still require frontmatter. With the provider absent, incompatible, or its module disabled, traditional frontmatter behavior applies unchanged. Switching the provider or module invalidates cached current-note results and rechecks the active note automatically, within about one second. Other cached notes are invalidated. Vault-wide reports remain snapshots; run Vault Lint again to refresh those reports.

Block findings identify the target and fence line in their messages and use `block_metadata_` rule names. Malformed YAML and fences without a target produce errors. Block findings are excluded from frontmatter repair to avoid writing changes to the wrong place. Vault-level uniqueness, note review cycles, and Shape Lint remain note-level checks; they do not merge or interpret block properties.

The inspector remains a read-only property browser and syntax/target check. Schema findings appear in normal lint results and the health dashboard. Block property editing, automatic repairs, merged fences and custom block schemas are not included.


## Example

This note has no frontmatter. Its heading carries the metadata instead:

````markdown
## Release task

```advanced-metadata-cache
type: reference
status: evergreen
tags: [topic/testing]
created: 2026-11-26
updated: 2026-11-30
ai_private: false
review_cycle: never
```
````

Adapt these fields and allowed values to your own schema. The example is not universally valid: a schema requiring additional fields still requires those fields in each block. A field such as `status: open` passes only if your schema allows `open`.

## Verify the integration

1. Enable Advanced Metadata Cache and its **Block metadata** module. The tested provider version is 2.7.2, requiring Obsidian 1.15.1 or newer.
2. Create a block-only note whose properties satisfy your schema. Current-note lint should show **Clear**.
3. Change an enum value to an invalid value. Forge should show `block_metadata_enum_value` with the target and line.
4. Break the YAML or place the fence before any heading or paragraph. Forge should show `block_metadata_invalid`.
5. Disable the block module or the entire provider. The block-only note should now show `no_frontmatter`; the current-note result refreshes automatically within about one second.
6. Re-enable the integration. The valid block-only note should become clean again.

The inspector lists valid and invalid blocks together. A listed block is not necessarily an error. The inspector checks YAML and targets; use regular lint for schema checks.
