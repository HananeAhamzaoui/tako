import api from "../../../api";

// =====================================================
// GET DOCUMENT ID
// =====================================================

export const getId = (value) => {
  if (!value) {
    return null;
  }

  if (typeof value === "object") {
    return value._id || null;
  }

  return value;
};

// =====================================================
// GET DOCUMENT FILE
// =====================================================

export const getDocumentFile = (document) => {
  if (!document) {
    return "";
  }

  return (
    document.image ||
    document.file ||
    document.fileUrl ||
    document.url ||
    document.path ||
    ""
  );
};

// =====================================================
// GET FILE URL
// =====================================================

export const getFileUrl = (file) => {
  if (!file) {
    return "";
  }

  if (file.startsWith("http://") || file.startsWith("https://")) {
    return file;
  }

  const baseURL =
    api.defaults.baseURL?.replace("/api", "") || "http://localhost:5000";

  return `${baseURL}${file.startsWith("/") ? file : `/${file}`}`;
};

// =====================================================
// CHECK DOCUMENT FILE
// =====================================================

const hasFile = (document) => {
  if (!document) {
    return false;
  }

  return Boolean(
    document.image ||
      document.file ||
      document.fileUrl ||
      document.url ||
      document.path,
  );
};

// =====================================================
// VISA STATUS
// =====================================================

export const getVisaStatus = (visa) => {
  // ===================================================
  // NO VISA DOCUMENT
  // ===================================================

  if (!visa) {
    return {
      text: "غير مطلوبة",
      color: "gray",
      required: false,
    };
  }

  // ===================================================
  // VISA EXISTS BUT NO FILE
  // ===================================================

  if (!hasFile(visa)) {
    return {
      text: "في الانتظار",
      color: "red",
      required: true,
    };
  }

  // ===================================================
  // VISA FILE EXISTS
  // ===================================================

  return {
    text: "تم الإصدار",
    color: "green",
    required: true,
  };
};

// =====================================================
// TICKET STATUS
// =====================================================

export const getTicketStatus = (ticket) => {
  // ===================================================
  // NO TICKET DOCUMENT
  // ===================================================

  if (!ticket) {
    return {
      text: "غير مطلوب",
      color: "gray",
      required: false,
    };
  }

  // ===================================================
  // TICKET EXISTS BUT NO FILE
  // ===================================================

  if (!hasFile(ticket)) {
    return {
      text: "في الانتظار",
      color: "red",
      required: true,
    };
  }

  // ===================================================
  // TICKET FILE EXISTS
  // ===================================================

  return {
    text: "تم الإصدار",
    color: "green",
    required: true,
  };
};

// =====================================================
// PASSPORT STATUS
// =====================================================

export const getPassportStatus = (passport) => {
  // ===================================================
  // NO PASSPORT DOCUMENT
  // ===================================================

  if (!passport) {
    return {
      text: "في الانتظار",
      color: "red",
      required: true,
    };
  }

  // ===================================================
  // PASSPORT EXISTS BUT NO FILE
  // ===================================================

  if (!hasFile(passport)) {
    return {
      text: "في الانتظار",
      color: "red",
      required: true,
    };
  }

  // ===================================================
  // PASSPORT FILE EXISTS
  // SHOW PASSPORT NUMBER
  // ===================================================

  return {
    text: passport.number || "في الانتظار",
    color: "green",
    required: true,
  };
};

// =====================================================
// PASSPORT EXPIRY INFO
// =====================================================

export const getPassportExpiryInfo = (expiryDate) => {
  if (!expiryDate) {
    return null;
  }

  const raw = String(expiryDate).slice(0, 10);
  const expiry = new Date(`${raw}T23:59:59`);

  if (Number.isNaN(expiry.getTime())) {
    return null;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const formatDate = (value) => {
    const [year, month, day] = value.split("-");

    if (!year || !month || !day) {
      return value;
    }

    return `${day}/${month}/${year}`;
  };

  // ===================================================
  // EXPIRED OR LESS THAN 6 MONTHS
  // ===================================================

  if (expiry < today) {
    return {
      date: formatDate(raw),
      className: "text-red-500",
    };
  }

  const sixMonthsLater = new Date(today);
  sixMonthsLater.setMonth(sixMonthsLater.getMonth() + 6);

  if (expiry < sixMonthsLater) {
    return {
      date: formatDate(raw),
      className: "text-red-500",
    };
  }

  // ===================================================
  // 6 MONTHS TO LESS THAN 1 YEAR
  // ===================================================

  const oneYearLater = new Date(today);
  oneYearLater.setFullYear(oneYearLater.getFullYear() + 1);

  if (expiry < oneYearLater) {
    return {
      date: formatDate(raw),
      className: "text-amber-500",
    };
  }

  // ===================================================
  // 1 YEAR OR MORE
  // ===================================================

  return {
    date: formatDate(raw),
    className: "text-emerald-500",
  };
};

// =====================================================
// STATUS CSS
// =====================================================

export const getStatusClass = (color) => {
  switch (color) {
    case "red":
      return "bg-red-50 text-red-600 border-red-100";

    case "yellow":
      return "bg-amber-50 text-amber-600 border-amber-100";

    case "green":
      return "bg-emerald-50 text-emerald-600 border-emerald-100";

    case "gray":
      return "bg-gray-50 text-gray-400 border-gray-100";

    default:
      return "bg-gray-50 text-gray-500 border-gray-100";
  }
};


