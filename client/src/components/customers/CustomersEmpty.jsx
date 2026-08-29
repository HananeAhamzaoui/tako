import { SearchX, Hotel, RotateCcw, Plus, ArrowLeft } from "lucide-react";

export default function CustomersEmpty({ type, onAddHotel, onResetFilters }) {
  // =====================================================
  // FILTER EMPTY
  // =====================================================

  if (type === "filters") {
    return (
      <div
        dir="rtl"
        className="
          relative
          overflow-hidden
          rounded-3xl
          border
          border-slate-200
          bg-white
          px-6
          py-14
          shadow-[0_4px_25px_rgba(15,23,42,0.04)]
          sm:px-10
        "
      >
        {/* =================================================
            BACKGROUND DECORATION
        ================================================= */}

        <div className="pointer-events-none absolute -left-20 -top-20 h-40 w-40 rounded-full bg-blue-50 blur-3xl" />

        <div className="pointer-events-none absolute -bottom-20 -right-20 h-40 w-40 rounded-full bg-amber-50 blur-3xl" />

        {/* =================================================
            CONTENT
        ================================================= */}

        <div className="relative flex flex-col items-center text-center">
          {/* ICON */}

          <div
            className="
              flex
              h-16
              w-16
              items-center
              justify-center
              rounded-2xl
              border
              border-blue-100
              bg-blue-50
              text-blue-600
              shadow-sm
            "
          >
            <SearchX size={28} strokeWidth={1.7} />
          </div>

          {/* SMALL ACCENT */}

          <div className="mt-4 flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />

            <span className="h-1.5 w-1.5 rounded-full bg-slate-200" />

            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
          </div>

          {/* TITLE */}

          <h3 className="mt-4 text-base font-bold text-slate-900">
            لا توجد نتائج مطابقة
          </h3>

          {/* DESCRIPTION */}

          <p className="mt-2 max-w-sm text-xs leading-6 text-slate-400">
            لم نعثر على أي معتمر يطابق البحث أو الفلاتر الحالية. جرّب تعديل
            الكلمات أو تغيير الفلاتر.
          </p>

          {/* ACTION */}

          <button
            type="button"
            onClick={onResetFilters}
            className="
              group
              mt-6
              inline-flex
              items-center
              gap-2
              rounded-xl
              border
              border-slate-200
              bg-white
              px-4
              py-2.5
              text-[11px]
              font-bold
              text-slate-600
              shadow-sm
              transition-all
              duration-200
              hover:border-blue-200
              hover:bg-blue-50
              hover:text-blue-600
              active:scale-[0.98]
            "
          >
            <RotateCcw
              size={13}
              strokeWidth={2}
              className="transition-transform duration-300 group-hover:-rotate-45"
            />
            إعادة ضبط الفلاتر
            <ArrowLeft
              size={12}
              strokeWidth={2}
              className="opacity-40 transition-transform duration-200 group-hover:-translate-x-0.5"
            />
          </button>
        </div>
      </div>
    );
  }

  // =====================================================
  // NO HOTELS
  // =====================================================

  return (
    <div
      dir="rtl"
      className="
        relative
        overflow-hidden
        rounded-3xl
        border
        border-slate-200
        bg-white
        px-6
        py-14
        shadow-[0_4px_25px_rgba(15,23,42,0.04)]
        sm:px-10
      "
    >
      {/* =================================================
          BACKGROUND DECORATION
      ================================================= */}

      <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-amber-50 blur-3xl" />

      <div className="pointer-events-none absolute -left-16 -bottom-16 h-40 w-40 rounded-full bg-blue-50 blur-3xl" />

      {/* =================================================
          CONTENT
      ================================================= */}

      <div className="relative flex flex-col items-center text-center">
        {/* =================================================
            HOTEL ICON
        ================================================= */}

        <div
          className="
            relative
            flex
            h-20
            w-20
            items-center
            justify-center
            rounded-3xl
            border
            border-amber-100
            bg-gradient-to-br
            from-amber-50
            to-orange-50
            text-amber-500
            shadow-sm
          "
        >
          <Hotel size={34} strokeWidth={1.6} />

          {/* PLUS BADGE */}

          <div
            className="
              absolute
              -bottom-1
              -left-1
              flex
              h-7
              w-7
              items-center
              justify-center
              rounded-full
              border-2
              border-white
              bg-blue-600
              text-white
              shadow-md
            "
          >
            <Plus size={14} strokeWidth={2.5} />
          </div>
        </div>

        {/* =================================================
            TITLE
        ================================================= */}

        <h3 className="mt-6 text-base font-bold text-slate-900">
          لا توجد فنادق في هذه الرحلة
        </h3>

        {/* =================================================
            DESCRIPTION
        ================================================= */}

        <p className="mt-2 max-w-sm text-xs leading-6 text-slate-400">
          أضف أول فندق إلى هذه الرحلة حتى تتمكن من إنشاء الغرف وتوزيع المعتمرين
          عليها.
        </p>

        {/* =================================================
            ADD HOTEL
        ================================================= */}

        <button
          type="button"
          onClick={onAddHotel}
          className="
            group
            mt-6
            inline-flex
            items-center
            gap-2
            rounded-xl
            bg-slate-900
            px-5
            py-3
            text-[11px]
            font-bold
            text-white
            shadow-lg
            shadow-slate-200
            transition-all
            duration-200
            hover:bg-blue-600
            hover:shadow-blue-200
            active:scale-[0.98]
          "
        >
          <span
            className="
              flex
              h-5
              w-5
              items-center
              justify-center
              rounded-md
              bg-white/10
              transition-colors
              group-hover:bg-white/20
            "
          >
            <Plus size={13} strokeWidth={2.5} />
          </span>
          إضافة فندق
          <ArrowLeft
            size={12}
            strokeWidth={2}
            className="
              opacity-50
              transition-transform
              duration-200
              group-hover:-translate-x-0.5
            "
          />
        </button>

        {/* =================================================
            HELPER TEXT
        ================================================= */}

        <div className="mt-5 flex items-center gap-1.5 text-[9px] text-slate-300">
          <span className="h-1 w-1 rounded-full bg-blue-400" />
          يمكنك إضافة أكثر من فندق للرحلة
          <span className="h-1 w-1 rounded-full bg-amber-400" />
        </div>
      </div>
    </div>
  );
}
