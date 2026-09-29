import { createPortal } from "react-dom";
import { X, ExternalLink, FileText, Maximize2 } from "lucide-react";

export default function DocumentPreview({ preview, onClose }) {
  if (!preview) {
    return null;
  }

  const isPdf = preview.url?.toLowerCase().includes(".pdf");

  const documentLabels = {
    passport: "جواز السفر",
    visa: "التأشيرة",
    ticket: "تذكرة السفر",
  };

  const documentLabel = documentLabels[preview.type] || "الوثيقة";

  return createPortal(
    <div
      dir="rtl"
      className="
        fixed
        inset-0
        z-[9999]
        flex
        items-center
        justify-center
        bg-slate-950/80
        p-3
        backdrop-blur-sm
        sm:p-5
      "
      onClick={onClose}
    >
      {/* =================================================
          VIEWER
      ================================================= */}

      <div
        className="
          relative
          flex
          max-h-[94vh]
          w-full
          max-w-6xl
          flex-col
          overflow-hidden
          rounded-[24px]
          border border-white/10
          bg-white
          shadow-[0_25px_80px_rgba(0,0,0,0.35)]
        "
        onClick={(event) => event.stopPropagation()}
      >
        {/* =================================================
            HEADER
        ================================================= */}

        <div
          className="
            flex
            shrink-0
            items-center
            justify-between
            gap-3
            border-b
            border-slate-100
            bg-white
            px-4
            py-3
            sm:px-5
          "
        >
          {/* TITLE */}

          <div className="flex min-w-0 items-center gap-3">
            <div
              className="
                flex h-10 w-10
                shrink-0
                items-center justify-center
                rounded-xl
                bg-blue-50
                text-[#2563EB]
              "
            >
              <FileText size={20} strokeWidth={1.9} />
            </div>

            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-slate-900">
                {documentLabel}
              </h3>

              <p className="mt-0.5 text-[10px] text-slate-400">
                معاينة الوثيقة
              </p>
            </div>
          </div>

          {/* CLOSE */}

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="
              flex h-9 w-9
              shrink-0
              items-center justify-center
              rounded-xl
              bg-slate-100
              text-slate-500
              transition
              hover:bg-red-50
              hover:text-red-500
              active:scale-95
            "
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        {/* =================================================
            DOCUMENT AREA
        ================================================= */}

        <div
          className="
            flex
            min-h-0
            flex-1
            items-center
            justify-center
            overflow-auto
            bg-slate-100
            p-3
            sm:p-5
          "
        >
          {isPdf ? (
            <div
              className="
                h-[70vh]
                w-full
                overflow-hidden
                rounded-2xl
                border
                border-slate-200
                bg-white
                shadow-sm
                sm:h-[76vh]
              "
            >
              <iframe
                src={preview.url}
                title={documentLabel}
                className="h-full w-full border-0"
              />
            </div>
          ) : (
            <div
              className="
                flex
                min-h-[60vh]
                w-full
                items-center
                justify-center
                overflow-hidden
                rounded-2xl
                border
                border-slate-200
                bg-white
                p-2
                shadow-sm
                sm:min-h-[70vh]
              "
            >
              <img
                src={preview.url}
                alt={documentLabel}
                className="
                  max-h-[72vh]
                  max-w-full
                  rounded-xl
                  object-contain
                "
              />
            </div>
          )}
        </div>

        {/* =================================================
            FOOTER
        ================================================= */}

        <div
          className="
            flex
            shrink-0
            items-center
            justify-between
            gap-3
            border-t
            border-slate-100
            bg-white
            px-4
            py-3
            sm:px-5
          "
        >
          {/* TYPE */}

          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />

            <span className="text-[10px] font-medium text-slate-400">
              {isPdf ? "ملف PDF" : "صورة"}
            </span>
          </div>

          {/* ACTIONS */}

          <div className="flex items-center gap-2">
            {/* OPEN */}

            <button
              type="button"
              onClick={() => window.open(preview.url, "_blank")}
              className="
                inline-flex
                items-center
                gap-2
                rounded-xl
                border
                border-slate-200
                bg-white
                px-3
                py-2
                text-[11px]
                font-semibold
                text-slate-600
                transition
                hover:border-blue-200
                hover:bg-blue-50
                hover:text-[#2563EB]
                active:scale-[0.98]
              "
            >
              <ExternalLink size={14} strokeWidth={2} />

              <span>فتح الملف</span>
            </button>

            {/* CLOSE */}

            <button
              type="button"
              onClick={onClose}
              className="
                inline-flex
                items-center
                gap-2
                rounded-xl
                bg-[#2563EB]
                px-4
                py-2
                text-[11px]
                font-semibold
                text-white
                shadow-sm
                shadow-blue-500/20
                transition
                hover:bg-blue-700
                active:scale-[0.98]
              "
            >
              <X size={14} strokeWidth={2} />

              <span>إغلاق</span>
            </button>
          </div>
        </div>
      </div>

      {/* =================================================
          FULLSCREEN HINT
      ================================================= */}

      <div
        className="
          pointer-events-none
          absolute
          bottom-3
          left-1/2
          hidden
          -translate-x-1/2
          items-center
          gap-1.5
          rounded-full
          bg-black/40
          px-3
          py-1.5
          text-[9px]
          text-white/70
          backdrop-blur-sm
          sm:flex
        "
      >
        <Maximize2 size={11} />

        <span>اضغط خارج النافذة للإغلاق</span>
      </div>
    </div>,
    document.body,
  );
}
