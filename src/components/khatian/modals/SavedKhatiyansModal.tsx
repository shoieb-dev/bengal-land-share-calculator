"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Download, LibraryBig, Search, Upload, X } from "lucide-react";
import { SavedKhatiyanEntry } from "@/lib/utils/khatiyanLibrary";
import { toBengaliNumber as toBn } from "@/lib/conversions/numberConversion";
import { showToast } from "@/lib/utils/toast";
import EntryList from "./EntryList";

export interface SavedKhatiyansModalProps {
  show: boolean;
  contextTitle?: string;
  contextSubtitle?: string;
  entries: SavedKhatiyanEntry[];
  activeEntryId: string | null;
  onClose: () => void;
  onOpen: (entry: SavedKhatiyanEntry) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  onExport: () => void;
  onImport: (json: string) => Promise<{ imported: number; skipped: number; cloudFailed: boolean }>;
}

export default function SavedKhatiyansModal(props: SavedKhatiyansModalProps) {
  const { show, entries, onClose, onExport, onImport, contextTitle, contextSubtitle } = props;
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedArea, setSelectedArea] = useState("all");
  const [expandedAreas, setExpandedAreas] = useState<Set<string>>(new Set());
  const fileRef = useRef<HTMLInputElement>(null);

  const groups = useMemo(() => {
    const grouped = new Map<string, { label: string; entries: SavedKhatiyanEntry[] }>();

    entries.forEach((entry) => {
      const mouja = entry.header.mouja?.trim();
      const label = mouja || "অন্যান্য";
      const key = label.toLowerCase();
      const existing = grouped.get(key);
      if (existing) {
        existing.entries.push(entry);
      } else {
        grouped.set(key, { label, entries: [entry] });
      }
    });

    return Array.from(grouped.entries())
      .map(([key, group]) => ({ key, ...group }))
      .sort((a, b) => {
        if (a.label === "অন্যান্য") return 1;
        if (b.label === "অন্যান্য") return -1;
        return a.label.localeCompare(b.label, "bn");
      });
  }, [entries]);

  const visibleGroups = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return groups
      .filter((group) => selectedArea === "all" || group.key === selectedArea)
      .map((group) => ({
        ...group,
        entries: !q
          ? group.entries
          : group.entries.filter(
              (entry) =>
                entry.name.toLowerCase().includes(q) ||
                entry.header.mouja?.toLowerCase().includes(q) ||
                entry.header.khatiyanNo?.toLowerCase().includes(q) ||
                entry.header.district?.toLowerCase().includes(q),
            ),
      }))
      .filter((group) => group.entries.length > 0);
  }, [groups, searchTerm, selectedArea]);

  useEffect(() => {
    if (!show) return;
    setExpandedAreas((current) => {
      if (current.size === 0 && groups.length > 0) {
        return new Set([groups[0].key]);
      }
      return current;
    });
  }, [show, groups]);

  useEffect(() => {
    if (searchTerm.trim() || selectedArea !== "all") {
      setExpandedAreas(new Set(visibleGroups.map((group) => group.key)));
    }
  }, [searchTerm, selectedArea, visibleGroups]);

  const toggleArea = (key: string) => {
    setExpandedAreas((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  if (!show) return null;

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const { imported, skipped, cloudFailed } = await onImport(String(reader.result ?? ""));
        if (cloudFailed) {
          showToast("ইমপোর্ট করা ডাটা ক্লাউডে সম্পূর্ণ সংরক্ষণ করা যায়নি", "error");
          return;
        }
        const message =
          skipped > 0
            ? `${toBn(String(imported))}টি খতিয়ান ইমপোর্ট হয়েছে, ${toBn(String(skipped))}টি বাদ পড়েছে`
            : `${toBn(String(imported))}টি খতিয়ান ইমপোর্ট হয়েছে`;
        showToast(message, skipped > 0 ? (imported > 0 ? "info" : "error") : "success");
      } catch (error) {
        console.error("Error importing khatiyan backup:", error);
        showToast("ফাইলটি পড়া যায়নি — সঠিক JSON ফাইল দিন", "error");
      }
    };
    reader.onerror = () => {
      console.error("Error reading khatiyan backup:", reader.error);
      showToast("ফাইলটি পড়া যায়নি — সঠিক JSON ফাইল দিন", "error");
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-[2px] sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="saved-khatiyans-title"
        className="my-auto flex h-[90vh] max-h-[calc(100vh-2rem)] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-800 sm:max-h-[calc(100vh-3rem)]"
      >
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className="bg-amber-100 dark:bg-amber-900 rounded-full p-2">
              <LibraryBig className="text-amber-600 dark:text-amber-400" size={24} />
            </div>
            <div>
              <h3 id="saved-khatiyans-title" className="text-xl font-bold text-gray-800 dark:text-gray-100">
                {contextTitle || "সংরক্ষিত খতিয়ান"}
              </h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm">
                {contextSubtitle || (entries.length > 0
                  ? `${toBn(String(entries.length))}টি হিসাব সংরক্ষিত আছে`
                  : "এখনো কোনো হিসাব সংরক্ষণ করা হয়নি")}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <X size={24} />
          </button>
        </div>
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="নাম / মৌজা / খতিয়ান নং দিয়ে খুঁজুন..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 pl-10 pr-4 py-2 rounded focus:ring-2 focus:ring-amber-500"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={onExport}
              disabled={entries.length === 0}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition flex items-center gap-2 text-sm disabled:opacity-50"
            >
              <Download size={16} /> ব্যাকআপ
            </button>
            <button
              onClick={() => fileRef.current?.click()}
              className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded hover:bg-gray-300 dark:hover:bg-gray-600 transition flex items-center gap-2 text-sm"
            >
              <Upload size={16} /> ইমপোর্ট
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                handleFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>
        </div>
        {groups.length > 0 && (
          <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                onClick={() => setSelectedArea("all")}
                className={`shrink-0 px-3 py-1.5 rounded-full text-sm border transition ${
                  selectedArea === "all"
                    ? "bg-amber-600 text-white border-amber-600"
                    : "bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border-gray-300 dark:border-gray-600"
                }`}
              >
                সব এলাকা
              </button>
              {groups.map((group) => (
                <button
                  key={group.key}
                  onClick={() => setSelectedArea(group.key)}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-sm border transition ${
                    selectedArea === group.key
                      ? "bg-amber-600 text-white border-amber-600"
                      : "bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border-gray-300 dark:border-gray-600"
                  }`}
                >
                  {group.label} <span className="opacity-75">({toBn(String(group.entries.length))})</span>
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-2 mt-2">
              <button
                onClick={() => setExpandedAreas(new Set(visibleGroups.map((group) => group.key)))}
                disabled={visibleGroups.length === 0}
                className="text-xs px-2.5 py-1 rounded text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-gray-700 disabled:opacity-50"
              >
                সব খুলুন
              </button>
              <button
                onClick={() => setExpandedAreas(new Set())}
                disabled={visibleGroups.length === 0}
                className="text-xs px-2.5 py-1 rounded text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50"
              >
                সব গুটিয়ে রাখুন
              </button>
            </div>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {visibleGroups.length > 0 ? (
            <div className="flex flex-col gap-3">
              {visibleGroups.map((group) => {
                const isExpanded = expandedAreas.has(group.key);
                return (
                  <section
                    key={group.key}
                    className="border border-gray-200 dark:border-gray-600 rounded-lg overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleArea(group.key)}
                      className="w-full px-4 py-3 flex items-center justify-between bg-gray-100 dark:bg-gray-700 hover:bg-gray-150 dark:hover:bg-gray-650 transition"
                      aria-expanded={isExpanded}
                    >
                      <span className="font-bold text-gray-800 dark:text-gray-100">{group.label}</span>
                      <span className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                        {toBn(String(group.entries.length))}টি হিসাব
                        <ChevronDown size={18} className={`transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                      </span>
                    </button>
                    {isExpanded && (
                      <div className="p-3 bg-white dark:bg-gray-800">
                        <EntryList entries={group.entries} isEmpty={false} modalProps={props} />
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          ) : (
            <EntryList entries={[]} isEmpty={entries.length === 0} modalProps={props} />
          )}
        </div>
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-750">
          <p className="text-gray-500 dark:text-gray-800 text-shadow-md text-center text-sm">
            খতিয়ান খুললে বর্তমান কাজ স্বয়ংক্রিয়ভাবে সংরক্ষিত হবে
          </p>
        </div>
      </section>
    </div>
  );
}
