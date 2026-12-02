import { useEffect, useState } from "react";
import { Trash2, Plus, Copy, Tag, Zap, GripVertical, XCircle, RotateCcw } from "lucide-react";
import BulkAddDagModal from "../modals/BulkAddDagModal";
import { anaOptions, gondaOptions, koraOptions, krantiOptions, tilOptions } from "@/lib/constants/options";
import { Dag, DagGongAllocation, Owner } from "@/lib/types";
import { toBengaliNumber } from "@/lib/conversions/numberConversion";
import { useDragAndDrop } from "@/hooks/useDragAndDrop";
import { INPUT_BASE } from "./formStyles";

const landTypes = [
  "নাল",
  "কৃষি",
  "বাড়ি",
  "ভিটি",
  "পুকুর",
  "পুকুরপাড়",
  "বাঁশঝাড়",
  "খাই",
  "খিলা",
  "ডোবা",
  "লায়েক পতিত",
  "পাউন্ডি",
  "কবরস্থান",
  "মসজিদ",
  "মন্দির",
  "বাগান",
  "সুপারিবাগান",
  "দোকান",
  "খাল",
  "পথ",
];

type GongShareField = "ana" | "gonda" | "kora" | "kranti" | "til";

const gongShareFields: {
  key: GongShareField;
  label: string;
  options: { label: string; value: number }[];
}[] = [
  { key: "ana", label: "আনা", options: anaOptions },
  { key: "gonda", label: "গন্ডা", options: gondaOptions },
  { key: "kora", label: "কড়া", options: koraOptions },
  { key: "kranti", label: "ক্রান্তি", options: krantiOptions },
  { key: "til", label: "তিল", options: tilOptions },
];

interface DagGongFieldsProps {
  allocation: DagGongAllocation;
  previousAllocation?: DagGongAllocation;
  owners: Owner[];
  entryNumber: number;
  onChange: (allocation: DagGongAllocation) => void;
  onRemove: () => void;
  canRemove: boolean;
}

