import { z } from "zod";

export const PublishedPortalSnapshotSchema = z.record(z.string(), z.unknown());

export type PublishedPortalSnapshot = z.infer<typeof PublishedPortalSnapshotSchema>;

export function parsePublishedPortalSnapshot(snapshot: unknown): PublishedPortalSnapshot {
  return PublishedPortalSnapshotSchema.parse(snapshot);
}
