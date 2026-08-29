import { LoaderCircle, Database } from "lucide-react";

export default function CustomersLoading() {
  return (
    <div
      dir="rtl"
      className="
        relative
        overflow-hidden
        rounded-[22px]
        border border-slate-200/80
        bg-white
        px-6 py-14
        text-center
        shadow-[0_8px_30px_rgba(15,23,42,0.05)]
      "
    >
      {/* TOP ACCENT */}

      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-l from-[#2563EB] via-[#3B82F6] to-[#F97316]" />

      {/* ICON */}

      <div
        className="
          mx-auto
          flex h-16 w-16
          items-center justify-center
          rounded-2xl
          bg-blue-50
          text-[#2563EB]
          shadow-sm
        "
      >
        <Database size={27} strokeWidth={1.8} />
      </div>

      {/* LOADER */}

      <div className="mt-5 flex items-center justify-center">
        <LoaderCircle
          size={25}
          strokeWidth={2.2}
          className="animate-spin text-[#2563EB]"
        />
      </div>

      {/* TEXT */}

      <div className="mt-3">
        <p className="text-sm font-bold text-slate-800">جاري تحميل البيانات</p>

        <p className="mt-1.5 text-xs text-slate-400">
          يتم تجهيز الفنادق والغرف وبيانات المعتمرين...
        </p>
      </div>

      {/* LOADING DOTS */}

      <div className="mt-5 flex items-center justify-center gap-1.5">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#2563EB]" />

        <span
          className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#3B82F6]"
          style={{ animationDelay: "150ms" }}
        />

        <span
          className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#F97316]"
          style={{ animationDelay: "300ms" }}
        />
      </div>
    </div>
  );
}
