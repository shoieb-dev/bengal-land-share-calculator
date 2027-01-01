import { Heir, Owner } from "@/lib/types";
import { notifySyncDataUpdated, recordSyncDeletion } from "@/lib/utils/syncMetadata";

export type OwnerPreset = {
  id: string;
  name: string;
  area?: string;
  owners: Owner[];
  updatedAt?: number;
};

export type HeirTemplate = {
  id: string;
  name: string;
  area?: string;
  heirs: Array<Pick<Heir, "name" | "relation" | "mutated">>;
  updatedAt?: number;
};

export type PresetBackup = {
  version: number;
  exportedAt: string;
  ownerPresets: OwnerPreset[];
  warishPresets: HeirTemplate[];
};

const OWNER_PRESETS_KEY = "khatian_owner_group_presets";
const HEIR_TEMPLATES_KEY = "khatian_heir_templates";

const readPresets = <T>(key: string): T[] => {
  const saved = localStorage.getItem(key);
  if (!saved) return [];

  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed)) {
    throw new Error(`Invalid preset data stored for ${key}`);
  }
  return parsed as T[];
};

export const loadOwnerPresets = (): OwnerPreset[] => readPresets<OwnerPreset>(OWNER_PRESETS_KEY);
export const saveOwnerPresets = (presets: OwnerPreset[]): void => {
  const existing = loadOwnerPresets();
  const existingById = new Map(existing.map((preset) => [preset.id, preset]));
  const next = presets.map((preset) => {
    const previous = existingById.get(preset.id);
    const { updatedAt: _updatedAt, ...content } = preset;
    const { updatedAt: _previousUpdatedAt, ...previousContent } = previous ?? ({} as OwnerPreset);
    return {
      ...preset,
      updatedAt:
        previous && JSON.stringify(content) === JSON.stringify(previousContent)
          ? previous.updatedAt ?? Date.now()
          : Date.now(),
    };
  });
  const nextIds = new Set(next.map((preset) => preset.id));
  localStorage.setItem(OWNER_PRESETS_KEY, JSON.stringify(next));
  existing.forEach((preset) => {
    if (!nextIds.has(preset.id)) recordSyncDeletion("ownerPresets", preset.id);
  });
  notifySyncDataUpdated();
};

export const loadHeirTemplates = (): HeirTemplate[] => readPresets<HeirTemplate>(HEIR_TEMPLATES_KEY);
export const saveHeirTemplates = (templates: HeirTemplate[]): void => {
  const existing = loadHeirTemplates();
  const existingById = new Map(existing.map((template) => [template.id, template]));
  const next = templates.map((template) => {
    const previous = existingById.get(template.id);
    const { updatedAt: _updatedAt, ...content } = template;
    const { updatedAt: _previousUpdatedAt, ...previousContent } = previous ?? ({} as HeirTemplate);
    return {
      ...template,
      updatedAt:
        previous && JSON.stringify(content) === JSON.stringify(previousContent)
          ? previous.updatedAt ?? Date.now()
          : Date.now(),
    };
  });
  const nextIds = new Set(next.map((template) => template.id));
  localStorage.setItem(HEIR_TEMPLATES_KEY, JSON.stringify(next));
  existing.forEach((template) => {
    if (!nextIds.has(template.id)) recordSyncDeletion("warishPresets", template.id);
  });
  notifySyncDataUpdated();
};

export const replaceOwnerPresetsFromSync = (presets: OwnerPreset[]): void => {
  localStorage.setItem(OWNER_PRESETS_KEY, JSON.stringify(presets));
};

export const replaceHeirTemplatesFromSync = (templates: HeirTemplate[]): void => {
  localStorage.setItem(HEIR_TEMPLATES_KEY, JSON.stringify(templates));
};

