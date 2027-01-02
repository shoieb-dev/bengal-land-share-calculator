import { Dispatch, KeyboardEvent as ReactKeyboardEvent, SetStateAction, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Heir, HeirRelation, Owner } from "@/lib/types";
import { anaOptions, gondaOptions, koraOptions, krantiOptions, tilOptions } from "@/lib/constants/options";
import {
  HeirTemplate,
  exportPresetBackup,
  importPresetBackup,
  loadHeirTemplates,
  loadOwnerPresets,
  OwnerPreset,
  saveHeirTemplates,
  saveOwnerPresets,
} from "@/lib/utils/presets";
import { showToast } from "@/lib/utils/toast";
import { Download, FileText, Plus, Save, Search, Settings2, Trash2, Upload, Users, X } from "lucide-react";
import { toBengaliNumber } from "@/lib/conversions/numberConversion";

const PRESETS_UPDATED_EVENT = "khatiyan-presets-updated";
const controlClass =
  "w-full rounded-lg border border-[#94a3b8] bg-[#ffffff] px-3 py-2 text-sm font-medium text-[#0f172a] shadow-[0_1px_3px_rgba(15,23,42,0.10)] outline-none transition placeholder:text-[#64748b] hover:border-[#64748b] hover:bg-[#f8fafc] focus:border-[#0d9488] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#2dd4bf]/35 dark:[color-scheme:dark] dark:border-[#475569] dark:bg-[#0f172a] dark:text-[#e2e8f0] dark:placeholder:text-[#94a3b8] dark:shadow-[0_1px_3px_rgba(0,0,0,0.35)] dark:hover:border-[#14b8a6] dark:hover:bg-[#0f172a] dark:focus:border-[#2dd4bf] dark:focus:bg-[#0f172a] dark:focus:ring-2 dark:focus:ring-[#14b8a6]/30";

const areaBadgePalettes = [
  {
    light: "bg-[#d1fae5] text-[#065f46] border-[#6ee7b7]",
    dark: "dark:bg-[#064e3b] dark:text-[#d1fae5] dark:border-[#10b981]",
  },
  {
    light: "bg-[#ccfbf1] text-[#115e59] border-[#5eead4]",
    dark: "dark:bg-[#134e4a] dark:text-[#ccfbf1] dark:border-[#14b8a6]",
  },
  {
    light: "bg-[#dbeafe] text-[#1e40af] border-[#93c5fd]",
    dark: "dark:bg-[#1e3a8a] dark:text-[#dbeafe] dark:border-[#60a5fa]",
  },
  {
    light: "bg-[#ede9fe] text-[#5b21b6] border-[#c4b5fd]",
    dark: "dark:bg-[#4c1d95] dark:text-[#ede9fe] dark:border-[#8b5cf6]",
  },
  {
    light: "bg-[#fef3c7] text-[#92400e] border-[#fcd34d]",
    dark: "dark:bg-[#78350f] dark:text-[#fef3c7] dark:border-[#f59e0b]",
  },
  {
    light: "bg-[#ffe4e6] text-[#9f1239] border-[#fda4af]",
    dark: "dark:bg-[#881337] dark:text-[#ffe4e6] dark:border-[#fb7185]",
  },
  {
    light: "bg-[#cffafe] text-[#155e75] border-[#67e8f9]",
    dark: "dark:bg-[#164e63] dark:text-[#cffafe] dark:border-[#06b6d4]",
  },
  {
    light: "bg-[#ecfccb] text-[#3f6212] border-[#bef264]",
    dark: "dark:bg-[#365314] dark:text-[#ecfccb] dark:border-[#84cc16]",
  },
] as const;

const getAreaBadgePalette = (area: string) => {
  let hash = 0x811c9dc5;
  for (const character of area.trim().toLowerCase()) {
    const codePoint = character.codePointAt(0);
    if (codePoint !== undefined) hash = Math.imul(hash ^ codePoint, 0x01000193) >>> 0;
  }
  return areaBadgePalettes[hash % areaBadgePalettes.length];
};

function AreaBadge({ area }: { area: string }) {
  const palette = getAreaBadgePalette(area);
  return (
    <span
      className={`inline-flex max-w-full items-center truncate rounded-full border px-2 py-0.5 text-[11px] font-semibold leading-5 ${palette.light} ${palette.dark}`}
    >
      {area.trim()}
    </span>
  );
}

