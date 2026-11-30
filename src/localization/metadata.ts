import type { LocalizedMetadata } from "./types";

export type LocalizedMetadataMap = ReadonlyMap<
  LocalizedMetadata["locale"],
  LocalizedMetadata
>;

export function createLocalizedMetadataMap(
  metadata: readonly LocalizedMetadata[],
): LocalizedMetadataMap {
  return new Map(metadata.map((entry) => [entry.locale, entry]));
}
