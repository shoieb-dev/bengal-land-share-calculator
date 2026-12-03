import { useState, useEffect } from "react";
import { Check, Clock, LoaderCircle, Save } from "lucide-react";
import { formatTimeAgo } from "@/lib/utils/storage";

interface AutoSaveIndicatorProps {
  lastSaved: Date | null;
  isSaving: boolean;
  autoSaveEnabled: boolean;
  onToggleAutoSave: (enabled: boolean) => void;
}

export default function AutoSaveIndicator({
  lastSaved,
  isSaving,
  autoSaveEnabled,
  onToggleAutoSave,
}: AutoSaveIndicatorProps) {
  const [timeAgo, setTimeAgo] = useState<string>("");

  useEffect(() => {
    if (lastSaved) {
      setTimeAgo(formatTimeAgo(lastSaved));
      const interval = setInterval(() => {
        setTimeAgo(formatTimeAgo(lastSaved));
      }, 30000); // Update every 30 seconds

      return () => clearInterval(interval);
    }
  }, [lastSaved]);

  return (
    <div className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-2 dark:border-slate-700">
      <label htmlFor="auto-save" className="flex cursor-pointer items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300">
        <input
          type="checkbox"
          id="auto-save"
          checked={autoSaveEnabled}
          onChange={(e) => onToggleAutoSave(e.target.checked)}
          className="h-3.5 w-3.5 accent-indigo-600"
        />
        অটো-সেভ
      </label>
      {autoSaveEnabled && (
        <span className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400" aria-live="polite">
          {isSaving ? (
            <>
              <LoaderCircle className="animate-spin text-blue-500 dark:text-blue-400" size={14} />
              <span className="hidden md:inline">সংরক্ষণ হচ্ছে</span>
            </>
          ) : lastSaved ? (
            <>
              <Check className="text-green-600 dark:text-green-400" size={14} />
              <Clock size={12} />
              <span>{timeAgo || "সংরক্ষিত"}</span>
            </>
          ) : (
            <>
              <Save size={14} />
              <span>সংরক্ষিত</span>
            </>
          )}
        </span>
      )}
    </div>
  );
}
