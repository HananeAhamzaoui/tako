import {
  Hotel,
  BedDouble,
  Users,
  UserX,
  FileText,
  Plane,
  Ticket,
  ArrowUpLeft,
} from "lucide-react";

export default function CustomersStatistics({ statistics }) {
  const cards = [
    {
      key: "hotels",
      label: "الفنادق",
      value: statistics?.hotels || 0,
      icon: Hotel,
      iconBg: "bg-blue-50",
      iconColor: "text-[#2563EB]",
      accent: "bg-[#2563EB]",
      footer: "إجمالي الرحلة",
    },

    {
      key: "rooms",
      label: "الغرف",
      value: statistics?.rooms || 0,
      icon: BedDouble,
      iconBg: "bg-indigo-50",
      iconColor: "text-indigo-600",
      accent: "bg-indigo-500",
      footer: "إجمالي الرحلة",
    },

    {
      key: "customers",
      label: "المعتمرون",
      value: statistics?.customers || 0,
      icon: Users,
      iconBg: "bg-orange-50",
      iconColor: "text-[#F97316]",
      accent: "bg-[#F97316]",
      footer: "إجمالي الرحلة",
    },

    {
      key: "withoutAccommodation",
      label: "بلا سكن",
      value: statistics?.withoutAccommodation || 0,
      icon: UserX,
      iconBg: "bg-slate-100",
      iconColor: "text-slate-600",
      accent: "bg-slate-500",
      footer: "بدون غرفة",
    },

    {
      key: "missingPassports",
      label: "جوازات ناقصة",
      value: statistics?.missingPassports || 0,
      icon: FileText,
      iconBg: "bg-red-50",
      iconColor: "text-red-500",
      accent: "bg-red-500",
      footer: "لم يكتمل الجواز",
    },

    {
      key: "missingVisas",
      label: "تأشيرات ناقصة",
      value: statistics?.missingVisas || 0,
      icon: Plane,
      iconBg: "bg-amber-50",
      iconColor: "text-amber-600",
      accent: "bg-amber-500",
      footer: "المطلوبة فقط",
    },

    {
      key: "missingTickets",
      label: "تذاكر ناقصة",
      value: statistics?.missingTickets || 0,
      icon: Ticket,
      iconBg: "bg-purple-50",
      iconColor: "text-purple-600",
      accent: "bg-purple-500",
      footer: "المطلوبة فقط",
    },
  ];

  return (
    <section
      dir="rtl"
      className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-7"
      aria-label="إحصائيات المعتمرين"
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
              rounded-[20px]
              border
              border-slate-200/80
              bg-white
              p-4
              shadow-[0_6px_24px_rgba(15,23,42,0.045)]
              transition-all
              duration-300
              hover:-translate-y-0.5
              hover:border-slate-300
              hover:shadow-[0_12px_30px_rgba(15,23,42,0.08)]
            "
          >
            {/* ACCENT */}

            <div
              className={`absolute right-0 top-0 h-full w-1 ${card.accent}`}
            />

            {/* HEADER */}

            <div className="flex items-start justify-between gap-3">
              <div
                className={`
                  flex
                  h-11
                  w-11
                  items-center
                  justify-center
                  rounded-2xl
                  ${card.iconBg}
                  ${card.iconColor}
                  transition-transform
                  duration-300
                  group-hover:scale-105
                `}
              >
                <Icon size={21} strokeWidth={1.9} />
              </div>

              <div
                className="
                  flex
                  h-7
                  w-7
                  items-center
                  justify-center
                  rounded-full
                  bg-slate-50
                  text-slate-300
                  transition-all
                  duration-300
                  group-hover:bg-slate-100
                  group-hover:text-slate-500
                "
              >
                <ArrowUpLeft size={13} strokeWidth={2} />
              </div>
            </div>

            {/* VALUE */}

            <div className="mt-4">
              <p className="text-[11px] font-medium text-slate-400">
                {card.label}
              </p>

              <p className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
                {Number(card.value).toLocaleString("fr-MA")}
              </p>
            </div>

            {/* BOTTOM */}

            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="truncate text-[10px] text-slate-400">
                {card.footer}
              </span>

              <span
                className={`
                  h-1.5
                  w-8
                  shrink-0
                  rounded-full
                  opacity-70
                  ${card.accent}
                `}
              />
            </div>
          </div>
        );
      })}
    </section>
  );
}
