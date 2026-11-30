import type { Pos } from "obsidian";

export interface MetadataBlock {
  error: string | null;
  position: Pos;
  properties: Readonly<Record<string, unknown>> | null;
  target: { heading: string | null; type: string; position: Pos } | null;
}

export interface BlockMetadataApi {
  getBlockMetadata?(path: string): readonly MetadataBlock[] | null;
  getBlockMetadataSafe(path: string): Promise<readonly MetadataBlock[] | null>;
}

interface ApiRecord {
  apiVersion: string;
  isRevoked: boolean;
  api: unknown;
}

/** Select the newest stable contract compatible with ^1.16.0. */
export function selectBlockMetadataApi(records: readonly ApiRecord[]): BlockMetadataApi | null {
  const compatible = records.filter((record) => {
    const version = /^(\d+)\.(\d+)\.(\d+)$/.exec(record.apiVersion);
    return !record.isRevoked && version !== null && Number(version[1]) === 1 && Number(version[2]) >= 16;
  }).sort((a, b) => {
    const av = a.apiVersion.split(".").map(Number);
    const bv = b.apiVersion.split(".").map(Number);
    return bv[1] - av[1] || bv[2] - av[2];
  });
  const api = compatible[0]?.api;
  return api !== null && typeof api === "object" && "getBlockMetadataSafe" in api &&
    typeof api.getBlockMetadataSafe === "function" ? api as BlockMetadataApi : null;
}

export function blockMetadataProblems(block: MetadataBlock): string[] {
  const problems: string[] = [];
  if (block.error !== null || block.properties === null) problems.push(block.error ?? "Metadata must be a YAML mapping.");
  if (block.target === null) problems.push("Metadata has no preceding heading or block.");
  return problems;
}
