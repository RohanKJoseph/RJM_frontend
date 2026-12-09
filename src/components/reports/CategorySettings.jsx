import React, { useEffect, useState } from "react";
import { Plus, RotateCcw, Save, X } from "lucide-react";
import { get, put } from "../../lib/api";

export default function CategorySettings({ open, onClose, onSaved }) {
  const [categories, setCategories] = useState([]);
  const [defaults, setDefaults] = useState([]);
  const [draft, setDraft] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return undefined;

    let alive = true;

    setLoading(true);
    setError(null);

    get("/api/categories")
      .then((result) => {
        if (!alive) return;

        setCategories(result.categories || []);
        setDefaults(result.defaults || []);
        setDraft({});
      })
      .catch((err) => {
        if (alive) setError(err.message || "Failed to load categories");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [open]);

  if (!open) return null;

  const updateKeywords = (key, keywords) => {
    setCategories((current) =>
      current.map((category) =>
        category.key === key ? { ...category, keywords } : category
      )
    );
  };

  const addKeyword = (key) => {
    const value = String(draft[key] || "").trim().toLowerCase();

    if (!value) return;

    const category = categories.find((item) => item.key === key);

    if (!category) return;

    if (!category.keywords.includes(value)) {
      updateKeywords(key, [...category.keywords, value]);
    }

    setDraft((current) => ({ ...current, [key]: "" }));
  };

  const removeKeyword = (key, keyword) => {
    const category = categories.find((item) => item.key === key);

    if (!category) return;

    updateKeywords(
      key,
      category.keywords.filter((item) => item !== keyword)
    );
  };

  const save = async () => {
    setSaving(true);
    setError(null);

    try {
      const result = await put("/api/categories", { categories });

      if (onSaved) {
        onSaved(result.categories);
      }

      onClose();
    } catch (err) {
      setError(err.message || "Failed to save categories");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-3xl max-h-[90vh] bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Activity categories
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Keywords are matched against the app and window title.
              Earlier categories win when keywords overlap.
            </p>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {loading && (
            <p className="text-sm text-slate-400">Loading categories...</p>
          )}

          {categories.map((category) => (
            <div
              key={category.key}
              className="rounded-2xl border border-slate-200 p-4"
            >
              <div className="flex items-center gap-2 mb-3">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ background: category.color }}
                />
                <p className="text-sm font-bold text-slate-700">
                  {category.label}
                </p>
                <span className="text-[10px] uppercase tracking-wider text-slate-400">
                  {category.key}
                </span>
              </div>

              {category.key === "neutral" ? (
                <p className="text-xs text-slate-400">
                  Fallback category for anything that does not match a
                  keyword.
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    {category.keywords.map((keyword) => (
                      <button
                        key={keyword}
                        onClick={() =>
                          removeKeyword(category.key, keyword)
                        }
                        className="group flex items-center gap-1 rounded-full bg-slate-100 hover:bg-red-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:text-red-600 transition"
                        title="Remove keyword"
                      >
                        {keyword}
                        <X
                          size={11}
                          className="text-slate-400 group-hover:text-red-500"
                        />
                      </button>
                    ))}

                    {category.keywords.length === 0 && (
                      <span className="text-[11px] text-slate-300">
                        No keywords yet
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 mt-3">
                    <input
                      value={draft[category.key] || ""}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          [category.key]: event.target.value,
                        }))
                      }
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          addKeyword(category.key);
                        }
                      }}
                      placeholder="Add keyword, e.g. figma"
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                    />
                    <button
                      onClick={() => addKeyword(category.key)}
                      className="flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition"
                    >
                      <Plus size={13} />
                      Add
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50">
          <button
            onClick={() => {
              setCategories(defaults);
              setDraft({});
            }}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:border-slate-300 transition disabled:opacity-50"
          >
            <RotateCcw size={14} />
            Reset to defaults
          </button>

          <button
            onClick={save}
            disabled={saving || loading}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition"
          >
            <Save size={14} />
            {saving ? "Saving..." : "Save categories"}
          </button>
        </div>
      </div>
    </div>
  );
}
