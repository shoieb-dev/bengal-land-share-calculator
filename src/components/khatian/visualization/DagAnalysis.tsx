"use client";

import Image from "next/image";
import {
  BookmarkPlus,
  ChevronDown,
  Clock3,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  MapPin,
  Printer,
  Search,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { downloadPDF } from "@/lib/exports/pdfExport";
import { toBengaliNumber, toEnglishNumber } from "@/lib/conversions/numberConversion";
import { calculateKhatianResult } from "@/lib/utils/calculateKhatianResult";
import { computeHeirShares, HEIR_RELATION_LABELS } from "@/lib/utils/heirShare";
import { calculateShareRatio, ratioToAnaGonda } from "@/lib/utils/validation";
import { Dag, KhatiyanHeader, Owner, ResultRow } from "@/lib/types";
import { showToast } from "@/lib/utils/toast";

export interface DagAnalysisSource {
  id: string;
  name: string;
  header: KhatiyanHeader;
  owners: Owner[];
  dags: Dag[];
}

interface DagAnalysisProps {
  sources: DagAnalysisSource[];
  historyScopeKey: string;
}

interface SearchFilters {
  surveyType: string;
  district: string;
  thana: string;
  mouja: string;
  jlNo: string;
  khatiyanNo: string;
  dagNumbers: string;
  sourceId: string;
}

interface DagMatch {
  key: string;
  source: DagAnalysisSource;
  dag: Dag;
  index: number;
}

interface SavedSearch {
  id: string;
  createdAt: number;
  filters: SearchFilters;
}

interface SavedAnalysis {
  id: string;
  title: string;
  createdAt: number;
  report: string;
}

interface AnalysisRow {
  key: string;
  match: DagMatch;
  row: ResultRow;
  shareRatio: number;
}

const RECENT_SEARCHES_KEY = "dag_analysis_recent_searches_v1";
const SAVED_ANALYSES_KEY = "dag_analysis_saved_v1";
const MAX_SAVED_ITEMS = 10;

function HistoryRemoveButton({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onRemove();
      }}
      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#99f6e4] bg-linear-to-br from-white to-[#ccfbf1] text-[#0f766e] shadow-sm transition hover:border-[#14b8a6] hover:bg-[#99f6e4] hover:text-[#134e4a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] dark:border-[#115e59] dark:from-[#134e4a] dark:to-[#0f3d3a] dark:text-[#99f6e4] dark:hover:border-[#2dd4bf] dark:hover:from-[#0f766e] dark:hover:to-[#115e59] dark:hover:text-white"
    >
      <X size={10} strokeWidth={1.5} aria-hidden="true" />
    </button>
  );
}

const EMPTY_FILTERS: SearchFilters = {
  surveyType: "",
  district: "",
  thana: "",
  mouja: "",
  jlNo: "",
  khatiyanNo: "",
  dagNumbers: "",
  sourceId: "",
};

const uniqueOptions = (sources: DagAnalysisSource[], field: keyof KhatiyanHeader) =>
  Array.from(
    new Set(
      sources
        .map((source) => source.header[field])
        .filter((value): value is string => typeof value === "string" && value.trim().length > 0),
    ),
  ).sort((a, b) => a.localeCompare(b, "bn"));

const matchesFilter = (value: string | undefined, filter: string) =>
  !filter || (value ?? "").trim().toLocaleLowerCase().includes(filter.trim().toLocaleLowerCase());
const normalizeDagSearch = (value: string) => toEnglishNumber(value).toLocaleLowerCase();
const normalizeDagQueries = (value: string) =>
  Array.from(
    new Set(
      value
        .split(/[,\s،]+/)
        .map((query) => normalizeDagSearch(query.trim()))
        .filter(Boolean),
    ),
  )
    .sort()
    .join(",");
const areSameSearchFilters = (left: SearchFilters, right: SearchFilters) =>
  left.surveyType.trim().toLocaleLowerCase() === right.surveyType.trim().toLocaleLowerCase() &&
  left.district.trim().toLocaleLowerCase() === right.district.trim().toLocaleLowerCase() &&
  left.thana.trim().toLocaleLowerCase() === right.thana.trim().toLocaleLowerCase() &&
  left.mouja.trim().toLocaleLowerCase() === right.mouja.trim().toLocaleLowerCase() &&
  normalizeDagSearch(left.jlNo.trim()) === normalizeDagSearch(right.jlNo.trim()) &&
  normalizeDagSearch(left.khatiyanNo.trim()) === normalizeDagSearch(right.khatiyanNo.trim()) &&
  normalizeDagQueries(left.dagNumbers) === normalizeDagQueries(right.dagNumbers) &&
  left.sourceId === right.sourceId;

const formatShare = (ratio: number) => {
  const share = ratioToAnaGonda(ratio);
  return `${toBengaliNumber(share.ana)} আনা ${toBengaliNumber(share.gonda)} গণ্ডা ${toBengaliNumber(share.kora)} কড়া`;
};

const getShareForResultRow = (row: ResultRow, owners: Owner[]) => {
  const ownerName = row.parentOwner ?? row.ownerName;
  const owner = owners.find((item) => item.name === ownerName);
  if (!owner) return 0;
  const directShare = calculateShareRatio(owner);
  if (!row.isHeir || !owner.heirs?.length) return directShare;
  const heir = owner.heirs.find((item) => item.name === row.ownerName);
  if (!heir) return 0;
  const heirShares = computeHeirShares(owner.heirs);
  return directShare * (heirShares.shares[heir.id] ?? 0);
};

const makeReportText = (matches: DagMatch[]) =>
  matches
    .map(({ source, dag }) => {
      const { result } = calculateKhatianResult(source.owners, source.dags);
      const ownersInDag = result.filter((row) => row.dagName === dag.name && !row.isDeceased);
      const allocated = ownersInDag.filter((row) => !row.isHeirMutated).reduce((sum, row) => sum + row.land, 0);
      const ownerLines = ownersInDag.map(
        (row) =>
          `- ${row.ownerName}: ${row.land.toFixed(4)} শতক | হিস্যা ${formatShare(getShareForResultRow(row, source.owners))}`,
      );
      return [
        `${source.header.surveyType || ""} খতিয়ান ${source.header.khatiyanNo || ""}`,
        `জেলা: ${source.header.district || "—"} | উপজেলা/থানা: ${source.header.thana || "—"}`,
        `মৌজা: ${source.header.mouja || "—"} | জে.এল. নং: ${source.header.jlNo || "—"}`,
        `দাগ ${dag.name} | শ্রেণি: ${dag.landType || "নাল"} | মোট জমি: ${dag.land.toFixed(4)} শতক`,
        `মালিক সংখ্যা: ${source.owners.length} | বণ্টিত: ${allocated.toFixed(4)} শতক | অবশিষ্ট: ${(dag.land - allocated).toFixed(4)} শতক`,
        ...ownerLines,
      ].join("\n");
    })
    .join("\n\n");

