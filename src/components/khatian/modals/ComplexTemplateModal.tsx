import { useState } from "react";
import { X, FileText, AlertCircle, ChevronRight } from "lucide-react";
import { Owner } from "@/lib/types";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import FamilyTreeView from "../visualization/FamilyTreeView";
import HorizontalFamilyTree from "../visualization/HorizontalFamilyTree";
import { showToast } from "@/lib/utils/toast";
import { toBengaliNumber } from "@/lib/conversions/numberConversion";

interface ComplexTemplate {
  id: string;
  name: string;
  description: string;
  scenario: string[];
  owners: Owner[];
  structure: {
    level: number;
    name: string;
    percentage: string;
    children?: { name: string; percentage: string; note?: string }[];
  }[];
  familyTree?: FamilyMember[];
}

interface FamilyMember {
  name: string;
  percentage: string;
  generation: number;
  children?: FamilyMember[];
  note?: string;
  isDeceased?: boolean;
  isMale?: boolean;
}

const complexTemplates: ComplexTemplate[] = [
  {
    id: "3-brothers-grandchildren",
    name: "৩ ভাইয়ের উত্তরসূরি",
    description: "তিন ভাইয়ের সন্তান ও নাতি-নাতনিদের মধ্যে বন্টন",
    scenario: [
      "মূল ৩ ভাই: হামিদ আলী, এয়ার আলী, আসাদ আলী (প্রত্যেকে ৩৩.৩৩%)",
      "হামিদ আলীর ১ ছেলে: আইয়ুব আলী চৌধুরী (৩৩.৩৩%)",
      "এয়ার আলীর ২ ছেলে: নওয়াব আলী ও নোয়াজেশ আলী (৩৩.৩৩%)",
      "  - নওয়াব আলীর ১ ছেলে (মহিউদ্দিন) ও ১ মেয়ে (নিরু ফাতেমা)",
      "  - নোয়াজেশ আলীর ২ ছেলে (জাহাঙ্গীর, আলমগীর) ও ১ মেয়ে (হাসিনা সুলতানা)",
      "আসাদ আলীর ১ ছেলে: আবদুস সবুর চৌধুরী (৩৩.৩৩%)",
      "এয়ার আলীর অংশ তার ২ ছেলের মধ্যে সমান (১৬.৬৭% করে)",
      "নওয়াব আলী ও নোয়াজেশ আলীর অংশ তাদের সন্তানদের মধ্যে ইসলামিক আইনে বন্টন",
    ],
    structure: [
      {
        level: 0,
        name: "১. হামিদ আলী চৌধুরীর পরিবার",
        percentage: "৩৩.৩৩%",
        children: [{ name: "আইয়ুব আলী চৌধুরী (ছেলে)", percentage: "৩৩.৩৩%", note: "একমাত্র সন্তান" }],
      },
      {
        level: 0,
        name: "২. এয়ার আলী চৌধুরীর পরিবার",
        percentage: "৩৩.৩৩%",
      },
      {
        level: 1,
        name: "ক) নওয়াব আলী চৌধুরীর অংশ",
        percentage: "১৬.৬৭%",
        children: [
          { name: "মহিউদ্দিন (ছেলে)", percentage: "১১.১১%", note: "২/৩ অংশ (ছেলে:মেয়ে = ২:১)" },
          { name: "নিরু ফাতেমা (মেয়ে)", percentage: "৫.৫৬%", note: "১/৩ অংশ" },
        ],
      },
      {
        level: 1,
        name: "খ) নোয়াজেশ আলী চৌধুরীর অংশ",
        percentage: "১৬.৬৭%",
        children: [
          { name: "জাহাঙ্গীর (ছেলে)", percentage: "৬.৬৭%", note: "২/৫ অংশ" },
          { name: "আলমগীর (ছেলে)", percentage: "৬.৬৭%", note: "২/৫ অংশ" },
          { name: "হাসিনা সুলতানা (মেয়ে)", percentage: "৩.৩৩%", note: "১/৫ অংশ" },
        ],
      },
      {
        level: 0,
        name: "৩. আসাদ আলী চৌধুরীর পরিবার",
        percentage: "৩৩.৩৩%",
        children: [{ name: "আবদুস সবুর চৌধুরী (ছেলে)", percentage: "৩৩.৩৩%", note: "একমাত্র সন্তান" }],
      },
    ],
    familyTree: [
      {
        name: "হামিদ আলী চৌধুরী",
        percentage: "৩৩.৩৩%",
        generation: 0,
        isDeceased: true,
        isMale: true,
        children: [
          {
            name: "আইয়ুব আলী চৌধুরী",
            percentage: "৩৩.৩৩%",
            generation: 1,
            note: "একমাত্র সন্তান",
            isMale: true,
          },
        ],
      },
      {
        name: "এয়ার আলী চৌধুরী",
        percentage: "৩৩.৩৩%",
        generation: 0,
        isDeceased: true,
        isMale: true,
        children: [
          {
            name: "নওয়াব আলী চৌধুরী",
            percentage: "১৬.৬৭%",
            generation: 1,
            isDeceased: true,
            isMale: true,
            note: "১ম ছেলে",
            children: [
              {
                name: "মহিউদ্দিন",
                percentage: "১১.১১%",
                generation: 2,
                note: "ছেলে",
                isMale: true,
              },
              {
                name: "নিরু ফাতেমা",
                percentage: "৫.৫৬%",
                generation: 2,
                note: "মেয়ে",
                isMale: false,
              },
            ],
          },
          {
            name: "নোয়াজেশ আলী চৌধুরী",
            percentage: "১৬.৬৭%",
            generation: 1,
            isDeceased: true,
            isMale: true,
            note: "২য় ছেলে",
            children: [
              {
                name: "জাহাঙ্গীর",
                percentage: "৬.৬৭%",
                generation: 2,
                note: "ছেলে",
                isMale: true,
              },
              {
                name: "আলমগীর",
                percentage: "৬.৬৭%",
                generation: 2,
                note: "ছেলে",
                isMale: true,
              },
              {
                name: "হাসিনা সুলতানা",
                percentage: "৩.৩৩%",
                generation: 2,
                note: "মেয়ে",
                isMale: false,
              },
            ],
          },
        ],
      },
      {
        name: "আসাদ আলী চৌধুরী",
        percentage: "৩৩.৩৩%",
        generation: 0,
        isDeceased: true,
        isMale: true,
        children: [
          {
            name: "আবদুস সবুর চৌধুরী",
            percentage: "৩৩.৩৩%",
            generation: 1,
            note: "একমাত্র সন্তান",
            isMale: true,
          },
        ],
      },
    ],
    owners: [
      { name: "আইয়ুব আলী চৌধুরী", ana: 5, gonda: 6, kora: 2, kranti: 2, til: 0 }, // 33.33%
      { name: "মহিউদ্দিন", ana: 1, gonda: 15, kora: 2, kranti: 0, til: 13 }, // 11.11%
      { name: "নিরু ফাতেমা", ana: 0, gonda: 17, kora: 3, kranti: 0, til: 7 }, // 5.56%
      { name: "জাহাঙ্গীর", ana: 1, gonda: 1, kora: 1, kranti: 1, til: 0 }, // 6.67%
      { name: "আলমগীর", ana: 1, gonda: 1, kora: 1, kranti: 1, til: 0 }, // 6.67%
      { name: "হাসিনা সুলতানা", ana: 0, gonda: 10, kora: 2, kranti: 2, til: 0 }, // 3.33%
      { name: "আবদুস সবুর চৌধুরী", ana: 5, gonda: 6, kora: 2, kranti: 2, til: 0 }, // 33.33%
    ],
  },
  {
    id: "2-brothers-1-deceased-with-wife",
    name: "২ ভাই (১ জনের স্ত্রী ও সন্তান)",
    description: "দুই ভাইয়ের একজন মৃত, তার স্ত্রী ও সন্তানদের অংশ",
    scenario: [
      "২ ভাই ছিল",
      "একজন মারা গেছেন",
      "তার স্ত্রী ও ২ সন্তান (১ ছেলে, ১ মেয়ে)",
      "স্ত্রী ১/৮ পাবে, বাকি সন্তানদের মধ্যে ২:১",
    ],
    structure: [
      {
        level: 0,
        name: "জীবিত ভাই",
        percentage: "৫০%",
      },
      {
        level: 0,
        name: "মৃত ভাইয়ের পরিবার",
        percentage: "৫০%",
        children: [
          { name: "স্ত্রী", percentage: "৬.২৫%", note: "১/৮ অংশ" },
          { name: "ছেলে", percentage: "২৯.১৭%", note: "বাকি ২/৩" },
          { name: "মেয়ে", percentage: "১৪.৫৮%", note: "বাকি ১/৩" },
        ],
      },
    ],
    owners: [
      { name: "জীবিত ভাই", ana: 8, gonda: 0, kora: 0, kranti: 0, til: 0 },
      { name: "স্ত্রী", ana: 1, gonda: 0, kora: 0, kranti: 0, til: 0 },
      { name: "ছেলে", ana: 4, gonda: 13, kora: 1, kranti: 0, til: 0 },
      { name: "মেয়ে", ana: 2, gonda: 6, kora: 2, kranti: 0, til: 0 },
    ],
  },
];

