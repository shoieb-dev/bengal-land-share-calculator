import { useEffect, useRef, useState } from "react";
import { anaOptions, gondaOptions, koraOptions, krantiOptions, tilOptions } from "@/lib/constants/options";
import { Heir, Owner } from "@/lib/types";
import { toBengaliNumber } from "@/lib/conversions/numberConversion";
import { Copy, EllipsisVertical, GripVertical, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useDragAndDrop } from "@/hooks/useDragAndDrop";
import { showToast } from "@/lib/utils/toast";
import { computeHeirShares } from "@/lib/utils/heirShare";
import { calculateShareRatio } from "@/lib/utils/validation";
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

    const ownerName = owners[pendingReset].name || `মালিক #${pendingReset + 1}`;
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
    <div className="bg-linear-to-br from-green-50 to-emerald-100 dark:from-green-900 dark:to-emerald-900 p-4 md:p-5 rounded-lg shadow-lg mb-6 border border-green-200 dark:border-green-700 overflow-x-clip">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <h3 className="font-bold text-lg text-green-800 dark:text-green-200 flex items-center">
          <span className="bg-green-600 dark:bg-green-700 text-white rounded-full w-8 h-8 flex items-center justify-center mr-2 text-sm">
            ১
          </span>
          মালিকের তালিকা
        </h3>

        <div className="flex gap-2 flex-wrap items-center">
          <OwnerPresetControls owners={owners} />

          <button
            onClick={() => setShowBulkAdd(true)}
            className="bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700 transition flex items-center gap-1 text-sm"
          >
            <Copy size={16} /> একাধিক যোগ
          </button>

          {selectedIndexes.size > 0 && (
            <button
              onClick={() => setShowDeleteSelectedConfirm(true)}
              className="bg-red-600 text-white px-3 py-1 rounded hover:bg-red-700 transition flex items-center gap-1 text-sm"
              title="সিলেক্ট করা মালিক মুছে ফেলুন"
            >
              <Trash2 size={16} /> সিলেক্ট করাগুলো মুছুন
              {` (${toBengaliNumber(selectedIndexes.size)})`}
            </button>
          )}

          {(owners.length > 0 ||
            (owners.length > 1 && owners[0] && calculateShareRatio(owners[0]) > 0)) && (
            <div ref={ownerActionsMenuRef} className="relative flex items-center">
              <button
                type="button"
                onClick={() => setShowOwnerActionsMenu((previous) => !previous)}
                className="inline-flex h-8 w-8 items-center justify-center rounded bg-gray-700 text-white transition hover:bg-gray-600 dark:bg-gray-600 dark:hover:bg-gray-500"
                aria-label="মালিকের আরও অ্যাকশন"
                aria-haspopup="menu"
                aria-expanded={showOwnerActionsMenu}
              >
                <EllipsisVertical size={18} />
              </button>

              {showOwnerActionsMenu && (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-50 mt-1.5 min-w-64 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-md border border-gray-200 bg-white py-1 shadow-xl dark:border-gray-600 dark:bg-gray-800"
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
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-gray-800 transition hover:bg-gray-100 dark:text-gray-100 dark:hover:bg-gray-700"
                    >
                      <Copy size={14} />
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
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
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
          <label className="flex items-center gap-2 w-fit cursor-pointer select-none text-sm font-semibold text-green-800 dark:text-green-200">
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
              className={`bg-white dark:bg-gray-800 p-3 md:p-4 rounded-lg shadow-sm border transition-all ${
                draggedIndex === index
                  ? "border-green-500 opacity-50 scale-95"
                  : dragOverIndex === index
                    ? "border-green-400 border-dashed scale-105"
                    : "border-gray-200 dark:border-gray-700"
              } cursor-move`}
            >
              <div className="mb-2 flex min-w-0 flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <OwnerPresetDropdown onApply={(presetOwners) => onApplyOwnerPreset(index, presetOwners)} />

                  {index > 0 && (
                    <button
                      onClick={() => copyFromAbove(index)}
                      className="flex min-w-0 items-center gap-1 rounded bg-purple-600 px-3 py-1 text-sm text-white transition hover:bg-purple-700"
                      title="উপরের মালিকের অংশ কপি করুন"
                    >
                      <Copy size={14} className="shrink-0" /> উপরের মালিকের অংশ কপি করুন
                    </button>
                  )}
                </div>
                <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2">
                  <span className="inline-flex max-w-full items-center rounded-md border border-green-300 bg-green-50 px-2.5 py-1 text-sm font-semibold text-green-800 dark:border-green-600 dark:bg-green-950/40 dark:text-green-200">
                    মালিকানা: {toBengaliNumber((calculateShareRatio(owner) * 100).toFixed(2))}%
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-8 gap-2 md:gap-3 items-center">
                {/* Drag Handle */}
                {/* <div className="flex items-center justify-center cursor-grab active:cursor-grabbing">
                  <GripVertical size={20} className="text-gray-500" />
                </div> */}

                <input
                  type="text"
                  placeholder="মালিকের নাম"
                  value={owner.name}
                  onChange={(e) => onOwnerChange(index, "name", e.target.value)}
                  className="bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-green-500 xl:col-span-2 placeholder:text-gray-400 dark:placeholder:text-gray-400"
                  onClick={(e) => e.stopPropagation()}
                />

                <select
                  value={owner.ana}
                  onChange={(e) => onOwnerChange(index, "ana", Number(e.target.value))}
                  className="bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-green-500"
                  onClick={(e) => e.stopPropagation()}
                >
                  {anaOptions.map((opt, i) => (
                    <option key={i} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <select
                  value={owner.gonda}
                  onChange={(e) => onOwnerChange(index, "gonda", Number(e.target.value))}
                  className="bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-green-500"
                  onClick={(e) => e.stopPropagation()}
                >
                  {gondaOptions.map((opt, i) => (
                    <option key={i} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <select
                  value={owner.kora}
                  onChange={(e) => onOwnerChange(index, "kora", Number(e.target.value))}
                  className="bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-green-500"
                  onClick={(e) => e.stopPropagation()}
                >
                  {koraOptions.map((opt, i) => (
                    <option key={i} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <select
                  value={owner.kranti}
                  onChange={(e) => onOwnerChange(index, "kranti", Number(e.target.value))}
                  className="bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-green-500"
                  onClick={(e) => e.stopPropagation()}
                >
                  {krantiOptions.map((opt, i) => (
                    <option key={i} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <select
                  value={owner.til}
                  onChange={(e) => onOwnerChange(index, "til", Number(e.target.value))}
                  className="bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-green-500"
                  onClick={(e) => e.stopPropagation()}
                >
                  {tilOptions.map((opt, i) => (
                    <option key={i} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <div className="md:col-span-2 lg:col-span-3 xl:col-span-1 flex items-center justify-between gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      resetOwner(index);
                    }}
                    disabled={calculateShareRatio(owner) === 0}
                    className="bg-yellow-600 text-white p-2 rounded hover:bg-yellow-700 transition flex items-center justify-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
                    title="অংশ রিসেট করুন"
                  >
                    <RotateCcw size={16} /> <span className="hidden sm:inline">রিসেট</span>
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(index, owner.name || `মালিক ${toBengaliNumber(index + 1)}`);
                    }}
                    className="bg-red-600 text-white p-2 rounded hover:bg-red-700 transition flex items-center justify-center gap-1"
                  >
                    <Trash2 size={16} /> <span className="hidden sm:inline">মুছুন</span>
                  </button>
                </div>
              </div>

              <div className="mt-2 flex min-w-0 flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-2">
                  <label
                    className={`inline-flex w-fit max-w-full min-w-0 cursor-pointer select-none items-center gap-2 whitespace-nowrap rounded-full border px-2 py-1 text-xs font-semibold transition ${
                      selectedIndexes.has(index)
                        ? "border-red-500 bg-red-50 text-red-800 dark:border-red-500/70 dark:bg-red-950/30 dark:text-red-300"
                        : "border-gray-300 bg-white/70 text-gray-700 dark:border-gray-600 dark:bg-gray-800/40 dark:text-gray-200"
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
                    className={`inline-flex w-fit max-w-full min-w-0 cursor-pointer select-none items-center gap-2 whitespace-nowrap rounded-full border px-2 py-1 text-xs font-semibold transition print-hide ${
                      owner.mutated
                        ? "border-orange-500 bg-orange-50 text-orange-800 dark:border-orange-500/70 dark:bg-orange-950/30 dark:text-orange-300"
                        : "border-gray-300 bg-white/70 text-gray-700 dark:border-gray-600 dark:bg-gray-800/40 dark:text-gray-200"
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
                    className={`inline-flex w-fit max-w-full min-w-0 cursor-pointer select-none items-center gap-2 whitespace-nowrap rounded-full border px-2 py-1 text-xs font-semibold transition print-hide ${
                      owner.deceased
                        ? "border-violet-500 bg-violet-50 text-violet-800 dark:border-violet-500/70 dark:bg-violet-950/30 dark:text-violet-300"
                        : "border-gray-300 bg-white/70 text-gray-700 dark:border-gray-600 dark:bg-gray-800/40 dark:text-gray-200"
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
                </div>
                <span className="shrink-0 self-end text-xs text-gray-500 dark:text-gray-400">
                  ক্রম: {toBengaliNumber(index + 1)}
                </span>
              </div>
              {/* ─── ওয়ারিশ এডিটর (মৃত মালিকের জন্য) ─── */}
              {owner.deceased && (
                <div className="mt-2 min-w-0 overflow-x-clip p-3 bg-violet-50 dark:bg-violet-900/30 rounded border border-violet-200 dark:border-violet-700 print-hide">
                  <div className="mb-2 flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-sm font-semibold text-violet-800 dark:text-violet-200">ওয়ারিশ তালিকা</span>
                    <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
                      <HeirTemplateDropdown onApply={(heirs) => onApplyHeirTemplate(index, heirs)} />
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onAddHeir(index);
                        }}
                        className="flex w-full items-center justify-center gap-1 rounded bg-violet-600 px-3 py-1 text-xs text-white transition hover:bg-violet-700 sm:w-auto sm:shrink-0"
                      >
                        <Plus size={14} /> ওয়ারিশ যোগ করুন
                      </button>
                    </div>
                  </div>

                  {(!owner.heirs || owner.heirs.length === 0) && (
                    <p className="text-xs text-gray-500 dark:text-gray-400">এখনো কোনো ওয়ারিশ যোগ করা হয়নি</p>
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
        <div className="mt-3 p-2 bg-green-100 dark:bg-green-700 dark:bg-opacity-30 rounded text-xs text-green-800 dark:text-green-100 flex items-center gap-2">
          <GripVertical size={14} />
          <span>প্রয়োজনে মালিকদের টেনে ক্রম পরিবর্তন করুন</span>
        </div>
      )}

      <button
        onClick={onAdd}
        className="bg-green-600 text-white px-4 py-2 rounded mt-3 hover:bg-green-700 transition flex items-center gap-2 shadow w-full sm:w-auto"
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
                className="min-w-0 flex-1 rounded border border-gray-300 bg-white p-2 text-sm text-gray-900 placeholder:text-gray-400 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 dark:placeholder:text-gray-400"
              />
              <select
                value={heir.relation}
                onChange={(e) => onHeirChange(ownerIndex, heir.id, "relation", e.target.value)}
                onClick={(e) => e.stopPropagation()}
                className="w-24 min-w-0 shrink-0 rounded border border-gray-300 bg-white p-2 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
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
                  isMutated ? "text-gray-400 line-through" : "text-violet-700 dark:text-violet-300"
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
