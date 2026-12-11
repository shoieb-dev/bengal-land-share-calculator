"use client";
import { useState } from "react";
import { TriangleAlert, Check, X, Plus } from "lucide-react";
import { parseNumber, toBengaliNumber } from "@/lib/conversions/numberConversion";
import { showToast } from "@/lib/utils/toast";

interface BulkAddDagModalProps {
  show: boolean;
  onClose: () => void;
  onAdd: (dags: { name: string; land: number }[]) => void;
}

export default function BulkAddDagModal({ show, onClose, onAdd }: BulkAddDagModalProps) {
  const [dagNumbers, setDagNumbers] = useState("");
  const [landAmount, setLandAmount] = useState("");

  if (!show) return null;

  const numbers = dagNumbers
    .split(/[,\s]+/)
    .map((number) => number.trim())
    .filter((number) => number.length > 0);
  const landAmounts = landAmount
    .split(/[,\s]+/)
    .map((amount) => amount.trim())
    .filter((amount) => amount.length > 0);
  const parsedAmounts = landAmounts.map((amount) => parseNumber(amount));
  const validAmounts = parsedAmounts.filter((amount) => Number.isFinite(amount) && amount > 0);
  const totalLand = validAmounts.reduce((total, amount) => total + amount, 0);

  const handleAdd = () => {
    if (numbers.length === 0 || landAmounts.length === 0) {
      showToast("দাগ নম্বর এবং জমির পরিমাণ লিখুন", "error");
      return;
    }

    if (landAmounts.length > 1 && landAmounts.length !== numbers.length) {
      showToast("দাগ নম্বর এবং জমির পরিমাণের সংখ্যা মিলতে হবে", "error");
      return;
    }

    if (parsedAmounts.some((amount) => !Number.isFinite(amount) || amount <= 0)) {
      showToast("সঠিক পরিমাণ লিখুন", "error");
      return;
    }

    const newDags = numbers.map((num, index) => ({
      name: num,
      land: parsedAmounts.length === 1 ? parsedAmounts[0] : parsedAmounts[index],
    }));

    onAdd(newDags);
    setDagNumbers("");
    setLandAmount("");
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 bg-opacity-70 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-lg shadow-2xl max-w-md w-full p-6 border border-blue-700">
        <div className="flex items-start mb-4">
          <div className="bg-blue-900 rounded-full p-2 mr-3">
            <Plus className="text-blue-400" size={24} />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-gray-100 mb-2">একসাথে একাধিক দাগ যোগ করুন</h3>
            <p className="text-gray-300 text-sm">প্রতিটি দাগের জন্য আলাদা বা একই পরিমাণ জমি দিন</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-200">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          {/* Dag Numbers */}
          <div>
            <label className="block text-gray-300 mb-2 text-sm">দাগ নম্বর (কমা বা স্পেস দিয়ে আলাদা করুন)</label>
            <textarea
              value={dagNumbers}
              onChange={(e) => setDagNumbers(e.target.value)}
              placeholder="যেমন: ১, ২, ৩, ৪, ৫ অথবা 1 2 3 4 5"
              rows={3}
              className="w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-blue-500 xl:col-span-2 placeholder:text-gray-400 dark:placeholder:text-gray-400"
            />
            <p className="text-gray-400 text-xs mt-1">উদাহরণ: "১, ২, ৩" বা "১ ২ ৩" বা "1, 2, 3"</p>
          </div>

          {/* Land Amount */}
          <div>
            <label className="block text-gray-300 mb-2 text-sm">জমির পরিমাণ (শতক; কমা বা স্পেস দিয়ে আলাদা করুন)</label>
            <input
              type="text"
              value={landAmount}
              onChange={(e) => setLandAmount(e.target.value)}
              placeholder="যেমন: ১০, ২০, ৩০ অথবা সবার জন্য ১০"
              className="w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-blue-500 xl:col-span-2 placeholder:text-gray-400 dark:placeholder:text-gray-400"
            />
          </div>

          {/* Preview */}
          {dagNumbers &&
            landAmount &&
            (() => {
              const isMatched =
                numbers.length > 0 && (landAmounts.length === 1 || numbers.length === landAmounts.length);

              return (
                <div
                  className={`rounded-xl border p-3.5 text-sm shadow-xs ring-1 ring-inset transition-all duration-200 ${
                    isMatched
                      ? "border-emerald-400 bg-linear-to-br from-emerald-50 via-[#f0fdfa] to-[#ccfbf1] text-emerald-900 ring-[#ffffff] dark:border-[#2dd4bf] dark:from-[#063f4f] dark:via-[#053544] dark:to-[#042c38] dark:text-[#ccfbf1] dark:ring-[#5eead4]/20"
                      : "border-[#f59e0b] bg-linear-to-br from-[#fffbeb] via-yellow-50 to-[#fef3c7] text-[#78350f] ring-[#ffffff] dark:border-[#fbbf24]/70 dark:from-[#3b2608] dark:via-[#2e1e07] dark:to-[#241705] dark:text-[#fde68a] dark:ring-[#fbbf24]/15"
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold tracking-wide uppercase opacity-90">প্রিভিউ</span>

                    {isMatched ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-500/20 dark:text-emerald-300">
                        <Check size={16} aria-hidden="true" /> মিলে গেছে ({toBengaliNumber(numbers.length)} দাগ)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#f59e0b]/40 bg-[#f59e0b]/15 px-2.5 py-0.5 text-xs font-semibold text-[#b45309] dark:border-[#fbbf24]/40 dark:bg-[#f59e0b]/20 dark:text-[#fcd34d]">
                        <TriangleAlert size={16} aria-hidden="true" /> সংখ্যা মেলেনি
                      </span>
                    )}
                  </div>

                  {landAmounts.length === 1 && numbers.length > 0 ? (
                    <p className="text-xs leading-relaxed text-emerald-700 dark:text-[#99f6e4]">
                      {toBengaliNumber(numbers.length)} টি দাগ, প্রতিটিতে{" "}
                      <span className="font-semibold">{toBengaliNumber(landAmounts[0])}</span> শতক
                    </p>
                  ) : numbers.length === landAmounts.length && numbers.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {numbers.map((number, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center rounded-lg border border-emerald-500/30 bg-[#ffffff]/80 px-2 py-0.5 text-xs font-medium text-emerald-900 dark:border-[#2dd4bf]/30 dark:bg-[#0b4555]/80 dark:text-[#e6fffb]"
                        >
                          {toBengaliNumber(number)} দাগ:{" "}
                          <strong className="ml-1 font-bold">{toBengaliNumber(landAmounts[index])}</strong>
                          <span className="ms-1">শতক</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs leading-relaxed">
                      {toBengaliNumber(numbers.length)} টি দাগ এবং {toBengaliNumber(landAmounts.length)} টি জমির পরিমাণ
                      দেওয়া হয়েছে—দাগের সংখ্যার সঙ্গে মিলতে হবে।
                    </p>
                  )}

                  <div className="mt-2.5 flex items-center justify-between border-t border-emerald-500/20 pt-2 dark:border-[#2dd4bf]/20">
                    <span className="text-xs font-medium opacity-85">মোট জমি</span>
                    <span className="text-sm font-bold text-emerald-700 dark:text-[#5eead4]">
                      {toBengaliNumber(totalLand.toFixed(2))} শতক
                    </span>
                  </div>
                </div>
              );
            })()}
        </div>

        <div className="flex gap-3 justify-end mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-700 text-gray-200 rounded hover:bg-gray-600 transition"
          >
            বাতিল
          </button>
          <button
            onClick={handleAdd}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition flex items-center gap-1"
          >
            <Plus size={18} /> দাগ যোগ করুন
          </button>
        </div>
      </div>
    </div>
  );
}
