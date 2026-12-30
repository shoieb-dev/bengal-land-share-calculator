import { useState } from "react";
import { X, FileText, Users, Layers, Search } from "lucide-react";
import { khatiyanTemplates, KhatiyanTemplate } from "@/lib/constants/templates";
import { toBengaliNumber } from "@/lib/conversions/numberConversion";
import ConfirmDialog from "@/components/common/ConfirmDialog";

interface TemplateModalProps {
  show: boolean;
  onClose: () => void;
  onSelect: (template: KhatiyanTemplate) => void;
}

export default function TemplateModal({ show, onClose, onSelect }: TemplateModalProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [pendingTemplate, setPendingTemplate] = useState<KhatiyanTemplate | null>(null);

  if (!show) return null;

  const categories = [
    { id: "all", name: "সব", icon: Layers },
    { id: "siblings", name: "ভাইবোন", icon: Users },
    { id: "inheritance", name: "ওয়ারিশ", icon: FileText },
    { id: "custom", name: "কাস্টম", icon: Layers },
  ];

  const filteredTemplates = khatiyanTemplates.filter((template) => {
    const matchesSearch =
      template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      template.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "all" || template.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleSelectTemplate = (template: KhatiyanTemplate) => {
    setPendingTemplate(template);
  };

  const handleLoadTemplate = () => {
    if (!pendingTemplate) return;

    onSelect(pendingTemplate);
    onClose();
    setPendingTemplate(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-indigo-200 bg-white text-slate-900 shadow-2xl shadow-slate-900/20 dark:border-indigo-800 dark:bg-slate-900 dark:text-slate-100 dark:shadow-black/50">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-linear-to-r from-white to-indigo-50/70 p-4 dark:border-slate-700 dark:from-slate-900 dark:to-indigo-950/40">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-indigo-100 p-2 dark:bg-indigo-900">
              <FileText className="text-indigo-700 dark:text-indigo-300" size={24} />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">টেমপ্লেট নির্বাচন করুন</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">সাধারণ পরিস্থিতির জন্য প্রি-মেড টেমপ্লেট</p>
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

        {/* Search and Filter */}
        <div className="space-y-3 border-b border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-900/80">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={18} />
            <input
              type="text"
              placeholder="টেমপ্লেট খুঁজুন..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-10 pr-4 text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          {/* Category Filter */}
          <div className="flex gap-2 flex-wrap">
            {categories.map((cat) => {
              const Icon = cat.icon;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-4 py-2 rounded-lg transition flex items-center gap-2 text-sm ${
                    selectedCategory === cat.id
                      ? "bg-indigo-600 text-white"
                      : "border border-slate-200 bg-white text-slate-700 shadow-sm hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-indigo-700 dark:hover:bg-slate-700 dark:hover:text-white"
                  }`}
                >
                  <Icon size={16} />
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Templates Grid */}
        <div className="max-h-[calc(90vh-280px)] overflow-y-auto bg-white p-4 dark:bg-slate-900">
          {filteredTemplates.length === 0 ? (
            <div className="py-12 text-center text-slate-500 dark:text-slate-400">
              <FileText size={48} className="mx-auto mb-4 opacity-50" />
              <p>কোনো টেমপ্লেট পাওয়া যায়নি</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTemplates.map((template) => (
                <button
                  key={template.id}
                  onClick={() => handleSelectTemplate(template)}
                  className="group rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:bg-indigo-50/50 hover:shadow-md dark:border-slate-700 dark:bg-slate-800 dark:hover:border-indigo-500 dark:hover:bg-slate-800/80"
                >
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-bold text-slate-900 transition group-hover:text-indigo-700 dark:text-slate-100 dark:group-hover:text-indigo-300">
                      {template.name}
                    </h4>
                    <span
                      className={`text-xs px-2 py-1 rounded ${
                        template.category === "siblings"
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-900/70 dark:text-blue-200"
                          : template.category === "inheritance"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/70 dark:text-emerald-200"
                            : "bg-purple-100 text-purple-800 dark:bg-purple-900/70 dark:text-purple-200"
                      }`}
                    >
                      {template.category === "siblings"
                        ? "ভাইবোন"
                        : template.category === "inheritance"
                          ? "ওয়ারিশ"
                          : "কাস্টম"}
                    </span>
                  </div>

                  <p className="mb-3 text-sm text-slate-600 dark:text-slate-300">{template.description}</p>

                  <div className="flex gap-4 text-xs text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Users size={14} />
                      {toBengaliNumber(template.owners.length)} মালিক
                    </span>
                    <span className="flex items-center gap-1">
                      <Layers size={14} />
                      {toBengaliNumber(template.dags.length)} দাগ
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-950/70">
          <p className="text-center text-sm font-medium text-slate-600 dark:text-slate-300">
            টেমপ্লেট নির্বাচন করলে আপনার বর্তমান ডেটা মুছে যাবে
          </p>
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
