import { ChevronRight, ChevronLeft, Save, Loader2 } from "lucide-react";

export default function Footer({
  currentPage,
  totalPages,
  previousPage,
  nextPage,
  save,
  saving,
  creatingSource,
  programsLoading,
  accountsLoading,
  sourcesLoading,
  isEdit,
}) {
  const loading =
    saving ||
    creatingSource ||
    programsLoading ||
    accountsLoading ||
    sourcesLoading;

  const isFirstPage = currentPage === 1;

  const isLastPage = currentPage === totalPages;

  return (
    <div className="border-t border-slate-100 bg-white px-6 py-4">
      <div className="flex items-center justify-between">
        {/* ===================================================
            PREVIOUS
        =================================================== */}

        <button
          type="button"
          onClick={previousPage}
          disabled={loading || isFirstPage}
          className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft size={17} />
          السابق
        </button>

        {/* ===================================================
            PAGE INDICATOR
        =================================================== */}

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            {Array.from({ length: totalPages }, (_, index) => {
              const page = index + 1;

              return (
                <div
                  key={page}
                  className={`h-2 rounded-full transition-all ${
                    page === currentPage
                      ? "w-6 bg-blue-600"
                      : "w-2 bg-slate-200"
                  }`}
                />
              );
            })}
          </div>

          <span className="text-xs font-bold text-slate-400">
            {currentPage} / {totalPages}
          </span>
        </div>

        {/* ===================================================
            NEXT / SAVE
        =================================================== */}

        {isLastPage ? (
          <button
            type="button"
            onClick={save}
            disabled={loading}
            className="flex h-11 items-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                جاري الحفظ...
              </>
            ) : (
              <>
                <Save size={17} />

                {isEdit ? "حفظ التعديلات" : "حفظ المعتمر"}
              </>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={nextPage}
            disabled={loading}
            className="flex h-11 items-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            التالي
            <ChevronRight size={17} />
          </button>
        )}
      </div>
    </div>
  );
}
