const getTripLabel = (count) => {
  if (count === 0) return "رحلات";
  if (count === 1) return "رحلة";
  if (count === 2) return "رحلتان";
  if (count >= 3 && count <= 10) return "رحلات";

  return "رحلة";
};

const getProgramLabel = (count) => {
  if (count === 0) return "برنامج";
  if (count === 1) return "برنامج";
  if (count === 2) return "برنامجان";
  if (count >= 3 && count <= 10) return "برامج";

  return "برنامج";
};

const getSeatLabel = (count) => {
  if (count === 0) return "مقعد";
  if (count === 1) return "مقعد";
  if (count === 2) return "مقعدان";
  if (count >= 3 && count <= 10) return "مقاعد";

  return "مقعد";
};

const getDayLabel = (count) => {
  if (count === 1) return "يوم";
  if (count === 2) return "يومان";

  return "أيام";
};

const getNightLabel = (count) => {
  if (count === 1) return "ليلة";
  if (count === 2) return "ليلتان";

  return "ليالٍ";
};

const getDuration = (startDate, endDate) => {
  if (!startDate || !endDate) {
    return {
      days: 0,
      nights: 0,
    };
  }

  const start = new Date(startDate);
  const end = new Date(endDate);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return {
      days: 0,
      nights: 0,
    };
  }

  const difference = end.getTime() - start.getTime();

  if (difference <= 0) {
    return {
      days: 0,
      nights: 0,
    };
  }

  const totalHours = difference / (1000 * 60 * 60);

  const nights = Math.ceil(totalHours / 24);
  const days = Math.max(1, nights + 1);

  return {
    days,
    nights,
  };
};

export default function TripStatistics({
  trips = [],
  title = "إحصائيات الرحلات",
}) {
  const statistics = trips.reduce(
    (acc, trip) => {
      const programs = Array.isArray(trip?.programs) ? trip.programs : [];

      const bookedSeats = Number(trip?.bookedSeats || 0);

      const duration = getDuration(trip?.startDate, trip?.endDate);

      const startDate = trip?.startDate ? new Date(trip.startDate) : null;

      const endDate = trip?.endDate ? new Date(trip.endDate) : null;

      const now = new Date();

      acc.tripCount += 1;

      acc.programCount += programs.length;

      acc.bookedSeats += bookedSeats;

      acc.totalDays += duration.days;

      acc.totalNights += duration.nights;

      if (programs.length > 0) {
        acc.tripsWithPrograms += 1;
      } else {
        acc.tripsWithoutPrograms += 1;
      }

      if (startDate && !Number.isNaN(startDate.getTime()) && startDate > now) {
        acc.upcomingTrips += 1;
      }

      if (endDate && !Number.isNaN(endDate.getTime()) && endDate < now) {
        acc.completedTrips += 1;
      }

      if (
        startDate &&
        endDate &&
        !Number.isNaN(startDate.getTime()) &&
        !Number.isNaN(endDate.getTime()) &&
        startDate <= now &&
        endDate >= now
      ) {
        acc.activeTrips += 1;
      }

      return acc;
    },
    {
      tripCount: 0,
      programCount: 0,
      bookedSeats: 0,
      totalDays: 0,
      totalNights: 0,
      tripsWithPrograms: 0,
      tripsWithoutPrograms: 0,
      upcomingTrips: 0,
      completedTrips: 0,
      activeTrips: 0,
    },
  );

  const averageDays =
    statistics.tripCount > 0
      ? Math.round(statistics.totalDays / statistics.tripCount)
      : 0;

  const averageNights =
    statistics.tripCount > 0
      ? Math.round(statistics.totalNights / statistics.tripCount)
      : 0;

  const cards = [
    {
      label: "الرحلات",
      value: statistics.tripCount,
      suffix: getTripLabel(statistics.tripCount),
      icon: "✈️",
    },
    {
      label: "البرامج",
      value: statistics.programCount,
      suffix: getProgramLabel(statistics.programCount),
      icon: "📋",
    },
    {
      label: "المقاعد المحجوزة",
      value: statistics.bookedSeats,
      suffix: getSeatLabel(statistics.bookedSeats),
      icon: "💺",
    },
    {
      label: "أيام السفر",
      value: statistics.totalDays,
      suffix: getDayLabel(statistics.totalDays),
      icon: "📅",
    },
    {
      label: "الليالي",
      value: statistics.totalNights,
      suffix: getNightLabel(statistics.totalNights),
      icon: "🌙",
    },
    {
      label: "متوسط المدة",
      value: averageDays || "—",
      suffix: averageDays > 0 ? getDayLabel(averageDays) : "",
      icon: "⏱️",
    },
  ];

  return (
    <section dir="rtl">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-gray-800">{title}</h2>

        <p className="mt-1 text-sm text-gray-500">ملخص سريع للمعلومات المهمة</p>
      </div>

      {/* MAIN STATISTICS */}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-gray-400">
                  {card.label}
                </p>

                <div className="mt-2 flex items-baseline gap-1">
                  <p className="text-2xl font-bold text-gray-800">
                    {card.value}
                  </p>

                  {card.suffix && (
                    <span className="text-[10px] text-gray-400">
                      {card.suffix}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gray-50 text-base">
                {card.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* STATUS STATISTICS */}

      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-4">
          <p className="text-[11px] text-gray-400">الرحلات القادمة</p>

          <p className="mt-1 text-xl font-bold text-gray-800">
            {statistics.upcomingTrips}
          </p>

          <p className="mt-1 text-[10px] text-gray-400">رحلات</p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4">
          <p className="text-[11px] text-gray-400">الرحلات الجارية</p>

          <p className="mt-1 text-xl font-bold text-gray-800">
            {statistics.activeTrips}
          </p>

          <p className="mt-1 text-[10px] text-gray-400">رحلات</p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4">
          <p className="text-[11px] text-gray-400">الرحلات المكتملة</p>

          <p className="mt-1 text-xl font-bold text-gray-800">
            {statistics.completedTrips}
          </p>

          <p className="mt-1 text-[10px] text-gray-400">رحلات</p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4">
          <p className="text-[11px] text-gray-400">بدون برامج</p>

          <p className="mt-1 text-xl font-bold text-gray-800">
            {statistics.tripsWithoutPrograms}
          </p>

          <p className="mt-1 text-[10px] text-gray-400">رحلات</p>
        </div>
      </div>

      {/* PROGRAM COVERAGE */}

      <div className="mt-3 rounded-2xl border border-gray-200 bg-white p-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-gray-500">تغطية البرامج</p>

            <p className="mt-1 text-sm text-gray-400">
              الرحلات التي تحتوي على برنامج واحد على الأقل
            </p>
          </div>

          <div className="text-left">
            <p className="text-xl font-bold text-gray-800">
              {statistics.tripCount > 0
                ? Math.round(
                    (statistics.tripsWithPrograms / statistics.tripCount) * 100,
                  )
                : 0}
              %
            </p>
          </div>
        </div>

        <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100">
          <div
            className="h-full rounded-full bg-[#D4A017] transition-all"
            style={{
              width: `${
                statistics.tripCount > 0
                  ? Math.round(
                      (statistics.tripsWithPrograms / statistics.tripCount) *
                        100,
                    )
                  : 0
              }%`,
            }}
          />
        </div>
      </div>
    </section>
  );
}
