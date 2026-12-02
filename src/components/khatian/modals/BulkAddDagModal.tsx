"use client";
import { useState } from "react";
import { X, Plus } from "lucide-react";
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
          {dagNumbers && landAmount && (
            <div className="bg-blue-900 border border-blue-700 p-3 rounded text-sm">
              <p className="text-blue-200 mb-1">প্রিভিউ:</p>
              <p className="text-gray-300">
                {toBengaliNumber(numbers.length)} টি দাগ
                {landAmounts.length === 1
                  ? `, প্রতিটিতে ${landAmounts[0]} শতক`
                  : landAmounts.length === numbers.length
                    ? `: ${numbers.map((number, index) => `${number} দাগে ${landAmounts[index]} শতক`).join(", ")}`
                    : `; ${toBengaliNumber(landAmounts.length)} টি জমির পরিমাণ দেওয়া হয়েছে, দাগের সংখ্যার সঙ্গে মিলতে হবে`}
              </p>
              <p className="text-blue-100 font-semibold mt-1">মোট জমি: {toBengaliNumber(totalLand.toFixed(2))} শতক</p>
            </div>
          )}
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
