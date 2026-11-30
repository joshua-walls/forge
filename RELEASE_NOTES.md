# Forge 3.2.0

Forge 3.2.0 adds optional Advanced Metadata Cache integration for schema validation of properties attached to headings and blocks.

## Added

- Vault Lint and current-note lint validate each `advanced-metadata-cache` metadata fence independently against the vault schema's required and optional frontmatter fields.
- Notes containing block metadata can omit duplicate note frontmatter while the integration is active. Existing note frontmatter is validated separately.
- Block findings identify the heading or block and source line. Invalid YAML, missing targets, missing required fields, and invalid property values produce actionable findings.
- **Forge: Inspect block metadata** displays properties and syntax/target problems, with navigation to the metadata source.

## Fixed

- Switching Advanced Metadata Cache or its Block metadata module invalidates cached current-note results and automatically rechecks the active note within about one second. A previous clean result no longer persists after disabling the integration.

## Compatibility and limits

- Forge's minimum Obsidian version remains `1.10.0`. The optional integration requires Advanced Metadata Cache with a compatible API contract `^1.16.0` and its Block metadata module enabled. The tested provider, Advanced Metadata Cache `2.7.2`, requires Obsidian `1.15.1` or newer.
- When the provider is absent, incompatible, or its block module is disabled, Forge retains traditional frontmatter validation. Notes without metadata blocks still require frontmatter.
- Each fence is a separate schema subject. Properties are not merged between fences or into note frontmatter.
- Block findings cannot enter frontmatter repair. Automatic block editing and repair are not included.
- Shape validation, vault-level uniqueness, and note review cycles remain note-level features. They do not interpret block properties.
- Vault-wide reports remain snapshots; run Vault Lint again after changing the integration state.
- No note or settings migration is required.

## Verification

- Automated regression tests cover independent block validation, traditional fallback, malformed and orphaned metadata, provider compatibility, repair exclusion, and cached status invalidation on plugin/module changes.
- Desktop Obsidian `1.15.1` testing confirmed a clean block-only note, the expected invalid-block findings, and missing-frontmatter errors when either the provider or its block module is off.
- Live plugin-toggle testing confirmed automatic current-note status refresh. Phone behavior remains unverified.
