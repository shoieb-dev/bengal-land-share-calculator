"use client";
import { anaOptions, gondaOptions, koraOptions, krantiOptions, tilOptions } from "@/lib/constants/options";
import { Dag, KhatiyanHeader, Owner, ResultRow } from "@/lib/types";
import { downloadImage, copyImageToClipboard } from "@/lib/exports/imageExportDom";
import { shotokToKaniGonda, shotokToKatha, shotokToSqFeet } from "@/lib/conversions/landConversion";
import { toBengaliNumber } from "@/lib/conversions/numberConversion";
import { showToast } from "@/lib/utils/toast";
import { normalizeShares, ratioToAnaGonda } from "@/lib/utils/validation";
import { computeHeirShares, HEIR_RELATION_LABELS } from "@/lib/utils/heirShare";
import { formatGongShare } from "@/lib/utils/gongDisplay";
import { downloadPDF } from "@/lib/exports/pdfExport";
import { BarChart3, ChevronDown, Copy, Download, FileImage, FileText, Image, Printer } from "lucide-react";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { ResultCharts } from "./ResultCharts";

interface ResultTableProps {
  header?: KhatiyanHeader;
  dags: Dag[];
  result: ResultRow[];
  owners: Owner[];
  totalSharePercentage: number;
  calculateShareRatio: (owner: Owner) => number;
  reserveRightGutter?: boolean;
}

const DOWNLOAD_OPTIONS = [
  { format: "pdf", label: "PDF", detail: ".pdf · Document", Icon: FileText, color: "text-red-600" },
  { format: "png", label: "PNG", detail: ".png · High-res", Icon: Image, color: "text-blue-600" },
  { format: "jpg", label: "JPG", detail: ".jpg · Compact", Icon: FileImage, color: "text-violet-600" },
] as const;

