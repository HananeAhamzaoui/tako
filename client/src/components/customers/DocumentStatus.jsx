import { Upload, Pencil } from "lucide-react";

export default function DocumentStatus({
  type,
  label,
  required,
  image,
  number,
  expiryInfo,
  isSaving,
  onAdd,
  onPreview,
  canUpdate,
  needsHousing,
}) {
  const hasImage = !!image;

  // =====================================================
  // STATUS
  // =====================================================

  const getStatus = () => {
    // ===================================================
    // HOUSING
    // ===================================================

    if (type === "housing") {
      return needsHousing
        ? {
          text: "مع السكن",
          color: "green",
        }
        : {
          text: "بلا سكن",
          color: "red",
        };
    }

    // ===================================================
    // NOT REQUIRED
    // ===================================================

    if (required === false) {
      if (type === "visa") {
        return {
          text: "التأشيرة غير مطلوبة",
          color: "red",
        };
      }

      if (type === "ticket") {
        return {
          text: "التذكرة غير مطلوبة",
          color: "red",
        };
      }

      return {
        text: "غير مطلوب",
        color: "red",
      };
    }

    // ===================================================
    // PASSPORT
    // ===================================================

    if (type === "passport") {
      if (hasImage) {
        let color = "green";

        if (expiryInfo?.className === "text-red-500") {
          color = "red";
        } else if (expiryInfo?.className === "text-amber-500") {
          color = "yellow";
        } else if (expiryInfo?.className === "text-emerald-500") {
          color = "green";
        }

        return {
          text: (
            <>
              {number || "مكتملة"}
              {expiryInfo?.date && (
                <span className={`mr-1 ${expiryInfo.className}`}>
                  ({expiryInfo.date})
                </span>
              )}
            </>
          ),
          color,
        };
      }

      return {
        text: "في انتظار الجواز",
        color: "yellow",
      };
    }

    // ===================================================
    // VISA
    // ===================================================

    if (type === "visa") {
      if (hasImage) {
        return {
          text: "تم إصدار التأشيرة",
          color: "green",
        };
      }

      return {
        text: "في انتظار التأشيرة",
        color: "yellow",
      };
    }

    // ===================================================
    // TICKET
    // ===================================================

    if (type === "ticket") {
      if (hasImage) {
        return {
          text: "تم إصدار التذكرة",
          color: "green",
        };
      }

      return {
        text: "في انتظار التذكرة",
        color: "yellow",
      };
    }

    return {
      text: hasImage ? "مكتملة" : "في الانتظار",
      color: hasImage ? "green" : "yellow",
    };
  };

  const currentStatus = getStatus();

  // =====================================================
  // COLORS
  // =====================================================

  const getStatusClass = () => {
    switch (currentStatus.color) {
      case "green":
        return {
          wrapper:
            "border-emerald-200 bg-emerald-50 hover:border-emerald-300 hover:bg-emerald-100/70",
          text: "text-emerald-700",
          dot: "bg-emerald-500",
        };

      case "yellow":
        return {
          wrapper:
            "border-amber-200 bg-amber-50 hover:border-amber-300 hover:bg-amber-100/70",
          text: "text-amber-700",
          dot: "bg-amber-500",
        };

      case "red":
        return {
          wrapper:
            "border-red-200 bg-red-50 hover:border-red-300 hover:bg-red-100/70",
          text: "text-red-600",
          dot: "bg-red-500",
        };

      default:
        return {
          wrapper: "border-slate-200 bg-slate-50 hover:border-slate-300",
          text: "text-slate-600",
          dot: "bg-slate-400",
        };
    }
  };

  const colors = getStatusClass();

  // =====================================================
  // PREVIEW
  // =====================================================

  const handlePreview = () => {
    if (!hasImage || !onPreview) {
      return;
    }

    onPreview(type, image);
  };

  // =====================================================
  // ADD / EDIT
  // ONLY PASSPORT
  // =====================================================

  const handleAction = (event) => {
    event.stopPropagation();

    if (isSaving) {
      return;
    }

    onAdd?.();
  };

  // =====================================================
  // RETURN
  // =====================================================

  return (
    <div
      dir="rtl"
      className="
        relative
        overflow-hidden
        rounded-[12px]
        border
        border-slate-200
        bg-white
        p-1.5
        shadow-[0_2px_8px_rgba(15,23,42,0.03)]
        transition-all
        duration-200
        hover:border-slate-300
        hover:shadow-[0_4px_14px_rgba(15,23,42,0.05)]
      "
    >
      <div className="flex items-center gap-1">
        {/* =================================================
            STATUS
        ================================================= */}

        <button
          type="button"
          onClick={handlePreview}
          disabled={!hasImage}
          className={`
            flex
            min-w-0
            flex-1
            items-center
            gap-1.5
            rounded-lg
            border
            px-1.5
            py-1.5
            text-right
            transition-all
            duration-200
            ${colors.wrapper}
            ${hasImage
              ? "cursor-pointer active:scale-[0.99]"
              : "cursor-default"
            }
          `}
        >
          <span
            className={`
              h-1.5
              w-1.5
              shrink-0
              rounded-full
              ${colors.dot}
            `}
          />

          <span
            className={`
              min-w-0
              flex-1
              truncate
              text-[11px]
              font-bold
              leading-3
              ${colors.text}
            `}
          >
            {currentStatus.text}
          </span>
        </button>

        {/* =================================================
            ADD / EDIT
            PASSPORT ONLY
        ================================================= */}

        {type === "passport" && canUpdate && (
          <button
            type="button"
            onClick={handleAction}
            disabled={isSaving}
            aria-label={hasImage ? "Modifier" : "Ajouter"}
            title={hasImage ? "Modifier" : "Ajouter"}
            className="
              flex
              h-7
              w-7
              shrink-0
              items-center
              justify-center
              rounded-lg
              border
              border-slate-200
              bg-slate-50
              text-slate-500
              transition-all
              duration-200
              hover:border-blue-200
              hover:bg-blue-50
              hover:text-blue-600
              active:scale-95
              disabled:cursor-not-allowed
              disabled:opacity-40
            "
          >
            {hasImage ? (
              <Pencil size={11} strokeWidth={2} />
            ) : (
              <Upload size={11} strokeWidth={2} />
            )}
          </button>
        )}
      </div>
    </div>
  );
}