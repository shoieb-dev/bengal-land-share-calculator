"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CalendarDays,
  Check,
  Cloud,
  CloudOff,
  Download,
  FileText,
  FolderOpen,
  LayoutGrid,
  Plus,
  RefreshCw,
  Search,
  Tag,
  Upload,
  Users,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import type { Dag, KhatiyanHeader, Owner } from "@/lib/types";
import { toBengaliNumber } from "@/lib/conversions/numberConversion";
import type { SavedKhatiyanEntry } from "@/lib/utils/khatiyanLibrary";
import { listEntries } from "@/lib/utils/khatiyanLibrary";
import { loadHeirTemplates, loadOwnerPresets } from "@/lib/utils/presets";
import { readSyncTombstones } from "@/lib/utils/syncMetadata";
import { formatTimeAgo } from "@/lib/utils/storage";
import { showToast } from "@/lib/utils/toast";

type SyncStatus = "idle" | "syncing" | "synced" | "offline" | "error";
type RecordStatus = "all" | "noPossession" | "mutated" | "deceased";
type SortKey = "updatedAt" | "name" | "dags" | "owners" | "land";
type PresetOverview = {
  owners: Array<{ id: string; name: string; count: number }>;
  heirs: Array<{ id: string; name: string; count: number }>;
};

interface DashboardOverviewProps {
  libraryEntries: SavedKhatiyanEntry[];
  refreshLibrary: () => void;
  onOpenLibraryEntry: (entry: SavedKhatiyanEntry) => void;
  onViewReportEntry: (entry: SavedKhatiyanEntry) => void;
  onImportLibrary: (json: string) => Promise<{
    imported: number;
    skipped: number;
    cloudFailed: boolean;
  }>;
  onExportLibrary: () => void;
  onNewWorkspace: () => void;
  syncStatus: SyncStatus;
  lastSync: string | null;
  activeWorkspace: {
    header: KhatiyanHeader;
    owners: Owner[];
    dags: Dag[];
  };
}

const CARD =
  "rounded-xl border border-[#a7f3d0]/70 bg-white/90 shadow-[0_12px_30px_-18px_#0f766e,inset_0_1px_0_#ffffff] backdrop-blur dark:border-[#134e4a] dark:bg-[#0b1f26]/90 dark:shadow-[0_14px_34px_-18px_#020617,inset_0_1px_0_#164e4a]";
const BUTTON =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#99f6e4] bg-white px-3 py-2 text-sm font-semibold text-[#115e59] transition hover:bg-[#ecfdf5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] dark:border-[#115e59] dark:bg-[#0b1f26] dark:text-[#99f6e4] dark:hover:bg-[#123b3b]";
const GRADIENT =
  "bg-gradient-to-br from-[#059669] via-[#0d9488] to-[#0e7490] text-white shadow-[0_12px_28px_-10px_#0d9488,inset_0_1px_0_#a7f3d0]";
const formatCount = (value: number) => toBengaliNumber(String(value));
const formatLand = (value: number) => toBengaliNumber(value.toFixed(2));
const landTotal = (entry: SavedKhatiyanEntry) =>
  entry.dags.reduce((sum, dag) => sum + (Number.isFinite(dag.land) ? dag.land : 0), 0);
const heirCount = (owners: Owner[]) => owners.reduce((sum, owner) => sum + (owner.heirs?.length ?? 0), 0);

