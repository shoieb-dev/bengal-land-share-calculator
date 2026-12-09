"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Moon, Printer, Sun } from "lucide-react";
import type { Theme } from "@/hooks/useTheme";
import { toBengaliNumber } from "@/lib/conversions/numberConversion";

interface FloatingActionsProps {
  showPrint: boolean;
  totalShareAna: number;
  totalSharePercentage: number;
  totalShareAnaStatus: "over" | "under" | "full";
  theme: Theme;
  onToggleTheme: () => void;
  mounted: boolean;
}

export default function FloatingActions({
  showPrint,
  totalShareAna,
  totalSharePercentage,
  totalShareAnaStatus,
  theme,
  onToggleTheme,
  mounted,
}: FloatingActionsProps) {
  const [showBackToTop, setShowBackToTop] = useState(false);
  const isDark = mounted ? theme === "dark" : true;
  const themeLabel = mounted ? (theme === "dark" ? "লাইট" : "ডার্ক") : "থিম";
  const themeTitle = isDark ? "লাইট মোডে যান" : "ডার্ক মোডে যান";
  const totalShareTooltip = `মোট মালিকানা: ${toBengaliNumber(totalShareAna.toFixed(2))} / ১৬ আনা (${toBengaliNumber(totalSharePercentage.toFixed(2))}%)`;
  const anaFillPercentage = Math.min(Math.max((totalShareAna / 16) * 100, 0), 100);
  const anaColorClasses =
    totalShareAnaStatus === "over"
      ? { text: "text-red-700 dark:text-red-300", fill: "bg-red-500 dark:bg-red-400" }
      : { text: "text-emerald-700 dark:text-emerald-300", fill: "bg-emerald-500 dark:bg-emerald-400" };

  useEffect(() => {
    const updateVisibility = () => setShowBackToTop(window.scrollY > 300);
    updateVisibility();
    window.addEventListener("scroll", updateVisibility, { passive: true });

    return () => window.removeEventListener("scroll", updateVisibility);
  }, []);

  return (
    <>
      <div
        role="group"
        aria-label={totalShareTooltip}
        tabIndex={0}
        title={totalShareTooltip}
        className={`floating-share-scale print-hide print:hidden fixed right-4 top-[42%] z-20 hidden h-64 w-14 -translate-y-1/2 flex-col items-center rounded-2xl p-2 backdrop-blur-xl transition-colors duration-300 sm:h-72 sm:w-16 xl:flex xl:w-14 ${
          isDark
            ? "border border-teal-300/25 bg-gradient-to-b from-[#082f49]/95 via-[#061b32]/95 to-slate-950/95 text-slate-100 shadow-xl shadow-teal-950/40 ring-1 ring-white/5"
            : "border border-emerald-200 bg-gradient-to-b from-white via-white to-emerald-50/90 text-slate-800 shadow-xl shadow-emerald-950/15 ring-1 ring-white/80"
        }`}
      >
        <span className={`text-sm font-bold leading-tight sm:text-base ${anaColorClasses.text}`}>
          {toBengaliNumber(totalShareAna.toFixed(2))}
        </span>
        <span className={`text-xs leading-tight sm:text-sm ${isDark ? "text-slate-300" : "text-slate-500"}`}>আনা</span>

        <div className="relative mt-3 w-full flex-1">
          <div
            className={`absolute inset-y-0 right-0 w-3 overflow-hidden rounded-full ${
              isDark
                ? "bg-slate-700/90 shadow-inner shadow-black/40"
                : "bg-slate-200 shadow-inner shadow-slate-400/30"
            }`}
          >
            <div
              className={`absolute bottom-0 left-0 w-full rounded-full ${anaColorClasses.fill} transition-[height] duration-300`}
              style={{ height: `${anaFillPercentage}%` }}
            />
          </div>
          {[16, 12, 8, 4, 0].map((mark, index) => {
            const position = index * 25;
            const verticalAlignment =
              index === 0 ? "translate-y-0" : index === 4 ? "-translate-y-full" : "-translate-y-1/2";

            return (
              <div
                key={mark}
                className={`absolute right-2 z-10 flex w-full ${verticalAlignment}`}
                style={{ top: `${position}%` }}
              >
                <span
                  className={`w-6 text-right text-[11px] font-medium leading-none sm:text-xs ${
                    isDark ? "text-slate-300" : "text-slate-600"
                  }`}
                >
                  {toBengaliNumber(String(mark))}
                </span>
                <span className={`w-3 border-t ${isDark ? "border-slate-400/60" : "border-slate-400/70"}`} />
              </div>
            );
          })}
        </div>
      </div>
      <div className="print-hide fixed bottom-4 right-3 z-50 flex flex-col items-end gap-2 md:right-5">
        {showPrint && (
          <button
            type="button"
            onClick={() => window.print()}
            title="প্রিন্ট করুন"
            aria-label="প্রিন্ট করুন"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-300 bg-white/90 text-gray-700 shadow-lg backdrop-blur transition hover:bg-gray-100 active:scale-95 dark:border-gray-600 dark:bg-gray-800/90 dark:text-gray-200 dark:hover:bg-gray-700 md:h-12 md:w-12"
          >
            <Printer size={20} />
          </button>
        )}
        <button
          type="button"
          onClick={onToggleTheme}
          title={themeTitle}
          aria-label={themeTitle}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-300 bg-white/90 text-gray-700 shadow-lg backdrop-blur transition hover:bg-gray-100 active:scale-95 dark:border-gray-600 dark:bg-gray-800/90 dark:text-yellow-300 dark:hover:bg-gray-700 md:h-12 md:w-12"
        >
          {isDark ? <Sun size={20} /> : <Moon size={20} />}
          <span className="sr-only">{themeLabel}</span>
        </button>
        <button
          type="button"
          onClick={() =>
            window.scrollTo({
              top: showBackToTop ? 0 : document.documentElement.scrollHeight,
              behavior: "smooth",
            })
          }
          title={showBackToTop ? "উপরে যান" : "নিচে যান"}
          aria-label={showBackToTop ? "পৃষ্ঠার উপরে যান" : "পৃষ্ঠার নিচে যান"}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-300 bg-white/90 text-gray-700 shadow-lg backdrop-blur transition hover:bg-gray-100 active:scale-95 dark:border-gray-600 dark:bg-gray-800/90 dark:text-gray-200 dark:hover:bg-gray-700 md:h-12 md:w-12"
        >
          {showBackToTop ? <ArrowUp size={20} /> : <ArrowDown size={20} />}
        </button>
      </div>
    </>
  );
}
