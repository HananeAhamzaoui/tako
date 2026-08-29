const months = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "ماي",
  "يونيو",
  "يوليوز",
  "غشت",
  "شتنبر",
  "أكتوبر",
  "نونبر",
  "دجنبر",
];

const getTripLabel = (count) => {
  if (count === 0) return "رحلات";
  if (count === 1) return "رحلة";
  if (count === 2) return "رحلتان";
  if (count >= 3 && count <= 10) return "رحلات";

  return "رحلة";
};

export default function MonthCard({ month, tripCount, selected, onClick }) {
  const monthName = months[month - 1];

  return (
    <button
      type="button"
      onClick={onClick}
      dir="rtl"
      className={`w-full rounded-2xl border p-5 text-right transition ${
        selected
          ? "border-[#D4A017] bg-[#D4A017]/10 shadow-sm"
          : "border-gray-200 bg-white hover:border-[#D4A017] hover:shadow-md"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-gray-800">{monthName}</h3>

          <p className="mt-1 text-sm text-gray-500">
            {tripCount} {getTripLabel(tripCount)}
          </p>
        </div>

        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${
            selected ? "bg-[#D4A017] text-white" : "bg-gray-100 text-gray-500"
          }`}
        >
          {month}
        </div>
      </div>
    </button>
  );
}