function MetricCard({
  label,
  value,
  detail,
  icon,
  accent,
}: {
  label: string;
  value: string;
  detail: string;
  icon: React.ReactNode;
  accent: string;
}) {
  return (
    <article className={`${CARD} min-w-0 p-4 transition hover:-translate-y-0.5`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold tracking-wide text-[#475569] dark:text-[#cbd5e1]">{label}</p>
          <p className="mt-2 break-words text-2xl font-extrabold text-[#0f172a] dark:text-[#f8fafc]">{value}</p>
          <p className="mt-1 text-xs text-[#64748b] dark:text-[#a8bac4]">{detail}</p>
        </div>
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-[inset_0_1px_0_#ffffff80] ${accent}`}
        >
          {icon}
        </span>
      </div>
    </article>
  );
}

function getEntryFlags(entry: SavedKhatiyanEntry) {
  return {
    noPossession: entry.owners.some((owner) => owner.noPossession),
    mutated: entry.owners.some((owner) => owner.mutated || owner.heirs?.some((heir) => heir.mutated)),
    deceased: entry.owners.some((owner) => owner.deceased),
  };
}

function safeDate(timestamp: number) {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? null : date;
}

export default function DashboardOverview({
  libraryEntries,
  refreshLibrary,
  onOpenLibraryEntry,
  onViewReportEntry,
  onImportLibrary,
  onExportLibrary,
  onNewWorkspace,
  syncStatus,
  lastSync,
  activeWorkspace,
}: DashboardOverviewProps) {
  const { status: authStatus } = useAuth();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<RecordStatus>("all");
  const [sortBy, setSortBy] = useState<SortKey>("updatedAt");
  const [sortDescending, setSortDescending] = useState(true);
  const [tableView, setTableView] = useState(false);
  const [presetOverview, setPresetOverview] = useState<PresetOverview>({ owners: [], heirs: [] });
  const [isOnline, setIsOnline] = useState(true);
  const [isImporting, setIsImporting] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  const refreshPresets = useCallback(() => {
    setPresetOverview({
      owners: loadOwnerPresets().map((preset) => ({
        id: preset.id,
        name: preset.name,
        count: preset.owners.length,
      })),
      heirs: loadHeirTemplates().map((template) => ({
        id: template.id,
        name: template.name,
        count: template.heirs.length,
      })),
    });
  }, []);
  const presetCounts = { owners: presetOverview.owners.length, heirs: presetOverview.heirs.length };

  useEffect(() => {
    refreshPresets();
    window.addEventListener("khatiyan-presets-updated", refreshPresets);
    window.addEventListener("khatiyan-local-data-updated", refreshPresets);
    return () => {
      window.removeEventListener("khatiyan-presets-updated", refreshPresets);
      window.removeEventListener("khatiyan-local-data-updated", refreshPresets);
    };
  }, [refreshPresets]);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const markOnline = () => setIsOnline(true);
    const markOffline = () => setIsOnline(false);
    window.addEventListener("online", markOnline);
    window.addEventListener("offline", markOffline);
    return () => {
      window.removeEventListener("online", markOnline);
      window.removeEventListener("offline", markOffline);
    };
  }, []);

  const metrics = useMemo(() => {
    const totalLand = libraryEntries.reduce((sum, entry) => sum + landTotal(entry), 0);
    const totalDags = libraryEntries.reduce((sum, entry) => sum + entry.dags.length, 0);
    const totalOwners = libraryEntries.reduce((sum, entry) => sum + entry.owners.length, 0);
    const totalHeirs = libraryEntries.reduce((sum, entry) => sum + heirCount(entry.owners), 0);
    const noPossession = libraryEntries.filter((entry) => getEntryFlags(entry).noPossession).length;
    const mutated = libraryEntries.filter((entry) => getEntryFlags(entry).mutated).length;
    const deceased = libraryEntries.filter((entry) => getEntryFlags(entry).deceased).length;
    const flagged = libraryEntries.filter((entry) => {
      const flags = getEntryFlags(entry);
      return flags.noPossession || flags.mutated || flags.deceased;
    }).length;
    return {
      totalLand,
      totalDags,
      totalOwners,
      totalHeirs,
      noPossession,
      mutated,
      deceased,
      flagged,
    };
  }, [libraryEntries]);

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    const result = libraryEntries.filter((entry) => {
      if (query) {
        const found =
          entry.name.toLocaleLowerCase().includes(query) ||
          entry.header.khatiyanNo.toLocaleLowerCase().includes(query) ||
          entry.header.mouja.toLocaleLowerCase().includes(query) ||
          entry.header.district.toLocaleLowerCase().includes(query) ||
          entry.dags.some((dag) => dag.name.toLocaleLowerCase().includes(query)) ||
          entry.owners.some(
            (owner) =>
              owner.name.toLocaleLowerCase().includes(query) ||
              owner.heirs?.some((heir) => heir.name.toLocaleLowerCase().includes(query)),
          );
        if (!found) return false;
      }
      if (statusFilter === "all") return true;
      return getEntryFlags(entry)[statusFilter];
    });

    const getValue = (entry: SavedKhatiyanEntry): string | number => {
      if (sortBy === "name") return entry.name.toLocaleLowerCase();
      if (sortBy === "dags") return entry.dags.length;
      if (sortBy === "owners") return entry.owners.length + heirCount(entry.owners);
      if (sortBy === "land") return landTotal(entry);
      return entry.updatedAt;
    };
    return result.sort((first, second) => {
      const a = getValue(first);
      const b = getValue(second);
      const order = typeof a === "string" && typeof b === "string" ? a.localeCompare(b) : Number(a) - Number(b);
      return sortDescending ? -order : order;
    });
  }, [libraryEntries, search, sortBy, sortDescending, statusFilter]);

  const landByKhatian = useMemo(
    () =>
      [...libraryEntries]
        .map((entry) => ({ id: entry.id, name: entry.name, value: landTotal(entry) }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 6),
    [libraryEntries],
  );
  const ownershipDistribution = useMemo(() => {
    const counts = { active: 0, noPossession: 0, mutated: 0, deceased: 0, heirs: 0 };
    libraryEntries.forEach((entry) => {
      entry.owners.forEach((owner) => {
        if (owner.noPossession) counts.noPossession++;
        else if (owner.deceased) counts.deceased++;
        else if (owner.mutated) counts.mutated++;
        else counts.active++;
        owner.heirs?.forEach((heir) => {
          if (heir.mutated) counts.mutated++;
          else counts.heirs++;
        });
      });
    });
    return [
      { key: "active", label: "সক্রিয় মালিক", value: counts.active, color: "#059669" },
      { key: "heirs", label: "ওয়ারিশ", value: counts.heirs, color: "#0e7490" },
      { key: "noPossession", label: "দখল নেই", value: counts.noPossession, color: "#d97706" },
      { key: "mutated", label: "নামজারি", value: counts.mutated, color: "#7c3aed" },
      { key: "deceased", label: "মৃত মালিক", value: counts.deceased, color: "#64748b" },
    ];
  }, [libraryEntries]);
  const recentTrend = useMemo(() => {
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
      return {
        key: `${date.getFullYear()}-${date.getMonth()}`,
        label: date.toLocaleDateString("bn-BD", { month: "short" }),
        value: 0,
      };
    });
    const monthIndex = new Map(months.map((month, index) => [month.key, index]));
    libraryEntries.forEach((entry) => {
      const date = safeDate(entry.updatedAt);
      if (!date) return;
      const index = monthIndex.get(`${date.getFullYear()}-${date.getMonth()}`);
      if (index !== undefined) months[index].value++;
    });
    return months;
  }, [libraryEntries]);

  const syncDifference = useMemo(() => {
    const localEntries = listEntries();
    const localIds = new Set(localEntries.map((entry) => entry.id));
    const mergedIds = new Set(libraryEntries.map((entry) => entry.id));
    const tombstones = readSyncTombstones();
    return {
      localOnly: localEntries.filter((entry) => !mergedIds.has(entry.id)).length,
      cloudOnly: libraryEntries.filter((entry) => !localIds.has(entry.id)).length,
      deleted: Object.keys(tombstones.savedKhatiyans).length,
    };
  }, [libraryEntries]);

  const recentEntries = useMemo(
    () => [...libraryEntries].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 5),
    [libraryEntries],
  );
  const activeLand = activeWorkspace.dags.reduce((sum, dag) => sum + dag.land, 0);
  const activeTitle =
    activeWorkspace.header.khatiyanNo || activeWorkspace.header.mouja
      ? `${activeWorkspace.header.surveyType || "খতিয়ান"} ${activeWorkspace.header.khatiyanNo} ${
          activeWorkspace.header.mouja ? `— ${activeWorkspace.header.mouja}` : ""
        }`.trim()
      : "বর্তমান ওয়ার্কস্পেস";

  const exportEntryJSON = useCallback((entry: SavedKhatiyanEntry) => {
    try {
      const blob = new Blob([JSON.stringify(entry, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${entry.name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
      showToast("JSON এক্সপোর্ট করা হয়েছে", "success");
    } catch (error) {
      console.error("Could not export khatiyan JSON:", error);
      showToast("JSON এক্সপোর্ট করা যায়নি", "error");
    }
  }, []);

  const handleImportFile = useCallback(
    async (file?: File) => {
      if (!file) return;
      setIsImporting(true);
      try {
        const result = await onImportLibrary(await file.text());
        refreshLibrary();
        refreshPresets();
        showToast(
          `ইমপোর্ট: ${formatCount(result.imported)}টি, বাদ: ${formatCount(result.skipped)}টি`,
          result.cloudFailed ? "error" : "success",
        );
        if (result.cloudFailed) {
          showToast("লোকাল ইমপোর্ট সম্পন্ন, তবে ক্লাউডে সিঙ্ক হয়নি", "error");
        }
      } catch (error) {
        console.error("Could not import khatiyan JSON:", error);
        showToast("JSON ইমপোর্ট ব্যর্থ হয়েছে", "error");
      } finally {
        setIsImporting(false);
        if (importInputRef.current) importInputRef.current.value = "";
      }
    },
    [onImportLibrary, refreshLibrary, refreshPresets],
  );

  const syncLabel =
    authStatus !== "signedIn"
      ? "শুধু লোকাল"
      : !isOnline || syncStatus === "offline"
        ? "অফলাইন · লোকাল ডেটা"
        : syncStatus === "syncing"
          ? "ক্লাউড সিঙ্ক হচ্ছে"
          : syncStatus === "synced"
            ? "ক্লাউড সিঙ্ক সম্পন্ন"
            : syncStatus === "error"
              ? "সিঙ্কে সমস্যা · লোকাল নিরাপদ"
              : "ক্লাউড সিঙ্কের অপেক্ষায়";
  const SyncIcon = authStatus === "signedIn" && isOnline && syncStatus === "synced" ? Check : CloudOff;
  const maxLand = Math.max(1, ...landByKhatian.map((item) => item.value));
  const maxOwnership = Math.max(1, ...ownershipDistribution.map((item) => item.value));
  const maxTrend = Math.max(1, ...recentTrend.map((item) => item.value));
  const activeOwnersAndHeirs = activeWorkspace.owners.length + heirCount(activeWorkspace.owners);

  return (
    <div className="min-w-0 space-y-5">
      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(event) => void handleImportFile(event.target.files?.[0])}
      />

      <header
        className={`${CARD} flex min-w-0 flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5`}
      >
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#0f766e] dark:text-[#5eead4]">
            রিপোর্ট · Overview
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#0f172a] dark:text-[#f8fafc]">ড্যাশবোর্ড ওভারভিউ</h1>
          <p className="mt-1 max-w-2xl text-sm text-[#475569] dark:text-[#cbd5e1]">
            সংরক্ষিত খতিয়ান, মালিক/ওয়ারিশ প্রিসেট, সক্রিয় ওয়ার্কস্পেস এবং দাগের এক নজরের সারাংশ।
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={`${BUTTON} ${GRADIENT} border-transparent transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0`}
            onClick={onNewWorkspace}
          >
            <Plus size={17} /> নতুন খতিয়ান
          </button>
          <button
            type="button"
            className={BUTTON}
            onClick={() => importInputRef.current?.click()}
            disabled={isImporting}
          >
            {isImporting ? <RefreshCw size={16} className="animate-spin" /> : <Upload size={16} />}
            JSON ইমপোর্ট
          </button>
          <button type="button" className={BUTTON} onClick={onExportLibrary}>
            <Download size={16} /> ব্যাকআপ
          </button>
        </div>
      </header>

      {libraryEntries.length === 0 ? (
        <section className={`${CARD} flex flex-col items-center px-5 py-12 text-center sm:px-8`}>
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#059669] to-[#0e7490] text-white shadow-[inset_0_1px_0_#ffffff80,0_14px_25px_-15px_#0f766e]">
            <FolderOpen size={30} />
          </span>
          <h2 className="mt-4 text-xl font-extrabold text-[#0f172a] dark:text-[#f8fafc]">সংরক্ষিত খতিয়ান এখনো নেই</h2>
          <p className="mt-2 max-w-md text-sm text-[#475569] dark:text-[#cbd5e1]">
            নতুন খতিয়ান হিসাব শুরু করুন অথবা আপনার JSON ব্যাকআপ ইমপোর্ট করুন। আপনার সক্রিয় ওয়ার্কস্পেস অক্ষত থাকবে।
          </p>
          <div className="mt-5 grid w-full max-w-2xl gap-2 text-left sm:grid-cols-3">
            <div className="rounded-xl border border-[#a7f3d0] bg-[#f0fdfa] p-3 dark:border-[#134e4a] dark:bg-[#092a2d]">
              <p className="text-xs text-[#475569] dark:text-[#cbd5e1]">মালিক প্রিসেট</p>
              <p className="mt-1 font-bold text-[#0f172a] dark:text-[#f8fafc]">{formatCount(presetCounts.owners)}টি</p>
            </div>
            <div className="rounded-xl border border-[#a7f3d0] bg-[#f0fdfa] p-3 dark:border-[#134e4a] dark:bg-[#092a2d]">
              <p className="text-xs text-[#475569] dark:text-[#cbd5e1]">ওয়ারিশ প্রিসেট</p>
              <p className="mt-1 font-bold text-[#0f172a] dark:text-[#f8fafc]">{formatCount(presetCounts.heirs)}টি</p>
            </div>
            <div className="min-w-0 rounded-xl border border-[#a7f3d0] bg-[#f0fdfa] p-3 dark:border-[#134e4a] dark:bg-[#092a2d]">
              <p className="text-xs text-[#475569] dark:text-[#cbd5e1]">সক্রিয় ওয়ার্কস্পেস</p>
              <p className="mt-1 truncate font-bold text-[#0f172a] dark:text-[#f8fafc]" title={activeTitle}>
                {activeTitle}
              </p>
              <p className="text-xs text-[#64748b] dark:text-[#a8bac4]">
                {formatCount(activeWorkspace.dags.length)} দাগ · {formatLand(activeLand)} শতক
              </p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button type="button" className={`${BUTTON} ${GRADIENT} border-transparent`} onClick={onNewWorkspace}>
              <Plus size={17} /> নতুন খতিয়ান
            </button>
            <button
              type="button"
              className={BUTTON}
              onClick={() => importInputRef.current?.click()}
              disabled={isImporting}
            >
              <Upload size={16} /> JSON ইমপোর্ট
            </button>
          </div>
        </section>
      ) : (
        <>
          <section aria-label="সারাংশ" className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <MetricCard
              label="সংরক্ষিত খতিয়ান"
              value={formatCount(libraryEntries.length)}
              detail="লোকাল ও সিঙ্ক হওয়া লাইব্রেরি"
              icon={<FileText size={19} />}
              accent="bg-[#059669]"
            />
            <MetricCard
              label="মোট জমি"
              value={`${formatLand(metrics.totalLand)} শতক`}
              detail={`${formatCount(metrics.totalDags)}টি দাগের যোগফল`}
              icon={<LayoutGrid size={19} />}
              accent="bg-[#0e7490]"
            />
            <MetricCard
              label="মোট দাগ"
              value={formatCount(metrics.totalDags)}
              detail="সকল সংরক্ষিত খতিয়ানে"
              icon={<Tag size={19} />}
              accent="bg-[#d97706]"
            />
            <MetricCard
              label="মালিক / ওয়ারিশ"
              value={formatCount(metrics.totalOwners + metrics.totalHeirs)}
              detail={`${formatCount(metrics.totalOwners)} মালিক · ${formatCount(metrics.totalHeirs)} ওয়ারিশ`}
              icon={<Users size={19} />}
              accent="bg-[#0f766e]"
            />
            <MetricCard
              label="ফ্ল্যাগড রেকর্ড"
              value={formatCount(metrics.flagged)}
              detail={`দখল নেই ${formatCount(metrics.noPossession)} · নামজারি ${formatCount(metrics.mutated)}`}
              icon={<Activity size={19} />}
              accent="bg-[#b45309]"
            />
          </section>

          <section className="grid min-w-0 gap-3 md:grid-cols-3">
            <div className={`${CARD} flex min-w-0 items-center gap-3 p-4`}>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
                <Users size={18} />
              </span>
              <div className="min-w-0">
                <p className="text-xs text-[#64748b] dark:text-[#a8bac4]">মালিক প্রিসেট</p>
                <p className="font-bold text-[#0f172a] dark:text-[#f8fafc]">{formatCount(presetCounts.owners)}টি</p>
              </div>
            </div>
            <div className={`${CARD} flex min-w-0 items-center gap-3 p-4`}>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ecfeff] text-[#0e7490] dark:bg-[#164e63]/50 dark:text-[#67e8f9]">
                <Users size={18} />
              </span>
              <div className="min-w-0">
                <p className="text-xs text-[#64748b] dark:text-[#a8bac4]">ওয়ারিশ প্রিসেট</p>
                <p className="font-bold text-[#0f172a] dark:text-[#f8fafc]">{formatCount(presetCounts.heirs)}টি</p>
              </div>
            </div>
            <div className={`${CARD} flex min-w-0 items-center gap-3 p-4`}>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f0fdfa] text-[#0f766e] dark:bg-[#134e4a]/60 dark:text-[#5eead4]">
                <FileText size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-[#64748b] dark:text-[#a8bac4]">সক্রিয় ওয়ার্কস্পেস</p>
                <p className="truncate font-bold text-[#0f172a] dark:text-[#f8fafc]" title={activeTitle}>
                  {activeTitle}
                </p>
                <p className="text-xs text-[#64748b] dark:text-[#a8bac4]">
                  {formatCount(activeWorkspace.dags.length)} দাগ · {formatCount(activeOwnersAndHeirs)} মালিক/ওয়ারিশ ·{" "}
                  {formatLand(activeLand)} শতক
                </p>
              </div>
            </div>
          </section>

          <section className="grid min-w-0 gap-4 xl:grid-cols-3">
            <article className={`${CARD} min-w-0 p-4 xl:col-span-2`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-bold text-[#0f172a] dark:text-[#f8fafc]">খতিয়ানভিত্তিক জমির অনুপাত</h2>
                  <p className="mt-1 text-xs text-[#64748b] dark:text-[#a8bac4]">সর্বোচ্চ ৬টি রেকর্ড · শতক</p>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
                  {formatCount(libraryEntries.length)}টি রেকর্ড
                </span>
              </div>
              <div className="mt-5 flex h-52 min-w-0 items-end gap-3 overflow-x-auto px-1 pb-1">
                {landByKhatian.map((item) => (
                  <div key={item.id} className="flex h-full min-w-16 flex-1 flex-col items-center justify-end gap-1">
                    <span className="text-[10px] font-bold text-[#334155] dark:text-blue-100">
                      {formatLand(item.value)}
                    </span>
                    <div
                      className="w-full max-w-16 rounded-t-lg bg-linear-to-t from-emerald-600 to-[#2dd4bf] shadow-[inset_0_1px_0_#ffffff80]"
                      style={{ height: `${Math.max(4, (item.value / maxLand) * 132)}px` }}
                      title={`${item.name}: ${formatLand(item.value)} শতক`}
                    />
                    <span
                      className="w-full truncate text-center text-[10px] text-[#475569] dark:text-[#cbd5e1]"
                      title={item.name}
                    >
                      {item.name}
                    </span>
                  </div>
                ))}
              </div>
            </article>

            <article className={`${CARD} min-w-0 p-4`}>
              <h2 className="font-bold text-[#0f172a] dark:text-[#f8fafc]">মালিকানা বণ্টন</h2>
              <p className="mt-1 text-xs text-[#64748b] dark:text-[#a8bac4]">মালিক ও ওয়ারিশ এন্ট্রির অবস্থা</p>
              <div className="mt-4 space-y-3">
                {ownershipDistribution.map((item) => (
                  <div key={item.key}>
                    <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                      <span className="truncate text-[#334155] dark:text-blue-100">{item.label}</span>
                      <span className="shrink-0 font-bold text-[#0f172a] dark:text-[#f8fafc]">
                        {formatCount(item.value)}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#e2e8f0] dark:bg-[#263b46]">
                      <div
                        className="h-full rounded-full transition-[width]"
                        style={{
                          width: `${item.value === 0 ? 0 : Math.max(4, (item.value / maxOwnership) * 100)}%`,
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </article>

            <article className={`${CARD} min-w-0 p-4 xl:col-span-3`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-bold text-[#0f172a] dark:text-[#f8fafc]">সাম্প্রতিক আপডেট ট্রেন্ড</h2>
                  <p className="mt-1 text-xs text-[#64748b] dark:text-[#a8bac4]">গত ছয় মাসে আপডেট হওয়া রেকর্ড</p>
                </div>
                <CalendarDays size={18} className="text-[#0f766e] dark:text-[#5eead4]" />
              </div>
              <div className="mt-4 grid grid-cols-6 gap-2 sm:gap-4">
                {recentTrend.map((month) => (
                  <div key={month.key} className="flex min-w-0 flex-col items-center gap-1">
                    <span className="text-[10px] font-bold text-[#334155] dark:text-blue-100">
                      {formatCount(month.value)}
                    </span>
                    <div className="flex h-20 w-full items-end justify-center">
                      <div
                        className="w-full max-w-12 rounded-t-lg bg-linear-to-t from-[#0e7490] to-[#5eead4] shadow-[inset_0_1px_0_#ffffff80]"
                        style={{ height: `${month.value === 0 ? 3 : Math.max(8, (month.value / maxTrend) * 60)}px` }}
                      />
                    </div>
                    <span className="truncate text-[10px] text-[#475569] dark:text-[#cbd5e1]">{month.label}</span>
                  </div>
                ))}
              </div>
            </article>
          </section>

          <section className={`${CARD} min-w-0 overflow-hidden`}>
            <div className="border-b border-[#ccfbf1] p-4 dark:border-[#134e4a]">
              <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                <div className="flex min-w-0 items-center gap-2">
                  <FileText size={19} className="shrink-0 text-[#0f766e] dark:text-[#5eead4]" />
                  <div className="min-w-0">
                    <h2 className="font-bold text-[#0f172a] dark:text-[#f8fafc]">সংরক্ষিত রেকর্ড</h2>
                    <p className="text-xs text-[#64748b] dark:text-[#a8bac4]">
                      {formatCount(filteredEntries.length)}টি দেখানো · মোট {formatCount(libraryEntries.length)}টি
                    </p>
                  </div>
                </div>
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <label className="relative min-w-[min(100%,14rem)] flex-1 xl:max-w-xs">
                    <Search
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#64748b]"
                    />
                    <input
                      type="search"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Escape") {
                          event.stopPropagation();
                          setSearch("");
                          event.currentTarget.blur();
                        }
                      }}
                      placeholder="খতিয়ান, দাগ, মালিক খুঁজুন"
                      className="min-h-10 w-full rounded-xl border border-[#cbd5e1] bg-white py-2 pl-9 pr-3 text-sm text-[#0f172a] outline-none focus:border-[#0d9488] focus:ring-2 focus:ring-[#14b8a6]/30 dark:border-[#334155] dark:bg-[#071827] dark:text-[#f8fafc]"
                    />
                  </label>
                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value as RecordStatus)}
                    aria-label="রেকর্ড স্ট্যাটাস ফিল্টার"
                    className="min-h-10 min-w-32 rounded-xl border border-[#cbd5e1] bg-white px-3 py-2 text-sm text-[#0f172a] dark:border-[#334155] dark:bg-[#071827] dark:text-[#f8fafc]"
                  >
                    <option value="all">সব স্ট্যাটাস</option>
                    <option value="noPossession">দখল নেই</option>
                    <option value="mutated">নামজারি</option>
                    <option value="deceased">মৃত মালিক</option>
                  </select>
                  <select
                    value={sortBy}
                    onChange={(event) => setSortBy(event.target.value as SortKey)}
                    aria-label="রেকর্ড সর্ট করুন"
                    className="min-h-10 min-w-32 rounded-xl border border-[#cbd5e1] bg-white px-3 py-2 text-sm text-[#0f172a] dark:border-[#334155] dark:bg-[#071827] dark:text-[#f8fafc]"
                  >
                    <option value="updatedAt">আপডেট</option>
                    <option value="name">নাম</option>
                    <option value="dags">দাগ সংখ্যা</option>
                    <option value="owners">মালিক সংখ্যা</option>
                    <option value="land">জমির পরিমাণ</option>
                  </select>
                  <button
                    type="button"
                    className={BUTTON}
                    onClick={() => setSortDescending((value) => !value)}
                    aria-label={sortDescending ? "উল্টো ক্রমে সাজান" : "সোজা ক্রমে সাজান"}
                    title={sortDescending ? "উল্টো ক্রমে সাজান" : "সোজা ক্রমে সাজান"}
                  >
                    {sortDescending ? <ArrowDown size={16} /> : <ArrowUp size={16} />}
                  </button>
                  <button type="button" className={BUTTON} onClick={() => setTableView((value) => !value)}>
                    {tableView ? "কার্ড দেখুন" : "টেবিল দেখুন"}
                  </button>
                  <button type="button" className={BUTTON} onClick={refreshLibrary} aria-label="রেকর্ড রিফ্রেশ করুন">
                    <RefreshCw size={15} />
                  </button>
                </div>
              </div>
            </div>

            {filteredEntries.length === 0 ? (
              <p className="p-8 text-center text-sm text-[#64748b] dark:text-[#a8bac4]">
                এই ফিল্টারে কোনো খতিয়ান পাওয়া যায়নি।
              </p>
            ) : tableView ? (
              <div className="max-w-full overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-[#f0fdfa] text-xs text-[#475569] dark:bg-[#092a2d] dark:text-[#cbd5e1]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">খতিয়ান</th>
                      <th className="px-4 py-3 font-semibold">মৌজা</th>
                      <th className="px-4 py-3 text-right font-semibold">দাগ</th>
                      <th className="px-4 py-3 text-right font-semibold">মালিক/ওয়ারিশ</th>
                      <th className="px-4 py-3 text-right font-semibold">জমি</th>
                      <th className="px-4 py-3 font-semibold">আপডেট</th>
                      <th className="px-4 py-3 text-right font-semibold">কুইক অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e8f0] dark:divide-[#263b46]">
                    {filteredEntries.map((entry) => (
                      <tr
                        key={entry.id}
                        className="text-[#334155] hover:bg-[#f8fafc] dark:text-blue-100 dark:hover:bg-white/3"
                      >
                        <td className="max-w-56 truncate px-4 py-3 font-semibold" title={entry.name}>
                          {entry.name}
                        </td>
                        <td className="max-w-40 truncate px-4 py-3">{entry.header.mouja || "—"}</td>
                        <td className="px-4 py-3 text-right">{formatCount(entry.dags.length)}</td>
                        <td className="px-4 py-3 text-right">
                          {formatCount(entry.owners.length + heirCount(entry.owners))}
                        </td>
                        <td className="px-4 py-3 text-right">{formatLand(landTotal(entry))} শতক</td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs">
                          {formatTimeAgo(new Date(entry.updatedAt))}
                        </td>
                        <td className="px-4 py-3">
                          <RecordActions
                            entry={entry}
                            onLoad={onOpenLibraryEntry}
                            onReport={onViewReportEntry}
                            onExport={exportEntryJSON}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="grid min-w-0 gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
                {filteredEntries.map((entry) => {
                  const flags = getEntryFlags(entry);
                  return (
                    <article key={entry.id} className={`${CARD} min-w-0 p-4`}>
                      <div className="flex min-w-0 items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate font-bold text-[#0f172a] dark:text-[#f8fafc]" title={entry.name}>
                            {entry.name}
                          </h3>
                          <p className="mt-1 truncate text-xs text-[#64748b] dark:text-[#a8bac4]">
                            খতিয়ান {entry.header.khatiyanNo || "—"} · {entry.header.mouja || "মৌজা নেই"}
                          </p>
                        </div>
                        {flags.noPossession || flags.mutated || flags.deceased ? (
                          <span className="shrink-0 rounded-full border border-[#fcd34d] bg-[#fffbeb] px-2 py-1 text-[10px] font-bold text-[#92400e] dark:border-[#92400e] dark:bg-[#451a03]/40 dark:text-[#fde68a]">
                            ফ্ল্যাগ
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-[#475569] dark:text-[#cbd5e1]">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <Tag size={13} className="shrink-0 text-[#0f766e]" />
                          {formatCount(entry.dags.length)} দাগ
                        </span>
                        <span className="flex min-w-0 items-center gap-1.5">
                          <Users size={13} className="shrink-0 text-[#0f766e]" />
                          {formatCount(entry.owners.length + heirCount(entry.owners))} মালিক/ওয়ারিশ
                        </span>
                        <span className="col-span-2 flex min-w-0 items-center gap-1.5">
                          <LayoutGrid size={13} className="shrink-0 text-[#0f766e]" />
                          {formatLand(landTotal(entry))} শতক
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {flags.noPossession && <FlagBadge>দখল নেই</FlagBadge>}
                        {flags.mutated && <FlagBadge>নামজারি</FlagBadge>}
                        {flags.deceased && <FlagBadge>মৃত মালিক</FlagBadge>}
                        {!flags.noPossession && !flags.mutated && !flags.deceased && <FlagBadge>স্বাভাবিক</FlagBadge>}
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#e2e8f0] pt-3 text-[11px] text-[#64748b] dark:border-[#263b46] dark:text-[#a8bac4]">
                        <span className="min-w-0 truncate">{formatTimeAgo(new Date(entry.updatedAt))}</span>
                        <RecordActions
                          entry={entry}
                          onLoad={onOpenLibraryEntry}
                          onReport={onViewReportEntry}
                          onExport={exportEntryJSON}
                        />
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className={`${CARD} grid min-w-0 gap-0 overflow-hidden lg:grid-cols-[1.15fr_1fr]`}>
            <div className="min-w-0 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <Activity size={18} className="shrink-0 text-[#0f766e] dark:text-[#5eead4]" />
                  <div className="min-w-0">
                    <h2 className="font-bold text-[#0f172a] dark:text-[#f8fafc]">সাম্প্রতিক অ্যাক্টিভিটি</h2>
                    <p className="text-xs text-[#64748b] dark:text-[#a8bac4]">সর্বশেষ আপডেট হওয়া খতিয়ান</p>
                  </div>
                </div>
                <span
                  className="inline-flex max-w-full shrink-0 items-center gap-1.5 rounded-full border border-[#99f6e4] bg-[#f0fdfa] px-2.5 py-1 text-[10px] font-bold text-[#115e59] dark:border-[#115e59] dark:bg-[#092a2d] dark:text-[#99f6e4]"
                  title={syncLabel}
                >
                  {syncStatus === "syncing" ? (
                    <RefreshCw size={12} className="animate-spin" />
                  ) : authStatus === "signedIn" && isOnline && syncStatus === "synced" ? (
                    <SyncIcon size={12} />
                  ) : (
                    <CloudOff size={12} />
                  )}
                  <span className="truncate">{syncLabel}</span>
                </span>
              </div>
              <div className="mt-3 divide-y divide-[#e2e8f0] dark:divide-[#263b46]">
                {recentEntries.length === 0 ? (
                  <p className="py-3 text-sm text-[#64748b] dark:text-[#a8bac4]">কোনো আপডেট নেই।</p>
                ) : (
                  recentEntries.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      className="flex min-w-0 w-full items-center gap-3 py-3 text-left transition hover:bg-[#f8fafc] dark:hover:bg-white/3"
                      onClick={() => onOpenLibraryEntry(entry)}
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
                        <FileText size={16} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-[#0f172a] dark:text-[#f8fafc]">
                          {entry.name}
                        </span>
                        <span className="block truncate text-[11px] text-[#64748b] dark:text-[#a8bac4]">
                          {formatCount(entry.dags.length)} দাগ ·{" "}
                          {formatCount(entry.owners.length + heirCount(entry.owners))} মালিক/ওয়ারিশ
                        </span>
                      </span>
                      <span className="shrink-0 text-[10px] text-[#64748b] dark:text-[#a8bac4]">
                        {formatTimeAgo(new Date(entry.updatedAt))}
                      </span>
                      <ArrowRight size={14} className="shrink-0 text-[#0f766e]" />
                    </button>
                  ))
                )}
              </div>
            </div>

            <div className="min-w-0 border-t border-[#ccfbf1] p-4 dark:border-[#134e4a] lg:border-l lg:border-t-0">
              <div className="flex items-center gap-2">
                <Cloud size={18} className="text-[#0f766e] dark:text-[#5eead4]" />
                <h2 className="font-bold text-[#0f172a] dark:text-[#f8fafc]">সিঙ্ক ও ডেটা উৎস</h2>
              </div>
              <dl className="mt-3 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#64748b] dark:text-[#a8bac4]">সর্বশেষ ক্লাউড সিঙ্ক</dt>
                  <dd className="text-right font-semibold text-[#334155] dark:text-blue-100">
                    {lastSync ? formatTimeAgo(new Date(lastSync)) : "এখনো সিঙ্ক হয়নি"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#64748b] dark:text-[#a8bac4]">লোকাল লাইব্রেরি</dt>
                  <dd className="font-semibold text-[#334155] dark:text-blue-100">
                    {formatCount(listEntries().length)}টি
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#64748b] dark:text-[#a8bac4]">ক্লাউড থেকে মিলে পাওয়া</dt>
                  <dd className="font-semibold text-[#334155] dark:text-blue-100">
                    {formatCount(syncDifference.cloudOnly)}টি
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#64748b] dark:text-[#a8bac4]">মুছে ফেলার সিঙ্ক চিহ্ন</dt>
                  <dd className="font-semibold text-[#334155] dark:text-blue-100">
                    {formatCount(syncDifference.deleted)}টি
                  </dd>
                </div>
              </dl>
              <p className="mt-3 rounded-lg bg-[#f0fdfa] p-2.5 text-[11px] leading-relaxed text-[#115e59] dark:bg-[#092a2d] dark:text-[#99f6e4]">
                {syncDifference.localOnly > 0
                  ? `${formatCount(syncDifference.localOnly)}টি লোকাল রেকর্ড সিঙ্কড তালিকায় নেই।`
                  : syncDifference.cloudOnly > 0
                    ? "ক্লাউড রেকর্ডগুলো বর্তমান অ্যাকাউন্টের লাইব্রেরিতে একত্রে দেখানো হয়েছে।"
                    : "ড্যাশবোর্ড লোকাল লাইব্রেরি ও এই অ্যাকাউন্টের সিঙ্ক হওয়া রেকর্ড একসাথে দেখায়। সাইন-আউট/অফলাইনেও লোকাল ডেটা পাওয়া যায়।"}
              </p>
            </div>
          </section>
        </>
      )}
      <section className={`${CARD} min-w-0 p-4`}>
        <div className="mb-3">
          <h2 className="font-bold text-[#0f172a] dark:text-[#f8fafc]">সংরক্ষিত মালিক ও ওয়ারিশ প্রিসেট</h2>
          <p className="mt-1 text-xs text-[#64748b] dark:text-[#a8bac4]">
            বর্তমান অ্যাকাউন্টের স্থানীয় প্রিসেট লাইব্রেরি থেকে
          </p>
        </div>
        <div className="grid min-w-0 gap-3 md:grid-cols-2">
          <PresetList title="মালিক প্রিসেট" items={presetOverview.owners} unit="জন মালিক" />
          <PresetList title="ওয়ারিশ প্রিসেট" items={presetOverview.heirs} unit="জন ওয়ারিশ" />
        </div>
      </section>
    </div>
  );
}

function RecordActions({
  entry,
  onLoad,
  onReport,
  onExport,
}: {
  entry: SavedKhatiyanEntry;
  onLoad: (entry: SavedKhatiyanEntry) => void;
  onReport: (entry: SavedKhatiyanEntry) => void;
  onExport: (entry: SavedKhatiyanEntry) => void;
}) {
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
      <button
        type="button"
        className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#99f6e4] bg-[#f0fdfa] px-2.5 text-[11px] font-bold text-[#115e59] transition hover:bg-[#ccfbf1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] dark:border-[#115e59] dark:bg-[#092a2d] dark:text-[#99f6e4] dark:hover:bg-[#123b3b]"
        onClick={(event) => {
          event.stopPropagation();
          onLoad(entry);
        }}
        title="সক্রিয় এডিটরে খতিয়ান লোড করুন"
      >
        <ArrowRight size={13} /> লোড
      </button>
      <button
        type="button"
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#cbd5e1] bg-white text-[#334155] transition hover:bg-[#f1f5f9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] dark:border-[#334155] dark:bg-[#071827] dark:text-[#cbd5e1] dark:hover:bg-white/10"
        onClick={(event) => {
          event.stopPropagation();
          onReport(entry);
        }}
        title="রিপোর্ট / প্রিন্ট ভিউ খুলুন"
        aria-label={`${entry.name} রিপোর্ট খুলুন`}
      >
        <FileText size={15} />
      </button>
      <button
        type="button"
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#cbd5e1] bg-white text-[#334155] transition hover:bg-[#f1f5f9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] dark:border-[#334155] dark:bg-[#071827] dark:text-[#cbd5e1] dark:hover:bg-white/10"
        onClick={(event) => {
          event.stopPropagation();
          onExport(entry);
        }}
        title="এই খতিয়ানের JSON এক্সপোর্ট"
        aria-label={`${entry.name} JSON এক্সপোর্ট`}
      >
        <Download size={15} />
      </button>
    </div>
  );
}

function FlagBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="max-w-full rounded-full border border-[#cbd5e1] bg-[#f8fafc] px-2 py-1 text-[10px] font-semibold text-[#475569] dark:border-[#334155] dark:bg-[#10212b] dark:text-[#cbd5e1]">
      {children}
    </span>
  );
}

function PresetList({
  title,
  items,
  unit,
}: {
  title: string;
  items: Array<{ id: string; name: string; count: number }>;
  unit: string;
}) {
  return (
    <section className="min-w-0 rounded-xl border border-[#ccfbf1] bg-[#f0fdfa]/70 p-3 dark:border-[#134e4a] dark:bg-[#092a2d]/70">
      <h3 className="text-sm font-bold text-[#115e59] dark:text-[#99f6e4]">{title}</h3>
      {items.length === 0 ? (
        <p className="mt-2 text-xs text-[#64748b] dark:text-[#a8bac4]">কোনো প্রিসেট সংরক্ষিত নেই।</p>
      ) : (
        <ul className="mt-2 max-h-40 space-y-1.5 overflow-y-auto">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex min-w-0 items-center justify-between gap-3 rounded-lg bg-white/80 px-2.5 py-2 text-xs dark:bg-[#071827]/70"
            >
              <span className="min-w-0 truncate font-semibold text-[#334155] dark:text-blue-100" title={item.name}>
                {item.name}
              </span>
              <span className="shrink-0 text-[#64748b] dark:text-[#a8bac4]">
                {formatCount(item.count)} {unit}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
