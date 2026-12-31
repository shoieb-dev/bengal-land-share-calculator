"use client";
import { useAuth } from "@/components/auth/AuthProvider";
import {
  Dag,
  DeleteModalType,
  Heir,
  KhatiyanHeader,
  Owner,
  ResetModalType,
  ResultRow,
  ValidationError,
} from "@/lib/types";
import { parseNumber, toBengaliNumber } from "@/lib/conversions/numberConversion";
import {
  clearLocalStorage,
  getLastSavedTime,
  hasStoredData,
  isAutoSaveEnabled,
  loadFromLocalStorage,
  saveToLocalStorage,
  setAutoSaveEnabled as setStorageAutoSave,
} from "@/lib/utils/storage";
import { getGongShareRatio } from "@/lib/utils/plotAllocation";
import { calculateKhatianResult } from "@/lib/utils/calculateKhatianResult";
import { computeHeirShares } from "@/lib/utils/heirShare";
import { showToast } from "@/lib/utils/toast";
import { useWorkspaceHistory } from "@/hooks/useWorkspaceHistory";
import { useTheme } from "@/hooks/useTheme";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import FloatingActions from "./ui/FloatingActions";
import AppToast from "../common/AppToast";
import Header from "./ui/Header";
import DagForm from "./forms/DagForm";
import { DeleteModal } from "../common/DeleteModal";
import { ErrorModal } from "../common/ErrorModal";
import KhatiyanHeaderForm from "./forms/KhatiyanHeaderForm";
import LoadDataModal from "./modals/LoadDataModal";
import { OwnerForm } from "./forms/OwnerForm";
import { ResetModal } from "./modals/ResetModal";
import { ResultTable } from "./visualization/ResultTable";
import DashboardOverview from "../reports/DashboardOverview";
import TemplateModal from "./modals/TemplateModal";
import ReverseConverterModal from "./modals/ReverseConverterModal";
import SavedKhatiyansModal from "./modals/SavedKhatiyansModal";
import {
  deleteEntry as deleteLibraryEntry,
  exportLibrary,
  importLibrary,
  isWorkspaceEmpty,
  listEntries,
  renameEntry as renameLibraryEntry,
  saveEntry as saveLibraryEntry,
  SavedKhatiyanEntry,
} from "@/lib/utils/khatiyanLibrary";
import { CLOUD_LIBRARY_UPDATED_EVENT, importFirestoreKhatiyans } from "@/lib/utils/cloudSyncData";
import { readSyncTombstones } from "@/lib/utils/syncMetadata";
import { KhatiyanTemplate } from "@/lib/constants/templates";
import { Calculator, LibraryBig, LoaderCircle, RotateCcw, Save } from "lucide-react";
import ComplexTemplateModal from "./modals/ComplexTemplateModal";
import DagAnalysis from "./visualization/DagAnalysis";
import NavigationSidebar, { DagSubview, KhatianSubview, MainSection, ReportSubview } from "./ui/NavigationSidebar";
import { ResultCharts } from "./visualization/ResultCharts";
import { downloadPDF } from "@/lib/exports/pdfExport";
import { downloadImage } from "@/lib/exports/imageExportDom";

