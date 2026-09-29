import { UserRound, Plus } from "lucide-react";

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
  const getSourceTypeLabel = (source) => {
    if (!source) return "-";

    if (source.type === "agency") return "وكالة";
    if (source.type === "person") return "شخص";

    return "-";
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      {/* =====================================================
          HEADER
      ===================================================== */}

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

      {/* =====================================================
          MODE
      ===================================================== */}

      <div className="mb-4 grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={saving}
          onClick={() => setSourceMode("existing")}
          className={`rounded-xl border p-3 transition ${
            sourceMode === "existing"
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
          className={`rounded-xl border p-3 transition ${
            sourceMode === "new"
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

      {/* =====================================================
          EXISTING SOURCE
      ===================================================== */}

      {sourceMode === "existing" && (
        <div className="space-y-4">
          <div>
            <label className={labelClass}>
              اختيار العميل
            </label>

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

              {sources.map((source) => (
                <option key={source._id} value={source._id}>
                  {source.name || "بدون اسم"}
                  {" — "}
                  {getSourceTypeLabel(source)}
                </option>
              ))}
            </select>
          </div>

          {selectedSource && (
            <div className="rounded-xl bg-slate-50 p-4">
              <div className="grid grid-cols-2 gap-3">
                {/* NAME */}

                <div>
                  <p className="text-[10px] font-bold text-slate-400">
                    الاسم
                  </p>

                  <p className="mt-1 text-sm font-semibold text-slate-700">
                    {selectedSource.name || "بدون اسم"}
                  </p>
                </div>

                {/* TYPE */}

                <div>
                  <p className="text-[10px] font-bold text-slate-400">
                    النوع
                  </p>

                  <p className="mt-1 text-sm font-semibold text-slate-700">
                    {getSourceTypeLabel(selectedSource)}
                  </p>
                </div>

                {/* PHONE */}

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

      {/* =====================================================
          NEW SOURCE

          Nothing is created here.
          The data stays locally in newSource until the
          customer is finally saved.
      ===================================================== */}

      {sourceMode === "new" && (
        <div className="space-y-4 rounded-xl bg-slate-50 p-4">
          <div className="grid grid-cols-2 gap-4">
            {/* TYPE */}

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
                <option value="person">
                  شخص
                </option>

                <option value="agency">
                  وكالة
                </option>
              </select>
            </div>

            {/* NAME */}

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

          {/* PHONE */}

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