import { KhatiyanHeader } from "@/lib/types";
import {
  ClipboardList,
  Eye,
  FileDigit,
  FileText,
  House,
  Lightbulb,
  Map,
  MapPin,
  MessageSquare,
  Search,
} from "lucide-react";
import { bangladeshDistricts, surveyTypes } from "@/lib/constants/options";
import { toBengaliNumber } from "@/lib/conversions/numberConversion";
import { INPUT_BASE, LABEL_BASE } from "./formStyles";

const FIELD_ICON_CLASS = "pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sky-700 dark:text-teal-300";

interface KhatiyanHeaderFormProps {
  header: KhatiyanHeader;
  onChange: (field: keyof KhatiyanHeader, value: string) => void;
}

export default function KhatiyanHeaderForm({ header, onChange }: KhatiyanHeaderFormProps) {
  const summaryParts = [
    header.surveyType ? `${header.surveyType} খতিয়ান` : undefined,
    header.district ? `জেলা: ${header.district}` : undefined,
    header.thana ? `থানা: ${header.thana}` : undefined,
    header.khatiyanNo ? `খতিয়ান নং: ${toBengaliNumber(header.khatiyanNo)}` : undefined,
    header.mouja ? `মৌজা: ${header.mouja}` : undefined,
    header.jlNo ? `জে. এল নং: ${toBengaliNumber(header.jlNo)}` : undefined,
    header.reSaNo?.trim() ? `রে: সা: নং: ${toBengaliNumber(header.reSaNo)}` : undefined,
    header.correspondingKhatiyanNo?.trim()
      ? `সংশ্লিষ্ট খতিয়ান নং: ${toBengaliNumber(header.correspondingKhatiyanNo.trim())}`
      : undefined,
  ].filter((part): part is string => Boolean(part));
  const location = [header.district, header.thana].filter(Boolean).join(" | ");

  return (
    <div className="relative mb-6 overflow-hidden rounded-2xl border border-sky-200/80 bg-white/25 p-4 shadow-lg shadow-sky-950/5 backdrop-blur-xl md:p-5 dark:border-teal-500/20 dark:bg-slate-950/25 dark:shadow-black/25">
      <MapPin
        aria-hidden="true"
        size={150}
        strokeWidth={0.8}
        className="pointer-events-none absolute right-8 top-1/3 hidden text-emerald-600/10 dark:text-teal-300/10 lg:block"
      />
      <div className="-mx-4 -mt-4 mb-4 flex items-center justify-between gap-3 rounded-t-2xl bg-linear-to-r from-sky-800 via-sky-700 to-emerald-700 px-4 py-3 text-white dark:border-b dark:border-teal-500/20 dark:from-[#043b5c] dark:via-[#064e49] dark:to-[#043b2c] md:-mx-5 md:-mt-5 md:px-5">
        <h3 className="flex items-center text-lg font-bold">
          <span className="mr-2 flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
            <FileText size={18} />
          </span>
          খতিয়ান তথ্য
        </h3>
        <div className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-white/90 sm:text-sm">
          <MapPin size={16} className="shrink-0" aria-hidden="true" />
          <span className="truncate">{location || "জেলা | থানা/উপজেলা"}</span>
        </div>
      </div>

      <div className="relative z-10 grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-3">
        {/* Survey Type */}
        <div>
          <label className={LABEL_BASE}>সার্ভে ধরন</label>
          <div className="relative">
            <ClipboardList size={16} className={FIELD_ICON_CLASS} aria-hidden="true" />
            <select
              value={header.surveyType}
              onChange={(e) => onChange("surveyType", e.target.value)}
              className={`${INPUT_BASE} pl-10`}
            >
              <option value="">নির্বাচন করুন</option>
              {surveyTypes.map((type, index) => (
                <option key={index} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* District */}
        <div>
          <label className={LABEL_BASE}>জেলা</label>
          <div className="relative">
            <Map size={16} className={FIELD_ICON_CLASS} aria-hidden="true" />
            <select
              value={header.district}
              onChange={(e) => onChange("district", e.target.value)}
              className={`${INPUT_BASE} pl-10`}
            >
              <option value="">নির্বাচন করুন</option>
              {bangladeshDistricts.map((district, index) => (
                <option key={index} value={district}>
                  {district}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Thana */}
        <div>
          <label className={LABEL_BASE}>থানা/উপজেলা</label>
          <div className="relative">
            <MapPin size={16} className={FIELD_ICON_CLASS} aria-hidden="true" />
            <input
              type="text"
              value={header.thana}
              onChange={(e) => onChange("thana", e.target.value)}
              placeholder="যেমন: আনোয়ারা"
              className={`${INPUT_BASE} pl-10`}
            />
          </div>
        </div>

        {/* Khatian No */}
        <div>
          <label className={LABEL_BASE}>খতিয়ান নং</label>
          <div className="relative">
            <FileText size={16} className={FIELD_ICON_CLASS} aria-hidden="true" />
            <input
              type="text"
              name="khotiyan_no"
              autoComplete="on"
              value={header.khatiyanNo}
              onChange={(e) => onChange("khatiyanNo", e.target.value)}
              placeholder="যেমন: ৪৫৬"
              className={`${INPUT_BASE} pl-10`}
            />
          </div>
        </div>

        {/* Mouja */}
        <div>
          <label className={LABEL_BASE}>মৌজা</label>
          <div className="relative">
            <House size={16} className={FIELD_ICON_CLASS} aria-hidden="true" />
            <input
              type="text"
              name="mouja"
              autoComplete="on"
              value={header.mouja}
              onChange={(e) => onChange("mouja", e.target.value)}
              placeholder="যেমন: গুয়াপঞ্চক"
              className={`${INPUT_BASE} pl-10`}
            />
          </div>
        </div>

        {/* JL No */}
        <div>
          <label className={LABEL_BASE}>জে. এল নং</label>
          <div className="relative">
            <Search size={16} className={FIELD_ICON_CLASS} aria-hidden="true" />
            <input
              type="text"
              name="jlNo"
              autoComplete="on"
              value={header.jlNo}
              onChange={(e) => onChange("jlNo", e.target.value)}
              placeholder="যেমন: ১২৩"
              className={`${INPUT_BASE} pl-10`}
            />
          </div>
        </div>

        {/* Revisional Survey No */}
        <div>
          <label className={LABEL_BASE}>রে: সা: নংঃ</label>
          <div className="relative">
            <FileDigit size={16} className={FIELD_ICON_CLASS} aria-hidden="true" />
            <input
              type="text"
              value={header.reSaNo ?? ""}
              onChange={(e) => onChange("reSaNo", e.target.value)}
              placeholder="যেমন: ১২৩"
              className={`${INPUT_BASE} pl-10`}
            />
          </div>
        </div>

        <div>
          <label className={LABEL_BASE}>সংশ্লিষ্ট খতিয়ান নং (ঐচ্ছিক)</label>
          <div className="relative">
            <FileText size={16} className={FIELD_ICON_CLASS} aria-hidden="true" />
            <input
              type="text"
              value={header.correspondingKhatiyanNo ?? ""}
              onChange={(e) => onChange("correspondingKhatiyanNo", e.target.value)}
              placeholder="যেমন: আর.এস. ১২৩"
              className={`${INPUT_BASE} pl-10`}
            />
          </div>
        </div>

        <div>
          <label className={LABEL_BASE}>মন্তব্য (ঐচ্ছিক)</label>
          <div className="relative">
            <MessageSquare size={16} className={`${FIELD_ICON_CLASS} top-4 translate-y-0`} aria-hidden="true" />
            <textarea
              value={header.remarks ?? ""}
              onChange={(e) => onChange("remarks", e.target.value)}
              placeholder="এই খতিয়ান সম্পর্কে মন্তব্য লিখুন"
              rows={1}
              className={`${INPUT_BASE} resize-y pl-10`}
            />
          </div>
        </div>
      </div>

      <div className="relative z-10 mt-4 flex items-center gap-2 rounded-xl border border-sky-300/70 bg-linear-to-r from-sky-100 to-cyan-100 px-3 py-2.5 text-sm font-medium text-sky-950 dark:border-cyan-400/20 dark:from-sky-950/70 dark:to-teal-950/70 dark:text-sky-100">
        <Lightbulb size={18} className="shrink-0 text-amber-500" aria-hidden="true" />
        <span>খতিয়ানের সঠিক তথ্য দিন, এরপর মালিক ও দাগের তথ্য যোগ করুন।</span>
      </div>

      {/* Summary Display */}
      {(summaryParts.length > 0 || header.remarks?.trim()) && (
        <div className="mt-4 overflow-hidden rounded-xl border border-sky-200/80 bg-white/80 shadow-sm backdrop-blur-sm dark:border-teal-500/20 dark:bg-slate-950/45">
          <div className="flex items-center gap-2 border-b border-sky-100 bg-linear-to-r from-sky-50 to-emerald-50 px-3 py-2.5 dark:border-white/10 dark:from-slate-800/80 dark:to-emerald-950/50">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-linear-to-br from-sky-500 to-teal-600 text-white shadow-sm">
              <Eye size={15} />
            </span>
            <div>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100">খতিয়ান প্রিভিউ</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                এখানে আপনার দেওয়া তথ্যের সংক্ষিপ্ত রূপ দেখুন
              </p>
            </div>
          </div>

          <div className="p-3">
            {summaryParts.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {summaryParts.map((part) => (
                  <span
                    key={part}
                    className="rounded-lg border border-sky-200/70 bg-sky-50/80 px-2.5 py-1 text-xs font-medium leading-5 text-slate-800 shadow-sm dark:border-teal-500/20 dark:bg-slate-800/80 dark:text-slate-100"
                  >
                    {part}
                  </span>
                ))}
              </div>
            )}
            {header.remarks?.trim() && (
              <div className="mt-3 rounded-lg border-l-4 border-emerald-500 bg-emerald-50/70 px-3 py-2.5 dark:border-emerald-500 dark:bg-emerald-950/30">
                <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">মন্তব্য</p>
                <p className="mt-0.5 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-200">
                  {header.remarks.trim()}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
