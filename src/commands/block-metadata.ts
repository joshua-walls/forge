import { currentBlockMetadataApi } from "../block-metadata/provider";
import { App, Modal, Notice } from "obsidian";
import { blockMetadataProblems, type MetadataBlock } from "../block-metadata/model";


export async function inspectBlockMetadata(app: App): Promise<void> {
  const rows: { path: string; block: MetadataBlock }[] = [];
  const files = app.vault.getMarkdownFiles();
  for (const file of files) {
    const api = currentBlockMetadataApi();
    if (!api) {
      new Notice("Forge: Block metadata unavailable. Enable Advanced Metadata Cache with API 1.16 or newer within version 1.");
      return;
    }
    const blocks = await api.getBlockMetadataSafe(file.path);
    if (blocks === null || currentBlockMetadataApi() !== api) {
      new Notice("Forge: Block metadata unavailable. Enable its Block metadata module, then run inspection again.");
      return;
    }
    rows.push(...blocks.map((block) => ({ path: file.path, block })));
  }
  if (!currentBlockMetadataApi()) {
    new Notice("Forge: Block metadata provider unavailable.");
    return;
  }
  new BlockMetadataModal(app, files.length, rows).open();
}

class BlockMetadataModal extends Modal {
  constructor(app: App, private notes: number, private rows: { path: string; block: MetadataBlock }[]) {
    super(app);
  }

  onOpen(): void {
    this.modalEl.addClass("forge-modal");
    this.contentEl.createEl("h2", { text: "Block metadata inspection" });
    const issues = this.rows.reduce((count, row) => count + blockMetadataProblems(row.block).length, 0);
    this.contentEl.createEl("p", { text: `${this.notes} notes scanned · ${this.rows.length} metadata blocks · ${issues} issues` });
    this.contentEl.createEl("p", { text: "Read-only inspection. Checks YAML mappings and missing targets; note schema rules do not apply." });
    const body = this.contentEl.createDiv("forge-modal-body");
    for (const { path, block } of this.rows) {
      const section = body.createEl("details");
      const line = block.position.start.line;
      section.createEl("summary", { text: `${path}:${line + 1} — ${block.target?.heading ?? block.target?.type ?? "No target"}` });
      for (const problem of blockMetadataProblems(block)) section.createEl("p", { text: problem });
      section.createEl("pre", { text: JSON.stringify(block.properties, null, 2) });
      section.createEl("button", { text: "Open metadata" }).addEventListener("click", () => {
        this.close();
        void this.app.workspace.openLinkText(path, "", false, { eState: { line } });
      });
    }
    if (!this.rows.length) body.createEl("p", { text: "No block metadata found." });
  }

  onClose(): void { this.contentEl.empty(); }
}
