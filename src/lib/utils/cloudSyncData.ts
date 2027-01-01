import {
  listEntries,
  replaceEntriesFromSync,
  SavedKhatiyanEntry,
} from "@/lib/utils/khatiyanLibrary";
import {
  HeirTemplate,
  OwnerPreset,
  loadHeirTemplates,
  loadOwnerPresets,
  replaceHeirTemplatesFromSync,
  replaceOwnerPresetsFromSync,
} from "@/lib/utils/presets";
import { readSyncTombstones, SyncCollection, SyncTombstones, writeSyncTombstones } from "@/lib/utils/syncMetadata";

export type SyncRecord<T> = {
  id: string;
  updatedAt: number;
  deletedAt?: number;
  data?: T;
};

export type CloudSyncPayload = {
  version: 1;
  updatedAt: number;
  savedKhatiyans: SyncRecord<SavedKhatiyanEntry>[];
  ownerPresets: SyncRecord<OwnerPreset>[];
  warishPresets: SyncRecord<HeirTemplate>[];
};

const ACTIVE_ACCOUNT_KEY = "khatiyan_cloud_sync_active_account_v1";
const ACCOUNT_CACHE_PREFIX = "khatiyan_cloud_sync_account_";
export const CLOUD_LIBRARY_UPDATED_EVENT = "khatiyan-cloud-library-updated";

const publishCloudLibrary = (accountId: string, records: SyncRecord<SavedKhatiyanEntry>[]) => {
  if (typeof window === "undefined") return;
  const entries = records
    .filter((record): record is SyncRecord<SavedKhatiyanEntry> & { data: SavedKhatiyanEntry } =>
      record.deletedAt === undefined && Boolean(record.data),
    )
    .map((record) => record.data)
    .sort((a, b) => b.updatedAt - a.updatedAt);
  window.dispatchEvent(
    new CustomEvent(CLOUD_LIBRARY_UPDATED_EVENT, {
      detail: { accountId, entries },
    }),
  );
};

const recordVersion = (record: SyncRecord<unknown>) => Math.max(record.updatedAt, record.deletedAt ?? 0);

const emptyPayload = (): CloudSyncPayload => ({
  version: 1,
  updatedAt: 0,
  savedKhatiyans: [],
  ownerPresets: [],
  warishPresets: [],
});

const toRecords = <T extends { id: string; updatedAt?: number }>(
  values: T[],
  tombstones: Record<string, number>,
  updatedAt: (value: T) => number,
): SyncRecord<T>[] => {
  const records: SyncRecord<T>[] = values.map((value) => ({
    id: value.id,
    updatedAt: updatedAt(value),
    data: value,
  }));
  const liveIds = new Set(values.map((value) => value.id));
  Object.entries(tombstones).forEach(([id, deletedAt]) => {
    if (!liveIds.has(id)) records.push({ id, updatedAt: deletedAt, deletedAt });
  });
  return records;
};

export const collectLocalSyncPayload = (): CloudSyncPayload => {
  const tombstones = readSyncTombstones();
  return {
    version: 1,
    updatedAt: Date.now(),
    savedKhatiyans: toRecords(
      listEntries(),
      tombstones.savedKhatiyans,
      (entry) => entry.updatedAt || entry.createdAt || 0,
    ),
    ownerPresets: toRecords(loadOwnerPresets(), tombstones.ownerPresets, (preset) => preset.updatedAt ?? 0),
    warishPresets: toRecords(loadHeirTemplates(), tombstones.warishPresets, (template) => template.updatedAt ?? 0),
  };
};

