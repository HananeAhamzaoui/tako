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

export const getVisaStatus = (customer) => {
  const visa = customer?.visaId;

  // ===================================================
  // NOT REQUIRED
  // ===================================================

  if (customer?.visaRequired === false) {
    return {
      text: "غير مطلوبة",
      color: "gray",
      required: false,
    };
  }

  // ===================================================
  // REQUIRED BUT NO FILE
  // ===================================================

  if (!visa || !hasFile(visa)) {
    return {
      text: "في الانتظار",
      color: "red",
      required: true,
    };
  }

  // ===================================================
  // FILE EXISTS = ISSUED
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

export const getTicketStatus = (customer) => {
  const ticket = customer?.ticketId;

  // ===================================================
  // NOT REQUIRED
  // ===================================================

  if (customer?.ticketRequired === false) {
    return {
      text: "غير مطلوب",
      color: "gray",
      required: false,
    };
  }

  // ===================================================
  // REQUIRED BUT NO FILE
  // ===================================================

  if (!ticket || !hasFile(ticket)) {
    return {
      text: "في الانتظار",
      color: "red",
      required: true,
    };
  }

  // ===================================================
  // FILE EXISTS = ISSUED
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

export const getPassportStatus = (customer) => {
  const passport = customer?.passportId;

  // ===================================================
  // NO PASSPORT RECORD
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
  // FILE EXISTS = ISSUED
  // ===================================================

  return {
    text: "تم الإصدار",
    color: "green",
    required: true,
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