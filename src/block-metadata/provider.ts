import { selectBlockMetadataApi } from "./model";

export function currentBlockMetadataApi() {
  // Published obsidian-lib wire protocol. Never create or retain registry entries.
  const host = window as Window & {
    __obsidianLib?: { pluginApiRegistry?: { value?: { records?: Record<string, Parameters<typeof selectBlockMetadataApi>[0]> } } };
  };
  return selectBlockMetadataApi(host.__obsidianLib?.pluginApiRegistry?.value?.records?.["advanced-metadata-cache"] ?? []);
}

