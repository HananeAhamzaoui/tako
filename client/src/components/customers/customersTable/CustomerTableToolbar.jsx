import {
  Check,
  Download,
  RotateCcw,
  X,
} from "lucide-react";

export default function CustomerTableToolbar({
  selectableCustomerIds = [],
  selectedCount,
  allVisibleSelected,
  onSelectAll,
  onClearSelection,
  activeFilterCount,
  hasActiveSort,
  clearSort,
  clearAllFilters,
  resetTable,
  filteredCount,
  totalCount,
  onExport,
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-gradient-to-r from-blue-50 via-white to-indigo-50 p-4 shadow-sm">

      {/* =================================================
          TITLE
      ================================================= */}

      <div>
        <h2 className="text-lg font-bold text-blue-900">
          قائمة المعتمرين
        </h2>

        <p className="mt-1 text-sm font-medium text-blue-600">
          جميع بيانات المعتمرين والوثائق والإقامة
        </p>
      </div>

      {/* =================================================
          ACTIONS
      ================================================= */}

      <div className="flex flex-wrap items-center gap-2">

        {/* SELECT ALL */}

        {selectableCustomerIds.length > 0 && (
          <button
            type="button"
            onClick={onSelectAll}
            className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm font-medium text-blue-700 shadow-sm transition hover:border-blue-300 hover:bg-blue-50"
          >
            <Check className="h-4 w-4 text-blue-600" />

            {allVisibleSelected
              ? "إلغاء تحديد الكل"
              : "تحديد الكل"}
          </button>
        )}

        {/* SELECTED */}

        {selectedCount > 0 && (
          <button
            type="button"
            onClick={onClearSelection}
            className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100"
          >
            <X className="h-4 w-4" />

            {selectedCount} محدد
          </button>
        )}

        {/* FILTERS */}

        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-700 transition hover:bg-amber-100"
          >
            <X className="h-4 w-4" />

            {activeFilterCount} فلاتر
          </button>
        )}

        {/* SORT */}

        {hasActiveSort && (
          <button
            type="button"
            onClick={clearSort}
            className="inline-flex items-center gap-2 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-sm font-semibold text-violet-700 transition hover:bg-violet-100"
          >
            <X className="h-4 w-4" />

            إلغاء الترتيب
          </button>
        )}

        {/* RESET */}

        {(activeFilterCount > 0 || hasActiveSort) && (
          <button
            type="button"
            onClick={resetTable}
            className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
          >
            <RotateCcw className="h-4 w-4" />

            إعادة ضبط
          </button>
        )}

        {/* COUNT */}

        <div className="rounded-lg border border-blue-200 bg-blue-100 px-3 py-2 text-sm font-semibold text-blue-800">
          <span className="font-bold">
            {filteredCount}
          </span>

          <span className="mx-1 text-blue-400">
            /
          </span>

          <span>
            {totalCount}
          </span>

          <span className="mr-1 text-blue-700">
            معتمر
          </span>
        </div>

        {/* EXPORT */}

        <button
          type="button"
          onClick={onExport}
          disabled={filteredCount === 0}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download className="h-4 w-4" />

          تصدير Excel
        </button>
      </div>
    </div>
  );
}