export type SyncCollection = "savedKhatiyans" | "ownerPresets" | "warishPresets";
export type SyncTombstones = Record<SyncCollection, Record<string, number>>;

const TOMBSTONES_KEY = "khatiyan_cloud_sync_tombstones_v1";
export const SYNC_DATA_UPDATED_EVENT = "khatiyan-local-data-updated";

const emptyTombstones = (): SyncTombstones => ({
  savedKhatiyans: {},
  ownerPresets: {},
  warishPresets: {},
});

export const readSyncTombstones = (): SyncTombstones => {
  try {
    const raw = localStorage.getItem(TOMBSTONES_KEY);
    if (!raw) return emptyTombstones();
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return emptyTombstones();

    const source = parsed as Record<string, unknown>;
    const result = emptyTombstones();
    (Object.keys(result) as SyncCollection[]).forEach((collection) => {
      const entries = source[collection];
      if (!entries || typeof entries !== "object" || Array.isArray(entries)) return;
      Object.entries(entries).forEach(([id, timestamp]) => {
        if (typeof timestamp === "number" && Number.isFinite(timestamp)) result[collection][id] = timestamp;
      });
    });
    return result;
  } catch (error) {
    console.error("Error reading cloud sync metadata:", error);
    return emptyTombstones();
  }
};

export const writeSyncTombstones = (tombstones: SyncTombstones): void => {
  localStorage.setItem(TOMBSTONES_KEY, JSON.stringify(tombstones));
};

export const recordSyncDeletion = (collection: SyncCollection, id: string, deletedAt = Date.now()): void => {
  const tombstones = readSyncTombstones();
  tombstones[collection][id] = Math.max(tombstones[collection][id] ?? 0, deletedAt);
  writeSyncTombstones(tombstones);
  notifySyncDataUpdated();
};

export const notifySyncDataUpdated = (): void => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(SYNC_DATA_UPDATED_EVENT));
};
