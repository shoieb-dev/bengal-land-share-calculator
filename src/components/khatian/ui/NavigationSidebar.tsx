"use client";

import { Calculator, FileText, LayoutDashboard, LibraryBig, Map, Menu, Scale, Table2, X } from "lucide-react";
import { toBengaliNumber } from "@/lib/conversions/numberConversion";

export type MainSection = "khatian" | "dag-analysis" | "reports";
export type KhatianSubview = "new" | "template-simple" | "template-complex" | "library" | "reverse";
export type DagSubview = "plot-allocation" | "total-match";
export type ReportSubview = "summary" | "overview" | "library" | "charts" | "export";

interface NavigationSidebarProps {
  activeSection: MainSection;
  khatianSubview: KhatianSubview;
  dagSubview: DagSubview;
  reportSubview: ReportSubview;
  libraryCount: number;
  open: boolean;
  onClose: () => void;
  onKhatianSubview: (view: KhatianSubview) => void;
  onDagSubview: (view: DagSubview) => void;
  onReportSubview: (view: ReportSubview) => void;
}

export default function NavigationSidebar({
  activeSection,
  khatianSubview,
  dagSubview,
  reportSubview,
  libraryCount,
  open,
  onClose,
  onKhatianSubview,
  onDagSubview,
  onReportSubview,
}: NavigationSidebarProps) {
  const itemClass = (active: boolean) =>
    `flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b8a6] ${
      active
        ? "border border-[#2dd4bf]/50 bg-gradient-to-r from-[#ecfdf5] to-[#ccfbf1] text-[#065f46] shadow-sm dark:border-[#5eead4]/25 dark:from-[#0f766e]/35 dark:to-[#083344]/80 dark:text-[#ccfbf1]"
        : "border border-transparent text-slate-700 hover:border-slate-200 hover:bg-white/80 dark:text-slate-200 dark:hover:border-white/10 dark:hover:bg-white/5"
    }`;

  const content =
    activeSection === "khatian" ? (
      <>
        <p className="mb-2 px-2 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
          খতিয়ান হিসাব
        </p>
        <button className={itemClass(khatianSubview === "new")} onClick={() => onKhatianSubview("new")}>
          <Calculator size={17} />
          নতুন খতিয়ান
        </button>
        <button
          className={itemClass(khatianSubview === "template-simple")}
          onClick={() => onKhatianSubview("template-simple")}
        >
          <Menu size={17} />
          সাধারন টেমপ্লেট
        </button>
        <button
          className={itemClass(khatianSubview === "template-complex")}
          onClick={() => onKhatianSubview("template-complex")}
        >
          <FileText size={17} />
          জটিল টেমপ্লেট
        </button>
        <button className={itemClass(khatianSubview === "library")} onClick={() => onKhatianSubview("library")}>
          <LibraryBig size={17} />
          <span className="flex-1">লাইব্রেরি</span>
          {libraryCount > 0 && (
            <span className="shrink-0 rounded-full bg-[#14b8a6]/15 px-2 py-0.5 text-[11px] font-bold text-[#0f766e] dark:bg-[#5eead4]/15 dark:text-[#99f6e4]">
              {toBengaliNumber(String(libraryCount))}
            </span>
          )}
        </button>
        <button className={itemClass(khatianSubview === "reverse")} onClick={() => onKhatianSubview("reverse")}>
          <Scale size={17} />
          রিভার্স কনভার্টার
        </button>
      </>
    ) : activeSection === "dag-analysis" ? (
      <>
        <p className="mb-2 px-2 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
          দাগ বিশ্লেষণ
        </p>
        <button className={itemClass(dagSubview === "plot-allocation")} onClick={() => onDagSubview("plot-allocation")}>
          <Map size={17} />
          দাগভিত্তিক বণ্টন
        </button>
        <button className={itemClass(dagSubview === "total-match")} onClick={() => onDagSubview("total-match")}>
          <Scale size={17} />
          মোট জমির মিল
        </button>
      </>
    ) : (
      <>
        <p className="mb-2 px-2 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
          রিপোর্ট
        </p>
        <button className={itemClass(reportSubview === "overview")} onClick={() => onReportSubview("overview")}>
          <LayoutDashboard size={17} />
          <span className="flex-1">ড্যাশবোর্ড ওভারভিউ</span>
        </button>

        <button className={itemClass(reportSubview === "summary")} onClick={() => onReportSubview("summary")}>
          <Table2 size={17} />
          সারসংক্ষেপ টেবিল
        </button>
        <button className={itemClass(reportSubview === "library")} onClick={() => onReportSubview("library")}>
          <LibraryBig size={17} />
          <span>
            লাইব্রেরি<span className="block text-[10px] font-normal opacity-75">রিপোর্টের জন্য কুইক-অ্যাক্সেস</span>
          </span>
        </button>
      </>
    );

  return (
    <>
      {open && (
        <button
          aria-label="সাইডবার বন্ধ করুন"
          className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-sm md:hidden"
          onClick={onClose}
        />
      )}
      <aside
        aria-label="সেকশন সাব-মেনু"
        className={`print-hidden print:hidden fixed bottom-0 left-0 top-0 z-50 w-[278px] border-r border-slate-200/80 bg-white/95 p-3 pt-20 shadow-2xl backdrop-blur-xl transition-transform duration-300 dark:border-white/10 dark:bg-[#071827]/95 md:sticky md:top-[92px] md:z-20 md:h-[calc(100vh-92px)] md:w-[218px] md:shrink-0 md:translate-x-0 md:p-3 md:pt-3 md:shadow-none ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-3 flex items-center justify-between md:hidden">
          <span className="text-sm font-bold text-slate-800 dark:text-slate-100">নেভিগেশন</span>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 dark:border-white/10 dark:text-slate-200"
          >
            <X size={18} />
          </button>
        </div>
        <nav className="space-y-1">{content}</nav>
      </aside>
    </>
  );
}