const createId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `preset_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

const createBlankOwner = (): Owner => ({ name: "", ana: 0, gonda: 0, kora: 0, kranti: 0, til: 0, noPossession: false });

const makePresetOwners = (owners: Owner[]) =>
  owners.map((owner) => ({
    name: owner.name,
    ana: owner.ana,
    gonda: owner.gonda,
    kora: owner.kora,
    kranti: owner.kranti,
    til: owner.til,
    noPossession: owner.noPossession ?? false,
    mutated: owner.mutated,
    deceased: owner.deceased,
    heirs: owner.heirs?.map(({ name, relation, mutated }) => ({
      id: createId(),
      name,
      relation,
      mutated,
    })),
  }));

const broadcastPresetsUpdated = () => {
  window.dispatchEvent(new Event(PRESETS_UPDATED_EVENT));
};

function usePresetList<T>(load: () => T[]) {
  const [presets, setPresets] = useState<T[]>([]);

  useEffect(() => {
    const refresh = () => {
      try {
        setPresets(load());
      } catch (error) {
        console.error("Error loading presets:", error);
        showToast("প্রিসেট লোড করা যায়নি। ব্রাউজারের সংরক্ষিত ডেটা পরীক্ষা করুন।", "error");
      }
    };
    refresh();
    window.addEventListener(PRESETS_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(PRESETS_UPDATED_EVENT, refresh);
  }, [load]);

  return presets;
}

export default function OwnerPresetControls({ owners }: { owners: Owner[] }) {
  const ownerPresets = usePresetList(loadOwnerPresets);
  const heirTemplates = usePresetList(loadHeirTemplates);
  const [showModal, setShowModal] = useState(false);
  const [activeTab, setActiveTab] = useState<"owners" | "heirs">("owners");
  const [searchTerm, setSearchTerm] = useState("");
  const presetFileRef = useRef<HTMLInputElement>(null);
  const [actionBarContainer, setActionBarContainer] = useState<HTMLDivElement | null>(null);

  const handlePresetBackup = () => {
    try {
      const blob = new Blob([exportPresetBackup()], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `preset-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showToast("প্রিসেট ব্যাকআপ ডাউনলোড হয়েছে।", "success");
    } catch (error) {
      console.error("Error exporting preset backup:", error);
      showToast("প্রিসেট ব্যাকআপ তৈরি করা যায়নি।", "error");
    }
  };

  const handlePresetImport = (file: File | undefined) => {
    if (!file) return;
    if (!file.name.toLocaleLowerCase().endsWith(".json") && file.type !== "application/json") {
      showToast("সঠিক .json ফাইল নির্বাচন করুন।", "error");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const result = importPresetBackup(String(reader.result ?? ""));
        broadcastPresetsUpdated();
        const parts = [
          result.imported > 0 ? `${toBengaliNumber(result.imported)}টি নতুন প্রিসেট ইমপোর্ট হয়েছে` : "",
          result.updated > 0 ? `${toBengaliNumber(result.updated)}টি প্রিসেট আপডেট হয়েছে` : "",
          result.skipped > 0 ? `${toBengaliNumber(result.skipped)}টি অবৈধ আইটেম বাদ পড়েছে` : "",
        ].filter(Boolean);
        if (result.imported === 0 && result.updated === 0) {
          showToast(
            result.skipped > 0
              ? "কোনো বৈধ প্রিসেট পাওয়া যায়নি। অবৈধ আইটেম ইমপোর্ট করা হয়নি।"
              : "ইমপোর্ট করার মতো কোনো প্রিসেট নেই।",
            "error",
          );
        } else {
          showToast(`${parts.join(", ")}।`, "success");
        }
      } catch (error) {
        console.error("Error importing preset backup:", error);
        showToast("ফাইলটি পড়া যায়নি বা সঠিক প্রিসেট ব্যাকআপ নয়।", "error");
      }
    };
    reader.onerror = () => showToast("ফাইলটি পড়া যায়নি। আবার চেষ্টা করুন।", "error");
    reader.readAsText(file);
  };

  useEffect(() => {
    if (!showModal) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowModal(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [showModal]);

  return (
    <>
      <button
        type="button"
        onClick={() => setShowModal(true)}
        className="flex items-center gap-1 rounded-lg border border-white/80 bg-white/95 px-3 py-2 text-sm font-semibold text-emerald-800 shadow-sm transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white dark:border-teal-300/25 dark:bg-slate-950/30 dark:text-teal-50 dark:hover:bg-teal-950/60"
      >
        <Settings2 size={16} /> প্রিসেট সেটিংস
      </button>

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowModal(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="preset-settings-title"
            className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-emerald-300 bg-[#f8fafc] text-slate-900 shadow-2xl shadow-emerald-500/25 ring-1 ring-teal-400/40 dark:border-teal-600 dark:bg-gray-800 dark:text-slate-100 dark:shadow-teal-500/25 dark:ring-teal-500/45"
          >
            <header className="z-10 flex shrink-0 items-center justify-between border-b border-[#cbd5e1] bg-[#ffffff] p-4 dark:border-gray-700 dark:bg-gray-800">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 shadow-sm ring-1 ring-emerald-100 dark:border-teal-700 dark:bg-teal-950/70 dark:text-teal-300 dark:ring-teal-900/60">
                  <Settings2 size={20} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 id="preset-settings-title" className="text-lg font-bold text-gray-900 dark:text-gray-100">
                    প্রিসেট সেটিংস
                  </h2>
                  <p className="truncate text-sm text-gray-500 dark:text-gray-400">
                    মালিক টেমপ্লেট ও ওয়ারিশ টেমপ্লেট পরিচালনা করুন
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePresetBackup}
                  className="flex items-center gap-1.5 rounded bg-blue-600 px-3 py-2 text-sm text-white transition hover:bg-blue-700"
                >
                  <Download size={16} /> ব্যাকআপ
                </button>
                <button
                  type="button"
                  onClick={() => presetFileRef.current?.click()}
                  className="flex items-center gap-1.5 rounded border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 transition hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
                >
                  <Upload size={16} /> ইমপোর্ট
                </button>
                <input
                  ref={presetFileRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(event) => {
                    handlePresetImport(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  aria-label="প্রিসেট সেটিংস বন্ধ করুন"
                  className="rounded p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  <X size={20} />
                </button>
              </div>
            </header>

            <div className="shrink-0 space-y-4 border-b border-[#e2e8f0] bg-[#f1f5f9] px-4 pb-3 pt-4 dark:border-gray-700 dark:bg-gray-800">
              <label className="relative block">
                <Search
                  size={18}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="প্রিসেট খুঁজুন..."
                  aria-label="প্রিসেট খুঁজুন"
                  className={`${controlClass} pl-10`}
                />
              </label>

              <div
                role="tablist"
                aria-label="প্রিসেটের ধরন"
                className="flex gap-2 border-b border-gray-200 dark:border-gray-700"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "owners"}
                  onClick={() => setActiveTab("owners")}
                  className={`flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium transition ${
                    activeTab === "owners"
                      ? "border-emerald-600 text-emerald-700 dark:border-teal-400 dark:text-teal-300"
                      : "border-transparent text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
                  }`}
                >
                  <Users size={16} /> মালিক টেমপ্লেট
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "heirs"}
                  onClick={() => setActiveTab("heirs")}
                  className={`flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium transition ${
                    activeTab === "heirs"
                      ? "border-violet-600 text-violet-700 dark:text-violet-300"
                      : "border-transparent text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
                  }`}
                >
                  <FileText size={16} />
                  ওয়ারিশ টেমপ্লেট
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto bg-[#f8fafc] p-4 pb-4 pt-3 dark:bg-gray-800">
              {activeTab === "owners" ? (
                <OwnerPresetManager
                  owners={owners}
                  presets={ownerPresets}
                  searchTerm={searchTerm}
                  actionBarContainer={actionBarContainer}
                />
              ) : (
                <HeirTemplateManager
                  templates={heirTemplates}
                  searchTerm={searchTerm}
                  actionBarContainer={actionBarContainer}
                />
              )}
            </div>
            <div ref={setActionBarContainer} className="shrink-0" />
          </div>
        </div>
      )}
    </>
  );
}

function OwnerPresetManager({
  owners,
  presets,
  searchTerm,
  actionBarContainer,
}: {
  owners: Owner[];
  presets: OwnerPreset[];
  searchTerm: string;
  actionBarContainer: HTMLDivElement | null;
}) {
  const [selectedId, setSelectedId] = useState("");
  const [name, setName] = useState("");
  const [area, setArea] = useState("");
  const [members, setMembers] = useState<Owner[]>([]);
  const [focusRequestId, setFocusRequestId] = useState(0);
  const templateNameInputRef = useRef<HTMLInputElement>(null);
  const editorSectionRef = useRef<HTMLDivElement>(null);
  const filteredPresets = presets.filter((preset) => {
    const query = searchTerm.trim().toLocaleLowerCase();
    return (
      !query ||
      preset.name.toLocaleLowerCase().includes(query) ||
      (preset.area ?? "").toLocaleLowerCase().includes(query) ||
      preset.owners.some((owner) => owner.name.toLocaleLowerCase().includes(query))
    );
  });

  useEffect(() => {
    if (focusRequestId === 0) return;

    const frameId = requestAnimationFrame(() => {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      editorSectionRef.current?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "nearest",
      });

      const input = templateNameInputRef.current;
      input?.focus({ preventScroll: true });
      if (input) {
        const cursorPosition = input.value.length;
        input.setSelectionRange(cursorPosition, cursorPosition);
      }
    });

    return () => cancelAnimationFrame(frameId);
  }, [focusRequestId]);

  const selectPreset = (id: string) => {
    if (selectedId === id) {
      setSelectedId("");
      setName("");
      setArea("");
      setMembers([]);
      return;
    }

    setSelectedId(id);
    const preset = presets.find((item) => item.id === id);
    setName(preset?.name ?? "");
    setArea(preset?.area ?? "");
    setMembers(preset?.owners.map((owner) => ({ ...owner, heirs: owner.heirs?.map((heir) => ({ ...heir })) })) ?? []);
    setFocusRequestId((previous) => previous + 1);
  };

  const startNewGroup = () => {
    setSelectedId("");
    setName("");
    setArea("");
    setMembers([createBlankOwner()]);
    setFocusRequestId((previous) => previous + 1);
  };

  const loadCurrentOwners = () => {
    setSelectedId("");
    setName("");
    setArea("");
    setMembers(makePresetOwners(owners));
    setFocusRequestId((previous) => previous + 1);
  };

  const save = (updateSelected: boolean) => {
    const trimmedName = name.trim();
    const trimmedArea = area.trim();
    if (!trimmedName || members.length === 0 || members.some((member) => !member.name.trim())) {
      showToast("টেমপ্লেটের নাম দিন এবং প্রত্যেক সদস্যের নাম পূরণ করুন।", "info");
      return;
    }

    const next =
      updateSelected && selectedId
        ? presets.map((preset) =>
            preset.id === selectedId
              ? { ...preset, name: trimmedName, area: trimmedArea || undefined, owners: makePresetOwners(members) }
              : preset,
          )
        : [
            ...presets,
            { id: createId(), name: trimmedName, area: trimmedArea || undefined, owners: makePresetOwners(members) },
          ];
    try {
      saveOwnerPresets(next);
      broadcastPresetsUpdated();
      setSelectedId("");
      setName("");
      setArea("");
      setMembers([]);
      showToast(updateSelected ? "মালিক টেমপ্লেট আপডেট হয়েছে।" : "মালিক টেমপ্লেট সংরক্ষণ হয়েছে।", "success");
    } catch (error) {
      console.error("Error saving owner group preset:", error);
      showToast("মালিক টেমপ্লেট সংরক্ষণ করা যায়নি। ব্রাউজারের স্টোরেজ পরীক্ষা করুন।", "error");
    }
  };

  const remove = () => {
    if (!selectedId) return;
    try {
      saveOwnerPresets(presets.filter((preset) => preset.id !== selectedId));
      broadcastPresetsUpdated();
      setSelectedId("");
      setName("");
      setArea("");
      setMembers([]);
      showToast("মালিক টেমপ্লেট মুছে ফেলা হয়েছে।", "success");
    } catch (error) {
      console.error("Error deleting owner group preset:", error);
      showToast("মালিক টেমপ্লেট মুছে ফেলা যায়নি।", "error");
    }
  };

  const handleEditorKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s" && (selectedId || members.length > 0)) {
      event.preventDefault();
      event.stopPropagation();
      save(Boolean(selectedId));
    }
  };

  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="font-semibold text-gray-900 dark:text-gray-100">মালিক টেমপ্লেট</h3>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={loadCurrentOwners}
            disabled={owners.length === 0}
            className="rounded border border-green-700 px-2.5 py-1.5 text-xs text-green-800 hover:bg-green-50 disabled:opacity-50 dark:text-green-200 dark:hover:bg-green-950/30"
          >
            বর্তমান তালিকা নিন
          </button>
          <button
            type="button"
            onClick={startNewGroup}
            className="flex items-center gap-1 rounded bg-green-700 px-3 py-1.5 text-sm text-white hover:bg-green-800"
          >
            <Plus size={14} /> নতুন টেমপ্লেট
          </button>
        </div>
      </div>
      <div className="space-y-2">
        {filteredPresets.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                aria-pressed={selectedId === preset.id}
                onClick={() => selectPreset(preset.id)}
                className={`rounded-lg border p-3 text-left transition hover:-translate-y-0.5 hover:shadow-md ${
                  selectedId === preset.id
                    ? "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200 dark:border-teal-500 dark:bg-teal-950/40 dark:ring-teal-900"
                    : "border-gray-200 bg-white hover:border-emerald-300 dark:border-gray-700 dark:bg-gray-800 dark:hover:border-teal-700"
                }`}
              >
                <div className="mb-2 flex items-start justify-between gap-2">
                  <span className="font-semibold text-gray-900 dark:text-gray-100">{preset.name}</span>
                  <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-teal-900/60 dark:text-teal-200">
                    {toBengaliNumber(preset.owners.length)} জন
                  </span>
                </div>
                <p className="line-clamp-2 text-xs text-gray-500 dark:text-gray-400">
                  {preset.owners
                    .map((owner) => owner.name)
                    .filter(Boolean)
                    .join("، ") || "সদস্যের নাম নেই"}
                </p>
                <div className="mt-2 flex min-h-5 flex-wrap items-center justify-between gap-1.5">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {selectedId === preset.id ? "নির্বাচিত" : "মালিক টেমপ্লেট"}
                  </span>
                  {preset.area?.trim() && <AreaBadge area={preset.area} />}
                </div>
              </button>
            ))}
          </div>
        ) : (
          <p className="rounded-lg border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
            {presets.length === 0
              ? "এখনো কোনো মালিক টেমপ্লেট নেই। নতুন টেমপ্লেট তৈরি করুন।"
              : "কোনো মিল পাওয়া যায়নি।"}
          </p>
        )}

        {(selectedId || members.length > 0) && (
          <div
            ref={editorSectionRef}
            onKeyDown={handleEditorKeyDown}
            className="scroll-mt-28 mt-5 rounded-xl border border-[#b8cec7] bg-[#eef7f4] p-4 shadow-[0_4px_16px_rgba(15,118,110,0.08)] dark:border-slate-700 dark:bg-slate-900/70"
          >
            <p className="mb-3 text-sm font-bold text-green-800 dark:text-emerald-200">টেমপ্লেটের তথ্য</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                টেমপ্লেটের নাম
                <input
                  ref={templateNameInputRef}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="যেমন: মোহাম্মদ ইছাহাক খান গ্রুপ"
                  aria-label="মালিক টেমপ্লেটের নাম"
                  className={`${controlClass} mt-1.5`}
                />
              </label>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                এলাকা <span className="font-normal text-slate-500 dark:text-slate-400">(ঐচ্ছিক)</span>
                <input
                  value={area}
                  onChange={(event) => setArea(event.target.value)}
                  placeholder="যেমন: গোপালপুর"
                  aria-label="মালিক টেমপ্লেটের এলাকা"
                  className={`${controlClass} mt-1.5`}
                />
              </label>
            </div>
            {members.length > 0 && (
              <div className="space-y-3 rounded-lg border border-[#d6e3df] bg-[#eef7f4] p-3 dark:border-slate-700 dark:bg-slate-900/50 mt-2">
                <p className="text-sm font-semibold text-green-900 dark:text-emerald-200">
                  টেমপ্লেটের সদস্য ({toBengaliNumber(members.length)})
                </p>

                {members.map((member, index) => (
                  <div
                    key={index}
                    className="rounded-lg border border-[#b9cdc6] bg-[#ffffff] p-3 shadow-[0_2px_8px_rgba(15,118,110,0.08)] dark:border-slate-700 dark:bg-slate-800"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                        সদস্য {toBengaliNumber(index + 1)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setMembers((previous) => previous.filter((_, memberIndex) => memberIndex !== index))
                        }
                        aria-label={`সদস্য ${toBengaliNumber(index + 1)} মুছুন`}
                        className="rounded p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <input
                      value={member.name}
                      onChange={(event) =>
                        setMembers((previous) =>
                          previous.map((item, memberIndex) =>
                            memberIndex === index ? { ...item, name: event.target.value } : item,
                          ),
                        )
                      }
                      placeholder="সদস্যের নাম"
                      aria-label={`সদস্য ${toBengaliNumber(index + 1)} এর নাম`}
                      className={`${controlClass} mb-2 w-full`}
                    />
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                      <ShareSelect
                        label="আনা"
                        value={member.ana}
                        options={anaOptions}
                        onChange={(value) => updateMember(index, "ana", value, setMembers)}
                      />
                      <ShareSelect
                        label="গন্ডা"
                        value={member.gonda}
                        options={gondaOptions}
                        onChange={(value) => updateMember(index, "gonda", value, setMembers)}
                      />
                      <ShareSelect
                        label="কড়া"
                        value={member.kora}
                        options={koraOptions}
                        onChange={(value) => updateMember(index, "kora", value, setMembers)}
                      />
                      <ShareSelect
                        label="ক্রান্তি"
                        value={member.kranti}
                        options={krantiOptions}
                        onChange={(value) => updateMember(index, "kranti", value, setMembers)}
                      />
                      <ShareSelect
                        label="তিল"
                        value={member.til}
                        options={tilOptions}
                        onChange={(value) => updateMember(index, "til", value, setMembers)}
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-4 text-xs text-gray-600 dark:text-gray-300">
                      <label className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={!!member.mutated}
                          onChange={(event) =>
                            setMembers((previous) =>
                              previous.map((item, memberIndex) =>
                                memberIndex === index ? { ...item, mutated: event.target.checked } : item,
                              ),
                            )
                          }
                        />
                        নামজারি হয়েছে
                      </label>
                      <label className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={!!member.deceased}
                          onChange={(event) =>
                            setMembers((previous) =>
                              previous.map((item, memberIndex) =>
                                memberIndex === index ? { ...item, deceased: event.target.checked } : item,
                              ),
                            )
                          }
                        />
                        মৃত মালিক
                      </label>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setMembers((previous) => [...previous, createBlankOwner()])}
                  className="flex items-center gap-1 rounded bg-green-700 px-2.5 py-1.5 text-xs text-white hover:bg-green-800"
                >
                  <Plus size={13} /> সদস্য যোগ
                </button>
              </div>
            )}
          </div>
        )}
        {(selectedId || members.length > 0) && (
          <PresetActionBar
            container={actionBarContainer}
            visible={Boolean(selectedId || members.length > 0)}
            selected={Boolean(selectedId)}
            onSave={() => save(Boolean(selectedId))}
            onDelete={remove}
          />
        )}
      </div>
    </section>
  );
}