// Main Component
export default function KhatiyanCalculator() {
  const { theme, toggleTheme, mounted } = useTheme();
  const { status: authStatus, user } = useAuth();
  const [activeSection, setActiveSection] = useState<MainSection>("khatian");
  const [khatianSubview, setKhatianSubview] = useState<KhatianSubview>("new");
  const [dagSubview, setDagSubview] = useState<DagSubview>("plot-allocation");
  const [reportSubview, setReportSubview] = useState<ReportSubview>("summary");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dashboardSyncStatus, setDashboardSyncStatus] = useState<"idle" | "syncing" | "synced" | "offline" | "error">(
    "idle",
  );
  const [dashboardLastSync, setDashboardLastSync] = useState<string | null>(null);
  const [dags, setDags] = useState<Dag[]>([]);
  const [owners, setOwners] = useState<Owner[]>([]);
  const [result, setResult] = useState<ResultRow[]>([]);
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [showResult, setShowResult] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);
  const isCalculatingRef = useRef(false);
  const resultRef = useRef<HTMLDivElement>(null);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [deleteModal, setDeleteModal] = useState<DeleteModalType>({ show: false, type: null, index: -1, name: "" });
  const [resetModal, setResetModal] = useState<ResetModalType>({ show: false });
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [showComplexTemplateModal, setShowComplexTemplateModal] = useState(false);
  const [header, setHeader] = useState<KhatiyanHeader>({
    surveyType: "বি এস",
    district: "চট্টগ্রাম",
    khatiyanNo: "৫৫",
    thana: "আনোয়ারা",
    mouja: "গুয়াপঞ্চক",
    jlNo: "২",
    reSaNo: "",
  });

  // Add handler
  const handleLoadTemplate = (template: KhatiyanTemplate) => {
    commitHistory();
    // Load header
    setHeader({
      surveyType: template.header.surveyType || "বি এস",
      district: template.header.district || "চট্টগ্রাম",
      khatiyanNo: template.header.khatiyanNo || "",
      thana: template.header.thana || "",
      mouja: template.header.mouja || "",
      jlNo: template.header.jlNo || "",
      reSaNo: template.header.reSaNo || "",
      correspondingKhatiyanNo: template.header.correspondingKhatiyanNo || "",
      remarks: template.header.remarks || "",
    });

    // Load owners
    setOwners(template.owners as Owner[]);

    // Load dags
    setDags(template.dags);

    // Clear results
    setResult([]);
    setShowResult(false);

    // Save to storage
    handleAutoSave();
  };

  const handleLoadComplexTemplate = (templateOwners: Owner[]) => {
    commitHistory();
    setOwners(templateOwners);
    setDags([{ name: "১", land: 100 }]);
    setResult([]);
    setShowResult(false);
  };

  const [showLoadModal, setShowLoadModal] = useState(false);
  const [lastSavedTime, setLastSavedTime] = useState<Date | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showReverseModal, setShowReverseModal] = useState(false);
  const [showLibraryModal, setShowLibraryModal] = useState(false);
  const [libraryEntries, setLibraryEntries] = useState<SavedKhatiyanEntry[]>([]);
  const cloudLibraryLoaded = useRef(false);
  const [activeEntryId, setActiveEntryId] = useState<string | null>(null);
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true);
  const [selectedReportId, setSelectedReportId] = useState<string>("workspace");
  const handleSyncStateChange = useCallback(
    (status: "idle" | "syncing" | "synced" | "offline" | "error", lastSync: string | null) => {
      setDashboardSyncStatus(status);
      setDashboardLastSync(lastSync);
    },
    [],
  );

  useEffect(() => {
    const readHash = () => {
      const match = window.location.hash.match(/^#(khatian|dag-analysis|reports)(?:\/([^/?]+))?/);
      if (!match) return;
      setActiveSection(match[1] as MainSection);
      if (match[1] === "khatian") setKhatianSubview((match[2] as KhatianSubview) || "new");
      if (match[1] === "dag-analysis") setDagSubview((match[2] as DagSubview) || "plot-allocation");
      if (match[1] === "reports") setReportSubview((match[2] as ReportSubview) || "summary");
    };
    readHash();
    window.addEventListener("hashchange", readHash);
    return () => window.removeEventListener("hashchange", readHash);
  }, []);

  const updateNavigation = (section: MainSection, subview?: string) => {
    setActiveSection(section);
    setSidebarOpen(false);
    const hash = subview ? `#${section}/${subview}` : `#${section}`;
    window.history.replaceState(null, "", hash);
  };

  // ─── Undo/Redo (coarse workspace snapshots on discrete actions) ───
  const history = useWorkspaceHistory();
  const takeSnapshot = useCallback(
    () => ({ header: { ...header }, owners: [...owners], dags: [...dags] }),
    [header, owners, dags],
  );
  const applySnapshot = useCallback((snap: { header: KhatiyanHeader; owners: Owner[]; dags: Dag[] }) => {
    setHeader(snap.header);
    setOwners(snap.owners);
    setDags(snap.dags);
    setResult([]);
    setShowResult(false);
    setErrors([]);
  }, []);
  const commitHistory = useCallback(() => {
    history.commit(takeSnapshot());
  }, [history, takeSnapshot]);
  const handleUndo = useCallback(() => {
    const snap = history.undo();
    if (snap) {
      applySnapshot(snap);
      showToast("পূর্বের অবস্থায় ফেরত যাওয়া হয়েছে", "info");
    }
  }, [history, applySnapshot]);
  const handleRedo = useCallback(() => {
    const snap = history.redo();
    if (snap) {
      applySnapshot(snap);
      showToast("পরের অবস্থায় যাওয়া হয়েছে", "info");
    }
  }, [history, applySnapshot]);

  // Check for saved data on mount
  useEffect(() => {
    const autoSave = isAutoSaveEnabled();
    setAutoSaveEnabled(autoSave);

    if (hasStoredData()) {
      const savedTime = getLastSavedTime();
      setLastSavedTime(savedTime);
      setShowLoadModal(true);
    }
  }, []);

  useEffect(() => {
    const locationDetails = [
      `${header.mouja.trim() || "-"}`,
      `${header.thana.trim() || "-"}`,
      `${header.district.trim() || "-"}`,
    ].join(", ");

    document.title = `${header.surveyType.trim() || "-"} খতিয়ান হিসাব:${toBengaliNumber(
      header.khatiyanNo.trim() || "-",
    )} (${locationDetails})`;
  }, [header]);

  // Auto-save function
  const handleAutoSave = useCallback(() => {
    if (!autoSaveEnabled) return;

    if (owners.length > 0 || dags.length > 0) {
      setIsSaving(true);
      const success = saveToLocalStorage(header, owners, dags);
      if (success) {
        setLastSavedTime(new Date());
      }
      setTimeout(() => setIsSaving(false), 500);
    }
  }, [owners, dags, header, autoSaveEnabled]);

  // Auto-save every 30 seconds
  useEffect(() => {
    if (!autoSaveEnabled) return;

    const interval = setInterval(() => {
      handleAutoSave();
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [handleAutoSave, autoSaveEnabled]);

  // Auto-save on changes (debounced)
  useEffect(() => {
    if (!autoSaveEnabled) return;

    const timeoutId = setTimeout(() => {
      handleAutoSave();
    }, 2000); // 2 seconds after last change

    return () => clearTimeout(timeoutId);
  }, [header, owners, dags, handleAutoSave, autoSaveEnabled]);

  // Manual save function
  const handleManualSave = () => {
    setIsSaving(true);
    const success = saveToLocalStorage(header, owners, dags);
    if (success) {
      setLastSavedTime(new Date());
      showToast("ডেটা সফলভাবে সংরক্ষিত হয়েছে!", "success");
    } else {
      showToast("ডেটা সংরক্ষণ করতে সমস্যা হয়েছে", "error");
    }
    setTimeout(() => setIsSaving(false), 500);
  };

  // Load data from storage
  const handleLoadData = () => {
    const data = loadFromLocalStorage();
    if (data) {
      commitHistory();
      setHeader(data.header);
      setOwners(data.owners);
      setDags(data.dags);
      setLastSavedTime(new Date(data.timestamp));
    }
    setShowLoadModal(false);
  };

  // Discard saved data
  const handleDiscardData = () => {
    clearLocalStorage();
    setShowLoadModal(false);
    setLastSavedTime(null);
  };

  // Toggle auto-save
  const handleToggleAutoSave = (enabled: boolean) => {
    setAutoSaveEnabled(enabled);
    setStorageAutoSave(enabled);
    if (enabled) {
      handleAutoSave(); // Save immediately when enabled
    }
  };

  // Update reset function to clear storage
  const confirmReset = () => {
    commitHistory();
    history.clear();
    setHeader({
      surveyType: "",
      district: "",
      khatiyanNo: "",
      thana: "",
      mouja: "",
      jlNo: "",
      reSaNo: "",
      correspondingKhatiyanNo: "",
      remarks: "",
    });
    setDags([]);
    setOwners([]);
    setResult([]);
    setErrors([]);
    setShowResult(false);
    setShowErrorModal(false);
    setResetModal({ show: false });
    setActiveEntryId(null);
    clearLocalStorage(); // Clear saved data
    setLastSavedTime(null);
  };

  // Update handleHeaderChange
  const handleHeaderChange = (field: keyof KhatiyanHeader, value: string) => {
    const identifiesKhatiyan =
      field === "surveyType" ||
      field === "khatiyanNo" ||
      field === "district" ||
      field === "thana" ||
      field === "mouja" ||
      field === "jlNo";
    if (identifiesKhatiyan && header[field] !== value) {
      setActiveEntryId(null);
    }
    setHeader({ ...header, [field]: value });
  };

  // ─── Saved Khatiyan Library ──
  const refreshLibrary = useCallback(() => {
    const localEntries = listEntries();
    const tombstones = readSyncTombstones().savedKhatiyans;
    setLibraryEntries((current) => {
      if (!cloudLibraryLoaded.current) return localEntries;
      const merged = new Map(current.map((entry) => [entry.id, entry]));
      localEntries.forEach((entry) => {
        if ((tombstones[entry.id] ?? 0) > entry.updatedAt) return;
        const remote = merged.get(entry.id);
        if (!remote || entry.updatedAt >= remote.updatedAt) merged.set(entry.id, entry);
      });
      Object.entries(tombstones).forEach(([id, deletedAt]) => {
        const entry = merged.get(id);
        if (!entry || deletedAt >= entry.updatedAt) merged.delete(id);
      });
      return Array.from(merged.values()).sort((a, b) => b.updatedAt - a.updatedAt);
    });
  }, []);

  useEffect(() => {
    refreshLibrary();
  }, [refreshLibrary]);

  useEffect(() => {
    window.addEventListener("khatiyan-library-updated", refreshLibrary);
    return () => window.removeEventListener("khatiyan-library-updated", refreshLibrary);
  }, [refreshLibrary]);

  useEffect(() => {
    cloudLibraryLoaded.current = false;
    setLibraryEntries(listEntries());
  }, [authStatus, user?.uid]);

  useEffect(() => {
    const handleCloudLibraryUpdated = (event: Event) => {
      const detail = (event as CustomEvent<{ accountId: string; entries: SavedKhatiyanEntry[] }>).detail;
      if (authStatus !== "signedIn" || detail?.accountId !== user?.uid || !Array.isArray(detail.entries)) return;
      cloudLibraryLoaded.current = true;
      setLibraryEntries(detail.entries);
    };
    window.addEventListener(CLOUD_LIBRARY_UPDATED_EVENT, handleCloudLibraryUpdated);
    return () => window.removeEventListener(CLOUD_LIBRARY_UPDATED_EVENT, handleCloudLibraryUpdated);
  }, [authStatus, user?.uid]);

  /** Snapshot current non-empty workspace into the library (no data loss on switch). */
  const snapshotWorkspace = useCallback(() => {
    if (isWorkspaceEmpty(owners, dags)) return;
    const existing = libraryEntries.find((entry) => entry.id === activeEntryId);
    const saved = saveLibraryEntry({
      id: activeEntryId ?? undefined,
      name: existing?.name,
      createdAt: existing?.createdAt,
      header,
      owners,
      dags,
    });
    if (saved) setActiveEntryId(saved.id);
    refreshLibrary();
  }, [owners, dags, header, activeEntryId, libraryEntries, refreshLibrary]);

  const handleSaveToLibrary = () => {
    if (isWorkspaceEmpty(owners, dags)) {
      showToast("সংরক্ষণের মতো কোনো ডেটা নেই", "error");
      return;
    }
    const existing = libraryEntries.find((entry) => entry.id === activeEntryId);
    const saved = saveLibraryEntry({
      id: activeEntryId ?? undefined,
      name: existing?.name,
      createdAt: existing?.createdAt,
      header,
      owners,
      dags,
    });
    if (saved) {
      setActiveEntryId(saved.id);
      refreshLibrary();
      showToast(`“${saved.name}” সংরক্ষিত হয়েছে`, "success");
    } else {
      showToast("সংরক্ষণ করতে সমস্যা হয়েছে", "error");
    }
  };

  const handleOpenLibraryEntry = (entry: SavedKhatiyanEntry) => {
    if (entry.id !== activeEntryId) snapshotWorkspace();
    commitHistory();
    setHeader(entry.header);
    setOwners(entry.owners);
    setDags(entry.dags);
    setResult([]);
    setShowResult(false);
    setErrors([]);
    setActiveEntryId(entry.id);
    setShowLibraryModal(false);
    setKhatianSubview("new");
    updateNavigation("khatian", "new");
    showToast(`“${entry.name}” খোলা হয়েছে`, "success");
  };

  const handleNewWorkspace = () => {
    snapshotWorkspace();
    commitHistory();
    setHeader({
      surveyType: "",
      district: "",
      khatiyanNo: "",
      thana: "",
      mouja: "",
      jlNo: "",
      reSaNo: "",
      correspondingKhatiyanNo: "",
      remarks: "",
    });
    setDags([]);
    setOwners([]);
    setResult([]);
    setErrors([]);
    setShowResult(false);
    setActiveEntryId(null);
    showToast("নতুন খতিয়ান শুরু করুন", "info");
  };

  // ─── Keyboard shortcuts (dispatched by KeyboardShortcutsLayer) ───
  const shortcutActionRef = useRef<(action: string) => void>(() => {});

  // Seed history baseline once so the first undo has something to return to.
  const historySeeded = useRef(false);
  useEffect(() => {
    if (!historySeeded.current) {
      historySeeded.current = true;
      history.sync({ header: { ...header }, owners: [...owners], dags: [...dags] });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onShortcut = (e: Event) => shortcutActionRef.current((e as CustomEvent<string>).detail);
    window.addEventListener("khatiyan-shortcut", onShortcut);
    return () => window.removeEventListener("khatiyan-shortcut", onShortcut);
  }, []);

  const handleRenameEntry = (id: string, name: string) => {
    const fallbackEntry = libraryEntries.find((entry) => entry.id === id);
    if (renameLibraryEntry(id, name, fallbackEntry)) {
      refreshLibrary();
      showToast("নাম পরিবর্তন হয়েছে", "success");
    } else {
      showToast("নাম পরিবর্তন করা যায়নি", "error");
    }
  };

  const handleDeleteEntry = (id: string) => {
    if (deleteLibraryEntry(id)) {
      if (activeEntryId === id) setActiveEntryId(null);
      refreshLibrary();
      showToast("খতিয়ান মুছে ফেলা হয়েছে", "success");
    } else {
      showToast("মুছতে সমস্যা হয়েছে", "error");
    }
  };

  const handleExportLibrary = () => {
    try {
      const blob = new Blob([exportLibrary(libraryEntries)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `khatiyan-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("ব্যাকআপ ডাউনলোড হয়েছে", "success");
    } catch {
      showToast("ব্যাকআপ তৈরি করা যায়নি", "error");
    }
  };

  const handleImportLibrary = async (json: string) => {
    const res = importLibrary(json, libraryEntries);
    refreshLibrary();
    if (authStatus === "signedIn" && user && res.addedEntries.length > 0) {
      try {
        await importFirestoreKhatiyans(user.uid, res.addedEntries);
      } catch (error) {
        console.error("Error importing khatiyans to Firestore:", error);
        return { imported: res.imported, skipped: res.skipped, cloudFailed: true };
      }
    }
    return { imported: res.imported, skipped: res.skipped, cloudFailed: false };
  };
  // ──────────────────────────────────────────────────────────────────────────

  const calculateShareRatio = (owner: Owner): number => {
    return owner.ana / 16 + owner.gonda / 320 + owner.kora / 1280 + owner.kranti / 3840 + owner.til / 76800;
  };

  const validate = (): ValidationError[] => {
    const newErrors: ValidationError[] = [];

    if (owners.length === 0) {
      newErrors.push({ type: "owners", message: "অন্তত একজন মালিক যোগ করুন" });
    }

    if (dags.length === 0) {
      newErrors.push({ type: "dags", message: "অন্তত একটি দাগ যোগ করুন" });
    }

    owners.forEach((owner, i) => {
      if (!owner.name.trim()) {
        newErrors.push({ type: "owner", message: `${toBengaliNumber(i + 1)} নং মালিক এর নাম লিখুন` });
      }
      const ratio = calculateShareRatio(owner);
      if (ratio === 0) {
        newErrors.push({
          type: "owner",
          message: `${owner.name || `${toBengaliNumber(i + 1)} নং মালিক`} এর অংশ নির্বাচন করুন`,
        });
      }
      if (owner.deceased) {
        if (!owner.heirs || owner.heirs.length === 0) {
          newErrors.push({
            type: "owner",
            message: `${owner.name || `${toBengaliNumber(i + 1)} নং মালিক`} মৃত — অন্তত একজন ওয়ারিশ যোগ করুন`,
          });
        } else {
          owner.heirs.forEach((heir, j) => {
            if (!heir.name.trim()) {
              newErrors.push({
                type: "owner",
                message: `${owner.name || `${toBengaliNumber(i + 1)} নং মালিক`} এর ${toBengaliNumber(j + 1)} নং ওয়ারিশ  এর নাম লিখুন`,
              });
            }
          });
          if (owner.heirs.every((h) => h.mutated)) {
            newErrors.push({
              type: "owner",
              message: `${owner.name || `${toBengaliNumber(i + 1)} নং মালিক`} — সব ওয়ারিশ নামজারিকৃত, অন্তত একজন সক্রিয় রাখুন`,
            });
          }
        }
      }
    });

    dags.forEach((dag, i) => {
      if (!dag.name.trim()) {
        newErrors.push({ type: "dag", message: `${toBengaliNumber(i + 1)} নং দাগ এর নাম লিখুন` });
      }
      if (dag.land <= 0) {
        newErrors.push({ type: "dag", message: `${toBengaliNumber(i + 1)} নং দাগ এর জমির পরিমাণ ০ এর বেশি হতে হবে` });
      }
      const gongEntries = dag.gongEntries ?? dag.gongAllocations ?? (dag.gongAllocation ? [dag.gongAllocation] : []);
      if (gongEntries.length > 0) {
        let totalEntryRatio = 0;
        gongEntries.forEach((entry, entryIndex) => {
          const selectedNames = new Set(entry.ownerNames);
          const selectedOwnerCount = owners.filter((owner) => selectedNames.has(owner.name)).length;
          if (selectedOwnerCount !== selectedNames.size || selectedOwnerCount === 0) {
            newErrors.push({
              type: "dag",
              message: `${toBengaliNumber(i + 1)} নং দাগ এর গং/হিস্যা এন্ট্রি ${toBengaliNumber(entryIndex + 1)}-এ তালিকা থেকে মালিক নির্বাচন করুন`,
            });
          }
          const entryRatio = getGongShareRatio(entry);
          totalEntryRatio += entryRatio;
          if (entryRatio <= 0 || entryRatio > 1) {
            newErrors.push({
              type: "dag",
              message: `${toBengaliNumber(i + 1)} নং দাগ এর এন্ট্রি ${toBengaliNumber(entryIndex + 1)}-এর হিস্যা ০-এর বেশি ও ১৬ আনার সমান বা কম হতে হবে`,
            });
          }
        });
        if (totalEntryRatio > 1.000001) {
          newErrors.push({
            type: "dag",
            message: `${toBengaliNumber(i + 1)} নং দাগ এর গং হিস্যাগুলোর মোট অংশ ১৬ আনা (১০০%) ছাড়াবে না`,
          });
        }
      }
    });

    const totalRatio = owners.reduce((sum, owner) => sum + calculateShareRatio(owner), 0);
    if (totalRatio > 1.009) {
      newErrors.push({ type: "total", message: "মোট মালিকানা ১৬ আনার (১০০%) বেশি হতে পারে না!" });
    }

    return newErrors;
  };

  const addDag = () => {
    commitHistory();
    setDags((prev) => [...prev, { name: "", land: 0 }]);
  };
  const addOwner = () => {
    commitHistory();
    setOwners((prev) => [...prev, { name: "", ana: 0, gonda: 0, kora: 0, kranti: 0, til: 0, noPossession: false }]);
  };
  const handleBulkAddOwners = (names: string[]) => {
    commitHistory();
    setOwners((prev) => [
      ...prev,
      ...names.map((name): Owner => ({ name, ana: 0, gonda: 0, kora: 0, kranti: 0, til: 0, noPossession: false })),
    ]);
  };

  // (keyboard-shortcut handlers removed — wired via khatiyan-shortcut events below)

  const handleDagChange = (index: number, field: "name" | "land" | "landType", value: string | number) => {
    const newDags = [...dags];
    if (field === "land") {
      const parsedValue = typeof value === "string" ? parseNumber(value) : value;
      newDags[index][field] = Math.max(0, parsedValue);
    } else {
      newDags[index][field] = value as string;
    }
    setDags(newDags);
  };

  const handleDagGongChange = (index: number, gongAllocations: Dag["gongAllocations"]) => {
    setDags((prev) =>
      prev.map((dag, dagIndex) =>
        dagIndex === index
          ? {
              ...dag,
              gongEntries: gongAllocations,
              gongAllocations,
              gongAllocation: undefined,
            }
          : dag,
      ),
    );
  };

  const handleBulkAddDags = (newDags: Dag[]) => {
    commitHistory();
    setDags([...dags, ...newDags]);
  };

  const handleOwnerChange = (index: number, field: keyof Owner, value: string | number | boolean) => {
    const newOwners = [...owners];
    if (field === "name") {
      newOwners[index][field] = value as string;
    } else if (field === "mutated" || field === "deceased" || field === "noPossession") {
      newOwners[index][field] = value as boolean;
    } else if (field in newOwners[index]) {
      (newOwners[index] as any)[field] = Number(value);
    }
    setOwners(newOwners);
  };

  // ─── Heir (ওয়ারিশ) handlers ───
  const generateHeirId = (): string => {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return crypto.randomUUID();
    }
    return `heir_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  };

  const handleAddHeir = (ownerIndex: number) => {
    commitHistory();
    setOwners((prev) =>
      prev.map((o, i) =>
        i === ownerIndex
          ? { ...o, heirs: [...(o.heirs ?? []), { id: generateHeirId(), name: "", relation: "son" }] }
          : o,
      ),
    );
  };

  const handleHeirChange = (
    ownerIndex: number,
    heirId: string,
    field: "name" | "relation" | "mutated",
    value: string | boolean,
  ) => {
    setOwners((prev) =>
      prev.map((o, i) =>
        i === ownerIndex
          ? {
              ...o,
              heirs: (o.heirs ?? []).map((h) => (h.id === heirId ? ({ ...h, [field]: value } as Heir) : h)),
            }
          : o,
      ),
    );
  };

  const handleDeleteHeir = (ownerIndex: number, heirId: string) => {
    commitHistory();
    setOwners((prev) =>
      prev.map((o, i) => (i === ownerIndex ? { ...o, heirs: (o.heirs ?? []).filter((h) => h.id !== heirId) } : o)),
    );
  };

  const handleApplyOwnerPreset = (ownerIndex: number, presetOwners: Owner[]) => {
    if (presetOwners.length === 0) return;
    commitHistory();
    const ownersToAdd = presetOwners.map((owner) => ({
      ...owner,
      heirs: owner.heirs?.map((heir) => ({ ...heir, id: generateHeirId() })),
    }));
    setOwners((previous) => {
      const currentOwner = previous[ownerIndex];
      if (!currentOwner) return [...previous, ...ownersToAdd];

      const isEmptyRow =
        !currentOwner.name.trim() &&
        currentOwner.ana === 0 &&
        currentOwner.gonda === 0 &&
        currentOwner.kora === 0 &&
        currentOwner.kranti === 0 &&
        currentOwner.til === 0 &&
        !currentOwner.mutated &&
        !currentOwner.deceased;
      const next = [...previous];
      next.splice(ownerIndex + (isEmptyRow ? 0 : 1), isEmptyRow ? 1 : 0, ...ownersToAdd);
      return next;
    });
    showToast(`${toBengaliNumber(presetOwners.length)} জন মালিক টেমপ্লেটে যোগ হয়েছে।`, "success");
  };

  const handleApplyHeirTemplate = (ownerIndex: number, heirs: Array<Pick<Heir, "name" | "relation" | "mutated">>) => {
    commitHistory();
    const heirsWithFreshIds = heirs.map((heir) => ({ ...heir, id: generateHeirId() }));
    setOwners((previous) =>
      previous.map((owner, index) => (index === ownerIndex ? { ...owner, heirs: heirsWithFreshIds } : owner)),
    );
    showToast(`${toBengaliNumber(heirs.length)} জন ওয়ারিশ টেমপ্লেট প্রয়োগ হয়েছে।`, "success");
  };

  const openDeleteModal = (type: "owner" | "dag", index: number, name: string) => {
    setDeleteModal({ show: true, type, index, name });
  };

  const closeDeleteModal = () => {
    setDeleteModal({ show: false, type: null, index: -1, name: "" });
  };

  const confirmDelete = () => {
    commitHistory();
    if (deleteModal.type === "dag") {
      setDags(dags.filter((_, i) => i !== deleteModal.index));
    } else if (deleteModal.type === "owner") {
      setOwners(owners.filter((_, i) => i !== deleteModal.index));
    }
    closeDeleteModal();
  };

  const handleReset = () => {
    setResetModal({ show: true });
  };

  const calculateResult = async () => {
    if (isCalculatingRef.current) return;

    isCalculatingRef.current = true;
    setIsCalculating(true);

    await new Promise((resolve) => window.setTimeout(resolve, 250));

    try {
      const validationErrors = validate();
      setErrors(validationErrors);

      if (validationErrors.length > 0) {
        setShowResult(false);
        setShowErrorModal(true);
        return;
      }

      const calculation = calculateKhatianResult(owners, dags);
      setResult(calculation.result);
      setOwners(calculation.owners);
      setShowResult(true);
      setErrors([]);
      setSelectedReportId("workspace");

      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        });
      });
    } finally {
      isCalculatingRef.current = false;
      setIsCalculating(false);
    }
  };

  // ─── Wire keyboard-shortcut actions ───
  useEffect(() => {
    shortcutActionRef.current = (action: string) => {
      if (action === "new-owner") {
        addOwner();
        showToast("নতুন মালিক যোগ হয়েছে", "info");
      } else if (action === "new-khatiyan") {
        handleNewWorkspace();
      } else if (action === "save") {
        handleManualSave();
      } else if (action === "open-library") {
        refreshLibrary();
        setShowLibraryModal(true);
      } else if (action === "calculate") {
        calculateResult();
      } else if (action === "undo") {
        handleUndo();
      } else if (action === "redo") {
        handleRedo();
      } else if (action === "toggle-theme") {
        toggleTheme();
      } else if (action === "close-modals") {
        setShowErrorModal(false);
        setShowLibraryModal(false);
        setShowTemplateModal(false);
        setShowComplexTemplateModal(false);
        setShowLoadModal(false);
        setShowReverseModal(false);
        setSidebarOpen(false);
      }
    };
  });

  const totalSharePercentage = useMemo(() => {
    return owners.reduce((sum, owner) => sum + calculateShareRatio(owner) * 100, 0);
  }, [owners]);
  const totalShareAna = (totalSharePercentage / 100) * 16;
  const anaDifference = totalShareAna - 16;
  const totalShareAnaStatus = anaDifference > 1e-10 ? "over" : anaDifference < -1e-10 ? "under" : "full";
  const totalDagLand = useMemo(() => dags.reduce((sum, dag) => sum + dag.land, 0), [dags]);
  const totalAllocatedLand = useMemo(
    () =>
      calculateKhatianResult(owners, dags).result
        .filter((row) => !row.isDeceased && !row.isHeirMutated)
        .reduce((sum, row) => sum + row.land, 0),
    [dags, owners],
  );
  const landReconciliationDifference = totalDagLand - totalAllocatedLand;
  const reconciliationStatus =
    dags.length === 0 ||
    owners.length === 0 ||
    owners.some((owner) => !owner.name.trim() || calculateShareRatio(owner) <= 0) ||
    totalSharePercentage < 99.99
      ? "অসম্পূর্ণ"
      : totalSharePercentage > 100.01 || Math.abs(landReconciliationDifference) > 0.0001
        ? "অমিল"
        : "সম্পূর্ণ";
  const analysisSources = useMemo(
    () => [
      {
        id: "workspace",
        name: `${header.surveyType || "খতিয়ান"} ${header.khatiyanNo || ""} — ${header.mouja || "বর্তমান খতিয়ান"}`.trim(),
        header,
        owners,
        dags,
      },
      ...libraryEntries.map((entry) => ({
        id: `library:${entry.id}`,
        name: entry.name,
        header: entry.header,
        owners: entry.owners,
        dags: entry.dags,
      })),
    ],
    [dags, header, libraryEntries, owners],
  );

  // ─── Mutation-aware totals: সক্রিয়দের মূল অংশ ও খারিজ অংশ (ওয়ারিশের নামজারিসহ) ───
  const { activeSharePercentage, mutatedSharePercentage, hasMutatedOwners } = useMemo(() => {
    let active = 0;
    let mutated = 0;
    owners.forEach((owner) => {
      const ratio = calculateShareRatio(owner) * 100;
      if (owner.mutated) {
        mutated += ratio;
        return;
      }
      // মৃত মালিকের নামজারিকৃত ওয়ারিশের অংশও খারিজ হয়ে যায়
      let mutatedHeirPct = 0;
      if (owner.deceased && owner.heirs && owner.heirs.length > 0) {
        mutatedHeirPct = computeHeirShares(owner.heirs).totalMutatedShare * ratio;
      }
      mutated += mutatedHeirPct;
      active += ratio - mutatedHeirPct;
    });
    return {
      activeSharePercentage: active,
      mutatedSharePercentage: mutated,
      hasMutatedOwners: mutated > 0.001,
    };
  }, [owners]);

  const handleReorderOwners = (newOwners: Owner[]) => {
    commitHistory();
    setOwners(newOwners);
  };

  const handleReorderDags = (newDags: Dag[]) => {
    commitHistory();
    setDags(newDags);
  };

  const handleDeleteAllDags = () => {
    commitHistory();
    setDags([]);
  };

  const handleDeleteAllOwners = () => {
    commitHistory();
    setOwners([]);
  };

  const handleDeleteSelectedOwners = (indexes: number[]) => {
    if (indexes.length === 0) return;
    commitHistory();
    setOwners((previous) => previous.filter((_, index) => !indexes.includes(index)));
  };

  const selectedReportEntry =
    selectedReportId === "workspace" ? null : (libraryEntries.find((entry) => entry.id === selectedReportId) ?? null);
  const selectedReportHeader = selectedReportEntry?.header ?? header;
  const selectedReportOwners = selectedReportEntry?.owners ?? owners;
  const selectedReportDags = selectedReportEntry?.dags ?? dags;
  const selectedReportName =
    selectedReportEntry?.name ||
    (header.surveyType || header.khatiyanNo
      ? `${header.surveyType || ""} ${header.khatiyanNo || ""} — ${header.mouja || "বর্তমান খতিয়ান"}`.trim()
      : "বর্তমান খতিয়ান");
  const selectedReportCalculation = useMemo(
    () => calculateKhatianResult(selectedReportOwners, selectedReportDags),
    [selectedReportOwners, selectedReportDags],
  );
  const selectedReportResult = selectedReportCalculation.result;
  const selectedReportSharePercentage = useMemo(
    () => selectedReportOwners.reduce((sum, owner) => sum + calculateShareRatio(owner) * 100, 0),
    [selectedReportOwners],
  );
  const selectReportAndScroll = useCallback((reportId: string) => {
    setSelectedReportId(reportId);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        document.getElementById("report-preview")?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    });
  }, []);
  const isKhatianSection = activeSection === "khatian";
  const isDagAnalysisSection = activeSection === "dag-analysis";
  const isReportsSection = activeSection === "reports";

  return (
    <div style={{ fontFamily: "'Kalpurush', 'Noto Sans Bengali', 'SolaimanLipi', sans-serif" }}>
      <div className="app-scenic-panel mx-auto w-full">
        <Header
          libraryCount={libraryEntries.length}
          activeSection={activeSection}
          theme={theme === "dark" ? "dark" : "light"}
          onSectionChange={(section) => {
            if (section === "khatian") updateNavigation("khatian", khatianSubview);
            if (section === "dag-analysis") updateNavigation("dag-analysis", dagSubview);
            if (section === "reports") updateNavigation("reports", reportSubview);
          }}
          onToggleSidebar={() => setSidebarOpen((open) => !open)}
          onToggleTheme={toggleTheme}
          canUndo={history.canUndo}
          canRedo={history.canRedo}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onOpenTemplate={() => setShowTemplateModal(true)}
          onOpenComplexTemplate={() => setShowComplexTemplateModal(true)}
          onOpenReverseConverter={() => setShowReverseModal(true)}
          onNewWorkspace={handleNewWorkspace}
          onOpenLibrary={() => {
            refreshLibrary();
            setShowLibraryModal(true);
          }}
          onOpenDagAnalysis={() => {
            window.requestAnimationFrame(() => {
              document.getElementById("dag-analysis")?.scrollIntoView({ behavior: "smooth", block: "start" });
            });
          }}
          lastSaved={lastSavedTime}
          isSaving={isSaving}
          autoSaveEnabled={autoSaveEnabled}
          onToggleAutoSave={handleToggleAutoSave}
          onSyncStateChange={handleSyncStateChange}
        />
        <div className="flex items-start gap-3 px-2 md:px-3">
          <NavigationSidebar
            activeSection={activeSection}
            khatianSubview={khatianSubview}
            dagSubview={dagSubview}
            reportSubview={reportSubview}
            libraryCount={libraryEntries.length}
            open={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
            onKhatianSubview={(view) => {
              setKhatianSubview(view);
              updateNavigation("khatian", view);
              if (view === "template-simple") setShowTemplateModal(true);
              if (view === "template-complex") setShowComplexTemplateModal(true);
              if (view === "library") {
                refreshLibrary();
                setShowLibraryModal(true);
              }
              if (view === "reverse") setShowReverseModal(true);
              if (view === "new") handleNewWorkspace();
            }}
            onDagSubview={(view) => {
              setDagSubview(view);
              updateNavigation("dag-analysis", view);
              window.requestAnimationFrame(() =>
                window.requestAnimationFrame(() => {
                  const targetId = view === "total-match" ? "dag-total-match-panel" : "dag-analysis";
                  document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" });
                }),
              );
            }}
            onReportSubview={(view) => {
              setReportSubview(view);
              updateNavigation("reports", view);
              if (view === "library") {
                refreshLibrary();
                setShowLibraryModal(true);
              }
              if (view === "summary" || view === "charts" || view === "export") {
                window.requestAnimationFrame(() =>
                  document.getElementById("report-canvas")?.scrollIntoView({ behavior: "smooth", block: "start" }),
                );
              }
            }}
          />
          <div className="min-w-0 flex-1">
            {isKhatianSection && (
              <>
                <div className="mb-6 rounded-2xl border border-white/80 p-3 shadow-2xl shadow-slate-900/10 md:mr-[60px] xl:mr-[70px] dark:border-white/10 dark:shadow-black/30 print-hide">
                  <h1 className="sr-only">খতিয়ান হিসাব</h1>

                  {/* Khatian Header Form */}
                  <KhatiyanHeaderForm header={header} onChange={handleHeaderChange} />

                  {/* Total Share Indicator */}
                  <div
                    className={`mb-4 rounded-xl border p-3 shadow-sm ${
                      totalShareAnaStatus === "over"
                        ? "border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/60"
                        : "border-emerald-200 bg-linear-to-r from-white to-emerald-50 dark:border-teal-700/70 dark:from-[#042f3b] dark:to-[#063947]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-800 dark:text-teal-50 md:text-base">
                        মোট মালিকানা:
                      </span>
                      <span
                        className={`text-lg md:text-xl font-bold ${
                          totalShareAnaStatus === "over"
                            ? "text-red-600 dark:text-red-400"
                            : "text-emerald-700 dark:text-emerald-300"
                        }`}
                      >
                        {toBengaliNumber(totalSharePercentage.toFixed(2))}%
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className={`h-2 rounded-full transition-all ${
                          totalShareAnaStatus === "over" ? "bg-red-500" : "bg-linear-to-r from-emerald-500 to-green-400"
                        }`}
                        style={{ width: `${Math.min(totalSharePercentage, 100)}%` }}
                      />
                    </div>
                    {hasMutatedOwners && (
                      <p className="mt-2 text-xs md:text-sm text-orange-700 dark:text-orange-300 font-semibold">
                        নামজারিকৃত: {toBengaliNumber(mutatedSharePercentage.toFixed(2))}% বাদ — অবশিষ্ট{" "}
                        {toBengaliNumber(activeSharePercentage.toFixed(2))}% সক্রিয় মালিকদের মধ্যে ১০০% ধরে পুনর্বণ্টন
                        হবে
                      </p>
                    )}
                  </div>

                  {/* Owner Form */}
                  <OwnerForm
                    owners={owners}
                    onOwnerChange={handleOwnerChange}
                    onDelete={(index, name) => openDeleteModal("owner", index, name)}
                    onAdd={addOwner}
                    onBulkAdd={handleBulkAddOwners}
                    calculateShareRatio={calculateShareRatio}
                    onReorder={handleReorderOwners}
                    onAddHeir={handleAddHeir}
                    onHeirChange={handleHeirChange}
                    onDeleteHeir={handleDeleteHeir}
                    onApplyOwnerPreset={handleApplyOwnerPreset}
                    onApplyHeirTemplate={handleApplyHeirTemplate}
                    onDeleteAll={handleDeleteAllOwners}
                    onDeleteSelected={handleDeleteSelectedOwners}
                  />

                  {/* Dag Form */}
                  <DagForm
                    dags={dags}
                    owners={owners}
                    onDagChange={handleDagChange}
                    onGongChange={handleDagGongChange}
                    onDelete={(index, name) => openDeleteModal("dag", index, name)}
                    onAdd={addDag}
                    onBulkAdd={handleBulkAddDags}
                    onReorder={handleReorderDags}
                    onDeleteAll={handleDeleteAllDags}
                  />

                  <div className="flex flex-col sm:flex-row gap-3 mb-4">
                    {/* Manual Save Button */}
                    <button
                      onClick={handleManualSave}
                      disabled={isSaving}
                      className="sm:w-auto border border-green-600/60 bg-transparent px-5 py-3 font-semibold text-green-700 transition hover:bg-green-50 disabled:opacity-50 dark:text-green-300 dark:hover:bg-green-950/40 rounded-lg flex items-center justify-center gap-2"
                    >
                      <Save size={20} /> {isSaving ? "সংরক্ষণ হচ্ছে..." : "সংরক্ষণ করুন"}
                    </button>

                    {/* Save to Library Button */}
                    <button
                      onClick={handleSaveToLibrary}
                      className="sm:w-auto border border-amber-600/60 bg-transparent px-5 py-3 font-semibold text-amber-700 transition hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-amber-950/40 rounded-lg flex items-center justify-center gap-2"
                    >
                      <LibraryBig size={20} /> লাইব্রেরিতে সংরক্ষণ
                    </button>

                    {/* Calculate Button */}
                    <button
                      type="button"
                      onClick={calculateResult}
                      disabled={isCalculating}
                      className="group relative flex flex-1 items-center justify-center gap-2 overflow-hidden rounded-xl border border-emerald bg-linear-to-br from-emerald-500 via-[#0d9488] to-[#0e7490] px-6 py-3 text-base font-bold text-[#ffffff] shadow-[0_12px_28px_-10px_#0d9488,inset_0_1px_0_#a7f3d0] ring-1 ring-inset ring-[#ffffff] transition-all duration-300 hover:-translate-y-0.5 hover:from-emerald-400 hover:via-[#14b8a6] hover:to-[#0891b2] hover:shadow-[0_16px_34px_-10px_#0f766e,inset_0_1px_0_#d1fae5] active:translate-y-0 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 focus-visible:ring-offset-[#ffffff] disabled:cursor-wait disabled:opacity-80 disabled:hover:translate-y-0 md:text-lg dark:border-[#2dd4bf] dark:from-emerald-600 dark:via-[#0f766e] dark:to-[#085c66] dark:text-[#f0fdfa] dark:shadow-[0_14px_32px_-10px_#042f3b,inset_0_1px_0_#5eead4] dark:ring-[#115e59] dark:hover:from-emerald-500 dark:hover:via-[#0d9488] dark:hover:to-[#0e7490] dark:hover:shadow-[0_18px_36px_-10px_#022c36,inset_0_1px_0_#99f6e4] dark:focus-visible:ring-emerald-400 dark:focus-visible:ring-offset-[#042f3b]"
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-linear-to-b from-[#ffffff] to-transparent opacity-25 transition-opacity duration-300 group-hover:opacity-35 dark:from-[#ccfbf1] dark:opacity-15 dark:group-hover:opacity-25"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -left-1/3 top-0 h-full w-1/3 -skew-x-12 bg-linear-to-r from-transparent via-[#ffffff] to-transparent opacity-0 transition-all duration-500 group-hover:left-[120%] group-hover:opacity-30"
                      />

                      <span className="relative z-10 flex items-center justify-center gap-2">
                        {isCalculating ? (
                          <>
                            <LoaderCircle size={22} className="animate-spin" aria-hidden="true" />
                            <span>হিসাব হচ্ছে...</span>
                          </>
                        ) : (
                          <>
                            <Calculator size={22} aria-hidden="true" />
                            <span>ফলাফল হিসাব করুন</span>
                          </>
                        )}
                      </span>
                    </button>

                    {/* Reset Button */}
                    <button
                      onClick={handleReset}
                      className="sm:w-auto border border-slate-400/60 bg-transparent px-5 py-3 font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700 rounded-lg flex items-center justify-center gap-2"
                    >
                      <RotateCcw size={20} /> রিসেট করুন
                    </button>
                  </div>
                </div>
                {showResult && result.length > 0 && (
                  <div ref={resultRef} className="mt-4 min-w-0">
                    <ResultTable
                      header={header}
                      dags={dags}
                      result={result}
                      owners={owners}
                      calculateShareRatio={calculateShareRatio}
                      totalSharePercentage={totalSharePercentage}
                    />
                  </div>
                )}
              </>
            )}

            {isDagAnalysisSection && (
              <div id="dag-analysis-canvas" className="mb-6 min-w-0 md:mr-[60px] xl:mr-[70px]">
                {dagSubview === "total-match" && (
                  <section
                    id="dag-total-match-panel"
                    className="mb-4 scroll-mt-24 rounded-2xl border border-emerald-200 bg-white/95 p-4 shadow-xl dark:border-teal-700/60 dark:bg-slate-950/90"
                  >
                    <h2 className="text-lg font-bold text-slate-800 dark:text-teal-50">মোট জমির মিল যাচাই</h2>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                      আলাদা খতিয়ান-সর্বমোট জমি অ্যাপে সংরক্ষিত নেই। এখানে দাগে লেখা মোট জমির সঙ্গে মালিকদের কার্যকর বণ্টন তুলনা করা হচ্ছে।
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                      <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 dark:border-sky-800 dark:bg-sky-950/30">
                        <p className="text-xs text-slate-600 dark:text-slate-300">সব দাগের মোট জমি</p>
                        <p className="mt-1 text-xl font-bold">
                          {toBengaliNumber(totalDagLand.toFixed(4))} শতক
                        </p>
                      </div>
                      <div className="rounded-xl border border-violet-200 bg-violet-50 p-3 dark:border-violet-800 dark:bg-violet-950/30">
                        <p className="text-xs text-slate-600 dark:text-slate-300">মালিকদের মোট বণ্টিত জমি</p>
                        <p className="mt-1 text-xl font-bold">
                          {toBengaliNumber(totalAllocatedLand.toFixed(4))} শতক
                        </p>
                      </div>
                      <div
                        className={`rounded-xl border p-3 ${Math.abs(landReconciliationDifference) <= 0.0001 ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300" : "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-300"}`}
                      >
                        <p className="text-xs opacity-80">অবশিষ্ট / পার্থক্য</p>
                        <p className="mt-1 text-xl font-bold">
                          {toBengaliNumber(landReconciliationDifference.toFixed(4))} শতক
                        </p>
                      </div>
                      <div
                        className={`rounded-xl border p-3 ${reconciliationStatus === "সম্পূর্ণ" ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300" : reconciliationStatus === "অমিল" ? "border-red-300 bg-red-50 text-red-800 dark:border-red-700 dark:bg-red-950/30 dark:text-red-300" : "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-300"}`}
                      >
                        <p className="text-xs opacity-80">মিলের অবস্থা</p>
                        <p className="mt-1 font-bold">
                          {reconciliationStatus}
                        </p>
                        <p className="mt-1 text-xs">মালিকানা: {toBengaliNumber(totalSharePercentage.toFixed(2))}%</p>
                      </div>
                    </div>
                  </section>
                )}
                <DagAnalysis
                  key={authStatus === "signedIn" && user ? user.uid : "local"}
                  sources={analysisSources}
                  historyScopeKey={authStatus === "signedIn" && user ? user.uid : "local"}
                />
              </div>
            )}

            {isReportsSection && (
              <div id="report-canvas" className="mb-6 min-w-0 md:mr-[60px] xl:mr-[70px]">
                {reportSubview === "overview" && (
                  <DashboardOverview
                    libraryEntries={libraryEntries}
                    refreshLibrary={refreshLibrary}
                    onOpenLibraryEntry={handleOpenLibraryEntry}
                    onViewReportEntry={(entry) => {
                      setReportSubview("summary");
                      updateNavigation("reports", "summary");
                      selectReportAndScroll(entry.id);
                    }}
                    onImportLibrary={handleImportLibrary}
                    onExportLibrary={handleExportLibrary}
                    onNewWorkspace={handleNewWorkspace}
                    activeWorkspace={{ header, owners, dags }}
                    syncStatus={dashboardSyncStatus}
                    lastSync={dashboardLastSync}
                  />
                )}
                {(reportSubview === "summary" || reportSubview === "library") && (
                  <div className="space-y-4">
                    <section className="rounded-2xl border border-amber-200 bg-white/95 p-4 shadow-xl dark:border-amber-700/60 dark:bg-slate-950/90">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <h2 className="text-lg font-bold text-slate-800 dark:text-amber-50">রিপোর্ট ওভারভিউ</h2>
                          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                            সংরক্ষিত খতিয়ানের সংখ্যা {toBengaliNumber(String(libraryEntries.length))}টি
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            refreshLibrary();
                            setShowLibraryModal(true);
                          }}
                          className="rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-amber-600 dark:bg-amber-400 dark:text-slate-900 dark:hover:bg-amber-300"
                        >
                          লাইব্রেরি খুলুন
                        </button>
                      </div>

                      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                        <button
                          type="button"
                          onClick={() => selectReportAndScroll("workspace")}
                          className={`rounded-xl border p-3 text-left transition ${selectedReportId === "workspace" ? "border-amber-500 bg-amber-50 dark:border-amber dark:bg-teal-950/40" : "border-slate-200 bg-white hover:border-amber-300 dark:border-slate-700 dark:bg-slate-900"}`}
                        >
                          <span className="block text-xs text-slate-500 dark:text-slate-400">বর্তমান</span>
                          <span className="mt-1 block truncate font-bold text-slate-800 dark:text-slate-100">
                            {selectedReportId === "workspace" ? selectedReportName : "বর্তমান খতিয়ান"}
                          </span>
                        </button>
                        {libraryEntries.map((entry) => (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              selectReportAndScroll(entry.id);
                            }}
                            className={`rounded-xl border p-3 text-left transition ${selectedReportId === entry.id ? "border-amber-500 bg-amber-50 dark:border-amber-300 dark:bg-amber-950/40" : "border-slate-200 bg-white hover:border-amber-300 dark:border-slate-700 dark:bg-slate-900"}`}
                          >
                            <span className="block text-xs text-slate-500 dark:text-slate-400">
                              {toBengaliNumber(String(entry.owners.length))} মালিক ·{" "}
                              {toBengaliNumber(String(entry.dags.length))} দাগ
                            </span>
                            <span className="mt-1 block truncate font-bold text-slate-800 dark:text-slate-100">
                              {entry.name}
                            </span>
                          </button>
                        ))}
                      </div>
                    </section>

                    <div id="report-preview" className="scroll-mt-24">
                      {selectedReportResult.length > 0 ? (
                        <ResultTable
                          header={selectedReportHeader}
                          dags={selectedReportDags}
                          result={selectedReportResult}
                          owners={selectedReportOwners}
                          calculateShareRatio={calculateShareRatio}
                          totalSharePercentage={selectedReportSharePercentage}
                          reserveRightGutter={false}
                        />
                      ) : (
                        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                          “{selectedReportName}” রিপোর্টের জন্য মালিক বা দাগ তথ্য নেই।
                        </section>
                      )}
                    </div>
                  </div>
                )}
                {reportSubview === "charts" && selectedReportResult.length > 0 && (
                  <div className="m-4 rounded-2xl border border-amber-200 bg-white p-4 dark:border-amber-700/60 dark:bg-slate-950/90">
                    <h2 className="mb-3 text-lg font-bold text-slate-800 dark:text-amber-50">{selectedReportName}</h2>
                    <ResultCharts
                      owners={selectedReportOwners}
                      dags={selectedReportDags}
                      result={selectedReportResult}
                      calculateShareRatio={calculateShareRatio}
                    />
                  </div>
                )}
                {reportSubview === "export" && selectedReportResult.length > 0 && (
                  <section className="m-4 rounded-2xl border border-amber-200 bg-white/95 p-5 shadow-xl dark:border-amber-700/60 dark:bg-slate-950/90">
                    <h2 className="text-lg font-bold">PDF / PNG এক্সপোর্ট</h2>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                      নির্বাচিত রিপোর্ট: {selectedReportName}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void downloadPDF("Khatian-Result", "printable-area")}
                        className="rounded-xl bg-red-600 px-4 py-2.5 font-bold text-white"
                      >
                        PDF ডাউনলোড
                      </button>
                      <button
                        type="button"
                        onClick={() => void downloadImage("png", "Khatian-Result")}
                        className="rounded-xl bg-sky-600 px-4 py-2.5 font-bold text-white"
                      >
                        PNG ডাউনলোড
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="rounded-xl bg-emerald-700 px-4 py-2.5 font-bold text-white"
                      >
                        প্রিন্ট
                      </button>
                    </div>
                    <ResultTable
                      header={selectedReportHeader}
                      dags={selectedReportDags}
                      result={selectedReportResult}
                      owners={selectedReportOwners}
                      calculateShareRatio={calculateShareRatio}
                      totalSharePercentage={selectedReportSharePercentage}
                      reserveRightGutter={false}
                    />
                  </section>
                )}
                {selectedReportResult.length === 0 &&
                  reportSubview !== "summary" &&
                  reportSubview !== "library" &&
                  reportSubview !== "overview" && (
                    <section className="m-4 rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                      নির্বাচিত খতিয়ানের রিপোর্ট তৈরি করতে আগে মালিক ও দাগ তথ্য দিন।
                    </section>
                  )}
              </div>
            )}
          </div>
        </div>
      </div>

      <FloatingActions
        showShareScale={isKhatianSection}
        showPrint={showResult && result.length > 0 && activeSection === "khatian"}
        totalShareAna={totalShareAna}
        totalSharePercentage={totalSharePercentage}
        totalShareAnaStatus={totalShareAnaStatus}
        theme={theme}
        onToggleTheme={toggleTheme}
        mounted={mounted}
      />

      <AppToast />

      {/* Modals */}
      {showErrorModal && <ErrorModal errors={errors} onClose={() => setShowErrorModal(false)} />}
      <DeleteModal deleteModal={deleteModal} onClose={closeDeleteModal} onConfirm={confirmDelete} />
      <ResetModal resetModal={resetModal} onClose={() => setResetModal({ show: false })} onConfirm={confirmReset} />
      {/* Load Data Modal */}
      <LoadDataModal
        show={showLoadModal}
        onClose={() => setShowLoadModal(false)}
        onLoad={handleLoadData}
        onDiscard={handleDiscardData}
        lastSavedTime={lastSavedTime}
      />

      <TemplateModal
        show={showTemplateModal}
        onClose={() => setShowTemplateModal(false)}
        onSelect={handleLoadTemplate}
      />
      <ComplexTemplateModal
        show={showComplexTemplateModal}
        onClose={() => setShowComplexTemplateModal(false)}
        onSelect={handleLoadComplexTemplate}
      />

      {/* ─── Saved Khatiyans Library ─── */}
      <SavedKhatiyansModal
        show={showLibraryModal}
        contextTitle={activeSection === "reports" ? "রিপোর্ট লাইব্রেরি" : "সংরক্ষিত খতিয়ান"}
        contextSubtitle={activeSection === "reports" ? "রিপোর্টিংয়ের জন্য একই সংরক্ষিত খতিয়ান ডেটা" : undefined}
        entries={libraryEntries}
        activeEntryId={activeEntryId}
        onClose={() => setShowLibraryModal(false)}
        onOpen={handleOpenLibraryEntry}
        onRename={handleRenameEntry}
        onDelete={handleDeleteEntry}
        onExport={handleExportLibrary}
        onImport={handleImportLibrary}
      />
      <ReverseConverterModal
        show={showReverseModal}
        onClose={() => setShowReverseModal(false)}
        khatiyanTotalShotok={dags.reduce((sum, dag) => sum + dag.land, 0)}
      />
    </div>
  );
}
