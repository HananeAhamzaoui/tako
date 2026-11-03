
import { useMemo, useState } from "react";
import {
  UserRound,
  Plus,
  Search,
  X,
  SlidersHorizontal,
} from "lucide-react";

export default function SourceSelector({
  sourceMode,
  setSourceMode,

  newSource,
  updateNewSource,

  currentSourceId,
  updateSource,

  selectedSource,
  sources,
  sourcesLoading,

  saving,

  inputClass,
  labelClass,
}) {
  const [showSearch, setShowSearch] = useState(false);
  const [search, setSearch] = useState("");

  const getSourceTypeLabel = (source) => {
    if (!source) return "-";

    if (source.type === "agency") return "وكالة";
    if (source.type === "person") return "شخص";

    return "-";
  };

  const filteredSources = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return sources;

    return sources.filter((source) => {
      const name = String(source.name || "").toLowerCase();
      const phone = String(source.phone || "").toLowerCase();
      const type = getSourceTypeLabel(source).toLowerCase();

      return (
        name.includes(query) ||
        phone.includes(query) ||
        type.includes(query)
      );
    });
  }, [sources, search]);

  const toggleSearch = () => {
    setShowSearch((prev) => !prev);
    setSearch("");
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      {/* HEADER */}

      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <UserRound size={18} />
        </div>

        <div>
          <p className="text-sm font-bold text-slate-800">
            عميل المعتمر
          </p>

          <p className="text-[11px] text-slate-400">
            من أين جاء هذا المعتمر؟
          </p>
        </div>
      </div>

      {/* MODE */}

      <div className="mb-4 grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={saving}
          onClick={() => setSourceMode("existing")}
          className={`rounded-xl border p-3 transition ${sourceMode === "existing"
              ? "border-indigo-300 bg-indigo-50"
              : "border-slate-200 hover:border-slate-300"
            }`}
        >
          <div className="flex items-center gap-2">
            <UserRound
              size={16}
              className={
                sourceMode === "existing"
                  ? "text-indigo-600"
                  : "text-slate-400"
              }
            />

            <span className="text-xs font-bold text-slate-700">
              عميل موجود
            </span>
          </div>
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={() => setSourceMode("new")}
          className={`rounded-xl border p-3 transition ${sourceMode === "new"
              ? "border-indigo-300 bg-indigo-50"
              : "border-slate-200 hover:border-slate-300"
            }`}
        >
          <div className="flex items-center gap-2">
            <Plus
              size={16}
              className={
                sourceMode === "new"
                  ? "text-indigo-600"
                  : "text-slate-400"
              }
            />

            <span className="text-xs font-bold text-slate-700">
              عميل جديد
            </span>
          </div>
        </button>
      </div>

      {/* EXISTING SOURCE */}

      {sourceMode === "existing" && (
        <div className="space-y-4">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className={labelClass}>
                اختيار العميل
              </label>

              <button
                type="button"
                disabled={saving || sourcesLoading}
                onClick={toggleSearch}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold transition ${showSearch
                    ? "border-indigo-200 bg-indigo-50 text-indigo-600"
                    : "border-slate-200 bg-white text-slate-500 hover:border-indigo-200 hover:text-indigo-600"
                  }`}
              >
                {showSearch ? (
                  <X size={14} />
                ) : (
                  <SlidersHorizontal size={14} />
                )}

                {showSearch ? "إغلاق البحث" : "بحث / تصفية"}
              </button>
            </div>

            {/* SEARCH INPUT */}

            {showSearch && (
              <div className="relative mb-3">
                <Search
                  size={16}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  disabled={saving}
                  autoFocus
                  placeholder="ابحث بالاسم أو الهاتف أو النوع..."
                  className={`${inputClass} pr-10 pl-10`}
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            )}

            {/* SELECT */}

            <select
              value={currentSourceId || ""}
              onChange={(e) => updateSource(e.target.value)}
              disabled={saving || sourcesLoading}
              className={inputClass}
            >
              <option value="">
                {sourcesLoading
                  ? "جاري تحميل العملاء..."
                  : "بدون عميل"}
              </option>

              {filteredSources.map((source) => (
                <option key={source._id} value={source._id}>
                  {source.name || "بدون اسم"}
                  {" — "}
                  {getSourceTypeLabel(source)}
                </option>
              ))}
            </select>

            {showSearch && (
              <p className="mt-2 text-[11px] text-slate-400">
                {filteredSources.length} عميل من أصل {sources.length}
              </p>
            )}
          </div>

          {/* SELECTED SOURCE */}

          {selectedSource && (
            <div className="rounded-xl bg-slate-50 p-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[10px] font-bold text-slate-400">
                    الاسم
                  </p>

                  <p className="mt-1 text-sm font-semibold text-slate-700">
                    {selectedSource.name || "بدون اسم"}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] font-bold text-slate-400">
                    النوع
                  </p>

                  <p className="mt-1 text-sm font-semibold text-slate-700">
                    {getSourceTypeLabel(selectedSource)}
                  </p>
                </div>

                {selectedSource.phone && (
                  <div>
                    <p className="text-[10px] font-bold text-slate-400">
                      الهاتف
                    </p>

                    <p className="mt-1 text-sm font-semibold text-slate-700">
                      {selectedSource.phone}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* NEW SOURCE */}

      {sourceMode === "new" && (
        <div className="space-y-4 rounded-xl bg-slate-50 p-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>
                نوع العميل
              </label>

              <select
                value={newSource.type}
                onChange={(e) =>
                  updateNewSource("type", e.target.value)
                }
                disabled={saving}
                className={inputClass}
              >
                <option value="person">شخص</option>
                <option value="agency">وكالة</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>
                الاسم
              </label>

              <input
                type="text"
                value={newSource.name}
                onChange={(e) =>
                  updateNewSource("name", e.target.value)
                }
                disabled={saving}
                placeholder="اسم العميل"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>
              الهاتف
            </label>

            <input
              type="text"
              value={newSource.phone}
              onChange={(e) =>
                updateNewSource("phone", e.target.value)
              }
              disabled={saving}
              placeholder="رقم الهاتف"
              className={inputClass}
            />
          </div>
        </div>
      )}
    </div>
  );
}
