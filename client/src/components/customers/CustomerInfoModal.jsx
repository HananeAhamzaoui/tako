
import { createPortal } from "react-dom";

import {
  X,
  UserRound,
  Plane,
  WalletCards,
  ShieldCheck,
  FileText,
  StickyNote,
  CheckCircle2,
  CircleAlert,
  UserCircle,
} from "lucide-react";

import { formatDate } from "../../utils/date";

export default function CustomerInfoModal({ customer, close }) {
  if (!customer) {
    return null;
  }

  // =====================================================
  // CUSTOMER NAMES
  // =====================================================

  const fullArabicName = `${customer.arFirstName || ""} ${customer.arLastName || ""
    }`.trim();

  const fullFrenchName = `${customer.frFirstName || ""} ${customer.frLastName || ""
    }`.trim();

  // =====================================================
  // POPULATED DATA
  // =====================================================

  const trip =
    customer.tripId && typeof customer.tripId === "object"
      ? customer.tripId
      : null;

  const room =
    customer.roomId && typeof customer.roomId === "object"
      ? customer.roomId
      : null;

  const hotel =
    room?.hotelId && typeof room.hotelId === "object"
      ? room.hotelId
      : null;

  const account =
    customer.accountId && typeof customer.accountId === "object"
      ? customer.accountId
      : null;

  // sourceId belongs directly to CUSTOMER
  const source =
    customer.sourceId && typeof customer.sourceId === "object"
      ? customer.sourceId
      : null;

  const program =
    customer.programId && typeof customer.programId === "object"
      ? customer.programId
      : null;

  const passport =
    customer.passportId && typeof customer.passportId === "object"
      ? customer.passportId
      : null;

  // =====================================================
  // STATUS
  // =====================================================

  const isConfirmed = Boolean(customer.confirmed);

  // =====================================================
  // HELPERS
  // =====================================================

  const formatPassportExpiryDate = (value) => {
    if (!value) {
      return "-";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleDateString("fr-MA");
  };

  const getPassportExpiryColor = (value) => {
    if (!value) {
      return "";
    }

    const expiryDate = new Date(value);

    if (Number.isNaN(expiryDate.getTime())) {
      return "";
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    expiryDate.setHours(0, 0, 0, 0);

    const sixMonthsFromNow = new Date(today);
    sixMonthsFromNow.setMonth(sixMonthsFromNow.getMonth() + 6);

    const oneYearFromNow = new Date(today);
    oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1);

    if (expiryDate >= oneYearFromNow) {
      return "text-emerald-600";
    }

    if (expiryDate >= sixMonthsFromNow) {
      return "text-[#D17146]";
    }

    return "text-red-600";
  };

  const formatPrice = (value) => {
    if (value === undefined || value === null || value === "") {
      return "-";
    }

    const number = Number(value);

    if (Number.isNaN(number)) {
      return value;
    }

    return `${number.toLocaleString("fr-MA")} DH`;
  };

  // =====================================================
  // ACCOUNT TYPE
  // =====================================================

  const getAccountType = (type) => {
    if (type === "family") {
      return "عائلي";
    }

    if (type === "solo") {
      return "فردي";
    }

    return "-";
  };

  // =====================================================
  // ROOM TYPE
  // =====================================================

  const getRoomType = (type) => {
    return type || "-";
  };

  // =====================================================
  // ROOM CAPACITY
  // =====================================================

  const getRoomCapacity = (capacity) => {
    if (
      capacity === undefined ||
      capacity === null ||
      capacity === ""
    ) {
      return "-";
    }

    const number = Number(capacity);

    if (Number.isNaN(number)) {
      return capacity;
    }

    const labels = {
      1: "فردية",
      2: "ثنائية",
      3: "ثلاثية",
      4: "رباعية",
      5: "خماسية",
    };

    return labels[number] || `${number} أفراد`;
  };

  // =====================================================
  // RESPONSIBLE CUSTOMER
  // =====================================================

  const getResponsibleName = () => {
    const responsible = account?.responsibleCustomerId;

    if (!responsible) {
      return account?.type === "solo" ? "المعتمر نفسه" : "-";
    }

    if (typeof responsible === "string") {
      return responsible;
    }

    const arabicName = `${responsible.arFirstName || ""} ${responsible.arLastName || ""
      }`.trim();

    const frenchName = `${responsible.frFirstName || ""} ${responsible.frLastName || ""
      }`.trim();

    return arabicName || frenchName || "-";
  };

  // =====================================================
  // SOURCE
  // =====================================================

  const getSourceName = () => {
    if (!source) {
      return "-";
    }

    if (source.name) {
      return source.name;
    }

    const arabicName = `${source.arFirstName || ""} ${source.arLastName || ""
      }`.trim();

    const frenchName = `${source.frFirstName || ""} ${source.frLastName || ""
      }`.trim();

    return arabicName || frenchName || "-";
  };

  const getSourceType = (type) => {
    if (type === "person") {
      return "شخص";
    }

    if (type === "agency") {
      return "وكالة";
    }

    return type || "-";
  };

  // =====================================================
  // PROGRAM NAME
  // =====================================================

  const getProgramName = () => {
    if (!program) {
      return "-";
    }

    return program.name || program.title || program.number || "-";
  };

  // =====================================================
  // CREATOR
  // =====================================================

  const createdBy =
    typeof customer.createdBy === "object"
      ? customer.createdBy
      : null;

  const createdByName =
    createdBy?.username ||
    createdBy?.name ||
    (typeof customer.createdBy === "string"
      ? customer.createdBy
      : "-");

  // =====================================================
  // NOTES
  // =====================================================

  const notes = Array.isArray(customer.note)
    ? customer.note.filter(Boolean)
    : customer.note
      ? [customer.note]
      : [];

  // =====================================================
  // REUSABLE COMPONENTS
  // =====================================================

  const InfoItem = ({
    label,
    value,
    dir,
    valueClassName = "",
  }) => (
    <div
      className="
        rounded-xl
        border
        border-slate-200
        bg-slate-50
        px-3.5
        py-3
        transition-colors
        hover:border-[#2E72A8]/30
        hover:bg-white
      "
    >
      <p className="text-[10px] font-semibold text-slate-400">
        {label}
      </p>

      <p
        dir={dir}
        className={`
          mt-1.5
          break-words
          text-sm
          font-extrabold
          ${valueClassName || "text-slate-700"}
        `}
      >
        {value || "-"}
      </p>
    </div>
  );

  const Section = ({
    icon: Icon,
    title,
    children,
  }) => (
    <section
      className="
        overflow-hidden
        rounded-2xl
        border
        border-slate-200
        bg-white
        shadow-sm
      "
    >
      <div
        className="
          flex
          items-center
          gap-3
          border-b
          border-slate-100
          bg-slate-50/60
          px-5
          py-3.5
        "
      >
        <div
          className="
            flex
            h-9
            w-9
            shrink-0
            items-center
            justify-center
            rounded-xl
            bg-[#2E72A8]/10
            text-[#2E72A8]
          "
        >
          <Icon size={17} />
        </div>

        <h3 className="text-sm font-extrabold text-slate-800">
          {title}
        </h3>
      </div>

      <div className="p-4">
        {children}
      </div>
    </section>
  );

  const Requirement = ({
    label,
    required,
  }) => (
    <div
      className={`
        flex
        items-center
        justify-between
        gap-2
        rounded-xl
        border
        px-4
        py-3
        ${required
          ? "border-emerald-100 bg-emerald-50/60"
          : "border-slate-200 bg-slate-50"
        }
      `}
    >
      <span className="text-xs font-extrabold text-slate-700">
        {label}
      </span>

      <span
        className={`
          inline-flex
          items-center
          gap-1.5
          rounded-full
          px-2.5
          py-1
          text-[10px]
          font-extrabold
          ${required
            ? "bg-emerald-100 text-emerald-700"
            : "bg-slate-200 text-slate-500"
          }
        `}
      >
        {required ? (
          <CheckCircle2 size={12} strokeWidth={2.5} />
        ) : (
          <CircleAlert size={12} strokeWidth={2.5} />
        )}

        {required ? "مطلوبة" : "غير مطلوبة"}
      </span>
    </div>
  );

  // =====================================================
  // RETURN
  // =====================================================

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
        bg-slate-950/50
        p-3
        backdrop-blur-sm
        sm:p-4
      "
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          close();
        }
      }}
    >
      <div
        className="
          flex
          max-h-[95vh]
          w-full
          max-w-4xl
          flex-col
          overflow-hidden
          rounded-3xl
          bg-white
          shadow-2xl
          ring-1
          ring-black/5
        "
      >
        {/* =====================================================
            HEADER
        ===================================================== */}

        <div className="shrink-0 border-b border-slate-100 bg-gradient-to-l from-[#2E72A8] via-[#286B9B] to-[#1F557F] text-white">
          <div className="h-1.5 bg-gradient-to-l from-[#D17146] via-orange-300 to-white/70" />

          <div className="px-5 py-4 sm:px-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className="
                    flex
                    h-11
                    w-11
                    shrink-0
                    items-center
                    justify-center
                    rounded-2xl
                    bg-white/15
                    text-white
                    shadow-lg
                    shadow-slate-900/10
                    ring-1
                    ring-white/20
                  "
                >
                  <UserRound size={21} />
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-extrabold text-white">
                      {fullArabicName || fullFrenchName || "معتمر بدون اسم"}
                    </h2>

                    <span
                      className={`
                        inline-flex
                        items-center
                        gap-1.5
                        rounded-full
                        px-2.5
                        py-1
                        text-[10px]
                        font-extrabold
                        ${isConfirmed
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700"
                        }
                      `}
                    >
                      {isConfirmed ? (
                        <CheckCircle2 size={11} />
                      ) : (
                        <CircleAlert size={11} />
                      )}

                      {isConfirmed ? "مؤكد" : "بانتظار التأكيد"}
                    </span>
                  </div>

                  {fullFrenchName && fullArabicName && (
                    <p
                      dir="ltr"
                      className="
                        mt-0.5
                        truncate
                        text-xs
                        font-semibold
                        text-white/75
                      "
                    >
                      {fullFrenchName}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={close}
                className="
                  flex
                  h-9
                  w-9
                  shrink-0
                  items-center
                  justify-center
                  rounded-xl
                  border
                  border-white/20
                  bg-white/10
                  text-white
                  transition
                  hover:border-red-200
                  hover:bg-red-500
                  hover:text-white
                  active:scale-95
                "
                title="إغلاق"
              >
                <X size={18} />
              </button>
            </div>

            {/* SYSTEM INFO AT TOP */}

            <div
              className="
                mt-4
                grid
                grid-cols-1
                gap-2
                sm:grid-cols-3
              "
            >
              <div
                className="
                  flex
                  items-center
                  gap-2
                  rounded-xl
                  border
                  border-white/10
                  bg-white/10
                  px-3
                  py-2
                "
              >
                <ShieldCheck
                  size={14}
                  className="shrink-0 text-orange-300"
                />

                <div className="min-w-0">
                  <p className="text-[9px] font-semibold text-white/65">
                    أنشأه
                  </p>

                  <p className="truncate text-[11px] font-extrabold text-white">
                    {createdByName}
                  </p>
                </div>
              </div>

              <div
                className="
                  flex
                  items-center
                  gap-2
                  rounded-xl
                  border
                  border-white/10
                  bg-white/10
                  px-3
                  py-2
                "
              >
                <FileText
                  size={14}
                  className="shrink-0 text-white/65"
                />

                <div className="min-w-0">
                  <p className="text-[9px] font-semibold text-white/65">
                    تاريخ الإنشاء
                  </p>

                  <p
                    className="
                      truncate
                      text-[11px]
                      font-extrabold
                      text-white
                    "
                  >
                    {formatDate(customer.createdAt) || "-"}
                  </p>
                </div>
              </div>

              <div
                className="
                  flex
                  items-center
                  gap-2
                  rounded-xl
                  border
                  border-white/10
                  bg-white/10
                  px-3
                  py-2
                "
              >
                <FileText
                  size={14}
                  className="shrink-0 text-white/65"
                />

                <div className="min-w-0">
                  <p className="text-[9px] font-semibold text-white/65">
                    آخر تعديل
                  </p>

                  <p
                    className="
                      truncate
                      text-[11px]
                      font-extrabold
                      text-white
                    "
                  >
                    {formatDate(customer.updatedAt) || "-"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* =====================================================
            BODY
        ===================================================== */}

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="space-y-4 p-4 sm:p-5">
            {/* =================================================
                CUSTOMER INFORMATION
            ================================================= */}

            <Section icon={UserRound} title="بيانات المعتمر">
              <div className="space-y-3">
                {/* ROW 1 - ARABIC NAME */}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <InfoItem
                    label="الاسم بالعربية"
                    value={customer.arFirstName}
                  />

                  <InfoItem
                    label="النسب بالعربية"
                    value={customer.arLastName}
                  />
                </div>

                {/* ROW 2 - FRENCH NAME */}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <InfoItem
                    label="الاسم بالفرنسية"
                    value={customer.frFirstName}
                    dir="ltr"
                  />

                  <InfoItem
                    label="النسب بالفرنسية"
                    value={customer.frLastName}
                    dir="ltr"
                  />
                </div>

                {/* ROW 3 - PASSPORT */}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <InfoItem
                    label="رقم الجواز"
                    value={passport?.number}
                    dir="ltr"
                  />

                  <InfoItem
                    label="تاريخ انتهاء الجواز"
                    value={formatPassportExpiryDate(passport?.expiryDate)}
                    dir="ltr"
                    valueClassName={getPassportExpiryColor(
                      passport?.expiryDate
                    )}
                  />
                </div>

                {/* ROW 4 - ACCOUNT */}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <InfoItem
                    label="المسؤول عن الحساب"
                    value={getResponsibleName()}
                  />

                  <InfoItem
                    label="نوع الحساب"
                    value={getAccountType(account?.type)}
                  />

                  <InfoItem
                    label="هاتف الحساب"
                    value={account?.phone}
                    dir="ltr"
                  />
                </div>

                {/* ROW 5 - SOURCE */}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <InfoItem
                    label="العميل"
                    value={getSourceName()}
                  />

                  <InfoItem
                    label="نوع العميل"
                    value={getSourceType(source?.type)}
                  />

                  <InfoItem
                    label="هاتف العميل"
                    value={source?.phone}
                    dir="ltr"
                  />
                </div>
              </div>
            </Section>

            {/* =================================================
                TRIP / HOTEL / ROOM
            ================================================= */}

            <Section icon={Plane} title="الرحلة والسكن">
              <div className="space-y-3">
                {/* ROW 1 */}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <InfoItem
                    label="اسم الرحلة"
                    value={
                      trip?.name ||
                      trip?.title ||
                      trip?.number ||
                      "-"
                    }
                    dir="ltr"
                  />

                  <InfoItem
                    label="الفندق"
                    value={hotel?.name || "-"}
                  />

                  <InfoItem
                    label="مدينة الفندق"
                    value={hotel?.city || "-"}
                  />
                </div>

                {/* ROW 2 */}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <InfoItem
                    label="رقم الغرفة"
                    value={room?.number || "-"}
                  />

                  <InfoItem
                    label="نوع الغرفة"
                    value={room?.type || getRoomType(room?.type)}
                  />

                  <InfoItem
                    label="سعة الغرفة"
                    value={getRoomCapacity(room?.capacity)}
                  />
                </div>
              </div>
            </Section>

            {/* =================================================
                PROGRAM / PRICES
            ================================================= */}

            <Section icon={WalletCards} title="البرنامج والأسعار">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <InfoItem
                  label="اسم البرنامج"
                  value={getProgramName()}
                />

                <InfoItem
                  label="نوع البرنامج"
                  value={program?.type}
                />

                <InfoItem
                  label="سعر البرنامج"
                  value={formatPrice(customer.programPrice)}
                />

                <InfoItem
                  label="السعر المتفق عليه"
                  value={formatPrice(customer.agreedPrice)}
                />
              </div>
            </Section>

            {/* =================================================
                REQUIREMENTS
            ================================================= */}

            <Section icon={Plane} title="متطلبات الرحلة">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Requirement
                  label="التأشيرة"
                  required={Boolean(customer.visaRequired)}
                />

                <Requirement
                  label="التذكرة"
                  required={Boolean(customer.ticketRequired)}
                />

                <Requirement
                  label="السكن"
                  required={Boolean(customer.needsHousing)}
                />
              </div>
            </Section>

            {/* =================================================
                NOTES - LAST
            ================================================= */}

            <section
              className="
                overflow-hidden
                rounded-2xl
                border
                border-[#D17146]/20
                bg-orange-50/60
                shadow-sm
              "
            >
              <div
                className="
                  flex
                  items-center
                  gap-3
                  border-b
                  border-[#D17146]/15
                  bg-gradient-to-l
                  from-orange-50
                  to-white/70
                  px-5
                  py-3.5
                "
              >
                <div
                  className="
                    flex
                    h-9
                    w-9
                    items-center
                    justify-center
                    rounded-xl
                    bg-[#D17146]/10
                    text-[#D17146]
                  "
                >
                  <StickyNote size={17} />
                </div>

                <div>
                  <h3 className="text-sm font-extrabold text-slate-800">
                    الملاحظات
                  </h3>

                  <p className="mt-0.5 text-[10px] font-medium text-[#D17146]">
                    ملاحظات المعتمر
                  </p>
                </div>
              </div>

              <div className="p-4">
                {notes.length > 0 ? (
                  <div className="space-y-2">
                    {notes.map((note, index) => (
                      <div
                        key={`customer-note-${index}`}
                        className="
                          rounded-xl
                          border
                          border-[#D17146]/15
                          bg-white
                          px-4
                          py-3
                          shadow-sm
                        "
                      >
                        <p className="whitespace-pre-wrap text-xs font-semibold leading-6 text-slate-700">
                          {note}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    className="
                      flex
                      items-center
                      justify-center
                      rounded-xl
                      border
                      border-dashed
                      border-[#D17146]/30
                      bg-white/60
                      px-4
                      py-6
                    "
                  >
                    <p className="text-xs font-semibold text-[#D17146]">
                      لا توجد ملاحظات
                    </p>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>

        {/* =====================================================
            FOOTER
        ===================================================== */}

        <div
          className="
            shrink-0
            border-t
            border-slate-100
            bg-white
            px-5
            py-3.5
          "
        >
          <div className="flex items-center justify-between gap-3">
            <div className="hidden items-center gap-2 sm:flex">
              <UserCircle
                size={15}
                className="text-[#2E72A8]"
              />

              <span className="text-[10px] font-semibold text-slate-400">
                {fullArabicName || fullFrenchName || "معتمر"}
              </span>
            </div>

            <button
              type="button"
              onClick={close}
              className="
                flex
                h-10
                items-center
                justify-center
                gap-2
                rounded-xl
                bg-[#2E72A8]
                px-7
                text-xs
                font-extrabold
                text-white
                shadow-md
                shadow-[#2E72A8]/20
                transition
                hover:bg-[#245D8A]
                active:scale-[0.98]
              "
            >
              <X size={15} />
              إغلاق
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
