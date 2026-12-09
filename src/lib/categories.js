export const CATEGORY_META = {
  productive: {
    label: "Productive",
    color: "#4f46e5",
    chip: "bg-indigo-50 text-indigo-600",
    dot: "bg-indigo-500",
  },
  communication: {
    label: "Communication",
    color: "#0ea5e9",
    chip: "bg-sky-50 text-sky-600",
    dot: "bg-sky-500",
  },
  distracting: {
    label: "Distracting",
    color: "#ef4444",
    chip: "bg-red-50 text-red-600",
    dot: "bg-red-500",
  },
  private: {
    label: "Private",
    color: "#f59e0b",
    chip: "bg-amber-50 text-amber-600",
    dot: "bg-amber-500",
  },
  neutral: {
    label: "Neutral",
    color: "#94a3b8",
    chip: "bg-slate-100 text-slate-500",
    dot: "bg-slate-400",
  },
};

export function categoryMeta(key) {
  return (
    CATEGORY_META[key] || {
      label: key || "Other",
      color: "#94a3b8",
      chip: "bg-slate-100 text-slate-500",
      dot: "bg-slate-400",
    }
  );
}
