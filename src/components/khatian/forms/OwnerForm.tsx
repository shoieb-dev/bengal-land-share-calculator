import { useEffect, useRef, useState } from "react";
import { anaOptions, gondaOptions, koraOptions, krantiOptions, tilOptions } from "@/lib/constants/options";
import { Heir, Owner } from "@/lib/types";
import { toBengaliNumber } from "@/lib/conversions/numberConversion";
import { Copy, EllipsisVertical, GripVertical, Plus, RotateCcw, Trash2, Users, UserGroup } from "lucide-react";
import { useDragAndDrop } from "@/hooks/useDragAndDrop";
import { showToast } from "@/lib/utils/toast";
import { computeHeirShares } from "@/lib/utils/heirShare";
import { calculateShareRatio, ratioToAnaGonda } from "@/lib/utils/validation";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import BulkAddOwnerModal from "../modals/BulkAddOwnerModal";
import OwnerPresetControls, { HeirTemplateDropdown, OwnerPresetDropdown } from "./OwnerPresetControls";

interface OwnerFormProps {
  owners: Owner[];
  onOwnerChange: (index: number, field: keyof Owner, value: string | number | boolean) => void;
  onDelete: (index: number, name: string) => void;
  onAdd: () => void;
  onBulkAdd: (names: string[]) => void;
  onReorder: (newOwners: Owner[]) => void;
  calculateShareRatio: (owner: Owner) => number;
  onAddHeir: (ownerIndex: number) => void;
  onHeirChange: (
    ownerIndex: number,
    heirId: string,
    field: "name" | "relation" | "mutated",
    value: string | boolean,
  ) => void;
  onDeleteHeir: (ownerIndex: number, heirId: string) => void;
  onApplyOwnerPreset: (ownerIndex: number, owners: Owner[]) => void;
  onApplyHeirTemplate: (ownerIndex: number, heirs: Array<Pick<Heir, "name" | "relation" | "mutated">>) => void;
  onDeleteAll: () => void;
  onDeleteSelected: (indexes: number[]) => void;
}