interface ComplexTemplateModalProps {
  show: boolean;
  onClose: () => void;
  onSelect: (owners: Owner[]) => void;
}

export default function ComplexTemplateModal({ show, onClose, onSelect }: ComplexTemplateModalProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<ComplexTemplate | null>(null);
  const [activeView, setActiveView] = useState<"tree" | "structure" | "scenario">("tree");
  const [pendingTemplate, setPendingTemplate] = useState<ComplexTemplate | null>(null);

  if (!show) return null;

  const handleSelect = (template: ComplexTemplate) => {
    setSelectedTemplate(template);
  };

  const handleConfirm = () => {
    if (selectedTemplate) {
      setPendingTemplate(selectedTemplate);
    }
  };

  const handleLoadTemplate = () => {
    if (!pendingTemplate) return;

    onSelect(pendingTemplate.owners);
    onClose();
    showToast(`টেমপ্লেট লোড করা হয়েছে।`, "success");
    setSelectedTemplate(null);
    setPendingTemplate(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm">
      <div className="flex h-[80vh] max-h-[95vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-purple-200 bg-white text-slate-900 shadow-2xl shadow-slate-900/20 dark:border-purple-800 dark:bg-slate-900 dark:text-slate-100 dark:shadow-black/50">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-linear-to-r from-white to-purple-50/70 p-4 dark:border-slate-700 dark:from-slate-900 dark:to-purple-950/40">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-purple-100 p-2 dark:bg-purple-900">
              <FileText className="text-purple-700 dark:text-purple-300" size={24} />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">জটিল উত্তরাধিকার টেমপ্লেট</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">একাধিক প্রজন্মের বন্টন</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X size={24} />
          </button>
        </div>

        <div className="flex min-h-0 flex-1">
          {/* Template List */}
          <div className="w-1/4 shrink-0 overflow-y-auto border-r border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-950/40">
            <h4 className="mb-3 font-semibold text-slate-700 dark:text-slate-300">টেমপ্লেট নির্বাচন করুন</h4>
            <div className="space-y-2">
              {complexTemplates.map((template) => (
                <button
                  key={template.id}
                  onClick={() => handleSelect(template)}
                  className={`w-full text-left p-4 rounded-lg transition ${
                    selectedTemplate?.id === template.id
                      ? "border-purple-300 bg-purple-50 ring-1 ring-purple-200 dark:border-purple-500 dark:bg-purple-950/60 dark:ring-purple-800"
                      : "border-slate-200 bg-white hover:border-purple-300 hover:bg-purple-50/60 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-purple-700 dark:hover:bg-slate-800"
                  } border`}
                >
                  <h5 className="mb-1 font-bold text-slate-900 dark:text-slate-100">{template.name}</h5>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{template.description}</p>
                  <div className="mt-2 text-xs text-purple-700 dark:text-purple-300">
                    {toBengaliNumber(template.owners.length)} জন মালিক
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Template Preview */}
          <div className="min-w-0 flex-1 overflow-y-auto bg-white p-6 dark:bg-slate-900">
            {selectedTemplate ? (
              <div>
                <h4 className="mb-4 text-xl font-bold text-slate-900 dark:text-slate-100">{selectedTemplate.name}</h4>
                {/* View Tabs */}
                <div className="mb-4 flex gap-2 border-b border-slate-200 dark:border-slate-700">
                  <button
                    onClick={() => setActiveView("tree")}
                    className={`px-4 py-2 font-semibold transition ${
                      activeView === "tree"
                        ? "border-b-2 border-blue-600 text-blue-700 dark:border-blue-400 dark:text-blue-300"
                        : "text-slate-600 hover:text-blue-700 dark:text-slate-400 dark:hover:text-slate-200"
                    }`}
                  >
                    পরিবার বৃক্ষ
                  </button>
                  <button
                    onClick={() => setActiveView("scenario")}
                    className={`px-4 py-2 font-semibold transition ${
                      activeView === "scenario"
                        ? "border-b-2 border-blue-600 text-blue-700 dark:border-blue-400 dark:text-blue-300"
                        : "text-slate-600 hover:text-blue-700 dark:text-slate-400 dark:hover:text-slate-200"
                    }`}
                  >
                    পরিস্থিতি
                  </button>
                  <button
                    onClick={() => setActiveView("structure")}
                    className={`px-4 py-2 font-semibold transition ${
                      activeView === "structure"
                        ? "border-b-2 border-blue-600 text-blue-700 dark:border-blue-400 dark:text-blue-300"
                        : "text-slate-600 hover:text-blue-700 dark:text-slate-400 dark:hover:text-slate-200"
                    }`}
                  >
                    বন্টন কাঠামো
                  </button>
                </div>
                {/* Family Tree View */}
                {/* {activeView === "tree" && selectedTemplate.familyTree && (
                  <FamilyTreeView tree={selectedTemplate.familyTree} />
                )} */}
                {/* Update the family tree view: */}
                {activeView === "tree" && selectedTemplate.familyTree && (
                  <HorizontalFamilyTree tree={selectedTemplate.familyTree} />
                )}
                {/* Scenario */}
                <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-950/40">
                  <h5 className="mb-2 flex items-center gap-2 font-semibold text-blue-800 dark:text-blue-200">
                    <AlertCircle size={18} />
                    পরিস্থিতি
                  </h5>
                  <ul className="space-y-1 text-sm text-slate-700 dark:text-slate-300">
                    {selectedTemplate.scenario.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <ChevronRight size={16} className="mt-0.5 flex-0 text-blue-600 dark:text-blue-400" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                {/* Structure */}
                <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/80">
                  <h5 className="mb-3 font-semibold text-slate-800 dark:text-slate-200">বন্টন কাঠামো</h5>
                  <div className="space-y-2">
                    {selectedTemplate.structure.map((item, idx) => (
                      <div key={idx}>
                        <div
                          className={`p-3 rounded ${
                            item.level === 0
                              ? "border border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-700"
                              : item.level === 1
                                ? "ml-4 border border-teal-200 bg-teal-50 dark:border-teal-800 dark:bg-[#042f3b]"
                                : "ml-6 border border-indigo-200 bg-indigo-50 dark:border-indigo-800 dark:bg-indigo-950/50"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-normal text-slate-800 dark:text-slate-100">{item.name}</span>
                            {item.percentage && (
                              <span className="font-bold text-emerald-700 dark:text-green-400">{item.percentage}</span>
                            )}
                          </div>
                        </div>

                        {item.children && (
                          <div className={`${item.level === 0 ? "ml-8" : "ml-12"} mt-2 space-y-2`}>
                            {/* Show header if this is a parent section */}
                            {item.level === 1 && (
                              <div className="mb-1 flex items-center gap-1 text-xs font-semibold text-purple-700 dark:text-purple-300">
                                <span>📋</span>
                                <span>সন্তানদের মধ্যে বন্টন (ছেলে:মেয়ে = ২:১):</span>
                              </div>
                            )}
                            {item.children.map((child, childIdx) => (
                              <div
                                key={childIdx}
                                className="rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-sm text-slate-800 dark:text-slate-200">{child.name}</span>
                                  <span className="text-sm font-semibold text-emerald-700 dark:text-green-400">
                                    {child.percentage}
                                  </span>
                                </div>
                                {child.note && (
                                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{child.note}</p>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
                {/* Final Owners */}
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-800 dark:bg-emerald-950/30">
                  <h5 className="mb-3 font-semibold text-slate-900 dark:text-slate-100">চূড়ান্ত মালিক তালিকা</h5>
                  <div className="space-y-2">
                    {selectedTemplate.owners.map((owner, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-3 rounded-lg border border-emerald-100 bg-white p-2 dark:border-emerald-900/70 dark:bg-slate-900/80"
                      >
                        <span className="text-slate-800 dark:text-slate-200">{owner.name}</span>
                        <span className="text-sm text-slate-600 dark:text-slate-300">
                          {owner.ana} আনা {owner.gonda} গন্ডা {owner.kora} কড়া
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex h-full items-center justify-center text-slate-500 dark:text-slate-400">
                <div className="text-center">
                  <FileText size={64} className="mx-auto mb-4 opacity-30" />
                  <p>বামদিক থেকে একটি টেমপ্লেট নির্বাচন করুন</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-4 border-t border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/70">
          <p className="text-sm text-slate-600 dark:text-slate-400">এই টেমপ্লেট শুধুমাত্র মালিক তালিকা লোড করবে</p>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-6 py-2 text-slate-700 transition hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              বাতিল
            </button>
            <button
              onClick={handleConfirm}
              disabled={!selectedTemplate}
              className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              টেমপ্লেট লোড করুন
            </button>
          </div>
        </div>
      </div>
      <ConfirmDialog
        open={pendingTemplate !== null}
        title="টেমপ্লেট লোড করবেন?"
        message={`"${pendingTemplate?.name ?? ""}" টেমপ্লেট লোড করবেন? বর্তমান ডেটা মুছে যাবে।`}
        confirmLabel="লোড করুন"
        destructive
        onConfirm={handleLoadTemplate}
        onCancel={() => setPendingTemplate(null)}
      />
    </div>
  );
}