function updateMember(
  index: number,
  field: "ana" | "gonda" | "kora" | "kranti" | "til",
  value: number,
  setMembers: Dispatch<SetStateAction<Owner[]>>,
) {
  setMembers((previous) =>
    previous.map((member, memberIndex) => (memberIndex === index ? { ...member, [field]: value } : member)),
  );
}

function ShareSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: number;
  options: Array<{ label: string; value: number }>;
  onChange: (value: number) => void;
}) {
  return (
    <label className="min-w-0 text-[11px] font-medium text-slate-600 dark:text-slate-300">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-label={label}
        className={`${controlClass} mt-1 px-2! py-1.5! text-xs`}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function HeirTemplateManager({
  templates,
  searchTerm,
  actionBarContainer,
}: {
  templates: HeirTemplate[];
  searchTerm: string;
  actionBarContainer: HTMLDivElement | null;
}) {
  const [selectedId, setSelectedId] = useState("");
  const [name, setName] = useState("");
  const [area, setArea] = useState("");
  const [heirs, setHeirs] = useState<Array<Pick<Heir, "name" | "relation" | "mutated">>>([]);
  const [focusRequestId, setFocusRequestId] = useState(0);
  const templateNameInputRef = useRef<HTMLInputElement>(null);
  const editorSectionRef = useRef<HTMLDivElement>(null);
  const filteredTemplates = templates.filter((template) => {
    const query = searchTerm.trim().toLocaleLowerCase();
    return (
      !query ||
      template.name.toLocaleLowerCase().includes(query) ||
      (template.area ?? "").toLocaleLowerCase().includes(query) ||
      template.heirs.some((heir) => heir.name.toLocaleLowerCase().includes(query))
    );
  });

  useEffect(() => {
    if (focusRequestId === 0) return;

    const frameId = requestAnimationFrame(() => {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      editorSectionRef.current?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "nearest",
      });

      const input = templateNameInputRef.current;
      input?.focus({ preventScroll: true });
      if (input) {
        const cursorPosition = input.value.length;
        input.setSelectionRange(cursorPosition, cursorPosition);
      }
    });

    return () => cancelAnimationFrame(frameId);
  }, [focusRequestId]);

  const selectTemplate = (id: string) => {
    if (selectedId === id) {
      setSelectedId("");
      setName("");
      setArea("");
      setHeirs([]);
      return;
    }

    setSelectedId(id);
    const template = templates.find((item) => item.id === id);
    setName(template?.name ?? "");
    setArea(template?.area ?? "");
    setHeirs(template?.heirs.map((heir) => ({ ...heir })) ?? []);
    setFocusRequestId((previous) => previous + 1);
  };

  const startNewTemplate = () => {
    setSelectedId("");
    setName("");
    setArea("");
    setHeirs([{ name: "", relation: "son" }]);
    setFocusRequestId((previous) => previous + 1);
  };

  const save = (updateSelected: boolean) => {
    const trimmedName = name.trim();
    const trimmedArea = area.trim();
    if (!trimmedName || heirs.length === 0 || heirs.some((heir) => !heir.name.trim())) {
      showToast("টেমপ্লেটের নাম দিন এবং প্রত্যেক ওয়ারিশের নাম পূরণ করুন।", "info");
      return;
    }

    const next =
      updateSelected && selectedId
        ? templates.map((template) =>
            template.id === selectedId
              ? {
                  ...template,
                  name: trimmedName,
                  area: trimmedArea || undefined,
                  heirs: heirs.map((heir) => ({ ...heir })),
                }
              : template,
          )
        : [
            ...templates,
            {
              id: createId(),
              name: trimmedName,
              area: trimmedArea || undefined,
              heirs: heirs.map((heir) => ({ ...heir })),
            },
          ];
    try {
      saveHeirTemplates(next);
      broadcastPresetsUpdated();
      setSelectedId("");
      setName("");
      setArea("");
      setHeirs([]);
      showToast(updateSelected ? "ওয়ারিশ টেমপ্লেট আপডেট হয়েছে।" : "ওয়ারিশ টেমপ্লেট সংরক্ষণ হয়েছে।", "success");
    } catch (error) {
      console.error("Error saving heir template:", error);
      showToast("ওয়ারিশ টেমপ্লেট সংরক্ষণ করা যায়নি। ব্রাউজারের স্টোরেজ পরীক্ষা করুন।", "error");
    }
  };

  const remove = () => {
    if (!selectedId) return;
    try {
      saveHeirTemplates(templates.filter((template) => template.id !== selectedId));
      broadcastPresetsUpdated();
      setSelectedId("");
      setName("");
      setArea("");
      setHeirs([]);
      showToast("ওয়ারিশ টেমপ্লেট মুছে ফেলা হয়েছে।", "success");
    } catch (error) {
      console.error("Error deleting heir template:", error);
      showToast("ওয়ারিশ টেমপ্লেট মুছে ফেলা যায়নি।", "error");
    }
  };

  const handleEditorKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s" && (selectedId || heirs.length > 0)) {
      event.preventDefault();
      event.stopPropagation();
      save(Boolean(selectedId));
    }
  };

  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="font-semibold text-gray-900 dark:text-gray-100">ওয়ারিশ টেমপ্লেট</h3>
        <button
          type="button"
          onClick={startNewTemplate}
          className="flex items-center gap-1 rounded bg-violet-700 px-3 py-1.5 text-sm text-white hover:bg-violet-800"
        >
          <Plus size={14} /> নতুন টেমপ্লেট
        </button>
      </div>
      <div className="space-y-3">
        {filteredTemplates.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTemplates.map((template) => (
              <button
                key={template.id}
                type="button"
                aria-pressed={selectedId === template.id}
                onClick={() => selectTemplate(template.id)}
                className={`rounded-lg border p-3 text-left transition hover:-translate-y-0.5 hover:shadow-md ${
                  selectedId === template.id
                    ? "border-violet-500 bg-violet-50 ring-2 ring-violet-200 dark:bg-violet-950/40 dark:ring-violet-900"
                    : "border-gray-200 bg-white hover:border-violet-300 dark:border-gray-700 dark:bg-gray-800 dark:hover:border-violet-700"
                }`}
              >
                <div className="mb-2 flex items-start justify-between gap-2">
                  <span className="font-semibold text-gray-900 dark:text-gray-100">{template.name}</span>
                  <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-200">
                    {toBengaliNumber(template.heirs.length)} জন
                  </span>
                </div>
                <p className="line-clamp-2 text-xs text-gray-500 dark:text-gray-400">
                  {template.heirs
                    .map((heir) => heir.name)
                    .filter(Boolean)
                    .join("، ") || "ওয়ারিশের নাম নেই"}
                </p>
                <div className="mt-2 flex min-h-5 flex-wrap items-center justify-between gap-1.5">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {selectedId === template.id ? "নির্বাচিত" : "ওয়ারিশ টেমপ্লেট"}
                  </span>
                  {template.area?.trim() && <AreaBadge area={template.area} />}
                </div>
              </button>
            ))}
          </div>
        ) : (
          <p className="rounded-lg border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
            {templates.length === 0
              ? "এখনো কোনো ওয়ারিশ টেমপ্লেট নেই। নতুন টেমপ্লেট তৈরি করুন।"
              : "কোনো মিল পাওয়া যায়নি।"}
          </p>
        )}

        {(selectedId || heirs.length > 0) && (
          <div
            ref={editorSectionRef}
            onKeyDown={handleEditorKeyDown}
            className="scroll-mt-28 mt-5 rounded-xl border border-[#cbc3dc] bg-[#f5f3ff] p-4 shadow-[0_4px_16px_rgba(109,40,217,0.08)] dark:border-slate-700 dark:bg-slate-900/70"
          >
            <p className="mb-3 text-sm font-bold text-[#6d28d9] dark:text-violet-200">টেমপ্লেটের তথ্য</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                টেমপ্লেটের নাম
                <input
                  ref={templateNameInputRef}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="যেমন: ইসমাইল খানের ওয়ারিশ"
                  aria-label="ওয়ারিশ টেমপ্লেটের নাম"
                  className={`${controlClass} mt-1.5`}
                />
              </label>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                এলাকা <span className="font-normal text-slate-500 dark:text-slate-400">(ঐচ্ছিক)</span>
                <input
                  value={area}
                  onChange={(event) => setArea(event.target.value)}
                  placeholder="যেমন: গোপালপুর"
                  aria-label="ওয়ারিশ টেমপ্লেটের এলাকা"
                  className={`${controlClass} mt-1.5`}
                />
              </label>
            </div>
            {heirs.length > 0 && (
              <div className="space-y-2 rounded-lg border border-[#d6d0e8] bg-[#f5f3ff] p-3 dark:border-[#6d28d9]/45 dark:bg-indigo-950/70 mt-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#6d28d9] dark:text-violet-200">
                    ওয়ারিশ তালিকা ({toBengaliNumber(heirs.length)})
                  </p>
                </div>
                {heirs.map((heir, index) => (
                  <div key={index} className="grid grid-cols-[minmax(0,1fr)_minmax(7rem,auto)_auto] items-center gap-2">
                    <input
                      value={heir.name}
                      onChange={(event) =>
                        setHeirs((previous) =>
                          previous.map((item, heirIndex) =>
                            heirIndex === index ? { ...item, name: event.target.value } : item,
                          ),
                        )
                      }
                      placeholder={`ওয়ারিশ ${toBengaliNumber(index + 1)} এর নাম`}
                      aria-label={`ওয়ারিশ ${toBengaliNumber(index + 1)} এর নাম`}
                      className={controlClass}
                    />
                    <select
                      value={heir.relation}
                      onChange={(event) =>
                        setHeirs((previous) =>
                          previous.map((item, heirIndex) =>
                            heirIndex === index ? { ...item, relation: event.target.value as HeirRelation } : item,
                          ),
                        )
                      }
                      aria-label={`ওয়ারিশ ${toBengaliNumber(index + 1)} এর সম্পর্ক`}
                      className={controlClass}
                    >
                      <option value="wife">স্ত্রী</option>
                      <option value="husband">স্বামী</option>
                      <option value="son">ছেলে</option>
                      <option value="daughter">মেয়ে</option>
                      <option value="brother">ভাই</option>
                      <option value="sister">বোন</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setHeirs((previous) => previous.filter((_, heirIndex) => heirIndex !== index))}
                      aria-label={`ওয়ারিশ ${toBengaliNumber(index + 1)} মুছুন`}
                      className="rounded p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setHeirs((previous) => [...previous, { name: "", relation: "son" }])}
                  className="flex items-center gap-1 rounded bg-violet-700 px-2.5 py-1.5 text-xs text-white hover:bg-violet-800"
                >
                  <Plus size={13} /> ওয়ারিশ যোগ
                </button>
              </div>
            )}
          </div>
        )}
        {(selectedId || heirs.length > 0) && (
          <PresetActionBar
            container={actionBarContainer}
            visible={Boolean(selectedId || heirs.length > 0)}
            selected={Boolean(selectedId)}
            onSave={() => save(Boolean(selectedId))}
            onDelete={remove}
          />
        )}
      </div>
    </section>
  );
}