export const switchLocalSyncAccount = (accountId: string): void => {
  const activeAccount = localStorage.getItem(ACTIVE_ACCOUNT_KEY);
  if (activeAccount === accountId) return;

  if (activeAccount) {
    localStorage.setItem(`${ACCOUNT_CACHE_PREFIX}${activeAccount}`, JSON.stringify(collectLocalSyncPayload()));
    const cachedData = localStorage.getItem(`${ACCOUNT_CACHE_PREFIX}${accountId}`);
    const nextAccountData = cachedData ? parseCloudSyncPayload(JSON.parse(cachedData)) : emptyPayload();
    applyCloudSyncPayload(nextAccountData);
  }

  localStorage.setItem(ACTIVE_ACCOUNT_KEY, accountId);
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isSyncRecord = <T>(value: unknown, isData: (data: unknown) => data is T): value is SyncRecord<T> => {
  if (!isRecord(value) || typeof value.id !== "string" || !value.id.trim()) return false;
  if (typeof value.updatedAt !== "number" || !Number.isFinite(value.updatedAt)) return false;
  if (value.deletedAt !== undefined && (typeof value.deletedAt !== "number" || !Number.isFinite(value.deletedAt))) {
    return false;
  }
  if (value.deletedAt !== undefined) return true;
  return isData(value.data) && (value.data as { id?: unknown }).id === value.id;
};

const isSavedKhatiyan = (value: unknown): value is SavedKhatiyanEntry =>
  isRecord(value) &&
  typeof value.id === "string" &&
  typeof value.name === "string" &&
  isRecord(value.header) &&
  Array.isArray(value.owners) &&
  Array.isArray(value.dags) &&
  typeof value.createdAt === "number" &&
  typeof value.updatedAt === "number";

const isOwnerPreset = (value: unknown): value is OwnerPreset =>
  isRecord(value) &&
  typeof value.id === "string" &&
  typeof value.name === "string" &&
  Array.isArray(value.owners) &&
  (value.area === undefined || typeof value.area === "string") &&
  (value.updatedAt === undefined || typeof value.updatedAt === "number");

const isHeirTemplate = (value: unknown): value is HeirTemplate =>
  isRecord(value) &&
  typeof value.id === "string" &&
  typeof value.name === "string" &&
  Array.isArray(value.heirs) &&
  (value.area === undefined || typeof value.area === "string") &&
  (value.updatedAt === undefined || typeof value.updatedAt === "number");

const validateRecords = <T>(records: unknown, isData: (data: unknown) => data is T): SyncRecord<T>[] => {
  if (!Array.isArray(records) || !records.every((record) => isSyncRecord(record, isData))) {
    throw new Error("ক্লাউড থেকে পাওয়া সিঙ্ক ডেটা সঠিক নয়");
  }
  return records;
};

export const parseCloudSyncPayload = (value: unknown): CloudSyncPayload => {
  if (
    !isRecord(value) ||
    value.version !== 1 ||
    typeof value.updatedAt !== "number" ||
    !Number.isFinite(value.updatedAt)
  ) {
    throw new Error("ক্লাউড থেকে পাওয়া সিঙ্ক ডেটা সঠিক নয়");
  }
  return {
    version: 1,
    updatedAt: value.updatedAt,
    savedKhatiyans: validateRecords(value.savedKhatiyans, isSavedKhatiyan),
    ownerPresets: validateRecords(value.ownerPresets, isOwnerPreset),
    warishPresets: validateRecords(value.warishPresets, isHeirTemplate),
  };
};

const mergeRecords = <T>(local: SyncRecord<T>[], remote: SyncRecord<T>[]): SyncRecord<T>[] => {
  const merged = new Map<string, SyncRecord<T>>();
  local.forEach((record) => merged.set(record.id, record));
  remote.forEach((record) => {
    const previous = merged.get(record.id);
    if (!previous || recordVersion(record) >= recordVersion(previous)) merged.set(record.id, record);
  });
  return Array.from(merged.values()).sort((a, b) => recordVersion(b) - recordVersion(a));
};

export const mergeCloudSyncPayloads = (
  local: CloudSyncPayload,
  remote: CloudSyncPayload,
): CloudSyncPayload => ({
  version: 1,
  updatedAt: Math.max(local.updatedAt, remote.updatedAt, Date.now()),
  savedKhatiyans: mergeRecords(local.savedKhatiyans, remote.savedKhatiyans),
  ownerPresets: mergeRecords(local.ownerPresets, remote.ownerPresets),
  warishPresets: mergeRecords(local.warishPresets, remote.warishPresets),
});

export const applyCloudSyncPayload = (payload: CloudSyncPayload): void => {
  const tombstones: SyncTombstones = {
    savedKhatiyans: {},
    ownerPresets: {},
    warishPresets: {},
  };

  const liveRecords = <T>(collection: SyncCollection, records: SyncRecord<T>[]) => {
    const live: T[] = [];
    records.forEach((record) => {
      if (record.deletedAt !== undefined) {
        tombstones[collection][record.id] = record.deletedAt;
        return;
      }
      if (!record.data) return;
      live.push(record.data);
      delete tombstones[collection][record.id];
    });
    return live;
  };

  const khatiyans = liveRecords("savedKhatiyans", payload.savedKhatiyans) as SavedKhatiyanEntry[];
  const ownerPresets = liveRecords("ownerPresets", payload.ownerPresets) as OwnerPreset[];
  const warishPresets = liveRecords("warishPresets", payload.warishPresets) as HeirTemplate[];
  replaceEntriesFromSync(khatiyans);
  replaceOwnerPresetsFromSync(ownerPresets);
  replaceHeirTemplatesFromSync(warishPresets);
  writeSyncTombstones(tombstones);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("khatiyan-presets-updated"));
    window.dispatchEvent(new Event("khatiyan-library-updated"));
  }
};

const readFirestoreCollection = async <T>(
  db: import("@firebase/firestore").Firestore,
  accountId: string,
  collectionName: SyncCollection,
  isData: (data: unknown) => data is T,
): Promise<SyncRecord<T>[]> => {
  const { collection, getDocs } = await import("@firebase/firestore");
  const snapshot = await getDocs(collection(db, "users", accountId, collectionName));
  return snapshot.docs.map((document) => {
    const record: unknown = document.data();
    if (!isSyncRecord(record, isData)) throw new Error("ক্লাউডে সিঙ্ক ডেটার ফরম্যাট সঠিক নয়");
    return record;
  });
};