const createPresetId = (): string => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `preset_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isOwnerPreset = (value: unknown): value is OwnerPreset => {
  if (!isRecord(value) || typeof value.name !== "string" || !value.name.trim() || !Array.isArray(value.owners)) {
    return false;
  }
  if (value.area !== undefined && typeof value.area !== "string") return false;
  return value.owners.every((owner) => {
    if (!isRecord(owner) || typeof owner.name !== "string" || !owner.name.trim()) return false;
    return ["ana", "gonda", "kora", "kranti", "til"].every(
      (field) => typeof owner[field] === "number" && Number.isFinite(owner[field]),
    );
  });
};

const isHeirTemplate = (value: unknown): value is HeirTemplate => {
  if (!isRecord(value) || typeof value.name !== "string" || !value.name.trim() || !Array.isArray(value.heirs)) {
    return false;
  }
  if (value.area !== undefined && typeof value.area !== "string") return false;
  const relations = new Set(["wife", "husband", "son", "daughter", "brother", "sister"]);
  return value.heirs.every(
    (heir) =>
      isRecord(heir) &&
      typeof heir.name === "string" &&
      heir.name.trim() &&
      typeof heir.relation === "string" &&
      relations.has(heir.relation),
  );
};

const normalizeOwnerPreset = (value: OwnerPreset): OwnerPreset => ({
  id: typeof value.id === "string" && value.id.trim() ? value.id : createPresetId(),
  name: value.name.trim(),
  area: value.area?.trim() || undefined,
  owners: value.owners.map((owner) => ({
    ...owner,
    name: owner.name.trim(),
    noPossession: owner.noPossession ?? false,
    heirs: owner.heirs?.map((heir) => ({
      ...heir,
      id: typeof heir.id === "string" && heir.id.trim() ? heir.id : createPresetId(),
      name: heir.name.trim(),
    })),
  })),
});

const normalizeHeirTemplate = (value: HeirTemplate): HeirTemplate => ({
  id: typeof value.id === "string" && value.id.trim() ? value.id : createPresetId(),
  name: value.name.trim(),
  area: value.area?.trim() || undefined,
  heirs: value.heirs.map((heir) => ({
    ...heir,
    name: heir.name.trim(),
  })),
});

export const exportPresetBackup = (): string => {
  const backup: PresetBackup = {
    version: 1,
    exportedAt: new Date().toISOString(),
    ownerPresets: loadOwnerPresets(),
    warishPresets: loadHeirTemplates(),
  };
  return JSON.stringify(backup, null, 2);
};

export const importPresetBackup = (
  json: string,
): { imported: number; updated: number; skipped: number } => {
  const parsed: unknown = JSON.parse(json);
  if (!isRecord(parsed)) {
    throw new Error("Invalid preset backup: root must be a JSON object");
  }
  if (parsed.version !== undefined && parsed.version !== 1) {
    throw new Error("Unsupported preset backup version");
  }
  if (!Array.isArray(parsed.ownerPresets) || !Array.isArray(parsed.warishPresets)) {
    throw new Error("Invalid preset backup: ownerPresets and warishPresets arrays are required");
  }

  const existingOwners = loadOwnerPresets();
  const existingHeirs = loadHeirTemplates();
  let imported = 0;
  let updated = 0;
  let skipped = 0;

  for (const value of parsed.ownerPresets) {
    if (!isOwnerPreset(value)) {
      skipped++;
      continue;
    }
    const incoming = normalizeOwnerPreset(value);
    const index = existingOwners.findIndex(
      (preset) => preset.id === incoming.id || preset.name.trim().toLocaleLowerCase() === incoming.name.toLocaleLowerCase(),
    );
    if (index >= 0) {
      existingOwners[index] = { ...incoming, id: existingOwners[index].id };
      updated++;
    } else {
      existingOwners.push(incoming);
      imported++;
    }
  }

  for (const value of parsed.warishPresets) {
    if (!isHeirTemplate(value)) {
      skipped++;
      continue;
    }
    const incoming = normalizeHeirTemplate(value);
    const index = existingHeirs.findIndex(
      (template) =>
        template.id === incoming.id ||
        template.name.trim().toLocaleLowerCase() === incoming.name.toLocaleLowerCase(),
    );
    if (index >= 0) {
      existingHeirs[index] = { ...incoming, id: existingHeirs[index].id };
      updated++;
    } else {
      existingHeirs.push(incoming);
      imported++;
    }
  }

  saveOwnerPresets(existingOwners);
  saveHeirTemplates(existingHeirs);
  return { imported, updated, skipped };
};