export default function DagAnalysis({ sources, historyScopeKey }: DagAnalysisProps) {
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_FILTERS);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedMatchKeys, setSelectedMatchKeys] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<"search" | "history">("search");
  const [recentSearches, setRecentSearches] = useState<SavedSearch[]>([]);
  const [savedAnalyses, setSavedAnalyses] = useState<SavedAnalysis[]>([]);
  const [showClearHistoryConfirm, setShowClearHistoryConfirm] = useState(false);
  const [selectedOwner, setSelectedOwner] = useState<{ source: DagAnalysisSource; row: ResultRow } | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const recentSearchesKey = `${RECENT_SEARCHES_KEY}:${encodeURIComponent(historyScopeKey)}`;
  const savedAnalysesKey = `${SAVED_ANALYSES_KEY}:${encodeURIComponent(historyScopeKey)}`;

  useEffect(() => {
    setRecentSearches([]);
    setSavedAnalyses([]);
    try {
      const scopedRecent = localStorage.getItem(recentSearchesKey);
      const scopedSaved = localStorage.getItem(savedAnalysesKey);
      const legacyRecent =
        historyScopeKey === "local" && scopedRecent === null ? localStorage.getItem(RECENT_SEARCHES_KEY) : null;
      const legacySaved =
        historyScopeKey === "local" && scopedSaved === null ? localStorage.getItem(SAVED_ANALYSES_KEY) : null;
      const recent = scopedRecent ?? legacyRecent;
      const saved = scopedSaved ?? legacySaved;
      if (recent) {
        const parsed: unknown = JSON.parse(recent);
        if (Array.isArray(parsed)) {
          setRecentSearches(parsed as SavedSearch[]);
          if (legacyRecent !== null) {
            localStorage.setItem(recentSearchesKey, JSON.stringify(parsed));
            localStorage.removeItem(RECENT_SEARCHES_KEY);
          }
        }
      }
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setSavedAnalyses(parsed as SavedAnalysis[]);
          if (legacySaved !== null) {
            localStorage.setItem(savedAnalysesKey, JSON.stringify(parsed));
            localStorage.removeItem(SAVED_ANALYSES_KEY);
          }
        }
      }
    } catch (error) {
      console.error("Could not load dag analysis history:", error);
      showToast("দাগ বিশ্লেষণের ইতিহাস পড়া যায়নি", "error");
    }
  }, [recentSearchesKey, savedAnalysesKey]);

  const surveyOptions = useMemo(() => uniqueOptions(sources, "surveyType"), [sources]);
  const districtOptions = useMemo(() => uniqueOptions(sources, "district"), [sources]);
  const thanaOptions = useMemo(() => uniqueOptions(sources, "thana"), [sources]);
  const moujaOptions = useMemo(() => uniqueOptions(sources, "mouja"), [sources]);
  const jlOptions = useMemo(() => uniqueOptions(sources, "jlNo"), [sources]);
  const khatiyanOptions = useMemo(() => uniqueOptions(sources, "khatiyanNo"), [sources]);

  const matchingSources = useMemo(
    () =>
      sources.filter((source) => {
        if (filters.sourceId && filters.sourceId !== source.id) return false;
        return (
          matchesFilter(source.header.surveyType, filters.surveyType) &&
          matchesFilter(source.header.district, filters.district) &&
          matchesFilter(source.header.thana, filters.thana) &&
          matchesFilter(source.header.mouja, filters.mouja) &&
          matchesFilter(source.header.jlNo, filters.jlNo) &&
          matchesFilter(source.header.khatiyanNo, filters.khatiyanNo)
        );
      }),
    [filters, sources],
  );

  const matchingDags = useMemo(() => {
    const dagQueries = filters.dagNumbers
      .split(/[,\s،]+/)
      .map((value) => normalizeDagSearch(value.trim()))
      .filter(Boolean);
    return matchingSources.flatMap((source) =>
      source.dags.flatMap((dag, index) => {
        const matchesDagQuery =
          dagQueries.length === 0 || dagQueries.some((query) => normalizeDagSearch(dag.name).includes(query));
        if (!matchesDagQuery) return [];
        return [{ key: `${source.id}:${index}`, source, dag, index }];
      }),
    );
  }, [filters.dagNumbers, matchingSources]);

  const selectedMatches = useMemo(
    () => matchingDags.filter((match) => selectedMatchKeys.includes(match.key)),
    [matchingDags, selectedMatchKeys],
  );

  const analysisRows = useMemo<AnalysisRow[]>(() => {
    return selectedMatches.flatMap((match) => {
      const calculated = calculateKhatianResult(match.source.owners, match.source.dags);
      return calculated.result
        .filter((row) => row.dagName === match.dag.name && !row.isDeceased)
        .map((row, index) => ({
          key: `${match.key}:${index}:${row.ownerName}`,
          match,
          row,
          shareRatio: getShareForResultRow(row, match.source.owners),
        }));
    });
  }, [selectedMatches]);

  const overview = useMemo(() => {
    const totalLand = selectedMatches.reduce((sum, match) => sum + match.dag.land, 0);
    const allocatedLand = selectedMatches.reduce((sum, match) => {
      const sourceResult = calculateKhatianResult(match.source.owners, match.source.dags).result;
      return (
        sum +
        sourceResult
          .filter((row) => row.dagName === match.dag.name && !row.isDeceased && !row.isHeirMutated)
          .reduce((plotSum, row) => plotSum + row.land, 0)
      );
    }, 0);
    return { totalLand, allocatedLand, remainingLand: totalLand - allocatedLand };
  }, [selectedMatches]);

  const statusForMatch = (match: DagMatch) => {
    const shareTotal = match.source.owners.reduce((sum, owner) => sum + calculateShareRatio(owner), 0);
    const calculation = calculateKhatianResult(match.source.owners, match.source.dags);
    const plotAllocated = calculation.result
      .filter((row) => row.dagName === match.dag.name && !row.isDeceased && !row.isHeirMutated)
      .reduce((sum, row) => sum + row.land, 0);
    const missingData =
      match.source.owners.length === 0 ||
      match.source.owners.some((owner) => !owner.name.trim() || calculateShareRatio(owner) <= 0);
    if (shareTotal > 1.0001 || Math.abs(match.dag.land - plotAllocated) > 0.0001) return "অমিল";
    if (missingData || shareTotal < 0.9999) return "অসম্পূর্ণ";
    return "সম্পূর্ণ";
  };

  const aggregateStatus = useMemo(() => {
    const statuses = selectedMatches.map(statusForMatch);
    if (statuses.includes("অমিল")) return "অমিল";
    if (statuses.includes("অসম্পূর্ণ")) return "অসম্পূর্ণ";
    return statuses.length > 0 ? "সম্পূর্ণ" : "—";
  }, [selectedMatches]);

  const reportText = useMemo(() => makeReportText(selectedMatches), [selectedMatches]);

  const persistRecentSearch = (next: SavedSearch[]) => {
    try {
      localStorage.setItem(recentSearchesKey, JSON.stringify(next));
      setRecentSearches(next);
    } catch (error) {
      console.error("Could not save recent dag search:", error);
      showToast("সাম্প্রতিক অনুসন্ধান সংরক্ষণ করা যায়নি", "error");
    }
  };

  const removeRecentSearch = (id: string) => {
    const next = recentSearches.filter((search) => search.id !== id);
    if (next.length === recentSearches.length) return;
    try {
      if (next.length > 0) localStorage.setItem(recentSearchesKey, JSON.stringify(next));
      else localStorage.removeItem(recentSearchesKey);
      setRecentSearches(next);
      showToast("অনুসন্ধানটি হিস্ট্রি থেকে মুছে ফেলা হয়েছে", "success");
    } catch (error) {
      console.error("Could not remove recent dag search:", error);
      showToast("অনুসন্ধানটি মুছতে সমস্যা হয়েছে", "error");
    }
  };

  const removeSavedAnalysis = (id: string) => {
    const next = savedAnalyses.filter((analysis) => analysis.id !== id);
    if (next.length === savedAnalyses.length) return;
    try {
      if (next.length > 0) localStorage.setItem(savedAnalysesKey, JSON.stringify(next));
      else localStorage.removeItem(savedAnalysesKey);
      setSavedAnalyses(next);
      showToast("সংরক্ষিত বিশ্লেষণটি মুছে ফেলা হয়েছে", "success");
    } catch (error) {
      console.error("Could not remove saved dag analysis:", error);
      showToast("বিশ্লেষণটি মুছতে সমস্যা হয়েছে", "error");
    }
  };

  const runSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const now = Date.now();
    const previousSearch = recentSearches.find((item) => areSameSearchFilters(item.filters, filters));
    const search: SavedSearch = {
      id: previousSearch?.id ?? `${now}`,
      createdAt: now,
      filters: { ...filters },
    };
    persistRecentSearch(
      [search, ...recentSearches.filter((item) => !areSameSearchFilters(item.filters, filters))].slice(0, 5),
    );
    setHasSearched(true);
    const queryProvided = filters.dagNumbers.trim().length > 0;
    setSelectedMatchKeys(queryProvided ? matchingDags.map((match) => match.key) : []);
    if (matchingDags.length === 0) showToast("এই তথ্য অনুযায়ী কোনো দাগ পাওয়া যায়নি", "info");
  };

  const toggleMatch = (key: string) => {
    setSelectedMatchKeys((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    );
  };

  const useRecentSearch = (search: SavedSearch) => {
    setFilters(search.filters);
    setHasSearched(true);
    setActiveTab("search");
    const query = search.filters.dagNumbers
      .split(/[,\s،]+/)
      .map((value) => normalizeDagSearch(value.trim()))
      .filter(Boolean);
    const sourceMatches = sources.filter((source) => {
      if (search.filters.sourceId && source.id !== search.filters.sourceId) return false;
      return (
        matchesFilter(source.header.surveyType, search.filters.surveyType) &&
        matchesFilter(source.header.district, search.filters.district) &&
        matchesFilter(source.header.thana, search.filters.thana) &&
        matchesFilter(source.header.mouja, search.filters.mouja) &&
        matchesFilter(source.header.jlNo, search.filters.jlNo) &&
        matchesFilter(source.header.khatiyanNo, search.filters.khatiyanNo)
      );
    });
    const keys = sourceMatches.flatMap((source) =>
      source.dags.flatMap((dag, index) =>
        query.length === 0 || query.some((term) => normalizeDagSearch(dag.name).includes(term))
          ? [`${source.id}:${index}`]
          : [],
      ),
    );
    setSelectedMatchKeys(query.length > 0 ? keys : []);
  };

  const saveAnalysis = () => {
    if (selectedMatches.length === 0) {
      showToast("সংরক্ষণের আগে অন্তত একটি দাগ নির্বাচন করুন", "info");
      return;
    }
    const next: SavedAnalysis[] = [
      {
        id: `${Date.now()}`,
        title: selectedMatches
          .map(({ source, dag }) => `${source.header.khatiyanNo || source.name} / ${dag.name}`)
          .join(", "),
        createdAt: Date.now(),
        report: reportText,
      },
      ...savedAnalyses,
    ].slice(0, MAX_SAVED_ITEMS);
    try {
      localStorage.setItem(savedAnalysesKey, JSON.stringify(next));
      setSavedAnalyses(next);
      showToast("বিশ্লেষণ ইতিহাসে সংরক্ষণ হয়েছে", "success");
    } catch (error) {
      console.error("Could not save dag analysis:", error);
      showToast("বিশ্লেষণ সংরক্ষণ করা যায়নি", "error");
    }
  };

  const copySummary = async () => {
    if (!reportText) return;
    try {
      await navigator.clipboard.writeText(reportText);
      showToast("বিশ্লেষণের সারাংশ কপি হয়েছে", "success");
    } catch (error) {
      console.error("Could not copy dag analysis:", error);
      showToast("সারাংশ কপি করা যায়নি", "error");
    }
  };

  const exportExcel = () => {
    if (analysisRows.length === 0) return;
    const rows = [
      [
        "জরিপ",
        "জেলা",
        "উপজেলা/থানা",
        "মৌজা",
        "জে.এল.",
        "খতিয়ান",
        "দাগ",
        "জমির শ্রেণি",
        "মালিক/ওয়ারিশ",
        "খতিয়ানী হিস্যা",
        "দাগের অংশ (%)",
        "জমি (শতক)",
        "স্ট্যাটাস",
      ],
      ...analysisRows.map(({ match, row, shareRatio }) => [
        match.source.header.surveyType || "",
        match.source.header.district || "",
        match.source.header.thana || "",
        match.source.header.mouja || "",
        match.source.header.jlNo || "",
        match.source.header.khatiyanNo || "",
        match.dag.name,
        match.dag.landType || "নাল",
        row.isHeir ? `ওয়ারিশ: ${row.ownerName}` : row.ownerName,
        formatShare(shareRatio),
        match.dag.land > 0 ? ((row.land / match.dag.land) * 100).toFixed(2) : "0.00",
        row.land.toFixed(4),
        row.isHeirMutated ? "নামজারিকৃত" : "সক্রিয়",
      ]),
    ];
    const csv =
      "\uFEFF" + rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "dag-analysis.csv";
    link.click();
    URL.revokeObjectURL(url);
    showToast("Excel-এ খোলা যাবে এমন CSV ডাউনলোড হয়েছে", "success");
  };

  const downloadReport = async () => {
    if (selectedMatches.length === 0 || isExporting) return;
    setIsExporting(true);
    try {
      const filePart = selectedMatches[0].source.header.khatiyanNo || "analysis";
      await downloadPDF(`Dag-Analysis-${filePart}`, "dag-analysis-report");
    } finally {
      setIsExporting(false);
    }
  };

  const printReport = () => {
    document.body.classList.add("dag-analysis-print-mode");
    window.addEventListener("afterprint", () => document.body.classList.remove("dag-analysis-print-mode"), {
      once: true,
    });
    window.print();
  };

  const shareReport = async () => {
    if (!reportText) return;
    const shareData = { title: "দাগ বিশ্লেষণ", text: reportText, url: window.location.href };
    try {
      const canShare = typeof navigator.share === "function";
      if (canShare) await navigator.share(shareData);
      else await navigator.clipboard.writeText(`${reportText}\n\n${window.location.href}`);
      showToast(canShare ? "রিপোর্ট শেয়ার করা হয়েছে" : "শেয়ার লিংক ও রিপোর্ট কপি হয়েছে", "success");
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      console.error("Could not share dag analysis:", error);
      showToast("রিপোর্ট শেয়ার করা যায়নি", "error");
    }
  };

  const clearDagAnalysisHistory = () => {
    try {
      localStorage.removeItem(recentSearchesKey);
      localStorage.removeItem(savedAnalysesKey);
      if (historyScopeKey === "local") {
        localStorage.removeItem(RECENT_SEARCHES_KEY);
        localStorage.removeItem(SAVED_ANALYSES_KEY);
      }
      setRecentSearches([]);
      setSavedAnalyses([]);
      setShowClearHistoryConfirm(false);
      showToast("দাগ বিশ্লেষণের ইতিহাস মুছে ফেলা হয়েছে", "success");
    } catch (error) {
      console.error("Could not clear dag analysis history:", error);
      showToast("দাগ বিশ্লেষণের ইতিহাস মুছতে সমস্যা হয়েছে", "error");
    }
  };

  const ownerDetail = selectedOwner
    ? selectedOwner.source.owners.find(
        (owner) => owner.name === (selectedOwner.row.parentOwner ?? selectedOwner.row.ownerName),
      )
    : undefined;
  const selectedOwnerShare = selectedOwner ? getShareForResultRow(selectedOwner.row, selectedOwner.source.owners) : 0;
  const selectedOwnerTotalLand = selectedOwner
    ? calculateKhatianResult(selectedOwner.source.owners, selectedOwner.source.dags)
        .result.filter((row) =>
          selectedOwner.row.isHeir
            ? row.isHeir &&
              row.ownerName === selectedOwner.row.ownerName &&
              row.parentOwner === selectedOwner.row.parentOwner &&
              !row.isHeirMutated
            : !row.isHeir && row.ownerName === selectedOwner.row.ownerName && !row.isDeceased,
        )
        .reduce((sum, row) => sum + row.land, 0)
    : 0;

  const statusStyle = (status: string) =>
    status === "সম্পূর্ণ"
      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
      : status === "অমিল"
        ? "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-200"
        : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200";

  return (
    <section
      id="dag-analysis"
      className="scroll-mt-24 overflow-hidden rounded-2xl border border-sky-200 bg-white/95 shadow-xl dark:border-white/10 dark:bg-slate-950/90"
    >
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-sky-300/60 bg-linear-to-r from-sky-500 via-blue-500 to-cyan-400 px-5 py-3.5 text-white shadow-sm dark:border-blue-500/25 dark:from-[#014cae] dark:via-[#234979] dark:to-[#005880] md:px-7">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-white/85 bg-linear-to-b from-sky-400 to-blue-700 text-white shadow-md shadow-blue-950/20 ring-2 ring-white/25 dark:border-sky-300/50 dark:from-blue-500 dark:to-blue-800 dark:ring-sky-300/20">
            <MapPin size={20} strokeWidth={2.2} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold leading-tight drop-shadow-xs">দাগ বিশ্লেষণ</h2>
            <p className="mt-0.5 text-xs text-white/95 sm:text-sm">
              নির্বাচিত খতিয়ানের দাগভিত্তিক জমি ও মালিকানা বিশ্লেষণ
            </p>
          </div>
        </div>
      </header>

      <nav
        className="flex min-w-0 flex-wrap gap-2 border-b border-sky-200 bg-sky-50/70 px-4 pt-3 dark:border-sky-900/70 dark:bg-slate-900"
        role="tablist"
        aria-label="দাগ বিশ্লেষণ বিভাগ"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "search"}
          onClick={() => setActiveTab("search")}
          className={`inline-flex shrink-0 items-center gap-2 rounded-t-lg px-4 py-2.5 text-sm font-semibold transition-colors ${activeTab === "search" ? "bg-linear-to-r from-sky-600 to-cyan-500 text-white shadow-sm ring-1 ring-inset ring-white/40 dark:from-[#014cae] dark:to-[#005880]" : "text-slate-600 hover:bg-sky-100/80 hover:text-sky-800 dark:text-slate-300 dark:hover:bg-sky-950/60 dark:hover:text-sky-200"}`}
        >
          <Search size={16} aria-hidden="true" /> অনুসন্ধান ও বিশ্লেষণ
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "history"}
          onClick={() => setActiveTab("history")}
          className={`inline-flex shrink-0 items-center gap-2 rounded-t-lg px-4 py-2.5 text-sm font-semibold transition-colors ${activeTab === "history" ? "bg-linear-to-r from-sky-600 to-cyan-500 text-white shadow-sm ring-1 ring-inset ring-white/40 dark:from-[#014cae] dark:to-[#005880]" : "text-slate-600 hover:bg-sky-100/80 hover:text-sky-800 dark:text-slate-300 dark:hover:bg-sky-950/60 dark:hover:text-sky-200"}`}
        >
          <Clock3 size={16} aria-hidden="true" /> ইতিহাস
          {recentSearches.length + savedAnalyses.length > 0 && (
            <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-white/20 px-1.5 text-xs">
              {toBengaliNumber(recentSearches.length + savedAnalyses.length)}
            </span>
          )}
        </button>
      </nav>

      {activeTab === "search" ? (
        <div className="space-y-5 p-4 md:p-6">
          <div className="grid gap-5 xl:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.8fr)]">
            <form
              onSubmit={runSearch}
              className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/70"
            >
              <h3 className="font-bold text-slate-900 dark:text-slate-100">অনুসন্ধান ও ফিল্টার</h3>
              <label className="block text-sm font-semibold">
                খতিয়ান নির্বাচন
                <select
                  value={filters.sourceId}
                  onChange={(event) => setFilters((current) => ({ ...current, sourceId: event.target.value }))}
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="">সব খতিয়ান</option>
                  {sources.map((source) => (
                    <option key={source.id} value={source.id}>
                      {source.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  ["surveyType", "সার্ভে টাইপ", surveyOptions],
                  ["district", "জেলা", districtOptions],
                  ["thana", "উপজেলা/থানা", thanaOptions],
                  ["mouja", "মৌজা", moujaOptions],
                  ["jlNo", "জে.এল. নম্বর", jlOptions],
                  ["khatiyanNo", "খতিয়ান নম্বর", khatiyanOptions],
                ].map(([field, label, options]) => {
                  const key = field as keyof SearchFilters;
                  return (
                    <label key={field as string} className="block min-w-0 text-sm font-semibold">
                      {label as string}
                      <select
                        value={filters[key]}
                        onChange={(event) => setFilters((current) => ({ ...current, [key]: event.target.value }))}
                        className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-2 font-normal dark:border-slate-700 dark:bg-slate-950"
                      >
                        <option value="">সব</option>
                        {(options as string[]).map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </label>
                  );
                })}
              </div>
              <label className="block text-sm font-semibold">
                দাগ নম্বর
                <input
                  value={filters.dagNumbers}
                  onChange={(event) => setFilters((current) => ({ ...current, dagNumbers: event.target.value }))}
                  placeholder="একটি বা একাধিক দাগ (কমা দিয়ে)"
                  className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal dark:border-slate-700 dark:bg-slate-950"
                />
              </label>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                একই দাগ নম্বর বিভিন্ন জরিপ/মৌজা/খতিয়ানে থাকলে প্রতিটি আলাদা ফলাফল হিসেবে আসবে।
              </p>
              <button
                type="submit"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-linear-to-r from-sky-500 via-blue-500 to-cyan-400 px-4 font-bold text-white shadow-sm ring-1 ring-inset ring-white/30 transition hover:from-sky-600 hover:via-blue-600 hover:to-cyan-500 dark:from-[#014cae] dark:via-[#234979] dark:to-[#005880] dark:hover:brightness-110"
              >
                <Search size={17} /> দাগ খুঁজুন
              </button>

              {recentSearches.length > 0 && (
                <div className="border-t border-slate-200 pt-3 dark:border-slate-700">
                  <p className="mb-2 text-xs font-bold text-slate-500">সাম্প্রতিক অনুসন্ধান</p>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.slice(0, 4).map((search) => {
                      const label = `${search.filters.dagNumbers || "সব দাগ"}${search.filters.mouja ? ` · ${search.filters.mouja}` : ""}`;
                      return (
                        <span
                          key={search.id}
                          className="inline-flex max-w-full min-w-0 items-center gap-1 rounded-full border border-slate-300 bg-white/70 py-0.5 pl-2.5 pr-1 dark:border-slate-700 dark:bg-slate-900/70"
                        >
                          <button
                            type="button"
                            onClick={() => useRecentSearch(search)}
                            className="min-w-0 truncate py-0.5 text-left text-xs hover:text-sky-700 dark:hover:text-sky-300"
                            title={label}
                          >
                            {label}
                          </button>
                          <HistoryRemoveButton
                            label={`"${label}" অনুসন্ধান মুছুন`}
                            onRemove={() => removeRecentSearch(search.id)}
                          />
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </form>

            <div className="min-w-0">
              <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-slate-100">খুঁজে পাওয়া দাগ</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    এক বা একাধিক দাগ নির্বাচন করে বিশ্লেষণ করুন।
                  </p>
                </div>
                {matchingDags.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedMatchKeys(
                        selectedMatchKeys.length === matchingDags.length ? [] : matchingDags.map((match) => match.key),
                      )
                    }
                    className="text-sm font-semibold text-sky-700 hover:underline dark:text-sky-300"
                  >
                    {selectedMatchKeys.length === matchingDags.length ? "সব বাদ দিন" : "সব নির্বাচন"}
                  </button>
                )}
              </div>
              {!hasSearched ? (
                <div className="flex min-h-48 items-center justify-center rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-700">
                  জরিপ ও মৌজার পরিচিতি দিন, তারপর দাগ নম্বর লিখে অনুসন্ধান করুন।
                </div>
              ) : matchingDags.length === 0 ? (
                <div className="flex min-h-48 items-center justify-center rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-700">
                  এই পরিচিতিতে কোনো দাগ নেই। বর্তমান খতিয়ান অথবা লাইব্রেরিতে সংরক্ষিত খতিয়ান পরীক্ষা করুন।
                </div>
              ) : (
                <div className="max-h-[440px] space-y-2 overflow-y-auto pr-1">
                  {matchingDags.map((match) => {
                    const checked = selectedMatchKeys.includes(match.key);
                    return (
                      <label
                        key={match.key}
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${checked ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30" : "border-slate-200 hover:border-slate-400 dark:border-slate-800 dark:hover:border-slate-600"}`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleMatch(match.key)}
                          className="mt-1 h-4 w-4 accent-emerald-700"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2 font-bold text-slate-900 dark:text-slate-100">
                            দাগ {toBengaliNumber(match.dag.name)}
                            <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-medium text-sky-800 dark:bg-sky-950/70 dark:text-sky-200">
                              {match.source.header.surveyType || "জরিপ উল্লেখ নেই"}
                            </span>
                          </span>
                          <span className="mt-1 block truncate text-sm text-slate-600 dark:text-slate-300">
                            খতিয়ান {toBengaliNumber(match.source.header.khatiyanNo || "—")} ·{" "}
                            {match.source.header.mouja || "মৌজা উল্লেখ নেই"} · জে.এল.{" "}
                            {toBengaliNumber(match.source.header.jlNo || "—")} · {match.source.name}
                          </span>
                          <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                            {match.dag.landType || "নাল"} জমি · {toBengaliNumber(match.dag.land.toFixed(4))} শতক ·{" "}
                            {toBengaliNumber(match.source.owners.length)} জন মালিক
                          </span>
                        </span>
                        <ChevronDown
                          size={16}
                          className={`mt-1 shrink-0 text-slate-400 transition ${checked ? "rotate-180" : ""}`}
                        />
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {selectedMatches.length > 0 && (
            <>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-800 dark:bg-emerald-950/30">
                  <p className="text-sm text-slate-600 dark:text-slate-300">নির্বাচিত মোট জমি</p>
                  <p className="mt-1 text-xl font-bold">{toBengaliNumber(overview.totalLand.toFixed(4))} শতক</p>
                </div>
                <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-950/30">
                  <p className="text-sm text-slate-600 dark:text-slate-300">মালিক / ওয়ারিশ রো</p>
                  <p className="mt-1 text-xl font-bold">{toBengaliNumber(analysisRows.length)} জন</p>
                </div>
                <div className="rounded-xl border border-violet-200 bg-violet-50 p-4 dark:border-violet-800 dark:bg-violet-950/30">
                  <p className="text-sm text-slate-600 dark:text-slate-300">মোট বণ্টিত জমি</p>
                  <p className="mt-1 text-xl font-bold">{toBengaliNumber(overview.allocatedLand.toFixed(4))} শতক</p>
                </div>
                <div className={`rounded-xl border p-4 ${statusStyle(aggregateStatus)}`}>
                  <p className="text-sm opacity-80">হিসাবের অবস্থা</p>
                  <p className="mt-1 text-xl font-bold">{aggregateStatus}</p>
                  <p className="mt-1 text-xs">অবশিষ্ট: {toBengaliNumber(overview.remainingLand.toFixed(4))} শতক</p>
                </div>
              </div>

              <div className="grid gap-5 xl:grid-cols-[minmax(0,1.8fr)_minmax(260px,0.8fr)]">
                <section className="min-w-0 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                    <div>
                      <h3 className="font-bold">মালিকানাভিত্তিক বিস্তারিত</h3>
                      <p className="text-xs text-slate-500">
                        মালিকের নামে ক্লিক করলে সম্পূর্ণ হিস্যা ও ওয়ারিশের তথ্য দেখুন।
                      </p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs dark:bg-slate-800">
                      {toBengaliNumber(analysisRows.length)}টি রো
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-sm">
                      <thead className="bg-slate-100 text-left dark:bg-slate-900">
                        <tr>
                          <th className="border-b border-slate-200 p-2.5 dark:border-slate-800">খতিয়ান / দাগ</th>
                          <th className="border-b border-slate-200 p-2.5 dark:border-slate-800">মালিক / ওয়ারিশ</th>
                          <th className="border-b border-slate-200 p-2.5">খতিয়ানী হিস্যা</th>
                          <th className="border-b border-slate-200 p-2.5">দাগের অংশ</th>
                          <th className="whitespace-nowrap border-b border-slate-200 p-2.5 text-right">জমি</th>
                        </tr>
                      </thead>
                      <tbody>
                        {analysisRows.map(({ key, match, row, shareRatio }) => (
                          <tr
                            key={key}
                            className={
                              row.isHeirMutated
                                ? "bg-amber-50/70 dark:bg-amber-950/20"
                                : "odd:bg-white even:bg-slate-50 dark:odd:bg-slate-950 dark:even:bg-slate-900/40"
                            }
                          >
                            <td className="border-b border-slate-100 p-2.5 dark:border-slate-800">
                              <span className="block whitespace-nowrap">
                                {match.source.header.khatiyanNo || "—"} / {toBengaliNumber(match.dag.name)}
                              </span>
                              <span className="text-xs text-slate-500">{match.source.header.mouja || "—"}</span>
                            </td>
                            <td className="border-b border-slate-100 p-2.5 dark:border-slate-800">
                              <button
                                type="button"
                                onClick={() => setSelectedOwner({ source: match.source, row })}
                                className="text-left font-semibold text-sky-800 hover:underline dark:text-sky-300"
                              >
                                {row.isHeir ? `↳ ${row.ownerName}` : row.ownerName}
                              </button>
                              <div className="mt-1 flex flex-wrap gap-1">
                                {row.isHeir && (
                                  <span className="rounded bg-violet-100 px-1.5 py-0.5 text-[10px] text-violet-800 dark:bg-violet-950 dark:text-violet-200">
                                    ওয়ারিশ
                                  </span>
                                )}
                                {row.isHeirMutated && (
                                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                                    নামজারিকৃত
                                  </span>
                                )}
                                {match.source.owners.find((owner) => owner.name === (row.parentOwner ?? row.ownerName))
                                  ?.noPossession && (
                                  <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] text-rose-800 dark:bg-rose-950 dark:text-rose-200">
                                    দখল নেই
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="border-b border-slate-100 p-2.5 dark:border-slate-800">
                              <span className="block whitespace-nowrap">{formatShare(shareRatio)}</span>
                              <span className="text-xs text-slate-500">
                                {toBengaliNumber((shareRatio * 100).toFixed(2))}%
                              </span>
                            </td>
                            <td className="border-b border-slate-100 p-2.5 dark:border-slate-800">
                              {toBengaliNumber((match.dag.land > 0 ? (row.land / match.dag.land) * 100 : 0).toFixed(2))}
                              %
                              <div className="mt-1 h-1.5 w-24 rounded-full bg-slate-200 dark:bg-slate-800">
                                <div
                                  className="h-full rounded-full bg-emerald-600"
                                  style={{
                                    width: `${Math.min(100, match.dag.land > 0 ? (row.land / match.dag.land) * 100 : 0)}%`,
                                  }}
                                />
                              </div>
                            </td>
                            <td className="whitespace-nowrap border-b border-slate-100 p-2.5 text-right font-bold dark:border-slate-800">
                              {toBengaliNumber(row.land.toFixed(4))} শতক
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-emerald-50 font-bold dark:bg-emerald-950/30">
                        <tr>
                          <td colSpan={4} className="p-3 text-right">
                            নির্বাচিত জমির মোট
                          </td>
                          <td className="whitespace-nowrap p-3 text-right">
                            {toBengaliNumber(overview.allocatedLand.toFixed(4))} শতক
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </section>

                <aside className="space-y-4">
                  <section className="rounded-xl border border-slate-200 dark:border-slate-800">
                    <h3 className="rounded-t-xl bg-sky-900 px-4 py-3 font-bold text-white">দাগের সারসংক্ষেপ</h3>
                    <div className="space-y-2 p-4 text-sm">
                      {selectedMatches.map((match) => {
                        const landRows = analysisRows.filter((item) => item.match.key === match.key);
                        const allocated = landRows
                          .filter((item) => !item.row.isHeirMutated)
                          .reduce((sum, item) => sum + item.row.land, 0);
                        const status = statusForMatch(match);
                        return (
                          <div
                            key={match.key}
                            className="border-b border-slate-100 pb-3 last:border-0 dark:border-slate-800"
                          >
                            <p className="mb-2 font-bold">দাগ {toBengaliNumber(match.dag.name)}</p>
                            <p>
                              খতিয়ান <b>{toBengaliNumber(match.source.header.khatiyanNo || "—")}</b>
                            </p>
                            <p>
                              মৌজা / জে.এল.{" "}
                              <b>
                                {match.source.header.mouja || "—"} / {toBengaliNumber(match.source.header.jlNo || "—")}
                              </b>
                            </p>
                            <p>
                              শ্রেণি <b>{match.dag.landType || "নাল"}</b>
                            </p>
                            <p>
                              মোট জমি <b>{toBengaliNumber(match.dag.land.toFixed(4))} শতক</b>
                            </p>
                            <p>
                              মালিক / ওয়ারিশ <b>{toBengaliNumber(landRows.length)} জন</b>
                            </p>
                            <p>
                              খতিয়ানী মোট হিস্যা{" "}
                              <b>
                                {toBengaliNumber(
                                  (
                                    match.source.owners.reduce((sum, owner) => sum + calculateShareRatio(owner), 0) *
                                    100
                                  ).toFixed(2),
                                )}
                                %
                              </b>
                            </p>
                            <p>
                              বণ্টিত / অবশিষ্ট{" "}
                              <b>
                                {toBengaliNumber(allocated.toFixed(4))} /{" "}
                                {toBengaliNumber((match.dag.land - allocated).toFixed(4))} শতক
                              </b>
                            </p>
                            <span
                              className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${statusStyle(status)}`}
                            >
                              {status}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                  <section className="rounded-xl border border-slate-200 dark:border-slate-800">
                    <h3 className="rounded-t-xl bg-violet-700 px-4 py-3 font-bold text-white">রিপোর্ট ও সংরক্ষণ</h3>
                    <div className="grid gap-2 p-3">
                      <button
                        type="button"
                        disabled={isExporting}
                        onClick={downloadReport}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 px-3 py-2.5 text-sm font-bold text-white hover:bg-sky-700 disabled:opacity-50"
                      >
                        <FileText size={16} /> {isExporting ? "PDF তৈরি হচ্ছে..." : "PDF রিপোর্ট ডাউনলোড"}
                      </button>
                      <button
                        type="button"
                        onClick={printReport}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-3 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
                      >
                        <Printer size={16} /> প্রিন্ট
                      </button>
                      <button
                        type="button"
                        onClick={exportExcel}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-3 py-2.5 text-sm font-bold text-white hover:bg-teal-800"
                      >
                        <FileSpreadsheet size={16} /> Excel / CSV এক্সপোর্ট
                      </button>
                      <button
                        type="button"
                        onClick={copySummary}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-700 px-3 py-2.5 text-sm font-bold text-white hover:bg-cyan-800"
                      >
                        <Copy size={16} /> সারাংশ কপি
                      </button>
                      <button
                        type="button"
                        onClick={saveAnalysis}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-700 px-3 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
                      >
                        <BookmarkPlus size={16} /> বিশ্লেষণ সংরক্ষণ
                      </button>
                      <button
                        type="button"
                        onClick={shareReport}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Share2 size={16} /> শেয়ার
                      </button>
                    </div>
                  </section>
                </aside>
              </div>

              <section className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 dark:border-sky-900 dark:bg-sky-950/20">
                <div className="flex items-center gap-2 font-bold">
                  <MapPin size={17} /> জমির অবস্থান
                </div>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  এই খতিয়ানের ডেটায় দাগের ভৌগোলিক সীমানা বা মানচিত্র নেই। তাই এখানে জমির শ্রেণি ও বণ্টনের ভিজ্যুয়াল
                  সারাংশ দেখানো হচ্ছে; মানচিত্র দেখাতে মৌজা-ভিত্তিক জিওডাটা প্রয়োজন।
                </p>
                <div className="mt-3 space-y-2">
                  {selectedMatches.map((match) => {
                    const allocated = analysisRows
                      .filter((item) => item.match.key === match.key && !item.row.isHeirMutated)
                      .reduce((sum, item) => sum + item.row.land, 0);
                    const allocationPct = match.dag.land > 0 ? (allocated / match.dag.land) * 100 : 0;
                    return (
                      <div key={match.key}>
                        <div className="mb-1 flex justify-between text-xs">
                          <span>
                            দাগ {toBengaliNumber(match.dag.name)} · {match.dag.landType || "নাল"}
                          </span>
                          <span>{toBengaliNumber(match.dag.land.toFixed(2))} শতক</span>
                        </div>
                        <div className="h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-sky-500"
                            style={{ width: `${Math.min(100, Math.max(0, allocationPct))}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-4 p-4 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-gradient-to-r from-[#ecfdf5] via-[#f0fdfa] to-[#f0f9ff] p-3 shadow-sm dark:border-[#134e4a] dark:from-[#052e2b] dark:via-[#0b302f] dark:to-[#0c2638]">
            <div className="min-w-0">
              <h3 className="font-bold text-[#064e3b] dark:text-[#d1fae5]">দাগ বিশ্লেষণ হিস্ট্রি</h3>
              <p className="text-xs text-[#475569] dark:text-[#cbd5e1]">
                সাম্প্রতিক অনুসন্ধান ও সংরক্ষিত বিশ্লেষণ:{" "}
                {toBengaliNumber(recentSearches.length + savedAnalyses.length)}টি
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowClearHistoryConfirm(true)}
              disabled={recentSearches.length + savedAnalyses.length === 0}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-[#b91c1c]/30 bg-gradient-to-r from-[#dc2626] to-[#b91c1c] px-3 py-2 text-sm font-bold text-white shadow-md shadow-[#7f1d1d]/20 transition hover:from-[#b91c1c] hover:to-[#991b1b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ef4444] focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:border-[#cbd5e1] disabled:bg-none disabled:bg-[#e2e8f0] disabled:text-[#64748b] disabled:shadow-none dark:focus-visible:ring-offset-[#0f172a] dark:disabled:border-[#334155] dark:disabled:bg-[#1e293b] dark:disabled:text-[#64748b]"
            >
              <Trash2 size={16} aria-hidden="true" />
              ইতিহাস মুছুন
            </button>
          </div>

          {recentSearches.length + savedAnalyses.length === 0 ? (
            <div className="flex min-h-44 flex-col items-center justify-center rounded-xl border border-dashed border-[#94a3b8] bg-[#f8fafc] px-4 py-8 text-center dark:border-[#475569] dark:bg-[#0f172a]">
              <Clock3 size={28} className="mb-2 text-[#0f766e] dark:text-[#5eead4]" aria-hidden="true" />
              <p className="font-semibold text-[#334155] dark:text-[#e2e8f0]">কোনো দাগ বিশ্লেষণ হিস্ট্রি নেই</p>
              <p className="mt-1 text-sm text-[#64748b] dark:text-[#94a3b8]">
                দাগ খুঁজলে বা বিশ্লেষণ সংরক্ষণ করলে এখানে দেখা যাবে।
              </p>
            </div>
          ) : (
            <div className="grid min-w-0 gap-5 md:grid-cols-2">
              <section className="min-w-0 rounded-xl border border-slate-200 dark:border-slate-800">
                <h3 className="flex items-center gap-2 border-b border-slate-200 px-4 py-3 font-bold dark:border-slate-800">
                  <Clock3 size={17} /> সাম্প্রতিক অনুসন্ধান
                </h3>
                <div className="space-y-2 p-3">
                  {recentSearches.length === 0 ? (
                    <p className="p-3 text-sm text-slate-500">কোনো সাম্প্রতিক অনুসন্ধান নেই।</p>
                  ) : (
                    recentSearches.map((search) => (
                      <div
                        key={search.id}
                        className="flex min-w-0 items-center gap-2 rounded-lg border border-slate-200 p-2 dark:border-slate-800"
                      >
                        <button
                          type="button"
                          onClick={() => useRecentSearch(search)}
                          className="min-w-0 flex-1 rounded-md p-1 text-left transition hover:bg-slate-50 dark:hover:bg-slate-900"
                        >
                          <span className="block truncate font-semibold">
                            {search.filters.dagNumbers || "সব দাগ"} · {search.filters.mouja || "সব মৌজা"}
                          </span>
                          <span className="block truncate text-xs text-slate-500">
                            {search.filters.surveyType || "সব জরিপ"} · খতিয়ান {search.filters.khatiyanNo || "সব"}
                          </span>
                        </button>
                        <HistoryRemoveButton
                          label={`"${search.filters.dagNumbers || "সব দাগ"}" সাম্প্রতিক অনুসন্ধান মুছুন`}
                          onRemove={() => removeRecentSearch(search.id)}
                        />
                      </div>
                    ))
                  )}
                </div>
              </section>
              <section className="min-w-0 rounded-xl border border-slate-200 dark:border-slate-800">
                <h3 className="flex items-center gap-2 border-b border-slate-200 px-4 py-3 font-bold dark:border-slate-800">
                  <BookmarkPlus size={17} /> সংরক্ষিত বিশ্লেষণ
                </h3>
                <div className="space-y-2 p-3">
                  {savedAnalyses.length === 0 ? (
                    <p className="p-3 text-sm text-slate-500">কোনো সংরক্ষিত বিশ্লেষণ নেই।</p>
                  ) : (
                    savedAnalyses.map((analysis) => (
                      <div
                        key={analysis.id}
                        className="flex min-w-0 items-center gap-2 rounded-lg border border-slate-200 p-3 dark:border-slate-800"
                      >
                        <details className="min-w-0 flex-1">
                          <summary className="cursor-pointer break-words font-semibold">
                            {analysis.title}
                            <span className="mt-1 block text-xs font-normal text-slate-500">
                              {new Date(analysis.createdAt).toLocaleString("bn-BD")}
                            </span>
                          </summary>
                          <pre className="mt-3 max-h-60 overflow-auto whitespace-pre-wrap break-words rounded bg-slate-50 p-3 text-xs dark:bg-slate-900">
                            {analysis.report}
                          </pre>
                        </details>
                        <HistoryRemoveButton
                          label={`"${analysis.title}" সংরক্ষিত বিশ্লেষণ মুছুন`}
                          onRemove={() => removeSavedAnalysis(analysis.id)}
                        />
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>
          )}
        </div>
      )}

      <div
        id="dag-analysis-report"
        aria-hidden="true"
        className="fixed left-[-10000px] top-0 z-[-1] w-[900px] bg-white p-8 text-slate-900"
        style={{ visibility: "hidden" }}
      >
        <div className="mb-5 flex items-center justify-between border-b border-slate-300 pb-4">
          <div className="flex items-center gap-3">
            <Image src="/logo.png" alt="KhatianPro" width={58} height={48} />
            <div>
              <h1 className="text-2xl font-bold">দাগ বিশ্লেষণ রিপোর্ট</h1>
              <p className="text-sm">KhatianPro · প্রস্তুত: {new Date().toLocaleDateString("bn-BD")}</p>
            </div>
          </div>
          <span className="text-sm">নির্বাচিত দাগ: {toBengaliNumber(selectedMatches.length)}</span>
        </div>
        {selectedMatches.map((match) => {
          const rows = analysisRows.filter((item) => item.match.key === match.key);
          const allocated = rows
            .filter((item) => !item.row.isHeirMutated)
            .reduce((sum, item) => sum + item.row.land, 0);
          return (
            <div key={match.key} className="mb-6">
              <h2 className="mb-2 text-lg font-bold">
                {match.source.header.surveyType} জরিপ · খতিয়ান {match.source.header.khatiyanNo} · দাগ{" "}
                {toBengaliNumber(match.dag.name)}
              </h2>
              <p className="mb-3 text-sm">
                জেলা: {match.source.header.district || "—"} · উপজেলা/থানা: {match.source.header.thana || "—"} · মৌজা:{" "}
                {match.source.header.mouja || "—"} · জে.এল.: {toBengaliNumber(match.source.header.jlNo || "—")}
              </p>
              <p className="mb-3 text-sm">
                শ্রেণি: {match.dag.landType || "নাল"} · মোট জমি: {toBengaliNumber(match.dag.land.toFixed(4))} শতক ·
                বণ্টিত: {toBengaliNumber(allocated.toFixed(4))} শতক · অবশিষ্ট:{" "}
                {toBengaliNumber((match.dag.land - allocated).toFixed(4))} শতক · অবস্থা: {statusForMatch(match)}
              </p>
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>
                    <th className="border border-slate-400 p-2 text-left">মালিক / ওয়ারিশ</th>
                    <th className="border border-slate-400 p-2 text-left">খতিয়ানী হিস্যা</th>
                    <th className="border border-slate-400 p-2 text-right">জমি (শতক)</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ key, row, shareRatio }) => (
                    <tr key={key}>
                      <td className="border border-slate-300 p-2">
                        {row.isHeir ? `ওয়ারিশ: ${row.ownerName}` : row.ownerName}
                        {row.isHeirMutated ? " (নামজারিকৃত)" : ""}
                      </td>
                      <td className="border border-slate-300 p-2">
                        {formatShare(shareRatio)} ({toBengaliNumber((shareRatio * 100).toFixed(2))}%)
                      </td>
                      <td className="border border-slate-300 p-2 text-right">{toBengaliNumber(row.land.toFixed(4))}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="font-bold">
                    <td colSpan={2} className="border border-slate-300 p-2 text-right">
                      মোট
                    </td>
                    <td className="border border-slate-300 p-2 text-right">{toBengaliNumber(allocated.toFixed(4))}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          );
        })}
      </div>

      {selectedOwner && ownerDetail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="owner-detail-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedOwner(null);
          }}
        >
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500">
                  {selectedOwner.source.header.surveyType} · খতিয়ান{" "}
                  {toBengaliNumber(selectedOwner.source.header.khatiyanNo || "—")} · দাগ{" "}
                  {toBengaliNumber(selectedOwner.row.dagName)}
                </p>
                <h3 id="owner-detail-title" className="mt-1 text-xl font-bold">
                  {selectedOwner.row.ownerName}
                </h3>
              </div>
              <button
                type="button"
                aria-label="বন্ধ করুন"
                onClick={() => setSelectedOwner(null)}
                className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X size={18} />
              </button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
                <p className="text-xs text-slate-500">খতিয়ানী হিস্যা</p>
                <p className="mt-1 font-bold">{formatShare(selectedOwnerShare)}</p>
                <p className="text-xs">{toBengaliNumber((selectedOwnerShare * 100).toFixed(2))}%</p>
              </div>
              <div className="rounded-lg bg-emerald-50 p-3 dark:bg-emerald-950/40">
                <p className="text-xs text-slate-500">এই দাগে প্রাপ্ত জমি</p>
                <p className="mt-1 font-bold">{toBengaliNumber(selectedOwner.row.land.toFixed(4))} শতক</p>
              </div>
            </div>
            <div className="mt-4 space-y-2 text-sm">
              {selectedOwner.row.isHeir && (
                <p>
                  মূল মালিক: <b>{ownerDetail.name}</b>
                </p>
              )}
              <p>
                সম্পূর্ণ খতিয়ানে বণ্টিত জমি: <b>{toBengaliNumber(selectedOwnerTotalLand.toFixed(4))} শতক</b>
              </p>
              {ownerDetail.noPossession && <p className="font-semibold text-rose-700">দখল নেই</p>}
              {ownerDetail.mutated && <p className="font-semibold text-amber-700">নামজারিকৃত</p>}
              {ownerDetail.deceased && (
                <p className="font-semibold text-slate-600">মৃত মালিক · ওয়ারিশ অনুযায়ী বণ্টন দেখানো হয়েছে</p>
              )}
              {ownerDetail.heirs && ownerDetail.heirs.length > 0 && (
                <div className="mt-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
                  <p className="mb-2 font-bold">ওয়ারিশ তালিকা</p>
                  {ownerDetail.heirs.map((heir) => (
                    <p key={heir.id} className="flex justify-between gap-2 py-1">
                      <span>
                        {heir.name} · {HEIR_RELATION_LABELS[heir.relation]}
                      </span>
                      <span>{heir.mutated ? "নামজারিকৃত" : "সক্রিয়"}</span>
                    </p>
                  ))}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setSelectedOwner(null)}
              className="mt-5 w-full rounded-lg bg-slate-800 py-2.5 font-bold text-white"
            >
              বন্ধ করুন
            </button>
          </div>
        </div>
      )}

      {showClearHistoryConfirm && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#020617]/65 p-4 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowClearHistoryConfirm(false);
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="clear-dag-history-title"
            aria-describedby="clear-dag-history-description"
            className="w-full max-w-md rounded-2xl border border-[#fecaca] bg-gradient-to-br from-white via-[#f8fafc] to-[#ecfdf5] p-5 shadow-2xl shadow-[#0f172a]/30 dark:border-[#7f1d1d] dark:from-[#0f172a] dark:via-[#102a2a] dark:to-[#052e2b]"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#fee2e2] text-[#b91c1c] dark:bg-[#450a0a] dark:text-[#fca5a5]">
                <Trash2 size={19} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3 id="clear-dag-history-title" className="font-bold text-[#0f172a] dark:text-[#f8fafc]">
                  দাগ বিশ্লেষণের ইতিহাস মুছবেন?
                </h3>
                <p id="clear-dag-history-description" className="mt-1 text-sm text-[#475569] dark:text-[#cbd5e1]">
                  সাম্প্রতিক অনুসন্ধান ও সংরক্ষিত বিশ্লেষণ মুছে যাবে। খতিয়ান, লাইব্রেরি, ক্লাউড ডেটা এবং Undo/Redo
                  ইতিহাসে কোনো পরিবর্তন হবে না।
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowClearHistoryConfirm(false)}
                className="rounded-lg border border-[#cbd5e1] bg-white px-4 py-2 text-sm font-semibold text-[#334155] transition hover:bg-[#f1f5f9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] dark:border-[#475569] dark:bg-[#1e293b] dark:text-[#e2e8f0] dark:hover:bg-[#334155]"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={clearDagAnalysisHistory}
                className="rounded-lg bg-gradient-to-r from-[#dc2626] to-[#b91c1c] px-4 py-2 text-sm font-bold text-white shadow-md shadow-[#7f1d1d]/20 transition hover:from-[#b91c1c] hover:to-[#991b1b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ef4444] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0f172a]"
              >
                ইতিহাস মুছুন
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