export const ResultTable = ({
  header,
  dags,
  result,
  owners,
  totalSharePercentage,
  calculateShareRatio,
  reserveRightGutter = true,
}: ResultTableProps) => {
  const [isExporting, setIsExporting] = useState(false);
  const [isDownloadMenuOpen, setIsDownloadMenuOpen] = useState(false);
  const [showCharts, setShowCharts] = useState(false);
  const [showZeroLandRows, setShowZeroLandRows] = useState(false);
  const downloadMenuRef = useRef<HTMLDivElement>(null);
  const downloadTriggerRef = useRef<HTMLButtonElement>(null);
  const [visibleOwnerColumns, setVisibleOwnerColumns] = useState({
    percentage: false,
    thousandth: false,
    point: false,
  });
  const hasAnyRemarks = useMemo(
    () =>
      dags.some(
        (dag) =>
          Boolean(dag.remarks?.trim()) ||
          Boolean(dag.gongEntries) ||
          Boolean(dag.gongAllocations) ||
          Boolean(dag.gongAllocation),
      ),
    [dags],
  );
  const totalDagLand = useMemo(() => dags.reduce((sum, dag) => sum + dag.land, 0), [dags]);
  const exportFileName = useMemo(() => {
    const parts = [header?.khatiyanNo, header?.mouja]
      .map((value) => value?.trim())
      .filter((value): value is string => Boolean(value));
    const name = parts.length > 0 ? `Khatiyan-${parts.join("-")}` : "Khatiyan-Result";
    return name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-").replace(/\s+/g, "-");
  }, [header?.khatiyanNo, header?.mouja]);

  useEffect(() => {
    if (!isDownloadMenuOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsDownloadMenuOpen(false);
        downloadTriggerRef.current?.focus();
      }
    };
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (downloadMenuRef.current && !downloadMenuRef.current.contains(event.target as Node)) {
        setIsDownloadMenuOpen(false);
      }
    };

    window.addEventListener("keydown", closeOnEscape);
    window.addEventListener("pointerdown", closeOnOutsideClick);
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("pointerdown", closeOnOutsideClick);
    };
  }, [isDownloadMenuOpen]);

  // ─── Mutation: দ্বৈত মডেল ───
  // • কার্যকর হিস্যা (শতকরা/সহস্রাংশ): originalShare / totalActiveShare → যোগফল ১০০%
  // • কার্যকর অংশ (১৬ আনা) + মোট জমির সব কলাম: অবশিষ্ট জমি অনুযায়ী originalShare দিয়েই
  //   গণনা হয় (mutation-এ নিয়ে যাওয়া জমি বাদ), তাই যোগফল ১০০% হবে না — কমবে।
  const normalizedOwners = useMemo(() => normalizeShares(owners), [owners]);
  const mutationInfo = useMemo(() => {
    const totalActiveShare = normalizedOwners.length > 0 ? normalizedOwners[0].totalActiveShare : 0;
    const totalMutatedShare = normalizedOwners.length > 0 ? normalizedOwners[0].totalMutatedShare : 0;
    return {
      hasMutated: owners.some((o) => o.mutated),
      totalActiveShare,
      totalMutatedShare,
    };
  }, [owners, normalizedOwners]);

  // মোট জমি: নামজারিকৃত মালিক বাদ + মৃত মালিকের নামজারিকৃত ওয়ারিশের অংশও বাদ
  const totalActiveLand = normalizedOwners.reduce((sum, n) => {
    if (n.mutated || n.owner.noPossession) return sum;
    let land = n.owner.totalLand || 0;
    if (n.owner.deceased && n.owner.heirs && n.owner.heirs.length > 0) {
      land *= 1 - computeHeirShares(n.owner.heirs).totalMutatedShare;
    }
    return sum + land;
  }, 0);

  // Helper function to handle export with loading state and toast feedback
  const handleExport = async (exportFn: () => Promise<void>, successMessage: string) => {
    setIsExporting(true);
    try {
      await exportFn();
      if (successMessage) {
        showToast(successMessage, "success");
      }
    } catch (error) {
      console.error("Export Error:", error);
      showToast("এক্সপোর্ট করার সময় একটি সমস্যা হয়েছে।", "error");
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownload = (format: "pdf" | "png" | "jpg") => {
    setIsDownloadMenuOpen(false);
    void handleExport(
      () =>
        format === "pdf"
          ? downloadPDF(exportFileName)
          : downloadImage(format === "png" ? "png" : "jpeg", exportFileName),
      "",
    );
  };

  // --- Reusable Sub-component for Land Measurement Columns ---
  const LandMeasurementCells = ({ land }: { land: number }) => {
    const kaniGonda = shotokToKaniGonda(land);
    const katha = shotokToKatha(land);
    const sqFeet = shotokToSqFeet(land);

    return (
      <>
        {/* শতক */}
        <td className="border border-[#4b5563] p-2 text-right whitespace-nowrap">{toBengaliNumber(land.toFixed(2))}</td>

        {/* কানি-গন্ডা */}
        <td className="border border-[#4b5563] p-2 text-right whitespace-nowrap">
          {kaniGonda.kani > 0 ? `${toBengaliNumber(kaniGonda.kani)} কানি ` : ""}
          {kaniGonda.gonda > 0 ? `${toBengaliNumber(kaniGonda.gonda)} গন্ডা ` : ""}
          {kaniGonda.kora > 0 ? `${toBengaliNumber(kaniGonda.kora)} কড়া ` : ""}
          {kaniGonda.kranti > 0 ? `${toBengaliNumber(kaniGonda.kranti)} কন্ট ` : ""}
          {kaniGonda.kani === 0 &&
          kaniGonda.gonda === 0 &&
          kaniGonda.kora === 0 &&
          kaniGonda.kranti === 0 &&
          kaniGonda.dontho === 0 &&
          kaniGonda.til === 0
            ? " ০ "
            : ""}
          {(kaniGonda.til > 0 || kaniGonda.dontho > 0) && (
            <span className="text-gray-700">
              ({kaniGonda.dontho > 0 && `${toBengaliNumber(kaniGonda.dontho)} দন্ত`}
              {kaniGonda.til > 0 && kaniGonda.dontho > 0 && ` বা `}
              {kaniGonda.til > 0 && `${toBengaliNumber(kaniGonda.til)} তিল`})
            </span>
          )}
        </td>

        {/* কাঠা */}
        <td className="border border-[#4b5563] p-2 text-right whitespace-nowrap">
          {toBengaliNumber(katha.toFixed(2))}
        </td>

        {/* বর্গফুট */}
        <td className="border border-[#4b5563] p-2 text-right whitespace-nowrap">
          {toBengaliNumber(sqFeet.toFixed(2))}
        </td>
      </>
    );
  };

  // --- Effective 16-ana breakdown cell: কার্যকর হিস্যা (effectiveShare) → আনা-গণ্ডা ---
  // সক্রিয়দের কার্যকর হিস্যা পূর্ণ ১৬ আনায় স্কেল হয় (যোগফল ১৬.০০ আনা)।
  const EffectiveAnaCell = ({ effectiveShare, isMutated }: { effectiveShare: number; isMutated: boolean }) => {
    if (isMutated) {
      return (
        <td className="border border-[#4b5563] p-2 text-right font-semibold whitespace-nowrap text-gray-400"> --- </td>
      );
    }
    const b = ratioToAnaGonda(effectiveShare);
    const anaLabel = anaOptions.find((o) => o.value === b.ana)?.label ?? "";
    return (
      <td className="border border-[#4b5563] p-2 text-right whitespace-nowrap font-semibold">
        {b.ana > 0 ? `${anaLabel} ` : ""}
        {b.gonda > 0 ? `${gondaOptions.find((o) => o.value === b.gonda)?.label} ` : ""}
        {b.kora > 0 ? `${koraOptions.find((o) => o.value === b.kora)?.label} ` : ""}
        {b.kranti > 0 ? `${krantiOptions.find((o) => o.value === b.kranti)?.label} ` : ""}
        {b.til > 0 ? `${tilOptions.find((o) => o.value === b.til)?.label} ` : ""}
        {b.ana === 0 && b.gonda === 0 && b.kora === 0 && b.kranti === 0 && b.til === 0 ? "০" : ""}
      </td>
    );
  };

  // --- Single-cell version for the Owner table (জমি গন্ডা-কড়া) ---
  const GondaKoraCell = ({ land }: { land: number }) => {
    const kg = shotokToKaniGonda(land);
    return (
      <td className="border border-[#4b5563] p-2 text-right whitespace-nowrap">
        {kg.kani > 0 ? `${toBengaliNumber(kg.kani)} কানি ` : ""}
        {kg.gonda > 0 ? `${toBengaliNumber(kg.gonda)} গন্ডা ` : ""}
        {kg.kora > 0 ? `${toBengaliNumber(kg.kora)} কড়া ` : ""}
        {kg.kranti > 0 ? `${toBengaliNumber(kg.kranti)} কন্ট ` : ""}
        {kg.kani === 0 && kg.gonda === 0 && kg.kora === 0 && kg.kranti === 0 && kg.dontho === 0 && kg.til === 0
          ? " ০ "
          : ""}
        {(kg.til > 0 || kg.dontho > 0) && (
          <span className="text-gray-700">
            ({kg.dontho > 0 && `${toBengaliNumber(kg.dontho)} দন্ত`}
            {kg.til > 0 && kg.dontho > 0 && ` বা `}
            {kg.til > 0 && `${toBengaliNumber(kg.til)} তিল`})
          </span>
        )}
      </td>
    );
  };

  return (
    <div
      className={`bg-white text-black rounded-lg shadow-xl p-4 md:p-6 border border-[#374151] ${
        reserveRightGutter ? "md:mr-[60px] xl:mr-[70px]" : ""
      }`}
      id="printable-area"
    >
      {header &&
        (header.surveyType ||
          header.district ||
          header.khatiyanNo ||
          header.reSaNo !== undefined ||
          header.correspondingKhatiyanNo?.trim() ||
          header.remarks?.trim()) && (
          <>
            <h1 className="text-2xl font-bold text-center mb-4">
              {header.surveyType ? `${header.surveyType} খতিয়ান` : "খতিয়ানের তথ্য"}
            </h1>

            {/* Header Section (from Section 1) */}
            <div className="text-sm md:text-base mb-6 space-y-2 border-b border-[#4b5563] pb-4">
              <div className="grid grid-cols-3 gap-x-2" data-export-grid>
                <div className="min-w-0 w-fit max-w-full justify-self-left space-y-2 text-left">
                  <div>
                    <span className="font-semibold">জিলাঃ</span> {header.district}
                  </div>
                  <div>
                    <span className="font-semibold">মৌজাঃ</span> {header.mouja}
                  </div>
                </div>
                <div className="min-w-0 w-fit max-w-full justify-self-center space-y-2 text-left">
                  <div>
                    <span className="font-semibold">থানাঃ</span> {header.thana}
                  </div>
                  <div>
                    <span className="font-semibold">জে. এল নংঃ</span> {toBengaliNumber(header.jlNo ?? "")}
                  </div>
                </div>
                <div className="min-w-0 w-fit max-w-full justify-self-center space-y-2 text-left">
                  <div>
                    <span className="font-semibold">খতিয়ান নংঃ</span> {toBengaliNumber(header.khatiyanNo ?? "")}
                  </div>
                  <div>
                    <span className="font-semibold">রে: সা: নংঃ</span>{" "}
                    {header.reSaNo?.trim() ? toBengaliNumber(header.reSaNo) : ""}
                  </div>
                </div>
              </div>
              {header.correspondingKhatiyanNo?.trim() && (
                <p>
                  <span className="font-semibold">সংশ্লিষ্ট খতিয়ান নংঃ</span> {header.correspondingKhatiyanNo.trim()}
                </p>
              )}
              {header.remarks?.trim() && (
                <p
                  className="whitespace-pre-wrap break-words rounded border border-gray-300 px-1 py-0.5"
                  data-export-comment
                >
                  <span className="font-semibold">মন্তব্যঃ</span> {header.remarks.trim()}
                </p>
              )}
            </div>
          </>
        )}

      <h2 className="text-2xl font-bold text-center text-black mb-4">হিসাবের ফলাফল</h2>

      {/* -------------------- PRIMARY TABLE: OWNER SHARE (Owner Total Table) -------------------- */}
      <h3 className="font-bold text-lg mb-2">১. মালিকের নাম ও অংশ</h3>
      <fieldset className="print-hide mb-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <legend className="mb-1 font-semibold">অতিরিক্ত কলাম দেখান:</legend>
        <label className="inline-flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={visibleOwnerColumns.percentage}
            onChange={(event) =>
              setVisibleOwnerColumns((current) => ({ ...current, percentage: event.target.checked }))
            }
          />
          অংশ (শতকরা)
        </label>
        <label className="inline-flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={visibleOwnerColumns.thousandth}
            onChange={(event) =>
              setVisibleOwnerColumns((current) => ({ ...current, thousandth: event.target.checked }))
            }
          />
          অংশ (সহস্রাংশ)
        </label>
        <label className="inline-flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={visibleOwnerColumns.point}
            onChange={(event) => setVisibleOwnerColumns((current) => ({ ...current, point: event.target.checked }))}
          />
          মোট জমি (অজুতাংশ/পয়েন্ট)
        </label>
      </fieldset>
      {/* {mutationInfo.hasMutated && (
        <p className="mb-2 text-sm font-semibold text-orange-700">
          নামজারিকৃত অংশ ({toBengaliNumber((mutationInfo.totalMutatedShare * 100).toFixed(2))}%) বাদ দিয়ে অবশিষ্ট{" "}
          {toBengaliNumber((mutationInfo.totalActiveShare * 100).toFixed(2))}%-কে ১০০% ধরে সক্রিয় মালিকদের মধ্যে
          পুনর্বণ্টন করা হয়েছে
        </p>
      )} */}
      <div className="overflow-x-auto mb-6">
        <table className="result-data-table w-full border-collapse border border-[#4b5563]">
          <thead>
            <tr className="bg-[#e5e7eb]">
              <th className="border border-[#4b5563] p-2 text-center whitespace-nowrap">ক্রম</th>
              <th className="border border-[#4b5563] p-2 text-left whitespace-nowrap">মালিকের নাম</th>
              <th className="border border-[#4b5563] p-2 text-right whitespace-nowrap">অংশ (১৬ আনা)</th>
              {visibleOwnerColumns.percentage && (
                <th className="border border-[#4b5563] p-2 text-right whitespace-nowrap">অংশ (শতকরা)</th>
              )}
              {/* {mutationInfo.hasMutated && (
                <th className="border border-[#4b5563] p-2 text-right whitespace-nowrap">কার্যকর অংশ (শতকরা)</th>
              )} */}
              {visibleOwnerColumns.thousandth && (
                <th className="border border-[#4b5563] p-2 text-right whitespace-nowrap">
                  {mutationInfo.hasMutated ? "কার্যকর অংশ (সহস্রাংশ)" : "অংশ (সহস্রাংশ)"}
                </th>
              )}
              <th className="border border-[#4b5563] p-2 text-right whitespace-nowrap">মোট জমি (শতক)</th>
              {visibleOwnerColumns.point && (
                <th className="border border-[#4b5563] p-2 text-right whitespace-nowrap">মোট জমি (অজুতাংশ/পয়েন্ট)</th>
              )}
              <th className="border border-[#4b5563] p-2 text-right whitespace-nowrap">মোট জমি (গন্ডা-কড়া)</th>
            </tr>
          </thead>
          <tbody>
            {normalizedOwners.map(({ owner, mutated, originalShare, effectiveShare }, i) => {
              const land = owner.totalLand || 0;
              const isMutated = mutated;
              return (
                <Fragment key={i}>
                  <tr className={isMutated ? "bg-gray-200 opacity-70" : i % 2 === 0 ? "bg-[#f9fafb]" : "bg-[#f3f4f6]"}>
                    <td className="border border-[#4b5563] p-2 text-center whitespace-nowrap">
                      {toBengaliNumber(i + 1)}
                    </td>
                    <td
                      className={`border border-[#4b5563] p-2 whitespace-nowrap ${isMutated ? "line-through text-gray-500" : owner.deceased ? "text-gray-600" : ""}`}
                    >
                      {owner.name}
                      {isMutated && (
                        <>
                          {" "}
                          <span className="inline-block text-gray-700">(নামজারিকৃত)</span>
                        </>
                      )}
                      {owner.deceased && (
                        <>
                          {" "}
                          <span className="inline-block text-violet-700">(মৃত)</span>
                        </>
                      )}
                    </td>
                    <td className="border border-[#4b5563] p-2 text-right whitespace-nowrap">
                      {/* ... (Existing share display logic) ... */}
                      {owner.ana > 0 ? `${anaOptions.find((o) => o.value === owner.ana)?.label} ` : ""}
                      {owner.gonda > 0 ? `${gondaOptions.find((o) => o.value === owner.gonda)?.label} ` : ""}
                      {owner.kora > 0 ? `${koraOptions.find((o) => o.value === owner.kora)?.label} ` : ""}
                      {owner.kranti > 0 ? `${krantiOptions.find((o) => o.value === owner.kranti)?.label} ` : ""}
                      {owner.til > 0 ? `${tilOptions.find((o) => o.value === owner.til)?.label} ` : ""}
                      {owner.ana === 0 && owner.gonda === 0 && owner.kora === 0 && owner.kranti === 0 && owner.til === 0
                        ? `${toBengaliNumber(((owner.shareRatio || 0) * 100).toFixed(2))}%`
                        : ""}
                    </td>
                    {visibleOwnerColumns.percentage && (
                      <td className="border border-[#4b5563] p-2 text-right whitespace-nowrap">
                        {toBengaliNumber((originalShare * 100).toFixed(2))}%
                      </td>
                    )}
                    {/* {mutationInfo.hasMutated && (
                    <td className="border border-[#4b5563] p-2 text-right whitespace-nowrap font-semibold">
                      {isMutated ? "---" : `${toBengaliNumber((effectiveShare * 100).toFixed(2))}%`}
                    </td>
                  )} */}
                    {visibleOwnerColumns.thousandth && (
                      <td className="border border-[#4b5563] p-2 text-right whitespace-nowrap">
                        {toBengaliNumber(effectiveShare.toFixed(3))}
                      </td>
                    )}
                    <td className="border border-[#4b5563] p-2 text-right whitespace-nowrap">
                      {toBengaliNumber(land.toFixed(2))}
                    </td>
                    {visibleOwnerColumns.point && (
                      <td className="border border-[#4b5563] p-2 text-right whitespace-nowrap">
                        {toBengaliNumber(land.toFixed(2).replace(".", "").padStart(4, "0"))}
                      </td>
                    )}
                    <GondaKoraCell land={land} />
                  </tr>
                  {owner.deceased &&
                    owner.heirs &&
                    owner.heirs.length > 0 &&
                    (() => {
                      const hs = computeHeirShares(owner.heirs!);
                      return owner.heirs!.map((heir) => {
                        const share = hs.shares[heir.id] ?? 0;
                        const effShare = hs.effectiveShares[heir.id] ?? 0;
                        const isHeirMutated = !!heir.mutated;
                        const heirLand = land * share;
                        const anaB = ratioToAnaGonda(share * originalShare);
                        return (
                          <tr
                            key={`heir-${i}-${heir.id}`}
                            className={isHeirMutated ? "bg-gray-100 opacity-70" : "bg-violet-50"}
                          >
                            <td className="border border-[#4b5563] p-2 text-center whitespace-nowrap text-gray-400">
                              ↳
                            </td>
                            <td
                              className={`border border-[#4b5563] p-2 pl-6 whitespace-nowrap ${
                                isHeirMutated ? "line-through text-gray-500" : ""
                              }`}
                            >
                              {heir.name}{" "}
                              <span className={`${isHeirMutated ? "text-gray-500" : "text-violet-700"}`}>
                                ({HEIR_RELATION_LABELS[heir.relation]})
                              </span>
                              {isHeirMutated && <span className="text-xs text-gray-500"> (নামজারিকৃত)</span>}
                            </td>
                            <td className="border border-[#4b5563] p-2 text-right whitespace-nowrap">
                              {anaB.ana > 0 ? `${anaOptions.find((o) => o.value === anaB.ana)?.label} ` : ""}
                              {anaB.gonda > 0 ? `${gondaOptions.find((o) => o.value === anaB.gonda)?.label} ` : ""}
                              {anaB.kora > 0 ? `${koraOptions.find((o) => o.value === anaB.kora)?.label} ` : ""}
                              {anaB.kranti > 0 ? `${krantiOptions.find((o) => o.value === anaB.kranti)?.label} ` : ""}
                              {anaB.til > 0 ? `${tilOptions.find((o) => o.value === anaB.til)?.label} ` : ""}
                            </td>
                            {visibleOwnerColumns.percentage && (
                              <td className="border border-[#4b5563] p-2 text-right whitespace-nowrap">
                                {toBengaliNumber((share * originalShare * 100).toFixed(2))}%
                              </td>
                            )}
                            {visibleOwnerColumns.thousandth && (
                              <td className="border border-[#4b5563] p-2 text-right whitespace-nowrap">
                                {toBengaliNumber((effShare * effectiveShare).toFixed(3))}
                              </td>
                            )}
                            <td className="border border-[#4b5563] p-2 text-right whitespace-nowrap">
                              {toBengaliNumber(heirLand.toFixed(2))}
                            </td>
                            {visibleOwnerColumns.point && (
                              <td className="border border-[#4b5563] p-2 text-right whitespace-nowrap">
                                {toBengaliNumber(heirLand.toFixed(2).replace(".", "").padStart(4, "0"))}
                              </td>
                            )}
                            <GondaKoraCell land={heirLand} />
                          </tr>
                        );
                      });
                    })()}
                </Fragment>
              );
            })}
            <tr className="font-bold">
              <td className="border border-[#4b5563] p-2 text-center whitespace-nowrap" colSpan={2}>
                মোট
              </td>
              <td className="border border-[#4b5563] p-2 text-right whitespace-nowrap">
                {toBengaliNumber(((totalSharePercentage / 100) * 16).toFixed(2))} আনা
                {mutationInfo.hasMutated && (
                  <> → {toBengaliNumber((mutationInfo.totalActiveShare * 16).toFixed(2))} আনা</>
                )}
              </td>
              {visibleOwnerColumns.percentage && (
                <td className="border border-[#4b5563] p-2 text-right whitespace-nowrap">
                  {toBengaliNumber(totalSharePercentage.toFixed(2))}%
                </td>
              )}
              {/*               {mutationInfo.hasMutated && (
                <td className="border border-[#4b5563] p-2 text-right whitespace-nowrap font-semibold">
                  {toBengaliNumber((mutationInfo.totalActiveShare * 100).toFixed(2))}% → ১০০.০০%
                </td>
              )} */}
              {visibleOwnerColumns.thousandth && (
                <td className="border border-[#4b5563] p-2 text-right whitespace-nowrap">
                  {toBengaliNumber((totalSharePercentage / 100).toFixed(3))}
                </td>
              )}
              <td className="border border-[#4b5563] p-2 text-right whitespace-nowrap">
                {toBengaliNumber(owners.reduce((sum, o) => sum + (o.totalLand || 0), 0).toFixed(2))}
                {/* 
                {toBengaliNumber(totalActiveLand.toFixed(2))}
                {toBengaliNumber(
                  (mutationInfo.hasMutated
                    ? normalizedOwners.filter((n) => !n.mutated).reduce((sum, n) => sum + (n.owner.totalLand || 0), 0)
                    : owners.reduce((sum, o) => sum + (o.totalLand || 0), 0)
                  ).toFixed(2),
                )} */}
              </td>
              {visibleOwnerColumns.point && (
                <td className="border border-[#4b5563] p-2 text-right whitespace-nowrap">
                  {(() => {
                    const total = owners.reduce((sum, o) => sum + (o.totalLand || 0), 0);
                    return `${toBengaliNumber(total.toFixed(2).replace(".", ""))}`;
                  })()}
                </td>
              )}
              <GondaKoraCell land={owners.reduce((sum, o) => sum + (o.totalLand || 0), 0)} />
              {/* 
              <GondaKoraCell land={totalActiveLand} />
              <GondaKoraCell
                land={
                  mutationInfo.hasMutated
                    ? normalizedOwners.filter((n) => !n.mutated).reduce((sum, n) => sum + (n.owner.totalLand || 0), 0)
                    : owners.reduce((sum, o) => sum + (o.totalLand || 0), 0)
                }
              /> 
              */}
            </tr>
          </tbody>
        </table>
      </div>

      {/* -------------------- SECONDARY TABLE: DAG WISE LAND AMOUNT -------------------- */}
      <h3 className="font-bold text-lg mb-2">২. দাগভিত্তিক জমির পরিমাণ</h3>
      <div className="overflow-x-auto mb-6">
        <table
          className={`result-data-table dag-amount-table ${hasAnyRemarks ? "dag-amount-table--with-remarks" : "dag-amount-table--without-remarks"} w-full border-collapse border border-[#4b5563]`}
        >
          <thead>
            <tr className="bg-[#e5e7eb]">
              {dags.length > 1 && <th className="border border-[#4b5563] p-2 text-center whitespace-nowrap">ক্রম</th>}
              <th
                className="border border-[#4b5563] p-2 text-left whitespace-nowrap"
                style={{ width: hasAnyRemarks ? "8%" : "10%", whiteSpace: "nowrap" }}
              >
                দাগ নং
              </th>
              <th
                className="border border-[#4b5563] p-2 text-left whitespace-nowrap"
                style={{ width: hasAnyRemarks ? "9%" : "12%", whiteSpace: "nowrap" }}
              >
                জমির রকম
              </th>
              {hasAnyRemarks && (
                <th className="dag-amount-remarks-cell border border-[#4b5563] p-2 min-w-[140px] max-w-[260px] text-left whitespace-normal break-words">
                  মন্তব্য
                </th>
              )}
              <th
                className="border border-[#4b5563] p-2 text-right whitespace-nowrap"
                style={{ width: hasAnyRemarks ? "10%" : "12%", whiteSpace: "nowrap" }}
              >
                জমি (শতক)
              </th>
              <th
                className="border border-[#4b5563] p-2 text-right whitespace-nowrap"
                style={{ width: hasAnyRemarks ? "12%" : "22%", whiteSpace: "nowrap" }}
              >
                জমি (গন্ডা-কড়া)
              </th>
              <th
                className="border border-[#4b5563] p-2 text-right whitespace-nowrap"
                style={{ width: hasAnyRemarks ? "9%" : "18%", whiteSpace: "nowrap" }}
              >
                জমি (কাঠা)
              </th>
              <th
                className="border border-[#4b5563] p-2 text-right whitespace-nowrap"
                style={{ width: hasAnyRemarks ? "9%" : "20%", whiteSpace: "nowrap" }}
              >
                জমি (বর্গফুট)
              </th>
            </tr>
          </thead>
          <tbody>
            {dags.map((row, i) => {
              return (
                <tr key={i} className={i % 2 === 0 ? "bg-[#f9fafb]" : "bg-[#f3f4f6]"}>
                  {dags.length > 1 && (
                    <td className="border border-[#4b5563] p-2 text-center whitespace-nowrap">
                      {toBengaliNumber(i + 1)}
                    </td>
                  )}
                  <td className="border border-[#4b5563] p-2 whitespace-nowrap">{toBengaliNumber(row.name)}</td>
                  <td className="border border-[#4b5563] p-2 whitespace-nowrap">{row.landType || "নাল"}</td>
                  {hasAnyRemarks && (
                    <td className="dag-amount-remarks-cell border border-[#4b5563] p-2 min-w-[140px] max-w-[260px] whitespace-normal break-words">
                      {(() => {
                        const gongEntries =
                          row.gongEntries ??
                          row.gongAllocations ??
                          (row.gongAllocation ? [row.gongAllocation] : undefined);
                        const displayEntries =
                          gongEntries?.filter((entry) => entry.ownerNames.some((name) => name.trim())) ?? [];

                        if (displayEntries.length === 0) return row.remarks || "—";

                        return (
                          <div className="gong-remarks-cell">
                            {displayEntries.map((entry, entryIndex) => {
                              const ownerNames = entry.ownerNames.filter((name) => name.trim()).join(", ");
                              const share = formatGongShare(entry);
                              return (
                                <div
                                  key={`${ownerNames}-${entryIndex}`}
                                  className="gong-remarks-entry border-b border-gray-300 py-1 last:border-b-0 first:pt-0 last:pb-0"
                                >
                                  {ownerNames}
                                  {share ? ` (${share})` : " (সম্পূর্ণ দাগ)"}
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()}
                    </td>
                  )}
                  <LandMeasurementCells land={row.land} />
                </tr>
              );
            })}
            {dags.length > 1 && (
              <tr className="dag-amount-total-row bg-[#e5e7eb] font-bold">
                <td className="border border-[#4b5563] p-2 text-center whitespace-nowrap"></td>
                <td className="border border-[#4b5563] p-2 whitespace-nowrap">{toBengaliNumber(dags.length)}টি দাগ</td>
                <td className="border border-[#4b5563] p-2 whitespace-nowrap">মোট</td>
                {hasAnyRemarks && (
                  <td className="dag-amount-remarks-cell border border-[#4b5563] p-2 text-left min-w-[140px] max-w-[260px] whitespace-normal break-words">
                    —
                  </td>
                )}
                <LandMeasurementCells land={totalDagLand} />
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* -------------------- THIRD TABLE: DAG WISE DISTRIBUTION (Existing Result Table) -------------------- */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold text-lg">৩. দাগভিত্তিক জমির বন্টন</h3>
        <label className="print-hide inline-flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={showZeroLandRows}
            onChange={(event) => setShowZeroLandRows(event.target.checked)}
          />
          ০.০০ অংশপ্রাপ্তদের হিসাব দেখান
        </label>
      </div>
      <div className="overflow-x-auto mb-6">
        <table className="result-data-table w-full border-collapse border border-[#4b5563]">
          <thead>
            <tr className="bg-[#e5e7eb]">
              <th className="border border-[#4b5563] p-2 text-left whitespace-nowrap">দাগ নং</th>
              <th className="border border-[#4b5563] p-2 text-left whitespace-nowrap">জমির রকম</th>
              <th className="border border-[#4b5563] p-2 text-left whitespace-nowrap">মালিকের নাম</th>
              <th className="border border-[#4b5563] p-2 text-right whitespace-nowrap">জমি (শতক)</th>
              <th className="border border-[#4b5563] p-2 text-right whitespace-nowrap">জমি (গন্ডা-কড়া)</th>
              <th className="border border-[#4b5563] p-2 text-right whitespace-nowrap">জমি (কাঠা)</th>
              <th className="border border-[#4b5563] p-2 text-right whitespace-nowrap">জমি (বর্গফুট)</th>
            </tr>
          </thead>
          <tbody>
            {result.map((row, i) => {
              if (!showZeroLandRows && row.land <= 0.0001) return null;

              const isRowMutated = owners.find((o) => o.name === row.ownerName)?.mutated;
              const isRowDeceased = !!row.isDeceased && !row.isHeir;
              const isRowHeir = !!row.isHeir;
              const isRowHeirMutated = !!row.isHeirMutated;
              return (
                <tr
                  key={i}
                  className={
                    isRowMutated || isRowDeceased || isRowHeirMutated
                      ? "bg-gray-200 opacity-70"
                      : isRowHeir
                        ? "bg-violet-50"
                        : i % 2 === 0
                          ? "bg-[#f9fafb]"
                          : "bg-[#f3f4f6]"
                  }
                >
                  <td className="border border-[#4b5563] p-2 whitespace-nowrap">{toBengaliNumber(row.dagName)}</td>
                  <td className="border border-[#4b5563] p-2 whitespace-nowrap">{row.landType || "নাল"}</td>
                  <td
                    className={`border border-[#4b5563] p-2 whitespace-nowrap ${
                      isRowMutated || isRowDeceased || isRowHeirMutated
                        ? "line-through text-gray-500"
                        : isRowHeir
                          ? "pl-6 text-violet-900"
                          : ""
                    }`}
                  >
                    {isRowHeir ? `↳ ${row.ownerName}` : row.ownerName}
                    {isRowHeir && row.relation ? ` (${HEIR_RELATION_LABELS[row.relation]})` : ""}
                    {isRowMutated || isRowHeirMutated ? " (নামজারিকৃত)" : ""}
                    {isRowDeceased ? " (মৃত)" : ""}
                  </td>
                  <LandMeasurementCells land={row.land} />
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* -------------------- CHARTS: VISUAL SUMMARY -------------------- */}
      <button
        onClick={() => setShowCharts((v) => !v)}
        className="mb-3 flex items-center gap-2 text-sm font-semibold text-indigo-700 hover:text-indigo-900 transition print-hide"
      >
        <BarChart3 size={18} /> {showCharts ? "চার্ট লুকান" : "চার্ট দেখুন"}
      </button>

      {showCharts && (
        <ResultCharts owners={owners} dags={dags} result={result} calculateShareRatio={calculateShareRatio} />
      )}

      <div className="flex flex-col sm:flex-row gap-3 flex-wrap" id="export-controls">
        <button
          onClick={() => window.print()}
          className="bg-[#22c55e] text-white px-6 py-3 rounded-lg hover:bg-[#1fb656e1] transition shadow-lg flex items-center justify-center gap-2 w-full sm:w-auto"
        >
          <Printer size={20} /> প্রিন্ট করুন
        </button>

        <div ref={downloadMenuRef} className="relative w-full sm:w-auto">
          <button
            ref={downloadTriggerRef}
            type="button"
            aria-haspopup="menu"
            aria-expanded={isDownloadMenuOpen}
            aria-controls="result-download-menu"
            disabled={isExporting}
            onClick={() => setIsDownloadMenuOpen((open) => !open)}
            className="bg-[#2563eb] text-white px-6 py-3 rounded-lg hover:bg-[#173eab] transition shadow-lg flex items-center justify-center gap-2 w-full sm:w-auto disabled:opacity-50"
          >
            <Download size={20} />
            {isExporting ? "ডাউনলোড হচ্ছে..." : "ডাউনলোড"}
            {!isExporting && (
              <ChevronDown size={16} className={`transition-transform ${isDownloadMenuOpen ? "rotate-180" : ""}`} />
            )}
          </button>

          {isDownloadMenuOpen && !isExporting && (
            <div
              id="result-download-menu"
              role="menu"
              aria-label="ডাউনলোড ফরম্যাট"
              className="absolute bottom-full right-0 z-50 mb-2 w-64 rounded-xl border border-slate-200 bg-white p-2 text-slate-900 shadow-xl"
            >
              {DOWNLOAD_OPTIONS.map(({ format, label, detail, Icon, color }) => (
                <button
                  key={format}
                  type="button"
                  role="menuitem"
                  onClick={() => handleDownload(format)}
                  className="group flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 ${color}`}
                  >
                    <Icon size={18} />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="font-semibold leading-tight">{label}</span>
                    <span className="text-xs text-slate-500">{detail}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={() => copyImageToClipboard()}
          disabled={isExporting}
          className="bg-[#ea580c] text-white px-6 py-3 rounded-lg hover:bg-[#b24206] transition shadow-lg flex items-center justify-center gap-2 w-full sm:w-auto disabled:opacity-50"
        >
          <Copy size={20} /> {isExporting ? "কপি হচ্ছে..." : "ক্লিপবোর্ডে কপি"}
        </button>
      </div>
    </div>
  );
};