export const OwnerForm = ({
  owners,
  onOwnerChange,
  onDelete,
  onAdd,
  onBulkAdd,
  onReorder,
  calculateShareRatio,
  onAddHeir,
  onHeirChange,
  onDeleteHeir,
  onApplyOwnerPreset,
  onApplyHeirTemplate,
  onDeleteAll,
  onDeleteSelected,
}: OwnerFormProps) => {
  const [pendingReset, setPendingReset] = useState<number | null>(null);
  const [showBulkAdd, setShowBulkAdd] = useState(false);
  const [showDeleteAllConfirm, setShowDeleteAllConfirm] = useState(false);
  const [showDeleteSelectedConfirm, setShowDeleteSelectedConfirm] = useState(false);
  const [selectedIndexes, setSelectedIndexes] = useState<Set<number>>(new Set());
  const [showOwnerActionsMenu, setShowOwnerActionsMenu] = useState(false);
  const ownerActionsMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showOwnerActionsMenu) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!ownerActionsMenuRef.current?.contains(event.target as Node)) {
        setShowOwnerActionsMenu(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowOwnerActionsMenu(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showOwnerActionsMenu]);

  useEffect(() => {
    setSelectedIndexes((previous) => {
      const validIndexes = new Set(Array.from(previous).filter((index) => index < owners.length));
      return validIndexes.size === previous.size ? previous : validIndexes;
    });
  }, [owners.length]);

  const {
    draggedIndex,
    dragOverIndex,
    handleDragStart,
    handleDragEnter,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    handleDragEnd,
  } = useDragAndDrop(owners, (newOwners) => {
    setSelectedIndexes(new Set());
    onReorder(newOwners);
  });

  const resetOwner = (index: number) => {
    setPendingReset(index);
  };

  const confirmResetOwner = () => {
    if (pendingReset === null) return;

    const ownerName = owners[pendingReset].name || `${toBengaliNumber(pendingReset + 1)} নং মালিক`;
    onOwnerChange(pendingReset, "ana", 0);
    onOwnerChange(pendingReset, "gonda", 0);
    onOwnerChange(pendingReset, "kora", 0);
    onOwnerChange(pendingReset, "kranti", 0);
    onOwnerChange(pendingReset, "til", 0);
    showToast(`${ownerName} এর অংশ রিসেট করা হয়েছে।`, "info");
    setPendingReset(null);
  };

  // Copy share data from previous owner
  const copyFromAbove = (index: number) => {
    if (index === 0) return; // Can't copy if first owner

    const previousOwner = owners[index - 1];

    // Copy all share fields except name
    onOwnerChange(index, "ana", previousOwner.ana);
    onOwnerChange(index, "gonda", previousOwner.gonda);
    onOwnerChange(index, "kora", previousOwner.kora);
    onOwnerChange(index, "kranti", previousOwner.kranti);
    onOwnerChange(index, "til", previousOwner.til);
  };

  const setOwnerShare = (index: number, ratio: number) => {
    const share = ratioToAnaGonda(ratio);
    onOwnerChange(index, "ana", share.ana);
    onOwnerChange(index, "gonda", share.gonda);
    onOwnerChange(index, "kora", share.kora);
    onOwnerChange(index, "kranti", share.kranti);
    onOwnerChange(index, "til", share.til);
  };

  const toggleOwnerSelection = (index: number) => {
    setSelectedIndexes((previous) => {
      const next = new Set(previous);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const toggleSelectAll = () => {
    setSelectedIndexes((previous) =>
      previous.size === owners.length ? new Set() : new Set(owners.map((_, index) => index)),
    );
  };

  const confirmDeleteSelected = () => {
    onDeleteSelected(Array.from(selectedIndexes).sort((a, b) => b - a));
    setSelectedIndexes(new Set());
    setShowDeleteSelectedConfirm(false);
  };

  return (
    <div className="mb-6 overflow-x-clip rounded-xl border border-emerald-200 bg-linear-to-br from-white via-emerald-50/70 to-teal-50/70 p-4 shadow-xl shadow-emerald-950/10 md:p-5 dark:border-teal-700/70 dark:from-[#042f3b] dark:via-[#063947] dark:to-sky-950 dark:shadow-black/25">
      <div className="-mx-4 -mt-4 mb-4 flex flex-wrap items-center justify-between gap-3 rounded-t-xl border-b border-emerald-300/60 bg-linear-to-r from-green-600 via-emerald-500 to-emerald-400 px-4 py-3.5 text-white shadow-sm md:-mx-5 md:-mt-5 md:px-5 dark:border-teal-500/25 dark:from-[#02a64f] dark:via-[#016e51] dark:to-[#017739]">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-white/85 bg-linear-to-b from-emerald-400 to-green-700 text-white shadow-md dark:border-emerald-300/50 dark:from-emerald-500 dark:to-teal-800">
            <Users size={20} strokeWidth={2.2} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="text-lg font-bold leading-tight drop-shadow-xs">মালিকের তালিকা</h3>
            <p className="mt-0.5 text-xs text-white/95 sm:text-sm">মালিকদের নাম ও হিস্যা নির্ধারণ করুন</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <OwnerPresetControls owners={owners} />

          <button
            type="button"
            onClick={() => setShowBulkAdd(true)}
            className="flex items-center gap-1.5 rounded-lg border border-white/80 bg-linear-to-b from-emerald-400 to-green-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:from-emerald-300 hover:to-green-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white dark:border-emerald-300/35 dark:from-emerald-500 dark:to-emerald-700 dark:hover:from-emerald-400 dark:hover:to-emerald-600"
          >
            <Copy size={16} /> একাধিক যোগ
          </button>

          {selectedIndexes.size > 0 && (
            <button
              type="button"
              onClick={() => setShowDeleteSelectedConfirm(true)}
              className="flex items-center gap-1 rounded-lg border border-white/50 bg-red-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white dark:border-red-400/30"
              title="সিলেক্ট করা মালিক মুছে ফেলুন"
            >
              <Trash2 size={16} /> সিলেক্ট করাগুলো মুছুন
              {` (${toBengaliNumber(selectedIndexes.size)})`}
            </button>
          )}

          {(owners.length > 0 || (owners.length > 1 && owners[0] && calculateShareRatio(owners[0]) > 0)) && (
            <div ref={ownerActionsMenuRef} className="relative flex items-center">
              <button
                type="button"
                onClick={() => setShowOwnerActionsMenu((previous) => !previous)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/80 bg-emerald-100/90 text-emerald-950 shadow-sm transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white dark:border-teal-300/25 dark:bg-teal-950/60 dark:text-teal-50 dark:hover:bg-teal-900/75"
                aria-label="মালিকের আরও অ্যাকশন"
                aria-haspopup="menu"
                aria-expanded={showOwnerActionsMenu}
              >
                <EllipsisVertical size={18} />
              </button>

              {showOwnerActionsMenu && (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-50 mt-1.5 min-w-64 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-lg border border-emerald-200 bg-white py-1 text-slate-800 shadow-xl dark:border-teal-700/80 dark:bg-[#062936] dark:text-teal-50"
                >
                  {owners.length > 1 && owners[0] && calculateShareRatio(owners[0]) > 0 && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        const firstOwner = owners[0];
                        owners.forEach((_, index) => {
                          if (index > 0) {
                            onOwnerChange(index, "ana", firstOwner.ana);
                            onOwnerChange(index, "gonda", firstOwner.gonda);
                            onOwnerChange(index, "kora", firstOwner.kora);
                            onOwnerChange(index, "kranti", firstOwner.kranti);
                            onOwnerChange(index, "til", firstOwner.til);
                          }
                        });
                        setShowOwnerActionsMenu(false);
                        showToast("প্রথম মালিকের অংশ সব মালিককে দেওয়া হয়েছে", "success");
                      }}
                      className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-sm transition hover:bg-emerald-50 dark:hover:bg-teal-900/60"
                    >
                      <Copy size={14} className="text-emerald-600 dark:text-emerald-400" />
                      সবাইকে প্রথম মালিকের অংশ দিন
                    </button>
                  )}

                  {owners.length > 0 && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowOwnerActionsMenu(false);
                        setShowDeleteAllConfirm(true);
                      }}
                      className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-sm font-medium text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50"
                    >
                      <Trash2 size={14} />
                      সব মুছুন
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {owners.length === 0 ? (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          <p className="mb-2">কোনো মালিক যোগ করা হয়নি</p>
          <p className="text-sm">নিচের বাটনে ক্লিক করে মালিক যোগ করুন</p>
        </div>
      ) : (
        <div className="space-y-3">
          <label className="flex w-fit cursor-pointer select-none items-center gap-2 text-sm font-semibold text-emerald-900 dark:text-emerald-100">
            <input
              type="checkbox"
              checked={owners.length > 0 && selectedIndexes.size === owners.length}
              onChange={toggleSelectAll}
              className="w-4 h-4 rounded accent-red-600 cursor-pointer"
            />
            সব মালিক সিলেক্ট করুন
          </label>

          {owners.map((owner, index) => (
            <div
              key={index}
              draggable
              onDragStart={() => handleDragStart(index)}
              onDragEnter={() => handleDragEnter(index)}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, index)}
              onDragEnd={handleDragEnd}
              className={`rounded-2xl border bg-linear-to-br from-white via-emerald-50/45 to-teal-50/50 p-3.5 shadow-md shadow-emerald-950/5 ring-1 ring-inset ring-white/80 transition-all duration-200 md:p-4 dark:from-[#027534] dark:via-[#044f46] dark:to-[#0a1a29] dark:shadow-black/25 dark:ring-teal-700 ${
                draggedIndex === index
                  ? "scale-95 border-emerald-500 opacity-55"
                  : dragOverIndex === index
                    ? "scale-[1.01] border-dashed border-emerald-400"
                    : "border-emerald-200/80 hover:border-emerald-300 dark:border-teal-700/75 dark:hover:border-teal-500/70"
              } cursor-move`}
            >
              <div className="mb-3 flex min-w-0 flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-emerald-300/80 bg-linear-to-b from-emerald-400 via-emerald-500 to-green-700 text-sm font-bold text-white shadow-sm shadow-emerald-900/20 ring-2 ring-white/75 dark:border-emerald-400/40 dark:from-emerald-500 dark:via-teal-600 dark:to-teal-800 dark:ring-teal-300/30">
                    {toBengaliNumber(index + 1)}
                  </span>

                  <OwnerPresetDropdown onApply={(presetOwners) => onApplyOwnerPreset(index, presetOwners)} />

                  {index > 0 && (
                    <button
                      type="button"
                      onClick={() => copyFromAbove(index)}
                      className="flex min-w-0 items-center gap-1.5 rounded-lg border border-teal-200/90 bg-linear-to-b from-white to-teal-50 px-3 py-1.5 text-sm font-medium text-teal-900 shadow-xs transition hover:from-teal-50 hover:to-teal-100 dark:border-teal-600/60 dark:from-teal-900/70 dark:to-teal-950/80 dark:text-teal-100 dark:hover:from-teal-800/70 dark:hover:to-teal-900/80"
                      title="উপরের মালিকের অংশ কপি করুন"
                    >
                      <Copy size={14} className="shrink-0" /> উপরের মালিকের অংশ কপি করুন
                    </button>
                  )}
                </div>

                <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2">
                  {(() => {
                    const otherOwnersShare = owners.reduce(
                      (sum, otherOwner, otherIndex) =>
                        otherIndex === index ? sum : sum + calculateShareRatio(otherOwner),
                      0,
                    );
                    const remainingRatio = Math.max(0, 1 - otherOwnersShare);
                    const remainingShare = ratioToAnaGonda(remainingRatio);

                    return (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="mr-0.5 text-xs font-semibold text-emerald-800 dark:text-emerald-100">
                          দ্রুত অংশ:
                        </span>
                        {[2, 3, 4, 8].map((denominator) => (
                          <button
                            key={denominator}
                            type="button"
                            draggable={false}
                            onPointerDown={(event) => event.stopPropagation()}
                            onClick={(event) => {
                              event.stopPropagation();
                              setOwnerShare(index, 1 / denominator);
                            }}
                            className="rounded-full border border-emerald-300/80 bg-linear-to-b from-white to-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 shadow-xs transition hover:-translate-y-px hover:from-emerald-50 hover:to-teal-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-teal-500/60 dark:from-teal-900/80 dark:to-emerald-950/90 dark:text-emerald-100 dark:hover:from-teal-800/80 dark:hover:to-emerald-900/80"
                            title={`${toBengaliNumber(denominator)} ভাগের ১ অংশ দিন`}
                          >
                            {toBengaliNumber(1)}/{toBengaliNumber(denominator)}
                          </button>
                        ))}
                        <button
                          type="button"
                          draggable={false}
                          disabled={remainingRatio === 0}
                          onPointerDown={(event) => event.stopPropagation()}
                          onClick={(event) => {
                            event.stopPropagation();
                            setOwnerShare(index, remainingRatio);
                          }}
                          className="rounded-full border border-teal-300/80 bg-linear-to-b from-teal-100 to-emerald-100 px-2.5 py-1 text-xs font-semibold text-teal-900 shadow-xs transition hover:-translate-y-px hover:from-teal-200 hover:to-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-teal-500/60 dark:from-teal-900/90 dark:to-emerald-950/90 dark:text-emerald-100 dark:hover:from-teal-800/90 dark:hover:to-emerald-900/90"
                          title={`অবশিষ্ট অংশ দিন (${toBengaliNumber(remainingShare.ana)} আনা)`}
                        >
                          বাকি অংশ দিন
                        </button>
                      </div>
                    );
                  })()}
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="hidden h-6 w-px shrink-0 bg-emerald-300/80 sm:block dark:bg-teal-500/60"
                    />
                    <span className="inline-flex max-w-full items-center rounded-full border border-emerald-300/90 bg-linear-to-r from-emerald-50 to-teal-50 px-3 py-1 text-sm font-bold text-emerald-900 shadow-2xs dark:border-emerald-500/40 dark:from-emerald-950/80 dark:to-teal-950/80 dark:text-emerald-200">
                      মালিকানা: {toBengaliNumber((calculateShareRatio(owner) * 100).toFixed(2))}%
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:flex md:gap-2.5">
                <input
                  type="text"
                  placeholder="মালিকের নাম"
                  value={owner.name}
                  onChange={(e) => onOwnerChange(index, "name", e.target.value)}
                  className="min-w-0 rounded-xl border border-slate-200/90 bg-linear-to-b from-white to-slate-50/70 p-2.5 text-slate-900 shadow-md placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 xl:flex-2 xl:min-w-0 dark:border-teal-700/80 dark:from-[#0b4555] dark:to-[#083846] dark:text-slate-50 dark:placeholder:text-slate-400 dark:focus:border-emerald-400"
                  onClick={(e) => e.stopPropagation()}
                />

                <select
                  value={owner.ana}
                  onChange={(e) => onOwnerChange(index, "ana", Number(e.target.value))}
                  className="min-w-0 rounded-xl border border-slate-200/90 bg-linear-to-b from-white to-slate-50/70 p-2.5 text-slate-900 shadow-md focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 xl:flex-1 xl:min-w-0 dark:border-teal-700/80 dark:from-[#0b4555] dark:to-[#083846] dark:text-slate-50 dark:placeholder:text-slate-400 dark:scheme-dark dark:focus:border-emerald-400"
                  onClick={(e) => e.stopPropagation()}
                >
                  {anaOptions.map((opt, i) => (
                    <option
                      key={i}
                      value={opt.value}
                      className="bg-white text-slate-900 dark:bg-[#083846] dark:text-slate-50"
                    >
                      {opt.label}
                    </option>
                  ))}
                </select>

                <select
                  value={owner.gonda}
                  onChange={(e) => onOwnerChange(index, "gonda", Number(e.target.value))}
                  className="min-w-0 rounded-xl border border-slate-200/90 bg-linear-to-b from-white to-slate-50/70 p-2.5 text-slate-900 shadow-md focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 xl:flex-1 xl:min-w-0 dark:border-teal-700/80 dark:from-[#0b4555] dark:to-[#083846] dark:text-slate-50 dark:scheme-dark dark:focus:border-emerald-400"
                  onClick={(e) => e.stopPropagation()}
                >
                  {gondaOptions.map((opt, i) => (
                    <option
                      key={i}
                      value={opt.value}
                      className="bg-white text-slate-900 dark:bg-[#083846] dark:text-slate-50"
                    >
                      {opt.label}
                    </option>
                  ))}
                </select>

                <select
                  value={owner.kora}
                  onChange={(e) => onOwnerChange(index, "kora", Number(e.target.value))}
                  className="min-w-0 rounded-xl border border-slate-200/90 bg-linear-to-b from-white to-slate-50/70 p-2.5 text-slate-900 shadow-md focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 xl:flex-1 xl:min-w-0 dark:border-teal-700/80 dark:from-[#0b4555] dark:to-[#083846] dark:text-slate-50 dark:scheme-dark dark:focus:border-emerald-400"
                  onClick={(e) => e.stopPropagation()}
                >
                  {koraOptions.map((opt, i) => (
                    <option
                      key={i}
                      value={opt.value}
                      className="bg-white text-slate-900 dark:bg-[#083846] dark:text-slate-50"
                    >
                      {opt.label}
                    </option>
                  ))}
                </select>

                <select
                  value={owner.kranti}
                  onChange={(e) => onOwnerChange(index, "kranti", Number(e.target.value))}
                  className="min-w-0 rounded-xl border border-slate-200/90 bg-linear-to-b from-white to-slate-50/70 p-2.5 text-slate-900 shadow-md focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 xl:flex-1 xl:min-w-0 dark:border-teal-700/80 dark:from-[#0b4555] dark:to-[#083846] dark:text-slate-50 dark:scheme-dark dark:focus:border-emerald-400"
                  onClick={(e) => e.stopPropagation()}
                >
                  {krantiOptions.map((opt, i) => (
                    <option
                      key={i}
                      value={opt.value}
                      className="bg-white text-slate-900 dark:bg-[#083846] dark:text-slate-50"
                    >
                      {opt.label}
                    </option>
                  ))}
                </select>

                <select
                  value={owner.til}
                  onChange={(e) => onOwnerChange(index, "til", Number(e.target.value))}
                  className="min-w-0 rounded-xl border border-slate-200/90 bg-linear-to-b from-white to-slate-50/70 p-2.5 text-slate-900 shadow-md focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 xl:flex-1 xl:min-w-0 dark:border-teal-700/80 dark:from-[#0b4555] dark:to-[#083846] dark:text-slate-50 dark:scheme-dark dark:focus:border-emerald-400"
                  onClick={(e) => e.stopPropagation()}
                >
                  {tilOptions.map((opt, i) => (
                    <option
                      key={i}
                      value={opt.value}
                      className="bg-white text-slate-900 dark:bg-[#083846] dark:text-slate-50"
                    >
                      {opt.label}
                    </option>
                  ))}
                </select>

                <div className="flex items-center justify-between gap-1.5 md:col-span-2 lg:col-span-3 xl:w-fit xl:shrink-0 xl:justify-start">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      resetOwner(index);
                    }}
                    disabled={calculateShareRatio(owner) === 0}
                    className="flex items-center justify-center gap-1 rounded-xl border border-amber-300/70 bg-linear-to-b from-amber-400 to-amber-600 px-3 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:from-amber-400 hover:to-amber-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-amber-300/25"
                    title="অংশ রিসেট করুন"
                  >
                    <RotateCcw size={15} /> <span className="hidden sm:inline">রিসেট</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(index, owner.name || `মালিক ${toBengaliNumber(index + 1)}`);
                    }}
                    className="flex items-center justify-center gap-1 rounded-xl border border-red-400/70 bg-linear-to-b from-red-500 to-red-700 px-3 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:from-red-500 hover:to-red-800 dark:border-red-400/25"
                  >
                    <Trash2 size={15} /> <span className="hidden sm:inline">মুছুন</span>
                  </button>
                </div>
              </div>

              <div className="mt-2.5 flex min-w-0 flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3 sm:gap-y-2">
                  <label
                    className={`inline-flex w-fit max-w-full min-w-0 cursor-pointer select-none items-center gap-2 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold shadow-2xs transition ${
                      selectedIndexes.has(index)
                        ? "border-red-400 bg-linear-to-r from-red-50 to-rose-50 text-red-800 dark:border-red-500/70 dark:from-red-950/60 dark:to-rose-950/50 dark:text-red-300"
                        : "border-slate-200/90 bg-white/85 text-slate-700 hover:border-emerald-300 dark:border-teal-700/80 dark:bg-[#0b4251]/70 dark:text-slate-200 dark:hover:border-teal-500/70"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedIndexes.has(index)}
                      onChange={() => toggleOwnerSelection(index)}
                      onClick={(event) => event.stopPropagation()}
                      className="h-4 w-4 shrink-0 cursor-pointer rounded accent-red-600"
                    />
                    <span className="min-w-0">মালিক সিলেক্ট করুন</span>
                  </label>

                  <label
                    className={`print-hide inline-flex w-fit max-w-full min-w-0 cursor-pointer select-none items-center gap-2 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold shadow-2xs transition ${
                      owner.mutated
                        ? "border-orange-400 bg-linear-to-r from-orange-50 to-amber-50 text-orange-800 dark:border-orange-500/70 dark:from-orange-950/60 dark:to-amber-950/50 dark:text-orange-300"
                        : "border-slate-200/90 bg-white/85 text-slate-700 hover:border-emerald-300 dark:border-teal-700/80 dark:bg-[#0b4251]/70 dark:text-slate-200 dark:hover:border-teal-500/70"
                    }`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="checkbox"
                      checked={!!owner.mutated}
                      onChange={(e) => onOwnerChange(index, "mutated", e.target.checked)}
                      onClick={(e) => e.stopPropagation()}
                      className="h-4 w-4 shrink-0 cursor-pointer rounded accent-orange-600"
                    />
                    <span className="min-w-0">নামজারি হয়েছে</span>
                  </label>

                  <label
                    className={`print-hide inline-flex w-fit max-w-full min-w-0 cursor-pointer select-none items-center gap-2 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold shadow-2xs transition ${
                      owner.deceased
                        ? "border-violet-400 bg-linear-to-r from-violet-50 to-indigo-50 text-violet-800 dark:border-violet-500/70 dark:from-violet-950/60 dark:to-indigo-950/50 dark:text-violet-300"
                        : "border-slate-200/90 bg-white/85 text-slate-700 hover:border-emerald-300 dark:border-teal-700/80 dark:bg-[#0b4251]/70 dark:text-slate-200 dark:hover:border-teal-500/70"
                    }`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="checkbox"
                      checked={!!owner.deceased}
                      onChange={(e) => onOwnerChange(index, "deceased", e.target.checked)}
                      onClick={(e) => e.stopPropagation()}
                      className="h-4 w-4 shrink-0 cursor-pointer rounded accent-violet-600"
                    />
                    <span className="min-w-0">মৃত মালিক (ওয়ারিশ)</span>
                  </label>

                  <label
                    className={`print-hide inline-flex w-fit max-w-full min-w-0 cursor-pointer select-none items-center gap-2 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold shadow-2xs transition ${
                      owner.noPossession
                        ? "border-sky-400 bg-linear-to-r from-sky-50 to-cyan-50 text-sky-800 dark:border-sky-500/70 dark:from-sky-950/60 dark:to-cyan-950/50 dark:text-sky-300"
                        : "border-slate-200/90 bg-white/85 text-slate-700 hover:border-emerald-300 dark:border-teal-700/80 dark:bg-[#0b4251]/70 dark:text-slate-200 dark:hover:border-teal-500/70"
                    }`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="checkbox"
                      checked={!!owner.noPossession}
                      onChange={(e) => onOwnerChange(index, "noPossession", e.target.checked)}
                      onClick={(e) => e.stopPropagation()}
                      className="h-4 w-4 shrink-0 cursor-pointer rounded accent-sky-600"
                    />
                    <span className="min-w-0">দখল নেই</span>
                  </label>
                </div>
              </div>

              {/* ─── ওয়ারিশ এডিটর (মৃত মালিকের জন্য) ─── */}
              {owner.deceased && (
                <div className="print-hide mt-2.5 min-w-0 overflow-x-clip rounded-xl border border-teal-200/90 bg-linear-to-br from-white/95 via-teal-50/75 to-emerald-50/75 p-3 shadow-inner ring-1 ring-inset ring-white/75 dark:border-teal-700/80 dark:from-[#0f3b4d] dark:via-[#0d3544] dark:to-[#0a2d3a] dark:ring-teal-400/10">
                  <div className="mb-2.5 flex min-w-0 flex-col gap-2 border-b border-teal-200/70 pb-2 sm:flex-row sm:items-center sm:justify-between dark:border-teal-700/60">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-teal-300/80 bg-linear-to-b from-teal-500 to-emerald-700 text-white shadow-2xs dark:border-teal-400/35 dark:from-teal-500 dark:to-teal-800">
                        <UserGroup size={14} strokeWidth={2.2} aria-hidden="true" />
                      </span>
                      <span className="truncate text-sm font-bold text-teal-950 dark:text-teal-100">
                        ওয়ারিশ তালিকা
                      </span>
                      {owner.heirs && owner.heirs.length > 0 && (
                        <span className="inline-flex shrink-0 items-center rounded-full border border-teal-300/80 bg-teal-100/80 px-2 py-0.5 text-[11px] font-semibold text-teal-900 dark:border-teal-600/60 dark:bg-teal-900/70 dark:text-teal-200">
                          {toBengaliNumber(owner.heirs.length)} জন
                        </span>
                      )}
                    </div>

                    <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
                      <HeirTemplateDropdown onApply={(heirs) => onApplyHeirTemplate(index, heirs)} />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAddHeir(index);
                        }}
                        className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-teal-500/30 bg-linear-to-b from-teal-600 to-teal-800 px-3 py-2 text-xs font-semibold text-white shadow-xs transition hover:from-teal-500 hover:to-teal-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 sm:w-auto sm:shrink-0 dark:border-teal-400/30 dark:from-teal-500 dark:to-teal-700 dark:hover:from-teal-400 dark:hover:to-teal-600 dark:focus-visible:ring-teal-400"
                      >
                        <Plus size={14} strokeWidth={2.3} aria-hidden="true" />
                        <span>ওয়ারিশ যোগ করুন</span>
                      </button>
                    </div>
                  </div>

                  {(!owner.heirs || owner.heirs.length === 0) && (
                    <p className="py-1 text-xs text-slate-500 dark:text-teal-200/70">এখনো কোনো ওয়ারিশ যোগ করা হয়নি</p>
                  )}

                  {owner.heirs && owner.heirs.length > 0 && (
                    <HeirRows
                      ownerIndex={index}
                      owner={owner}
                      onHeirChange={onHeirChange}
                      onDeleteHeir={onDeleteHeir}
                    />
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Info message */}
      {owners.length > 1 && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-100">
          <GripVertical size={14} />
          <span>প্রয়োজনে মালিকদের টেনে ক্রম পরিবর্তন করুন</span>
        </div>
      )}

      <button
        onClick={onAdd}
        className="mt-3 flex w-full sm:w-auto items-center gap-2 rounded-lg bg-linear-to-r from-emerald-600 to-teal-600 px-4 py-2.5 font-semibold text-white shadow-md shadow-emerald-900/15 transition hover:from-emerald-300 hover:to-green-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white dark:border-emerald-300/35 dark:from-emerald-500 dark:to-emerald-700 dark:hover:from-emerald-400 dark:hover:to-emerald-600"
      >
        <Plus size={18} /> নতুন মালিক যোগ করুন
      </button>

      <BulkAddOwnerModal show={showBulkAdd} onClose={() => setShowBulkAdd(false)} onAdd={onBulkAdd} />

      <ConfirmDialog
        open={pendingReset !== null}
        title="অংশ রিসেট করবেন?"
        message={`${owners[pendingReset ?? 0]?.name || `${toBengaliNumber((pendingReset ?? 0) + 1)} নং`} মালিক এর সব অংশ মুছে যাবে।`}
        confirmLabel="রিসেট করুন"
        destructive
        onConfirm={confirmResetOwner}
        onCancel={() => setPendingReset(null)}
      />
      <ConfirmDialog
        open={showDeleteAllConfirm}
        title="সব মালিক মুছে ফেলবেন?"
        message={`আপনি কি নিশ্চিত যে সবগুলো (${toBengaliNumber(owners.length)}টি) মালিক মুছে ফেলতে চান? এই কাজটি পূর্বাবস্থায় ফেরানো যাবে না।`}
        confirmLabel="সব মুছে ফেলুন"
        destructive
        onConfirm={() => {
          onDeleteAll();
          setShowDeleteAllConfirm(false);
          showToast("সব মালিক মুছে ফেলা হয়েছে", "info");
        }}
        onCancel={() => setShowDeleteAllConfirm(false)}
      />
      <ConfirmDialog
        open={showDeleteSelectedConfirm}
        title="সিলেক্ট করা মালিক মুছে ফেলবেন?"
        message={`আপনি কি নিশ্চিত যে সিলেক্ট করা ${toBengaliNumber(selectedIndexes.size)}টি মালিক মুছে ফেলতে চান?`}
        confirmLabel="সিলেক্ট করাগুলো মুছুন"
        destructive
        onConfirm={confirmDeleteSelected}
        onCancel={() => setShowDeleteSelectedConfirm(false)}
      />
    </div>
  );
};

// ─── ওয়ারিশ রো: নাম, সম্পর্ক, হিসাব করা অংশ (%) ───
const HeirRows = ({
  ownerIndex,
  owner,
  onHeirChange,
  onDeleteHeir,
}: {
  ownerIndex: number;
  owner: Owner;
  onHeirChange: (
    ownerIndex: number,
    heirId: string,
    field: "name" | "relation" | "mutated",
    value: string | boolean,
  ) => void;
  onDeleteHeir: (ownerIndex: number, heirId: string) => void;
}) => {
  const heirs = owner.heirs ?? [];
  const heirShares = computeHeirShares(heirs);
  const ownerRatio = calculateShareRatio(owner);

  return (
    <div className="min-w-0 space-y-2">
      {heirs.map((heir) => {
        const share = heirShares.shares[heir.id] ?? 0;
        const effShare = heirShares.effectiveShares[heir.id] ?? 0;
        const isMutated = !!heir.mutated;
        return (
          <div
            key={heir.id}
            className={`flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center ${isMutated ? "opacity-70" : ""}`}
          >
            <div className="flex min-w-0 gap-2 sm:flex-1">
              <input
                type="text"
                placeholder="ওয়ারিশের নাম"
                value={heir.name}
                onChange={(e) => onHeirChange(ownerIndex, heir.id, "name", e.target.value)}
                onClick={(e) => e.stopPropagation()}
                className="min-w-0 flex-1 rounded-lg shadow-sm border border-slate-200 bg-white p-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-teal-700 dark:bg-[#0b4251] dark:text-slate-50 dark:placeholder:text-slate-400"
              />
              <select
                value={heir.relation}
                onChange={(e) => onHeirChange(ownerIndex, heir.id, "relation", e.target.value)}
                onClick={(e) => e.stopPropagation()}
                className="w-24 min-w-0 shrink-0 rounded-lg shadow-sm border border-slate-200 bg-white p-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-teal-700 dark:bg-[#0b4251] dark:text-slate-50"
              >
                <option value="wife">স্ত্রী</option>
                <option value="husband">স্বামী</option>
                <option value="son">ছেলে</option>
                <option value="daughter">মেয়ে</option>
                <option value="brother">ভাই</option>
                <option value="sister">বোন</option>
              </select>
            </div>
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1 sm:flex-nowrap sm:justify-end">
              <label
                className="flex shrink-0 cursor-pointer select-none items-center gap-1 text-xs font-semibold print-hide"
                onClick={(e) => e.stopPropagation()}
              >
                <input
                  type="checkbox"
                  checked={isMutated}
                  onChange={(e) => onHeirChange(ownerIndex, heir.id, "mutated", e.target.checked)}
                  onClick={(e) => e.stopPropagation()}
                  className="w-3.5 h-3.5 rounded accent-orange-600 cursor-pointer"
                />
                <span
                  className={isMutated ? "text-orange-700 dark:text-orange-400" : "text-gray-500 dark:text-gray-400"}
                >
                  নামজারি
                </span>
              </label>
              <span
                className={`w-28 shrink-0 whitespace-nowrap text-right text-xs font-semibold ${
                  isMutated ? "text-gray-400 line-through" : "text-teal-800 dark:text-teal-200"
                }`}
              >
                {heirShares.hasMutated && !isMutated ? (
                  <>
                    {toBengaliNumber((effShare * 100).toFixed(2))}%
                    <span className="block text-[10px] text-gray-500 dark:text-gray-400">
                      (মূল {toBengaliNumber((share * 100).toFixed(2))}%)
                    </span>
                  </>
                ) : (
                  <>
                    {toBengaliNumber((share * 100).toFixed(2))}%
                    <span className="block text-[10px] text-gray-500 dark:text-gray-400">
                      ({toBengaliNumber((share * ownerRatio * 100).toFixed(2))}% মালিকানা)
                    </span>
                  </>
                )}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteHeir(ownerIndex, heir.id);
                }}
                className="ml-auto shrink-0 p-1 text-red-600 hover:text-red-800"
                title="ওয়ারিশ মুছুন"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        );
      })}
      {heirShares.unallocated > 0.001 && (
        <p className="text-xs text-amber-700 dark:text-amber-400">
          ⚠ অবশিষ্ট {toBengaliNumber((heirShares.unallocated * 100).toFixed(2))}% অংশ জটিল উত্তরাধিকার নীতির কারণে
          স্বয়ংক্রিয়ভাবে হিসাব করা হয়নি।
        </p>
      )}
    </div>
  );
};