function PresetActionBar({
  container,
  visible,
  selected,
  onSave,
  onDelete,
}: {
  container: HTMLDivElement | null;
  visible: boolean;
  selected: boolean;
  onSave: () => void;
  onDelete: () => void;
}) {
  if (!container || !visible) return null;

  return createPortal(
    <div className="sticky bottom-0 z-20 flex flex-wrap gap-2 border-t border-[#a7f3d0] bg-[#f0fdf4] px-4 py-3 shadow-[0_-8px_20px_rgba(15,23,42,0.08)] backdrop-blur-md print:hidden dark:border-[#0f766e] dark:bg-[#042f2e]">
      <button
        type="button"
        onClick={onSave}
        className="flex items-center gap-1 rounded-lg bg-[#047857] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#065f46] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10b981] focus-visible:ring-offset-2 dark:bg-[#0f766e] dark:hover:bg-[#115e59] dark:focus-visible:ring-offset-[#042f2e]"
      >
        {selected ? <Save size={14} /> : <Plus size={14} />}
        {selected ? "আপডেট সংরক্ষণ" : "নতুন সংরক্ষণ"}
      </button>
      {selected && (
        <button
          type="button"
          onClick={onDelete}
          className="flex items-center gap-1 rounded-lg border border-[#fecaca] bg-[#fff1f2] px-4 py-2 text-sm font-semibold text-[#b91c1c] transition hover:bg-[#ffe4e6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:border-[#7f1d1d] dark:bg-[#450a0a] dark:text-[#fecaca] dark:hover:bg-[#7f1d1d]"
        >
          <Trash2 size={14} /> মুছুন
        </button>
      )}
    </div>,
    container,
  );
}

