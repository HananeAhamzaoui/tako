export const formatDate = (value) => {
  if (!value) return "";

  const input = String(value).trim();

  const dateFormatter = new Intl.DateTimeFormat("ar-MA", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    numberingSystem: "latn",
  });

  const timeFormatter = new Intl.DateTimeFormat("ar-MA", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    numberingSystem: "latn",
  });

  // =====================================================
  // TIME ONLY: 14:30 or 14:30:00
  // =====================================================

  if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(input)) {
    const parts = input.split(":").map(Number);

    const hours = parts[0];
    const minutes = parts[1];
    const seconds = parts[2] || 0;

    if (hours > 23 || minutes > 59 || seconds > 59) {
      return "";
    }

    const date = new Date(2000, 0, 1, hours, minutes, seconds);

    return timeFormatter.format(date);
  }

  // =====================================================
  // DATE ONLY: 2026-10-14
  // =====================================================

  if (/^\d{4}-\d{2}-\d{2}$/.test(input)) {
    const [year, month, day] = input.split("-").map(Number);

    const date = new Date(year, month - 1, day);

    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return "";
    }

    return dateFormatter.format(date);
  }

  // =====================================================
  // DATE + TIME
  // =====================================================

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const formattedDate = dateFormatter.format(date);
  const formattedTime = timeFormatter.format(date);

  return formattedDate + " | " + formattedTime;
};