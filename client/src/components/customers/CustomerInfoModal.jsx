import {
  X,
  UserRound,
  UsersRound,
  WalletCards,
  FileText,
  Plane,
  StickyNote,
  BedDouble,
} from "lucide-react";

export default function CustomerInfoModal({ customer, close }) {
  if (!customer) {
    return null;
  }

  // =====================================================
  // CUSTOMER NAME
  // =====================================================

  const fullArabicName = `${customer.arFirstName || ""} ${
    customer.arLastName || ""
  }`.trim();

  const fullFrenchName = `${customer.frFirstName || ""} ${
    customer.frLastName || ""
  }`.trim();

  // =====================================================
  // TRIP
  // =====================================================

  const trip =
    customer.tripId && typeof customer.tripId === "object"
      ? customer.tripId
      : null;

  // =====================================================
  // ROOM
  // =====================================================

  const room =
    customer.roomId && typeof customer.roomId === "object"
      ? customer.roomId
      : null;

  // =====================================================
  // ACCOUNT
  // =====================================================

  const account =
    customer.accountId && typeof customer.accountId === "object"
      ? customer.accountId
      : null;

  // =====================================================
  // SOURCE
  // customer → account → source
  // =====================================================

  const source =
    account?.sourceId && typeof account.sourceId === "object"
      ? account.sourceId
      : null;

  // =====================================================
  // PROGRAM
  // =====================================================

  const program =
    customer.programId && typeof customer.programId === "object"
      ? customer.programId
      : null;

  // =====================================================
  // PASSPORT
  // =====================================================

  const passport =
    customer.passportId && typeof customer.passportId === "object"
      ? customer.passportId
      : null;

  // =====================================================
  // VISA
  // =====================================================

  const visa =
    customer.visaId && typeof customer.visaId === "object"
      ? customer.visaId
      : null;

  // =====================================================
  // TICKET
  // =====================================================

  const ticket =
    customer.ticketId && typeof customer.ticketId === "object"
      ? customer.ticketId
      : null;

  // =====================================================
  // CONFIRMED
  // =====================================================

  const isConfirmed = Boolean(customer.confirmed);

  // =====================================================
  // DATE FORMAT
  // =====================================================

  const formatDate = (value) => {
    if (!value) {
      return "-";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleDateString("fr-MA");
  };

  // =====================================================
  // ACCOUNT TYPE
  // =====================================================

  const getAccountType = (type) => {
    if (type === "solo") {
      return "فردي";
    }

    if (type === "family") {
      return "عائلي";
    }

    return "-";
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

    const firstName = responsible.arFirstName || responsible.frFirstName || "";

    const lastName = responsible.arLastName || responsible.frLastName || "";

    return `${firstName} ${lastName}`.trim() || "-";
  };

  // =====================================================
  // SOURCE NAME
  // =====================================================

  const getSourceName = () => {
    if (!source) {
      return "-";
    }

    // Normal Source structure
    if (source.name) {
      return source.name;
    }

    // Fallback if source uses Arabic/French first/last names
    const firstName = source.arFirstName || source.frFirstName || "";

    const lastName = source.arLastName || source.frLastName || "";

    return `${firstName} ${lastName}`.trim() || "-";
  };

  // =====================================================
  // INFO ITEM
  // =====================================================

  const InfoItem = ({ label, value, dir }) => (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
      <p className="text-[9px] font-medium text-slate-400">{label}</p>

      <p
        dir={dir}
        className="mt-1 break-words text-xs font-bold text-slate-700"
      >
        {value || "-"}
      </p>
    </div>
  );

  // =====================================================
  // SECTION
  // =====================================================

  const Section = ({ icon: Icon, title, children }) => (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <Icon size={17} />
        </div>

        <h3 className="text-sm font-bold text-slate-800">{title}</h3>
      </div>

      {children}
    </section>
  );

  // =====================================================
  // RETURN
  // =====================================================

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
    >
      <div className="relative flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px] border border-white/70 bg-white shadow-[0_25px_80px_rgba(15,23,42,0.25)]">
        {/* =================================================
            TOP ACCENT
        ================================================= */}

        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-l from-blue-600 via-blue-500 to-orange-400" />

        {/* =================================================
            HEADER
        ================================================= */}

        <div className="shrink-0 border-b border-slate-100 bg-white px-5 py-5 sm:px-7">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              {/* AVATAR */}

              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-100">
                <UserRound size={22} />
              </div>

              {/* NAME */}

              <div className="min-w-0">
                <h2 className="text-lg font-extrabold text-slate-900">
                  معلومات المعتمر
                </h2>

                <p className="mt-1 truncate text-xs text-slate-400">
                  {fullArabicName || fullFrenchName || "معتمر بدون اسم"}
                </p>
              </div>
            </div>

            {/* CLOSE */}

            <button
              type="button"
              onClick={close}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 transition hover:border-red-100 hover:bg-red-50 hover:text-red-500"
            >
              <X size={19} />
            </button>
          </div>
        </div>

        {/* =================================================
            BODY
        ================================================= */}

        <div className="min-h-0 flex-1 overflow-y-auto bg-[#f8fafc] px-5 py-6 sm:px-7">
          <div className="space-y-5">
            {/* =================================================
                CUSTOMER
            ================================================= */}

            <Section icon={UserRound} title="بيانات المعتمر">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <InfoItem label="الاسم بالعربية" value={customer.arFirstName} />

                <InfoItem label="النسب بالعربية" value={customer.arLastName} />

                <InfoItem
                  label="Prénom"
                  value={customer.frFirstName}
                  dir="ltr"
                />

                <InfoItem label="Nom" value={customer.frLastName} dir="ltr" />

                <InfoItem
                  label="حالة الحجز"
                  value={isConfirmed ? "مؤكد" : "غير مؤكد"}
                />

                <InfoItem label="الملاحظة" value={customer.note} />
              </div>
            </Section>

            {/* =================================================
                TRIP / ROOM
            ================================================= */}

            <Section icon={BedDouble} title="الرحلة والغرفة">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <InfoItem
                  label="الرحلة"
                  value={
                    trip
                      ? trip.name || trip.title || trip.number || trip._id
                      : "-"
                  }
                />

                <InfoItem
                  label="الغرفة"
                  value={room?.number || room?.name || room?._id}
                />

                <InfoItem label="نوع الغرفة" value={room?.type} />

                <InfoItem label="سعة الغرفة" value={room?.capacity} />
              </div>
            </Section>

            {/* =================================================
                ACCOUNT
            ================================================= */}

            <Section icon={UsersRound} title="الحساب">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* ACCOUNT TYPE */}

                <InfoItem
                  label="نوع الحساب"
                  value={getAccountType(account?.type)}
                />

                {/* PHONE */}

                <InfoItem label="الهاتف" value={account?.phone} dir="ltr" />

                {/* RESPONSIBLE */}

                <InfoItem label="المسؤول" value={getResponsibleName()} />

                {/* SOURCE */}

                <InfoItem label="مصدر المعتمر" value={getSourceName()} />

                {/* ACCOUNT NOTE */}

                <InfoItem label="ملاحظة الحساب" value={account?.note} />
              </div>
            </Section>

            {/* =================================================
                PROGRAM
            ================================================= */}

            <Section icon={WalletCards} title="البرنامج والأسعار">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <InfoItem
                  label="البرنامج"
                  value={
                    program
                      ? program.name ||
                        program.title ||
                        program.number ||
                        program._id
                      : "-"
                  }
                />

                <InfoItem
                  label="سعر البرنامج"
                  value={
                    customer.programPrice !== undefined &&
                    customer.programPrice !== null &&
                    customer.programPrice !== ""
                      ? `${Number(customer.programPrice).toLocaleString(
                          "fr-MA",
                        )} DH`
                      : "-"
                  }
                />

                <InfoItem
                  label="السعر المتفق عليه"
                  value={
                    customer.agreedPrice !== undefined &&
                    customer.agreedPrice !== null &&
                    customer.agreedPrice !== ""
                      ? `${Number(customer.agreedPrice).toLocaleString(
                          "fr-MA",
                        )} DH`
                      : "-"
                  }
                />
              </div>
            </Section>

            {/* =================================================
                PASSPORT
            ================================================= */}

            <Section icon={FileText} title="الجواز">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <InfoItem
                  label="رقم الجواز"
                  value={passport?.number}
                  dir="ltr"
                />

                <InfoItem
                  label="تاريخ انتهاء الجواز"
                  value={formatDate(passport?.expiryDate)}
                  dir="ltr"
                />

                <InfoItem
                  label="صورة الجواز"
                  value={passport?.image ? "موجودة" : "غير موجودة"}
                />
              </div>
            </Section>

            {/* =================================================
                REQUIREMENTS
            ================================================= */}

            <Section icon={Plane} title="متطلبات الرحلة">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <InfoItem
                  label="التأشيرة"
                  value={customer.visaRequired ? "مطلوبة" : "غير مطلوبة"}
                />

                <InfoItem
                  label="التذكرة"
                  value={customer.ticketRequired ? "مطلوبة" : "غير مطلوبة"}
                />

                <InfoItem
                  label="حالة التأشيرة"
                  value={visa ? "موجودة" : "غير موجودة"}
                />

                <InfoItem
                  label="حالة التذكرة"
                  value={ticket ? "موجودة" : "غير موجودة"}
                />
              </div>
            </Section>

            {/* =================================================
                NOTE
            ================================================= */}

            {customer.note && (
              <section className="rounded-2xl border border-amber-100 bg-amber-50 p-4">
                <div className="flex items-start gap-3">
                  <StickyNote
                    size={18}
                    className="mt-0.5 shrink-0 text-amber-500"
                  />

                  <div>
                    <p className="text-xs font-bold text-amber-800">
                      ملاحظة المعتمر
                    </p>

                    <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-amber-700">
                      {customer.note}
                    </p>
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>

        {/* =================================================
            FOOTER
        ================================================= */}

        <div className="shrink-0 border-t border-slate-100 bg-white px-5 py-4 sm:px-7">
          <button
            type="button"
            onClick={close}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 text-xs font-bold text-white transition hover:bg-slate-800"
          >
            <X size={16} />
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
}