function DagGongFields({
  allocation,
  previousAllocation,
  owners,
  entryNumber,
  onChange,
  onRemove,
  canRemove,
}: DagGongFieldsProps) {
  const toggleOwner = (ownerName: string, checked: boolean) => {
    const ownerNames = checked
      ? [...new Set([...allocation.ownerNames, ownerName])]
      : allocation.ownerNames.filter((name) => name !== ownerName);
    onChange({ ...allocation, ownerNames });
  };

  const updateShare = (field: GongShareField, value: string) => {
    onChange({
      ...allocation,
      [field]: value === "" ? undefined : Number(value),
    });
  };

  const copyPreviousShare = () => {
    if (!previousAllocation) return;
    onChange({
      ...allocation,
      ana: previousAllocation.ana,
      gonda: previousAllocation.gonda,
      kora: previousAllocation.kora,
      kranti: previousAllocation.kranti,
      til: previousAllocation.til,
    });
  };

  const resetShare = () => {
    onChange({
      ...allocation,
      ana: undefined,
      gonda: undefined,
      kora: undefined,
      kranti: undefined,
      til: undefined,
    });
  };

  return (
    <div className="mt-3 space-y-3 rounded-md border border-indigo-200 bg-indigo-50 p-3 dark:border-indigo-800 dark:bg-indigo-950/30">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-bold text-indigo-900 dark:text-indigo-100">
          গং/হিস্যা এন্ট্রি {toBengaliNumber(entryNumber)}
        </p>

        {canRemove && (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onRemove();
            }}
            className="flex items-center gap-1 rounded bg-red-600 px-2 py-1 text-xs text-white transition hover:bg-red-700"
          >
            <Trash2 size={13} /> রিমুভ
          </button>
        )}
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-indigo-900 dark:text-indigo-100">
          গং-এর মালিক নির্বাচন করুন
        </legend>
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {owners.map((owner, index) => (
            <label
              key={`${owner.name}-${index}`}
              className="flex items-center gap-2 rounded border border-indigo-100 bg-white px-2 py-1.5 text-sm dark:border-indigo-900 dark:bg-gray-800"
            >
              <input
                type="checkbox"
                checked={allocation.ownerNames.includes(owner.name)}
                disabled={!owner.name.trim()}
                onChange={(event) => toggleOwner(owner.name, event.target.checked)}
                onClick={(event) => event.stopPropagation()}
                className="h-4 w-4 accent-indigo-600"
              />
              <span>{owner.name || `মালিক ${toBengaliNumber(index + 1)}`}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 my-4">
          <p className="text-sm font-semibold text-indigo-900 dark:text-indigo-100">দাগের নির্দিষ্ট হিস্যা (ঐচ্ছিক)</p>
          <div className="flex flex-wrap items-center gap-2">
            {previousAllocation && (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  copyPreviousShare();
                }}
                className="flex items-center gap-1 rounded bg-purple-600 px-2 py-1 text-xs text-white transition hover:bg-purple-700"
                title="উপরের এন্ট্রির অংশ কপি করুন"
              >
                <Copy size={13} /> উপরের এন্ট্রির অংশ কপি করুন
              </button>
            )}
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                resetShare();
              }}
              className="flex items-center justify-center gap-1 rounded bg-yellow-600 px-2 py-1 text-xs text-white transition hover:bg-yellow-700"
              title="এই এন্ট্রির হিস্যা খালি করুন"
            >
              <RotateCcw size={13} /> রিসেট
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {gongShareFields.map(({ key, label, options }) => (
            <label key={key} className="text-xs text-gray-700 dark:text-gray-300">
              <span className="mb-1 block">{label}</span>
              <select
                aria-label={`গং হিস্যার ${label}`}
                value={allocation[key] ?? ""}
                onChange={(event) => updateShare(key, event.target.value)}
                onClick={(event) => event.stopPropagation()}
                className={INPUT_BASE}
              >
                <option value="">খালি</option>
                {options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">
          ১৬ আনা ওই দাগের পুরো জমি। পাঁচটি ঘর খালি রাখলে নির্বাচিত মালিকেরা পুরো দাগ পাবেন; হিস্যা দিলে বাকি জমি
          সাধারণ/এজমালী বণ্টনে যাবে।
        </p>
      </div>
    </div>
  );
}

interface DagFormProps {
  dags: Dag[];
  owners: Owner[];
  onDagChange: (index: number, field: "name" | "land" | "landType", value: string | number) => void;
  onGongChange: (index: number, allocations: DagGongAllocation[] | undefined) => void;
  onDelete: (index: number, name: string) => void;
  onAdd: () => void;
  onBulkAdd: (newDags: Dag[]) => void;
  onReorder: (newDags: Dag[]) => void;
  onDeleteAll: () => void;
}

export default function DagForm({
  dags,
  owners,
  onDagChange,
  onGongChange,
  onDelete,
  onAdd,
  onBulkAdd,
  onReorder,
  onDeleteAll,
}: DagFormProps) {
  const [showQuickFill, setShowQuickFill] = useState(false);
  const [quickFillAmount, setQuickFillAmount] = useState("");
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [showBulkAdd, setShowBulkAdd] = useState(false);
  const [showDeleteAllConfirm, setShowDeleteAllConfirm] = useState(false);

  const {
    draggedIndex,
    dragOverIndex,
    handleDragStart,
    handleDragEnter,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    handleDragEnd,
  } = useDragAndDrop(dags, onReorder);

  useEffect(() => {
    if (!notice) return;

    const timer = window.setTimeout(() => setNotice(null), 2500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // Copy land amount from previous dag
  const copyLandFromAbove = (index: number) => {
    if (index === 0) return; // Can't copy if first dag

    const previousDag = dags[index - 1];
    if (previousDag && previousDag.land > 0) {
      onDagChange(index, "land", previousDag.land);
    }
  };

  const copyLandTypeFromAbove = (index: number) => {
    if (index === 0) return;

    onDagChange(index, "landType", dags[index - 1].landType || "");
  };

  const handleQuickFill = () => {
    if (!quickFillAmount || Number.isNaN(Number(quickFillAmount)) || Number(quickFillAmount) <= 0) {
      setNotice({ tone: "error", text: "সঠিক পরিমাণ লিখুন। ০ বা খালি মান গ্রহণযোগ্য নয়।" });
      return;
    }

    const amount = parseFloat(quickFillAmount);
    dags.forEach((_, index) => {
      onDagChange(index, "land", amount);
    });

    setNotice({ tone: "success", text: `${toBengaliNumber(String(amount))} শতক পরিমাণ সব দাগে প্রয়োগ করা হয়েছে।` });
    setShowQuickFill(false);
    setQuickFillAmount("");
  };

  const handleCopyFromFirst = () => {
    if (dags.length === 0 || dags[0].land <= 0) {
      setNotice({ tone: "error", text: "প্রথম দাগে জমির পরিমাণ লিখুন, তারপর কপি করুন।" });
      return;
    }

    const firstAmount = dags[0].land;
    dags.forEach((_, index) => {
      if (index > 0) {
        onDagChange(index, "land", firstAmount);
      }
    });

    setNotice({ tone: "success", text: "প্রথম দাগের পরিমাণ বাকি দাগে কপি করা হয়েছে।" });
  };

  const handleBulkAdd = (newDags: { name: string; land: number }[]) => {
    const dagsToAdd: Dag[] = newDags.map((dag) => ({
      name: dag.name,
      land: dag.land,
    }));
    onBulkAdd(dagsToAdd);
  };

  const handleDeleteAllClick = () => {
    if (dags.length === 0) return;
    setShowDeleteAllConfirm(true);
  };

  const confirmDeleteAll = () => {
    onDeleteAll();
    setShowDeleteAllConfirm(false);
  };

  return (
    <div className="bg-linear-to-br from-blue-50 to-sky-100 dark:from-blue-900 dark:to-sky-900 p-4 md:p-5 rounded-lg shadow-lg mb-6 border border-blue-200 dark:border-blue-700">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <h3 className="font-bold text-lg text-blue-800 dark:text-blue-200 flex items-center">
          <span className="bg-blue-600 dark:bg-blue-700 text-white rounded-full w-8 h-8 flex items-center justify-center mr-2 text-sm">
            ২
          </span>
          দাগের তালিকা
        </h3>

        {notice && (
          <div
            className={`w-full rounded-md border px-3 py-2 text-sm ${
              notice.tone === "error"
                ? "border-red-300 bg-red-100 text-red-800 dark:border-red-700 dark:bg-red-950/40 dark:text-red-200"
                : "border-green-300 bg-green-100 text-green-800 dark:border-green-700 dark:bg-green-950/40 dark:text-green-200"
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* Quick Action Buttons */}
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setShowBulkAdd(true)}
            className="bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700 transition flex items-center gap-1 text-sm"
          >
            <Copy size={16} /> একাধিক যোগ
          </button>

          {dags.length > 0 && (
            <>
              <button
                onClick={() => setShowQuickFill(!showQuickFill)}
                className="bg-yellow-600 text-white px-3 py-1 rounded hover:bg-yellow-700 transition flex items-center gap-1 text-sm"
                title="সব দাগে একই পরিমাণ"
              >
                <Zap size={16} /> দ্রুত পূরণ
              </button>
              <button
                onClick={handleDeleteAllClick}
                className="bg-red-700 text-white px-3 py-1 rounded hover:bg-red-800 transition flex items-center gap-1 text-sm"
                title="সব দাগ মুছে ফেলুন"
              >
                <XCircle size={16} /> সব মুছুন
              </button>
              {/* 
              {dags.length > 1 && dags[0].land > 0 && (
                <button
                  onClick={handleCopyFromFirst}
                  className="bg-purple-600 text-white px-3 py-1 rounded hover:bg-purple-700 transition flex items-center gap-1 text-sm"
                  title="প্রথম দাগের পরিমাণ কপি করুন"
                >
                  <Copy size={16} /> প্রথম থেকে কপি
                </button>
              )} */}
            </>
          )}
        </div>
      </div>

      {/* Quick Fill Input */}
      {showQuickFill && (
        <div className="bg-yellow-900 border border-yellow-700 p-3 rounded-lg mb-3">
          <label className="block text-yellow-200 text-sm mb-2">সব দাগে একই পরিমাণ জমি যোগ করুন (শতক)</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={quickFillAmount}
              onChange={(e) => setQuickFillAmount(e.target.value)}
              placeholder="যেমন: ১০০ বা ১০০.৫০"
              className="flex-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-yellow-500 placeholder:text-gray-400 dark:placeholder:text-gray-400"
              autoFocus
            />
            <button
              onClick={handleQuickFill}
              className="bg-yellow-600 text-white px-4 py-2 rounded hover:bg-yellow-700 transition"
            >
              প্রয়োগ করুন
            </button>
            <button
              onClick={() => {
                setShowQuickFill(false);
                setQuickFillAmount("");
              }}
              className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700 transition"
            >
              বাতিল
            </button>
          </div>
        </div>
      )}

      {dags.length === 0 ? (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          <p className="mb-2">কোনো দাগ যোগ করা হয়নি</p>
          <p className="text-sm">নিচের বাটনে ক্লিক করে দাগ যোগ করুন</p>
        </div>
      ) : (
        <div className="space-y-2">
          {dags.map((dag, index) => {
            const allocationsForDag =
              dag.gongEntries ?? dag.gongAllocations ?? (dag.gongAllocation ? [dag.gongAllocation] : []);
            const hasGongEntries = !!dag.gongEntries || !!dag.gongAllocations || !!dag.gongAllocation;

            return (
              <div
                key={index}
                draggable
                onDragStart={() => handleDragStart(index)}
                onDragEnter={() => handleDragEnter(index)}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, index)}
                onDragEnd={handleDragEnd}
                className={`bg-white dark:bg-gray-800 rounded-lg shadow-sm border transition-all ${
                  draggedIndex === index
                    ? "border-blue-500 opacity-50 scale-95"
                    : dragOverIndex === index
                      ? "border-blue-400 border-dashed scale-105"
                      : "border-gray-200 dark:border-gray-700"
                } cursor-move`}
              >
                <div className="flex flex-col items-stretch sm:flex-row sm:items-end gap-2 p-3">
                  {/* Drag Handle */}
                  <div className="flex items-center justify-center cursor-grab active:cursor-grabbing sm:w-auto sm:h-[38px]">
                    <GripVertical size={20} className="text-gray-500" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <input
                      type="text"
                      placeholder="দাগ নং"
                      value={dag.name}
                      onChange={(e) => onDagChange(index, "name", e.target.value)}
                      className={INPUT_BASE}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                  <div className="flex flex-1 min-w-0 items-center gap-1">
                    {index > 0 && (
                      <button
                        onClick={() => copyLandTypeFromAbove(index)}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-emerald-300 bg-emerald-50 text-emerald-700 transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-100 hover:shadow-sm active:translate-y-0 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-900"
                        title={`উপরের দাগের জমির রকম কপি করুন (${dags[index - 1].landType || "—"})`}
                        aria-label={`উপরের দাগের জমির রকম কপি করুন (${dags[index - 1].landType || "খালি"})`}
                      >
                        <Tag size={14} />
                      </button>
                    )}
                    <select
                      aria-label="জমির রকম"
                      value={dag.landType || ""}
                      onChange={(e) => onDagChange(index, "landType", e.target.value)}
                      className={`${INPUT_BASE} min-w-0`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <option value="">জমির রকম</option>
                      {landTypes.map((landType) => (
                        <option key={landType} value={landType}>
                          {landType}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-1 min-w-0 items-center gap-1">
                    {index > 0 && (
                      <button
                        onClick={() => copyLandFromAbove(index)}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-purple-300 bg-purple-50 text-purple-700 transition-all duration-200 hover:-translate-y-0.5 hover:bg-purple-100 hover:shadow-sm active:translate-y-0 dark:border-purple-800 dark:bg-purple-950/40 dark:text-purple-200 dark:hover:bg-purple-900"
                        title={`উপরের দাগের পরিমাণ কপি করুন (${dags[index - 1].land || 0})`}
                        aria-label={`উপরের দাগের পরিমাণ কপি করুন (${dags[index - 1].land || 0})`}
                      >
                        <Copy size={14} />
                      </button>
                    )}
                    <input
                      type="text"
                      placeholder="জমি (শতক)"
                      value={dag.land || ""}
                      onChange={(e) => onDagChange(index, "land", e.target.value)}
                      className={`${INPUT_BASE} min-w-0`}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(index, dag.name || `দাগ ${toBengaliNumber(index + 1)}`);
                    }}
                    className="bg-red-600 text-white px-3 py-2 h-[38px] rounded hover:bg-red-700 transition flex items-center justify-center gap-1"
                  >
                    <Trash2 size={16} /> <span className="hidden sm:inline">মুছুন</span>
                  </button>
                </div>
                <div className="px-3 pb-3">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <label className="flex w-fit items-center gap-2 text-sm font-medium text-indigo-900 dark:text-indigo-100">
                      <input
                        type="checkbox"
                        checked={hasGongEntries}
                        onChange={(event) =>
                          onGongChange(
                            index,
                            event.target.checked
                              ? hasGongEntries
                                ? allocationsForDag
                                : [{ ownerNames: [] }]
                              : undefined,
                          )
                        }
                        onClick={(event) => event.stopPropagation()}
                        className="h-4 w-4 accent-indigo-600"
                      />
                      মন্তব্য / গং হিস্যা আছে
                    </label>
                    <span className="text-xs text-gray-500 dark:text-gray-500">
                      দাগ ক্রম: {toBengaliNumber(index + 1)}
                    </span>
                  </div>

                  {hasGongEntries && (
                    <div className="space-y-2">
                      {allocationsForDag.map((allocation, entryIndex) => (
                        <DagGongFields
                          key={entryIndex}
                          allocation={allocation}
                          previousAllocation={entryIndex > 0 ? allocationsForDag[entryIndex - 1] : undefined}
                          owners={owners}
                          entryNumber={entryIndex + 1}
                          canRemove={allocationsForDag.length > 1}
                          onChange={(nextAllocation) => {
                            const allocations = [...allocationsForDag];
                            allocations[entryIndex] = nextAllocation;
                            onGongChange(index, allocations);
                          }}
                          onRemove={() => {
                            const allocations = allocationsForDag.filter((_, i) => i !== entryIndex);
                            onGongChange(index, allocations.length > 0 ? allocations : undefined);
                          }}
                        />
                      ))}
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          onGongChange(index, [...allocationsForDag, { ownerNames: [] }]);
                        }}
                        className="mt-2 flex items-center gap-1 rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                      >
                        <Plus size={16} /> আরেকটি গং/হিস্যা যোগ করুন
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Info message */}
      {dags.length > 1 && (
        <div className="mt-3 p-2 bg-blue-100 dark:bg-blue-700 dark:bg-opacity-30 rounded text-xs text-blue-800 dark:text-blue-100 flex items-center gap-2">
          <GripVertical size={14} />
          <span>টিপ: দাগ টেনে ক্রম পরিবর্তন করুন</span>
        </div>
      )}

      <button
        onClick={onAdd}
        className="bg-blue-600 text-white px-4 py-2 rounded mt-3 hover:bg-blue-700 transition flex items-center gap-2 shadow w-full sm:w-auto"
      >
        <Plus size={18} /> নতুন দাগ যোগ করুন
      </button>

      {/* Bulk Add Modal */}
      <BulkAddDagModal show={showBulkAdd} onClose={() => setShowBulkAdd(false)} onAdd={handleBulkAdd} />
      {showDeleteAllConfirm && (
        <div className="fixed inset-0 bg-black/50 bg-opacity-70 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-lg shadow-2xl max-w-md w-full p-6 border border-red-700">
            <div className="flex items-start mb-4">
              <div className="bg-red-900 rounded-full p-2 mr-3">
                <XCircle className="text-red-400" size={24} />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-gray-100 mb-2">সব দাগ মুছে ফেলবেন?</h3>
                <p className="text-gray-300">
                  আপনি কি নিশ্চিত যে সবগুলো ({toBengaliNumber(dags.length)}টি) দাগ মুছে ফেলতে চান?
                </p>
                <p className="text-sm text-gray-400 mt-2">এই কাজটি পূর্বাবস্থায় ফেরানো যাবে না।</p>
              </div>
            </div>

            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowDeleteAllConfirm(false)}
                className="px-4 py-2 bg-gray-700 text-gray-200 rounded hover:bg-gray-600 transition"
              >
                বাতিল
              </button>
              <button
                onClick={confirmDeleteAll}
                className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition flex items-center gap-1"
              >
                <Trash2 size={18} /> সব মুছে ফেলুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
