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
} from "lucide-react";

export default function CustomersStatistics({ statistics, seatStatistics }) {
  const totalSeats = Number(seatStatistics?.totalSeats) || 0;
  const customers = Number(statistics?.customers) || 0;
  const freeSeats = Math.max(totalSeats - customers, 0);

  const occupancy =
    totalSeats > 0
      ? Math.min(Math.round((customers / totalSeats) * 100), 100)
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
      accent: "bg-blue-600",
    },
    {
      key: "totalSeats",
      label: "إجمالي المقاعد",
      value: totalSeats,
      footer: "سعة الرحلة",
      icon: Armchair,
      iconBg: "bg-indigo-50",
      iconColor: "text-indigo-600",
      accent: "bg-indigo-600",
    },
    {
      key: "freeSeats",
      label: "المقاعد الشاغرة",
      value: freeSeats,
      footer: "متاحة للحجز",
      icon: CircleCheck,
      iconBg: "bg-emerald-50",
      iconColor: "text-emerald-600",
      accent: "bg-emerald-600",
    },
    {
      key: "hotels",
      label: "الفنادق",
      value: statistics?.hotels || 0,
      footer: "إجمالي الرحلة",
      icon: Hotel,
      iconBg: "bg-sky-50",
      iconColor: "text-sky-600",
      accent: "bg-sky-600",
    },
    {
      key: "rooms",
      label: "الغرف",
      value: statistics?.rooms || 0,
      footer: "إجمالي الرحلة",
      icon: BedDouble,
      iconBg: "bg-violet-50",
      iconColor: "text-violet-600",
      accent: "bg-violet-600",
    },
    {
      key: "withoutAccommodation",
      label: "بلا سكن",
      value: statistics?.withoutAccommodation || 0,
      footer: "بدون غرفة",
      icon: UserX,
      iconBg: "bg-slate-100",
      iconColor: "text-slate-600",
      accent: "bg-slate-500",
    },
    {
      key: "missingPassports",
      label: "جوازات ناقصة",
      value: statistics?.missingPassports || 0,
      footer: "لم يكتمل الجواز",
      icon: FileText,
      iconBg: "bg-red-50",
      iconColor: "text-red-600",
      accent: "bg-red-600",
    },
    {
      key: "missingVisas",
      label: "تأشيرات ناقصة",
      value: statistics?.missingVisas || 0,
      footer: "المطلوبة فقط",
      icon: Plane,
      iconBg: "bg-amber-50",
      iconColor: "text-amber-600",
      accent: "bg-amber-500",
    },
    {
      key: "missingTickets",
      label: "تذاكر ناقصة",
      value: statistics?.missingTickets || 0,
      footer: "المطلوبة فقط",
      icon: Ticket,
      iconBg: "bg-purple-50",
      iconColor: "text-purple-600",
      accent: "bg-purple-600",
    },
  ];

  return (
    <section dir="rtl" className="mb-6">
      {/* Section header */}
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <TrendingUp size={17} strokeWidth={2.2} />
            </div>

            <h2 className="text-[15px] font-extrabold text-slate-900">
              إحصائيات الرحلة
            </h2>
          </div>

          <p className="mt-1 text-[11px] text-slate-400">
            نظرة سريعة على المقاعد والمعتمرين والفنادق والوثائق
          </p>
        </div>

        <div className="flex items-center gap-2 self-start rounded-full border border-slate-200 bg-white px-3 py-1.5 shadow-sm sm:self-auto">
          <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
          <span className="text-[11px] font-semibold text-slate-500">
            إشغال المقاعد
          </span>
          <span className="text-[12px] font-extrabold text-slate-800">
            {occupancy}%
          </span>
        </div>
      </div>

      {/* Main statistics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.key}
              className="
                group relative overflow-hidden
                rounded-2xl border border-slate-200/80
                bg-white
                px-4 py-4
                shadow-[0_4px_20px_rgba(15,23,42,0.035)]
                transition-all duration-200
                hover:-translate-y-0.5
                hover:border-slate-300
                hover:shadow-[0_10px_28px_rgba(15,23,42,0.07)]
              "
            >
              {/* Accent */}
              <div
                className={`absolute right-0 top-0 h-full w-[3px] ${card.accent}`}
              />

              <div className="flex items-start justify-between gap-3">
                <div
                  className={`
                    flex h-10 w-10 shrink-0 items-center justify-center
                    rounded-xl
                    ${card.iconBg}
                    ${card.iconColor}
                    transition-transform duration-200
                    group-hover:scale-105
                  `}
                >
                  <Icon size={19} strokeWidth={2} />
                </div>

                <div className="text-left">
                  <p className="text-[10px] font-medium text-slate-400">
                    {card.footer}
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <p className="text-[11px] font-medium text-slate-400">
                  {card.label}
                </p>

                <p className="mt-0.5 text-[25px] font-black leading-none tracking-tight text-slate-900">
                  {Number(card.value).toLocaleString("fr-MA")}
                </p>
              </div>

              {/* Bottom accent */}
              <div className="mt-4 flex items-center gap-2">
                <div className={`h-1 w-8 rounded-full ${card.accent}`} />
                <div className="h-px flex-1 bg-slate-100" />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
