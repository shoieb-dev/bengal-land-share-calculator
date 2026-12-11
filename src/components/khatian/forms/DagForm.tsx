import { useEffect, useState } from "react";
import { Trash2, Plus, Copy, Tag, Zap, GripVertical, XCircle, RotateCcw, MapPin } from "lucide-react";
import BulkAddDagModal from "../modals/BulkAddDagModal";
import { anaOptions, gondaOptions, koraOptions, krantiOptions, tilOptions } from "@/lib/constants/options";
import { Dag, DagGongAllocation, Owner } from "@/lib/types";
import { toBengaliNumber } from "@/lib/conversions/numberConversion";
import { useDragAndDrop } from "@/hooks/useDragAndDrop";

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
    <div className="mt-3 space-y-3 rounded-xl border border-sky-200/80 bg-linear-to-br from-white via-sky-50/60 to-cyan-50/70 p-3 shadow-sm dark:border-blue-700/70 dark:from-[#0b3557] dark:via-[#082c4c] dark:to-[#063047]">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-bold text-sky-950 dark:text-sky-100">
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
        <legend className="mb-2 text-sm font-semibold text-sky-950 dark:text-sky-100">গং-এর মালিক নির্বাচন করুন</legend>
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {owners.map((owner, index) => (
            <label
              key={`${owner.name}-${index}`}
              className="flex items-center gap-2 rounded-xl border border-sky-200/80 bg-linear-to-b from-white to-sky-50/70 px-2 py-1.5 text-sm text-slate-800 shadow-xs dark:border-blue-600/70 dark:from-[#0d3d63] dark:to-[#0a304e] dark:text-slate-100"
            >
              <input
                type="checkbox"
                checked={allocation.ownerNames.includes(owner.name)}
                disabled={!owner.name.trim()}
                onChange={(event) => toggleOwner(owner.name, event.target.checked)}
                onClick={(event) => event.stopPropagation()}
                className="h-4 w-4 accent-blue-600"
              />
              <span>{owner.name || `মালিক ${toBengaliNumber(index + 1)}`}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 my-4">
          <p className="text-sm font-semibold text-sky-950 dark:text-sky-100">দাগের নির্দিষ্ট হিস্যা (ঐচ্ছিক)</p>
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
            <label key={key} className="text-xs font-medium text-slate-700 dark:text-slate-300">
              <span className="mb-1 block">{label}</span>
              <select
                aria-label={`গং হিস্যার ${label}`}
                value={allocation[key] ?? ""}
                onChange={(event) => updateShare(key, event.target.value)}
                onClick={(event) => event.stopPropagation()}
                className="w-full rounded-xl border border-slate-200/90 bg-linear-to-b from-white to-slate-50/70 p-2.5 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25 dark:scheme-dark dark:border-blue-600/80 dark:from-[#0d3d63] dark:to-[#0a304e] dark:text-slate-50"
              >
                <option value="" className="bg-white text-slate-900 dark:bg-[#0a304e] dark:text-slate-50">
                  খালি
                </option>
                {options.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                    className="bg-white text-slate-900 dark:bg-[#0a304e] dark:text-slate-50"
                  >
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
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
    <div className="mb-6 overflow-x-clip rounded-xl border border-sky-200/90 bg-linear-to-br from-white via-sky-50/70 to-blue-50/70 p-4 shadow-xl shadow-blue-950/10 md:p-5 dark:border-blue-700/70 dark:from-[#071f3d] dark:via-[#082a50] dark:to-[#063047] dark:shadow-black/25">
      <div className="-mx-4 -mt-4 mb-4 flex flex-wrap items-center justify-between gap-3 rounded-t-xl border-b border-sky-300/60 bg-linear-to-r from-sky-500 via-blue-500 to-cyan-400 px-4 py-3.5 text-white shadow-sm md:-mx-5 md:-mt-5 md:px-5 dark:border-blue-500/25 dark:from-[#014cae] dark:via-[#234979] dark:to-[#005880]">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-white/85 bg-linear-to-b from-sky-400 to-blue-700 text-white shadow-md shadow-blue-950/20 ring-2 ring-white/25 dark:border-sky-300/50 dark:from-blue-500 dark:to-blue-800 dark:ring-sky-300/20">
            <MapPin size={20} strokeWidth={2.2} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="text-lg font-bold leading-tight drop-shadow-xs">দাগের তালিকা</h3>
            <p className="mt-0.5 text-xs text-white/95 sm:text-sm">প্রতিটি দাগের জমির তথ্য দিন</p>
          </div>
        </div>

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
            className="flex items-center gap-1.5 rounded-lg border border-white/80 bg-linear-to-b from-violet-500 to-purple-700 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:from-violet-400 hover:to-purple-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white dark:border-violet-300/35 dark:from-violet-500 dark:to-purple-700"
          >
            <Copy size={16} /> একাধিক যোগ
          </button>

          {dags.length > 0 && (
            <>
              <button
                onClick={() => setShowQuickFill(!showQuickFill)}
                className="flex items-center gap-1.5 rounded-lg border border-amber-200/80 bg-linear-to-b from-amber-400 to-amber-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:from-amber-300 hover:to-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                title="সব দাগে একই পরিমাণ"
              >
                <Zap size={16} /> দ্রুত পূরণ
              </button>
              <button
                onClick={handleDeleteAllClick}
                className="flex items-center gap-1.5 rounded-lg border border-white/50 bg-red-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white dark:border-red-400/30"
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
        <div className="mb-3 rounded-xl border border-amber-200/80 bg-linear-to-r from-amber-50 to-sky-50 p-3 shadow-sm dark:border-amber-500/25 dark:from-[#0b3557] dark:to-[#082c4c]">
          <label className="mb-2 block text-sm font-semibold text-amber-900 dark:text-amber-100">
            সব দাগে একই পরিমাণ জমি যোগ করুন (শতক)
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={quickFillAmount}
              onChange={(e) => setQuickFillAmount(e.target.value)}
              placeholder="যেমন: ১০০ বা ১০০.৫০"
              className="flex-1 rounded-xl border border-sky-200/90 bg-linear-to-b from-white to-sky-50/70 p-2.5 text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25 dark:scheme-dark dark:border-blue-600/80 dark:from-[#0d3d63] dark:to-[#0a304e] dark:text-slate-50 dark:placeholder:text-slate-400"
              autoFocus
            />
            <button
              onClick={handleQuickFill}
              className="rounded-lg border border-amber-300/70 bg-linear-to-b from-amber-500 to-amber-700 px-4 py-2 font-semibold text-white shadow-sm transition hover:from-amber-400 hover:to-amber-700"
            >
              প্রয়োগ করুন
            </button>
            <button
              onClick={() => {
                setShowQuickFill(false);
                setQuickFillAmount("");
              }}
              className="rounded-lg border border-slate-300/80 bg-linear-to-b from-white to-slate-100 px-4 py-2 font-semibold text-slate-700 shadow-sm transition hover:from-slate-100 hover:to-slate-200 dark:border-blue-700/70 dark:bg-linear-to-b dark:from-[#0d3d63] dark:to-[#082c4c] dark:text-slate-100 dark:hover:from-[#0d3d63] dark:hover:to-[#115e59]"
            >
              বাতিল
            </button>
          </div>
        </div>
      )}

      {dags.length === 0 ? (
        <div className="rounded-xl border border-dashed border-sky-200/80 bg-white/60 py-8 text-center text-slate-500 dark:border-blue-700/60 dark:bg-[#0b3557]/50 dark:text-slate-300">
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
                className={`rounded-2xl border bg-linear-to-br from-white via-sky-50/50 to-cyan-50/50 p-1 shadow-md shadow-blue-950/15 ring-1 ring-inset ring-white/80 transition-all duration-200 dark:from-[#03569a] dark:via-[#255479] dark:to-[#082e4b] dark:shadow-black/25 dark:ring-blue-700 ${
                  draggedIndex === index
                    ? "scale-95 border-blue-500 opacity-55"
                    : dragOverIndex === index
                      ? "scale-[1.01] border-dashed border-blue-400"
                      : "border-sky-200/80 hover:border-sky-300 dark:border-blue-600/75 dark:hover:border-blue-400/70"
                } cursor-move`}
              >
                <div className="flex flex-col items-stretch gap-2 p-3 sm:flex-row sm:items-center">
                  {/* Drag Handle */}
                  <div className="flex h-9 items-center justify-center gap-1.5">
                    <GripVertical
                      size={20}
                      className="cursor-grab text-sky-700 active:cursor-grabbing dark:text-sky-300"
                    />
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-sky-300/80 bg-linear-to-b from-sky-400 via-blue-500 to-blue-700 text-sm font-bold text-white shadow-sm shadow-blue-900/20 ring-2 ring-white/75 dark:border-sky-400/40 dark:from-sky-500 dark:via-blue-600 dark:to-blue-800 dark:ring-sky-300/30">
                      {toBengaliNumber(index + 1)}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <input
                      type="text"
                      placeholder="দাগ নং"
                      value={dag.name}
                      onChange={(e) => onDagChange(index, "name", e.target.value)}
                      className="w-full rounded-xl border border-slate-200/90 bg-linear-to-b from-white to-slate-50/70 p-2.5 text-sm text-slate-900 shadow-md placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/25 dark:scheme-dark dark:border-blue-600/80 dark:from-[#0d3d63] dark:to-[#0a304e] dark:text-slate-50 dark:placeholder:text-slate-400"
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                  <div className="flex flex-1 min-w-0 items-center gap-1">
                    {index > 0 && (
                      <button
                        onClick={() => copyLandTypeFromAbove(index)}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-sky-300 bg-sky-50 text-sky-700 transition-all duration-200 hover:-translate-y-0.5 hover:bg-sky-100 hover:shadow-sm active:translate-y-0 dark:border-sky-600 dark:bg-sky-950/50 dark:text-sky-200 dark:hover:bg-sky-900"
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
                      className="min-w-0 w-full rounded-xl border border-slate-200/90 bg-linear-to-b from-white to-slate-50/70 p-2.5 text-sm text-slate-900 shadow-md focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/25 dark:scheme-dark dark:border-blue-600/80 dark:from-[#0d3d63] dark:to-[#0a304e] dark:text-slate-50"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <option value="" className="bg-white text-slate-900 dark:bg-[#0a304e] dark:text-slate-50">
                        জমির রকম
                      </option>
                      {landTypes.map((landType) => (
                        <option
                          key={landType}
                          value={landType}
                          className="bg-white text-slate-900 dark:bg-[#0a304e] dark:text-slate-50"
                        >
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
                      className="min-w-0 w-full rounded-xl border border-slate-200/90 bg-linear-to-b from-white to-slate-50/70 p-2.5 text-sm text-slate-900 shadow-md placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/25 dark:scheme-dark dark:border-blue-600/80 dark:from-[#0d3d63] dark:to-[#0a304e] dark:text-slate-50 dark:placeholder:text-slate-400"
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(index, dag.name || `দাগ ${toBengaliNumber(index + 1)}`);
                    }}
                    className="flex h-[42px] items-center justify-center gap-1 rounded-lg border border-red-300/70 bg-linear-to-b from-red-500 to-red-700 px-3 text-sm font-semibold text-white shadow-sm transition hover:from-red-400 hover:to-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300"
                  >
                    <Trash2 size={16} /> <span className="hidden sm:inline">মুছুন</span>
                  </button>
                </div>
                <div className="px-3">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <label className="flex w-fit cursor-pointer select-none items-center gap-2 rounded-full border border-sky-200/80 bg-white/70 px-3 py-1.5 text-sm font-medium text-sky-950 dark:border-blue-700/70 dark:bg-[#0a304e]/70 dark:text-sky-100">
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
                        className="h-4 w-4 accent-blue-600"
                      />
                      মন্তব্য / গং হিস্যা আছে
                    </label>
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
                        className="my-2 flex items-center gap-1.5 rounded-lg border border-sky-200/80 bg-linear-to-b from-sky-500 to-blue-700 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:from-sky-400 hover:to-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 dark:border-sky-400/30 dark:from-sky-500 dark:to-blue-700"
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
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-sky-200/80 bg-linear-to-r from-sky-50 to-cyan-50 p-2.5 text-xs text-sky-900 shadow-sm dark:border-blue-700/70 dark:from-[#0b3557] dark:to-[#082c4c] dark:text-sky-100">
          <GripVertical size={14} />
          <span>টিপ: দাগ টেনে ক্রম পরিবর্তন করুন</span>
        </div>
      )}

      <button
        onClick={onAdd}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-sky-500/40 bg-linear-to-r from-sky-600 via-blue-500 to-cyan-500 px-4 py-3 font-semibold text-white shadow-lg shadow-blue-900/15 transition hover:from-sky-500 hover:via-blue-500 hover:to-cyan-400 active:scale-[0.99] sm:w-auto dark:border-sky-400/25 dark:from-[#0c4a78] dark:via-[#086899] dark:to-[#087695]"
      >
        <Plus size={18} /> নতুন দাগ যোগ করুন
      </button>

      {/* Bulk Add Modal */}
      <BulkAddDagModal show={showBulkAdd} onClose={() => setShowBulkAdd(false)} onAdd={handleBulkAdd} />
      {showDeleteAllConfirm && (
        <div className="fixed inset-0 bg-black/50 bg-opacity-70 flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-md rounded-xl border border-red-200 bg-white p-6 text-slate-900 shadow-2xl dark:border-red-700/70 dark:bg-[#0a304e] dark:text-slate-100">
            <div className="flex items-start mb-4">
              <div className="bg-red-900 rounded-full p-2 mr-3">
                <XCircle className="text-red-400" size={24} />
              </div>
              <div className="flex-1">
                <h3 className="mb-2 text-lg font-bold text-slate-900 dark:text-slate-100">সব দাগ মুছে ফেলবেন?</h3>
                <p className="text-slate-600 dark:text-slate-300">
                  আপনি কি নিশ্চিত যে সবগুলো ({toBengaliNumber(dags.length)}টি) দাগ মুছে ফেলতে চান?
                </p>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  এই কাজটি পূর্বাবস্থায় ফেরানো যাবে না।
                </p>
              </div>
            </div>

            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowDeleteAllConfirm(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-blue-700 dark:bg-[#0a304e] dark:text-slate-100 dark:hover:bg-[#0d3d63]"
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