const writeFirestoreCollection = async <T>(
  db: import("@firebase/firestore").Firestore,
  accountId: string,
  collectionName: SyncCollection,
  records: SyncRecord<T>[],
  remoteRecords: SyncRecord<T>[],
  isData: (data: unknown) => data is T,
  isActiveAccount: () => boolean,
): Promise<void> => {
  const { doc, runTransaction } = await import("@firebase/firestore");
  const remoteById = new Map(remoteRecords.map((record) => [record.id, record]));
  const pending = records.filter((record) => {
    const remote = remoteById.get(record.id);
    return !remote || recordVersion(record) > recordVersion(remote);
  });

  for (let start = 0; start < pending.length; start += 10) {
    const batch = pending.slice(start, start + 10);
    await Promise.all(
      batch.map(async (record) => {
        if (!isActiveAccount()) return;
        const documentRef = doc(
          db,
          "users",
          accountId,
          collectionName,
          `r_${encodeURIComponent(record.id)}`,
        );
        await runTransaction(db, async (transaction) => {
          if (!isActiveAccount()) return;
          const currentSnapshot = await transaction.get(documentRef);
          if (currentSnapshot.exists()) {
            const current: unknown = currentSnapshot.data();
            if (!isSyncRecord(current, isData)) throw new Error("ক্লাউডে সিঙ্ক ডেটার ফরম্যাট সঠিক নয়");
            if (recordVersion(current) >= recordVersion(record)) return;
          }
          transaction.set(documentRef, record);
        });
      }),
    );
  }
};

export const syncFirestoreAccount = async (
  accountId: string,
  isActiveAccount: () => boolean = () => true,
): Promise<void> => {
  const { getFirebaseClientFirestore } = await import("@/lib/firebase/firestore");
  const db = getFirebaseClientFirestore();
  if (!db) throw new Error("Firebase Firestore কনফিগার করা নেই");

  const local = collectLocalSyncPayload();
  const [remoteSavedKhatiyans, remoteOwnerPresets, remoteWarishPresets] = await Promise.all([
    readFirestoreCollection(db, accountId, "savedKhatiyans", isSavedKhatiyan),
    readFirestoreCollection(db, accountId, "ownerPresets", isOwnerPreset),
    readFirestoreCollection(db, accountId, "warishPresets", isHeirTemplate),
  ]);
  if (!isActiveAccount()) return;
  const remote: CloudSyncPayload = {
    version: 1,
    updatedAt: Date.now(),
    savedKhatiyans: remoteSavedKhatiyans,
    ownerPresets: remoteOwnerPresets,
    warishPresets: remoteWarishPresets,
  };
  const merged = mergeCloudSyncPayloads(local, remote);
  if (!isActiveAccount()) return;

  await Promise.all([
    writeFirestoreCollection(
      db,
      accountId,
      "savedKhatiyans",
      merged.savedKhatiyans,
      remoteSavedKhatiyans,
      isSavedKhatiyan,
      isActiveAccount,
    ),
    writeFirestoreCollection(
      db,
      accountId,
      "ownerPresets",
      merged.ownerPresets,
      remoteOwnerPresets,
      isOwnerPreset,
      isActiveAccount,
    ),
    writeFirestoreCollection(
      db,
      accountId,
      "warishPresets",
      merged.warishPresets,
      remoteWarishPresets,
      isHeirTemplate,
      isActiveAccount,
    ),
  ]);

  const [syncedKhatiyans, syncedOwnerPresets, syncedWarishPresets] = await Promise.all([
    readFirestoreCollection(db, accountId, "savedKhatiyans", isSavedKhatiyan),
    readFirestoreCollection(db, accountId, "ownerPresets", isOwnerPreset),
    readFirestoreCollection(db, accountId, "warishPresets", isHeirTemplate),
  ]);
  if (!isActiveAccount()) return;
  const finalPayload: CloudSyncPayload = {
    version: 1,
    updatedAt: Date.now(),
    savedKhatiyans: syncedKhatiyans,
    ownerPresets: syncedOwnerPresets,
    warishPresets: syncedWarishPresets,
  };
  const appliedPayload = mergeCloudSyncPayloads(collectLocalSyncPayload(), finalPayload);
  applyCloudSyncPayload(appliedPayload);
  publishCloudLibrary(accountId, appliedPayload.savedKhatiyans);
};

export const importFirestoreKhatiyans = async (
  accountId: string,
  entries: SavedKhatiyanEntry[],
): Promise<void> => {
  if (entries.length === 0) return;
  const { getFirebaseClientFirestore } = await import("@/lib/firebase/firestore");
  const db = getFirebaseClientFirestore();
  if (!db) throw new Error("Firebase Firestore কনফিগার করা নেই");

  const remoteRecords = await readFirestoreCollection(db, accountId, "savedKhatiyans", isSavedKhatiyan);
  const records = entries.map((entry): SyncRecord<SavedKhatiyanEntry> => ({
    id: entry.id,
    updatedAt: entry.updatedAt,
    data: entry,
  }));
  await writeFirestoreCollection(
    db,
    accountId,
    "savedKhatiyans",
    records,
    remoteRecords,
    isSavedKhatiyan,
    () => true,
  );

  const syncedRecords = await readFirestoreCollection(db, accountId, "savedKhatiyans", isSavedKhatiyan);
  publishCloudLibrary(accountId, syncedRecords);
};
