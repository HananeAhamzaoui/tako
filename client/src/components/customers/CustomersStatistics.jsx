import { useState } from "react";

import {
  Hotel,
  BedDouble,
  Users,
  UserX,
  FileText,
  Plane,
  Ticket,
  Armchair,
  CircleCheck,
  TrendingUp,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

export default function CustomersStatistics({
  statistics,
  seatStatistics,
}) {
  const [isOpen, setIsOpen] = useState(true);

  const totalSeats =
    Number(seatStatistics?.totalSeats) || 0;

  const customers =
    Number(statistics?.customers) || 0;

  const freeSeats = Math.max(
    totalSeats - customers,
    0,
  );

  const occupancy =
    totalSeats > 0
      ? Math.min(
        Math.round(
          (customers / totalSeats) * 100,
        ),
        100,
      )
      : 0;

  const cards = [
    {
      key: "customers",
      label: "المعتمرون",
      value: customers,
      footer: "المسجلون في الرحلة",
      icon: Users,
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
      accent: "bg-blue-500",
    },
    {
      key: "totalSeats",
      label: "إجمالي المقاعد",
      value: totalSeats,
      footer: "سعة الرحلة",
      icon: Armchair,
      iconBg: "bg-indigo-50",
      iconColor: "text-indigo-600",
      accent: "bg-indigo-500",
    },
    {
      key: "freeSeats",
      label: "المقاعد الشاغرة",
      value: freeSeats,
      footer: "متاحة للحجز",
      icon: CircleCheck,
      iconBg: "bg-emerald-50",
      iconColor: "text-emerald-600",
      accent: "bg-emerald-500",
    },
    {
      key: "hotels",
      label: "الفنادق",
      value: statistics?.hotels || 0,
      footer: "إجمالي الرحلة",
      icon: Hotel,
      iconBg: "bg-sky-50",
      iconColor: "text-sky-600",
      accent: "bg-sky-500",
    },
    {
      key: "rooms",
      label: "الغرف",
      value: statistics?.rooms || 0,
      footer: "إجمالي الرحلة",
      icon: BedDouble,
      iconBg: "bg-violet-50",
      iconColor: "text-violet-600",
      accent: "bg-violet-500",
    },
    {
      key: "withoutAccommodation",
      label: "بلا سكن",
      value:
        statistics?.withoutAccommodation || 0,
      footer: "بدون غرفة",
      icon: UserX,
      iconBg: "bg-slate-100",
      iconColor: "text-slate-600",
      accent: "bg-slate-500",
    },
    {
      key: "missingPassports",
      label: "جوازات ناقصة",
      value:
        statistics?.missingPassports || 0,
      footer: "لم يكتمل الجواز",
      icon: FileText,
      iconBg: "bg-red-50",
      iconColor: "text-red-600",
      accent: "bg-red-500",
    },
    {
      key: "missingVisas",
      label: "تأشيرات ناقصة",
      value:
        statistics?.missingVisas || 0,
      footer: "المطلوبة فقط",
      icon: Plane,
      iconBg: "bg-amber-50",
      iconColor: "text-amber-600",
      accent: "bg-amber-500",
    },
    {
      key: "missingTickets",
      label: "تذاكر ناقصة",
      value:
        statistics?.missingTickets || 0,
      footer: "المطلوبة فقط",
      icon: Ticket,
      iconBg: "bg-purple-50",
      iconColor: "text-purple-600",
      accent: "bg-purple-500",
    },
  ];

  return (
    <section
      dir="rtl"
      className="mb-5"
    >
      {/* =====================================================
          MAIN SECTION
      ===================================================== */}

      <div
        className="
          relative
          overflow-hidden
          rounded-[28px]
          border
          border-slate-200/80
          bg-white
          shadow-[0_8px_35px_rgba(15,23,42,0.06)]
        "
      >
        {/* =================================================
            TOP ACCENT
        ================================================= */}

        <div
          className="
            absolute
            inset-x-0
            top-0
            h-1
            bg-gradient-to-l
            from-blue-600
            via-indigo-500
            to-orange-400
          "
        />

        {/* =================================================
            DECORATIVE BACKGROUND
        ================================================= */}

        <div
          className="
            pointer-events-none
            absolute
            -left-20
            -top-24
            h-56
            w-56
            rounded-full
            bg-blue-50/70
            blur-3xl
          "
        />

        <div
          className="
            pointer-events-none
            absolute
            -right-20
            -bottom-28
            h-64
            w-64
            rounded-full
            bg-orange-50/60
            blur-3xl
          "
        />

        {/* =================================================
            HEADER
        ================================================= */}

        <div
          className="
            relative
            z-10
            flex
            flex-col
            gap-4
            px-4
            py-4
            sm:flex-row
            sm:items-center
            sm:justify-between
            sm:px-5
            lg:px-6
          "
        >
          {/* TITLE */}

          <div className="flex min-w-0 items-center gap-3.5">
            <div
              className="
                relative
                flex
                h-11
                w-11
                shrink-0
                items-center
                justify-center
                rounded-[15px]
                bg-gradient-to-br
                from-blue-600
                to-indigo-700
                text-white
                shadow-md
                shadow-blue-200/60
              "
            >
              <TrendingUp
                size={19}
                strokeWidth={2.3}
              />

              <span
                className="
                  absolute
                  -bottom-1.5
                  -left-1.5
                  flex
                  h-5.5
                  w-5.5
                  items-center
                  justify-center
                  rounded-full
                  border-[3px]
                  border-white
                  bg-orange-500
                "
              >
                <span className="h-1.5 w-1.5 rounded-full bg-white" />
              </span>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  className="
                    text-sm
                    font-black
                    tracking-tight
                    text-slate-900
                    sm:text-base
                  "
                >
                  إحصائيات الرحلة
                </h2>

                <span
                  className="
                    hidden
                    rounded-full
                    border
                    border-blue-100
                    bg-blue-50
                    px-2.5
                    py-1
                    text-[9px]
                    font-black
                    text-blue-600
                    sm:inline-flex
                  "
                >
                  نظرة عامة
                </span>
              </div>

              <p
                className="
                  mt-1
                  text-[10px]
                  leading-5
                  text-slate-400
                  sm:text-[11px]
                "
              >
                المقاعد والمعتمرون والسكن والوثائق
              </p>
            </div>
          </div>

          {/* ACTIONS */}

          <div className="flex items-center gap-2">
            {/* OCCUPANCY */}

            <div
              className="
                flex
                h-10
                items-center
                gap-2
                rounded-xl
                border
                border-slate-200
                bg-slate-50/80
                px-3
                shadow-sm
              "
            >
              <span className="relative flex h-2 w-2">
                <span
                  className="
                    absolute
                    inline-flex
                    h-full
                    w-full
                    animate-ping
                    rounded-full
                    bg-blue-400
                    opacity-50
                  "
                />

                <span
                  className="
                    relative
                    inline-flex
                    h-2
                    w-2
                    rounded-full
                    bg-blue-500
                  "
                />
              </span>

              <span
                className="
                  text-[10px]
                  font-semibold
                  text-slate-500
                "
              >
                الإشغال
              </span>

              <span
                className="
                  text-xs
                  font-black
                  text-slate-800
                "
              >
                {occupancy}%
              </span>
            </div>

            {/* TOGGLE */}

            <button
              type="button"
              onClick={() =>
                setIsOpen((prev) => !prev)
              }
              className="
                flex
                h-10
                w-10
                items-center
                justify-center
                rounded-xl
                border
                border-slate-200
                bg-white
                text-slate-500
                shadow-sm
                transition-all
                duration-200
                hover:border-blue-200
                hover:bg-blue-50
                hover:text-blue-600
                active:scale-95
              "
              title={
                isOpen
                  ? "إخفاء الإحصائيات"
                  : "عرض الإحصائيات"
              }
              aria-label={
                isOpen
                  ? "إخفاء الإحصائيات"
                  : "عرض الإحصائيات"
              }
              aria-expanded={isOpen}
            >
              {isOpen ? (
                <ChevronUp
                  size={17}
                  strokeWidth={2.3}
                />
              ) : (
                <ChevronDown
                  size={17}
                  strokeWidth={2.3}
                />
              )}
            </button>
          </div>
        </div>

        {/* =================================================
            CONTENT
        ================================================= */}

        <div
          className={`
            grid
            transition-[grid-template-rows,opacity]
            duration-300
            ease-in-out
            ${isOpen
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0"
            }
          `}
        >
          <div className="min-h-0 overflow-hidden">
            <div
              className="
                relative
                z-10
                border-t
                border-slate-100
                bg-slate-50/40
                p-3
                sm:p-4
              "
            >
              {/* =================================================
                  CARDS
              ================================================= */}

              <div
                className="
                  grid
                  grid-cols-2
                  gap-2.5
                  sm:grid-cols-3
                  lg:grid-cols-4
                  xl:grid-cols-5
                "
              >
                {cards.map((card) => {
                  const Icon = card.icon;

                  return (
                    <div
                      key={card.key}
                      className="
                        group
                        relative
                        overflow-hidden
                        rounded-2xl
                        border
                        border-slate-200/80
                        bg-white
                        p-3.5
                        shadow-[0_2px_12px_rgba(15,23,42,0.025)]
                        transition-all
                        duration-200
                        hover:-translate-y-0.5
                        hover:border-slate-300
                        hover:shadow-[0_8px_24px_rgba(15,23,42,0.06)]
                      "
                    >
                      {/* RIGHT ACCENT */}

                      <div
                        className={`
                          absolute
                          right-0
                          top-0
                          h-full
                          w-[3px]
                          ${card.accent}
                        `}
                      />

                      {/* TOP */}

                      <div className="flex items-start justify-between gap-2">
                        <div
                          className={`
                            flex
                            h-9
                            w-9
                            shrink-0
                            items-center
                            justify-center
                            rounded-xl
                            ${card.iconBg}
                            ${card.iconColor}
                            transition-transform
                            duration-200
                            group-hover:scale-105
                          `}
                        >
                          <Icon
                            size={17}
                            strokeWidth={2.1}
                          />
                        </div>

                        <span
                          className="
                            truncate
                            pt-1
                            text-[9px]
                            font-medium
                            text-slate-400
                          "
                        >
                          {card.footer}
                        </span>
                      </div>

                      {/* VALUE */}

                      <div className="mt-3.5">
                        <p
                          className="
                            text-[10px]
                            font-semibold
                            text-slate-400
                          "
                        >
                          {card.label}
                        </p>

                        <p
                          className="
                            mt-1
                            text-[23px]
                            font-black
                            leading-none
                            tracking-tight
                            text-slate-900
                          "
                        >
                          {Number(
                            card.value,
                          ).toLocaleString("fr-MA")}
                        </p>
                      </div>

                      {/* BOTTOM */}

                      <div className="mt-3.5 flex items-center gap-2">
                        <div
                          className={`
                            h-1
                            w-7
                            shrink-0
                            rounded-full
                            ${card.accent}
                          `}
                        />

                        <div className="h-px flex-1 bg-slate-100" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}