export function OwnerPresetDropdown({ onApply }: { onApply: (owners: Owner[]) => void }) {
  const presets = usePresetList(loadOwnerPresets);

  return (
    <select
      defaultValue=""
      onChange={(event) => {
        const preset = presets.find((item) => item.id === event.target.value);
        event.currentTarget.value = "";
        if (preset) onApply(preset.owners);
      }}
      aria-label="এই রোতে মালিক টেমপ্লেট প্রয়োগ"
      className="min-w-40 rounded-lg border border-emerald-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-900 shadow-sm outline-none transition hover:border-emerald-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/25 dark:border-teal-700 dark:bg-[#0b4251] dark:text-slate-100"
    >
      <option value="">মালিক টেমপ্লেট প্রিসেট</option>
      {presets.map((preset) => (
        <option key={preset.id} value={preset.id}>
          {preset.name}
        </option>
      ))}
    </select>
  );
}

export function HeirTemplateDropdown({
  onApply,
}: {
  onApply: (heirs: Array<Pick<Heir, "name" | "relation" | "mutated">>) => void;
}) {
  const templates = usePresetList(loadHeirTemplates);

  return (
    <div className="flex w-full items-center gap-2 sm:w-auto">
      <select
        defaultValue=""
        onChange={(event) => {
          const template = templates.find((item) => item.id === event.target.value);
          event.currentTarget.value = "";
          if (template) {
            onApply(template.heirs);
            showToast("ওয়ারিশ টেমপ্লেট প্রয়োগ হয়েছে।", "success");
          }
        }}
        aria-label="ওয়ারিশ প্রিসেট প্রয়োগ"
        className="w-full min-w-40 rounded-lg border border-emerald-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-900 shadow-sm outline-none transition hover:border-emerald-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/25 dark:border-teal-700 dark:bg-[#0b4251] dark:text-slate-100 sm:w-auto"
      >
        <option value="">ওয়ারিশ প্রিসেট</option>
        {templates.map((template) => (
          <option key={template.id} value={template.id}>
            {template.name}
          </option>
        ))}
      </select>
    </div>
  );
}
